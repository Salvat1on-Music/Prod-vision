'use strict';
// ====================== tiny DOM helpers ======================
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;};
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2200);}
function modal(title,node){const m=$('#mbox');m.innerHTML='';m.append(el('h2',null,title),node);$('#modal').classList.add('show');}
function closeModal(){$('#modal').classList.remove('show');}
$('#modal').addEventListener('pointerdown',e=>{if(e.target.id==='modal')closeModal();});
function mkSlider(label,min,max,val,onInput,o={}){
  const log=!!o.log,step=o.step||0,fmt=o.fmt||(v=>String(+v.toFixed(2)));
  const w=el('label','sl');w.innerHTML=`<span class="sn">${label}</span><span class="tw"><input type="range" min="0" max="1000" step="1"></span><output></output>`;
  const inp=w.querySelector('input'),out=w.querySelector('output');
  const toPos=v=>log?Math.log(v/min)/Math.log(max/min)*1000:(v-min)/(max-min)*1000;
  const toVal=p=>{let v=log?min*Math.pow(max/min,p/1000):min+(max-min)*p/1000;if(step)v=Math.round(v/step)*step;return clamp(v,min,max);};
  inp.value=toPos(val);out.textContent=fmt(val);
  inp.addEventListener('input',()=>{const v=toVal(+inp.value);out.textContent=fmt(v);onInput(v);});
  w.setVal=v=>{inp.value=toPos(v);out.textContent=fmt(v);};
  if(o.mod&&UI.assign&&typeof modDot==='function')w.insertBefore(modDot(o.mod),w.firstChild);
  if(o.mod&&typeof modBind==='function')modBind(w.querySelector('.tw'),o.mod,()=>inp.value/1000,false);
  return w;
}
const SCALES={Chromatic:null,Major:[0,2,4,5,7,9,11],Minor:[0,2,3,5,7,8,10],Dorian:[0,2,3,5,7,9,10],Phrygian:[0,1,3,5,7,8,10],Lydian:[0,2,4,6,7,9,11],Mixolydian:[0,2,4,5,7,9,10],'Harm. Minor':[0,2,3,5,7,8,11],'Pent. Minor':[0,3,5,7,10],'Pent. Major':[0,2,4,7,9],Blues:[0,3,5,6,7,10]};
const COLORS=['#a96bff','#ff5d93','#ffb84f','#7aa2ff','#b58cff','#9be35a','#ff7a5c','#5fd0ff'];
const MAX_LAYERS=8,SONG_OPTS=[4,8,16,32],PAT_BARS=[1,2,4,8];

