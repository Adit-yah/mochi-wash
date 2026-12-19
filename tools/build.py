"""Assemble the offline Mochi Wash edition of Rug Reveal."""
import base64
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]

def bundle():
    src=ROOT/'src'
    def data(name):
        return base64.b64encode((ROOT/'assets'/name).read_bytes()).decode('ascii')
    names=['earth','tufts','yuzu','fuji','dango','plume','royal','pond']
    assets={name:'data:image/webp;base64,'+data(name+'.webp') for name in names}
    css='@font-face{font-family:Nunito;src:url(data:font/ttf;base64,'+data('Nunito.ttf')+') format("truetype");font-weight:200 1000;font-display:swap}\n'
    css+='\n'.join((src/(name+'.css')).read_text('utf8') for name in ['style','onsen','album'])
    notice=(ROOT/'assets/Nunito-OFL.txt').read_text('utf8').replace('--','- -')
    html=(src/'room.html').read_text('utf8').replace('<!--META-->','').replace('</head>','<!-- Nunito: '+notice+' -->\n</head>')
    html=html.replace('/*STYLE*/',css).replace('/*ASSETS*/{}',json.dumps(assets,separators=(',',':')))
    js='\n'.join((src/(name+'.js')).read_text('utf8') for name in ['wash','textile','paint','sound','onsen','prints','album','play'])
    output=ROOT/'index.html'
    output.write_text(html.replace('/*SOURCE*/',js),encoding='utf8')
    return output

if __name__=='__main__':print(bundle())
