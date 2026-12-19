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
