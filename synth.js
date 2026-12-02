'use strict';
// ====================== shared helpers ======================
const PPQ=96,BAR=384;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const uid=()=>Math.random().toString(36).slice(2,9);
const NN=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const noteName=p=>NN[p%12]+(Math.floor(p/12)-1);
const isBlack=p=>[1,3,6,8,10].includes(p%12);
function deepClone(o){return JSON.parse(JSON.stringify(o));}
function mergeInto(base,over){for(const k in over){const v=over[k];if(v&&typeof v==='object'&&!Array.isArray(v)&&base[k]&&typeof base[k]==='object')mergeInto(base[k],v);else base[k]=v;}return base;}

// ====================== wavetables ======================
const NH=64;
const mk=fn=>{const a=new Float32Array(NH+1);for(let n=1;n<=NH;n++)a[n]=fn(n);return a;};
const mkp=(fa,fp)=>{const a=mk(fa),p=new Float32Array(NH+1);for(let n=1;n<=NH;n++)p[n]=fp(n);a.ph=p;return a;}; // amplitude + per-harmonic phase
const gauss=(n,c,w)=>Math.exp(-((n-c)*(n-c))/w);
function rng(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function rndTable(seed,k,dens){const r=rng(seed);return mk(n=>{const a=r()<dens?r():0;return a/Math.pow(n,k);});}
const sine=mk(n=>n===1?1:0),tri=mk(n=>n%2?((n>>1)%2?-1:1)/(n*n):0),saw=mk(n=>1/n),sqr=mk(n=>n%2?1/n:0);
const pulse=w=>mk(n=>Math.abs(Math.sin(n*Math.PI*w))/n);
const TABLES=[
 {name:'Basic',frames:[sine,tri,saw,sqr]},
 {name:'Bass',frames:[sine,mk(n=>n<=4?1/n:0),mk(n=>n<=10?1/n:0),mk(n=>n<=24?(n%2?1:.55)/n:0)]},
 {name:'Pluck',frames:[mk(n=>1/(n*n)),mk(n=>n<=14?1/Math.pow(n,1.2):0),mk(n=>1/Math.pow(n,.9)),mk(n=>(n%2?1:.5)/Math.pow(n,.7))]},
 {name:'Pad',frames:[mk(n=>n<=3?1/n:0),mk(n=>(n<=8?1/Math.pow(n,1.4):0)+.5*gauss(n,6,4)/n),mk(n=>[1,2,3,4,6,8].includes(n)?.6/Math.sqrt(n):0),mk(n=>gauss(n,7,14)/Math.pow(n,.3))]},
 {name:'Keys',frames:[mk(n=>({1:1,2:.3,3:.5,5:.2,7:.1}[n]||0)),mk(n=>n<=8?Math.pow(.6,n-1):0),mk(n=>({1:1,2:.7,3:.2,4:.3,6:.15}[n]||0)),mk(n=>n<=12?(n%2?1:.25)/n:0)]},
 {name:'Vowels',frames:[mk(n=>gauss(n,4,5)+.5*gauss(n,10,8)),mk(n=>gauss(n,3,3)+.4*gauss(n,6,5)),mk(n=>gauss(n,5,4)+.7*gauss(n,13,10)),mk(n=>gauss(n,2,2)+.6*gauss(n,8,6))]},
 {name:'Growl',frames:[mk(n=>(n<=40?1/n:0)*(1+.9*Math.sin(n*1.3))),mk(n=>(n<=40?1/Math.pow(n,.85):0)*(1+.9*Math.sin(n*.7+1))),mk(n=>(1/Math.pow(n,.75))*(.5+.5*Math.abs(Math.sin(n*.5)))),mk(n=>(n%3?1:.2)/Math.pow(n,.7))]},
 {name:'Digital',frames:[rndTable(7,.8,.7),rndTable(21,.7,.6),rndTable(99,.9,.8),rndTable(3,.6,.5)]},
 {name:'Metal',frames:[mk(n=>[1,3,5,7,11,13,17,19,23].includes(n)?1/Math.pow(n,.5):0),mk(n=>n%2?0:1/Math.pow(n,.6)),mk(n=>(n>4&&n<24)?.9/Math.sqrt(n):(n===1?1:0)),mk(n=>Math.abs(Math.sin(n*2.3))/Math.pow(n,.55))]},
 {name:'Organ',frames:[mk(n=>({1:1,2:.8,3:.6,4:.5,6:.3,8:.25}[n]||0)),mk(n=>({1:1,2:.3,3:.9,5:.6,6:.2}[n]||0)),mk(n=>({1:1,2:1,3:1,4:1,5:.6,6:.6,8:.4}[n]||0)),mk(n=>({1:.6,2:.2,3:1,4:.2,5:.8,7:.7}[n]||0))]},
 {name:'Reese',frames:[saw,mk(n=>n<=12?1.2/n:.35/n),mk(n=>(1/n)*(n%2?1:.6)),mk(n=>1/Math.pow(n,.9))]},
 {name:'Pulse',frames:[pulse(.5),pulse(.3),pulse(.18),pulse(.08)]},
 // phase-dispersed tables: same harmonics, phases smeared so the energy "falls" through the cycle (kick / zap character)
 {name:'Kick Disperse',frames:[mkp(n=>n<=3?1/n:0,n=>0),mkp(n=>n<=16?1/Math.pow(n,.7):0,n=>.012*n*n),mkp(n=>n<=32?1/Math.pow(n,.6):0,n=>.035*n*n),mkp(n=>1/Math.pow(n,.55),n=>.09*n*n)]},
 {name:'Scatter',frames:[mkp(n=>1/n,n=>0),mkp(n=>1/Math.pow(n,.9),n=>Math.sin(n*12.9898)*1.2),mkp(n=>1/Math.pow(n,.8),n=>Math.sin(n*78.233)*3.14),mkp(n=>1/Math.pow(n,.7),n=>Math.sin(n*37.719)*3.14+n*.2)]},
 {name:'Glass',frames:[mkp(n=>({1:1,3:.5,5:.35,8:.4,13:.3}[n]||0),n=>n*.4),mkp(n=>({1:1,2:.2,5:.6,9:.5,14:.4,21:.3}[n]||0),n=>n*n*.03),mkp(n=>({1:.6,4:.7,7:.6,11:.5,18:.45,27:.3}[n]||0),n=>n*.9),mkp(n=>gauss(n,14,60)*.8+(n===1?.7:0),n=>n*n*.05)]},
 {name:'Choir Air',frames:[mkp(n=>gauss(n,3,5)+.4*gauss(n,9,10),n=>Math.sin(n*5.1)*3),mkp(n=>gauss(n,5,8)+.5*gauss(n,14,14),n=>Math.sin(n*9.7)*3),mkp(n=>gauss(n,4,6)+.6*gauss(n,20,30),n=>Math.sin(n*3.3)*3),mkp(n=>gauss(n,8,20)+.3*gauss(n,26,40),n=>Math.sin(n*7.9)*3)]}
];
const FX_DEF=()=>({filt:{on:0,type:0,cut:1200,res:1.5,mix:1},disp:{on:0,amt:.5,freq:900,spread:.5,mix:1},fshift:{on:0,hz:60,lo:0,mid:0,hi:1,mix:1},wide:{on:0,width:.5,depth:.4,mix:1}});
function ensureFx(F){const d=FX_DEF();for(const k in d){if(!F[k])F[k]=d[k];else for(const q in d[k])if(F[k][q]===undefined)F[k][q]=d[k][q];}return F;}
const WARPS=['Off','Bend','Sync','Mirror','Fold','FM','Crush'];
function waveCoefs(ti,morph){ // -> {re,im}: sin(n*x+phase) = im*sin + re*cos, blended between neighbouring frames
  const fr=TABLES[ti].frames,pos=clamp(morph,0,1)*(fr.length-1),i=Math.min(fr.length-2,Math.floor(pos)),f=pos-i;
  const re=new Float32Array(NH+1),im=new Float32Array(NH+1),A0=fr[i],A1=fr[i+1];
  for(let n=1;n<=NH;n++){const p0=A0.ph?A0.ph[n]:0,p1=A1.ph?A1.ph[n]:0;
    im[n]=A0[n]*Math.cos(p0)*(1-f)+A1[n]*Math.cos(p1)*f;re[n]=A0[n]*Math.sin(p0)*(1-f)+A1[n]*Math.sin(p1)*f;}
  return {re,im};
}
// one single-cycle waveform (time domain) with warp applied, normalised to peak 1
function cycle(ti,morph,wm,wa,N,maxH){
  const co=waveCoefs(ti,morph),y=new Float32Array(N),H=Math.min(NH,maxH||NH),TP=2*Math.PI;
  for(let i=0;i<N;i++){
    const x=i/N;let ph=x;
    if(wm===1)ph=Math.pow(x,1+wa*2.5);
    else if(wm===2)ph=(x*(1+wa*4))%1;
    else if(wm===3){const u=(x*(1+wa*2))%1;ph=u<.5?u*2:2-u*2;}
    else if(wm===5)ph=x+wa*.3*Math.sin(TP*2*x);
    let s=0;for(let n=1;n<=H;n++)if(co.im[n]||co.re[n])s+=co.im[n]*Math.sin(TP*n*ph)+co.re[n]*Math.cos(TP*n*ph);
    y[i]=s;
  }
  let pk=1e-6;for(let i=0;i<N;i++)pk=Math.max(pk,Math.abs(y[i]));
  for(let i=0;i<N;i++)y[i]/=pk;
  if(wm===4){const k=1+wa*5;for(let i=0;i<N;i++)y[i]=Math.sin(y[i]*k*1.2);}
  if(wm===6){const L=Math.pow(2,Math.max(1,8-wa*6.5));for(let i=0;i<N;i++)y[i]=Math.round(y[i]*L)/L;}
  if(wm===4||wm===6){pk=1e-6;for(let i=0;i<N;i++)pk=Math.max(pk,Math.abs(y[i]));for(let i=0;i<N;i++)y[i]/=pk;}
  return y;
}
const COS512=new Float32Array(512),SIN512=new Float32Array(512);
for(let i=0;i<512;i++){COS512[i]=Math.cos(2*Math.PI*i/512);SIN512[i]=Math.sin(2*Math.PI*i/512);}
function waveHarmonics(ti,morph,wm,wa){
  if(!wm||wa<.005)return waveCoefs(ti,morph);
  const N=512,y=cycle(ti,morph,wm,wa,N,NH),re=new Float32Array(NH+1),im=new Float32Array(NH+1);
  for(let n=1;n<=NH;n++){let a=0,b=0;for(let i=0;i<N;i++){const k=(n*i)&511;a+=y[i]*COS512[k];b+=y[i]*SIN512[k];}re[n]=2*a/N;im[n]=2*b/N;}
  return {re,im};
}

// ====================== patch model ======================
const FT=['lowpass','highpass','bandpass','notch'];
// ---- shapeable modulation sources (max 8 points) ----
const LFO_PRE=[{pts:[[0,-1],[.5,1]],sm:1},{pts:[[0,-1],[.5,1]],sm:0},{pts:[[0,1],[.4999,1],[.5,-1],[.9999,-1]],sm:0},{pts:[[0,1],[.999,-1]],sm:0}]; // indexed by old shape: sine, tri, square, saw
function modShapes(Mo){
  for(const id of ['lfo1','lfo2','lfo3']){const L=Mo[id];if(!L)continue;if(L.mode===undefined)L.mode=0;if(!L.pts){const pr=LFO_PRE[L.shape]||LFO_PRE[1];L.pts=pr.pts.map(p=>p.slice());L.sm=pr.sm;}}
  const E=Mo.env;if(E&&E.mode===undefined)E.mode=1;if(E&&!E.pts){const a=Math.max(.002,E.a||.01),d=Math.max(.02,E.d||.4),len=a+d*3;E.len=len;E.pts=[[0,0],[a/len,1],[(a+d)/len,.37],[(a+2*d)/len,.14],[1,.05]];}
  return Mo;
}
function lfoAt(L,ph){
  ph=((ph%1)+1)%1;const p=L.pts,n=p.length;let i=0;while(i<n-1&&p[i+1][0]<=ph)i++;
  const x0=p[i][0],y0=p[i][1],x1=i<n-1?p[i+1][0]:1,y1=i<n-1?p[i+1][1]:p[0][1];let t=x1>x0?(ph-x0)/(x1-x0):0;if(L.sm)t=(1-Math.cos(Math.PI*t))/2;return y0+(y1-y0)*t;
}
function modEnvAt(E,tt){
  const u=clamp(tt/Math.max(.02,E.len||.8),0,1),p=E.pts,n=p.length;if(u>=p[n-1][0])return p[n-1][1];let i=0;while(i<n-2&&p[i+1][0]<=u)i++;
  const x0=p[i][0],x1=p[i+1][0],t=x1>x0?(u-x0)/(x1-x0):0;return p[i][1]+(p[i+1][1]-p[i][1])*t;
}
const LFO_DIVS=[['1 bar',4],['1/2',2],['1/4',1],['1/4T',2/3],['1/8',.5],['1/8T',1/3],['1/16',.25],['1/16T',1/6]];
const DLY_DIVS=[['1/4',1],['1/8',.5],['1/8.',.75],['1/16',.25],['1/4T',2/3]];
const DEF_PATCH={
 eng:{
  wave:{on:1,lvl:.85,pitch:0,fine:0,table:0,morph:.3,wm:0,wa:0,swarm:0},
  sub:{on:0,lvl:.7,pitch:-12,shape:0,grit:0,thick:0},
  metal:{on:0,lvl:.4,pitch:0,type:0,amt:.5,ratio:.5,drive:0},
  noise:{on:0,lvl:.25,type:0,tone:.6,reso:.2}
 },
 filt:{type:0,cut:18000,res:0,env:0,envOn:1,a:.002,d:.3,s:0},
 lfo:{target:0,shape:0,rate:2,depth:0},
 amp:{a:.003,d:.3,s:.8,r:.15},
 glob:{mono:0,gl:.04,oct:0},
 fx:{dist:{on:0,type:4,drive:.4,mix:1},chorus:{on:0,rate:.8,depth:.5,mix:.4},delay:{on:0,div:1,fb:.35,mix:.3},reverb:{on:0,size:1,mix:.25},filt:{on:0,type:0,cut:1200,res:1.5,mix:1},disp:{on:0,amt:.5,freq:900,spread:.5,mix:1},fshift:{on:0,hz:60,lo:0,mid:0,hi:1,mix:1},wide:{on:0,width:.5,depth:.4,mix:1}},
 mod:{lfo1:{shape:1,rate:2,mode:0},lfo2:{shape:1,rate:4,mode:0},lfo3:{shape:1,rate:1,mode:0},env:{a:.01,d:.4,mode:1},slots:[]}
};
const mkPatch=over=>mergeInto(deepClone(DEF_PATCH),over||{});
const FACTORY=[
 // ---- bass ----
 ['Sub Weight','Bass',{eng:{wave:{on:0},sub:{on:1,lvl:.95,pitch:-12,shape:0}},filt:{cut:1500},amp:{a:.004,d:.2,s:1,r:.12},glob:{mono:1,gl:.03}}],
 ['808 Glide','Bass',{eng:{wave:{on:0},sub:{on:1,lvl:.95,pitch:-12,shape:0,grit:.3}},amp:{a:.003,d:1.6,s:.3,r:.4},glob:{mono:1,gl:.1}}],
 ['Dub Growl','Bass',{mod:{lfo1:{shape:1,rate:4},slots:[{src:'lfo1',dst:'morph',amt:.45}]},eng:{wave:{table:6,morph:.35,wm:4,wa:.45,swarm:.3},sub:{on:1,lvl:.55,pitch:-12}},filt:{cut:1100,res:7,env:.4,d:.25,s:.3},lfo:{target:0,shape:0,rate:2,depth:.55},amp:{a:.003,d:.3,s:.9,r:.12},glob:{mono:1,gl:.03,oct:-1},fx:{dist:{on:1,type:0,drive:.5,mix:.6}}}],
 ['Talking Wobble','Bass',{eng:{wave:{table:5,morph:.5,swarm:.15},sub:{on:1,lvl:.5,pitch:-12}},filt:{cut:900,res:9,env:.2,d:.3,s:.5},lfo:{target:0,shape:1,rate:4,depth:.75},amp:{s:.9,r:.1},glob:{mono:1,oct:-1}}],
 ['Reese Rumble','Bass',{eng:{wave:{table:10,morph:.3,swarm:.55},sub:{on:1,lvl:.6,pitch:-12}},filt:{cut:1800,res:2,env:.25,d:.5,s:.5},amp:{a:.01,s:.9,r:.2},glob:{mono:1,oct:-1},fx:{chorus:{on:1,rate:.5,depth:.5,mix:.35}}}],
 ['Neuro Bite','Bass',{eng:{wave:{table:8,morph:.4,wm:5,wa:.6,swarm:.2},metal:{on:1,lvl:.35,type:1,amt:.6,ratio:.4}},filt:{cut:2200,res:6,env:.5,d:.2,s:.2},lfo:{target:0,shape:1,rate:4,depth:.4},amp:{s:.85,r:.1},glob:{mono:1,oct:-1},fx:{dist:{on:1,type:2,drive:.55,mix:.7}}}],
 ['Hard Wub','Bass',{eng:{wave:{table:1,morph:.7,wm:2,wa:.3,swarm:.4},sub:{on:1,lvl:.6,pitch:-12}},filt:{cut:700,res:10,env:.5,d:.15,s:.2},lfo:{target:0,shape:2,rate:6,depth:.7},glob:{mono:1,oct:-1},fx:{dist:{on:1,type:1,drive:.5,mix:.5}}}],
 // ---- leads ----
 ['Super Saw','Lead',{eng:{wave:{table:0,morph:.66,swarm:.8}},filt:{cut:9000,res:1},amp:{a:.01,d:.3,s:.8,r:.3},fx:{chorus:{on:1,rate:.6,depth:.45,mix:.3},reverb:{on:1,size:1,mix:.2}}}],
 ['Screech Sync','Lead',{eng:{wave:{table:0,morph:.66,wm:2,wa:.5,swarm:.3}},filt:{cut:7000,res:3,env:.2,d:.3},amp:{s:.8,r:.2},fx:{delay:{on:1,div:1,fb:.3,mix:.2}}}],
 ['Pluck Lead','Lead',{mod:{env:{a:.003,d:.35},slots:[{src:'env',dst:'morph',amt:.4}]},eng:{wave:{table:2,morph:.45,swarm:.35}},filt:{cut:2600,res:5,env:.7,d:.2,s:0},amp:{a:.001,d:.25,s:0,r:.2},fx:{delay:{on:1,div:2,fb:.3,mix:.25},reverb:{on:1,size:0,mix:.2}}}],
 ['Square Lead','Lead',{eng:{wave:{table:11,morph:.15,swarm:.2}},filt:{cut:4500,res:2,env:.3,d:.3,s:.5},amp:{s:.7,r:.15}}],
 ['Vocal Chop','Lead',{eng:{wave:{table:5,morph:.4,swarm:.25}},filt:{cut:8000},amp:{a:.005,d:.4,s:.7,r:.2},fx:{reverb:{on:1,size:1,mix:.25}}}],
 // ---- keys / chords ----
 ['Stab Chord','Keys',{eng:{wave:{table:0,morph:.66,swarm:.7}},filt:{cut:3200,res:2,env:.6,d:.18,s:0},amp:{a:.002,d:.22,s:0,r:.15},fx:{chorus:{on:1,rate:.5,depth:.5,mix:.3},reverb:{on:1,size:1,mix:.2}}}],
 ['Pad Wash','Keys',{eng:{wave:{table:3,morph:.5,swarm:.6}},filt:{cut:3200},amp:{a:.5,d:.8,s:.8,r:1.1},fx:{chorus:{on:1,rate:.4,depth:.6,mix:.4},reverb:{on:1,size:2,mix:.35}}}],
 ['Soft Keys','Keys',{eng:{wave:{table:4,morph:.3}},filt:{cut:6500,env:.2,d:.4,s:.2},amp:{a:.003,d:.9,s:.25,r:.35},fx:{reverb:{on:1,size:0,mix:.15}}}],
 ['Bell Pluck','Keys',{eng:{wave:{table:8,morph:.2,swarm:.1},metal:{on:1,lvl:.25,type:1,amt:.35,ratio:.6}},filt:{cut:9000},amp:{a:.001,d:.7,s:0,r:.5},fx:{delay:{on:1,div:2,fb:.35,mix:.3},reverb:{on:1,size:1,mix:.3}}}],
 // ---- fx ----
 ['Noise Riser','FX',{eng:{wave:{on:0},noise:{on:1,lvl:.7,type:2,tone:.4}},filt:{cut:3000,res:4,env:.8,a:1.5,d:2,s:1},amp:{a:1.2,d:1,s:1,r:.6},fx:{reverb:{on:1,size:2,mix:.3}}}]
];
let USER_PRESETS=[];
try{USER_PRESETS=JSON.parse(localStorage.getItem('sp:presets')||'[]');}catch(e){USER_PRESETS=[];}
function allPresets(){return FACTORY.map(f=>({name:f[0],cat:f[1],patch:f[2],user:false})).concat(USER_PRESETS.map(u=>({name:u.name,cat:'User',patch:u.patch,user:true})));}
function presetPatch(name){const p=allPresets().find(x=>x.name===name)||allPresets()[0];return mkPatch(deepClone(p.patch));}

// ====================== audio engine ======================
const A={samples:new Map(),ctx:null,master:null,out:null,noise:null,buses:new Map(),voices:new Set(),waves:new Map(),oscs:0,lastOhat:null,mono:new Map(),rev:[null,null,null],lit:[],visV:[]};
function silentWav(){const n=800,b=new Uint8Array(44+n*2),dv=new DataView(b.buffer);const w=(o,s)=>{for(let i=0;i<s.length;i++)b[o+i]=s.charCodeAt(i);};w(0,'RIFF');dv.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,8000,true);dv.setUint32(28,16000,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);w(36,'data');dv.setUint32(40,n*2,true);return URL.createObjectURL(new Blob([b],{type:'audio/wav'}));}
function audioInit(){
  if(A.ctx){if(A.ctx.state!=='running')A.ctx.resume();return true;}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC){toast('Web Audio not supported');return false;}
  try{if(navigator.audioSession)navigator.audioSession.type='playback';else if(/iPhone|iPad|iPod/.test(navigator.userAgent)){const au=document.createElement('audio');au.src=silentWav();au.loop=true;au.play().catch(()=>{});}}catch(e){}
  const c=A.ctx=new AC({latencyHint:'interactive'});
  A.master=c.createGain();const comp=c.createDynamicsCompressor();comp.threshold.value=-10;comp.knee.value=12;comp.ratio.value=4;comp.attack.value=.003;comp.release.value=.2;
  A.out=c.createGain();A.out.connect(A.master);A.master.connect(comp);comp.connect(c.destination);
  const len=c.sampleRate*2,b=c.createBuffer(1,len,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;A.noise=b;
  applyMix();return true;
}
function audible(l){return !l.mute&&(!P.layers.some(x=>x.solo)||l.solo);}
function applyMix(){if(!A.ctx)return;const t=A.ctx.currentTime;A.master.gain.setTargetAtTime(P.master,t,.01);for(const l of P.layers){const b=A.buses.get(l.id);if(b)b.vol.gain.setTargetAtTime(audible(l)?l.vol:0,t,.015);}}
// ---- distortion curves ----
const shCache=new Map();
function shaperCurve(k){let c=shCache.get(k);if(!c){c=new Float32Array(1024);const th=Math.tanh(k);for(let i=0;i<1024;i++){const x=i/511.5-1;c[i]=Math.tanh(k*x)/th;}shCache.set(k,c);}return c;}
function pdCurve(amt,res){
  const key='pd'+amt.toFixed(2)+'|'+res.toFixed(2);let c=shCache.get(key);if(c)return c;
  c=new Float32Array(2048);const d=.5-amt*.46,k=1+res*7;
  for(let i=0;i<2048;i++){const ph=i/2047; // 0..1 phase
    const w=ph<d?ph*.5/d:.5+(ph-d)*.5/(1-d); // bend: sine -> saw-like as amt rises
    const pure=Math.cos(2*Math.PI*w),reso=(1-ph)*Math.cos(2*Math.PI*k*w);
    c[i]=(1-res)*pure+res*reso;}
  shCache.set(key,c);return c;
}
function distCurve(type,drive){
  const key='d'+type+'|'+drive.toFixed(2);let c=shCache.get(key);if(c)return c;
  c=new Float32Array(2048);const k=1+drive*24;
  for(let i=0;i<2048;i++){const x=i/1023.5-1;let y;
    if(type===0)y=Math.tanh(k*x)/Math.tanh(k);
    else if(type===1)y=clamp(k*x,-1,1);
    else if(type===2)y=Math.sin(x*k*Math.PI/2*.8);
    else if(type===4){const ks=1+drive*7,bias=.18*drive,n=Math.max(Math.abs(Math.tanh(ks+bias)-Math.tanh(bias)),Math.abs(Math.tanh(-ks+bias)-Math.tanh(bias)));y=(Math.tanh(ks*x+bias)-Math.tanh(bias))/n;} // warm tape/tube-style saturation (asymmetric -> even harmonics)
    else{const L=Math.max(10,Math.round(72/(1+drive*7)));y=Math.round(x*L)/L;}
    c[i]=y;}
  shCache.set(key,c);return c;
}
function makeIR(sec,decay,dark){const sr=A.ctx.sampleRate,len=Math.floor(sr*sec),b=A.ctx.createBuffer(2,len,sr);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let lp=0;for(let i=0;i<len;i++){const x=(Math.random()*2-1)*Math.pow(1-i/len,decay);lp+=(x-lp)*dark;d[i]=lp*2.2;}}return b;}
function getRev(size){
  if(!A.rev[size]){const cfg=[[.8,3.2],[2,2.7],[3.8,2.5]][size],cv=A.ctx.createConvolver();cv.buffer=makeIR(cfg[0],cfg[1],.4);cv.connect(A.out);A.rev[size]=cv;}
  return A.rev[size];
}
// ---- per-layer bus (vol + synth FX chain) ----
function makeBus(l){
  const c=A.ctx,b={};b.vol=c.createGain();b.vol.gain.value=audible(l)?l.vol:0;b.vol.connect(A.out);
  if(l.type!=='synth'){b.in=b.vol;return b;}
  const G=()=>c.createGain();
  b.in=G();
  // distortion
  b.dDry=G();b.dWet=G();b.shaper=c.createWaveShaper();b.shaper.oversample='2x';b.dOut=G();
  b.in.connect(b.dDry);b.in.connect(b.shaper);b.shaper.connect(b.dWet);b.dDry.connect(b.dOut);b.dWet.connect(b.dOut);
  // chorus
  b.cDry=G();b.cWet=G();b.cD1=c.createDelay(.1);b.cD2=c.createDelay(.1);b.cD1.delayTime.value=.014;b.cD2.delayTime.value=.021;b.cOut=G();
  b.cLfo=c.createOscillator();b.cLfo.frequency.value=.8;b.cG1=G();b.cG2=G();b.cG2.gain.value=-1;
  b.cLfo.connect(b.cG1);b.cLfo.connect(b.cG2);b.cG1.connect(b.cD1.delayTime);b.cG2.connect(b.cD2.delayTime);b.cLfo.start();
  const MOD=src=>{const m={in:G(),dry:G(),wet:G(),out:G()};src.connect(m.in);m.in.connect(m.dry);m.dry.connect(m.out);m.wet.connect(m.out);return m;};
  // FX filter module: one biquad (LP/HP/BP/notch/shelves/peak) + phaser + comb + formant, only the selected one is audible
  b.fm=MOD(b.dOut);{const m=b.fm;
    b.fBiq=c.createBiquadFilter();b.gB=G();m.in.connect(b.fBiq);b.fBiq.connect(b.gB);b.gB.connect(m.wet);
    b.fAp=[];let prev=m.in;b.gP=G();b.gPd=G();for(let i=0;i<6;i++){const a=c.createBiquadFilter();a.type='allpass';prev.connect(a);prev=a;b.fAp.push(a);}prev.connect(b.gP);b.gP.connect(m.wet);m.in.connect(b.gPd);b.gPd.connect(m.wet);
    b.pLfo=c.createOscillator();b.pLfo.frequency.value=.35;b.pLg=G();b.pLg.gain.value=1100;b.pLfo.connect(b.pLg);b.fAp.forEach(a=>b.pLg.connect(a.detune));b.pLfo.start();
    b.cmb=c.createDelay(.05);b.gC=G();b.gCd=G();m.in.connect(b.cmb);b.cmb.connect(b.gC);b.gC.connect(m.wet);m.in.connect(b.gCd);b.gCd.connect(m.wet);
    b.fmt=[0,1,2].map(()=>{const f=c.createBiquadFilter();f.type='bandpass';m.in.connect(f);return f;});b.gF=G();b.fmt.forEach(f=>f.connect(b.gF));b.gF.connect(m.wet);}
  // phase disperser: 32 all-pass filters in series
  b.dm=MOD(b.fm.out);{b.dAp=[];let prev=b.dm.in;for(let i=0;i<32;i++){const a=c.createBiquadFilter();a.type='allpass';prev.connect(a);prev=a;b.dAp.push(a);}prev.connect(b.dm.wet);}
  // frequency shifter (single-sideband via IIR Hilbert pair), low / mid / high bands can be shifted independently
  b.sm=MOD(b.dm.out);{const m=b.sm,sr=c.sampleRate;
    const lr=(type,f,src)=>{const a=c.createBiquadFilter(),a2=c.createBiquadFilter();a.type=a2.type=type;a.frequency.value=a2.frequency.value=f;a.Q.value=a2.Q.value=.707;src.connect(a);a.connect(a2);return a2;};
    const lo=lr('lowpass',250,m.in),hi=lr('highpass',2500,m.in),mid=lr('lowpass',2500,lr('highpass',250,m.in));
    b.bands=[lo,mid,hi].map(n=>{const sh=G(),th=G();n.connect(sh);n.connect(th);th.connect(m.wet);return {sh,th};});
    const sum=G();b.bands.forEach(x=>x.sh.connect(sum));
    const ap=(cs,src)=>{let p=src;for(const a of cs){const a2=a*a,f=c.createIIRFilter([a2,0,-1],[1,0,-a2]);p.connect(f);p=f;}return p;};
    const dl=c.createDelay(.01);dl.delayTime.value=1/sr;sum.connect(dl);
    const I=ap([0.4021921162426,0.8561710882420,0.9722909545651,0.9952884791278],sum),Q=ap([0.6923878,0.9360654322959,0.9882295226860,0.9987488452737],dl);
    const ig=G(),qg=G();ig.gain.value=0;qg.gain.value=0;I.connect(ig);Q.connect(qg);
    b.shC=c.createOscillator();b.shS=c.createOscillator();b.shC.setPeriodicWave(c.createPeriodicWave(new Float32Array([0,1]),new Float32Array([0,0])));
    b.shC.frequency.value=b.shS.frequency.value=0;b.shC.connect(ig.gain);b.shS.connect(qg.gain);
    b.shSign=G();b.shSign.gain.value=-1;qg.connect(b.shSign);ig.connect(m.wet);b.shSign.connect(m.wet);b.shC.start();b.shS.start();}
  b.dm.out.connect(b.sm.in);
  b.sm.out.connect(b.cDry);b.sm.out.connect(b.cD1);b.sm.out.connect(b.cD2);b.cD1.connect(b.cWet);b.cD2.connect(b.cWet);b.cDry.connect(b.cOut);b.cWet.connect(b.cOut);
  // stereo widener (mid/side + two decorrelating chorus-style taps), placed after the chorus
  b.wm=MOD(b.cOut);{const m=b.wm,sp=c.createChannelSplitter(2),mg=c.createChannelMerger(2);m.in.channelCount=2;m.in.channelCountMode='explicit';m.in.connect(sp);
    const gM=G(),gS=G(),gSn=G();sp.connect(gM,0);sp.connect(gM,1);gM.gain.value=.5;sp.connect(gS,0);const ng=G();ng.gain.value=-1;sp.connect(ng,1);ng.connect(gS);gS.gain.value=.5;
    const Lb=G(),Rb=G();gM.connect(Lb);gM.connect(Rb);b.wSL=G();b.wSR=G();gS.connect(b.wSL);gS.connect(b.wSR);b.wSL.connect(Lb);b.wSR.connect(Rb);
    const tap=(base,rate,dst)=>{const d=c.createDelay(.05);d.delayTime.value=base;const o=c.createOscillator();o.frequency.value=rate;const og=G();og.gain.value=.003;o.connect(og);og.connect(d.delayTime);o.start();const g=G();gM.connect(d);d.connect(g);g.connect(dst);return g;};
    b.wDL=tap(.013,.31,Lb);b.wDR=tap(.019,.23,Rb);Lb.connect(mg,0,0);Rb.connect(mg,0,1);mg.connect(m.wet);}
  // delay
  b.xDry=G();b.xWet=G();b.dly=c.createDelay(2);b.dfb=G();b.dlp=c.createBiquadFilter();b.dlp.type='lowpass';b.dlp.frequency.value=4500;b.xOut=G();
  b.wm.out.connect(b.xDry);b.wm.out.connect(b.dly);b.dly.connect(b.xWet);b.dly.connect(b.dlp);b.dlp.connect(b.dfb);b.dfb.connect(b.dly);b.xDry.connect(b.xOut);b.xWet.connect(b.xOut);
  b.xOut.connect(b.vol);
  // reverb send (tapped after volume so mute silences it)
  b.revSend=G();b.revSend.gain.value=0;b.vol.connect(b.revSend);b.revIdx=-1;
  return b;
}
function bus(l){let b=A.buses.get(l.id);if(!b){b=makeBus(l);A.buses.set(l.id,b);if(l.type==='synth')applyFx(l);}return b;}
function busIn(l){return bus(l).in;}
function resetBuses(){A.buses.forEach(b=>{try{b.vol.disconnect();b.in.disconnect();if(b.cLfo)b.cLfo.stop();if(b.modTimer)clearInterval(b.modTimer);}catch(e){}});A.buses.clear();A.mono.clear();}
function applyFx(l){
  if(!A.ctx||l.type!=='synth')return;
  const b=bus(l),F=l.patch.fx,t=A.ctx.currentTime,sp=60/P.bpm;
  const d=F.dist;b.shaper.curve=distCurve(d.type,d.drive);b.dWet.gain.setTargetAtTime(d.on?d.mix:0,t,.02);b.dDry.gain.setTargetAtTime(d.on?1-d.mix:1,t,.02);
  const ch=F.chorus;b.cLfo.frequency.setTargetAtTime(ch.rate,t,.05);b.cG1.gain.setTargetAtTime(.0015+ch.depth*.004,t,.05);b.cG2.gain.setTargetAtTime(-(.0015+ch.depth*.004),t,.05);
  b.cWet.gain.setTargetAtTime(ch.on?ch.mix:0,t,.02);b.cDry.gain.setTargetAtTime(ch.on?1-ch.mix*.4:1,t,.02);
  const dl=F.delay;b.dly.delayTime.setTargetAtTime(clamp(DLY_DIVS[dl.div][1]*sp,.02,1.9),t,.03);b.dfb.gain.setTargetAtTime(dl.on?dl.fb:0,t,.02);b.xWet.gain.setTargetAtTime(dl.on?dl.mix:0,t,.02);
  ensureFx(F);applyFxA(l,b,busModTick(l)||{});
  if(!b.modTimer&&busModTick(l))b.modTimer=setInterval(()=>{if(A.buses.get(l.id)!==b){clearInterval(b.modTimer);return;}const a=busModTick(l);if(!a){clearInterval(b.modTimer);b.modTimer=0;return;}applyFxA(l,b,a);},40);
  const rv=F.reverb;b.revSend.gain.setTargetAtTime(rv.on?rv.mix:0,t,.02);
  if(rv.on&&b.revIdx!==rv.size){try{b.revSend.disconnect();}catch(e){}b.revSend.connect(getRev(rv.size));b.revIdx=rv.size;}
}
const VOWELS=[[800,1150,2900],[400,1600,2700],[270,2140,2950],[450,800,2830],[325,700,2700]];
function busModTick(l){
  const Mo=l.patch.mod,sl=((Mo&&Mo.slots)||[]).filter(s=>s&&s.amt&&s.dst&&s.dst[0]==='x'&&/^lfo/.test(s.src));if(!sl.length)return null;
  modShapes(Mo);const acc={},t=A.ctx.currentTime,bb=P.bpm/60;
  for(const s of sl){const L=Mo[s.src];acc[s.dst]=(acc[s.dst]||0)+s.amt*lfoAt(L,t*bb/LFO_DIVS[L.rate][1]);}
  return acc;
}
function applyFxA(l,b,acc){
  const F=ensureFx(l.patch.fx),t=A.ctx.currentTime,T=(p,v)=>p.setTargetAtTime(v,t,.02),ob=(m,on,mix)=>{T(m.dry.gain,on?1-mix:1);T(m.wet.gain,on?mix:0);};
  // filter module
  const f=F.filt,ty=f.type|0,cut=clamp(f.cut*Math.pow(2,(acc.xfcut||0)*4),30,19000),res=clamp(f.res+(acc.xfres||0)*20,0,30);ob(b.fm,f.on,f.mix);
  const BT=['lowpass','highpass','bandpass','notch','lowshelf','highshelf','peaking'];
  if(ty<7){if(b.fBiq.type!==BT[ty])b.fBiq.type=BT[ty];T(b.fBiq.frequency,cut);T(b.fBiq.Q,ty===0||ty===1?res:Math.max(.7,res));T(b.fBiq.gain,ty>=4?clamp(res*1.6-8,-24,24):0);}
  T(b.gB.gain,ty<7?1:0);T(b.gP.gain,ty===7?1:0);T(b.gPd.gain,ty===7?1:0);T(b.gC.gain,ty===8?clamp(res/12,.1,.95):0);T(b.gCd.gain,ty===8?1:0);T(b.gF.gain,ty===9?1.6:0);
  b.fAp.forEach(a=>{T(a.frequency,cut);T(a.Q,.5+res*.15);});T(b.cmb.delayTime,clamp(1/cut,.0001,.04));
  const vp=clamp(Math.log(cut/30)/Math.log(600),0,1)*4,vi=Math.min(3,Math.floor(vp)),vf=vp-vi;b.fmt.forEach((n,k)=>{T(n.frequency,VOWELS[vi][k]*(1-vf)+VOWELS[vi+1][k]*vf);T(n.Q,2+res*.8);});
  // disperser
  const d=F.disp;ob(b.dm,d.on,d.mix);const dc=clamp(d.freq*Math.pow(2,(acc.xdisp||0)*3),40,12000),dq=.35+d.amt*5;
  b.dAp.forEach((a,i)=>{T(a.frequency,clamp(dc*Math.pow(2,(i/31-.5)*2*(.4+d.spread*3)),30,18000));T(a.Q,dq);});
  // frequency shifter
  const fs=F.fshift,hz=clamp(fs.hz+(acc.xshift||0)*500,-2000,2000),flags=[fs.lo,fs.mid,fs.hi];ob(b.sm,fs.on,fs.mix);
  b.bands.forEach((x,i)=>{T(x.sh.gain,flags[i]?1:0);T(x.th.gain,flags[i]?0:1);});
  b.shC.frequency.setTargetAtTime(Math.max(.01,Math.abs(hz)),t,.02);b.shS.frequency.setTargetAtTime(Math.max(.01,Math.abs(hz)),t,.02);T(b.shSign.gain,hz>=0?-1:1);
  // widener
  const w=F.wide,ws=clamp(1+w.width*2.5+(acc.xwidth||0)*2,0,4);ob(b.wm,w.on,w.mix);T(b.wSL.gain,ws);T(b.wSR.gain,-ws);T(b.wDL.gain,w.depth*.55);T(b.wDR.gain,w.depth*.55);
}
function applyAllFx(){for(const l of P.layers)if(l.type==='synth')applyFx(l);}

