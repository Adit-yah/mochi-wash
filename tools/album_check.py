"""Verify the offline catalogue, interaction and washing profiles in Chromium."""
import json,sys,tempfile,traceback,subprocess as sp
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
from publish import chrome, init, sync_playwright, ROOT, URL, bundle, tmp, exercise


def check_plates():
    with sync_playwright() as pw:
        browser=chrome(pw)
        p=browser.new_page(viewport={'width':1366,'height':850})
        errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        init(p,URL+'?lang=en&capture=1');p.evaluate('document.fonts.ready')
        p.locator('#browse').click();p.screenshot(path=str(ROOT/'Mochi-Album.png'))
        result=p.evaluate('''()=>{
          const {entries,byId,render}=RR.prints,thumbs=new Set(),profiles=new Set(),ids=new Set();
          for(const rec of entries.slice(6)){
            const im=render(rec,96);thumbs.add(im.toDataURL('image/webp',.78));im.width=im.height=1;
            profiles.add(rec.material+':'+rec.spill);ids.add(rec.animal+':'+rec.scene);
          }
          return {total:entries.length,unique:byId.size,designs:thumbs.size,pairs:ids.size,profiles:profiles.size}
        }''')
        print('Catalogue',result,flush=True)
        assert list(result.values())==[326,326,320,320,9]
        p.locator('#nextPg').click();p.locator('#prevPg').click()
        p.locator('#searchRug').fill('red panda lantern');assert p.locator('[data-pick]').count()==1
        p.locator('.love').first.click();p.locator('#searchRug').fill('');p.locator('[data-list=star]').click();assert p.locator('[data-pick]').count()==1
        p.locator('[data-pick=m01-01]').click();p.evaluate('rugCapture.step(0)');assert p.evaluate('rugCapture.game.key')=='m01-01'
        p.set_viewport_size({'width':390,'height':690});p.evaluate('dispatchEvent(new Event("resize"))')
        p.locator('#watch').click();result=p.evaluate('''()=>{for(let j=0;j<580;j++){let r=rugCapture.step(.05);if(r.done)return [r.done,r.p]};return [false,rugCapture.game.wash.progress]}''')
        print('Live new rug demo',result,flush=True);assert result[0]
        p.locator('#watch').click();p.locator('#shelf').click();p.locator('[data-list=done]').click();assert p.locator('[data-pick]').count()==0
        p.locator('#drawOne').click();p.evaluate('rugCapture.step(0)');assert p.locator('.secret').count()==1
        p.locator('#shelf').click();p.locator('#filterScene').select_option('15');assert p.locator('#albumPage').inner_text().split('/')[-1].strip()=='20'
        p.locator('#daily').click();day=p.evaluate('rugCapture.game.key');p.locator('#shelf').click();p.locator('#daily').click();assert day==p.evaluate('rugCapture.game.key')
        print('Search, paging, favourite, daily and mystery OK',flush=True)
        p.set_viewport_size({'width':390,'height':844});p.evaluate('dispatchEvent(new Event("resize"));rugCapture.step(0)')
        for lang in ['ko','ja','en']:
            p.locator('#lang').select_option(lang);p.locator('#shelf').click()
            assert p.locator('#tiles .swatch').count()==12
            assert p.evaluate('''()=>document.getElementById('album').scrollWidth<=document.getElementById('album').clientWidth+1''')
            if lang=='ko':p.screenshot(path=str(tmp/'album-mobile.png'))
            p.locator('#closeAlbum').click()
        p.reload();p.wait_for_function('!!window.rugCapture');p.locator('#shelf').click();p.locator('[data-list=star]').click();assert p.locator('.love').count()==1
        assert not errors,errors
        print('Mobile album, languages and local persistence OK',flush=True);browser.close()


def profiles():
    # Headless wash model run, covering all 320 starts and all nine care profiles.
    scripts=[(ROOT/'src'/p).read_text('utf8') for p in ('wash.js','prints.js')]
    scripts.append('''
    const s=new RR.Wash(),names=new Set(),fails=[];
    for(const rec of RR.prints.entries.slice(6)){
      s.reset(false,rec);
      if(!Number.isFinite(s.progress)||s.progress>.001||s.stainStart<50)throw Error('initial '+rec.id);
      let id=s.pile+':'+s.spill;
      if(names.has(id))continue;names.add(id);
      function run(k,L){for(let lane=0;lane<L;lane++){
        const x=(lane+.5)/L;s.down(k,x,-.01);
        for(let q=0;q<=10;q++){s.stroke(x,q/10,.07);s.tick(1/30)}s.up();
      }s.pack()}
      run(4,3);if(s.progress>.25)throw Error('dry blade too strong');
      run(1,4);const after=s.progress;run(2,4);run(3,5);run(4,3);run(5,5);
      if(!(s.progress>.982))fails.push([id,after,s.progress,s.advice]);
    }
    console.log('All new starts, tested washes:',names.size,'failures:',JSON.stringify(fails));if(fails.length||names.size!==9)process.exit(1);
    ''')
    sp.run(['node'],input='\n'.join(scripts),text=True,encoding='utf8',check=True)


if __name__=='__main__':
    print('HTML',bundle().stat().st_size,flush=True)
    errors=[]
    with ThreadPoolExecutor(3) as ex:
        jobs=[ex.submit(fn) for fn in [profiles,check_plates,exercise]]
        for job in jobs:
            try:job.result()
            except Exception as e:traceback.print_exc(limit=5);errors.append(e)
    if errors:sys.exit(1)
