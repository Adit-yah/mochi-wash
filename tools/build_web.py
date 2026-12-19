"""Build an optimized, cacheable, lazy-loading web bundle in dist/ for Vercel."""
import argparse
import hashlib
import json
import shutil
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'
SRC = ROOT / 'src'
DIST = ROOT / 'dist'

RUGS = ['yuzu', 'fuji', 'dango', 'plume', 'royal', 'pond']
TEXTURES = ['earth', 'tufts']


def short_hash(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()[:10]


def write_hashed(out_dir: Path, stem: str, ext: str, data: bytes) -> str:
    h = short_hash(data)
    name = f'{stem}.{h}{ext}'
    (out_dir / name).write_bytes(data)
    return name


def encode_webp(path: Path, quality: int, size: int | None = None, grayscale: bool = False) -> bytes:
    import io
    im = Image.open(path).convert('RGB')
    if grayscale:
        # Both WebGL (texture.r) and CPU fallback (lint[j]) only read the red channel.
        r = im.getchannel('R')
        im = Image.merge('RGB', (r, r, r))
    if size is not None:
        im = im.resize((size, size), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=quality, method=6)
    return buf.getvalue()


def make_og_image(src_png: Path, dest_jpg: Path) -> None:
    im = Image.open(src_png).convert('RGB')
    # Crop/fit cleanly to 1200x630 (standard OG & Twitter summary_large_image)
    tw, th = 1200, 630
    scale = max(tw / im.width, th / im.height)
    nw, nh = round(im.width * scale), round(im.height * scale)
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - tw) // 2
    top = (nh - th) // 2
    im = im.crop((left, top, left + tw, top + th))
    im.save(dest_jpg, 'JPEG', quality=86, optimize=True, progressive=True)


