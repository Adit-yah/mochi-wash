"""Record a crisp 1920x1080 (16:9) desktop demo video of Mochi Wash with HUD and stereo foley audio."""
import base64
import http.server
import io
import json
import socketserver
import subprocess as sp
import tempfile
import threading
import time
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright, Error

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
OUT = ROOT / 'Mochi-Wash-Desktop.mp4'
SNAP = ROOT / 'Mochi-Wash-Desktop.png'


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DIST), **kwargs)

    def log_message(self, fmt, *args):
        pass


def start_server():
    httpd = socketserver.TCPServer(('127.0.0.1', 0), QuietHandler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, f'http://127.0.0.1:{port}/?capture=1'


def launch_chrome(pw):
    try:
        return pw.chromium.launch()
    except Error as e:
        if "Executable doesn't exist" not in str(e):
            raise
        return pw.chromium.launch(channel='chrome')


def record():
    if not (DIST / 'index.html').exists():
        raise RuntimeError('dist/index.html missing; run tools/build_web.py first')
    httpd, url = start_server()
    try:
        with sync_playwright() as pw, tempfile.TemporaryDirectory() as td:
            browser = launch_chrome(pw)
            page = browser.new_page(viewport={'width': 1280, 'height': 720}, device_scale_factor=1.5)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: m.type == 'error' and errors.append(m.text))

            page.goto(url, timeout=30000)
            page.wait_for_function(
                "document.getElementById('loading').hidden || document.getElementById('loading').textContent.includes('Unable')",
                timeout=25000,
            )
            if page.locator('#loading').is_visible():
                raise RuntimeError(page.locator('#loading').inner_text())
            page.evaluate('document.fonts.ready')
            # Wait briefly so CSS/fonts settle cleanly
            page.wait_for_timeout(150)

            # Begin scripted demo with desktop HUD VISIBLE (16:9 game showcase)
            page.evaluate("""() => {
                rugCapture.begin();
                document.body.classList.remove('clean');
                document.getElementById('hud').inert = false;
            }""")
            page.add_style_tag(content='*{transition:none!important}#watch{opacity:0!important}')

            visual_path = Path(td) / 'visual.mp4'
            enc = sp.Popen([
                'ffmpeg', '-v', 'error', '-y',
                '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', 'pipe:0',
                '-c:v', 'libx264', '-crf', '17', '-preset', 'veryfast',
                '-maxrate', '12M', '-bufsize', '24M', '-pix_fmt', 'yuv420p',
                '-vf', 'scale=1920:1080:in_range=pc:out_range=tv:out_color_matrix=bt709',
                '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
                '-g', '60', str(visual_path),
            ], stdin=sp.PIPE)

            audio = bytearray()
            total_frames = 525  # 17.5s @ 30fps
            t0 = time.monotonic()
            peak_flow = 0.0
            try:
                for n in range(total_frames):
                    info = page.evaluate('rugCapture.step()')
                    audio.extend(base64.b64decode(info['audio']))
                    peak_flow = max(peak_flow, info['flow'])
                    buf = page.screenshot(type='jpeg', quality=94, timeout=15000)
                    enc.stdin.write(buf)
                    if n == 28:
                        Image.open(io.BytesIO(buf)).save(SNAP)
                    if n in (0, 60, 150, 270, 390, 460, 524):
                        print(f'frame {n:3d}/{total_frames} p={info["p"]:.3f} done={info["done"]} tool={info["tool"]} ({time.monotonic()-t0:.1f}s)', flush=True)
            finally:
                enc.stdin.close()
                rc = enc.wait()
                if rc != 0:
                    raise RuntimeError(f'ffmpeg visual encode failed with code {rc}')

            browser.close()
            print(f'Errors: {errors}, peak_flow: {peak_flow:.4f}', flush=True)
            if errors:
                raise RuntimeError(f'Browser errors: {errors}')
            if not info['done']:
                raise RuntimeError(f'Demo did not reach restored state: {info}')

            raw_audio = Path(td) / 'foley.raw'
            raw_audio.write_bytes(audio)
            sp.run([
                'ffmpeg', '-v', 'error', '-y',
                '-i', str(visual_path),
                '-f', 's16le', '-ar', '44100', '-ac', '2', '-i', str(raw_audio),
                '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
                '-af', 'alimiter=limit=0.82:level=false:latency=1',
                '-movflags', '+faststart', str(OUT),
            ], check=True)

            meta = json.loads(sp.check_output([
                'ffprobe', '-v', 'error',
                '-show_entries', 'stream=codec_name,nb_frames,width,height,duration,channels',
                '-of', 'json', str(OUT),
            ]))['streams']
            pcm = np.frombuffer(sp.check_output([
                'ffmpeg', '-v', 'error', '-xerror', '-i', str(OUT),
                '-map', '0:v', '-f', 'null', '-',
                '-map', '0:a', '-f', 'f32le', 'pipe:1',
            ]), dtype='<f4')
            print(json.dumps({
                'file': str(OUT),
                'mb': round(OUT.stat().st_size / (1024 * 1024), 2),
                'streams': meta,
                'audio_peak': round(float(np.max(np.abs(pcm))), 4),
                'audio_rms': round(float(np.sqrt(np.mean(pcm * pcm))), 4),
            }, indent=2), flush=True)
    finally:
        httpd.shutdown()


if __name__ == '__main__':
    record()
