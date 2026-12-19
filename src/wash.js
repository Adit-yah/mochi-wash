// A downhill, height-field wash table. One cell stores soil, lather, mobile water,
// suspended sediment, absorbed moisture and the direction of the nap independently.
const RR=(()=>{
'use strict';
const $=id=>document.getElementById(id),{floor,ceil,max,min,abs,sqrt,hypot,sin,cos,exp,PI,pow}=Math,TAU=2*PI;
const sat=x=>min(1,max(0,x)),mix=(a,b,u)=>a+(b-a)*u,clamp=(x,a,b)=>min(b,max(a,x));
function seed(a){return ()=>((a=Math.imul(a,1664525)+1013904223)>>>0)/4294967296}
const tools=[['Vacuum','Lift dust and grit from dry fibres.'],['Jet wash','Blast a fan of water through the mud.'],['Foam','Lay down a thick blanket of shampoo.'],['Scrub','Spin the brush to release deep dirt.'],['Squeegee','Push a wave of dirty water into the drain.'],['Extract','Suck out dirty water and groom the pile.']];
const width=[.259,.289,.275,.257,.373,.263];
const N=240,A=N*N;
const field=()=>new Float32Array(A);
class Wash{
 constructor(){
  this.soil=field();this.wet=field();this.suds=field();this.water=field();this.nap=field();this.silt=field();this.mass=field();this.speed=field();this.grit=field();
  this.prev=field();this.front=field();this.ink=field();this.lather=field();this.gpu=new Uint8Array(A*4);this.more=new Uint8Array(A*4);
  this.exit=new Float32Array(N);this.reset(true);
 }
 reset(intro=false,entry){
  this.pile=entry?.material||0;this.spill=entry?.spill||0;this.deep=!!this.pile;
  this.drag=0;this.friction=0;this.advice='deep';this.mass.fill(0);this.prev.fill(0);
  this.lastStroke=0;this.target=null;this.spotTime=0;
  this.stainStart=0;this.variant=entry?.i||0;
  const {soil:d,wet:m,suds:f,water:w,silt:l,nap:n,grit:g}=this,r=seed(43173);
  this.exit.fill(0);this.runoff=0;this.filth=0;this.flow=0;this.clock=0;this.tool=4;this.active=false;this.last=null;this.scrape=0;this.wave=0;this.sludge=0;this.foam=0;this.intro=intro;this.touched=false;this.changed=true;this.speed.fill(0);
  for(let i=0;i<A;i++){
   const x=(i%N+.5)/N,y=(floor(i/N)+.5)/N;g[i]=r();
   n[i]=.36*sin(x*61+sin(y*16))+.48*r()-.24;
   f[i]=w[i]=l[i]=m[i]=0;d[i]=1;
   if(intro){
    let dx=abs(x-.5),q=dx-.185+.003*sin(y*33)+.002*(r()-.5),dy=y-.619;
    let cleared=sat(.5-155*max(q,dy));d[i]=1-cleared;
    const ridge=exp(-((dy-.025)**2)*1150)*sat((.216-dx)*58),film=sat((.039-q)*22)*sat((.11-dy)*16);
    m[i]=sat(.3*cleared+film*.53+ridge*.9);w[i]=.012*cleared+ridge*1.1;l[i]=ridge*.78;
    n[i]=mix(n[i],.76,cleared);
    const edge=q-.006*sin(y*35+x*20)-.006*sin(y*79)+.009*(g[i]-.5);
    f[i]=sat(exp(-edge*edge*948)*sat((.11-dy)*15)*(.69+.24*cos(20*y+x*81)+.23*g[i])+exp(-((dy-.061-.01*cos(39*x))**2)*1600)*sat((.25-dx)*30)*(.3+.67*r()));
    if(q>0)l[i]+=f[i]*.075;
   }
  }
  if(this.deep)this.stainMap();
  this.pack();this.before=this.gpu.slice();this.under=this.more.slice();
 }
 // Stamp rings, splashes and paw pads into the underlay, below the removable topsoil.
 stainMap(){
  const rand=seed(106133+this.variant*3989),kind=this.spill;
  const spot=(x,y,rx,ry,angle=0,ring=false)=>{
   const ca=cos(angle),sa=sin(angle),c=rand()*27;
   const half=ceil(max(rx,ry)*N*1.17);
   for(let j=max(0,floor(y*N)-half);j<min(N,y*N+half);j++)for(let i=max(0,floor(x*N)-half);i<min(N,x*N+half);i++){
    const k=j*N+i,u=(i+.5)/N-x,v=(j+.5)/N-y;
    const r=hypot((u*ca+v*sa)/rx,(v*ca-u*sa)/ry)+.042*sin(i*.64+j*.19+c)+.041*(this.grit[k]-.5);
    const density=ring?.34+.66*exp(-((r-.84)**2)*104):.88+.12*sin(i*.29+c);
    this.mass[k]=max(this.mass[k],sat((1.07-r)*8)*density);
   }
  };
  if(kind===3){
   const flip=rand()<.5;
   for(let i=0;i<6;i++){
    let x=.17+i*.13,y=.18+i*.122+.079*(i%2?1:-1);if(flip)y=1-y;
    const angle=flip?.82:2.22;
    const stamp=(u,v,rx,ry)=>spot(x+u*cos(angle)-v*sin(angle),y+v*cos(angle)+u*sin(angle),rx,ry,angle);
    stamp(0,0,.062,.048);for(const j of [-1.5,-.5,.5,1.5])stamp(.037*j,-.094+.017*abs(j),.018,.027);
   }
  }else for(let i=0;i<3;i++){
    const x=.205+.292*i+(rand()-.5)*.115,y=.22+rand()*.54;
    spot(x,y,.118+rand()*.035,.112+rand()*.04,rand(),kind===1);
    for(let b=0;b<(kind===1?9:19);b++){
     const a=rand()*TAU,r=.076+rand()*.16,s=.009+rand()**3*(kind===1?.032:.058);
     spot(x+r*cos(a),y+r*sin(a),s,s*.61,a);
    }
  }
  for(let i=0;i<A;i++){
   this.stainStart+=this.mass[i];
   const x=i%N,y=floor(i/N);
   this.soil[i]=sat(.75+.128*sin(x*.08+this.variant+sin(y*.133))+.06*cos((x+y)*.22)+.14*this.grit[i]+.12*this.mass[i]);
  }
 }
 down(tool,x,y){this.tool=tool;this.last=null;this.active=true;this.touched=true;this.stroke(x,y,.016)}
 up(){if(this.active)this.lastStroke=this.clock;this.last=null;this.active=false;this.scrape=0}
 stroke(x,y,dt){
  if(!this.active)return;
  const a=this.last||{x,y},dx=x-a.x,dy=y-a.y,dist=hypot(dx,dy),steps=max(1,ceil(dist*N/1.44));
  const speed=sat(dist/max(.003,dt)*.67);
  this.scrape=mix(this.scrape,speed,.6);
  for(let j=1;j<=steps;j++)this.stamp(a.x+dx*j/steps,a.y+dy*j/steps,dx/steps,dy/steps,dt/steps,!this.last);
  this.last={x,y};this.changed=true;
 }
 stamp(x,y,dx,dy,dt,first){
  const {tool:k,soil:d,wet:m,suds:f,water:w,silt:l,nap:n,speed:v,grit:g}=this;
  const squeegee=k===4,rotor=k===3,head=squeegee||k===5||k===0,rx=width[k]*N*.5,ry=head?N*.022:k===1?N*.053:k===2?N*.078:rx;
  const u=x*N-.5,b=y*N-.5,X0=max(0,floor(u-rx-2)),X1=min(N-1,ceil(u+rx+2)),Y0=max(0,floor(b-ry-2)),Y1=min(N-1,ceil(b+ry+2));
  let dirt=0,foam=0,wet=0,count=0;
  const intensity=first?1:min(1,hypot(dx,dy)*N*.84+dt*17);
  for(let j=Y0;j<=Y1;j++)for(let o=X0;o<=X1;o++){
    const i=j*N+o,p=(o-u)/rx,q=(j-b)/ry,r2=p*p+q*q;
    let cover=head?sat(min(1-abs(p),1-abs(q))*24+.36):sat((1-r2)*9+g[i]*.32);
    if(!cover)continue;
    const dry=d[i],s=f[i],old=w[i],z=l[i];count++;dirt+=dry;foam+=s;wet+=m[i];
    if(this.deep){
      const force=cover*intensity,stain=this.mass[i],soak=m[i],soap=this.prev[i];
      if(k===2)this.prev[i]=min(1,soap+force*.23);
      if(k===1)this.prev[i]*=1-.068*force;
      if(k===3){
        // Detergent needs a mechanical pass. Tea also responds to a hot rinse; clay to the jet.
        const lift=.009+soak*.014+soap*(this.spill===2?.39:.28);
        this.mass[i]*=1-lift*force;
      }
      if(k===1)this.mass[i]*=1-force*([0,.13,.003,.69][this.spill]+soap*.106);
      if(k===5)this.mass[i]*=1-force*soap*.05;
      if(stain>this.mass[i])l[i]+=min(.6,(stain-this.mass[i])*.93);
    }
    if(k===0){
      d[i]=this.deep?dry*(1-cover*(.24-.215*m[i])*intensity):min(dry,1-cover*(.43-.29*m[i])*(.84+g[i]*.16));n[i]=-cover*.95;w[i]*=1-.11*cover;
    }else if(k===1){
      const force=cover*intensity;d[i]*=1-.68*force;m[i]=max(m[i],cover);w[i]=min(1.6,w[i]+.22*force);
      f[i]*=1-.55*force;l[i]+=(dry-d[i])*.41;v[i]=max(v[i],force*.86);n[i]=-.71*cover;
    }else if(k===2){
      const force=cover*intensity;f[i]=min(1.1,f[i]+(.21+g[i]*.19)*force);m[i]=max(m[i],f[i]*.5);w[i]=min(w[i]+force*.009,1.65);
      d[i]*=1-.021*force;l[i]+=.001*force*dry;
    }else if(rotor){
      const ring=.5+.5*sin(69*sqrt(r2)-this.clock*18);const h=cover*intensity;
      const lift=h*(.045+.17*s+.076*m[i])*(.72+.4*ring);
      const lather=this.deep?sat(this.prev[i]*2+s):1;
      d[i]*=1-lift;f[i]=min(1.14,s+h*lather*(.13+.22*ring)*max(0,.58+.39*ring-s));m[i]=max(m[i],.82*cover*lather);
      l[i]=min(1.35,l[i]+(dry-d[i])*.65);w[i]=min(1.25,w[i]+(dry-d[i])*.52);n[i]=mix(n[i],sin(sqrt(r2)*52),h*.6);
    }else{
      const c=cover*(squeegee?1:.98),damp=sat(m[i]*1.4+old+s),removal=this.deep?c*(.035+.965*damp):c;
      d[i]*=1-removal;f[i]*=1-c;w[i]*=1-c;l[i]*=1-c;v[i]*=1-c;
      if(this.deep){
        m[i]=squeegee?min(m[i],mix(m[i],.11+.125*this.pile,c)):m[i]*(1-c*(.96-.062*this.pile));
        this.prev[i]*=1-c*.73;
      }else m[i]=mix(m[i],squeegee?.38:.018,c);
      n[i]=mix(n[i],(dy<0?-.88:.92),c);
      if(squeegee){
        this.wave+=c*(.48*dry*(this.deep?damp:1)+old*.76+s*.38)*.0019;
        this.sludge+=c*(dry*.50*(this.deep?damp:1)+z*.76)*.0019;this.foam+=c*s*.0019;
      }else this.flow+=c*(old+z+s)*.00043;
    }
  }
  if(count){this.filth=.67*this.filth+.33*sat((dirt+foam*.15+wet*.08)/count);this.drag=wet/count;this.friction=.65*this.friction+.35*(1-this.drag)}
  if(squeegee){
    this.wave=min(1.48,this.wave);this.sludge=min(1.35,this.sludge);this.foam=min(1,this.foam);
    if(dy||dx){this.sx=dx;this.sy=dy}
    const horizontal=abs(dx)>abs(dy)*1.45,sign=horizontal?(dx<0?-1:1):(dy<0?-1:1);
    const xlo=horizontal?Y0:X0,xhi=horizontal?Y1:X1;
    if(this.wave>.003)for(let o=xlo;o<=xhi;o++){
      const drift=.65+.24*sin(o*.39)+.09*sin(o*.17+this.clock*4);
      const row=horizontal?roundCell(u+sign*(rx+1)):roundCell(b+sign*(ry+1));
      let col=horizontal?row:o,j=horizontal?o:row;
      if(col<0||col>=N||j<0||j>=N){
        if(!horizontal&&j>=N){this.exit[o]=min(1.5,this.exit[o]+this.wave*.34);this.flow=min(1,this.flow+this.wave*.0014)}
        continue;
      }
      const i=col+j*N,amt=drift*this.wave*intensity*.205;
      w[i]=min(2.6,w[i]+amt);m[i]=1;l[i]=min(2.2,l[i]+amt*min(1,this.sludge/(.05+this.wave)));
      f[i]=min(1,f[i]+this.foam*intensity*.083);v[i]=min(1,v[i]+.18*max(0,sign)*intensity);
    }
    if(y>=.977&&dy>0){this.wave*=.55;this.sludge*=.55;this.foam*=.5}
  }
 }
 tick(dt){
  this.clock+=dt;this.flow*=exp(-dt*4.7);
  if(!this.active||this.tool!==4){this.wave*=exp(-dt*5);this.sludge*=exp(-dt*5);this.foam*=exp(-dt*5)}
  if(!this.touched)return;
  const {water:w,silt:l,soil:d,suds:f,nap:n,speed:v,wet:m,grit:g,front:dw,ink:dl,lather:df}=this;
  dw.fill(0);dl.fill(0);df.fill(0);
  const step=min(1.18,dt*30),decay=exp(-dt*3),south=N;
  for(let i=0;i<N;i++)this.exit[i]*=decay;
  for(let i=A-1;i>=0;i--){
    const h=w[i],foam=f[i];v[i]*=decay;
    m[i]=max(0,m[i]-dt*(this.deep?.007/(.4+this.pile):.016));
    if(h<.003&&foam<.003){w[i]=0;f[i]=0;l[i]*=.965;continue}
    let spill=0;
    if(foam>.035){
      f[i]*=1-.014*dt;
      const down=i+south;
      if(down<A){const spread=max(0,(foam-f[down]-.12)*.08*step);df[down]+=spread;df[i]-=spread}
    }
    if(h<.003)continue;
    const dilution=min(1.6,l[i]/max(.015,h)),x=i%N;
    const drop=h*(.095+.147*min(h,1)+.134*g[i]+.32*v[i])/(1+foam*1.8+this.pile*.15);
    for(let k=-1;k<=1;k++){
      const to=i+(k||N);
      if(k===-1&&x===0||k===1&&x===N-1)continue;
      const other=to<A?w[to]:0;
      const flux=k?max(0,h-other)*(.076+.041*g[i]):max(0,drop+.18*(h-other));
      let amt=min(flux*step,h-spill);if(amt<.0001)continue;spill+=amt;
      const pigment=min(amt*dilution,l[i]*amt/h),froth=foam*amt*.32;
      dl[i]-=pigment;df[i]-=froth;
      if(to<A){dw[to]+=amt;dl[to]+=pigment;df[to]+=froth}
      else{this.exit[x]=min(1.5,this.exit[x]+amt*2.5);this.flow=min(1,this.flow+amt*.13)}
    }
    dw[i]-=spill;
  }
  let runoff=0;
  for(let i=0;i<A;i++){
    const h=w[i]=max(0,min(3,w[i]+dw[i]));f[i]=clamp(f[i]+df[i],0,1.25);l[i]=min(h*1.7+f[i]*.8,max(0,l[i]+dl[i]));
    if(h>.002){const take=min(h,(.0017+this.pile*.00078)*step);m[i]=min(1,m[i]+take*7);w[i]-=take;runoff+=h;}
  }
  this.runoff=runoff;this.changed=true;
 }
 pack(){
  const {soil:d,wet:m,suds:f,water:w,nap:n,silt:l,gpu:a,more:b}=this;let cleaned=0;
  let embedded=0,loose=0,fluid=0,detergent=0,damp=0;
  for(let i=0,j=0;i<A;i++,j+=4){
    a[j]=d[i]*255+.5;a[j+1]=sat(m[i])*255;a[j+2]=min(255,f[i]*246);a[j+3]=min(255,w[i]*155);
    b[j]=min(255,l[i]*208);b[j+1]=127+121*n[i];b[j+2]=min(255,this.speed[i]*250);b[j+3]=this.mass[i]*255;
    if(this.deep){
     embedded+=this.mass[i];loose+=d[i];fluid+=sat(f[i]+w[i]*.66+l[i]);detergent+=this.mass[i]*this.prev[i];damp+=m[i];
    }
    cleaned+=1-sat(d[i]+min(.63,f[i]*.78)+min(.36,l[i]*.41));
  }
  if(this.deep){
    const stain=embedded/max(.01,this.stainStart),soap=detergent/max(.001,embedded);
    loose/=A;damp/=A;fluid/=A;
    if(!this.touched)this.initialSoil=loose;
    const ready=stain<.045&&loose<.021&&fluid<.022&&damp<.11;
    this.progress=ready?1:min(.969,.52*sat(1-loose/this.initialSoil)+.29*(1-stain)+.19*sat(1-damp-fluid)*(1-stain)*sat(1-2*loose));
    this.advice=loose>.095?'deep':stain>=.045?(this.spill===3?'deep':soap<.32?'shampoo':'scrub'):loose>=.021?'deep':fluid>.23?'blade':'dry';
    if(ready||this.active||this.clock-this.lastStroke<1.65)this.target=null;
    else if(this.clock>=this.spotTime){
      this.spotTime=this.clock+.7;
      const marks=stain>=.045&&loose<=.095;
      const want=marks?this.mass:this.advice==='deep'?d:this.advice==='blade'?f:m;
      const sparse=marks?stain<.45:this.advice==='deep'?loose<.14:this.advice==='dry'&&damp<.34;
      this.target=sparse?this.findPatch(want):null;
    }
  }else this.progress=cleaned/A;
  this.changed=false;return this.progress;
 }
 // Look for a patch of residual dirt or damp pile, ignoring individual noisy pixels.
 findPatch(field){
  let best=0,spot=null;
  for(let y=5;y<N;y+=10)for(let x=5;x<N;x+=10){
    let value=0;
    for(let j=-5;j<5;j++)for(let i=-5;i<5;i++)value+=field[(y+j)*N+x+i];
    if(value>best){best=value;spot=[x/N,y/N]}
  }
  return spot;
 }
 finish(){this.mass.fill(0);this.soil.fill(0);this.silt.fill(0);this.suds.fill(0);this.water.fill(0);this.speed.fill(0);this.wet.fill(0);this.nap.fill(.01);this.wave=0;this.up();this.pack()}
}
const roundCell=Math.round;
return {$,tools,width,Wash,clamp,mix,sat,seed,N};
})();