// ====================== project model ======================
let P;
const UI={tab:'song',sel:new Set(),tool:'edit',lane:'kick',lastLen:48,lastVel:100,exp:{drums:true,skipMuted:false,mode:'song'},clip:null,barPx:72};
// groove library: x=normal, X=accent, o=ghost. 16 chars = 1 bar, 32 chars = 2 bars. Lane ids: kick snare clap chat ohat 808 rim tom perc
const GROOVES=[
 ['House & Techno',{
  'Four on the floor':{kick:'x...x...x...x...',clap:'....x.......x...',chat:'o.o.o.o.o.o.o.o.',ohat:'..x...x...x...x.'},
  'House groove':{kick:'x...x...x...x...',clap:'....x.......x...',chat:'x.xxx.xxx.xxx.xx',ohat:'..x...x...x...x.',perc:'o.o.o.o.o.o.o.oo'},
  'Techno driving':{kick:'x...x...x...x...',chat:'.x.x.x.x.x.x.x.x',ohat:'..x...x...x...x.',rim:'....o.......o...',perc:'oxoxoxoxoxoxoxox'},
  'Progressive':{kick:'x...x...x...x...',clap:'....x.......x...',chat:'oxoxoxoxoxoxoxox',ohat:'..x...x...x...x.'},
  'Disco':{kick:'x...x...x...x...',clap:'....x.......x...',chat:'xxxxxxxxxxxxxxxx',ohat:'..x...x...x...x.'},
  'Tech house shuffle':{kick:'x...x...x...x...',clap:'....x.......x..o',chat:'x.xox.xox.xox.xo',ohat:'.x..x..x.x..x..x',perc:'..o...o...o...o.'}}],
 ['Trap',{
  'Trap':{kick:'x.......x.x.....',snare:'........x.......',chat:'x.x.x.x.x.x.xxxx',ohat:'..............x.',clap:'........x.......'},
  'Trap rolling hats':{kick:'x.....x...x.....',snare:'........x.......',clap:'........x.......',chat:'x.x.xxxxx.x.xxox',ohat:'..............x.',808:'x.....x...x.....'},
  'Trap bounce':{kick:'x..x....x.x.....',snare:'........x.......',clap:'........x.......',chat:'x.x.xxx.x.x.xxx.',ohat:'.......x......x.',808:'x..x....x.x.....'},
  'Drill':{kick:'x.....x....x....',snare:'........x.......',chat:'x.xxx.xxx.xxx.xx',ohat:'..............x.',808:'x.....x....x....'},
  'Half-time trap (2 bars)':{kick:'x.......x.x.....x.........x.....',snare:'........x...............x.......',chat:'x.x.x.x.x.x.xxxxx.x.x.x.x.xxx.xx',ohat:'..............x...............x.',808:'x.......x.x.....x.........x.....'}}],
 ['Dubstep',{
  'Dubstep half-time':{kick:'x.......x.......',snare:'........X.......',chat:'..x...x...x...x.',perc:'..............o.'},
  'Dubstep heavy':{kick:'x.........x.....',snare:'........X.......',chat:'..x...x...x...x.',ohat:'..............x.',perc:'o...............'},
  'Dubstep syncopated':{kick:'x..x......x.....',snare:'........X.......',clap:'........x.......',chat:'x.x.x.x.x.x.x.x.',perc:'.......o......o.'},
  'Riddim':{kick:'x.......x.......',snare:'........X.......',chat:'....x.......x...',rim:'..o...o...o...o.',808:'x.....x.........'},
  'Brostep (2 bars)':{kick:'x.........x.....x...............',snare:'........X...............X.......',chat:'x.x.x.x.x.x.x.x.x.x.x.x.x.x.xxxx',ohat:'..............x...............x.',808:'x.........x.....x...............'}}],
 ['Drum & Bass',{
  'Drum & bass':{kick:'x.........x.....',snare:'....x.......x...',chat:'x.x.x.x.x.x.x.x.',ohat:'......x.......x.'},
  'Liquid DnB':{kick:'x.........x.....',snare:'....x.......x...',chat:'x.xxx.xxx.xxx.xx',ohat:'..x.......x.....',perc:'.o.......o......'},
  'Neurofunk':{kick:'x.........x...x.',snare:'....X.......X...',chat:'x.x.x.x.x.x.x.x.',ohat:'..............x.',perc:'o......o........'},
  'Jungle (amen-ish)':{kick:'x.x.......xx....',snare:'....x..x.x..x..x',chat:'x.x.x.x.x.x.x.x.',ohat:'......x.........'},
  'Two-step':{kick:'x.........x.....',snare:'....x.......x...',clap:'....x.......x...',chat:'..x...x...x...x.',perc:'x..x..x..x..x..x'}}],
 ['Hip-hop & Pop',{
  'Boom bap':{kick:'x.....x...x.....',snare:'....x.......x...',chat:'x.x.x.x.x.x.x.x.'},
  'Lo-fi':{kick:'x.....x...x.....',snare:'....x.......x...',chat:'x.o.x.o.x.o.x.oo',rim:'.......o........',perc:'..............o.'},
  'West coast':{kick:'x.....x...x...x.',snare:'....x.......x...',clap:'....x.......x...',chat:'x.x.x.x.x.x.x.x.',ohat:'..............x.'},
  'Reggaeton (dembow)':{kick:'x...x...x...x...',snare:'...x..x....x..x.',chat:'x.x.x.x.x.x.x.x.',perc:'.o.o.o.o.o.o.o.o'},
  'Amapiano':{kick:'x...x...x..xx...',snare:'....x.......x...',chat:'x.xxx.xxx.xxx.xx',perc:'..o..o..o..o..o.',rim:'.o....o...o....o'}}],
 ['Hard & Other',{
  'Hardstyle':{kick:'x...x...x...x...',clap:'....x.......x...',ohat:'..x...x...x...x.',808:'.xxx.xxx.xxx.xxx'},
  'Future bass':{kick:'x.....x.x.......',snare:'........x.......',clap:'........x.......',chat:'x.x.x.x.x.x.x.x.',ohat:'..............x.'},
  'Breakbeat':{kick:'x.....x..x......',snare:'....x..o.o..x...',chat:'x.x.x.x.x.x.x.x.',ohat:'..............x.'},
  'UK garage':{kick:'x.....x.....x...',snare:'....x.......x...',chat:'x.xox.xox.xox.xo',ohat:'..x.......x.....',perc:'o..o..o..o..o..o'},
  'Moombahton':{kick:'x...x...x...x...',snare:'...x..x....x..x.',clap:'....x.......x...',chat:'x.x.x.x.x.x.x.x.',perc:'.o.o.o.o.o.o.o.o'}}],
 ['',{'Clear':{}}]
];
const PATTERNS={};for(const g of GROOVES)Object.assign(PATTERNS,g[1]);
const VEL_CYCLE=[100,127,60];
const lenAt=(pat,id,k)=>((pat.lens&&pat.lens[id])||[])[k]||1;
function emptyLaneCfg(id){const d={kick:1,snare:.9,clap:.8,chat:.55,ohat:.5,'808':1,rim:.7,tom:.8,perc:.7,cus1:.9,cus2:.9}[id];return {var:0,vol:d,pitch:0,decay:1,mute:false,tr:0,len:0,fade:.5};}
function newPatSynth(name,bars){return {id:uid(),name,bars:bars||4,notes:[]};}
function newPatDrums(name){const pats={};for(const ln of LANES)pats[ln.id]=new Array(32).fill(0);return {id:uid(),name,steps:16,pats,lens:{'808':new Array(32).fill(1)}};}
function applyPattern(pat,name){
  const pt=PATTERNS[name];let L=16;for(const id in pt)L=Math.max(L,pt[id].length);
  if(L>16)pat.steps=32;
  if(pat.lens)for(const id in pat.lens)pat.lens[id].fill(1);
  for(const ln of LANES){const a=pat.pats[ln.id];a.fill(0);const s=pt[ln.id];if(!s)continue;for(let i=0;i<32;i++){const ch=s[i%s.length];a[i]=ch==='x'?100:ch==='X'?127:ch==='o'?60:0;}}
}
function newDrums(ci){
  const l={id:uid(),type:'drums',name:'Drums',color:COLORS[ci%8],vol:.8,mute:false,solo:false,lanes:{},patterns:[],clips:[]};
  for(const ln of LANES)l.lanes[ln.id]=emptyLaneCfg(ln.id);
  const pt=newPatDrums('Pattern 1');applyPattern(pt,'Four on the floor');l.patterns.push(pt);l.active=pt.id;return l;
}
function newSynth(name,preset,ci){
  const l={id:uid(),type:'synth',name,color:COLORS[ci%8],vol:.8,mute:false,solo:false,presetName:preset,patch:presetPatch(preset),patterns:[newPatSynth('Pattern 1',4)],clips:[]};
  l.active=l.patterns[0].id;return l;
}
function defaultProject(){
  const d=newDrums(0),m=newSynth('Melody','Super Saw',1),b=newSynth('Bass','Reese Rumble',2),s=newSynth('Sub','Sub Weight',3);
  d.clips.push({id:uid(),pat:d.active,s:0,len:8*BAR});
  for(const l of[m,b,s])l.clips.push({id:uid(),pat:l.active,s:0,len:4*BAR});
  return {id:uid(),name:'New sketch',bpm:120,swing:0,bars:8,root:0,scale:'Minor',snap:24,lock:false,master:.8,metro:false,layers:[d,m,b,s],selId:m.id};
}
function migratePatch(o){
  const p=mkPatch();if(!o)return p;
  p.eng.wave.table=Math.min(o.table|0,TABLES.length-1);p.eng.wave.morph=o.morph??.3;p.eng.wave.swarm=clamp(((o.uni||1)-1)/6,0,1);
  if(o.sub>0){p.eng.sub.on=1;p.eng.sub.lvl=o.sub;}
  p.filt.cut=o.cut||18000;p.filt.res=o.res||0;p.filt.env=o.fenv||0;
  p.amp.a=o.a??.003;p.amp.d=o.d??.3;p.amp.s=o.s??.8;p.amp.r=o.r??.15;p.glob.mono=o.mono?1:0;p.glob.gl=o.gl??.04;p.glob.oct=o.oct||0;return p;
}
function migrateLayer(l,bars){
  if(l.type==='synth'){
    const pb=PAT_BARS.find(b=>b>=bars)||8,pt={id:uid(),name:'Pattern 1',bars:pb,notes:l.notes||[]};delete l.notes;
    l.patterns=[pt];l.active=pt.id;l.clips=[{id:uid(),pat:pt.id,s:0,len:bars*BAR}];
  }else{
    const pt={id:uid(),name:'Pattern 1',steps:l.steps||16,pats:{}};
    for(const ln of LANES){const c=(l.lanes&&l.lanes[ln.id])||{};pt.pats[ln.id]=(c.pat||[]).slice(0,32);while(pt.pats[ln.id].length<32)pt.pats[ln.id].push(0);delete c.pat;}
    delete l.steps;l.patterns=[pt];l.active=pt.id;l.clips=[{id:uid(),pat:pt.id,s:0,len:bars*BAR}];
  }
}
function normalize(o){
  const d=defaultProject(),p=Object.assign({},d,o);p.layers=(o.layers||[]).filter(Boolean);
  let migrated=false;
  for(const l of p.layers){
    if(!l.patterns){migrateLayer(l,o.bars||4);migrated=true;}
    if(l.type==='drums'&&l.color==='#4fe3c5')l.color=COLORS[0];
    if(l.type==='synth'){l.patch=mergeInto(mkPatch(),l.patch&&l.patch.eng?l.patch:migratePatch(l.patch));}
    else{l.lanes=l.lanes||{};for(const ln of LANES)l.lanes[ln.id]=Object.assign(emptyLaneCfg(ln.id),l.lanes[ln.id]||{});}
    for(const pt of l.patterns){
      if(l.type==='synth'){pt.notes=pt.notes||[];pt.bars=pt.bars||4;}
      else{pt.steps=pt.steps||16;pt.pats=pt.pats||{};pt.lens=pt.lens||{};if(!pt.lens['808'])pt.lens['808']=new Array(32).fill(1);while(pt.lens['808'].length<32)pt.lens['808'].push(1);for(const ln of LANES){pt.pats[ln.id]=pt.pats[ln.id]||[];while(pt.pats[ln.id].length<32)pt.pats[ln.id].push(0);}}
    }
    if(!l.patterns.length)l.patterns.push(l.type==='synth'?newPatSynth('Pattern 1',4):newPatDrums('Pattern 1'));
    if(!l.patterns.find(x=>x.id===l.active))l.active=l.patterns[0].id;
    l.clips=(l.clips||[]).filter(c=>l.patterns.some(x=>x.id===c.pat));
  }
  if(migrated)p.bars=SONG_OPTS.find(b=>b>=(o.bars||4))||32;
  if(!SONG_OPTS.includes(p.bars))p.bars=SONG_OPTS.find(b=>b>=p.bars)||32;
  if(!p.layers.length)p.layers=d.layers;
  if(!p.layers.some(l=>l.id===p.selId))p.selId=(p.layers.find(l=>l.type==='synth')||p.layers[0]).id;
  return p;
}
const curLayer=()=>P.layers.find(l=>l.id===P.selId);
const drumLayer=()=>P.layers.find(l=>l.type==='drums');
const activePat=tr=>tr.patterns.find(p=>p.id===tr.active)||tr.patterns[0];
const patLen=(tr,pat)=>tr.type==='synth'?pat.bars*BAR:pat.steps*24;
const patHasContent=(tr,pat)=>tr.type==='synth'?pat.notes.length>0:LANES.some(ln=>pat.pats[ln.id].some(Boolean));

