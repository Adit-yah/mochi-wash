"""Bundle, verify and export the same playable demo to H.264 and AAC."""
import argparse,base64,io,json,os,subprocess as sp,tempfile,time
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright, Error
from PIL import Image
import numpy as np
from build import ROOT,bundle

tmp=Path(tempfile.gettempdir())/'opencode';tmp.mkdir(exist_ok=True)
URL=(ROOT/'index.html').as_uri()

def chrome(pw):
    try:return pw.chromium.launch()
    except Error as e:
        if "Executable doesn't exist" not in str(e):raise
        return pw.chromium.launch(channel='chrome')

def init(p,url):
    p.goto(url,timeout=30000)
    p.wait_for_function("document.getElementById('loading').hidden||document.getElementById('loading').textContent.includes('Unable')",timeout=21000)
    if p.locator('#loading').is_visible():raise RuntimeError(p.locator('#loading').inner_text())

def exercise():
    with sync_playwright() as pw:
        b=chrome(pw);p=b.new_page(viewport={'width':1366,'height':768});errs=[]
        p.on('pageerror',lambda e:errs.append(str(e)));init(p,URL)
        p.evaluate('document.fonts.ready');p.screenshot(path=str(ROOT/'Mochi-Wash.png'))
        print('Opening frame captured',flush=True)
        def sweep(x):
            q=p.locator('#fabric').bounding_box();X=q['x']+q['width']*x
            p.mouse.move(X,q['y']);p.mouse.down();p.mouse.move(X,q['y']+q['height']+4,steps=9);p.mouse.up()
        p.locator('#reset').click();p.keyboard.press('5');
        for x in [.164,.5,.836]:sweep(x)
        p.locator('#end').wait_for(timeout=6000);assert p.locator('#amount').inner_text()=='100%'
        p.locator('#compare').hover();p.mouse.down();p.wait_for_function("document.getElementById('amount').textContent==='0%'",timeout=4000);p.mouse.up()
        with p.expect_download(timeout=6500) as evt:p.locator('#download').click()
        assert evt.value.suggested_filename.endswith('.png');p.locator('#next').click()
        assert p.locator('[data-rug=fuji]').get_attribute('aria-pressed')=='true'
        p.locator('#file').set_input_files(str(ROOT/'assets/pond.webp'))
        p.locator('[data-rug=photo]').wait_for(timeout=7000)
        p.keyboard.press('m');assert p.locator('#audio').get_attribute('aria-pressed')=='false'
        p.locator('#guide').click();p.keyboard.press('Escape');p.keyboard.press('z');assert p.locator('#zoom').get_attribute('aria-pressed')=='true'
        print('Desktop: three manual strokes, restore, compare, PNG download, next, photo, mute, help and magnifier OK',flush=True)
        m=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1.3)
        m.on('pageerror',lambda e:errs.append(str(e)));init(m,URL+'?cpu=1#last')
        m.screenshot(path=str(tmp/'rug-mobile.jpg'),quality=92)
        q=m.locator('#fabric').bounding_box();client=m.context.new_cdp_session(m)
        for n in range(7):
            client.send('Input.dispatchTouchEvent',{'type':'touchStart' if n==0 else 'touchEnd' if n==6 else 'touchMove','touchPoints':[] if n==6 else [{'x':q['x']+.5*q['width'],'y':q['y']+q['height']*(.595+.082*n)}]})
        m.locator('#end').wait_for(timeout=7500);m.locator('#next').tap();m.locator('#shelf').tap();m.locator('[data-pick=pond]').tap()
        assert m.locator('[data-rug=pond]').get_attribute('aria-pressed')=='true'
        print('Touch input: CPU fallback, last swipe, next and shelf OK',errs,flush=True)
        if errs:raise RuntimeError(errs)
        b.close()

def control(page):
    return page.evaluate('''()=>{let {done,wash,render}=rugCapture.game;return {done,p:wash.progress,render}}''')