// ---- wave cache ----
function getWave(ti,morph,wm,wa){
  const m=Math.round(morph*50)/50,a=Math.round(wa*20)/20,key=ti+'|'+m+'|'+wm+'|'+a;let w=A.waves.get(key);
  if(!w){const h=waveHarmonics(ti,m,wm,a);w=A.ctx.createPeriodicWave(h.re,h.im);A.waves.set(key,w);if(A.waves.size>240)A.waves.delete(A.waves.keys().next().value);}
  return w;
}
// ====================== synth voice ======================
function startVoice(layer,pitch,t,vel,opts){
  if(!A.ctx||A.oscs>220)return null;
  const soft=!!(opts&&opts.soft),age=(opts&&opts.age)||0; // soft = live re-trigger while a key is held: no attack / decay restart
  const c=A.ctx,p=layer.patch,E=p.eng,G=p.glob,F=p.filt,Lf=p.lfo,Am=p.amp;
  const base=pitch+12*G.oct,fq=s=>440*Math.pow(2,(base+s-69)/12),nodes=[];
  const out=c.createGain();out.gain.value=0;out.connect(busIn(layer));
  const mix=c.createGain();
  const MH={wave:[],sub:[],eg:{},advSet:null,nf:null};let modStop=()=>{};
  const filt=c.createBiquadFilter();filt.type=FT[F.type]||'lowpass';filt.Q.value=F.type>=2?Math.max(.7,F.res):F.res; // notch/band Q must stay >0 or Web Audio goes silent
  const fenv=F.envOn===0?0:F.env;
  const vm=c.createGain();vm.connect(out);let trem=null;
  if(Lf.depth>0&&Lf.target===1){trem=c.createGain();trem.gain.value=1-Lf.depth*.5;filt.connect(trem);trem.connect(vm);}else filt.connect(vm);
  mix.connect(filt);
  const cut=clamp(F.cut,30,19000),peakF=clamp(F.cut*Math.pow(2,fenv*5),30,19000),susF=clamp(F.cut*Math.pow(2,fenv*5*F.s),30,19000);
  filt.frequency.setValueAtTime(soft?susF:cut,t);
  if(!soft&&Math.abs(fenv)>.01){filt.frequency.exponentialRampToValueAtTime(peakF,t+Math.max(.002,F.a));filt.frequency.setTargetAtTime(susF,t+Math.max(.002,F.a),F.d/3+.005);}
  let lfoG=null;
  if(Lf.depth>0){
    const lo=c.createOscillator();lo.type=['sine','triangle','square','sawtooth'][Lf.shape]||'sine';lo.frequency.value=(P.bpm/60)/LFO_DIVS[Lf.rate][1];
    lfoG=c.createGain();
    if(Lf.target===0){lfoG.gain.value=Lf.depth*4800;lfoG.connect(filt.detune);}
    else if(Lf.target===1){lfoG.gain.value=Lf.depth*.5;lfoG.connect(trem.gain);}
    else lfoG.gain.value=Lf.depth*100;
    const sm=c.createBiquadFilter();sm.type='lowpass';sm.frequency.value=Lf.target===1?38:140;sm.Q.value=.5;lo.connect(sm);sm.connect(lfoG);lo.start(t);nodes.push(lo);
  }
  const prev=G.mono?A.mono.get(layer.id):null,glide=!!(prev&&G.gl>0&&t-prev.end<.1),ratio=glide?Math.pow(2,(prev.base-base)/12):1;
  const mkO=(type,wave,freq,det,gain,dst)=>{
    const o=c.createOscillator();if(wave)o.setPeriodicWave(wave);else o.type=type;o.detune.value=det;
    o.frequency.setValueAtTime(glide?freq*ratio:freq,t);if(glide)o.frequency.exponentialRampToValueAtTime(freq,t+Math.max(.005,G.gl));
    if(lfoG&&Lf.target===2)lfoG.connect(o.detune);
    const g=c.createGain();g.gain.value=gain;o.connect(g);g.connect(dst||mix);o.start(t);nodes.push(o);return o;
  };
  // ---- WAVE engine ----
  const W=E.wave;
  if(W.on){const wv=getWave(W.table,W.morph,W.wm,W.wa),n=1+Math.round(W.swarm*8),sp=W.swarm*55,f=fq(W.pitch+W.fine/100);
    // fat unison: uneven detune spread, random start phase (via tiny delay) and stereo spread so chords don't comb-filter
    const sw=c.createGain();sw.gain.value=1;sw.connect(mix);MH.eg.wave=sw;
    for(let i=0;i<n;i++){
      const u=n===1?0:(i/(n-1))*2-1,det=n===1?0:u*sp*(.85+.3*Math.random())+(Math.random()-.5)*3;
      const o=c.createOscillator();o.setPeriodicWave(wv);o.detune.value=det;o.frequency.setValueAtTime(glide?f*ratio:f,t);
      if(glide)o.frequency.exponentialRampToValueAtTime(f,t+Math.max(.005,G.gl));
      if(lfoG&&Lf.target===2)lfoG.connect(o.detune);
      const g=c.createGain(),center=1-Math.abs(u)*.35;g.gain.value=W.lvl*center/Math.sqrt(n)*(n>1?1.25:1);
      let node=o;
      if(n>1){const d=c.createDelay(.05);d.delayTime.value=Math.random()/f;o.connect(d);node=d;}
      node.connect(g);
      if(n>1&&c.createStereoPanner){const pn=c.createStereoPanner();pn.pan.value=clamp(u*.8*Math.min(1,W.swarm*2+.2)+(Math.random()-.5)*.1,-1,1);g.connect(pn);pn.connect(sw);}else g.connect(sw);
      o.start(t);nodes.push(o);MH.wave.push({o,det});
    }}
  // ---- SUB engine ----
  const S=E.sub;
  if(S.on){const sOut=c.createGain();sOut.connect(mix);MH.eg.sub=sOut;let dst=sOut;
    if(S.grit>0){const sh=c.createWaveShaper();sh.curve=shaperCurve(1+S.grit*8);const pg=c.createGain();pg.gain.value=.9;sh.connect(pg);pg.connect(sOut);dst=sh;}
    const ty=['sine','triangle','square','sawtooth'][S.shape]||'sine',f=fq(S.pitch);
    MH.sub.push({o:mkO(ty,null,f,0,S.lvl*.9,dst),det:0});
    if(S.thick>0){MH.sub.push({o:mkO(ty,null,f,-9,S.lvl*S.thick*.5,dst),det:-9});MH.sub.push({o:mkO(ty,null,f,9,S.lvl*S.thick*.5,dst),det:9});}}
  // ---- METAL engine ----
  const M=E.metal;
  if(M.on){const aOut=c.createGain();aOut.connect(mix);MH.eg.metal=aOut;let dst=aOut;
    if(M.drive>0){const sh=c.createWaveShaper();sh.curve=shaperCurve(1+M.drive*8);const pg=c.createGain();pg.gain.value=.8;sh.connect(pg);pg.connect(aOut);dst=sh;}
    const f=fq(M.pitch);
    if(M.type===0){ // ring mod
      const car=mkO('triangle',null,f,0,0,null),rg=c.createGain();rg.gain.value=0;
      const og=c.createGain();og.gain.value=M.lvl*(1-M.amt)*.8;const cg=c.createGain();cg.gain.value=1;
      car.connect(rg);rg.connect(dst);
      const mo=c.createOscillator();mo.type='sine';mo.frequency.setValueAtTime(f*(1.2+M.ratio*3),t);mo.connect(rg.gain);mo.start(t);nodes.push(mo);
      const og2=c.createGain();og2.gain.value=M.amt*M.lvl*1.4;rg.disconnect();rg.connect(og2);og2.connect(dst);
      const dry=c.createGain();dry.gain.value=M.lvl*(1-M.amt)*.8;car.connect(dry);dry.connect(dst);
      MH.advSet=(am,ra,n,T)=>{T(og2.gain,am*M.lvl*1.4);T(dry.gain,M.lvl*(1-am)*.8);T(mo.frequency,f*(1.2+ra*3));};
    }else if(M.type===1){ // FM
      const car=c.createOscillator();car.type='sine';car.frequency.setValueAtTime(f,t);const mo=c.createOscillator();mo.type='sine';const r=.5+M.ratio*5.5;mo.frequency.setValueAtTime(f*r,t);
      const mg=c.createGain();mg.gain.value=M.amt*f*r*2;mo.connect(mg);mg.connect(car.frequency);const cg=c.createGain();cg.gain.value=M.lvl*.9;car.connect(cg);cg.connect(dst);
      car.start(t);mo.start(t);nodes.push(car,mo);
      MH.advSet=(am,ra,n,T)=>{const r2=.5+ra*5.5;T(mg.gain,am*f*r2*2);T(mo.frequency,f*r2);};
    }else if(M.type===2){ // phase distortion: saw phase -> warped (optionally resonant) cosine
      const car=c.createOscillator();car.type='sawtooth';car.frequency.setValueAtTime(glide?f*ratio:f,t);if(glide)car.frequency.exponentialRampToValueAtTime(f,t+Math.max(.005,G.gl));
      if(lfoG&&Lf.target===2)lfoG.connect(car.detune);
      const sh=c.createWaveShaper();sh.curve=pdCurve(M.amt,M.ratio);sh.oversample='4x';const cg=c.createGain();cg.gain.value=M.lvl*.85;
      car.connect(sh);sh.connect(cg);cg.connect(dst);car.start(t);nodes.push(car);
      sh._k=M.amt.toFixed(2)+'|'+M.ratio.toFixed(2);MH.advSet=(am,ra)=>{const k=am.toFixed(2)+'|'+ra.toFixed(2);if(k!==sh._k){sh._k=k;sh.curve=pdCurve(am,ra);}};
    }else if(M.type===4){ // wavefold: sine pushed through a folding curve
      const car=c.createOscillator();car.type='sine';car.frequency.setValueAtTime(f,t);const pre=c.createGain();pre.gain.value=.12+M.amt*.88;
      const sh=c.createWaveShaper();const cv=new Float32Array(2048);for(let i=0;i<2048;i++){const x=i/1023.5-1;cv[i]=Math.sin(x*7.85);}sh.curve=cv;sh.oversample='4x';
      const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=500*Math.pow(36,M.ratio);const cg=c.createGain();cg.gain.value=M.lvl*.8;
      car.connect(pre);pre.connect(sh);sh.connect(lp);lp.connect(cg);cg.connect(dst);car.start(t);nodes.push(car);
      MH.advSet=(am,ra,n,T)=>{T(pre.gain,.12+am*.88);T(lp.frequency,500*Math.pow(36,ra));};
    }else if(M.type===5){ // PWM: saw minus a delayed saw, width swept by an internal wobble
      const car=c.createOscillator();car.type='sawtooth';car.frequency.setValueAtTime(f,t);const inv=c.createGain();inv.gain.value=-1;
      const dl=c.createDelay(.2);const wd=.08+M.ratio*.84;dl.delayTime.value=wd/f;
      const wo=c.createOscillator();wo.type='sine';wo.frequency.value=1.7;const wg=c.createGain();wg.gain.value=M.amt*.3/f;wo.connect(wg);wg.connect(dl.delayTime);
      const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=25;const cg=c.createGain();cg.gain.value=M.lvl*.55;
      car.connect(hp);car.connect(inv);inv.connect(dl);dl.connect(hp);hp.connect(cg);cg.connect(dst);car.start(t);wo.start(t);nodes.push(car,wo);
      MH.advSet=(am,ra,n,T)=>{T(wg.gain,am*.3/f);T(dl.delayTime,(.08+ra*.84)/f);};
    }else if(M.type===6){ // formant: harmonic series with a movable resonant peak
      const fw=(am,ra)=>{const re=new Float32Array(64),im=new Float32Array(64),pk=1+ra*14;for(let n=1;n<64;n++){const bump=Math.exp(-Math.pow((n-pk)/1.6,2)/2);im[n]=(1/n)*(.2+am*12*bump);}return c.createPeriodicWave(re,im);};
      const car=c.createOscillator();car.setPeriodicWave(fw(M.amt,M.ratio));car.frequency.setValueAtTime(f,t);const cg=c.createGain();cg.gain.value=M.lvl*.7;
      car.connect(cg);cg.connect(dst);car.start(t);nodes.push(car);let fk=M.amt.toFixed(2)+'|'+M.ratio.toFixed(2);
      MH.advSet=(am,ra)=>{const k=am.toFixed(2)+'|'+ra.toFixed(2);if(k!==fk){fk=k;car.setPeriodicWave(fw(am,ra));}};
    }else{ // clang cluster
      const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=800+M.amt*9000;const cg=c.createGain();cg.gain.value=M.lvl*.28;lp.connect(cg);cg.connect(dst);
      [1,1.47,2.09,2.56,3.12,4.01].forEach(r=>{const o=c.createOscillator();o.type='square';o.frequency.setValueAtTime(f*(1+(r-1)*(.6+M.ratio*.8)),t);o.connect(lp);o.start(t);nodes.push(o);});
      MH.advSet=(am,ra,n,T)=>{T(lp.frequency,800+am*9000);};
    }}
  // ---- NOISE engine ----
  const N=E.noise;
  if(N.on){const s=c.createBufferSource();s.buffer=A.noise;s.loop=true;s.start(t,Math.random()*1.5);nodes.push(s);
    const ng=c.createGain();ng.gain.value=N.lvl*.7;MH.eg.noise=ng;
    if(N.type===3){s.connect(ng);} // unfiltered white noise
    else{const nf=c.createBiquadFilter();nf.type=['lowpass','bandpass','highpass'][N.type]||'lowpass';nf.frequency.value=200*Math.pow(80,N.tone);nf.Q.value=.5+N.reso*10;s.connect(nf);nf.connect(ng);MH.nf=nf;}
    ng.connect(mix);}
  // ---- amp envelope ----
  const peak=Math.pow(vel/127,1.3)*.3,a=soft?.02:Math.max(.002,Am.a),d=Math.max(.01,Am.d),s=clamp(Am.s,0,1),tc=soft?.001:d/3,r=Math.max(.01,Am.r);
  out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(peak,t+a);out.gain.setTargetAtTime(peak*s,t+a,tc);
  const v={end:t+9999,base,out,pitch},vi={lid:layer.id,t0:t-age,rel:null};
  A.visV.push(vi);if(A.visV.length>24)A.visV.splice(0,A.visV.length-24);
  const cost=nodes.length;A.oscs+=cost;A.voices.add(v);
  nodes[0].onended=()=>{modStop();A.oscs-=cost;A.voices.delete(v);try{out.disconnect();filt.disconnect();mix.disconnect();}catch(e){}};
  const stopAll=T=>{for(const o of nodes){try{o.stop(T);}catch(e){}}};
  v.release=te=>{
    te=Math.max(te,t+.01);const el=te-t;
    const lvl=el<a?peak*el/a:peak*(s+(1-s)*Math.exp(-(el-a)/tc));
    out.gain.cancelScheduledValues(te);out.gain.setValueAtTime(lvl,te);out.gain.setTargetAtTime(0,te,r/4+.005);
    stopAll(te+r*1.6+.05);v.end=te;vi.rel=te;
    if(G.mono){const m=A.mono.get(layer.id);if(m&&m.voice===v)m.end=te;}
  };
  v.kill=te=>{if(vi.rel==null)vi.rel=te;out.gain.cancelScheduledValues(te);out.gain.setTargetAtTime(0,te,.008);stopAll(te+.08);v.end=Math.min(v.end,te);};
  // ---- modulation matrix: polled every ~33 ms, sources computed from the audio clock ----
  const Mo=p.mod,slots=((Mo&&Mo.slots)||[]).filter(sl=>sl&&sl.amt&&sl.dst&&sl.src&&sl.dst[0]!=='x');
  if(slots.length){
    modShapes(Mo);
    const rnd=Math.random()*2-1,bb=P.bpm/60;
    const shp=(sh,ph)=>{ph=((ph%1)+1)%1;return sh===0?Math.sin(ph*6.2832):sh===1?1-4*Math.abs(ph-.5):sh===2?(ph<.5?1:-1):1-2*ph;};
    const srcV=(id,tt)=>{
      if(id==='lfo1'||id==='lfo2'||id==='lfo3'){const L=Mo[id];let ph=tt*bb/LFO_DIVS[L.rate][1];if(L.mode===1&&ph>=1)ph=.999999;return lfoAt(L,ph);}
      if(id==='env'){const E=Mo.env,len=Math.max(.02,E.len||.8);return modEnvAt(E,E.mode===0?tt%len:tt);}
      if(id==='vel')return vel/127;if(id==='key')return clamp((pitch-60)/36,-1,1);return rnd;};
    let lastW='';
    const tick=()=>{
      const n=c.currentTime;if(n>v.end+Am.r*1.6+.15){modStop();return;}
      const tt=Math.max(0,n-t)+age,acc={};
      for(const sl of slots)acc[sl.dst]=(acc[sl.dst]||0)+sl.amt*srcV(sl.src,tt);
      vi.mod=acc;
      const T=(prm,val)=>prm.setTargetAtTime(val,n,.025);
      try{
        if((acc.morph!==undefined||acc.warp!==undefined)&&MH.wave.length){const mq=clamp(W.morph+(acc.morph||0),0,1),wq=clamp(W.wa+(acc.warp||0),0,1),key=Math.round(mq*50)+'|'+Math.round(wq*20);
          if(key!==lastW){lastW=key;const w2=getWave(W.table,mq,W.wm,wq);for(const w of MH.wave)w.o.setPeriodicWave(w2);}}
        if(acc.wpitch!==undefined||acc.spread!==undefined){const cents=(acc.wpitch||0)*4800,sp2=Math.max(0,1+(acc.spread||0)*2);for(const w of MH.wave)T(w.o.detune,w.det*sp2+cents);}
        if(acc.spitch!==undefined)for(const w of MH.sub)T(w.o.detune,w.det+acc.spitch*4800);
        if(acc.wlvl!==undefined&&MH.eg.wave)T(MH.eg.wave.gain,Math.max(0,1+acc.wlvl));
        if(acc.slvl!==undefined&&MH.eg.sub)T(MH.eg.sub.gain,Math.max(0,1+acc.slvl));
        if(acc.alvl!==undefined&&MH.eg.metal)T(MH.eg.metal.gain,Math.max(0,1+acc.alvl));
        if(acc.nlvl!==undefined&&MH.eg.noise)T(MH.eg.noise.gain,N.lvl*.7*Math.max(0,1+acc.nlvl));
        if(acc.ntone!==undefined&&MH.nf)T(MH.nf.frequency,200*Math.pow(80,clamp(N.tone+acc.ntone,0,1)));
        if(acc.fcut!==undefined)T(filt.detune,acc.fcut*4800);
        if(acc.fres!==undefined)T(filt.Q,clamp((F.type>=2?Math.max(.7,F.res):F.res)+acc.fres*20,F.type>=2?.7:0,40));
        if(acc.vol!==undefined)T(vm.gain,Math.max(0,1+acc.vol));
        if((acc.aamt!==undefined||acc.aratio!==undefined)&&MH.advSet)MH.advSet(clamp(M.amt+(acc.aamt||0),0,1),clamp(M.ratio+(acc.aratio||0),0,1),n,T);
      }catch(e){}
    };
    const hh=setInterval(tick,33);modStop=()=>clearInterval(hh);tick();
  }
  if(G.mono){if(prev&&prev.voice&&prev.voice.end>t)prev.voice.kill(t);A.mono.set(layer.id,{base,end:t+9999,voice:v});}
  return v;
}
function killAll(){if(!A.ctx)return;const t=A.ctx.currentTime;for(const v of A.voices)v.kill(t);A.out.gain.cancelScheduledValues(t);A.out.gain.setValueAtTime(0,t);A.out.gain.setValueAtTime(1,t+.25);}