// ====================== storage ======================
const Store={
 idx(){try{return JSON.parse(localStorage.getItem('sp:index')||'[]');}catch(e){return[];}},
 save(p){try{localStorage.setItem('sp:p:'+p.id,JSON.stringify(p));const ix=this.idx().filter(x=>x.id!==p.id);ix.unshift({id:p.id,name:p.name,updated:Date.now()});localStorage.setItem('sp:index',JSON.stringify(ix));localStorage.setItem('sp:last',p.id);return true;}catch(e){toast('Could not save (storage full?)');return false;}},
 load(id){try{return normalize(JSON.parse(localStorage.getItem('sp:p:'+id)));}catch(e){return null;}},
 del(id){try{localStorage.removeItem('sp:p:'+id);localStorage.setItem('sp:index',JSON.stringify(this.idx().filter(x=>x.id!==id)));}catch(e){}},
 last(){try{return localStorage.getItem('sp:last');}catch(e){return null;}}
};
let saveT=null;
function scheduleSave(){clearTimeout(saveT);saveT=setTimeout(()=>Store.save(P),500);}
function flushSave(){if(saveT){clearTimeout(saveT);saveT=null;Store.save(P);}}
function dirty(){Seq.dirty=true;scheduleSave();if(typeof liveTweak==='function')liveTweak();}
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushSave();});
addEventListener('pagehide',flushSave);
function saveUserPresets(){try{localStorage.setItem('sp:presets',JSON.stringify(USER_PRESETS));}catch(e){}}

// ====================== undo ======================
const Hist={u:[],r:[]};
function pushHist(){Hist.u.push(JSON.stringify(P));if(Hist.u.length>60)Hist.u.shift();Hist.r=[];renderTop();}
function restore(s){P=normalize(JSON.parse(s));UI.sel.clear();UI.clip=null;dirty();applyMix();applyAllFx();renderAll();}
function undo(){if(!Hist.u.length)return;Hist.r.push(JSON.stringify(P));restore(Hist.u.pop());}
function redo(){if(!Hist.r.length)return;Hist.u.push(JSON.stringify(P));restore(Hist.r.pop());}

// ====================== lit notes (rainbow glow) ======================
const HUE_STOPS=[[12,165],[36,215],[52,275],[66,335],[84,380],[100,405],[119,420]]; // seafoam -> blue -> purple -> purple-red (middle octaves) -> orange -> amber
function hueOf(p){p=clamp(p,12,119);for(let i=1;i<HUE_STOPS.length;i++){const a=HUE_STOPS[i-1],b=HUE_STOPS[i];if(p<=b[0])return Math.round(a[1]+(b[1]-a[1])*(p-a[0])/(b[0]-a[0]))%360;}return 60;}
const laneHue=i=>Math.round(335-i/(LANES.length-1)*170); // drums: purple-red -> seafoam
// ---- user samples (custom drum lanes) live in IndexedDB so they survive reloads ----
const SampleDB={db:null,open(){return new Promise((res,rej)=>{if(this.db)return res(this.db);const r=indexedDB.open('sp-samples',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>{this.db=r.result;res(r.result);};r.onerror=()=>rej(r.error);});},
 async put(id,buf){const db=await this.open();return new Promise((res,rej)=>{const tx=db.transaction('s','readwrite');tx.objectStore('s').put(buf,id);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);});},
 async get(id){const db=await this.open();return new Promise((res,rej)=>{const q=db.transaction('s').objectStore('s').get(id);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});}};
