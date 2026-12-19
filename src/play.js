(()=>{
'use strict';
const {$,Wash,Fabric,Foley,tools,icon,sat,clamp,mix}=RR;
const stage=$('stage'),floor=$('floor'),fx=$('effects'),cloth=$('fabric'),g=fx.getContext('2d');
const wash=new Wash(),audio=new Foley(),opts=new URLSearchParams(location.search),capture=opts.has('capture');
audio.capture=capture;
let imgs={},fabric,V,tool=4,cursor={x:.5,y:.619},items=[],key='yuzu',done=false,comparing=false,inspect=false,clean=false;
let pointer=null,show=true,playing=false,finishTime=-1,at=0,prev=0,stampTime=0,deadline=10,elapsed=0,needsDraw=true;
let currentShot=-1,loadVersion=0,album,demonstration=false,plateUrls={},thumbUrls={};
async function ensureImg(k){
  if(imgs[k])return imgs[k];
  const url=plateUrls[k];if(!url)throw Error('Missing texture '+k);
  const im=new Image();im.src=url;await im.decode();imgs[k]=im;return im;
}
const rugOrder=RR.prints.entries.map(e=>e.id);
const loc=RR.locale(opts),word=loc.get;
const hint=(s,time=2.8)=>{$('tip').dataset.key=s;$('tip').textContent=word(s);deadline=elapsed+time};
const toggle=(el,v)=>el.setAttribute('aria-pressed',String(v));
const setIcon=(el,id)=>el.querySelector('use').setAttribute('href','#'+id);
const svg=id=>`<svg><use href="#${id}"/></svg>`;
function size(){
  const W=window.innerWidth,H=window.innerHeight,small=matchMedia('(max-width:720px),(max-aspect-ratio:10/11)').matches,short=H<=610&&W>720;
  const top=small?111:short?55:Math.max(72,H*.025+60),bottom=small?Math.max(116,Math.min(148,.09*H+59)):short?57:Math.max(73,.03*H+55);
  const avail=H-top-bottom,dh=clamp(available()*.054,16,40);
  function available(){return Math.max(80,Math.min(small?W*.89:W-Math.max(251,W*.23),avail))}
  const maxH=Math.max(90,avail-dh-23);
  let w=small?Math.min(W*.876,maxH*1.07):Math.min(W-Math.max(252,W*.232),maxH*1.116);
  let h=small?Math.min(maxH,w*1.17):Math.min(maxH,w*1.03);
  if(small&&H<440){h=Math.max(105,H-219);w=Math.min(W*.76,h*1.64)}
  const d=Math.min(devicePixelRatio||1,2.1,Math.sqrt(3050000/(W*H)));
  const y=Math.round(top+(avail-h-dh-18)*.46+9),x=Math.round((W-w)/2);
  V={x,y,W,H,w,h,d,dh,drain:y+h+Math.max(15,h*.036)};
  for(const c of [floor,fx]){c.width=Math.round(W*d);c.height=Math.round(H*d);c.getContext('2d').setTransform(d,0,0,d,0,0)}
  RR.room(floor.getContext('2d'),V);
  RR.bathhouse(floor.getContext('2d'),V);
  Object.assign(cloth.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px',borderRadius:'3px'});
  fabric.size(w*Math.max(1.55,d),h*Math.max(1.55,d));needsDraw=true;
 }
function pick(k,notify=true){
  tool=k;wash.tool=k;wash.sy=0;wash.sx=0;show=!done;
  for(let i=0;i<tools.length;i++)toggle($('tool'+i),k===i);
  if(notify)hint('tip'+k);
}
function setRug(k,secret=false){
  const entry=RR.prints.byId.get(k);
  if(entry?.material&&!imgs[k])imgs[k]=RR.prints.render(entry);
  const previous=key;key=k;fabric.change(k);
  if(previous!==k&&RR.prints.byId.get(previous)?.material)delete imgs[previous];
  album.select(k,secret);
}
async function loadRug(k,secret=false){
  const entry=RR.prints.byId.get(k);
  if(entry&&entry.animal<0&&!imgs[k]&&plateUrls[k]){
    const request=++loadVersion;$('loading').hidden=false;
    try{await ensureImg(k)}catch(e){if(request===loadVersion){$('loading').hidden=true;hint('failed',4)}return}
    if(request!==loadVersion)return;$('loading').hidden=true;
  }
  demo(true);setInspect(false);setRug(k,secret);reset(false);audio.tap();
}
function release(){
  wash.up();const p=pointer;pointer=null;
  if(p!=null&&stage.hasPointerCapture(p))stage.releasePointerCapture(p);
  document.body.classList.remove('working');audio.update(wash,cursor,done);
}
function compare(before){comparing=before;needsDraw=true}
function reset(intro=false){
  release();wash.reset(intro,RR.prints.byId.get(key));items=[];done=false;finishTime=-1;comparing=false;show=true;
  demonstration=playing;album.restart();
  $('end').hidden=true;$('amount').textContent='0%';cursor={x:.5,y:intro?.619:.178};
  pick(intro?4:1,false);hint(wash.deep?'':intro?'tip4':'fresh',6);
  needsDraw=true;
}
function end(){
  if(done)return;release();done=true;show=false;finishTime=elapsed;wash.finish();audio.win();
  const title=album.complete(!demonstration);$('end').querySelector('b').title=title;
  for(const b of $('tools').children)b.classList.remove('recommended');
  $('end').hidden=playing;hint('');needsDraw=true;$('amount').textContent='100%';$('bar').style.width='100%';
}
function hide(on){clean=on;document.body.classList.toggle('clean',on);$('hud').inert=on}
function demo(stopOnly=false){
  if(playing||stopOnly){
    playing=false;compare(false);release();if(done)$('end').hidden=false;
    loc.demo(false);return;
  }
  playing=true;at=0;currentShot=-1;setInspect(false);reset(!RR.prints.byId.get(key)?.material);hint('');
  loc.demo(true);
}
const shots=[[0,1.12,4,.5,.618,1.036],[1.38,3.03,1,.157,.005,1],[3.22,4.8,2,.16,0,1],[5.01,6.89,3,.157,.05,.964],[7.05,9.18,4,.163,-.008,1.045],[9.41,10.8,5,.755,0,1.017],[11.06,13.45,4,.831,-.016,1.05]];
const deepShots=[];
for(const [k,lanes,duration] of [[0,5,.54],[1,4,.81],[2,4,.77],[3,5,.98],[4,3,.93],[5,5,.84]]){
  for(let i=0;i<lanes;i++){
    const from=deepShots.length?deepShots[deepShots.length-1][1]+.08:0;
    deepShots.push([from,from+duration,k,(i+.5)/lanes,-.018,1.045]);
  }
}
function play(t,dt){
  const moves=wash.deep?deepShots:shots,stopAt=wash.deep?moves[moves.length-1][1]+.07:13.52;
  if(t>=stopAt+3.98){demo(true);return}
  if(t>=stopAt){
    release();show=false;
    if(!done&&wash.progress>.976)end();
    if(t>stopAt+1.88&&t<stopAt+2.55){if(!comparing)compare(true)}else if(comparing)compare(false);
    return;
  }
  let j=moves.findIndex(s=>t<=s[1]);if(j===-1){release();return}
  const [start,stop,k,x,y,to]=moves[j];
  if(t<start){release();show=false;return}
  const f=sat((t-start)/(stop-start)),q=.46*f+.54*f*f*(3-2*f);
  cursor={x:x+(wash.deep?(k===3?.009*Math.sin(q*24):0):k===3?.068*Math.sin(q*27):k===1||k===2?.044*Math.sin(q*14):0),y:mix(y,to,q)};show=true;
  if(j!==currentShot){currentShot=j;pick(k,false);wash.down(k,x,y);audio.tap()}
  wash.stroke(cursor.x,cursor.y,dt);
}
function setInspect(on){inspect=on;toggle($('zoom'),on);if(on)hint('inspect')}
function lens(){
  const {x,y,w,h,W,H}=V,z=Math.min(112,w*.22),u=clamp(x+w*cursor.x+(cursor.x>.59?-1:1)*(z+20),z+5,W-z-5),v=clamp(y+h*cursor.y-z*.88,z+6,H-z-6);
  g.save();g.beginPath();g.arc(u,v,z,0,Math.PI*2);g.clip();g.fillStyle='#8a7559';g.fillRect(u-z,v-z,2*z,2*z);
  g.drawImage(cloth,u-cursor.x*w*2.58,v-cursor.y*h*2.58,w*2.58,h*2.58);
  g.strokeStyle='#163337eb';g.lineWidth=10;g.stroke();g.strokeStyle='#d0efe2';g.lineWidth=4;g.stroke();g.restore();
}
function animate(dt){
  if(album.visible||$('help').open){audio.live=false;audio.drain=0;return}
  elapsed+=dt;if(deadline<elapsed&&$('tip').textContent)hint('');
  if(playing){play(at,dt);at+=dt}
  else if(wash.active){
    wash.scrape*=Math.exp(-dt*6);
    if(elapsed-stampTime>.035&&[1,2,3].includes(tool))wash.stroke(cursor.x,cursor.y,dt);
  }
  if(!done&&wash.touched){
    if(dt>.035){wash.tick(dt/2);wash.tick(dt/2)}else wash.tick(dt);
    if(wash.changed)wash.pack();
    if(!playing&&!wash.active&&wash.progress>=.982)end();
    needsDraw=true;
  }else{
    wash.clock+=dt;
    if(done){
      const fade=Math.exp(-dt*5.5);wash.flow*=fade;wash.runoff=0;
      for(let j=0;j<wash.exit.length;j++)wash.exit[j]*=fade;
    }
  }
  audio.update(wash,cursor,done);
  if(needsDraw){
    fabric.draw(wash,comparing?1:0);needsDraw=false;
    if(!done){
      const k=wash.deep?wash.advice:null;
      if(k)album.guide(k);
   const suggested=({deep:1,shampoo:2,scrub:3,blade:4,rinse:1,dry:5})[k];
      for(let i=0;i<6;i++)$('tool'+i).classList.toggle('recommended',!playing&&i===suggested&&i!==tool);
    }
    const progress=comparing?0:done?100:Math.min(99,Math.floor(wash.progress*100));
    if($('amount').textContent!==progress+'%')$('amount').textContent=progress+'%';
    if($('bar').style.width!==progress+'%')$('bar').style.width=progress+'%';
  }
  g.clearRect(0,0,V.W,V.H);
  if(!comparing){
    if(wash.deep)RR.surfaceDetail(g,V,wash);
    RR.liquid(g,V,wash);
    if(show&&!done&&!inspect)RR.equipment(g,V,wash,cursor,playing,done);
    RR.flecks(g,V,wash,items,dt,cursor);
    if(done&&elapsed-finishTime<1.87){
      const f=(elapsed-finishTime)/1.87,r=RR.seed(78);
      for(let i=0;i<42;i++){
        const u=r(),v=r(),q=Math.max(0,1-8*Math.abs(f-.07-u*.74-.07*v));if(q<=0)continue;
        const x=V.x+u*V.w,y=V.y+v*V.h,z=(4+r()*13)*q;RR.haze(g,x,y,z*2.2,'#ffffe4cb');
        RR.line(g,'white',1.9,x-z,y,x+z,y);RR.line(g,'white',1.9,x,y-z,x,y+z);
      }
    }
  }
  RR.petals(g,V,elapsed,done?elapsed-finishTime:-1,comparing);if(inspect)lens();
}
function coord(e){return {x:clamp((e.clientX-V.x)/V.w,-.075,1.075),y:clamp((e.clientY-V.y)/V.h,-.065,1.08)}}
function inside(e){return e.clientX>=V.x-10&&e.clientX<=V.x+V.w+10&&e.clientY>=V.y-13&&e.clientY<=V.drain+V.dh}
function start(e){
  if(!e.isPrimary||e.button!==0||pointer!==null)return;
  if(clean){hide(false);return}
  if($('rugs').classList.contains('show')){$('rugs').classList.remove('show');toggle($('shelf'),false);return}
  if(playing)demo(true);
  if(!inside(e))return;
  audio.unlock();cursor=coord(e);if(done||inspect)return;
  pointer=e.pointerId;stage.setPointerCapture(pointer);show=true;document.body.classList.add('working');
  wash.down(tool,cursor.x,cursor.y);stampTime=elapsed;audio.tap();hint('');
}
function move(e){
  if(!e.isPrimary||playing)return;
  if(pointer===null){
    if(inside(e)&&(!wash.intro||wash.touched||inspect||tool!==4)){cursor=coord(e);show=true}
    else if(wash.touched&&!inside(e))show=false;
    return;
  }
  if(e.pointerId!==pointer)return;
  cursor=coord(e);wash.stroke(cursor.x,cursor.y,clamp(elapsed-stampTime,.006,.063));stampTime=elapsed;
}
stage.addEventListener('pointerdown',start);stage.addEventListener('pointermove',move);
stage.addEventListener('pointerup',e=>{if(e.pointerId===pointer){move(e);release()}});
for(const k of ['pointercancel','lostpointercapture'])stage.addEventListener(k,e=>{if(e.pointerId===pointer)release()});
stage.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('blur',()=>{release();compare(false)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){release();audio.live=false;audio.drain=0}});
function choose(i){demo(true);if(done)reset(false);setInspect(false);pick(i);audio.tap()}
function sound(){
 audio.mute(audio.enabled);toggle($('audio'),audio.enabled);setIcon($('audio'),audio.enabled?'speaker':'muted');
 const msg=audio.enabled?'soundOn':'soundOff';$('audio').title=word(msg)+' (M)';$('audio').setAttribute('aria-label',word(msg));hint(msg,1.2);if(audio.enabled)audio.tap();
}
async function upload(file){
  if(!file)return;const request=++loadVersion;
  try{
    const blob=URL.createObjectURL(file),im=new Image();
    try{im.src=blob;await im.decode()}finally{URL.revokeObjectURL(blob)}
    if(request!==loadVersion)return;
    const c=document.createElement('canvas');c.width=c.height=1570;const b=c.getContext('2d');
    b.drawImage(imgs.yuzu,0,0,c.width,c.height);b.fillStyle='#63384a';b.fillRect(91,91,1388,1388);
    b.strokeStyle='#f2c66d';b.lineWidth=6;b.strokeRect(95,95,1380,1380);
    const w=im.naturalWidth,h=im.naturalHeight,len=Math.min(w,h);b.filter='saturate(1.13) contrast(1.04)';b.drawImage(im,(w-len)/2,(h-len)/2,len,len,105,105,1360,1360);
    imgs.photo=c;
   demo(true);setInspect(false);setRug('photo');reset(false);hint('uploaded');
  }catch(err){hint('failed',5)}
}
function download(){
 const a=document.createElement('canvas');a.width=2060;a.height=1104;const ctx=a.getContext('2d');ctx.fillStyle='#ffeedf';ctx.fillRect(0,0,a.width,a.height);
 for(let i=0;i<2;i++){
   fabric.draw(wash,i===0?1:2);ctx.drawImage(cloth,25+1010*i,78,1000,1000);
   ctx.fillStyle='#593040';ctx.font='900 34px Nunito, sans-serif';ctx.fillText(word(i===0?'before':'after'),26+1010*i,53);
 }needsDraw=true;
 a.toBlob(blob=>{if(!blob)return;const el=document.createElement('a');el.href=URL.createObjectURL(blob);el.download='Rug-Reveal-'+key+'.png';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),45000)},'image/png');
}
function setup(){
 tools.forEach(([title,description],i)=>{
  const b=document.createElement('button');b.id='tool'+i;b.title=title+' ('+(i+1)+')';const pic=icon(i);
  b.innerHTML=`<img alt="" src="${pic}"><span>${title}</span>`;b.onclick=()=>choose(i);$('tools').append(b);
  const p=document.createElement('p');p.innerHTML=`<img alt="" src="${pic}"><span><b>${title}.</b> ${description}</span>`;$('instructions').append(p);
 });
 album=RR.album(imgs,word,loadRug,()=>{if(album.visible)$('album').close();$('file').click()},thumbUrls);
 loc.apply(playing,audio.enabled);album.language();
 $('lang').onchange=e=>{loc.set(e.target.value,playing,audio.enabled);album.language()};
  for(const dialog of [$('album'),$('help')]){
   dialog.addEventListener('close',()=>{prev=0;needsDraw=true});
   new MutationObserver(()=>{if(dialog.open){release();audio.live=false;audio.drain=0}}).observe(dialog,{attributeFilter:['open']});
 }
 $('watch').onclick=()=>demo();$('reset').onclick=()=>{demo(true);setInspect(false);reset(false)};
 $('guide').onclick=()=>{release();$('help').showModal()};$('audio').onclick=sound;
 $('zoom').onclick=()=>{demo(true);release();setInspect(!inspect)};
 $('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(document.fullscreenEnabled)document.documentElement.requestFullscreen().catch(()=>hint('noFull'))};
 if(!document.fullscreenEnabled)$('full').hidden=true;
 $('upload').onclick=()=>$('file').click();$('file').onchange=e=>{upload(e.target.files[0]);e.target.value=''};
 $('download').onclick=download;
 $('next').onclick=()=>loadRug(album.next());
 const hold=$('compare');hold.onpointerdown=e=>{hold.setPointerCapture(e.pointerId);compare(true)};hold.onlostpointercapture=hold.onpointercancel=hold.onpointerup=()=>compare(false);
 hold.onkeydown=e=>{if(e.key===' '||e.key==='Enter')compare(true)};hold.onkeyup=hold.onblur=()=>compare(false);
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#audio'))audio.unlock()},{capture:true});
 document.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.metaKey||e.ctrlKey||$('help').open||album.visible||e.target===$('lang'))return;
  if(e.key.toLowerCase()==='b'){album.open();return}
  const k=e.key.toLowerCase();if(k!=='m')audio.unlock();if(k==='h')hide(!clean);if(k==='escape'){hide(false);demo(true);setInspect(false);$('rugs').classList.remove('show')}
  if(k==='m')sound();if(k==='z')$('zoom').click();if(k==='f')$('full').click();if(k==='r')$('reset').click();if(/^[1-6]$/.test(k))choose(+k-1);
 });
 window.addEventListener('resize',()=>{release();size()});
}
async function init(){
 const startKey=location.hash.slice(1);
 if(window.plates){
  await Promise.all(Object.entries(window.plates).map(async ([k,url])=>{let image=new Image();image.src=url;await image.decode();imgs[k]=image}));
  delete window.plates;
 }else{
  plateUrls=window.plateUrls||{};thumbUrls=window.thumbUrls||{};
  delete window.plateUrls;delete window.thumbUrls;
  const need=new Set(['earth','tufts','yuzu']);
  if(plateUrls[startKey])need.add(startKey);
  await Promise.all([...need].map(ensureImg));
 }
 fabric=new Fabric(cloth,imgs,opts.has('cpu'));setup();size();setRug('yuzu');reset(true);
 if(rugOrder.includes(startKey)){setRug(startKey);reset(false)}
 if(startKey==='mystery')$('shuffle').click();
 if(startKey==='daily')$('daily').click();
 if(startKey==='last'){
  for(const x of [.164,.836]){wash.down(4,x,0);wash.stroke(x,1.03,1);wash.up()}
  wash.wave=wash.foam=wash.sludge=0;wash.exit.fill(0);wash.flow=0;wash.suds.fill(0);wash.water.fill(0);wash.silt.fill(0);wash.pack();hint('last',10);
 }
 animate(0);$('loading').hidden=true;
 if(capture){
  const samples=1470;audio.targetPan=0;
  window.rugCapture={begin:()=>{demo();hide(true)},step:(dt=1/30)=>{
    animate(dt);const a=new Float32Array(samples),b=new Float32Array(samples);audio.synth(a,b,44100);
    const p=new Int16Array(samples*2);for(let i=0;i<samples;i++){p[i*2]=a[i]*32767;p[i*2+1]=b[i]*32767}
    const raw=new Uint8Array(p.buffer);
    return {audio:btoa(String.fromCharCode(...raw)),p:wash.progress,done,t:at,tool,flow:wash.flow};
  },get game(){return {V,wash,done,playing,tool,key,render:fabric.gl?'WebGL2':'Canvas',audio:audio.enabled}}};
 }else{
   function tick(ms){const dt=prev?clamp((ms-prev)/1000,0,.067):0;prev=ms;animate(dt);requestAnimationFrame(tick)}
   requestAnimationFrame(tick);
 }
}
init().catch(e=>{$('loading').textContent='Unable to load the rug. '+e.message;console.error(e)});
})();
