// Draw the same pattern at thumbnail or textile resolution. Every pattern has a
// stable ID, so a saved favourite survives reordering or changing the language.
RR.prints=(()=>{
 'use strict';
 const {sin,cos,PI}=Math, TAU=2*PI;
 const animals=[
  ['Red panda','レッサーパンダ','레서판다','#d6572c','#712e34'],['Sea otter','ラッコ','해달','#ac7057','#633943'],
  ['Snow bunny','雪うさぎ','눈토끼','#fff6ef','#f4a9bc'],['Tiger cub','子トラ','아기 호랑이','#ffab31','#60302e'],
  ['Frog','カエル','개구리','#85c956','#347e59'],['Shiba','柴犬','시바견','#ef963a','#9c4526'],
  ['Penguin','ペンギン','펭귄','#263558','#f1f3e9'],['Bear','クマ','곰','#ad6941','#6b353c'],
  ['Calico','三毛猫','삼색 고양이','#fff2d6','#ae583c'],['Panda','パンダ','판다','#fff6e8','#372c41'],
  ['Fox','キツネ','여우','#f87729','#78342d'],['Hamster','ハムスター','햄스터','#e6a24e','#9b462b'],
  ['Koala','コアラ','코알라','#97b0ba','#4a5b6c'],['Raccoon','アライグマ','너구리','#958579','#463648'],
  ['Chick','ひよこ','병아리','#ffdd43','#f88c28'],['Spotted seal','アザラシ','물범','#cfdfde','#657e90'],
  ['Squirrel','リス','다람쥐','#c17038','#722b29'],['Lamb','子ひつじ','아기 양','#fff7e4','#efc094'],
  ['Black cat','黒猫','검은 고양이','#413653','#1b2036'],['Puppy','子犬','강아지','#ffe9b4','#854332']
 ];
 // sky, distant colour, water/table, selvedge, accent
 const scenes=[
  ['Lantern parade','提灯まつり','등불 축제','#132854','#ad427b','#553b64','#ae2448','#ffb246'],
  ['Sakura picnic','お花見','벚꽃 소풍','#6bc7d4','#f5ded9','#b4d078','#ef7193','#feefbb'],
  ['Ramen shop','ラーメン屋','라멘 가게','#1c7072','#144359','#a54725','#cf3428','#ffba37'],
  ['Rainy garden','雨の庭','비 오는 정원','#365588','#79d0d1','#337f84','#574794','#ffd74c'],
  ['First snow','初雪','첫눈','#393c89','#f897ae','#b0daee','#096482','#f04051'],
  ['Matcha house','抹茶茶屋','말차 찻집','#316e53','#a7cf7e','#58785b','#156452','#ffc779'],
  ['Kite flight','凧あげ','연날리기','#1f77bd','#b5f3ee','#348b98','#20509c','#ff784c'],
  ['Coral coast','サンゴの海','산호 바다','#107c99','#79e6de','#0c718f','#164678','#ff885c'],
  ['Berry bakery','いちごケーキ','딸기 케이크','#f0537e','#ffb593','#ffdee1','#b52a5c','#ffe081'],
  ['Bamboo path','竹林','대나무 숲','#166064','#c7dd69','#276953','#085c53','#ffcb52'],
  ['Harvest moon','お月見','한가위 달','#17264b','#775999','#393268','#282960','#ffca4a'],
  ['Yuzu springs','ゆず温泉','유자 온천','#398bb1','#ffcd92','#36b9af','#0f646d','#ff9b1a'],
  ['Maple valley','もみじ谷','단풍 계곡','#b42332','#ffb341','#a2373f','#862338','#ffba37'],
  ['Koi pond','錦鯉の庭','잉어 연못','#197895','#73dac5','#196a92','#095070','#ff8146'],
  ['Milky Way','天の川','은하수','#151b57','#7151ab','#382267','#37215b','#6ee9e4'],
  ['Sunday library','日曜図書館','일요일 도서관','#713e52','#da7b40','#803837','#254866','#ffb43e']
 ];
 const base=['yuzu','fuji','dango','plume','royal','pond'];
 const entries=base.map((id,i)=>({id,i,animal:-1,scene:-1,material:0,spill:0}));
 for(let a=0;a<animals.length;a++)for(let j=0;j<scenes.length;j++){
  // Interleave the gallery so adjacent tiles show different animals and settings.
  const animal=(j+7*a)%20,scene=(j+3*animal)%16;
  entries.push({id:`m${String(animal+1).padStart(2,'0')}-${String(scene+1).padStart(2,'0')}`,i:entries.length,animal,scene,
    material:1+(animal*2+scene)%3,spill:1+(animal+Math.floor(scene/3))%3});
 }
 const byId=new Map(entries.map(e=>[e.id,e]));
 function render(rec,res=1560){
  const C=document.createElement('canvas');C.width=C.height=res;
  const g=C.getContext('2d',{alpha:false}),s=rec.scene,a=rec.animal;
  const [,,,sky,air,floor,rim,accent]=scenes[s],[,,,fur,mark]=animals[a];
  const dark='#402536',cream='#fff2cd',white='#fffaf0',rose='#fd718b',red='#d93745',mint='#69dbbd',gold='#ffbe36',green='#29715c';
  const rand=RR.seed(7777+rec.i*391);g.scale(res/1000,res/1000);g.lineCap='round';g.lineJoin='round';
  function draw(c,e,w=7){if(c){g.fillStyle=c;g.fill()}if(e){g.lineWidth=w;g.strokeStyle=e;g.stroke()}}
  function shape(d,c,e=dark,w=7){const p=new Path2D(d);if(c){g.fillStyle=c;g.fill(p)}if(e){g.strokeStyle=e;g.lineWidth=w;g.stroke(p)}}
  function oval(x,y,w,h,c,e=null,b=7,r=0){g.beginPath();g.ellipse(x,y,w,h,r,0,TAU);draw(c,e,b)}
  function dot(x,y,r,c,e,b){oval(x,y,r,r,c,e,b)}
  function box(x,y,w,h,r,c,e,b){g.beginPath();g.roundRect(x,y,w,h,r);draw(c,e,b)}
  function line(c,w,...p){RR.line(g,c,w,...p)}
  function place(x,y,z,rot,fn){g.save();g.translate(x,y);g.rotate(rot);g.scale(z,z);fn();g.restore()}
  function sides(fn){for(const sign of [-1,1]){g.save();g.scale(sign,1);fn(sign);g.restore()}}
  function star(x,y,r,c=cream){place(x,y,r,0,()=>shape('M0 -1Q.08 -.13 .81 0Q.07 .09 0 1Q-.08 .1 -.81 0Q-.06 -.14 0 -1',c,null))}
  function flower(x,y,r,c,rotation=0){place(x,y,r,rotation,()=>{
   for(let i=0;i<5;i++){
    shape('M0 0C-.74 -.62 -.31 -1.28 0 -.84C.35 -1.25 .72 -.62 0 0',c,dark,.047);
    line('#bc405d',.035,0,-.12,0,-.46);dot(0,-.48,.055,'#d34d5b');g.rotate(TAU/5)
   }dot(0,0,.16,gold,dark,.04);
  })}
  function leaf(x,y,r,c,rot){place(x,y,r,rot,()=>{shape('M0 0Q-.66 -.48 0 -1.1Q.68 -.47 0 0',c,dark,.045);line(cream,.032,0,-.12,0,-.82)})}
  function cloud(x,y,k,c=cream){place(x,y,k,0,()=>{box(-108,0,216,28,14,c);box(-68,-23,132,30,15,c);box(-27,37,105,9,4,c)})}
  function lantern(x,y,k){place(x,y,k,0,()=>{
   box(-36,-83,72,166,9,dark);line(gold,10,0,83,0,106);box(-14,100,28,37,6,red,dark,4);
   oval(0,0,61,76,'#ff6347',dark,8);oval(0,2,45,70,'#ff993f');oval(0,5,31,66,'#ffcf70');
   for(let j=-2;j<=2;j++)shape(`M-54 ${j*23} Q0 ${j*27+12} 54 ${j*23}`,null,'#ce482f',4);
   flower(0,0,31,cream,.1);
  })}
  function berry(x,y,k){place(x,y,k,0,()=>{
   shape('M0 53C-44 50 -71 -48 0 -40C76 -50 41 50 0 53',red,dark,5);
   for(let j=-1;j<=1;j++)leaf(0,-27,25,green,j*1.3);for(let i=-1;i<=1;i++){dot(i*21,-8,3,cream);dot(i*12,14,3,cream)}
  })}
  function citrus(x,y,r){dot(x,y,r,'#f58c1d',dark,5);oval(x,y-r*.11,r*.89,r*.8,'#ffcd39');leaf(x,y-r*.73,r*.87,green,1.26);oval(x-r*.32,y-r*.43,r*.22,r*.11,white);dot(x+r*.39,y+r*.15,r*.054,'#d96b1f')}
  function fish(x,y,k,rot){place(x,y,k,rot,()=>{
   shape('M-51 -1Q-86 -44 -94 -20Q-78 1 -95 27Q-82 35 -51 3',cream,dark,5);oval(0,0,63,33,white,dark,5);oval(-22,-6,22,18,red);oval(34,-10,17,17,'#ff883e');dot(47,-3,5,dark);oval(-1,24,18,9,gold,dark,3,-.4);
  })}
  function waves(y,shade){for(let row=0;row<5;row++)for(let x=-30+(row%2)*82;x<=1100;x+=164){for(const r of [89,66,43,20])dot(x,y+row*70,r,shade,cream,4)}}
  function maple(x,y,k,rot){place(x,y,k,rot,()=>{shape('M0 27L-49 22L-26 9L-47 -27L-15 -9L0 -58L15 -8L47 -27L26 9L49 22L2 27Z',rand()<.5?'#ff9c25':'#f34527',dark,3.6);line(cream,3,0,51,0,-29)})}
  function book(x,y,k,c){place(x,y,k,0,()=>{box(-53,-18,106,36,9,c,dark,5);box(-45,-11,98,21,4,cream,dark,3);line('#bf8262',2,-28,0,46,0)})}
  function mountain(x,y,k){place(x,y,k,0,()=>{
    shape('M-455 231L-64 -142Q0 -156 70 -142L461 231','#426791',dark,8);
    shape('M-212 0L-64 -143Q0 -156 70 -143L224 0L75 -55L115 2L0 -65L-75 -10L-63 -72Z',white,dark,5)
  })}
  function skyArt(){
   box(0,0,1000,1000,0,RR.grad(g,0,0,0,860,sky,air));
   if([1,4,6,10,11,12].includes(s)){dot(683,259,150,'#ffdf8e',cream,9);mountain(378,378,1.25);cloud(254,229,.86);cloud(747,418,1.32)}
   if(s===0||s===14||s===10){
    for(let i=0;i<121;i++){const x=80+rand()*840,y=76+rand()*660;star(x,y,3+rand()**3*18,rand()<.36?gold:white)}
    if(s===0){for(let i=0;i<17;i++){const x=i*65,y=498+rand()*130;box(x,y,72,310,1,'#242142');for(let j=0;j<5;j++)box(x+13,y+19+j*36,16,20,4,accent)}
     shape('M0 64 Q466 275 1000 72',null,dark,8);
     for(let i=0;i<7;i++){const x=108+131*i,y=106+Math.sin(i*PI/6)*61;line(dark,5,x,y-5,x,y+97);lantern(x,y+93,.72+.2*Math.cos(i*PI))}}
    if(s===14){for(let j=0;j<6;j++)line(cream,4,900-j*172,61,830-j*172,177+j%3*42);
      for(const [x,y,k] of [[246,289,1.06],[764,421,.77],[596,155,.45]])place(x,y,k,-.41,()=>{dot(0,0,102,accent,dark);oval(0,0,166,29,null,gold,21);oval(0,-12,138,25,null,cream,4)})}
   }
   if(s===2){for(let i=0;i<6;i++){const x=i*166;box(x,38,161,299,18,i%2?rim:'#a5222f',dark,6);oval(x+79,181,57,57,cream);shape(`M${x+40} 183q40 69 80 0Z`,red,null);for(let k=0;k<3;k++)line(red,6,x+61+19*k,149,x+65+19*k,168)}
    for(let j=0;j<12;j++)line('#583128',13,j*92,340,j*92,900);lantern(162,416,1.15);lantern(837,416,1.15)}
   if(s===8){for(let j=0;j<10;j++)box(j*100,0,51,664,1,'#ffe2da72');for(let j=0;j<8;j++)dot(j*126+56,103,79,cream,dark,5);
    for(let i=0;i<10;i++)berry(123+i*86,238+91*(i%3),.9)}
   if(s===5||s===15){for(let j=0;j<4;j++){
    for(let i=0;i<15;i++){
     const x=48+i*62,y=223+j*170,z=rand()*54+74;
     if(s===5)box(x,50,60,720,0,'#ffdd9b66',floor,5);
     else{box(x,y-z,56,z,5,[rim,teal(),accent,red,'#654776'][Math.floor(rand()*5)],dark,4);line(cream,6,x+9,y-z+17,x+46,y-z+17);line(cream,4,x+8,y-15,x+46,y-15);star(x+27,y-z*.43,14)}
    }box(37,220+170*j,923,23,4,'#a8563a',dark,6)
   }if(s===5){cloud(270,254,1.13,cream);cloud(752,379,.94,white)}}
   if(s===3){for(let i=0;i<130;i++){let x=rand()*1000,y=rand()*633;line('#effffbb0',4,x,y,x-11,y+29)}
    shape('M155 399Q472 -108 849 399Q763 329 657 395Q500 308 316 395Q233 358 155 399',accent,dark,10);
    shape('M315 390Q395 171 492 137Q626 205 657 391Q505 325 315 390',rose,dark,7);line(dark,10,497,139,497,113)}
   if(s===4){for(let k=0;k<10;k++){const x=100*k+34,y=280+rand()*240;for(let i=0;i<4;i++)shape(`M${x} ${y+i*51}l-78 112h156Z`,i%2?white:'#427177',dark,3)}for(let i=0;i<110;i++)dot(rand()*980,rand()*630,rand()*8,white)}
   if(s===6){for(const [x,y,k] of [[195,275,1],[721,250,.75],[380,172,.54]])place(x,y,k,.3,()=>{
     line(dark,4,0,100,26,152,-22,233,24,272);shape('M0 -109L86 -6L0 130L-84 -6Z',red,dark,6);shape('M0 -109L86 -6L-84 -6Z',gold,dark,4);line(cream,5,0,-96,0,118);flower(0,4,41,white)
    });cloud(835,184,.87);cloud(132,427,.58)}
   if(s===9){for(let j=0;j<15;j++){place(32+j*70,0,.91,rand()*.25-.1,()=>{for(let i=0;i<6;i++){box(0,167*i,43,166,10,j%2?'#438251':'#78ae43',dark,4);line('#c3dd71',6,9,167*i+12,9,167*i+146);leaf(24,167*i+6,96,j%3?teal():green,rand()*3-1.5)}})}}
   if(s===7||s===13){for(let i=0;i<62;i++)dot(rand()*990,rand()*920,rand()*27,null,'#cff8ea99',4);for(let j=0;j<7;j++)fish(143+j*114,207+(j%3)*108,.54+rand()*.42,rand()-.5)}
   if(s===1||s===12||s===3||s===11){
    for(let k=0;k<2;k++){
     g.save();if(k){g.translate(1000,0);g.scale(-1,1)}
     shape('M76 733Q118 212 469 58M125 399L64 182M193 258L365 220',null,'#63333a',22);
     for(let j=0;j<38;j++){const x=61+rand()**2*337,y=140+(1-x/399)*rand()*352;leaf(x,y,54,green,rand()*6);if(s===12)maple(x,y,1.25,rand()*6);else if(s===11)citrus(x,y,23+rand()*21);else flower(x,y,19+rand()*39,s===3?(j%2?'#b29de9':'#779cfa'):(j%2?white:'#ff9abb'),rand())}
     g.restore();
    }
   }
   box(0,661,1000,339,0,floor);
   if([6,7,11,13].includes(s))waves(745,floor);
   else for(let j=0;j<19;j++){
     line('#fff1d142',5,0,661+j*19,1000,661+j*19);
     if(s===1||s===8)line('#ffffff42',26,20+j*60,655,20+j*60,975);
   }
   if(s===0||s===9||s===10||s===15)for(let j=0;j<21;j++)star(83+rand()*834,96+rand()*460,10+rand()*21,accent);
  }
  function teal(){return '#26918a'}
  function friend(){
   const pointy=[0,3,5,8,10,13,16,18].includes(a),round=[1,7,9,11,12,17].includes(a);
   if(a===16){shape('M85 250C467 305 370 -92 251 45Q376 121 146 136Z',fur,dark,10);shape('M169 231Q321 212 301 132',null,cream,23)}
   oval(0,215,196,192,fur,dark,12);oval(0,229,142,146,cream,null);
   for(const side of [1,-1]){
    g.save();g.scale(side,1);
    if(pointy){shape('M78 -96 Q178 -254 216 -209Q249 -164 222 -17Z',a===0?cream:fur,dark,11);shape('M122 -97Q176 -184 195 -174Q203 -153 187 -69Z',a===0?mark:'#fb929c',null)}
    if(round){dot(166,-114,a===12?102:74,a===9?mark:fur,dark,10);dot(166,-114,a===12?62:43,a===9?'#786379':'#fea195')}
    if(a===2){oval(108,-167,55,136,fur,dark,10,.23);oval(109,-191,25,93,mark,null,0,.23)}
    if(a===19)oval(194,-20,89,146,mark,dark,11,-.29);
    if(a===4)dot(127,-123,78,fur,dark,10);
    if(a===6||a===14)oval(178,185,57,105,fur,dark,9,-.58);
    g.restore();
   }
   if(a===14)shape('M-41 -152Q-93 -258 -13 -198Q2 -249 33 -220Q48 -192 30 -145',fur,dark,9);
   oval(0,0,a===10?240:225,177,fur,dark,11);
   if(a===4)oval(0,84,181,86,'#e5f9a2');
   if(a===17){for(let j=0;j<15;j++)dot(171*cos(TAU*j/15),119*sin(TAU*j/15),60,white,'#cc9875',4);oval(0,16,167,124,mark,dark,7)}
   if(a===6)shape('M0 -64C-111 -207 -239 48 -132 125Q0 216 132 125C239 48 111 -207 0 -64Z',white,null);
   if(a===8){oval(-121,-100,74,55,'#f6a343',null,0,-.62);oval(152,-65,43,84,mark,null,0,-.55)}
   if(a===11||a===16)shape('M-161 103Q-131 45 -42 56Q-5 -152 37 56Q131 38 169 104Q0 234 -161 103Z',cream,null);
   if(a===5||a===10)shape('M-216 31Q-121 30 0 94Q107 30 216 31Q154 173 0 168Q-146 176 -216 31',cream,null);
   if(a===0||a===7||a===1||a===3||a===19)oval(0,67,107,78,cream);
   if(a===12)oval(0,39,43,52,mark,dark,4);
   if(a===13)shape('M-196 -63 Q-118 -73 0 -36 Q104 -86 197 -63Q125 100 0 25Q-155 100 -196 -63',mark,null);
   if(a===3||a===8||a===16){for(let j=-1;j<=1;j++)oval(j*44,-122-14*Math.abs(j),12,35,mark,null,0,j*.22)}
   if(a===18)dot(0,-111,19,'#f8c343');
   sides(sign=>{
    if(a===5||a===0)oval(89,-79,31,15,cream,null,0,.17);
    if(a===0){shape('M63 -57Q149 -95 202 11L151 -1L181 50Q72 7 63 -57Z',white,null);oval(101,-1,39,48,mark,null,0,-.41)}
    if(a===9)oval(94,-9,51,66,mark,null,0,-.61);
    if(a===3)for(let j=0;j<3;j++)shape(`M206 ${-57+j*41}l-58 13 54 11Z`,mark,null);
    if(a===15)for(let j=0;j<5;j++)dot(109+j*18,-89+Math.abs(j-2)*14,j%2?8:14,mark);
    if(a===4){dot(127,-123,52,cream,dark,5);dot(131,-117,29,dark);dot(140,-129,8,white)}
    if(a!==4){
     const eye=a===0?100:89;
     if((rec.i%6===1&&sign===1)||(rec.i%11===0))shape(`M${eye-22} 4q21 -30 44 0`,null,a===18||a===9||a===13?cream:dark,10);
     else{oval(eye,-2,24,32,dark,[18,0,13,9].includes(a)?cream:dark,4);oval(eye,13,15,10,'#834749');dot(eye-7*sign,-14,9,white);dot(eye+7*sign,3,4,white)}
    }
    oval(141,44,32,16,'#fa8392');for(let i=-1;i<=1;i++)line('#d0536a',3,134+i*12,49,139+i*12,39);
    if([1,8,15,18].includes(a))for(let i=0;i<3;i++)line(dark,6,180,42+i*19,240,28+35*i);
   });
   if(a===6||a===14)shape('M-38 29 Q-4 -4 38 29 Q15 77 0 72Q-22 66 -38 29','#ff9225',dark,6);
   else if(a===4)shape('M-97 27Q0 107 97 27',null,dark,9);
   else{
    if(a!==12)oval(0,22,20,13,[2,8,18,17].includes(a)?'#e9878b':dark,dark,4);
    const mouth=a===12?92:51;
    if((rec.i%5)===3||a===5)shape(`M-26 ${mouth+7} q28 82 53 -1Z`,rose,dark,6);
    shape(`M-42 ${mouth}q20 25 42 -2q22 27 42 2`,null,a===18?cream:dark,7);
   }
   if(s===4){shape('M-174 -119Q-119 -305 64 -228Q174 -210 176 -119',red,dark,9);box(-185,-146,370,63,29,cream,dark,8);dot(104,-226,46,white,dark,8);for(let j=-4;j<=4;j++)line('#e3b09f',5,j*34,-135,j*34,-97)}
   else if(s===11){box(-92,-192,184,52,19,cream,dark,7);line(teal(),10,-67,-171,59,-171);citrus(2,-199,38)}
   else if(s===8)berry(-120,-126,1.16);
   else if(s===12)maple(-119,-130,1.13,-.25);
   else if(s===15){for(let k of [-1,1])dot(89*k,2,61,null,'#734627',9);line('#734627',8,-26,2,26,2)}
   else if([0,1,3,5,9,13].includes(s)){leaf(128,-118,67,green,1.64);flower(134,-121,52,s===3?'#b3a8ff':rose,.27)}
   else{star(-135,-100,33,accent);star(-104,-129,18,white)}
   if([2,6,7,9,10,14].includes(s)){shape('M-137 143Q0 195 137 143L0 264Z',accent,dark,8);flower(0,197,29,white)}
  }
  function table(){
   if([2,5,11].includes(s)){
    const c=s===2?red:s===5?'#caeff1':'#bf6e3b';
    shape('M148 661 Q189 931 500 931Q811 931 852 661Z',c,dark,11);
    if(s===11){for(let j=0;j<12;j++)line('#824927',7,206+j*53,686,246+j*46,880)}
    else for(let j=0;j<10;j++)flower(227+61*j,816,25,s===5?rose:cream,j);
    oval(500,678,352,93,cream,dark,10);oval(500,680,330,73,[2,5].includes(s)?s===2?'#d16124':'#61a754':'#77dfcf',dark,5);
    if(s===2){
     for(let j=0;j<12;j++)shape(`M${245+j*26} 672q-22 44 26 20t29 23`,null,cream,10);
     for(let j=0;j<3;j++){oval(665+j*22,680-j*9,73,36,'#814a32',cream,4,-.14)}
     oval(319,694,61,38,white,dark,4);dot(316,693,27,gold);line(dark,9,592,715,949,476);line(dark,9,604,725,957,509);
    }else if(s===5){for(let j=0;j<7;j++)oval(500,683,70+j*34,19+5*j,null,'#acd766',4);leaf(506,713,104,cream,1.21);leaf(512,715,90,cream,-1.31)}
    else for(let j=0;j<5;j++)citrus(275+j*110,678+Math.sin(j*4)*27,33);
    for(let i of [177,810])shape(`M${i} 599c-74 -98 61 -109 -8 -199`,null,'#fff8e7bf',13);
   }else if(s===15){
    for(let j=0;j<4;j++)book(202,829-j*61,1.7,[mint,red,gold,rim][j]);
    shape('M500 718Q421 628 243 655L268 839Q407 804 500 886Q603 807 765 838L778 661Q576 606 500 718Z',cream,dark,11);line('#a67766',6,500,722,500,870);
    for(let j=0;j<5;j++){shape(`M291 ${687+j*26}q108 -11 174 41M533 ${728+j*26}q60 -57 190 -35`,null,'#b3806c',5)}
   }else if(s===8||s===1||s===10){
    oval(500,835,343,75,cream,dark,10);
    if(s===8){box(202,686,588,149,51,'#f08b81',dark,9);line(cream,34,214,763,781,763);for(let j=0;j<7;j++){dot(256+j*81,688,52,white,dark,4);berry(256+j*81,656,.78)}}
    else if(s===1){for(let j=0;j<3;j++){const x=320+j*180;shape(`M${x-79} 813q-21 -17 58 -161q24 -21 48 0q86 131 53 161Z`,white,dark,8);box(x-40,748,80,65,7,'#144952');flower(x,724,21,rose)}}
    else for(let j=0;j<3;j++)for(let k=0;k<4-j;k++)dot(302+129*k+j*65,801-j*78,63,[white,rose,cream][j],dark,6);
   }else if(s===0){
    for(let j of [174,826])lantern(j,688,1.33);
    place(500,766,1.24,-.23,()=>{dot(0,0,116,red,dark,9);dot(0,0,97,cream,dark,6);for(let j=0;j<18;j++)dot(106*sin(j*TAU/18),106*cos(j*TAU/18),4,dark);flower(0,0,71,rose);line('#955532',18,-119,-170,62,-17);line('#99542e',18,156,-134,-12,-13)})
   }else if(s===14){place(503,736,1.1,-.16,()=>{dot(0,0,123,'#ff84aa',dark,9);oval(0,0,277,51,null,cream,23);star(31,-58,43);star(-27,-32,22)})}
   else if(s===7||s===13){for(let j=0;j<5;j++)fish(145+j*177,734+74*(j%2),1.21,j%2?.24:2.93);if(s===13)for(let j=0;j<3;j++)flower(183+j*331,872,77,rose,.4)}
   else if(s===4){for(let j of [196,800]){dot(j,822,91,white,dark);dot(j,726,69,white,dark);dot(j-22,721,6,dark);dot(j+22,721,6,dark);line('#e87623',12,j,733,j+18,735);box(j-73,768,146,24,9,rim,dark,6)}}
   else if(s===6){cloud(350,727,1.95);cloud(738,803,1.51);place(452,694,1.12,-.21,()=>{shape('M-170 67L186 -72L73 95L-22 47L-61 86L-65 22Z',white,dark,8);line(rim,6,-64,22,186,-72,-22,47,-61,86)})}
   else if(s===9){for(let i=0;i<2;i++){let x=104+i*57;box(x,386,51,551,21,green,dark,7);for(let j=0;j<5;j++){line(cream,6,x,464+j*100,x+51,464+j*100);leaf(x+21,469+j*100,113,teal(),1+i*.36)}}}
   else if(s===12){for(let j=0;j<26;j++)maple(77+rand()*846,676+rand()*214,.7+rand()*.8,rand()*TAU)}
   else if(s===3){for(let j=0;j<12;j++)flower(91+68*j,753+88*sin(j),69,j%2?'#d092e2':'#8380e8',j)}
   for(let j of [-1,1]){const u=500+j*153,v=645+17*sin(rec.i+3*j);oval(u,v,56,46,fur,dark,8);line(dark,5,u-13,v+23,u-13,v+37);line(dark,5,u+12,v+23,u+12,v+37)}
  }
  function trim(){
   for(const [d,w,c] of [[0,78,rim],[0,10,dark],[14,6,cream],[60,8,accent],[71,6,dark]]){
    g.strokeStyle=c;g.lineWidth=w;g.strokeRect(d+w/2,d+w/2,1000-2*d-w,1000-2*d-w);
   }
   for(let side=0;side<4;side++){
    place(500,500,1,side*PI/2,()=>{
      for(let j=0;j<16;j++){
        let x=j*52-392;
        if(a%4===0)shape(`M${x-21} -460l21 -16 21 16-21 16Z`,j%2?accent:cream,dark,3);
        if(a%4===1)oval(x,-460,25,14,j%2?cream:accent,dark,3,j%2?.42:-.42);
        if(a%4===2){line(j%2?cream:accent,7,x-24,-474,x,-446,x+24,-474);dot(x,-470,5,white)}
        if(a%4===3){dot(x,-460,18,j%2?cream:accent,dark,3);dot(x,-461,8,rim)}
        if(j%4===0)star(x,-460,12,white);
      }
      dot(-441,-441,47,accent,dark,6);dot(-441,-441,38,cream,dark,3);flower(-441,-441,33,rim,s*.6);
    })
   }
  }
  skyArt();place(500+13*sin(rec.i*4.21),a===2?497:458+cos(s*4.2)*13,.97+.065*sin(s*5),sin(rec.i*7.39)*.104,friend);table();trim();
  return C;
 }
 return {base,entries,byId,scenes,animals,render};
})();