async function loadSamples(){
  if(!A.ctx)return;
  for(const l of P.layers){if(l.type!=='drums')continue;for(const ln of LANES){if(!ln.custom)continue;const id=l.lanes[ln.id].sample;if(!id||A.samples.has(id))continue;
    try{const b=await SampleDB.get(id);if(b)A.samples.set(id,await A.ctx.decodeAudioData(b.slice(0)));}catch(e){}}}
}
async function importSample(l,laneId,file){
  if(!audioInit())return;
  if(file.size>8e6)return toast('That file is too big (8 MB max)');
  try{
    const bytes=await file.arrayBuffer(),buf=await A.ctx.decodeAudioData(bytes.slice(0));
    if(buf.duration>30)return toast('Samples must be under 30 seconds');
    const id=uid();await SampleDB.put(id,bytes);A.samples.set(id,buf);
    const cfg=l.lanes[laneId];cfg.sample=id;cfg.name=file.name.replace(/\.[^.]+$/,'').slice(0,18);cfg.decay=1;pushHist();dirty();
    renderDrums();auditionDrum(l,laneId);
  }catch(e){toast('Could not read that audio file');}
}
const Lit={list:[],raf:0,
  add(p,s,e,lid){if(!A.ctx)return null;const o={p,s,e,l:lid};this.list.push(o);if(this.list.length>80)this.list.splice(0,this.list.length-80);this.kick();return o;},
  now(){return A.ctx?A.ctx.currentTime-(A.ctx.outputLatency||A.ctx.baseLatency||0):0;},
  on(p,lid){const n=this.now();let best=0;for(const e of this.list){if(e.p!==p||(lid&&e.l!==lid))continue;if(n>=e.s&&n<=e.e)best=1;else if(n>e.e&&n<e.e+.2)best=Math.max(best,1-(n-e.e)/.2);}return best;},
  any(){const n=this.now();return this.list.some(e=>e.e+.25>n);},
  kick(){if(this.raf||Seq.playing)return;const loop=()=>{this.raf=0;drawRollNow();if(this.any())this.raf=requestAnimationFrame(loop);else this.list=this.list.filter(e=>e.e+.3>this.now());};this.raf=requestAnimationFrame(loop);}
};
function drawRollNow(){if(UI.tab==='roll')draw();}

// ====================== sequencer ======================
const Seq={playing:false,mode:'pat',tick:0,startTick:0,nextTime:0,q:[],timer:null,events:new Map(),loop:BAR*4,dirty:true,pos:0,wake:null,recT0:0};
const spt=()=>60/(P.bpm*PPQ);
const swingTicks=()=>Math.round(P.swing*.4*24);
function emitPattern(tr,pat,start,len,limit,cb){
  const plen=patLen(tr,pat),end=Math.min(start+len,limit);
  if(tr.type==='synth'){
    for(let off=0;start+off<end;off+=plen)for(const n of pat.notes){if(n.s>=plen)continue;const t=start+off+n.s;if(t<end)cb(t,{p:n.p,d:Math.min(n.d,plen-n.s),v:n.v});}
  }else{
    const sw=swingTicks();
    for(let off=0;start+off<end;off+=plen)for(const ln of LANES){const cfg=tr.lanes[ln.id];if(cfg.mute)continue;const arr=pat.pats[ln.id];
      for(let k=0;k<pat.steps;k++){const v=arr[k];if(!v)continue;const t=start+off+k*24+(k%2?sw:0);if(t<end)cb(t,{id:ln.id,v,cfg,len:lenAt(pat,ln.id,k)});}}
  }
}
function buildEvents(){
  const m=new Map(),add=(t,e)=>{let a=m.get(t);if(!a)m.set(t,a=[]);a.push(e);};let loop;
  if(Seq.mode==='song'){
    loop=P.bars*BAR;
    for(const tr of P.layers){if(!audible(tr))continue;for(const c of tr.clips){const pat=tr.patterns.find(p=>p.id===c.pat);if(pat)emitPattern(tr,pat,c.s,c.len,loop,(t,e)=>add(t,Object.assign({tr},e)));}}
  }else{
    loop=BAR;for(const tr of P.layers){const p=activePat(tr);if(patHasContent(tr,p))loop=Math.max(loop,patLen(tr,p));}
    for(const tr of P.layers){if(!audible(tr))continue;emitPattern(tr,activePat(tr),0,loop,loop,(t,e)=>add(t,Object.assign({tr},e)));}
  }
  return {m,loop};
}
function fire(e,t){
  if(e.tr.type==='synth'){const dur=Math.max(.02,e.d*spt()),v=startVoice(e.tr,e.p,t,e.v);if(v){v.release(t+dur);Lit.add(e.p,t,t+dur,e.tr.id);}}
  else hitDrum(e.tr,e.id,e.cfg,e.v,t,e.len>1?e.len*24*spt():0);
}
function schedTick(){
  if(!Seq.playing)return;
  const now=A.ctx.currentTime;
  if(Seq.dirty){const r=buildEvents();Seq.events=r.m;Seq.loop=r.loop;Seq.dirty=false;}
  while(Seq.nextTime<now+.14){
    if(Seq.tick<0){ // count-in
      if(Seq.tick%PPQ===0)click(Seq.nextTime,Seq.tick===-BAR);
      if(Seq.tick%4===0)Seq.q.push({t:Seq.nextTime,lt:0});
      Seq.nextTime+=spt();Seq.tick++;if(Seq.tick===0)Seq.tick=Seq.startTick%Seq.loop;continue;
    }
    const lt=Seq.tick%Seq.loop;
    if(lt%4===0)Seq.q.push({t:Seq.nextTime,lt});
    const ev=Seq.events.get(lt);if(ev)for(const e of ev)fire(e,Seq.nextTime);
    if(P.metro&&lt%PPQ===0)click(Seq.nextTime,lt%BAR===0);
    Seq.nextTime+=spt();Seq.tick++;
  }
}
async function play(opts){
  if(!audioInit())return;
  if(Seq.playing){stop();return;}
  await loadSamples();if(Seq.playing)return;
  Seq.playing=true;const r=buildEvents();Seq.events=r.m;Seq.loop=r.loop;Seq.dirty=false;
  const st=A.ctx.currentTime+.08;Seq.nextTime=st;Seq.q=[];
  if(opts&&opts.countIn){Seq.tick=-BAR;Seq.recT0=st+BAR*spt();}else{Seq.tick=Seq.startTick%Seq.loop;Seq.recT0=0;}
  A.out.gain.cancelScheduledValues(A.ctx.currentTime);A.out.gain.setValueAtTime(1,A.ctx.currentTime);
  Seq.timer=setInterval(schedTick,25);schedTick();
  try{if(navigator.wakeLock)Seq.wake=await navigator.wakeLock.request('screen');}catch(e){}
  renderTop();requestAnimationFrame(frame);
}
function stop(){
  if(!Seq.playing)return;
  Seq.playing=false;clearInterval(Seq.timer);killAll();Rec.finish();
  try{if(Seq.wake){Seq.wake.release();Seq.wake=null;}}catch(e){}
  Seq.pos=Seq.startTick;renderTop();draw();uiStopped();
}
function setMode(m){if(Seq.mode===m)return;Seq.mode=m;Seq.dirty=true;renderTop();}
function seek(tick){
  Seq.startTick=clamp(Math.round(tick),0,Math.max(0,(Seq.mode==='song'?P.bars*BAR:Seq.loop)-1));
  if(Seq.playing){killAll();Seq.tick=Seq.startTick;Seq.nextTime=A.ctx.currentTime+.08;Seq.q=[];}
  Seq.pos=Seq.startTick;draw();uiSeek();
}
function curPos(){
  const now=A.ctx.currentTime-(A.ctx.outputLatency||A.ctx.baseLatency||0);
  while(Seq.q.length>1&&Seq.q[1].t<=now)Seq.q.shift();
  const e=Seq.q[0];if(!e||e.t>now)return e?e.lt:Seq.startTick;
  return (e.lt+(now-e.t)/spt())%Seq.loop;
}
function frame(){
  if(!Seq.playing)return;
  Seq.pos=curPos();
  if(UI.tab==='roll'){
    const tot=rollTotal(),pp=Seq.pos%tot,w=(R.W-KEYW)/V.ppt;
    if(pp<V.x0||pp>V.x0+w){V.x0=Math.floor(pp/w)*w;clampView();}
    draw();
  }
  uiFrame();
  requestAnimationFrame(frame);
}

