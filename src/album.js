// Only mounted tiles get thumbnails. The full-resolution plate is generated when selected.
RR.album=function(imgs,word,pick,upload,thumbUrls={}){
 const {$,prints}=RR,{entries,base,byId,animals,scenes,render}=prints;
 const labels={
   album:['Rug album','ラグ図鑑','러그 도감'],all:['All','すべて','전체'],unseen:['Unwashed','未洗い','미완료'],done:['Restored','洗浄済み','세척 완료'],star:['Favourites','お気に入り','즐겨찾기'],save:['Add favourite','お気に入りに追加','즐겨찾기 추가'],remove:['Remove favourite','お気に入りから削除','즐겨찾기 삭제'],
   mystery:['Mystery rug','お楽しみラグ','랜덤 러그'],random:['Surprise me','おまかせ','무작위'],daily:['Daily rug','今日のラグ','오늘의 러그'],open:['Browse','一覧','모두 보기'],
   scene:['All scenes','全テーマ','모든 테마'],classic:['Originals','最初の6枚','기존 러그'],find:['Search animals, scenes or number','動物・テーマ・番号で検索','동물, 테마, 번호 검색'],none:['No rugs here yet.','該当するラグはありません','해당하는 러그가 없어요'],clear:['Show all','すべて表示','전체 보기'],previous:['Previous page','前のページ','이전 페이지'],nextPage:['Next page','次のページ','다음 페이지'],
   cotton:['Cotton','綿','면'],wool:['Wool','ウール','울'],plush:['Shag','長毛','장모'],tea:['Tea rings','お茶のシミ','차 얼룩'],berry:['Berry juice','ベリーのシミ','과즙 얼룩'],clay:['Paw prints','泥の足跡','진흙 발자국'],
   deep:['Wet the dry mud · Jet wash','乾いた泥を水洗いしよう','물 분사로 마른 진흙을 적셔요'],shampoo:['Stains left · Foam, then scrub','シミには泡とブラシを使おう','얼룩에 거품을 내고 솔질해요'],scrub:['Loosen stains · Scrub in circles','ブラシでシミをこすろう','솔로 얼룩을 문질러요'],rinse:['Rinse away the brown foam','茶色い泡を水で流そう','갈색 거품을 씻어 내요'],dry:['Finish with the extractor','吸水して仕上げよう','흡수기로 물기를 제거해요'],blade:['Push the runoff to the drain','水切りで排水口まで流そう','물밀이로 물을 밀어내요'],
   care:['On the new rugs, wet the mud, foam and brush the stains, then remove the dirty water. A longer pile holds more water.','新しいラグは水でぬらし、泡とブラシでシミを落としてから吸水。毛が長いほど水を含みます。','새 러그는 물로 적시고 거품으로 솔질한 뒤 물기를 제거해요. 털이 길수록 물을 많이 머금어요.']
 };
 const lang=()=>Math.max(0,['en','ja','ko'].indexOf(document.documentElement.lang));
 const t=k=>labels[k]?.[lang()]??word(k);
 const title=e=>e.animal<0?word(e.id):animals[e.animal][lang()]+' · '+scenes[e.scene][lang()];
 const material=e=>e.material?t(['','cotton','wool','plush'][e.material]):t('classic');
 const stain=e=>e.spill?t(['','tea','berry','clay'][e.spill]):'';
 const num=e=>String(e.i+1).padStart(3,'0');
 function stored(k){try{const a=JSON.parse(localStorage.getItem(k));if(Array.isArray(a))return new Set(a.filter(x=>byId.has(x)))}catch{}return new Set()}
 const clean=stored('mochi.clean'),stars=stored('mochi.stars');
 function keep(k,values){try{localStorage.setItem(k,JSON.stringify([...values]))}catch{}}
 const gallery=document.createElement('dialog');gallery.id='album';gallery.setAttribute('aria-labelledby','albumTitle');
 gallery.innerHTML=`<div class="albumTop"><div><h1 id="albumTitle"></h1><div id="albumScore"></div></div><button id="drawOne"><span>✦</span><b></b></button><button id="closeAlbum" class="x"><svg><use href="#close"/></svg></button></div>
 <div class="albumSearch"><input type="search" id="searchRug" autocomplete="off"><select id="filterScene"></select></div>
 <div class="albumTabs"><div id="filters"></div><button id="daily"></button></div>
 <div id="tiles"></div><div class="albumNav"><button id="prevPg">‹</button><span id="albumPage" aria-live="polite"></span><button id="nextPg">›</button></div>`;
 document.body.append(gallery);
 const panel=$('rugs');panel.querySelector('h2').hidden=true;
 panel.insertAdjacentHTML('afterbegin',`<button id="browse"><svg><use href="#layers"/></svg><b>${entries.length}</b><span></span></button><div id="recent"></div><button id="shuffle"><svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="4" transform="rotate(-10 12 12)"/><g fill="currentColor" stroke="none"><circle cx="7.7" cy="9" r="1.55"/><circle cx="12" cy="12" r="1.55"/><circle cx="16.4" cy="15" r="1.55"/></g></svg><span></span></button>`);
 $('shelf').insertAdjacentHTML('beforeend',`<b>${entries.length}</b>`);
 $('hud').insertAdjacentHTML('beforeend','<div id="care" hidden><span></span><b></b></div><div id="revealName" hidden></div>');
 $('instructions').insertAdjacentHTML('afterend','<p id="deepGuide"></p>');
 const cache=new Map();
 function art(e){
  if(cache.has(e.id))return cache.get(e.id);
  if(e.animal<0&&!imgs[e.id]&&thumbUrls[e.id]){cache.set(e.id,thumbUrls[e.id]);return thumbUrls[e.id]}
  const canvas=e.animal>=0?render(e,242):document.createElement('canvas');
  if(e.animal<0){canvas.width=canvas.height=242;canvas.getContext('2d').drawImage(imgs[e.id],0,0,242,242)}
  const url=canvas.toDataURL('image/webp',.88);canvas.width=canvas.height=1;
  cache.set(e.id,url);if(cache.size>56)cache.delete(cache.keys().next().value);return url;
 }
 let page=0,filter='all',selected='yuzu',mystery=false,completed=false,job='deep';
 const pagesize=12;
 function describe(el,label){el.title=label;el.setAttribute('aria-label',label)}
 function makeButton(cls,txt,fn){let b=document.createElement('button');b.className=cls;b.textContent=txt;b.onclick=fn;return b}
 function choose(id,hidden=false){if(gallery.open)gallery.close();pick(id,hidden)}
 function heart(b,e){const fav=stars.has(e.id);b.textContent=fav?'♥':'♡';b.setAttribute('aria-pressed',String(fav));describe(b,t(fav?'remove':'save')+' · '+title(e))}
 function refresh(){
  const q=$('searchRug').value.toLocaleLowerCase().trim(),s=$('filterScene').value;
  const found=entries.filter(e=>{
   if(s!==''&&+s!==e.scene)return false;
   if(filter==='done'&&!clean.has(e.id)||filter==='unseen'&&clean.has(e.id)||filter==='star'&&!stars.has(e.id))return false;
   const words=[num(e),e.id,title(e),material(e),stain(e),...(animals[e.animal]||[]).slice(0,3),...(scenes[e.scene]||[]).slice(0,3)].join(' ').toLocaleLowerCase();
   const id=q.replace(/^#/,'');return /^\d+$/.test(id)?e.i+1===Number(id):q.split(/\s+/).every(part=>words.includes(part));
  });
  const last=Math.max(0,Math.ceil(found.length/pagesize)-1);page=RR.clamp(page,0,last);
  $('prevPg').disabled=page===0;$('nextPg').disabled=page===last;
  $('albumPage').textContent=found.length?`${page*pagesize+1}–${Math.min(found.length,(page+1)*pagesize)}  /  ${found.length}`:'0';
  $('tiles').replaceChildren();$('tiles').scrollTop=0;
  for(const e of found.slice(page*pagesize,(page+1)*pagesize)){
   const tile=document.createElement('div');tile.className='swatch';
   const open=makeButton('rugPick','',()=>choose(e.id));open.dataset.pick=e.id;
   open.setAttribute('aria-pressed',String(e.id===selected&&!mystery));describe(open,`#${num(e)} ${title(e)} · ${material(e)} ${stain(e)}`);
   const img=new Image();img.src=art(e);img.alt='';img.width=img.height=242;
   const tag=document.createElement('span');tag.textContent=title(e);
   const sub=document.createElement('small');sub.textContent=material(e)+(e.spill?' · '+stain(e):'');
   const serial=document.createElement('b');serial.textContent=(clean.has(e.id)?'✓ ':'')+num(e);if(clean.has(e.id))serial.className='washed';
   open.append(img,tag,sub,serial);
   const fav=makeButton('love','',()=>{if(stars.has(e.id))stars.delete(e.id);else stars.add(e.id);keep('mochi.stars',stars);heart(fav,e);if(filter==='star')refresh()});heart(fav,e);
   tile.append(open,fav);$('tiles').append(tile);
  }
  if(!found.length){const div=document.createElement('div');div.className='emptyAlbum';div.textContent=t('none');div.append(makeButton('',t('clear'),()=>{filter='all';$('searchRug').value='';$('filterScene').value='';refresh()}));$('tiles').append(div)}
  for(const btn of $('filters').children)btn.setAttribute('aria-pressed',String(btn.dataset.list===filter));
 }
 function open(){
  if(gallery.open)return;page=0;filter='all';$('searchRug').value='';$('filterScene').value='';
  $('albumScore').textContent=`${t('done')}  ${clean.size} / ${entries.length}`;refresh();gallery.showModal();$('closeAlbum').focus();
 }
 function shuffle(){
   const pool=entries.filter(e=>!clean.has(e.id)&&e.id!==selected);
   const list=pool.length?pool:entries.filter(e=>e.id!==selected);
   choose(list[Math.floor(Math.random()*list.length)].id,true);
 }
 function recent(){
   const k=byId.get(selected);const choices=[selected,'m01-01','m03-09','m06-05','m15-04'];
   const ids=mystery?['?',...choices.slice(1).filter(id=>id!==selected).slice(0,3)]:Array.from(new Set(choices)).slice(0,4);
   $('recent').replaceChildren();
   for(const id of ids){
    if(id==='?'){const btn=makeButton('mini secret','?',shuffle);describe(btn,t('mystery'));$('recent').append(btn);continue}
    const b=makeButton('mini','',()=>choose(id));const e=byId.get(id);b.dataset.rug=id;
    b.style.backgroundImage=`url("${id==='photo'?imgs.photo.toDataURL('image/jpeg',.7):art(e)}")`;
    describe(b,e?title(e):word('photo'));b.setAttribute('aria-pressed',String(id===selected&&!mystery));$('recent').append(b);
   }
   $('care').hidden=(!k?.spill&&!mystery)||completed;
   $('care').querySelector('span').textContent=[mystery?t('mystery'):k?'#'+num(k):'',k?.spill?material(k):'',k?stain(k):''].filter(Boolean).join(' · ');
   $('care').querySelector('b').textContent=k?.spill?t(job):word('tip4');
   $('revealName').hidden=!completed;
   if(completed)$('revealName').textContent=k?'#'+num(k)+'  ·  '+title(k):word('photo');
 }
 function language(){
  $('albumTitle').textContent=t('album');$('deepGuide').textContent=t('care');$('browse').querySelector('span').textContent=t('open');$('shuffle').querySelector('span').textContent=t('random');
  $('drawOne').querySelector('b').textContent=t('mystery');$('daily').textContent=t('daily');
  for(const [id,k] of Object.entries({shelf:'album',browse:'album',shuffle:'mystery',prevPg:'previous',nextPg:'nextPage',closeAlbum:'close',filterScene:'scene',searchRug:'find'}))describe($(id),t(k));
  $('searchRug').placeholder=t('find');$('filterScene').replaceChildren(new Option(t('scene'),''),new Option(t('classic'),'-1'));
  scenes.forEach((s,i)=>$('filterScene').add(new Option(s[lang()],String(i))));
  $('filters').replaceChildren();for(const list of ['all','unseen','done','star']){let btn=makeButton('',t(list),()=>{filter=list;page=0;refresh()});btn.dataset.list=list;$('filters').append(btn)}
  recent();
 }
 $('closeAlbum').onclick=()=>gallery.close();gallery.onclick=e=>{if(e.target===gallery){const b=gallery.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)gallery.close()}};
 $('searchRug').oninput=$('filterScene').onchange=()=>{page=0;refresh()};
 $('prevPg').onclick=()=>{page--;refresh()};$('nextPg').onclick=()=>{page++;refresh()};
 $('browse').onclick=$('shelf').onclick=open;$('drawOne').onclick=$('shuffle').onclick=shuffle;
 $('daily').onclick=()=>{const day=new Date();const dayNo=Math.floor(Date.UTC(day.getFullYear(),day.getMonth(),day.getDate())/86400000);choose(entries[base.length+(dayNo*37)%(entries.length-base.length)].id,true)};
 const importPic=makeButton('importPic','',upload);$('albumScore').parentElement.after(importPic);
 return {open,language(){language();importPic.textContent='＋ '+word('photoTag')},get visible(){return gallery.open},
   select(id,secret=false){selected=id;mystery=secret;completed=false;job='deep'},
   restart(){completed=false;job='deep';recent()},
   guide(kind){if(job===kind)return;job=kind;$('care').querySelector('b').textContent=t(kind)},
   complete(earn){completed=true;mystery=false;if(earn&&byId.has(selected)){clean.add(selected);keep('mochi.clean',clean)}recent();return byId.has(selected)?title(byId.get(selected)):t('photo')},
   next(){const k=byId.get(selected);return k?entries[(k.i+1)%entries.length].id:entries[0].id}
 };
};
