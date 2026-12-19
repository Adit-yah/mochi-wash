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