// ====================== recording from the synth keys ======================
const Rec={armed:false,quant:true,open:new Map(),count:0,
  active(){return this.armed&&Seq.playing&&A.ctx&&A.ctx.currentTime>=Seq.recT0;},
  down(pitch,vel){
    if(!this.active())return;const tr=curLayer();if(!tr||tr.type!=='synth')return;
    this.open.set(pitch,{pos:curPos(),v:vel,tr});
  },
  up(pitch){
    const o=this.open.get(pitch);if(!o)return;this.open.delete(pitch);
    const tr=o.tr,pat=activePat(tr),plen=patLen(tr,pat),snap=P.snap;
    let d=curPos()-o.pos;if(d<0)d+=Seq.loop;
    let s=o.pos%plen;
    if(this.quant){s=Math.round(s/snap)*snap;if(s>=plen)s=0;d=Math.max(snap,Math.round(d/snap)*snap);}
    d=Math.max(12,Math.round(d));d=Math.min(d,plen-s);
    pat.notes.push({id:uid(),s:Math.round(s),d,p:pitch,v:o.v});this.count++;dirty();
  },
  finish(){for(const p of[...this.open.keys()])this.up(p);const was=this.armed;this.armed=false;if(was&&this.count){toast('Recorded '+this.count+' note'+(this.count>1?'s':''));}this.count=0;if(typeof uiRecChanged==='function')uiRecChanged();}
};

// ====================== audition ======================
function auditionNote(l,p,vel){
  if(!audioInit()||!l||l.type!=='synth')return;
  const t=A.ctx.currentTime+.005,v=startVoice(l,p,t,vel||100);if(v){v.release(t+.3);Lit.add(p,t,t+.3,l.id);}
}
function auditionDrum(l,id){if(!audioInit())return;const go=()=>hitDrum(l,id,l.lanes[id],110,A.ctx.currentTime+.005),ln=LANES.find(x=>x.id===id);
  if(ln.custom&&!A.samples.has(l.lanes[id].sample))loadSamples().then(go);else go();}