def build_web(site_url: str = 'https://mochi-wash.vercel.app') -> dict:
    site_url = site_url.rstrip('/')
    if DIST.exists():
        shutil.rmtree(DIST)
    assets_out = DIST / 'assets'
    thumbs_out = assets_out / 'thumbs'
    thumbs_out.mkdir(parents=True, exist_ok=True)

    # Copy font with content hash
    font_bytes = (ASSETS / 'Nunito.ttf').read_bytes()
    font_name = write_hashed(assets_out, 'Nunito', '.ttf', font_bytes)
    (assets_out / 'Nunito-OFL.txt').write_bytes((ASSETS / 'Nunito-OFL.txt').read_bytes())

    # Optimize and hash textures + rug art (originals in assets/ remain untouched)
    plate_urls = {}
    thumb_urls = {}
    sizes = {}
    for name in TEXTURES:
        data = encode_webp(ASSETS / f'{name}.webp', quality=80, grayscale=(name == 'tufts'))
        fname = write_hashed(assets_out, name, '.webp', data)
        plate_urls[name] = f'assets/{fname}'
        sizes[name] = len(data)
    for name in RUGS:
        q = 82
        data = encode_webp(ASSETS / f'{name}.webp', quality=q)
        fname = write_hashed(assets_out, name, '.webp', data)
        plate_urls[name] = f'assets/{fname}'
        sizes[name] = len(data)

        tdata = encode_webp(ASSETS / f'{name}.webp', quality=78, size=242)
        tname = write_hashed(thumbs_out, name, '.webp', tdata)
        thumb_urls[name] = f'assets/thumbs/{tname}'

    # Build hashed CSS & JS
    css = f'@font-face{{font-family:Nunito;src:url({font_name}) format("truetype");font-weight:200 1000;font-display:swap}}\n'
    css += '\n'.join((SRC / f'{n}.css').read_text('utf8') for n in ['style', 'onsen', 'album'])
    css_bytes = css.encode('utf8')
    css_name = write_hashed(assets_out, 'app', '.css', css_bytes)

    js = '\n'.join((SRC / f'{n}.js').read_text('utf8') for n in ['wash', 'textile', 'paint', 'sound', 'onsen', 'prints', 'album', 'play'])
    js_bytes = js.encode('utf8')
    js_name = write_hashed(assets_out, 'app', '.js', js_bytes)

    # Social preview image
    og_path = DIST / 'og.jpg'
    make_og_image(ROOT / 'Mochi-Wash.png', og_path)

    # Cloudflare Pages headers (ignored by Vercel, which reads vercel.json)
    (DIST / '_headers').write_text(
        '/assets/*\n'
        '  Cache-Control: public, max-age=31536000, immutable\n'
        '/og.jpg\n'
        '  Cache-Control: public, max-age=86400, stale-while-revalidate=604800\n'
        '/index.html\n'
        '  Cache-Control: public, max-age=0, must-revalidate\n'
        '/*\n'
        '  X-Content-Type-Options: nosniff\n'
        '  Referrer-Policy: strict-origin-when-cross-origin\n',
        encoding='utf8',
    )

    # Build index.html with Open Graph / Twitter Card tags and lazy asset URLs
    og_url = f'{site_url}/og.jpg'
    meta = f'''
<meta name="description" content="Wash away mud, reveal a cat, or bury your own photo. 326 rugs. No login. No ads. Sound on.">
<link rel="canonical" href="{site_url}/">
<meta property="og:type" content="website">
<meta property="og:url" content="{site_url}/">
<meta property="og:title" content="Mochi Wash — Muddy rugs. Real foam. 326 designs.">
<meta property="og:description" content="Wash away mud, reveal a cat, or bury your own photo. No login. No ads. Sound on.">
<meta property="og:image" content="{og_url}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Mochi Wash rug cleaning browser game revealing a calico cat in a yuzu bath under dark mud">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Mochi Wash — Muddy rugs. Real foam. 326 designs.">
<meta name="twitter:description" content="Wash away mud, reveal a cat, or bury your own photo. No login. No ads. Sound on.">
<meta name="twitter:image" content="{og_url}">
<link rel="preload" as="image" href="{plate_urls['yuzu']}" fetchpriority="high">
<link rel="preload" as="image" href="{plate_urls['earth']}">
<link rel="preload" as="image" href="{plate_urls['tufts']}">'''

    notice = (ASSETS / 'Nunito-OFL.txt').read_text('utf8').replace('--', '- -')
    html = (SRC / 'room.html').read_text('utf8')
    html = html.replace('<!--META-->', meta)
    html = html.replace('</head>', f'<!-- Nunito: {notice} -->\n</head>')
    html = html.replace('<style>/*STYLE*/</style>', f'<link rel="stylesheet" href="assets/{css_name}">')
    html = html.replace(
        '<script>window.plates=/*ASSETS*/{};</script><script>/*SOURCE*/</script>',
        f'<script>window.plateUrls={json.dumps(plate_urls, separators=(",", ":"))};'
        f'window.thumbUrls={json.dumps(thumb_urls, separators=(",", ":"))};</script>'
        f'<script src="assets/{js_name}" defer></script>',
    )
    index_path = DIST / 'index.html'
    index_path.write_text(html, encoding='utf8')

    initial = (
        len(html.encode('utf8'))
        + len(css_bytes)
        + len(js_bytes)
        + len(font_bytes)
        + sizes['earth']
        + sizes['tufts']
        + sizes['yuzu']
    )
    total = sum(p.stat().st_size for p in DIST.rglob('*') if p.is_file())
    summary = {
        'index_bytes': len(html.encode('utf8')),
        'initial_raw_kb': round(initial / 1024, 1),
        'total_dist_kb': round(total / 1024, 1),
        'og_kb': round(og_path.stat().st_size / 1024, 1),
        'assets_kb': {k: round(v / 1024, 1) for k, v in sizes.items()},
    }
    return summary


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default='https://mochi-wash.vercel.app')
    args = ap.parse_args()
    print(json.dumps(build_web(args.url), indent=2))