def timeline(record):
    with sync_playwright() as pw,tempfile.TemporaryDirectory(dir=tmp) as td:
        browser=chrome(pw);p=browser.new_page(viewport={'width':800,'height':1000},device_scale_factor=1.35);err=[]
        p.on('pageerror',lambda e:err.append(str(e)));init(p,URL+'?capture=1');print('Demo ready',control(p),flush=True)
        p.evaluate('rugCapture.begin()');p.add_style_tag(content='*{transition:none!important}')
        sheet=Image.new('RGB',(1440,1350));frames=[2,23,64,131,172,222,265,303,353,393,445,476];audio=bytearray();start=time.monotonic();peak=0
        file=Path(td)/'visual.mp4'
        if record:
            enc=sp.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0','-c:v','libx264','-crf','15','-preset','veryfast','-maxrate','16M','-bufsize','30M','-pix_fmt','yuv420p','-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-g','60',str(file)],stdin=sp.PIPE)
        try:
            for n in range(525):
                info=p.evaluate('rugCapture.step()');audio.extend(base64.b64decode(info['audio']));peak=max(peak,info['flow'])
                if record or n in frames:
                    buf=p.screenshot(type='jpeg',quality=96,timeout=15000)
                    if record:enc.stdin.write(buf)
                    if n in frames:
                        slot=frames.index(n);img=Image.open(io.BytesIO(buf));sheet.paste(img.resize((360,450),Image.Resampling.LANCZOS),((slot%4)*360,(slot//4)*450))
                        if n==23:img.save(tmp/'rug-hook.png')
                        if n==445:img.save(tmp/'rug-after.png')
                        print('Demo',n,round(info['p'],3),info['done'],round(time.monotonic()-start,1),flush=True)
        finally:
            if record:enc.stdin.close();enc.wait()
        sheet.save(tmp/'rug-contact.jpg',quality=94)
        print('Peak runoff',peak,'errors',err,'state',control(p),flush=True)
        if err or not info['done'] or peak<.01 or info['flow']>.002:raise RuntimeError('Demo failed: '+str(control(p)))
        browser.close()
        if not record:return
        raw=Path(td)/'foley.raw';raw.write_bytes(audio)
        dest=ROOT/'Mochi-Wash.mp4'
        sp.run(['ffmpeg','-v','error','-y','-i',str(file),'-f','s16le','-ar','44100','-ac','2','-i',str(raw),'-c:v','copy','-c:a','aac','-b:a','192k','-af','alimiter=limit=0.82:level=false:latency=1','-movflags','+faststart',str(dest)],check=True)
        meta=json.loads(sp.check_output(['ffprobe','-v','error','-show_entries','stream=codec_name,nb_frames,width,height,duration,channels','-of','json',str(dest)]))['streams']
        print('Video',meta,dest.stat().st_size,flush=True)
        assert int(meta[0]['nb_frames'])==525 and meta[1]['channels']==2 and abs(float(meta[1]['duration'])-17.5)<.025
        assert (meta[0]['width'],meta[0]['height'])==(1080,1350)
        pcm=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-xerror','-i',str(dest),'-map','0:v','-f','null','-','-map','0:a','-f','f32le','pipe:1']),dtype='<f4')
        print('Decoded stereo peak/RMS',np.max(abs(pcm)),np.sqrt((pcm*pcm).mean()),flush=True)

if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--video',action='store_true');a.add_argument('--only-video',action='store_true');a.add_argument('--only-check',action='store_true');args=a.parse_args()
    print('Bundled bytes',bundle().stat().st_size,flush=True)
    with ThreadPoolExecutor(2) as pool:
        jobs=[]
        if not args.only_video:jobs.append(pool.submit(exercise))
        if not args.only_check:jobs.append(pool.submit(timeline,args.video or args.only_video))
        failures=[]
        for j in jobs:
            try:j.result()
            except Exception as e:
                import traceback
                traceback.print_exception(e);failures.append(e)
        if failures:raise SystemExit(1)