// ====================== piano roll ======================
const KEYW=58,RULER=22;
const V={x0:0,ppt:.6,y0:80,rh:20};
const R={cv:null,cx:null,vc:null,vx:null,W:0,H:0,VH:0,dpr:1,ptrs:new Map(),mode:null,box:null,need:false,inited:false};
const rollPat=()=>{const l=curLayer();return l&&l.type==='synth'?activePat(l):null;};
const rollTotal=()=>{const p=rollPat();return (p?p.bars:4)*BAR;};
const curNotes=()=>{const p=rollPat();return p?p.notes:[];};
function t2x(t){return KEYW+(t-V.x0)*V.ppt;}
function x2t(x){return (x-KEYW)/V.ppt+V.x0;}
function pY(p){return RULER+(V.y0-(p+1))*V.rh;}
function y2p(y){return Math.floor(V.y0-(y-RULER)/V.rh);}
function clampView(){
  const gw=Math.max(50,R.W-KEYW),gh=Math.max(50,R.H-RULER),total=rollTotal(),minP=gw/total;
  V.ppt=clamp(V.ppt,minP,Math.max(2.4,minP*1.5));V.rh=clamp(V.rh,12,44);
  V.x0=clamp(V.x0,0,Math.max(0,total-gw/V.ppt));
  V.y0=clamp(V.y0,12+gh/V.rh,120);
}
function centerOnLayer(){
  const l=curLayer();if(!l||l.type!=='synth'||!R.H)return;
  const gh=R.H-RULER,ns=curNotes();let mid=60;
  if(ns.length){const ps=ns.map(n=>n.p).sort((a,b)=>a-b);mid=ps[ps.length>>1];}else if(l.patch.glob.oct<0)mid=48;
  V.y0=mid+gh/V.rh/2;clampView();
}
function sizeCanvases(){
  const w=$('#rollwrap'),vw=$('#velwrap');if(!w.clientWidth)return;
  R.dpr=Math.min(3,window.devicePixelRatio||1);R.W=w.clientWidth;R.H=w.clientHeight;R.VH=vw.clientHeight;
  R.cv.width=R.W*R.dpr;R.cv.height=R.H*R.dpr;R.vc.width=R.W*R.dpr;R.vc.height=R.VH*R.dpr;
  R.cx.setTransform(R.dpr,0,0,R.dpr,0,0);R.vx.setTransform(R.dpr,0,0,R.dpr,0,0);
  if(!R.inited){V.rh=clamp((R.H-RULER)/22,17,34);R.inited=true;centerOnLayer();V.ppt=Math.max(V.ppt,(R.W-KEYW)/rollTotal());}
  clampView();draw();
}
function draw(){if(R.need)return;R.need=true;requestAnimationFrame(()=>{R.need=false;drawRoll();drawVel();});}
function hexA(h,a){const n=parseInt(h.slice(1),16);return `rgba(${n>>16},${(n>>8)&255},${n&255},${a})`;}
function groupBox(){
  const s=selNotes();if(s.length<2)return null;
  let a=1e9,b=-1,hi=-1,lo=999;for(const n of s){a=Math.min(a,n.s);b=Math.max(b,n.s+n.d);hi=Math.max(hi,n.p);lo=Math.min(lo,n.p);}
  return {x0:t2x(a)-4,x1:t2x(b)+4,y0:pY(hi)-3,y1:pY(lo)+V.rh+3};
}
function drawRoll(){
  if(UI.tab!=='roll'||!R.W)return;
  const cx=R.cx,W=R.W,H=R.H,L=curLayer(),total=rollTotal(),scale=SCALES[P.scale],pat=rollPat(),lid=L&&L.id;
  cx.clearRect(0,0,W,H);cx.fillStyle='#10151d';cx.fillRect(0,0,W,H);
  const pTop=Math.min(127,Math.ceil(V.y0)),pBot=Math.max(0,Math.floor(V.y0-(H-RULER)/V.rh)-1);
  // rainbow rows
  for(let p=pTop;p>=pBot;p--){
    const y=pY(p),h=hueOf(p),bk=isBlack(p);
    cx.fillStyle=bk?'#0d1218':'#151b25';cx.fillRect(KEYW,y,W-KEYW,V.rh);
    cx.fillStyle=`hsla(${h},85%,55%,${bk?.07:.12})`;cx.fillRect(KEYW,y,W-KEYW,V.rh);
    if(scale){const rel=((p-P.root)%12+12)%12;if(rel===0){cx.fillStyle='rgba(255,255,255,.12)';cx.fillRect(KEYW,y,W-KEYW,V.rh);}else if(scale.includes(rel)){cx.fillStyle='rgba(255,255,255,.045)';cx.fillRect(KEYW,y,W-KEYW,V.rh);}}
    const li=Lit.on(p);if(li>0){cx.fillStyle=`hsla(${h},100%,60%,${.3*li})`;cx.fillRect(KEYW,y,W-KEYW,V.rh);}
    cx.fillStyle='rgba(10,14,20,.55)';cx.fillRect(KEYW,y+V.rh-1,W-KEYW,1);
    if(p%12===0){cx.fillStyle='rgba(255,255,255,.38)';cx.fillRect(KEYW,y+V.rh-1.5,W-KEYW,2);}
  }
  const t0=Math.floor(V.x0/12)*12,t1=V.x0+(W-KEYW)/V.ppt;
  for(let t=t0;t<=Math.min(t1,total);t+=12){
    const x=t2x(t);let col=null;
    if(t%BAR===0)col='rgba(255,255,255,.28)';else if(t%PPQ===0)col='rgba(255,255,255,.12)';else if(P.snap*V.ppt>=7&&t%P.snap===0)col='rgba(255,255,255,.05)';
    if(col){cx.fillStyle=col;cx.fillRect(Math.round(x),RULER,1,H-RULER);}
  }
  if(total<t1+1){cx.fillStyle='rgba(0,0,0,.6)';cx.fillRect(t2x(total),RULER,W,H-RULER);}
  // ghost notes
  for(const o of P.layers){if(o===L||o.type!=='synth'||!audible(o))continue;const op=activePat(o);cx.fillStyle=hexA(o.color,.22);
    for(const n of op.notes){const x=t2x(n.s);if(x>W||x+n.d*V.ppt<KEYW)continue;cx.fillRect(x,pY(n.p)+2,Math.max(3,n.d*V.ppt-1),V.rh-4);}}
  // notes
  if(pat){
    for(const n of pat.notes){
      const x=t2x(n.s),w=Math.max(4,n.d*V.ppt-1);if(x>W||x+w<KEYW)continue;
      const y=pY(n.p),sel=UI.sel.has(n.id),li=Lit.on(n.p,lid),h=hueOf(n.p);
      cx.save();
      if(li>0){cx.shadowColor=`hsl(${h},100%,60%)`;cx.shadowBlur=18*li;cx.fillStyle=`hsl(${h},100%,${62+10*li}%)`;}
      else cx.fillStyle=hexA(L.color,.5+.5*n.v/127);
      cx.beginPath();if(cx.roundRect)cx.roundRect(x,y+1,w,V.rh-2,3);else cx.rect(x,y+1,w,V.rh-2);cx.fill();
      if(sel){cx.shadowBlur=0;cx.lineWidth=2;cx.strokeStyle='#fff';cx.stroke();}
      cx.restore();
      if(w>14){cx.fillStyle='rgba(0,0,0,.35)';cx.fillRect(x+w-4,y+4,2,V.rh-8);}
    }
    const gb=groupBox();if(gb){cx.save();cx.setLineDash([6,4]);cx.strokeStyle='#fff';cx.lineWidth=1.5;cx.strokeRect(gb.x0,gb.y0,gb.x1-gb.x0,gb.y1-gb.y0);cx.restore();}
  }
  if(R.box){const b=R.box,x=Math.min(b.x0,b.x1),y=Math.min(b.y0,b.y1),w=Math.abs(b.x1-b.x0),h=Math.abs(b.y1-b.y0);cx.fillStyle='rgba(224,64,122,.18)';cx.strokeStyle='#ff4d8d';cx.lineWidth=1.5;cx.fillRect(x,y,w,h);cx.strokeRect(x,y,w,h);}
  // ruler
  cx.fillStyle='#141a23';cx.fillRect(0,0,W,RULER);cx.font='11px system-ui';cx.textBaseline='middle';
  for(let t=Math.floor(V.x0/PPQ)*PPQ;t<=Math.min(t1,total);t+=PPQ){const x=t2x(t);if(x<KEYW)continue;cx.fillStyle=t%BAR===0?'#8794a8':'#2f3b4e';cx.fillRect(Math.round(x),t%BAR===0?2:12,1,RULER-(t%BAR===0?2:12));if(t%BAR===0){cx.fillStyle='#b8c3d4';cx.fillText(String(t/BAR+1),x+4,RULER/2);}}
  const sx=t2x(Seq.startTick%total);if(sx>=KEYW&&!Seq.playing){cx.fillStyle='#ffb84f';cx.beginPath();cx.moveTo(sx,RULER);cx.lineTo(sx-5,RULER-9);cx.lineTo(sx+5,RULER-9);cx.fill();}
  if(Seq.playing){const x=t2x(Seq.pos%total);if(x>=KEYW&&x<=W){cx.fillStyle='#ffffff';cx.fillRect(Math.round(x),0,2,H);}}
  // piano keys with rainbow edge + lit keys
  cx.fillStyle='#10151d';cx.fillRect(0,0,KEYW,H);
  for(let p=pTop;p>=pBot;p--){
    const y=pY(p),bk=isBlack(p),h=hueOf(p),li=Lit.on(p);
    const isC=p%12===0;
    cx.fillStyle=bk?'#222b38':(isC?'#ffffff':'#dfe6f0');cx.fillRect(0,y,KEYW-1,V.rh-1);
    if(li>0){cx.fillStyle=`hsla(${h},100%,${bk?45:62}%,${.35+.65*li})`;cx.fillRect(0,y,KEYW-1,V.rh-1);}
    cx.fillStyle=`hsl(${h},85%,58%)`;cx.fillRect(KEYW-6,y,5,V.rh-1);
    if(isC){cx.fillStyle='#10151d';cx.fillRect(0,y+V.rh-2,KEYW-1,2);cx.fillStyle=li>.5?'#000':'#0b0f15';cx.font='bold 14px system-ui';cx.fillText(noteName(p),5,y+V.rh/2);}
    else if(V.rh>=19){cx.fillStyle=li>.5?'#000':(bk?'#8794a8':'#6b7789');cx.font='10px system-ui';cx.fillText(NN[p%12],5,y+V.rh/2);}
  }
  cx.fillStyle='#141a23';cx.fillRect(0,0,KEYW,RULER);
}
function drawVel(){
  if(UI.tab!=='roll'||!R.W)return;
  const cx=R.vx,W=R.W,H=R.VH,L=curLayer();cx.clearRect(0,0,W,H);cx.fillStyle='#10151d';cx.fillRect(0,0,W,H);
  cx.fillStyle='#141a23';cx.fillRect(0,0,KEYW,H);cx.fillStyle='#8794a8';cx.font='10px system-ui';cx.textBaseline='middle';cx.fillText('Velocity',3,H/2);
  const pat=rollPat();if(!pat)return;const total=rollTotal();
  for(let t=Math.floor(V.x0/BAR)*BAR;t<=total;t+=BAR){const x=t2x(t);if(x>=KEYW){cx.fillStyle='#2a3546';cx.fillRect(Math.round(x),0,1,H);}}
  for(const n of pat.notes){const x=t2x(n.s);if(x<KEYW||x>W)continue;const h=n.v/127*(H-8);cx.fillStyle=UI.sel.has(n.id)?'#fff':`hsl(${hueOf(n.p)},85%,60%)`;cx.fillRect(x,H-h-2,5,h);}
}
const rs=v=>Math.round(v/P.snap)*P.snap;
function hitNote(x,y){
  const ns=curNotes();
  for(let i=ns.length-1;i>=0;i--){const n=ns[i],nx=t2x(n.s),nw=Math.max(8,n.d*V.ppt),ny=pY(n.p);
    if(x>=nx-2&&x<=nx+nw&&y>=ny&&y<=ny+V.rh)return {n,edge:nw>10&&x>nx+nw-Math.min(18,nw*.45)};}
  return null;
}
function nearScale(p){const sc=SCALES[P.scale];if(!sc)return p;for(let d=0;d<7;d++){for(const q of[p-d,p+d]){if(sc.includes(((q-P.root)%12+12)%12))return q;}}return p;}
function selNotes(){return curNotes().filter(n=>UI.sel.has(n.id));}
function rollPointer(){
  const cv=R.cv;
  const rel=e=>{const r=cv.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
  cv.addEventListener('pointerdown',e=>{
    cv.setPointerCapture(e.pointerId);audioInit();
    const q=rel(e),pt={id:e.pointerId,x:q.x,y:q.y,x0:q.x,y0:q.y};R.ptrs.set(e.pointerId,pt);
    if(R.ptrs.size===2){clearTimeout(R.lp);startGesture();return;}
    if(R.ptrs.size>2)return;
    down(pt);
  });
  cv.addEventListener('pointermove',e=>{
    const pt=R.ptrs.get(e.pointerId);if(!pt)return;const q=rel(e);pt.x=q.x;pt.y=q.y;
    if(R.mode==='gesture')doGesture();else if(R.ptrs.size===1)move(pt);
  });
  const end=e=>{
    const pt=R.ptrs.get(e.pointerId);if(!pt)return;R.ptrs.delete(e.pointerId);clearTimeout(R.lp);
    if(R.mode==='gesture'){if(R.ptrs.size===0)R.mode=null;else R.mode='dead';return;}
    if(R.mode==='dead'){if(R.ptrs.size===0)R.mode=null;return;}
    if(e.type==='pointercancel'){R.mode=null;R.box=null;draw();return;}
    up(pt);
  };
  cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  cv.addEventListener('wheel',e=>{e.preventDefault();
    if(e.ctrlKey||e.metaKey){const r=cv.getBoundingClientRect(),tt=x2t(e.clientX-r.left);V.ppt*=e.deltaY<0?1.12:.89;clampView();V.x0=tt-(e.clientX-r.left-KEYW)/V.ppt;}
    else if(e.shiftKey)V.x0+=e.deltaY/V.ppt;else{V.y0-=e.deltaY/V.rh;V.x0+=e.deltaX/V.ppt;}
    clampView();draw();},{passive:false});
}
function startGroupMove(first){
  R.hit=first;R.moved=false;R.groupDrag=true;R.orig=selNotes().map(n=>({n,s:n.s,d:n.d,p:n.p}));R.prim={s:first.s,d:first.d,p:first.p};R.mode='move';
}
function down(pt){
  const L=curLayer();R.groupDrag=false;
  if(pt.x<KEYW&&pt.y>RULER){R.mode='key';R.keyP=y2p(pt.y);auditionNote(L,R.keyP);return;}
  if(pt.y<RULER){R.mode='ruler';seek(Math.floor(x2t(pt.x)/PPQ)*PPQ);return;}
  if(!rollPat()){R.mode=null;return;}
  const h=hitNote(pt.x,pt.y);
  if(h){
    if(!UI.sel.has(h.n.id))UI.sel=new Set([h.n.id]);
    R.mode=h.edge?'resize':'move';R.hit=h.n;R.moved=false;
    R.orig=selNotes().map(n=>({n,s:n.s,d:n.d,p:n.p}));R.prim={s:h.n.s,d:h.n.d,p:h.n.p};draw();return;
  }
  // empty space: inside the selection box -> drag the whole group
  const gb=groupBox();
  if(gb&&pt.x>=gb.x0&&pt.x<=gb.x1&&pt.y>=gb.y0&&pt.y<=gb.y1){startGroupMove(selNotes()[0]);return;}
  if(UI.tool==='select'){R.mode='box';R.box={x0:pt.x0,y0:pt.y0,x1:pt.x,y1:pt.y};return;}
  R.mode='add';
  clearTimeout(R.lp);
  R.lp=setTimeout(()=>{ // press and hold -> box selector
    if(R.mode==='add'){R.mode='box';R.box={x0:pt.x0,y0:pt.y0,x1:pt.x,y1:pt.y};try{navigator.vibrate&&navigator.vibrate(12);}catch(e){}draw();}
  },380);
}
function move(pt){
  const dx=pt.x-pt.x0,dy=pt.y-pt.y0,L=curLayer(),total=rollTotal();
  switch(R.mode){
  case 'key':{const p=y2p(pt.y);if(p!==R.keyP){R.keyP=p;auditionNote(L,p);}break;}
  case 'ruler':seek(Math.floor(x2t(pt.x)/PPQ)*PPQ);break;
  case 'move':case 'resize':{
    if(!R.moved){if(Math.hypot(dx,dy)<5)return;R.moved=true;pushHist();}
    if(R.mode==='move'){
      const dT=rs(R.prim.s+dx/V.ppt)-R.prim.s,dP=-Math.round(dy/V.rh),single=R.orig.length===1;
      for(const o of R.orig){o.n.s=clamp(o.s+dT,0,total-1);let p=clamp(o.p+dP,12,119);if(single&&P.lock)p=nearScale(p);o.n.p=p;}
      if(R.hit.p!==R.lastAud){R.lastAud=R.hit.p;auditionNote(L,R.hit.p,R.hit.v);}
    }else{
      const e0=R.prim.s+R.prim.d,dD=rs(e0+dx/V.ppt)-e0;
      for(const o of R.orig)o.n.d=Math.max(6,o.d+dD);
    }
    draw();break;}
  case 'add':if(Math.hypot(dx,dy)>6){clearTimeout(R.lp);R.mode='pan';R.pan={x0:V.x0,y0:V.y0};}break;
  case 'pan':V.x0=R.pan.x0-dx/V.ppt;V.y0=R.pan.y0+dy/V.rh;clampView();draw();break;
  case 'box':R.box={x0:pt.x0,y0:pt.y0,x1:pt.x,y1:pt.y};draw();break;
  }
}
function up(pt){
  const m=R.mode,pat=rollPat();R.mode=null;clearTimeout(R.lp);
  if(m==='add'&&pat){
    pushHist();const total=rollTotal(),L=curLayer();
    const s=Math.floor(x2t(pt.x0)/P.snap)*P.snap;let p=y2p(pt.y0);if(P.lock)p=nearScale(p);p=clamp(p,12,119);
    if(s>=total)return;
    const n={id:uid(),s:Math.max(0,s),d:UI.lastLen,p,v:UI.lastVel};pat.notes.push(n);UI.sel=new Set([n.id]);auditionNote(L,p,n.v);dirty();draw();
  }else if(m==='box'&&pat){
    const b=R.box;R.box=null;
    if(b){const x0=Math.min(b.x0,b.x1),x1=Math.max(b.x0,b.x1),y0=Math.min(b.y0,b.y1),y1=Math.max(b.y0,b.y1);UI.sel=new Set();
      for(const n of pat.notes){const nx=t2x(n.s),nw=n.d*V.ppt,ny=pY(n.p);if(nx<x1&&nx+nw>x0&&ny<y1&&ny+V.rh>y0)UI.sel.add(n.id);}
      if(UI.sel.size)toast(UI.sel.size+' selected — drag the box to move them');}
    draw();
  }else if((m==='move'||m==='resize')&&pat){
    if(R.moved){if(m==='resize')UI.lastLen=R.hit.d;dirty();R.lastAud=null;}
    else if(R.groupDrag){UI.sel.clear();}
    else{
      const now=performance.now();
      if(R.lastTap&&R.lastTap.id===R.hit.id&&now-R.lastTap.t<380){pushHist();pat.notes=pat.notes.filter(n=>n.id!==R.hit.id);UI.sel.delete(R.hit.id);R.lastTap=null;dirty();}
      else{R.lastTap={id:R.hit.id,t:now};UI.sel=new Set([R.hit.id]);UI.lastLen=R.hit.d;UI.lastVel=R.hit.v;auditionNote(curLayer(),R.hit.p,R.hit.v);}
    }
    draw();
  }else draw();
}
function startGesture(){
  const [a,b]=[...R.ptrs.values()];R.mode='gesture';R.box=null;
  const cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;
  R.g={dx:Math.max(Math.abs(a.x-b.x),28),dy:Math.max(Math.abs(a.y-b.y),28),ppt:V.ppt,rh:V.rh,t:x2t(cx),p:V.y0-(cy-RULER)/V.rh};
}
function doGesture(){
  const [a,b]=[...R.ptrs.values()],g=R.g;if(!b)return;
  const cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;
  V.ppt=g.ppt*Math.max(Math.abs(a.x-b.x),28)/g.dx;V.rh=g.rh*Math.max(Math.abs(a.y-b.y),28)/g.dy;
  clampView();V.x0=g.t-(cx-KEYW)/V.ppt;V.y0=g.p+(cy-RULER)/V.rh;clampView();draw();
}
function velPointer(){
  const cv=R.vc;let act=null;
  const setV=e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,pat=rollPat();if(!pat)return;
    if(!act){let best=null,bd=18;for(const n of pat.notes){const d=Math.abs(t2x(n.s)+2-x);if(d<bd){bd=d;best=n;}}if(!best)return;act=best;pushHist();}
    const v=clamp(Math.round((R.VH-2-y)/(R.VH-8)*127),1,127);
    if(UI.sel.has(act.id))for(const n of selNotes())n.v=v;else act.v=v;UI.lastVel=v;draw();};
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);act=null;setV(e);});
  cv.addEventListener('pointermove',e=>{if(e.buttons||e.pressure>0)setV(e);});
  const end=()=>{if(act)dirty();act=null;};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
}
function initRoll(){
  R.cv=$('#roll');R.cx=R.cv.getContext('2d');R.vc=$('#vel');R.vx=R.vc.getContext('2d');
  rollPointer();velPointer();
  new ResizeObserver(()=>sizeCanvases()).observe($('#rollwrap'));
  const rs_=$('#selRoot');NN.forEach((n,i)=>rs_.add(new Option(n,i)));
  const sc=$('#selScale');Object.keys(SCALES).forEach(k=>sc.add(new Option(k,k)));
  $('#tEdit').onclick=()=>{UI.tool='edit';renderToolbar();};$('#tSel').onclick=()=>{UI.tool='select';renderToolbar();};
  $('#selSnap').onchange=e=>{P.snap=+e.target.value;scheduleSave();draw();};
  rs_.onchange=e=>{P.root=+e.target.value;scheduleSave();draw();};
  sc.onchange=e=>{P.scale=e.target.value;scheduleSave();draw();};
  $('#tLock').onclick=()=>{P.lock=!P.lock;renderToolbar();scheduleSave();};
  $('#tAll').onclick=()=>{UI.sel=new Set(curNotes().map(n=>n.id));draw();};
  $('#tDel').onclick=()=>{const pat=rollPat(),s=selNotes();if(!s.length)return toast('Select notes first');pushHist();pat.notes=pat.notes.filter(n=>!UI.sel.has(n.id));UI.sel.clear();dirty();draw();};
  $('#tQuant').onclick=()=>{const s=selNotes();if(!s.length)return toast('Select notes first');pushHist();for(const n of s){n.s=Math.max(0,rs(n.s));n.d=Math.max(6,rs(n.d)||P.snap);}dirty();draw();};
  $('#tDup').onclick=()=>{const pat=rollPat(),s=selNotes();if(!s.length)return toast('Select notes first');pushHist();
    const a=Math.min(...s.map(n=>n.s)),b=Math.max(...s.map(n=>n.s+n.d)),sh=Math.max(P.snap,Math.ceil((b-a)/P.snap)*P.snap);
    const ns=s.map(n=>({...n,id:uid(),s:n.s+sh}));pat.notes.push(...ns);UI.sel=new Set(ns.map(n=>n.id));dirty();draw();};
  const tr=d=>()=>{const s=selNotes();if(!s.length)return toast('Select notes first');pushHist();for(const n of s)n.p=clamp(n.p+d,12,119);dirty();draw();auditionNote(curLayer(),s[0].p,s[0].v);};
  $('#tM1').onclick=tr(-1);$('#tP1').onclick=tr(1);$('#tM12').onclick=tr(-12);$('#tP12').onclick=tr(12);
}
function renderToolbar(){
  $('#tEdit').classList.toggle('on',UI.tool==='edit');$('#tSel').classList.toggle('on',UI.tool==='select');
  $('#selSnap').value=P.snap;$('#selRoot').value=P.root;$('#selScale').value=P.scale;$('#tLock').classList.toggle('on',P.lock);
}
