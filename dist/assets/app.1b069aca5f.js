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

// The loom, mud and tuft maps are static. The two wash maps are updated each frame.
Object.assign(RR,(()=>{
'use strict';
const {N,sat,clamp,mix}=RR;
const vertex=`#version 300 es
out vec2 uv;
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}`;
const fragment=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 frag;
uniform sampler2D rug,earth,turf,state,extra;
uniform float clock,mode,pile,spill,variant;
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1231,.1217,.0997));a+=dot(a,a.yzx+19.93);return fract((a.x+a.y)*a.z);}
float foamCell(vec2 p){
  vec2 q=floor(p),c=fract(p)-.5;
  float t=hash(q),rr=.105+.27*t;
  c+=.39*vec2(hash(q+73.4)-.5,t-.5);
  float r=length(c)/rr;
  return exp(-16.81*(r-1.)*(r-1.))*.42+smoothstep(.87,1.,1.-length(c+vec2(.056,.068)))*.8-.42*(1.-smoothstep(.4,1.,r));
}
void main(){
  vec2 p=uv,px=vec2(.00417,0.);
  float yarn=texture(turf,p).r-.615;
  float relief=texture(turf,p+vec2(0.,.0011)).r-texture(turf,p-vec2(0.,.0011)).r;
  vec4 a=texture(state,p+vec2(yarn,-yarn)*.0056),b=texture(extra,p);
  if(mode==2.||mode==1.&&pile==0.){a=vec4(mode<1.5?1.:0.,0.,0.,0.);b=vec4(0.,.5,0.,0.);}
  vec2 bend=vec2(texture(turf,p+.00072).r-.615,yarn);
  float nap=b.g*2.-1.;
  vec3 silk=texture(rug,p+bend*(.0023+pile*.0017)+vec2(0.,nap*(.0009+pile*.00065))).rgb;
  float grain=texture(turf,p*vec2(.94,.994)).r-.616;
  if(pile>0.){
    // Cotton shows warp and weft. The thicker tufts lean with the last pass.
    vec2 thread=p*vec2(231.,214.);
    float ridges=sin(6.28318*thread.x+.76*sin(thread.y*3.14159));
    float weave=ridges*cos(thread.y*6.28318);
    vec2 tuft=p+vec2(.00065,.0023*nap)*pile;
    float tuftLift=texture(turf,tuft).r-.615;
    yarn=pile<1.5?.67*yarn+.077*weave:mix(yarn,tuftLift,.31)+.024*pile*ridges;
  }
  silk*=vec3(1.06,1.05,1.04)*(1.+yarn*1.55+grain*.4+nap*.07);
  silk+=vec3(.034,.023,.013)*(yarn+.33);
  float sheen=clamp(.48+nap*.25+relief+.32*grain,0.,1.);
  silk*=1.+(.19+.07*pile)*relief+.041*pile*nap;
  silk+=vec3(.85,.95,1.)*pow(sheen,5.)*a.g*.20;
  vec2 coordMud=variant<.5?p:vec2(mod(variant,2.)<1.?p.x:1.-p.x,mod(variant,4.)<2.?p.y:1.-p.y);
  vec3 dirt=texture(earth,coordMud).rgb;
  vec3 stain=spill<1.5?vec3(.49,.22,.04):spill<2.5?vec3(.57,.038,.21):vec3(.27,.13,.055);
  silk=mix(silk,stain*(.54+.57*silk)+.064*yarn,smoothstep(.005,.88,b.a)*.89);
  float crag=dirt.r*1.7;
  float dry=smoothstep(.002,.85,a.r+(crag-.59)*(1.-abs(a.r*2.-1.))*.45);
  vec3 base=mix(silk,dirt*(.95+grain*.44),dry);
  if(pile>0.)base=mix(base,base*stain+.1*stain,b.a*dry*.65);
  base*=1.-a.g*(.16+.28*dry);
  vec2 coord=p*vec2(157.,174.);
  float fine=hash(floor(coord*3.));
  float foam=clamp(a.b+(fine-.5)*min(a.b*2.,.22),0.,1.);
  float sediment=b.r, liquid=a.a;
  if(foam+liquid>.004){
    vec2 dir=vec2(texture(state,p+px).a-texture(state,p-px).a,texture(state,p+px.yx).a-texture(state,p-px.yx).a);
    float turb=sin(324.*p.y+clock*6.+crag*2.+p.x*166.);
    float light=clamp(.36+dot(dir,vec2(.63,.94))*3.+turb*.11+yarn*.5,0.,1.);
    float density=clamp(sediment/(liquid+.018),0.,1.);
    vec3 muddy=mix(vec3(.65,.41,.20),vec3(.196,.096,.049),density);
    muddy=mix(muddy,stain,b.a*.66);
    base=mix(base,mix(base*vec3(.63,.84,.9)+.047,muddy,density),smoothstep(0.,.26,liquid));
    base+=vec3(.57,.71,.8)*pow(light,7.)*min(1.,liquid*12.);
    base+=vec3(.14,.175,.17)*liquid*light;
    if(foam>.012){
      vec2 dir2=vec2(texture(state,p+px).b-texture(state,p-px).b,texture(state,p+px.yx).b-texture(state,p-px.yx).b);
      float rim=smoothstep(.05,.63,foam);
      float detail=foamCell(coord*.45+sin(clock*.58+floor(p.x*5.))*.08)+.62*foamCell(coord*.92);
      float coffee=smoothstep(.018,.46,sediment)*.83;
      vec3 froth=mix(vec3(.925,.978,.976),vec3(.611,.414,.255),coffee);
      froth*=clamp(.72+rim*.27+.66*dot(dir2,vec2(.8,1.))+grain*.42+.34*detail,.26,1.48);
      base=mix(base,froth,smoothstep(.019,.49,foam+detail*.076));
    }
  }
  base*=1.07-.12*p.x-.084*p.y+.046*sin(p.x*5.8+p.y*2.3);
  float edge=min(min(p.x,p.y),min(1.-p.x,1.-p.y));
  base*=.66+.34*smoothstep(0.,.007,edge+yarn*.005);
  frag=vec4(base,1.);
}`;
class Fabric{
 constructor(canvas,imgs,forceCPU){
   this.c=canvas;this.imgs=imgs;this.mode=0;this.key='yuzu';
   this.gl=forceCPU?null:canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
   if(!this.gl){this.cpu=canvas.getContext('2d',{alpha:false});return}
   this.init();
 }
 init(){
   const g=this.gl,p=g.createProgram();this.program=p;
   for(const [src,type] of [[vertex,g.VERTEX_SHADER],[fragment,g.FRAGMENT_SHADER]]){
    const sh=g.createShader(type);g.shaderSource(sh,src);g.compileShader(sh);
    if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh));
    g.attachShader(p,sh);g.deleteShader(sh);
   }
   g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));g.useProgram(p);
   this.clock=g.getUniformLocation(p,'clock');this.compare=g.getUniformLocation(p,'mode');
   this.pile=g.getUniformLocation(p,'pile');this.spill=g.getUniformLocation(p,'spill');this.variant=g.getUniformLocation(p,'variant');
   this.textures=['rug','earth','turf','state','extra'].map((name,i)=>{
     const tex=g.createTexture();g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,tex);
     for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);
     for(const k of [g.TEXTURE_MAG_FILTER,g.TEXTURE_MIN_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.LINEAR);
     g.uniform1i(g.getUniformLocation(p,name),i);
     if(i<3)g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,this.imgs[[this.key,'earth','tufts'][i]]);
     else g.texImage2D(g.TEXTURE_2D,0,g.RGBA,N,N,0,g.RGBA,g.UNSIGNED_BYTE,null);
     return tex;
   });
 }
 change(key){
   this.key=key;const g=this.gl;
   if(!g){this.cache=null;return}
   g.activeTexture(g.TEXTURE0);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,this.imgs[key]);
 }
 size(w,h){
   const scale=this.gl?Math.min(1,1450/w,1536/h):Math.min(1,930/w,1000/h);
   this.c.width=Math.max(32,Math.round(w*scale));this.c.height=Math.max(32,Math.round(h*scale));this.cache=null;
   this.gl?.viewport(0,0,this.c.width,this.c.height);
 }
 draw(wash,mode=0){
   const g=this.gl;if(wash.changed)wash.pack();
   if(!g){this.paint(wash,mode);return}
   g.uniform1f(this.pile,wash.pile);g.uniform1f(this.spill,wash.spill);g.uniform1f(this.variant,wash.variant);
   const before=mode===1&&wash.deep;
   for(let i=3;i<=4;i++){
    const pixels=i===3?(before?wash.before:wash.gpu):(before?wash.under:wash.more);
    g.activeTexture(g.TEXTURE0+i);g.texSubImage2D(g.TEXTURE_2D,0,0,0,N,N,g.RGBA,g.UNSIGNED_BYTE,pixels);
   }
   g.uniform1f(this.clock,wash.clock);g.uniform1f(this.compare,mode);g.drawArrays(g.TRIANGLES,0,3);
 }
 paint(wash,mode){
   const w=this.c.width,h=this.c.height,g=this.cpu;
   if(!this.cache){
     const buf=document.createElement('canvas');buf.width=w;buf.height=h;const b=buf.getContext('2d',{willReadFrequently:true});
     this.cache=[this.key,'earth','tufts'].map(k=>{b.drawImage(this.imgs[k],0,0,w,h);return b.getImageData(0,0,w,h).data});
     this.out=g.createImageData(w,h);this.b=b;
   }
   const [art,mud,lint]=this.cache,data=this.out.data;
   const hue=[[0,0,0],[125,56,10],[145,10,53],[69,33,14]][wash.spill];
   for(let y=0,j=0;y<h;y++){
    const base=Math.floor(y*N/h)*N;
    for(let x=0;x<w;x++,j+=4){
     const i=base+Math.floor(N*x/w),d=mode?(mode===1?(wash.deep?wash.before[4*i]/255:1):0):wash.soil[i],m=mode?0:wash.wet[i],s=mode?0:sat(wash.suds[i]*2),l=mode?0:sat(wash.silt[i]),haze=mode?0:sat(wash.water[i]);
     const spot=mode===1?wash.under[4*i+3]/255:mode===2?0:wash.mass[i];
     const tuft=(lint[j]-152)/178,light=1.1-.17*y/h-.096*x/w,wet=light*(1-.25*m+.08*wash.nap[i]);
     for(let k=0;k<3;k++){
      let v=mix(art[j+k]*(1+tuft*(1+wash.pile*.11)),mud[j+k]*(1+tuft*.32),d)*wet;
      v=mix(v,hue[k]*(.45+.64*v/255),spot*.9);
      v=mix(v,97-24*k,l)+haze*(17+tuft*93);data[j+k]=mix(v,(231+k*6)*(1-l*.74)*(1+tuft*.7),s);
     }data[j+3]=255;
    }
   }g.putImageData(this.out,0,0);
 }
}
return {Fabric};
})());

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

// Small stereo Foley synthesizer shared by live play and the offline demo recorder.
RR.Foley=class Foley{
 constructor(){
  this.rand=RR.seed(32146);this.enabled=true;this.live=false;this.pop=0;this.pulse=0;this.drain=0;this.speed=0;this.power=0;this.phase=0;this.last=0;this.lpf=0;this.middle=0;this.bubble=0;this.illustrate=0;this.pan=0;this.right=0;this.scritch=0;this.prev=0;this.events=[];this.key=4;this.sediment=.5;
 }
 unlock(){
  if(!this.enabled||this.capture)return;
  try{
   if(!this.ac){
    const a=this.ac=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
    this.next=a.currentTime;this.gain=a.createGain();this.gain.connect(a.destination);
    const feed=()=>{
     if(a.state!=='running')return;
     this.next=Math.max(this.next,a.currentTime+.005);
     while(this.next<a.currentTime+.083){
       const buff=a.createBuffer(2,2048,a.sampleRate),src=a.createBufferSource();
       this.synth(buff.getChannelData(0),buff.getChannelData(1),a.sampleRate);
       src.buffer=buff;src.connect(this.gain);src.start(this.next);this.next+=buff.duration;
     }
    };
    this.interval=setInterval(feed,23);feed();
   }
   if(this.ac.state!=='running')this.ac.resume().catch(()=>{});
  }catch(e){this.enabled=false;return false}
 }
 mute(mute){this.enabled=!mute;if(this.enabled)this.unlock();if(this.gain)this.gain.gain.setTargetAtTime(+this.enabled,this.ac.currentTime,.009)}
 update(wash,cursor,done){
   this.pile=wash.pile;this.dry=wash.friction;
   this.live=wash.active&&!done;this.key=wash.tool;this.pulse=wash.scrape;this.drain=Math.min(1,Math.max(wash.flow,Math.min(.37,wash.runoff/1200)));
   this.sediment=wash.filth;this.illustrate=wash.wave;this.targetPan=(cursor.x-.5)*1.2;
 }
 tap(){this.events.push([0,174,.13,.054,0])}
 win(){for(let i=0;i<3;i++)this.events.push([-.106*i,[586,880,1172][i],.11,.74,0])}
 synth(L,R,hz){
   const t=1/hz,k=this.key,r=this.rand,tau=Math.PI*2;
   const motor=[103,68,0,74,0,141][k];
   for(let i=0;i<L.length;i++){
    this.power+=((this.live?1:0)-this.power)*(this.live?95:21)*t;
    this.speed+=(this.pulse-this.speed)*58*t;this.pan+=((this.targetPan||0)-this.pan)*38*t;
    const amp=this.power,v=this.speed,mud=this.sediment,flow=this.drain,noise=r()*2-1;
    this.lpf+=(noise-this.lpf)*.049;this.middle+=(noise-this.middle)*.32;
    const lo=this.lpf,air=noise-this.middle,mid=this.middle-lo;
    this.phase=(this.phase+motor*(1+.064*v+.015*Math.sin(this.last*5.7))*t)%1;
    const rot=tau*this.phase;this.last+=t;
    const hum=Math.sin(rot)+.36*Math.sin(2*rot)+.123*Math.sin(rot*5);
    let tool=0;
    if(k===0)tool=.124*hum+.45*lo+.186*mid+air*(.017+.139*v*mud)*(r()<.15?1:.19);
    if(k===1)tool=.093*hum+.259*mid+.46*lo+.177*air*(.58+.36*r())+.075*noise*Math.sin(rot*.0+this.last*58);
    if(k===2)tool=.082*air+.21*mid+.22*lo;
    if(k===3)tool=(.185*hum+.37*lo+.138*mid+.05*air)*(.858+.142*Math.sin(this.last*42))+.064*mid*v;
    if(k===4){
      this.scritch=(this.scritch+(166+v*172+44*Math.sin(this.last*20)+12*lo)*t)%1;
      const grip=Math.max(0,Math.sin(this.last*23)+Math.sin(this.last*7.7)*.79-.6);
      tool=(.73*lo+.22*mid+.023*air)*(.16+v*.97)+Math.sin(tau*this.scritch)*.066*v*grip+.146*lo*this.illustrate;
    }
    if(k===5)tool=.138*hum+.49*lo+.18*mid+.07*air;
    if(r()<t*(flow*28+(k===2?57:k===4?16:k===5?24:5)*amp)){
      const freq=flow>.16?145+410*r():k===2?680+1100*r():244+470*r();
      this.events.push([0,freq,(.035+r()*.082)*(.5+flow+amp*.41),.043+r()*.061,1]);
    }
    let effects=0;
    for(let j=this.events.length-1;j>=0;j--){
      const e=this.events[j];e[0]+=t;const age=e[0];if(age<0)continue;
      if(age>=e[3]){this.events.splice(j,1);continue}
      const u=age/e[3];effects+=e[2]*Math.sin(tau*age*e[1]*(1+e[4]*u*.66))*Math.exp(-5*u)*Math.min(1,age*850);
    }
    const drip=flow*(lo*.8+mid*.135+.03*air)*(.77+.23*Math.cos(this.last*34));
    if(this.pile){
      if(k===3||k===4||k===5)tool=tool*(.97-this.pile*.04)+mid*v*this.dry*.28+lo*.085*this.pile;
      if(k===0)tool+=this.dry*v*noise*(r()<.018?.38:.012);
    }
    const z=amp*tool,pan=this.pan;
    this.right+=(r()-.5-this.right)*.174;
    L[i]=.83*Math.tanh((drip+effects+z*(1-pan*.49)+this.right*amp*.11)*1.64);
    R[i]=.83*Math.tanh((drip+effects+z*(1+pan*.49)-this.right*amp*.12)*1.64);
   }
 }
};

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
