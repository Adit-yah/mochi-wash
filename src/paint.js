Object.assign(RR,(()=>{
'use strict';
const {seed,sat,clamp,mix,width}=RR,{min,max,abs,sin,cos,sqrt,PI,exp,floor,pow}=Math,TAU=2*PI;
function rect(g,c,x,y,w,h,r=0){g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
function grad(g,x,y,u,v,...cs){let a=g.createLinearGradient(x,y,u,v);cs.forEach((c,i)=>a.addColorStop(i/(cs.length-1),c));return a}
function dot(g,c,x,y,r,h=r,angle=0){g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,h,angle,0,TAU);g.fill()}
function line(g,c,w,...a){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.stroke()}
function poly(g,c,...a){g.fillStyle=c;g.beginPath();g.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.closePath();g.fill()}
function haze(g,x,y,r,c){const h=g.createRadialGradient(x,y,0,x,y,r);h.addColorStop(0,c);h.addColorStop(1,'transparent');g.fillStyle=h;g.fillRect(x-r,y-r,r*2,r*2)}
function screw(g,x,y,r){dot(g,'#0009',x+1,y+1,r*1.16);dot(g,grad(g,x-r,y-r,x+r,y+r,'#fff','#819292','#405052'),x,y,r);line(g,'#304149',r*.43,x-r*.58,y-r*.35,x+r*.58,y+r*.35)}
function drop(g,x,y,r,wet=1){
  dot(g,`rgba(9,46,56,${.17*wet})`,x+.48,y+.84,r,r*.85);dot(g,`rgba(233,255,255,${.43*wet})`,x,y,r,r*.84);
  if(r>1.7){dot(g,'#ffffffd4',x-r*.28,y-r*.43,r*.44,r*.15,-.47);dot(g,'#fffd',x+r*.24,y+r*.47,r*.35,r*.15,-.44)}
}
function room(g,V){
  const {W,H,x,y,w,h,drain,dh}=V,r=seed(55147),side=clamp(Math.min(w,h)*.337,108,242),ox=W/2-side*.46,oy=y+side*.12;
  g.save();g.fillStyle='#e9bbaa';g.fillRect(0,0,W,H);
  for(let i=-Math.ceil(W/side)-1;i<W/side+2;i++)for(let j=-Math.ceil(H/side)-1;j<H/side+2;j++){
    const a=ox+side*i,b=oy+side*.84*j,p=side-1.45,q=side*.84-1.45;
    if(a>W||a<-side||b>H||b<-side)continue;
    rect(g,'#fffdf5',a,b,p,q,5);rect(g,grad(g,a,b,a+p,b+q,'#ffded3','#fff1e6','#ffded2'),a+.88,b+1.5,p-1.9,q-2.7,5);
    rect(g,`rgba(118,148,153,${r()*.145})`,a,b,p,q,3);
    for(let k=0;k<375;k++){
      let u=r()*side,v=r()*.84*side,z=r()*1.3;dot(g,r()<.6?'#79959622':'#fafdef40',a+u,b+v,z*.81,z*.53);
    }
    line(g,'#ffffffa3',1.1,a+2,b+2,a+p-1,b+2);line(g,'#61747572',1.28,a+p-1,b+2,a+p-1,b+q,a+2,b+q);
  }
  g.fillStyle=grad(g,0,H*.4,W,H*.08,'#ef809b3d','#fff6dd50','#fffef436','#ffe9d820','#ef86a549');g.fillRect(0,0,W,H);
  g.save();g.translate(W*.12,0);g.transform(1,0,-.32,1,0,0);
  for(let j=0;j<3;j++){let cx=W*(.35+j*.18);g.fillStyle=grad(g,cx,0,cx+W*.161,0,'#ffffff00','#ffffff43','#fffefa46','#ffffff00');g.fillRect(cx,0,W*.161,H)}g.restore();
  // Brushed steel drain, raised frame and recesses.
  const a=x-w*.053,b=drain,L=w*1.106;
  rect(g,'#ffffffa1',a-2,b+1,L+4,dh+3,7);rect(g,'#344344',a-2,b-1,L+4,dh+3,7);
  rect(g,grad(g,a,b,a,b+dh,'#69777b','#f9ffff','#a0adae','#c6d1d1','#eff4f3','#718184'),a,b,L,dh,6);
  rect(g,grad(g,a,b,a+L,b,'#7b8b8e','#dce2e1','#9aa5a7','#aebebd','#fff','#879497'),a+2,b+3,L-4,dh-6,4);
  for(let j=0;j<dh*2;j++)line(g,r()<.7?'#48545722':'#ffffff65',.52,a+4,b+3+r()*(dh-6),a+L-4,b+3+r()*(dh-6));
  const holes=Math.max(12,Math.floor(L/(dh*.49))),advance=(L-1.65*dh)/holes;
  for(let j=0;j<holes;j++){
    g.save();g.translate(a+dh*.83+advance*(j+.5),b+dh*.52);g.rotate(.29);
    rect(g,'#eaf2f2',-advance*.277,-dh*.296,advance*.58,dh*.645,advance*.21);
    rect(g,grad(g,0,-dh*.4,0,dh*.34,'#00060b','#1a2429','#09141b','#435053'),-advance*.26,-dh*.335,advance*.55,dh*.625,advance*.21);
    g.restore();
  }
  for(let k=0;k<3;k++)screw(g,[a+dh*.4,W/2,a+L-dh*.4][k],b+dh*.49,k===1?0:dh*.122);
  for(let j=0;j<530;j++){
    const u=j<330?(r()<.5?x-7-w*r()**3*.29:x+w+7+w*r()**3*.29):x+w*(1.26*r()-.13),v=j<330?y-25+r()*(h+42):y+h+8+r()*(b-y-h+22);
    drop(g,u,v,.64+r()**3*4.2,.86);
  }
  g.shadowOffsetY=12;g.shadowOffsetX=7;g.shadowColor='#1e221ec7';g.shadowBlur=24;rect(g,'#332620',x-2,y-2,w+4,h+5,5);g.shadowBlur=g.shadowOffsetY=g.shadowOffsetX=0;g.shadowColor='transparent';
  g.lineCap='round';
  for(let j=0;j<w*1.24;j++){
   const u=r()*w;
   for(const v of [-1,1]){
    const a=x+u,b=v<0?y:y+h,l=v*(w*.013+3+r()*6),k=(r()-.5)*6;
    line(g,'#4434228f',1.95,a+1,b+2,a+k+1,b+l+2);
    line(g,['#ab9b77','#ded0ac','#c3ac83','#f4ddb4','#d2c5ae'][j%5],.9+r()*.86,a,b,a+k*.66,b+l*.51,a+k,b+l);
   }
  }
  for(let j=0;j<h*.8;j++){
    const v=y+r()*h;line(g,'#44352a9a',.88,x-1,v,x-r()*4,v+2);line(g,'#42382dbc',.98,x+w,v,x+w+4*r(),v-1);
  }g.restore();
}
const metal=['#243741','#6c8990','#f6ffff','#b4c7cd','#56676f','#142632','#879da0'];
const rubber=['#52656b','#293940','#0c1b24','#050d15','#192c33'];
function pole(g,x,y,angle,length,r,paint='#29c8ae',grip=true){
  g.save();g.translate(x,y);g.rotate(angle);
  rect(g,grad(g,-r,0,r,0,...metal),-r,-length,r*2,length,r*.35);
  for(let n=0;n<6;n++)line(g,'#f3ffff30',.5,-r+n*r*.33,-length,-r+n*r*.33,-8);
  if(grip){
    const h=length*.37;rect(g,grad(g,-r*1.55,0,r*1.55,0,...rubber),-r*1.56,-length-2,r*3.12,h+6,5);
    for(let n=0;n<10;n++)rect(g,'#0006',-1.38*r,-length+5+n*(h-6)/10,2.76*r,1.5,.55);
    rect(g,paint,-r*1.63,-length+h,r*3.26,5,1);rect(g,paint,-r*1.5,-length-.8,r*3,3,1);
  }
  rect(g,grad(g,-r*1.43,0,r*1.43,0,...rubber),-r*1.43,-23,r*2.86,29,3);
  rect(g,paint,-r*1.51,-21,r*3.02,4,1.3);g.restore();
}
function blade(g,k,clock,icon,active){
  const head=k===4,suction=k===5,r=seed(334);
  if(head){
   rect(g,'#553143',-118,-7,236,20,4);rect(g,'#ba4d70',-117,5,234,6,2);rect(g,'#fd95ab',-117,9,234,2,1);
   rect(g,grad(g,0,-15,0,6,'#ca5c7e','#fff4f2','#ffc6d4','#f4809d','#b03e65'),-115,-16,230,22,3.8);rect(g,'#fff9fdba',-113,-13,226,2,.5);
   for(let n=-5;n<=5;n++)if(n)screw(g,n*20,-6,2.45);
   for(let j=0;j<48;j++)drop(g,215*(r()-.5),-13+15*r(),1+1.3*r(),.7);
  }else if(suction){
   poly(g,'#112e35be',-93,6,-90,-12,-23,-63,23,-63,90,-12,93,6);
   poly(g,'#e0fffe9a',-87,0,-83,-11,-20,-57,20,-57,83,-11,87,0);
   for(let n=-3;n<=3;n++){
     line(g,'#deffffd4',2.2,n*21,-5,n*4,-57);
     if(active||icon)for(let j=0;j<14;j++){const v=(j/14+clock*1.52+r()*.28)%1;dot(g,j%2?'#8e562baf':'#f9ffffda',n*(20-16*v)+(r()-.5)*10,-5-v*49,1+r()*2,3.2)}
   }
   rect(g,grad(g,0,-7,0,10,...metal),-95,-7,190,17,4);rect(g,'#55e7ce',-93,6,186,4,1);
  }else{
   rect(g,'#0c1a23',-97,-21,194,42,8);rect(g,grad(g,0,-27,0,14,'#7a8785','#263539','#0e1f26','#34494c'),-94,-24,188,35,8);
   for(let n=0;n<15;n++)rect(g,'#0008',-79+n*11,-12,5,15,2);
   rect(g,'#eb9042',-94,10,188,4,1);rect(g,'#677776',-89,15,178,3,1);
  }
  const y=suction?-55:-11;
  rect(g,grad(g,-28,0,28,0,...rubber),-28,y-16,56,29,8);
  screw(g,-20,y+1,3);screw(g,20,y+1,3);
  pole(g,0,y-4,icon?.45:.57,icon?100:160,head?8:10,k===0?'#ffb739':'#ff85aa');
  rect(g,'#924860',-13,y-10,26,16,5);rect(g,'#ffb9bf',-11,y-9,22,10,4);
  if(head){RR.paw(g,0,y-.5,14);RR.blossom(g,-70,y+5,8);RR.blossom(g,70,y+5,8)}
}
function rotary(g,time,icon){
  const r=seed(993);g.save();g.rotate(time*9.1);
  dot(g,'#0d2023',0,0,92);
  for(let n=0;n<290;n++){
    let a=TAU*n/290,k=92+r()*8;line(g,['#70b9c4','#fcfaf1','#d1ddca','#9ff1f8'][n%4],2.1,75*cos(a),75*sin(a),k*cos(a+.023),k*sin(a+.023));
  }
  g.restore();dot(g,grad(g,-20,-84,6,96,...rubber),0,0,87);dot(g,grad(g,5,-86,47,75,'#fff2ea','#ff9dab','#e15981','#962f58'),-2,-6,78);
  dot(g,'#eb6a8a',-2,-6,71);dot(g,'#ff9dad',-2,-9,69);
  for(let i=0;i<6;i++)screw(g,64*cos(i*PI/3),64*sin(i*PI/3)-6,3.5);
  g.save();g.rotate(icon?.39:.61);pole(g,0,-24,0,icon?101:156,10,'#ffac38');g.restore();
  dot(g,grad(g,-49,-36,40,61,...rubber),-4,-13,55);dot(g,'#425055',-6,-18,48);dot(g,grad(g,-15,-64,25,22,'#374b52','#0d222c'),-7,-20,45);
  for(let k=0;k<16;k++){
    g.save();g.translate(-7,-20);g.rotate(k*PI/8);rect(g,'#040b12',-3,-43,6,19,3);g.restore();
  }
  RR.paw(g,-7,-20,28);
}
function nozzle(g,k,t,active,icon){
  const r=seed(floor(t*34)+723),foam=k===2;
  if(active||icon){
    poly(g,foam?'#e7fffc75':'#cef4ff5e',-84,-4,-15,48,-9,48,86,-4,4,-14);
    for(let j=0;j<74;j++){
      const tx=(r()-.5)*178,ty=(r()-.5)*29;
      line(g,foam?'#edfffd80':j%4?'#d6ffff3d':'#ffffffae',foam?2.7:r()+.35,-15+r()*5,46,tx,ty);
      if(foam)dot(g,'#ffffffc9',tx,ty,2+r()*7);
    }
  }
  g.save();g.translate(-26,82);g.rotate(.35);g.scale(1,-1);
  pole(g,0,1,0,icon?103:168,6.8,foam?'#2ac8ac':'#ff9c26');
  rect(g,grad(g,-12,0,12,0,...metal),-11,-8,22,22,3);
  rect(g,grad(g,-15,0,15,0,...rubber),-16,7,32,24,5);
  for(let j=-13;j<15;j+=5)line(g,'#ffffff38',1.6,j,10,j,27);
  rect(g,foam?'#23ccac':'#ff921a',-11,28,22,9,2);rect(g,'#263d3e',-7,37,14,3,1);
  if(foam){
    rect(g,grad(g,0,-48,0,-9,...metal),-54,-31,52,16,3);
    rect(g,'#34404a',-86,-31,62,19,4);
    rect(g,grad(g,-91,0,-17,0,'#6da497','#f1fff7','#d9f8ed','#6eac99'),-93,-144,78,115,17);
    rect(g,grad(g,-91,0,-17,0,'#1c7969','#41d4b3','#25bf9a','#116657'),-93,-117,78,60,4);
    for(let j=0;j<7;j++)dot(g,'#ffffffbf',-80+50*r(),-102+38*r(),3+r()*7);
  }g.restore();
}
function implement(g,k,t=0,active=false,icon=false){
   if(k===1||k===2)nozzle(g,k,t,active,icon);else if(k===3)rotary(g,t,icon);else blade(g,k,t,icon,active);
}
function icon(k){
  const c=document.createElement('canvas');c.width=312;c.height=222;const g=c.getContext('2d');
  g.translate(153,k===3?125:k===1||k===2?43:164);g.rotate(k===1||k===2?-.72:-.28);
  const scale=k===3?.92:k===5?1.1:k===1||k===2?.92:1.13;g.scale(scale,scale);implement(g,k,.06,false,true);
  return c.toDataURL();
}
function froth(g,x,y,rad,silt=.18){
 const L=1-silt*.42;
 dot(g,`rgba(${floor(240*L)},${floor((248-63*silt)*L)},${floor((253-114*silt)*L)},.84)`,x,y,rad);
 if(rad>2){dot(g,'#6f63442b',x+.16*rad,y+.16*rad,rad*.73);dot(g,'#fff9',x-.34*rad,y-.48*rad,rad*.36,rad*.16,-.43)}
}
function ridge(g,u,v,B,power,mud,time,up){
 g.save();g.translate(u,v);if(up)g.scale(1,-1);const len=B*(1.06+power*.06),r=seed(912);
 const ht=B*(.041+.118*power);
 for(let j=0;j<4;j++){
   const radius=ht*(1-j*.15);
   const light=grad(g,0,0,0,radius,...(mud>.28?['#311908','#85501f','#ad7340','#69401f','#3b200f']:['#44616a98','#adc9c9cc','#d8ececa1','#6e9897b0']));
   g.fillStyle=j===0?'#24190987':j===1?light:j===2?'#ffcd8c44':'#fff4de24';g.beginPath();g.moveTo(-len/2,-.01*B);
   for(let i=0;i<=74;i++){
     const q=i/74,z=1+.13*sin(q*33+time*4)+.075*cos(q*61-time*5)+.032*r();
     g.lineTo(len*(q-.5),radius*z*(.3+.7*pow(max(0,sin(q*PI)),.39)));
   }g.lineTo(len/2,-B*.018);g.closePath();g.fill();
 }
 for(let i=0;i<205;i++){
   const q=r(),z=.56+.32*abs(sin(q*31+time*4))+.18*cos(q*61-time*5),x=len*(q-.5),y=ht*z*(.3+.7*pow(max(0,sin(q*PI)),.42));
   if(i%5===0)dot(g,'#fae0bb92',x,y*.46,r()*4+.35,.39+r());
   else if(i%3===0)dot(g,'#3d200c6e',x,y*r(),1+r()*2,.53+r());
   else froth(g,x,y+ht*(r()-.35)*.53,B*(.003+.015*r()**2),mud*r());
 }g.restore();
}
// Droplets cling to the wet pile and the largest soap bubbles slowly collapse.
// Sample in rug coordinates, so the beads stay attached when a pointer moves.
function surfaceDetail(g,V,s){
 if(!s.touched||(!s.active&&s.progress>=1))return;
 const {x,y,w,h}=V,t=s.clock,r=seed(75213+s.variant*317),N=RR.N,size=min(w,h)/550;
 g.save();
 if(s.target&&!s.active){
   const [u,v]=s.target,X=x+u*w,Y=y+v*h,rad=Math.max(13,Math.min(w,h)*.044);
   g.beginPath();g.arc(X,Y,rad,0,TAU);g.lineWidth=5;g.strokeStyle='#693337ae';g.stroke();
   g.setLineDash([5,5]);g.lineWidth=2.5;g.strokeStyle='#fff2ba';g.stroke();g.setLineDash([]);
   RR.blossom(g,X+rad*.74,Y-rad*.73,8);
 }
 for(let j=0;j<1340;j++){
  const u=r(),v=r(),q=r(),phase=r(),i=floor(u*N)+floor(v*N)*N;
  const foam=s.suds[i],water=s.water[i],wet=s.wet[i];
  if(foam<.14&&water<.08&&wet<.34)continue;
  let X=x+u*w,Y=y+v*h;
  if(foam>.14){
   const cycle=(phase+t*(.11+.09*q))%1;
   const rad=size*(.62+q**3*4.2)*min(1,foam*2)*min(1,cycle*8,(1-cycle)*10);
   if(rad<.35)continue;
   Y+=cycle*min(4,water*8);g.globalAlpha=.34+.32*q;
   dot(g,'#84694f65',X+rad*.15,Y+rad*.27,rad);
   dot(g,'#f5ffffa0',X,Y,rad);dot(g,'#8795905c',X+rad*.06,Y+rad*.14,rad*.72);
   dot(g,'#fff',X-rad*.3,Y-rad*.42,rad*.44,rad*.21,-.55);
  }else if(water>.08){
   const ray=.5+.5*sin(12*t+u*67+v*24);
   g.globalAlpha=min(.77,water*.9)*ray;
   dot(g,'#fff9e6',X,Y,(1.3+q*5)*size,.7*size,-.2);
  }else if(j%3===0){
   g.globalAlpha=.54*wet;drop(g,X,Y,(.56+q*q*1.92)*size,.93);
  }
 }
 g.restore();
}
function equipment(g,V,wash,cursor,demo,done){
 const {x,y,w,h}=V,{tool:k,clock:t,active}=wash,u=x+cursor.x*w,v=y+cursor.y*h,B=width[k]*w;
 const scale=B/[194,182,182,200,236,190][k],r=seed(173);
 if(k===4&&(active||wash.intro&&!wash.touched)){
   const high=wash.sy<0&&active;
   ridge(g,u,v+(high?-1:1)*B*.031,B,active?Math.min(1,wash.wave*.83):.59,active?sat(wash.sludge*1.23):.96,t,high);
 }
 if(k===3&&active)for(let j=0;j<177;j++){
   let a=r()*TAU+t*1.75,L=B*(.37+r()*.2);froth(g,u+L*cos(a),v+L*sin(a)*h/w,B*(.005+r()**2*.026),wash.filth*r());
 }
 if(k===0&&active)for(let j=0;j<40;j++){
   const z=(t*.75+r())%1;
   haze(g,u+B*(r()-.5)*(1+z*.44),v-z*z*B*.49,B*(.054+.2*r()),`rgba(173,131,82,${(1-z)*.15*wash.filth})`);
 }
 g.save();g.translate(u,v);g.scale(scale,scale);
 if(k===3)g.scale(1,h/w);
 if(cursor.x>.89&&k!==1&&k!==2)g.scale(-1,1);
 g.shadowColor='#17181377';g.shadowBlur=B*.041;g.shadowOffsetX=B*.022;g.shadowOffsetY=B*.036;
 if(k===3)dot(g,'#01141677',0,0,89);
 else if(k===1||k===2)line(g,'#12272f90',14,-29,71,-76,211);
 else{rect(g,'#0c151c8c',-88,-10,176,21,5);line(g,'#0c121c80',12,0,-11,82,-142)}
 g.shadowColor='transparent';g.shadowBlur=g.shadowOffsetX=g.shadowOffsetY=0;
 implement(g,k,t,active,false);g.restore();
}
function liquid(g,V,s){
 const {x,y,w,h,drain,dh}=V,rate=s.flow,t=s.clock;
 const n=s.exit.length,r=seed(146);
 let wet=false;
 for(let i=0;i<n;i++){
   let a=s.exit[i];if(a<.012)continue;wet=true;
   const u=x+i*w/n,b=drain+dh*.45,width=w/n;
   const v=y+h+1;
   let c=(i>0?s.exit[i-1]:a),z=sin(t*13+i*.19)*2;
   g.globalAlpha=sat(a*2.4);line(g,'#684428a8',width*2.45,u,v,u+z,v+(b-v)*.46,u+z*1.98,b);
   if(i%3===0)line(g,'#ead9be60',1.2,u,v,u+z,v+(b-v)*.46,u+z*1.98,b);
   if(i%2===0)froth(g,u+z*2,b+dh*(r()-.5)*.51,1.2+r()*4,.63*c);
 }g.globalAlpha=1;
 if(wet)for(let j=0;j<40;j++){
   let p=(t*2.2+r())%1,o=floor(r()*n);if(s.exit[o]<.07)continue;
   drop(g,x+o*w/n+20*p*(r()-.5),drain+dh*.41-15*sin(PI*p),1+r()*1.7);
 }
}
function flecks(g,V,s,items,dt,cursor){
 const {tool:k,active,clock:t}=s,B=width[k]*V.w,u=V.x+cursor.x*V.w,v=V.y+cursor.y*V.h;
 if(active&&items.length<340){
  const rand=Math.random,amount=k===1?30:k===2||k===3?11:k===4?9:6;
  for(let i=0;i<Math.ceil(amount*dt*55);i++){
    const a=(rand()-.5),b=k===3?a*TAU:0,off=k===3?cos(b)*.48:a;
    items.push({k,x:u+B*off,y:v+(k===3?B*.48*sin(b)*V.h/V.w:(rand()-.5)*B*.12),vx:B*(off*(k===1?1.3:.74)+rand()*.21-.105),vy:B*(k===4?.12:k===3?sin(b)*.6:-rand()*.67),life:.24+rand()*.32,r:B*(.003+.016*rand()**2),mud:s.filth*rand()});
  }
 }
 for(let i=items.length-1;i>=0;i--){
   const p=items[i];p.life-=dt;if(p.life<=0){items.splice(i,1);continue}
   p.x+=dt*p.vx;p.y+=dt*p.vy;p.vy+=dt*B*(p.k===0?-.25:1.75);
   g.globalAlpha=sat(p.life*3);
   if(p.k===0)dot(g,'#623019ab',p.x,p.y,p.r*.67);
   else if(p.k===2||p.k===3)froth(g,p.x,p.y,p.r,p.mud);
   else if(p.k===4&&p.mud>.53)dot(g,'#593014ac',p.x,p.y,p.r);
   else drop(g,p.x,p.y,p.r);
 }g.globalAlpha=1;
}
return {room,equipment,flecks,liquid,icon,rect,grad,line,dot,haze,surfaceDetail};
})());
