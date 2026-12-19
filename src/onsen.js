RR.locale=function(opts){
 const {$,tools}=RR;
 const rows={
  soundOn:['Sound on','サウンド：オン','소리 켜짐'],soundOff:['Sound off','サウンド：オフ','소리 꺼짐'],
  shelf:['Choose a rug','ラグを選ぶ','러그 고르기'],reset:['Start fully dirty','汚れた状態に戻す','처음부터 다시'],full:['Fullscreen','全画面表示','전체 화면'],zoom:['Inspect fibres','繊維を拡大','섬유 확대'],
  status:['Clean','きれい','깨끗해요'],rugs:['Rugs','ラグ','러그'],play:['Play demo','お手本を見る','시범 보기'],stop:['Stop demo','お手本を終了','시범 종료'],guide:['How to play','遊び方','게임 방법'],
  upload:['Weave a photo into a rug','写真をラグにする','사진으로 러그 만들기'],photoTag:['Photo','写真','사진'],
  yuzu:['Yuzu bath · Calico','ゆず湯の三毛猫','유자탕의 삼색 고양이'],fuji:['Fuji · Shiba','富士山と柴犬','후지산과 시바견'],dango:['Moon rabbit · Dango','月うさぎとお団子','달토끼와 당고'],plume:['Peacock','クジャク','공작새'],pond:['Koi pond','錦鯉の池','비단잉어 연못'],royal:['Royal medallion','メダリオン','메달리온'],photo:['Your photo','あなたの写真','내 사진'],
  restored:['All clean!','ぴかぴか！','반짝반짝!'],compare:['Hold for before','長押しで洗う前に','꾹 눌러 세척 전 보기'],next:['Next rug','次のラグ','다음 러그'],download:['Save before and after','ビフォーアフターを保存','전후 사진 저장'],before:['Before','洗う前','세척 전'],after:['After','洗った後','세척 후'],
  fresh:['Pick a tool and drag anywhere','道具を選んで、ラグの上をなぞろう','도구를 고르고 러그를 쓸어 보세요'],last:['One last swipe. Pull straight down.','あとひと拭き！ 真下に引こう','마지막 한 번! 아래로 쭉 당겨요'],inspect:['Move over the rug to inspect the weave','ラグをなぞって織り目を見てみよう','러그 위를 움직여 짜임을 살펴보세요'],
  uploaded:['Find your photo under the mud!','泥の下の写真を見つけよう！','진흙 속 사진을 찾아보세요!'],failed:['Choose a JPEG, PNG or WebP picture.','JPEG・PNG・WebPの画像を選んでね','JPEG, PNG 또는 WebP 사진을 선택하세요'],noFull:['Fullscreen is unavailable here.','全画面表示にできません','전체 화면을 사용할 수 없어요'],
  tip0:['Lift the dust with a slow pass','ゆっくり動かしてほこりを吸おう','천천히 움직여 먼지를 빨아들여요'],tip1:['Drag to rinse the mud away','水で泥を吹き飛ばそう','물줄기로 진흙을 씻어 내요'],tip2:['Cover the rug with bubbles','ラグを泡で包もう','러그를 거품으로 덮어요'],tip3:['Work the brush in circles','くるくる回してこすろう','원을 그리며 문질러요'],tip4:['Pull the squeegee down to the drain','水切りワイパーを排水口まで引こう','물밀이를 배수구까지 쭉 당겨요'],tip5:['Lift the dirty water','汚れた水を吸い取ろう','더러운 물을 빨아들여요'],
  tool0:['Vacuum','掃除機','청소기'],tool1:['Jet wash','水洗い','물 분사'],tool2:['Foam','泡','거품'],tool3:['Scrub','ブラシ','솔질'],tool4:['Squeegee','水切り','물밀이'],tool5:['Extract','吸水','흡수'],
  help0:[tools[0][1],'乾いたラグのほこりを吸い取るよ。','마른 러그의 먼지와 모래를 빨아들여요.'],help1:[tools[1][1],'強い水流で泥を流すよ。','강한 물줄기로 진흙을 씻어 내요.'],help2:[tools[2][1],'洗剤の泡をたっぷり広げよう。','세제 거품을 두껍게 펴 발라요.'],help3:[tools[3][1],'回転ブラシで奥の汚れを浮かせるよ。','회전 솔로 깊이 밴 때를 빼요.'],help4:[tools[4][1],'汚れた水を排水口に押し流そう。','더러운 물을 배수구로 밀어내요.'],help5:[tools[5][1],'水を吸い取って毛並みを整えるよ。','물을 빨아들이고 결을 정돈해요.'],
  playArea:['Wash the rug','ラグを洗う','러그 세척'],toolbox:['Cleaning tools','お掃除道具','청소 도구'],close:['Close','閉じる','닫기'],language:['Language','言語','언어'],
  title:['Find the pattern','どんな柄かな？','어떤 무늬일까요?'],how:['Drag over the rug. Try a long stroke from the top down to the drain.','ラグの上をなぞってね。上から排水口まで一気に引いてみよう。','러그 위를 쓸어 보세요. 위쪽부터 배수구까지 한 번에 길게 당겨 보세요.'],
  explain:['Reset starts a fully dirty rug. Tap + to make a rug using your own photo. Your photo stays on your device.','リセットで泥だらけのラグに戻せるよ。＋で写真をラグにしよう。写真は端末の中だけで使うよ。','다시 시작하면 러그 전체가 진흙으로 덮여요. +를 눌러 내 사진으로 러그를 만들어요. 사진은 기기 안에서만 사용해요.'],
  keys:['1–6 tools · M sound · Z magnifier · R reset · H hide controls','1–6 道具 · M 音 · Z 拡大 · R リセット · H 表示切替','1–6 도구 · M 소리 · Z 확대 · R 초기화 · H 메뉴 숨기기'],back:['Back to the rug','ラグに戻る','러그로 돌아가기'],
  loading:['Weaving the rug…','ラグを織っています…','러그를 짜고 있어요…']
 };
 const langs=['en','ja','ko'];let remembered='';try{remembered=localStorage.getItem('mochi-lang')}catch{}
 let lang=[opts.get('lang'),remembered,navigator.language.split('-')[0],'en'].find(x=>langs.includes(x));
 const get=k=>rows[k]?.[langs.indexOf(lang)]??k;
 function label(el,k){el.setAttribute('aria-label',get(k));el.title=get(k)}
 function demo(on){const k=on?'stop':'play';label($('watch'),k);$('watch').querySelector('span').textContent=get(k);$('watch').querySelector('svg').innerHTML=on?'<path d="M6 6h12v12H6Z" fill="currentColor"/>':'<use href="#film"/>'}
 function apply(playing,sound){
  document.documentElement.lang=lang;$('lang').value=lang;document.title='Mochi Wash · '+['Rug Reveal','ラグのお風呂屋さん','러그 목욕탕'][langs.indexOf(lang)];
  for(const k of ['shelf','reset','full','zoom','download','guide','upload','compare','next','status','lang','stage','tools','rugs'])label($(k),({stage:'playArea',tools:'toolbox',lang:'language',rugs:'shelf'})[k]||k);
  $('stage').removeAttribute('title');$('tools').removeAttribute('title');$('rugs').removeAttribute('title');
  label($('audio'),sound?'soundOn':'soundOff');demo(playing);
  $('status').textContent=get('status');$('guide').querySelector('span').textContent=get('guide');$('upload').querySelector('span').textContent=get('photoTag');$('rugs').querySelector('h2').textContent=get('rugs');
  $('end').querySelector('b').lastChild.nodeValue=get('restored');$('compare').lastChild.nodeValue=get('compare');$('next').firstChild.nodeValue=get('next');
  document.querySelectorAll('[data-rug]').forEach(el=>{if(rows[el.dataset.rug])label(el,el.dataset.rug)});
  document.querySelectorAll('#instructions p').forEach((el,j)=>{
    const k='tool'+j,btn=$('tool'+j);label(btn,k);btn.title+=' ('+(j+1)+')';btn.querySelector('span').textContent=get(k);
    el.querySelector('b').textContent=get(k);el.querySelector('span').lastChild.nodeValue=' · '+get('help'+j);
  });
  label(document.querySelector('#help .x'),'close');document.querySelector('#help h1').textContent=get('title');
  document.querySelectorAll('#help form>p:not(#deepGuide)').forEach((e,j)=>e.textContent=get(['how','explain','keys'][j]));
  document.querySelector('#help .go').textContent=get('back');$('tip').textContent=get($('tip').dataset.key||'');
 }
 $('loading').querySelector('span').textContent=get('loading');
 return {apply,get,demo,set(code,playing,sound){if(!langs.includes(code))return;lang=code;try{localStorage.setItem('mochi-lang',lang)}catch{}apply(playing,sound)}};
};
RR.paw=function(g,x,y,r){
 RR.dot(g,'#a23c5b',x,y,r);RR.dot(g,'#fff3de',x,y,r*.86);RR.dot(g,'#fc7899',x,y+r*.24,r*.41,r*.29);
 for(let i=-1;i<2;i++)RR.dot(g,'#fc7899',x+i*r*.39,y-r*(i===0?.4:.23),r*.153,r*.18);
};
RR.blossom=function(g,u,v,r,angle=0){
 if(r<.01)return;g.save();g.translate(u,v);g.rotate(angle);g.scale(r,r);
 for(let j=0;j<5;j++){
   g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-.71,-.41,-.37,-1.31,0,-.85);g.bezierCurveTo(.39,-1.32,.72,-.44,0,0);
   g.fillStyle=RR.grad(g,0,0,0,-1,'#f38a9b','#ffbed1','#ffedf2');g.fill();g.strokeStyle='#ed879391';g.lineWidth=.027;g.stroke();
   RR.line(g,'#e66a82',.021,0,0,0,-.4);RR.dot(g,'#dc6681',0,-.42,.054);g.rotate(Math.PI*.4);
 }
 RR.dot(g,'#ffbc49',0,0,.145);g.restore();
};
RR.bathhouse=function(g,V){
 const {W,H,x,y,w,h}=V,r=RR.seed(72931);g.save();
 for(let i=0;i<2;i++){
  g.save();if(i){g.translate(W,H);g.scale(-1,-1)}
  const scale=Math.min(1,Math.max(x/270,W/1780),H/660);g.scale(scale,scale);g.translate(-5,-13);
  g.beginPath();g.moveTo(-31,349);g.bezierCurveTo(53,210,232,179,265,-44);g.lineWidth=9;g.strokeStyle='#a96561ad';g.stroke();
  RR.line(g,'#96585dab',4,0,182,98,192,195,124,351,56);
  for(const [a,b,s] of [[21,308,43],[19,221,49],[76,227,37],[118,183,36],[174,141,42],[232,82,30],[292,63,27],[260,29,38],[63,166,26],[12,150,28],[329,51,16],[146,161,15]]){
    g.save();g.translate(a,b);g.rotate(r()*5);RR.dot(g,'#88b7a2b0',s*.77,0,s*.95,s*.33,-.32);g.restore();RR.blossom(g,a,b,s,r()*6);
  }
  g.restore();
 }
 if(x>126)for(let i=0;i<20;i++){
   const u=(i%2?W-x:x*.41)+r()*x*.6,v=y+(.04+.9*r())*h;
   if(i%3===0){RR.blossom(g,u,v,7+r()*10,r()*6);continue}
   RR.dot(g,'#f998ac73',u,v,4+r()*4,2+r()*2,r()*5);
 }
 g.restore();
};
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
RR.petals=function(g,V,t,win,compare){
 if(compare||reduceMotion.matches)return;
 const {W,H,x}=V,{sin,cos,PI}=Math;
 for(let i=0;i<17;i++){
   const k=i*.618034%1,age=(t*(.046+.025*k)+i*.1377)%1;
   const xx=x*(.48+.32*sin(5*t*.21+i*2.575)+.17*sin(age*9+i));
   const u=i%2?xx:W-xx,v=H*age;
   g.save();g.translate(u,v);g.rotate(i+t*1.17);g.scale(.32+Math.abs(sin(i+t*2.5)),1);
   g.globalAlpha=RR.sat(Math.min(age,1-age)*8)*.87;
   g.beginPath();g.moveTo(0,8);g.bezierCurveTo(-8,0,-5,-13,0,-8);g.bezierCurveTo(5,-13,8,0,0,8);g.fillStyle=RR.grad(g,0,-10,0,8,'#fffbf6','#ff8ea7');g.fill();g.restore();
 }
 if(win>=0&&win<2.4){
   const r=RR.seed(196);g.save();g.globalAlpha=RR.sat((2.4-win)*1.78);
   for(let j=0;j<38;j++){
     const angle=r()*PI*2,dist=(1-Math.exp(-win*2.1))*(.49+r()*.56);
     const u=W*.5+cos(angle)*V.w*.75*dist,v=H*.45+sin(angle)*V.h*.67*dist+win*win*46;
     RR.blossom(g,u,v,(6+r()*11)*RR.sat(win*8),angle+win*2);
   }g.restore();
 }
};