// ====================== drums ======================
const KICKS=[
 ['Dub Punch',{f0:220,f1:52,pd:.06,dec:.38,click:.55,ck:3000,drv:4}],
 ['Dub Thud',{f0:150,f1:40,pd:.09,dec:.6,click:.15,ck:1500,drv:2.5}],
 ['Dub Click',{f0:320,f1:58,pd:.035,dec:.28,click:.95,ck:4500,drv:6}],
 ['Trap 808',{f0:130,f1:46,pd:.14,dec:1.2,click:.1,ck:900,drv:1.4}],
 ['808 Dist',{f0:140,f1:48,pd:.12,dec:1,click:.15,ck:1200,drv:9}],
 ['Trap Short',{f0:150,f1:52,pd:.05,dec:.42,click:.25,ck:1500,drv:2}],
 ['DnB Tight',{f0:210,f1:56,pd:.035,dec:.22,click:.65,ck:3500,drv:2.5}],
 ['DnB Deep',{f0:150,f1:46,pd:.06,dec:.5,click:.25,ck:1800,drv:1.8}],
 ['House',{f0:150,f1:52,pd:.04,dec:.32,click:.3,ck:2200,drv:1.2}],
 ['Hard',{f0:420,f1:54,pd:.1,dec:.65,click:.5,ck:4000,drv:12}]
];
const EIGHTS=[
 ['Clean',{f0:90,f1:46,pd:.05,dec:1.4,click:.05,ck:900,drv:1.2}],
 ['Long Glide',{f0:170,f1:42,pd:.35,dec:1.9,click:.08,ck:900,drv:1.5}],
 ['Distorted',{f0:110,f1:46,pd:.08,dec:1.5,click:.1,ck:1100,drv:8}],
 ['Dub Sub',{f0:100,f1:38,pd:.12,dec:1.1,click:.2,ck:1500,drv:3}],
 ['Short',{f0:100,f1:48,pd:.04,dec:.55,click:.15,ck:1400,drv:2}],
 ['Hard Slide',{f0:240,f1:44,pd:.22,dec:1.2,click:.3,ck:2200,drv:11}]
];
const SNARES=[
 ['Dub Punch',{tone:185,tl:.9,td:.14,thump:1,nt:'highpass',nf:1100,nl:.9,nd:.2,drv:7}],
 ['Dub Heavy',{tone:205,tl:.8,td:.17,nt:'highpass',nf:1300,nl:1,nd:.3,drv:8,clap:1}],
 ['Dub Crack',{tone:230,tl:.7,td:.08,nt:'highpass',nf:3600,nl:1,nd:.17,drv:5,click:1}],
 ['Trap Metal',{tone:330,tl:.5,td:.1,nt:'highpass',nf:5200,nl:.8,nd:.15,metal:.9,mb:340,md:.2,drv:3}],
 ['Trap Tight',{tone:260,tl:.8,td:.06,nt:'highpass',nf:2600,nl:.9,nd:.09,drv:3}],
 ['Trap Ring',{tone:400,tl:.7,td:.28,tt:'sine',nt:'highpass',nf:3200,nl:.7,nd:.1,metal:.4,mb:520,md:.18,drv:2}],
 ['DnB Snap',{tone:245,tl:.8,td:.07,nt:'bandpass',nf:3800,nl:.9,nd:.12,drv:3}],
 ['DnB Rattle',{tone:205,tl:.6,td:.12,nt:'highpass',nf:1800,nl:1,nd:.24,drv:2.5}],
 ['Layered',{tone:200,tl:.7,td:.14,nt:'highpass',nf:1500,nl:.8,nd:.2,clap:1,drv:5}],
 ['Pop',{tone:175,tl:1,td:.11,tt:'sine',nt:'highpass',nf:3000,nl:.35,nd:.08,drv:1.5}]
];
const CLAPS=[['Classic',{cf:1300,tail:.18}],['Wide',{cf:1000,tail:.3}],['Snap',{cf:2000,tail:.1}],['Trap',{cf:1600,tail:.14,bursts:4,drv:3}],['Dub',{cf:1200,tail:.22,drv:6,body:1}],['Verb',{cf:1100,tail:.5,lp:5000}]];
const CHATS=[['Tick',{hp:7000,dec:.035}],['Soft',{hp:6000,dec:.06}],['Metal',{hp:7000,dec:.045,metal:1}],['Trap',{hp:9000,dec:.03,lvl:.7}],['Crisp',{hp:8000,dec:.04,bp:1}],['Dark',{hp:4500,dec:.05}]];
const OHATS=[['Short',{hp:7000,dec:.28}],['Long',{hp:7000,dec:.55}],['Metal',{hp:7000,dec:.38,metal:1}],['Trap',{hp:9000,dec:.3}],['Sizzle',{hp:6000,dec:.7}]];
const LANES=[
 {id:'kick',name:'Kick',gm:36,variants:KICKS.map(k=>k[0])},
 {id:'snare',name:'Snare',gm:38,variants:SNARES.map(k=>k[0])},
 {id:'clap',name:'Clap',gm:39,variants:CLAPS.map(k=>k[0])},
 {id:'chat',name:'Closed Hat',gm:42,variants:CHATS.map(k=>k[0])},
 {id:'ohat',name:'Open Hat',gm:46,variants:OHATS.map(k=>k[0])},
 {id:'808',name:'808',gm:35,variants:EIGHTS.map(k=>k[0])},
 {id:'rim',name:'Rim',gm:37,variants:['Click','Wood','Stick','Rimshot']},
 {id:'tom',name:'Tom',gm:45,variants:['Low','Mid','High','Floor']},
 {id:'perc',name:'Perc',gm:56,variants:['Shaker','Cowbell','Conga','Clave','Crash','Ride']},
 {id:'cus1',name:'Custom 1',gm:60,variants:[],custom:1},
 {id:'cus2',name:'Custom 2',gm:61,variants:[],custom:1}
];
const nsrc=(t,dur)=>{const s=A.ctx.createBufferSource();s.buffer=A.noise;s.loop=true;s.start(t,Math.random()*1.5);s.stop(t+dur);return s;};
const osc=(type,f,t,dur)=>{const o=A.ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.start(t);o.stop(t+dur);return o;};
function env(g,t,peak,dec,atk){atk=atk||.001;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(Math.max(peak,.0002),t+atk);g.gain.exponentialRampToValueAtTime(.0001,t+atk+dec);}
const G_=(t,peak,dec,atk,dst)=>{const g=A.ctx.createGain();env(g,t,peak,dec,atk);if(dst)g.connect(dst);return g;};
const F_=(type,fr,q)=>{const f=A.ctx.createBiquadFilter();f.type=type;f.frequency.value=fr;if(q)f.Q.value=q;return f;};
function sat(k,dst,gain){ // returns a node to feed; shaped signal goes to dst
  if(!k)return dst;const s=A.ctx.createWaveShaper();s.curve=shaperCurve(k);const g=A.ctx.createGain();g.gain.value=gain||.85;s.connect(g);g.connect(dst);return s;
}
function dKick(t,v,dst,pm,dm,K){
  const dec=K.dec*dm,pre=sat(K.drv,G_(t,v,dec,.001,dst)),o=osc('sine',K.f0*pm,t,dec+.15);
  o.frequency.exponentialRampToValueAtTime(Math.max(18,K.f1*pm),t+K.pd);o.connect(pre);
  if(K.click){const n=nsrc(t,.03),hp=F_('highpass',K.ck);n.connect(hp);hp.connect(G_(t,v*K.click*.5,.012,.0005,dst));}
}
function dClap(t,v,dst,pm,dm,C){
  const pre=sat(C.drv,dst,.85),bp=F_('bandpass',C.cf*pm,1.2);let tgt=bp;if(C.lp){const lp=F_('lowpass',C.lp);bp.connect(lp);tgt=lp;}tgt.connect(pre);
  const nb=C.bursts||3,tail=C.tail*dm;
  for(let i=0;i<nb;i++){const tt=t+i*.011,last=i===nb-1,g=G_(tt,v*(last?.9:.7),last?tail:.012);const n=nsrc(tt,(last?tail:.012)+.05);n.connect(g);g.connect(bp);}
  if(C.body){const o=osc('triangle',200*pm,t,.2);o.frequency.exponentialRampToValueAtTime(150*pm,t+.05);o.connect(G_(t,v*.5,.1,.001,pre));}
}
function dSnare(t,v,dst,pm,dm,S){
  const pre=sat(S.drv,dst,.85);
  if(S.tone){const o=osc(S.tt||'triangle',S.tone*pm*1.3,t,.6);o.frequency.exponentialRampToValueAtTime(S.tone*pm,t+.04);o.connect(G_(t,v*S.tl*.9,S.td*dm,.001,pre));}
  if(S.thump){const o=osc('sine',130*pm,t,.3);o.frequency.exponentialRampToValueAtTime(70*pm,t+.05);o.connect(G_(t,v*.8,.1*dm,.001,pre));}
  const n=nsrc(t,S.nd*dm+.05),f=F_(S.nt,S.nf,S.nt==='bandpass'?.9:0);n.connect(f);f.connect(G_(t,v*S.nl,S.nd*dm,.001,pre));
  if(S.metal){const sum=A.ctx.createGain();sum.gain.value=1/5;[1,1.51,2.09,2.57,3.14,4.02].forEach(r=>{const o=osc('square',S.mb*r*pm,t,S.md*dm+.08);o.connect(sum);});
    const hp=F_('highpass',2500);sum.connect(hp);hp.connect(G_(t,v*S.metal*.8,S.md*dm,.001,pre));}
  if(S.click){const nn=nsrc(t,.02),hp=F_('highpass',6000);nn.connect(hp);hp.connect(G_(t,v*.6,.01,.0005,pre));}
  if(S.clap)dClap(t,v*.6,pre,pm,dm,{cf:1500,tail:.16});
}
function dHat(t,v,dst,pm,dm,H,open){
  const dec=H.dec*dm,g=G_(t,v*(H.lvl||.55),dec,.001,dst),hp=F_('highpass',H.hp*pm);hp.connect(g);
  if(H.metal){[2,3,4.16,5.43,6.79,8.21].forEach(r=>{const o=osc('square',40*r*pm,t,dec+.05),og=A.ctx.createGain();og.gain.value=.18;o.connect(og);og.connect(hp);});}
  else{const src=nsrc(t,dec+.05);if(H.bp){const bp=F_('bandpass',11000,.7);src.connect(bp);bp.connect(hp);}else src.connect(hp);}
  if(open)A.lastOhat={g,end:t+dec};
  else if(P.hatChoke&&A.lastOhat&&A.lastOhat.end>t){const og=A.lastOhat.g;og.gain.cancelScheduledValues(t);og.gain.setTargetAtTime(0,t,.004);}
}
function shapeChain(dst,cfg,t){ // per-hit transient shaper + length/fade gate
  const tr=cfg.tr||0,len=cfg.len||0;if(!tr&&!len)return dst;let head=dst;
  if(len>0){const g=A.ctx.createGain();g.connect(head);head=g;const fs=Math.max(.003,len*clamp(cfg.fade==null?.5:cfg.fade,0,1));g.gain.setValueAtTime(1,t);g.gain.setValueAtTime(1,t+len-fs);g.gain.linearRampToValueAtTime(0,t+len);}
  if(tr){const g=A.ctx.createGain();g.connect(head);head=g;g.gain.setValueAtTime(tr>0?1+tr*1.6:1+tr*.85,t);g.gain.setTargetAtTime(1,t+.003,tr>0?.012:.02+.02*-tr);}
  return head;
}
function d808s(t,v,dst,pm,dm,K,dur){ // held 808: glide down, sustain for the gate, then release
  const g=A.ctx.createGain(),end=Math.max(.0002,v*clamp(Math.exp(-dur/(K.dec*dm*2.2)),.12,.85));
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(Math.max(v,.0002),t+.002);g.gain.exponentialRampToValueAtTime(end,t+dur);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.12);g.connect(dst);
  const pre=sat(K.drv,g),o=osc('sine',K.f0*pm,t,dur+.25);o.frequency.exponentialRampToValueAtTime(Math.max(18,K.f1*pm),t+K.pd);o.connect(pre);
  if(K.click){const n=nsrc(t,.03),hp=F_('highpass',K.ck);n.connect(hp);hp.connect(G_(t,v*K.click*.5,.012,.0005,dst));}
}
function hitDrum(l,id,cfg,vel,t,dur){
  if(!A.ctx)return;
  const dst=shapeChain(busIn(l),cfg,t),v=(vel/127)*cfg.vol,pm=Math.pow(2,cfg.pitch/12),dm=cfg.decay,ln=LANES.find(x=>x.id===id),vr=Math.min(cfg.var|0,ln.variants.length-1);
  switch(id){
  case 'kick':dKick(t,v,dst,pm,dm,KICKS[vr][1]);break;
  case 'snare':dSnare(t,v,dst,pm,dm,SNARES[vr][1]);break;
  case 'clap':dClap(t,v,dst,pm,dm,CLAPS[vr][1]);break;
  case 'chat':dHat(t,v,dst,pm,dm,CHATS[vr][1],false);break;
  case 'ohat':dHat(t,v,dst,pm,dm,OHATS[vr][1],true);break;
  case '808':if(dur&&dur>.3)d808s(t,v,dst,pm,dm,EIGHTS[vr][1],dur);else dKick(t,v,dst,pm,dm,EIGHTS[vr][1]);break;
  case 'cus1':case 'cus2':{
    const buf=A.samples&&A.samples.get(cfg.sample);if(!buf)break;
    const src=A.ctx.createBufferSource();src.buffer=buf;src.playbackRate.value=pm;const g=A.ctx.createGain();g.gain.setValueAtTime(v,t);
    const full=buf.duration/pm,len=dm<1?Math.max(.03,full*dm):full;
    if(dm<1){g.gain.setValueAtTime(v,t+len*.6);g.gain.linearRampToValueAtTime(0,t+len);}
    src.connect(g);g.connect(dst);src.start(t);src.stop(t+len+.02);
    const vo={kill:T=>{try{src.stop(T);}catch(e){}}};A.voices.add(vo);src.onended=()=>A.voices.delete(vo);break;}
  case 'rim':{
    if(vr===1){const o=osc('sine',820*pm,t,.12);o.frequency.exponentialRampToValueAtTime(520*pm,t+.05);o.connect(G_(t,v*.8,.06*dm,.001,dst));}
    else if(vr===3){const o=osc('square',1250*pm,t,.08),bp=F_('bandpass',1500*pm,2);o.connect(bp);bp.connect(G_(t,v*.7,.05*dm,.001,dst));const o2=osc('sine',300*pm,t,.1);o2.connect(G_(t,v*.6,.07*dm,.001,dst));}
    else{const o=osc('square',(vr===0?1700:2100)*pm,t,.05),bp=F_('bandpass',1700*pm,2);o.connect(bp);bp.connect(G_(t,v*.5,.02*dm,.001,dst));}
    const n=nsrc(t,.03),hp=F_('highpass',3000);n.connect(hp);hp.connect(G_(t,v*.4,.012,.0005,dst));break;}
  case 'tom':{
    const f0=[110,160,230,75][vr]*pm,dec=[.35,.28,.22,.5][vr]*dm,o=osc('sine',f0*1.5,t,dec+.1);o.frequency.exponentialRampToValueAtTime(f0,t+.1);o.connect(G_(t,v*.95,dec,.001,dst));
    const n=nsrc(t,.02),hp=F_('highpass',1500);n.connect(hp);hp.connect(G_(t,v*.25,.01,.0005,dst));break;}
  case 'perc':{
    if(vr===0){const n=nsrc(t,.2),bp=F_('bandpass',6000*pm,1);n.connect(bp);bp.connect(G_(t,v*.6,.07*dm,.012,dst));}
    else if(vr===1){const g=G_(t,v*.5,.28*dm,.001,dst),bp=F_('bandpass',2600*pm,1.5);bp.connect(g);[540,800].forEach(fr=>{const o=osc('square',fr*pm,t,.4);o.connect(bp);});}
    else if(vr===2){const o=osc('sine',330*pm,t,.3);o.frequency.exponentialRampToValueAtTime(260*pm,t+.15);o.connect(G_(t,v*.9,.2*dm,.001,dst));}
    else if(vr===3){const o=osc('sine',2400*pm,t,.08),g=G_(t,v*.8,.04*dm,.0005,dst);o.connect(g);const o2=osc('sine',1700*pm,t,.08);o2.connect(g);}
    else if(vr===4){const dec=1.8*dm,sum=A.ctx.createGain();sum.gain.value=.12;[1,1.47,2.09,2.56,3.12,4.01].forEach(r=>{const o=osc('square',420*r*pm,t,dec+.1);o.connect(sum);});const hp=F_('highpass',4500);sum.connect(hp);hp.connect(G_(t,v*.7,dec,.002,dst));const n=nsrc(t,dec+.1),hp2=F_('highpass',5500);n.connect(hp2);hp2.connect(G_(t,v*.5,dec*.8,.002,dst));}
    else{const dec=1*dm,sum=A.ctx.createGain();sum.gain.value=.1;[1,1.47,2.09,2.56,3.12,4.01].forEach(r=>{const o=osc('square',520*r*pm,t,dec+.1);o.connect(sum);});const hp=F_('highpass',6000);sum.connect(hp);hp.connect(G_(t,v*.55,dec,.001,dst));const bell=osc('sine',3300*pm,t,.4);bell.connect(G_(t,v*.25,.25*dm,.001,dst));}
    break;}
  }
}
function click(t,acc){const o=osc('sine',acc?1700:1150,t,.05),g=A.ctx.createGain();env(g,t,.22,.03);o.connect(g);g.connect(A.out);}
