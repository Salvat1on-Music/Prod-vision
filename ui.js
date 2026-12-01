'use strict';
// ====================== small widgets ======================
function textModal(title,initial,cb,okLabel){
  const w=el('div');const inp=el('input');inp.type='text';inp.value=initial||'';inp.style.width='100%';
  const r=el('div','row');r.style.marginTop='10px';
  const ok=el('button','b on',okLabel||'OK'),no=el('button','b','Cancel');
  const go=()=>{const v=inp.value.trim();closeModal();if(v)cb(v);};
  ok.onclick=go;no.onclick=closeModal;inp.onkeydown=e=>{if(e.key==='Enter')go();};
  r.append(ok,no);w.append(inp,r);modal(title,w);setTimeout(()=>{inp.focus();inp.select();},50);
}
function confirmModal(title,msg,cb,label){
  const w=el('div');w.append(el('div',null,msg));const r=el('div','row');r.style.marginTop='12px';
  const ok=el('button','b warn',label||'Delete'),no=el('button','b','Cancel');
  ok.onclick=()=>{closeModal();cb();};no.onclick=closeModal;r.append(ok,no);w.append(r);modal(title,w);
}
function segBar(get,set,small){
  const d=el('div','seg'+(small?' sm':'')),N=10;for(let i=0;i<N;i++)d.append(el('i'));
  const upd=()=>{const v=get();[...d.children].forEach((c,i)=>c.classList.toggle('lit',i<Math.round(v*N)));};
  const fromEv=e=>{const r=d.getBoundingClientRect();return clamp(1-(e.clientY-r.top)/r.height,0,1);};
  let dr=false;
  d.addEventListener('pointerdown',e=>{d.setPointerCapture(e.pointerId);dr=true;set(fromEv(e));upd();});
  d.addEventListener('pointermove',e=>{if(dr){set(fromEv(e));upd();}});
  const end=()=>{dr=false;};d.addEventListener('pointerup',end);d.addEventListener('pointercancel',end);
  d.update=upd;upd();return d;
}
function cornerSeg(label,get,set,right,fmt){
  const d=el('div','cn'+(right?' r':'')),tx=el('div','tx');tx.append(el('div','lb',label));
  const vl=el('div','vl');const f=fmt||(v=>Math.round(v*100)+'%');vl.textContent=f(get());tx.append(vl);
  const sg=segBar(get,v=>{set(v);vl.textContent=f(v);});d.append(sg,tx);return d;
}
function cornerStep(label,list,get,set,right,after){
  const d=el('div','cn'+(right?' r':'')),tx=el('div','tx'),sl=el('div','sl2');
  const b1=el('button',null,'‹'),b2=el('button',null,'›'),sp=el('span');
  const upd=()=>{sp.textContent=list[get()];};
  b1.onclick=()=>{set((get()+list.length-1)%list.length);upd();after&&after();};
  b2.onclick=()=>{set((get()+1)%list.length);upd();after&&after();};
  sl.append(b1,sp,b2);tx.append(el('div','lb',label),sl);d.append(tx);upd();return d;
}
function toggleBtn(label,get,set){const b=el('button','b',label);const u=()=>b.classList.toggle('on',!!get());b.onclick=()=>{set(get()?0:1);u();};u();return b;}
function stepBtns(list,get,set){const r=el('div','chips');list.forEach((n,i)=>{const b=el('button','b'+(get()===i?' on':''),n);b.onclick=()=>{set(i);[...r.children].forEach((c,j)=>c.classList.toggle('on',j===i));};r.append(b);});return r;}

// ====================== top bar / layers ======================
function renderTop(){
  const pl=$('#btnPlay');pl.innerHTML=Seq.playing?'&#9632;':'&#9654;';pl.classList.toggle('playing',Seq.playing);
  $('#btnMode').textContent=Seq.mode==='song'?'SONG':'PAT';$('#btnMode').classList.toggle('on',Seq.mode==='song');
  $('#bpm').value=P.bpm;$('#bars').value=P.bars;$('#btnMetro').classList.toggle('on',P.metro);
  $('#btnUndo').disabled=!Hist.u.length;$('#btnRedo').disabled=!Hist.r.length;
}
function renderLayers(){
  const h=$('#layers');h.innerHTML='';
  for(const l of P.layers){
    const c=el('div','chip'+(l.id===P.selId?' act':'')+(l.mute?' mute':''));c.style.setProperty('--c',l.color);
    c.append(el('i'),el('span',null,l.name));
    const s=el('button','sb'+(l.solo?' on':''),'S');s.title='Solo';
    s.onpointerdown=e=>e.stopPropagation();s.onclick=e=>{e.stopPropagation();toggleSolo(l);};
    c.append(s);c.onclick=()=>selectLayer(l.id);h.append(c);
  }
  if(P.layers.length<MAX_LAYERS){const a=el('button','chip','＋');a.style.padding='0 12px';a.onclick=()=>addLayerDialog();h.append(a);}
}
function toggleSolo(l){l.solo=!l.solo;applyMix();dirty();renderLayers();if(UI.tab==='mix')renderMix();if(UI.tab==='song')renderSong();}
function selectLayer(id){
  P.selId=id;UI.sel.clear();const l=curLayer();
  if(l.type==='drums'&&(UI.tab==='roll'||UI.tab==='sound'))UI.tab='drums';
  scheduleSave();renderLayers();showTab(UI.tab);if(l.type==='synth')centerOnLayer();
}
function addLayerDialog(){
  const w=el('div'),r=el('div','chips');
  const bs=el('button','b','Synth layer');bs.onclick=()=>{closeModal();pushHist();const n=P.layers.filter(x=>x.type==='synth').length+1;const l=newSynth('Synth '+n,'Super Saw',P.layers.length);P.layers.push(l);P.selId=l.id;dirty();renderAll();};
  r.append(bs);
  if(!drumLayer()){const bd=el('button','b','Drum layer');bd.onclick=()=>{closeModal();pushHist();const l=newDrums(P.layers.length);P.layers.push(l);P.selId=l.id;UI.tab='drums';dirty();renderAll();};r.append(bd);}
  w.append(r);modal('Add layer',w);
}

// ====================== tabs ======================
function showTab(t){
  UI.tab=t;const l=curLayer();
  if(t==='roll'&&l.type==='drums'){t=UI.tab='drums';toast('Drums use the step grid');}
  if(t==='sound'&&l.type==='drums'){t=UI.tab='drums';toast('Pick a synth layer for the sound editor');}
  $$('.tab').forEach(x=>x.classList.toggle('show',x.id==='tab-'+t));
  $$('#tabs button').forEach(b=>b.classList.toggle('act',b.dataset.tab===t));
  renderTab();
}
function renderTab(){
  switch(UI.tab){
    case 'song':renderSong();break;
    case 'roll':patBar($('#rollpat'),curLayer());renderToolbar();sizeCanvases();draw();break;
    case 'drums':renderDrums();break;
    case 'sound':renderSound();break;
    case 'mix':renderMix();break;
  }
}
function renderAll(){renderTop();renderLayers();renderTab();}

// ====================== pattern bar ======================
function patBar(host,tr){
  host.innerHTML='';host.className='tb sub';if(!tr)return;host.style.setProperty('--c',tr.color);
  for(const p of tr.patterns){
    const b=el('button','b pc'+(p.id===tr.active?' on':''),p.name);
    b.onclick=()=>{if(tr.active===p.id){textModal('Rename pattern',p.name,v=>{p.name=v.slice(0,20);dirty();refreshPatBars();});return;}tr.active=p.id;UI.sel.clear();dirty();refreshPatBars();if(UI.tab==='roll'){clampView();draw();}};
    host.append(b);
  }
  const add=el('button','b','＋ New');add.onclick=()=>{pushHist();const pt=tr.type==='synth'?newPatSynth('Pattern '+(tr.patterns.length+1),4):newPatDrums('Pattern '+(tr.patterns.length+1));tr.patterns.push(pt);tr.active=pt.id;dirty();refreshPatBars();if(UI.tab==='roll'){clampView();draw();}};
  const cp=el('button','b','Copy');cp.onclick=()=>{pushHist();const src=activePat(tr),pt=deepClone(src);pt.id=uid();pt.name=(src.name+' b').slice(0,20);if(pt.notes)pt.notes.forEach(n=>n.id=uid());tr.patterns.push(pt);tr.active=pt.id;dirty();refreshPatBars();};
  const del=el('button','b warn','Del');del.onclick=()=>{
    if(tr.patterns.length<2)return toast('Keep at least one pattern');
    const p=activePat(tr);confirmModal('Delete pattern','Delete "'+p.name+'" and its clips?',()=>{pushHist();tr.patterns=tr.patterns.filter(x=>x!==p);tr.clips=tr.clips.filter(c=>c.pat!==p.id);tr.active=tr.patterns[0].id;UI.sel.clear();dirty();refreshPatBars();if(UI.tab==='song')renderSong();if(UI.tab==='roll'){clampView();draw();}});};
  host.append(add,cp,del);
  const p=activePat(tr);
  if(tr.type==='synth'){const lb=el('button','b',p.bars+' bar'+(p.bars>1?'s':''));lb.onclick=()=>{pushHist();p.bars=PAT_BARS[(PAT_BARS.indexOf(p.bars)+1)%PAT_BARS.length];dirty();refreshPatBars();if(UI.tab==='roll'){clampView();draw();}};host.append(lb);}
  else{const lb=el('button','b',p.steps+' steps');lb.onclick=()=>{pushHist();p.steps=p.steps===16?32:16;dirty();refreshPatBars();if(UI.tab==='drums')renderDrums();};host.append(lb);}
}
function refreshPatBars(){
  const l=curLayer();
  if(UI.tab==='song')patBar($('#pb-song'),l);if(UI.tab==='roll')patBar($('#rollpat'),l);if(UI.tab==='drums'){patBar($('#pb-drums'),drumLayer());renderDrums();}
  if(UI.tab==='song')renderSong();
}

// ====================== SONG (playlist) ======================
const HEADW=96;
function songBp(){return UI.barPx;}
function renderSong(){
  const host=$('#tab-song');
  if(!host.firstChild){host.innerHTML='<div id="pb-song"></div><div class="tb sub" id="cb-song"></div><div id="songwrap"><div id="songgrid"></div></div>';}
  const sc=$('#songwrap'),sl=sc.scrollLeft,st=sc.scrollTop;
  patBar($('#pb-song'),curLayer());renderClipBar();
  const g=$('#songgrid'),bp=songBp();g.innerHTML='';g.style.width=(HEADW+P.bars*bp)+'px';g.style.setProperty('--bp',bp+'px');
  const rl=el('div','srow rl'),rh=el('div','sh');rh.style.boxShadow='none';rh.style.cursor='default';rh.innerHTML='<span class="nm" style="color:var(--dim)">Bars</span>';
  const rt=el('div','st rt');rt.style.width=P.bars*bp+'px';
  for(let i=0;i<P.bars;i++){const b=el('span','bn',String(i+1));b.style.left=(i*bp+4)+'px';b.style.top='5px';rt.append(b);}
  rt.addEventListener('pointerdown',e=>{const r=rt.getBoundingClientRect();seek(Math.floor((e.clientX-r.left)/bp)*BAR);});
  rl.append(rh,rt);g.append(rl);
  for(const tr of P.layers)g.append(songRow(tr,bp));
  const ph=el('div','ph');ph.id='ph';g.append(ph);
  sc.scrollLeft=sl;sc.scrollTop=st;uiFrame();
}
function songRow(tr,bp){
  const row=el('div','srow'),h=el('div','sh'+(tr.id===P.selId?' sel':''));h.style.setProperty('--c',tr.color);
  h.append(el('div','nm',tr.name));
  const ms=el('div','ms'),m=el('button','m'+(tr.mute?' on':''),'M'),s=el('button','s'+(tr.solo?' on':''),'S');
  m.onclick=e=>{e.stopPropagation();tr.mute=!tr.mute;applyMix();dirty();renderLayers();renderSong();};
  s.onclick=e=>{e.stopPropagation();toggleSolo(tr);};ms.append(m,s);h.append(ms);
  h.onclick=()=>{P.selId=tr.id;scheduleSave();renderLayers();renderSong();};
  const t=el('div','st');t.style.width=P.bars*bp+'px';t.style.setProperty('--c',tr.color);
  t.addEventListener('pointerdown',e=>{
    if(e.target!==t)return;
    const r=t.getBoundingClientRect(),bar=Math.floor((e.clientX-r.left)/bp);stampClip(tr,bar*BAR);
  });
  for(const c of tr.clips)t.append(clipEl(tr,c,bp));
  row.append(h,t);return row;
}
function placeClip(tr,c){ // resolve overlaps in favour of c
  const e=c.s+c.len;
  tr.clips=tr.clips.filter(o=>o===c||!(o.s>=c.s&&o.s+o.len<=e));
  for(const o of tr.clips){if(o===c)continue;
    if(o.s<c.s&&o.s+o.len>c.s)o.len=c.s-o.s;
    else if(o.s>=c.s&&o.s<e&&o.s+o.len>e){const ne=o.s+o.len;o.s=e;o.len=ne-e;}}
  tr.clips.sort((a,b)=>a.s-b.s);
}
function clipLenFor(tr,pat,s){const l=Math.max(BAR,Math.ceil(patLen(tr,pat)/BAR)*BAR);return Math.min(l,P.bars*BAR-s);}
function stampClip(tr,s){
  if(s>=P.bars*BAR)return;
  const pat=activePat(tr);pushHist();
  const c={id:uid(),pat:pat.id,s,len:clipLenFor(tr,pat,s)};tr.clips.push(c);placeClip(tr,c);
  P.selId=tr.id;UI.clip={t:tr.id,c:c.id};dirty();renderLayers();renderSong();
}
function clipEl(tr,c,bp){
  const pat=tr.patterns.find(p=>p.id===c.pat),px=c.len/BAR*bp;
  const d=el('div','clip'+(UI.clip&&UI.clip.c===c.id?' sel':''));d.style.left=(c.s/BAR*bp)+'px';d.style.width=(px-2)+'px';d.style.setProperty('--c',tr.color);
  const cv=document.createElement('canvas');cv.width=Math.max(8,Math.round(px));cv.height=50;d.append(cv);drawClipPreview(cv,tr,pat,c);
  d.append(el('b',null,pat.name));d.append(el('div','rz'));
  let st=null,lastTap=0;
  d.addEventListener('pointerdown',e=>{
    e.stopPropagation();d.setPointerCapture(e.pointerId);
    const rz=e.target.classList.contains('rz');
    st={x:e.clientX,s:c.s,len:c.len,rz,moved:false,ns:c.s,nl:c.len};
    UI.clip={t:tr.id,c:c.id};
  });
  d.addEventListener('pointermove',e=>{
    if(!st)return;const dx=e.clientX-st.x;if(!st.moved&&Math.abs(dx)<6)return;
    if(!st.moved){st.moved=true;}
    const dt=Math.round(dx/bp)*BAR;
    if(st.rz){st.nl=clamp(st.len+dt,BAR,P.bars*BAR-st.s);d.style.width=(st.nl/BAR*bp-2)+'px';}
    else{st.ns=clamp(st.s+dt,0,P.bars*BAR-st.len);d.style.left=(st.ns/BAR*bp)+'px';}
  });
  const end=e=>{
    if(!st)return;const s=st;st=null;
    if(s.moved){pushHist();c.s=s.ns;c.len=s.nl;placeClip(tr,c);dirty();renderSong();return;}
    P.selId=tr.id;tr.active=c.pat;scheduleSave();
    const now=performance.now();if(now-lastTap<350){editClip();return;}lastTap=now;
    renderLayers();renderSong();
  };
  d.addEventListener('pointerup',end);d.addEventListener('pointercancel',()=>{st=null;renderSong();});
  return d;
}
function drawClipPreview(cv,tr,pat,c){
  const x=cv.getContext('2d'),W=cv.width,H=cv.height,plen=patLen(tr,pat),k=W/c.len;x.fillStyle='rgba(255,255,255,.75)';
  if(tr.type==='synth'){
    if(!pat.notes.length)return;let lo=127,hi=0;for(const n of pat.notes){lo=Math.min(lo,n.p);hi=Math.max(hi,n.p);}
    const span=Math.max(12,hi-lo+1),rh=Math.max(2,(H-14)/span);
    for(let off=0;off<c.len;off+=plen)for(const n of pat.notes){if(n.s>=plen||off+n.s>=c.len)continue;x.fillRect((off+n.s)*k,H-4-(n.p-lo+1)*rh,Math.max(1.5,Math.min(n.d,plen-n.s)*k),Math.max(1.5,rh-.5));}
  }else{
    const ln=LANES.length,rh=(H-10)/ln;
    for(let off=0;off<c.len;off+=plen)LANES.forEach((l,i)=>{pat.pats[l.id].forEach((v,s)=>{if(!v||s>=pat.steps||off+s*24>=c.len)return;x.fillRect((off+s*24)*k,8+i*rh,Math.max(1.5,24*k-1),Math.max(1.5,rh-1));});});
  }
}
function selClip(){if(!UI.clip)return null;const tr=P.layers.find(l=>l.id===UI.clip.t);if(!tr)return null;const c=tr.clips.find(x=>x.id===UI.clip.c);return c?{tr,c}:null;}
function editClip(){const s=selClip();if(!s)return;P.selId=s.tr.id;s.tr.active=s.c.pat;showTab(s.tr.type==='drums'?'drums':'roll');}
function renderClipBar(){
  const h=$('#cb-song');h.innerHTML='';const s=selClip();
  const mk=(t,f,cls)=>{const b=el('button','b'+(cls?' '+cls:''),t);b.onclick=f;h.append(b);return b;};
  if(s){
    mk('Edit',editClip);
    mk('Copy ▶',()=>{pushHist();const ns=s.c.s+s.c.len;if(ns>=P.bars*BAR)return toast('End of song');const c={id:uid(),pat:s.c.pat,s:ns,len:Math.min(s.c.len,P.bars*BAR-ns)};s.tr.clips.push(c);placeClip(s.tr,c);UI.clip={t:s.tr.id,c:c.id};dirty();renderSong();});
    mk('Delete',()=>{pushHist();s.tr.clips=s.tr.clips.filter(x=>x!==s.c);UI.clip=null;dirty();renderSong();},'warn');
    h.append(el('span','sep'));
  }else h.append(Object.assign(el('span'),{textContent:'Tap a track to drop the pattern · drag clips · tap ruler to seek',style:'color:var(--dim);font-size:12px;white-space:nowrap'}));
  const sp=el('span');sp.style.flex='1';h.append(sp);
  mk('−',()=>{UI.barPx=clamp(UI.barPx*.8,28,160);renderSong();});mk('＋',()=>{UI.barPx=clamp(UI.barPx*1.25,28,160);renderSong();});
}

// ====================== DRUMS ======================
function renderDrums(){
  const host=$('#tab-drums'),l=drumLayer();
  if(!l){host.innerHTML='<div class="empty">No drum layer.<br><button class="b on" id="addDr">Add drums</button></div>';$('#addDr').onclick=()=>{pushHist();const d=newDrums(P.layers.length);P.layers.push(d);P.selId=d.id;dirty();renderAll();};return;}
  host.style.setProperty('--c',l.color);
  const pat=activePat(l);
  const sc=host.querySelector('.scroll'),top=sc?sc.scrollTop:0;
  host.innerHTML='<div id="pb-drums"></div><div class="scroll"><div id="dwrap"></div><div class="lp card" id="lp"></div></div>';
  patBar($('#pb-drums'),l);
  const dw=$('#dwrap'),n=pat.steps;UI.dcells=[];
  const hd=el('div','drow dh');hd.append(Object.assign(el('div'),{style:'width:100px;flex:none'}));
  for(let k=0;k<n;k++){const d=el('div',k%4===0&&k?'g4':'',k%4===0?String(k/4+1):'·');hd.append(d);}dw.append(hd);
  for(const ln of LANES){
    const cfg=l.lanes[ln.id],row=el('div','drow'),lab=el('div','dl'+(UI.lane===ln.id?' sel':'')+(cfg.mute?' muted':''));
    lab.innerHTML=`<span>${ln.name}</span>`;const mb=el('button',null,cfg.mute?'✕':'♪');
    mb.onclick=e=>{e.stopPropagation();cfg.mute=!cfg.mute;dirty();renderDrums();};lab.append(mb);
    lab.onclick=()=>{UI.lane=ln.id;auditionDrum(l,ln.id);renderDrums();};row.append(lab);
    const cells=[];
    for(let k=0;k<n;k++){const v=pat.pats[ln.id][k],c=el('div','dc'+(k%4===0&&k?' g4':'')+(k%4===0?' beat':'')+(v?' on':''));c.style.setProperty('--v',(v/127).toFixed(2));c.dataset.l=ln.id;c.dataset.k=k;row.append(c);cells.push(c);}
    UI.dcells.push(cells);dw.append(row);
  }
  let paint=null;
  const setCell=(c,v)=>{const id=c.dataset.l,k=+c.dataset.k;pat.pats[id][k]=v;c.classList.toggle('on',!!v);c.style.setProperty('--v',(v/127).toFixed(2));};
  dw.addEventListener('pointerdown',e=>{
    const c=e.target.closest('.dc');if(!c)return;audioInit();pushHist();const id=c.dataset.l,k=+c.dataset.k,cur=pat.pats[id][k];
    if(!cur){paint=100;setCell(c,100);}else{paint=null;const nv=cur===100?127:cur===127?60:0;setCell(c,nv);if(!nv)paint=0;}
    if(pat.pats[id][k])auditionDrum(l,id);UI.lane=id;dirty();
  });
  dw.addEventListener('pointermove',e=>{
    if(paint===null||!(e.buttons||e.pressure>0))return;const c=document.elementFromPoint(e.clientX,e.clientY);if(!c||!c.classList||!c.classList.contains('dc'))return;
    const id=c.dataset.l,k=+c.dataset.k,cur=pat.pats[id][k];
    if(paint>0&&!cur){setCell(c,paint);dirty();}else if(paint===0&&cur){setCell(c,0);dirty();}
  });
  const stopP=()=>{paint=null;};dw.addEventListener('pointerup',stopP);dw.addEventListener('pointercancel',stopP);
  dw.addEventListener('contextmenu',e=>e.preventDefault());
  // lane panel
  const lp=$('#lp'),ln=LANES.find(x=>x.id===UI.lane)||LANES[0],cfg=l.lanes[ln.id];
  lp.innerHTML='';lp.append(el('h3',null,ln.name+' sound'));
  const ch=el('div','chips');
  ln.variants.forEach((nm,i)=>{const b=el('button','b pc'+(cfg.var===i?' on':''),nm);b.style.setProperty('--c',l.color);b.onclick=()=>{cfg.var=i;dirty();[...ch.children].forEach((c,j)=>c.classList.toggle('on',j===i));auditionDrum(l,ln.id);};ch.append(b);});
  lp.append(ch);
  lp.append(mkSlider('Volume',0,1.4,cfg.vol,v=>{cfg.vol=v;dirty();},{fmt:v=>Math.round(v*100)+'%'}));
  lp.append(mkSlider('Pitch',-12,12,cfg.pitch,v=>{cfg.pitch=v;dirty();},{step:.5,fmt:v=>(v>0?'+':'')+v+' st'}));
  lp.append(mkSlider('Decay',.4,2.5,cfg.decay,v=>{cfg.decay=v;dirty();},{fmt:v=>'×'+v.toFixed(2)}));
  const t=el('button','b','▶ Preview');t.onclick=()=>auditionDrum(l,ln.id);t.style.marginTop='6px';lp.append(t);
  const pr=el('h3',null,'Start from a groove');pr.style.marginTop='14px';lp.append(pr);
  const pc=el('div','chips');
  for(const nm of Object.keys(PATTERNS)){const b=el('button','b',nm);b.onclick=()=>{pushHist();applyPattern(pat,nm);dirty();renderDrums();};pc.append(b);}
  lp.append(pc);
  const s2=host.querySelector('.scroll');s2.scrollTop=top;
}

// ====================== SOUND (Venom-style synth page) ======================
const KB={oct:3,held:new Map()};
const ENG_KEYS=['wave','sub','metal','noise'],ENG_NAMES=['WAVE','SUB','METAL','NOISE'];
function renderSound(){
  const host=$('#tab-sound'),l=curLayer();
  if(!l||l.type!=='synth'){host.innerHTML='<div class="empty">Select a synth layer</div>';return;}
  host.style.setProperty('--c',l.color);
  host.innerHTML='';
  const bar=el('div','sbar'),pn=el('div','pname'),pv=el('button',null,'‹'),pnx=el('button',null,'›'),pname=el('span',null,l.presetName||'Init');
  pv.onclick=()=>cyclePreset(l,-1);pnx.onclick=()=>cyclePreset(l,1);pname.onclick=()=>presetModal(l);
  pn.append(pv,pname,pnx);pn.id='pnm';
  const sv=el('button','b','Save');sv.onclick=()=>textModal('Save preset',l.presetName&&!allPresets().find(p=>p.name===l.presetName&&!p.user)?l.presetName:'My '+(l.name),v=>{
    USER_PRESETS=USER_PRESETS.filter(p=>p.name!==v);USER_PRESETS.push({name:v,patch:deepClone(l.patch)});saveUserPresets();l.presetName=v;dirty();renderSound();toast('Saved preset "'+v+'"');},'Save');
  const tabs=el('div','stabs');
  [['sound','SOUND'],['mod','MOD'],['fx','FX']].forEach(([k,n])=>{const b=el('button',UI.sp===k?'act':'',n);b.onclick=()=>{UI.sp=k;renderSound();};tabs.append(b);});
  if(!UI.sp)UI.sp='sound';[...tabs.children].forEach((b,i)=>b.classList.toggle('act',['sound','mod','fx'][i]===UI.sp));
  bar.append(pn,sv,tabs);host.append(bar);
  const body=el('div','sbody');body.id='sbody';host.append(body);
  fillSBody(l,body);
  host.append(buildKeyboard(l));
}
function cyclePreset(l,d){const ps=allPresets(),i=Math.max(0,ps.findIndex(p=>p.name===l.presetName)),n=ps[(i+d+ps.length)%ps.length];loadPreset(l,n.name);}
function loadPreset(l,name){pushHist();l.presetName=name;l.patch=presetPatch(name);applyFx(l);dirty();if(UI.tab==='sound')renderSound();auditionNote(l,60,100);}
function presetModal(l){
  const w=el('div');let cat='';
  for(const p of allPresets()){
    if(p.cat!==cat){cat=p.cat;w.append(el('div','cat',cat));}
    const r=el('div','prow'),nm=el('div','nm',p.name);if(p.name===l.presetName)nm.style.color='var(--ac)';
    nm.onclick=()=>{closeModal();loadPreset(l,p.name);};r.append(nm);
    if(p.user){const d=el('button','b warn','✕');d.onclick=()=>{USER_PRESETS=USER_PRESETS.filter(x=>x.name!==p.name);saveUserPresets();closeModal();presetModal(l);};r.append(d);}
    w.append(r);
  }
  modal('Presets',w);
}
function fillSBody(l,body){
  const keep=body.scrollTop;body.innerHTML='';
  if(UI.sp==='mod')modPage(l,body);else if(UI.sp==='fx')fxPage(l,body);else enginePage(l,body);
  body.scrollTop=keep;
}
function pat_(l){return l.patch;}
function enginePage(l,body){
  const E=l.patch.eng,k=UI.eng||(UI.eng='wave'),e=E[k];
  const ep=el('div','ep'),hex=el('div','hexw'),cv=el('canvas');hex.append(cv);
  const eb=el('button','b editb','WAVETABLE');eb.style.pointerEvents='none';eb.textContent=ENG_NAMES[ENG_KEYS.indexOf(k)];hex.append(eb);
  const redraw=()=>drawHex(cv,l,k);
  const chg=()=>{dirty();redraw();};
  const sg=(lab,prop,right,fmt)=>cornerSeg(lab,()=>e[prop],v=>{e[prop]=v;chg();},right,fmt);
  const st=(lab,list,prop,right)=>cornerStep(lab,list,()=>e[prop],v=>{e[prop]=v;},right,chg);
  ep.append(hex);
  if(k==='wave'){
    ep.append(cornerStep('TABLE',TABLES.map(t=>t.name),()=>e.table,v=>{e.table=v;},false,chg),cornerStep('WARP',WARPS,()=>e.wm,v=>{e.wm=v;},true,chg),sg('MORPH','morph',false),sg('AMOUNT','wa',true));
  }else if(k==='sub'){
    ep.append(cornerStep('SHAPE',['Sine','Tri','Square','Saw'],()=>e.shape,v=>{e.shape=v;},false,chg),cornerStep('OCTAVE',['-2','-1','0'],()=>e.pitch===-24?0:e.pitch===-12?1:2,v=>{e.pitch=[-24,-12,0][v];},true,chg),sg('GRIT','grit',false),sg('THICK','thick',true));
  }else if(k==='metal'){
    ep.append(cornerStep('TYPE',['Ring','FM'],()=>e.type,v=>{e.type=v;},false,chg),sg('AMOUNT','amt',true),sg('RATIO','ratio',false),sg('DRIVE','drive',true));
  }else{
    ep.append(cornerStep('FILTER',['Low','Band','High'],()=>e.type,v=>{e.type=v;},false,chg),sg('TONE','tone',true),sg('RESO','reso',false));
  }
  body.append(ep);
  // engine selector + mini mixer
  const eb2=el('div','eb'),et=el('div','etabs'),mm=el('div','mm');
  ENG_KEYS.forEach((kk,i)=>{
    const b=el('button',kk===k?'act':'',ENG_NAMES[i]);b.onclick=()=>{UI.eng=kk;fillSBody(l,$('#sbody'));};et.append(b);
    const col=el('div','col'),on=el('button',E[kk].on?'on':'',ENG_NAMES[i][0]);
    on.onclick=()=>{E[kk].on=E[kk].on?0:1;on.classList.toggle('on',!!E[kk].on);dirty();};
    col.append(on,segBar(()=>E[kk].lvl,v=>{E[kk].lvl=v;dirty();},true));mm.append(col);
  });
  eb2.append(et,mm);body.append(eb2);
  const sl=el('div','card');sl.style.marginTop='10px';
  if(k==='wave'){
    sl.append(mkSlider('Swarm',0,1,e.swarm,v=>{e.swarm=v;dirty();},{fmt:v=>Math.round(v*100)+'%'}),
      mkSlider('Pitch',-24,24,e.pitch,v=>{e.pitch=v;dirty();},{step:1,fmt:v=>(v>0?'+':'')+v+' st'}),
      mkSlider('Fine',-1,1,e.fine,v=>{e.fine=v;dirty();},{fmt:v=>Math.round(v*100)+' ct'}));
  }else if(k==='metal')sl.append(mkSlider('Pitch',-24,24,e.pitch,v=>{e.pitch=v;dirty();},{step:1,fmt:v=>(v>0?'+':'')+v+' st'}));
  else if(k==='noise'||k==='sub')sl.append(el('div',null,'<span style="color:var(--dim);font-size:12px">Use the bars on the right to set level, and the corner controls for character.</span>'));
  if(sl.children.length)body.append(sl);
  redraw();requestAnimationFrame(redraw);
}
function drawHex(cv,l,k){
  const r=cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1),W=Math.round((r.width||160)*dpr),H=Math.round((r.height||150)*dpr);
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
  const x=cv.getContext('2d'),e=l.patch.eng[k],col=getComputedStyle(cv).getPropertyValue('--c').trim()||l.color;
  x.clearRect(0,0,W,H);const cx=W/2,cy=H/2,R=Math.min(W,H*1.05)/2-4;
  x.lineWidth=2*dpr;x.strokeStyle=col;x.fillStyle='rgba(20,26,35,.9)';x.beginPath();
  for(let i=0;i<6;i++){const a=Math.PI/3*i+Math.PI/6;x[i?'lineTo':'moveTo'](cx+R*Math.cos(a),cy+R*Math.sin(a));}x.closePath();x.fill();x.stroke();
  const N=160,ys=new Float32Array(N);
  if(k==='wave'){
    const h=waveHarmonics(e.table,e.morph,e.wm,e.wa);
    for(let i=0;i<N;i++){const t=i/N*Math.PI*2;let y=0;for(let n=1;n<h.re.length;n++)y+=h.re[n]*Math.cos(n*t)+h.im[n]*Math.sin(n*t);ys[i]=y;}
  }else for(let i=0;i<N;i++){const t=i/N*Math.PI*2;
    if(k==='sub'){ys[i]=[Math.sin(t),2/Math.PI*Math.asin(Math.sin(t)),Math.sign(Math.sin(t)),1-i/N*2][e.shape|0];}
    else if(k==='metal'){const ra=1+e.ratio*3;ys[i]=e.type===0?Math.sin(t)*Math.sin(t*ra*2):Math.sin(t+e.amt*3*Math.sin(t*ra*2));}
    else ys[i]=(Math.sin(i*12.9898)*43758.5453%1)*2-1;}
  let m=0;for(let i=0;i<N;i++)m=Math.max(m,Math.abs(ys[i]));if(m<1e-6)m=1;
  x.beginPath();x.lineWidth=2.5*dpr;x.strokeStyle='#fff';
  for(let i=0;i<N;i++){const px=cx-R*.78+i/(N-1)*R*1.56,py=cy-ys[i]/m*R*.5;x[i?'lineTo':'moveTo'](px,py);}x.stroke();
}
function sliderCard(title,body){const c=el('div','card'),h=el('h3',null,title);c.append(h);body.append(c);return {c,h};}
function modPage(l,body){
  const p=l.patch,F=p.filt,Am=p.amp,Lf=p.lfo,G=p.glob;
  const fc=sliderCard('Filter',body);
  fc.c.append(stepBtns(['Low','High','Band','Notch'],()=>F.type,v=>{F.type=v;dirty();}));
  fc.c.append(mkSlider('Cutoff',30,18000,F.cut,v=>{F.cut=v;dirty();},{log:true,fmt:v=>v>=1000?(v/1000).toFixed(1)+' k':Math.round(v)+' Hz'}),
    mkSlider('Resonance',0,20,F.res,v=>{F.res=v;dirty();}),
    mkSlider('Env amount',0,1,F.env,v=>{F.env=v;dirty();},{fmt:v=>Math.round(v*100)+'%'}),
    mkSlider('Env decay',.02,3,F.d,v=>{F.d=v;dirty();},{log:true,fmt:v=>v.toFixed(2)+' s'}));
  const ac=sliderCard('Amp envelope',body);
  ac.c.append(mkSlider('Attack',.001,4,Am.a,v=>{Am.a=v;dirty();},{log:true,fmt:v=>v.toFixed(3)+' s'}),mkSlider('Decay',.01,4,Am.d,v=>{Am.d=v;dirty();},{log:true,fmt:v=>v.toFixed(2)+' s'}),
    mkSlider('Sustain',0,1,Am.s,v=>{Am.s=v;dirty();},{fmt:v=>Math.round(v*100)+'%'}),mkSlider('Release',.01,5,Am.r,v=>{Am.r=v;dirty();},{log:true,fmt:v=>v.toFixed(2)+' s'}));
  const lc=sliderCard('LFO',body);
  lc.c.append(stepBtns(['Cutoff','Volume','Pitch'],()=>Lf.target,v=>{Lf.target=v;dirty();}),stepBtns(['Sine','Tri','Square','Saw'],()=>Lf.shape,v=>{Lf.shape=v;dirty();}),
    mkSlider('Rate',0,LFO_DIVS.length-1,Lf.rate,v=>{Lf.rate=v;dirty();},{step:1,fmt:v=>LFO_DIVS[v][0]}),mkSlider('Depth',0,1,Lf.depth,v=>{Lf.depth=v;dirty();},{fmt:v=>Math.round(v*100)+'%'}));
  const gc=sliderCard('Voice',body);
  gc.c.append(toggleBtn('Mono / legato',()=>G.mono,v=>{G.mono=v;dirty();}),mkSlider('Glide',0,.6,G.gl,v=>{G.gl=v;dirty();},{fmt:v=>v.toFixed(2)+' s'}),mkSlider('Octave',-2,2,G.oct,v=>{G.oct=v;dirty();},{step:1,fmt:v=>(v>0?'+':'')+v}));
}
function fxPage(l,body){
  const F=l.patch.fx,ap=()=>{applyFx(l);dirty();};
  const mk=(title,f,fill)=>{const {c,h}=sliderCard(title,body);const sp=el('span','grow');h.append(sp,toggleBtn('On',()=>f.on,v=>{f.on=v;ap();}));fill(c);};
  mk('Distortion',F.dist,c=>{c.append(stepBtns(['Soft','Hard','Fold','Crush'],()=>F.dist.type,v=>{F.dist.type=v;ap();}),mkSlider('Drive',0,1,F.dist.drive,v=>{F.dist.drive=v;ap();},{fmt:v=>Math.round(v*100)+'%'}),mkSlider('Mix',0,1,F.dist.mix,v=>{F.dist.mix=v;ap();},{fmt:v=>Math.round(v*100)+'%'}));});
  mk('Chorus',F.chorus,c=>{c.append(mkSlider('Rate',.1,5,F.chorus.rate,v=>{F.chorus.rate=v;ap();},{log:true,fmt:v=>v.toFixed(1)+' Hz'}),mkSlider('Depth',0,1,F.chorus.depth,v=>{F.chorus.depth=v;ap();},{fmt:v=>Math.round(v*100)+'%'}),mkSlider('Mix',0,1,F.chorus.mix,v=>{F.chorus.mix=v;ap();},{fmt:v=>Math.round(v*100)+'%'}));});
  mk('Delay',F.delay,c=>{c.append(stepBtns(DLY_DIVS.map(d=>d[0]),()=>F.delay.div,v=>{F.delay.div=v;ap();}),mkSlider('Feedback',0,.9,F.delay.fb,v=>{F.delay.fb=v;ap();},{fmt:v=>Math.round(v*100)+'%'}),mkSlider('Mix',0,1,F.delay.mix,v=>{F.delay.mix=v;ap();},{fmt:v=>Math.round(v*100)+'%'}));});
  mk('Reverb',F.reverb,c=>{c.append(stepBtns(['Small','Medium','Large'],()=>F.reverb.size,v=>{F.reverb.size=v;ap();}),mkSlider('Mix',0,1,F.reverb.mix,v=>{F.reverb.mix=v;ap();},{fmt:v=>Math.round(v*100)+'%'}));});
}

// ---- docked keyboard + REC ----
function buildKeyboard(l){
  const w=el('div','skb'),row=el('div','kbrow');
  const om=el('button','b','Oct −'),op=el('button','b','Oct +'),lab=el('span','lab');
  const setLab=()=>{lab.textContent='C'+(KB.oct-1)+' – C'+(KB.oct+1);};
  om.onclick=()=>{KB.oct=clamp(KB.oct-1,1,7);setLab();layoutKeys();};op.onclick=()=>{KB.oct=clamp(KB.oct+1,1,7);setLab();layoutKeys();};
  const rec=el('button','b rec','● REC');rec.id='btnRec';rec.onclick=()=>toggleRec();
  const qn=toggleBtn('Quantize',()=>Rec.quant,v=>{Rec.quant=!!v;});
  row.append(om,lab,op,rec,qn);setLab();
  const kb=el('div');kb.id='kbd';w.append(row,kb);
  function layoutKeys(){
    kb.innerHTML='';const base=KB.oct*12+12,whites=[],blacks=[];
    for(let i=0;i<=24;i++){const p=base+i;(isBlack(p)?blacks:whites).push(p);}
    const wn=whites.length,ww=100/wn;
    whites.forEach((p,i)=>{const k=el('div','k rl');k.dataset.p=p;k.style.left=(i*ww)+'%';k.style.width=ww+'%';k.style.setProperty('--kc',`hsl(${hueOf(p)},80%,60%)`);kb.append(k);});
    blacks.forEach(p=>{const wi=whites.indexOf(p-1);const k=el('div','k blk');k.dataset.p=p;k.style.left=((wi+1)*ww-ww*.3)+'%';k.style.width=ww*.6+'%';kb.append(k);});
  }
  layoutKeys();
  const keyAt=(x,y)=>{const e=document.elementFromPoint(x,y);return e&&e.classList&&e.classList.contains('k')?e:null;};
  kb.addEventListener('pointerdown',e=>{const k=keyAt(e.clientX,e.clientY);if(!k)return;kb.setPointerCapture(e.pointerId);kbDown(e.pointerId,k);});
  kb.addEventListener('pointermove',e=>{const h=KB.held.get(e.pointerId);if(!h)return;const k=keyAt(e.clientX,e.clientY);if(k&&k!==h.el){kbUp(e.pointerId);kbDown(e.pointerId,k);}});
  const up=e=>kbUp(e.pointerId);kb.addEventListener('pointerup',up);kb.addEventListener('pointercancel',up);kb.addEventListener('lostpointercapture',up);
  kb.addEventListener('contextmenu',e=>e.preventDefault());
  setTimeout(uiRecChanged,0);
  return w;
}
function kbDown(pid,k){
  const l=curLayer();if(!l||l.type!=='synth'||!audioInit())return;const p=+k.dataset.p,t=A.ctx.currentTime+.002;
  const v=startVoice(l,p,t,100);KB.held.set(pid,{p,v,el:k,lit:Lit.add(p,t,t+3600,l.id)});k.classList.add('dn');Rec.down(p,100);
}
function kbUp(pid){
  const h=KB.held.get(pid);if(!h)return;KB.held.delete(pid);
  const t=A.ctx.currentTime;if(h.v)h.v.release(t);if(h.lit)h.lit.e=t;h.el.classList.remove('dn');Rec.up(h.p);
}
async function toggleRec(){
  const l=curLayer();if(!l||l.type!=='synth')return;
  if(Rec.armed){Rec.armed=false;Rec.finish();return;}
  Rec.armed=true;Rec.count=0;uiRecChanged();
  if(!Seq.playing){Seq.startTick=0;await play({countIn:true});toast('Count-in… then play the keys');}else toast('Recording into "'+activePat(l).name+'"');
}
function uiRecChanged(){const b=$('#btnRec');if(b)b.classList.toggle('on',Rec.armed);}

// ====================== MIX ======================
function renderMix(){
  const host=$('#tab-mix');host.innerHTML='<div class="scroll" id="mixs"></div>';const s=$('#mixs');
  const c1=el('div','card');c1.append(el('h3',null,'Layers'));
  for(const l of P.layers){
    const r=el('div','lrow');r.style.setProperty('--c',l.color);
    const dot=el('button','dot');dot.onclick=()=>selectLayer(l.id);
    const nm=el('button','nm',l.name);nm.onclick=()=>textModal('Rename layer',l.name,v=>{l.name=v.slice(0,14);dirty();renderLayers();renderMix();});
    const vol=el('input');vol.type='range';vol.min=0;vol.max=1;vol.step=.01;vol.value=l.vol;vol.oninput=()=>{l.vol=+vol.value;applyMix();dirty();};
    const m=el('button','b'+(l.mute?' on':''),'M');m.onclick=()=>{l.mute=!l.mute;applyMix();dirty();renderLayers();renderMix();};
    const so=el('button','b sol'+(l.solo?' on':''),'S');so.onclick=()=>toggleSolo(l);
    r.append(dot,nm,vol,m,so);
    if(P.layers.length>1){const d=el('button','b warn','✕');d.onclick=()=>confirmModal('Remove layer','Remove "'+l.name+'" and all its patterns?',()=>{pushHist();P.layers=P.layers.filter(x=>x!==l);if(P.selId===l.id)P.selId=(P.layers.find(x=>x.type==='synth')||P.layers[0]).id;UI.clip=null;dirty();renderAll();},'Remove');r.append(d);}
    c1.append(r);
  }
  s.append(c1);
  const c2=el('div','card');c2.append(el('h3',null,'Master'));
  c2.append(mkSlider('Volume',0,1,P.master,v=>{P.master=v;applyMix();dirty();},{fmt:v=>Math.round(v*100)+'%'}),
    mkSlider('Swing',0,1,P.swing,v=>{P.swing=v;dirty();},{fmt:v=>Math.round(v*100)+'%'}));
  s.append(c2);
  const c3=el('div','card');c3.append(el('h3',null,'Export to your DAW'));
  const mk=(t,get,set)=>{const lb=el('label','ck');const i=el('input');i.type='checkbox';i.checked=get();i.onchange=()=>set(i.checked);lb.append(i,el('span',null,t));c3.append(lb);};
  c3.append(stepBtns(['Whole song','Current patterns'],()=>UI.exp.mode==='song'?0:1,v=>{UI.exp.mode=v?'pat':'song';}));
  mk('Include drums (channel 10, GM notes)',()=>UI.exp.drums,v=>UI.exp.drums=v);
  mk('Skip muted / non-solo layers',()=>UI.exp.skipMuted,v=>UI.exp.skipMuted=v);
  const eb=el('button','b on','Export .mid  ⇪');eb.style.marginTop='8px';eb.onclick=exportMidi;
  const ib=el('button','b','Import .mid');ib.style.marginTop='8px';ib.onclick=()=>$('#fileIn').click();
  const rw=el('div','row');rw.append(eb,ib);c3.append(rw);s.append(c3);
}

// ====================== MIDI export / import ======================
function exportTracks(mode){
  const out=[];let ch=0,maxLen=BAR;
  for(const l of P.layers){
    if(l.type==='drums'&&!UI.exp.drums)continue;if(UI.exp.skipMuted&&!audible(l))continue;
    const notes=[],cb=l.type==='synth'?(t,e)=>notes.push({s:t,d:e.d,p:e.p,v:e.v}):(t,e)=>notes.push({s:t,d:12,p:LANES.find(x=>x.id===e.id).gm,v:e.v});
    if(mode==='song')for(const c of l.clips){const pat=l.patterns.find(p=>p.id===c.pat);if(pat)emitPattern(l,pat,c.s,c.len,P.bars*BAR,cb);}
    else{const pat=activePat(l),pl=patLen(l,pat);maxLen=Math.max(maxLen,pl);emitPattern(l,pat,0,pl,pl,cb);}
    if(!notes.length)continue;
    let channel=9;if(l.type==='synth'){if(ch===9)ch++;channel=ch%16;ch++;}
    out.push({name:l.name,channel,notes});
  }
  return {tracks:out,bars:mode==='song'?P.bars:Math.ceil(maxLen/BAR)};
}
function midiBytes(){const r=exportTracks(UI.exp.mode);return buildMidi({name:P.name,bpm:P.bpm,bars:r.bars,tracks:r.tracks});}
async function exportMidi(){
  const u8=midiBytes(),nm=(P.name||'sketch').replace(/[^\w\- ]+/g,'').trim()||'sketch';
  if(!exportTracks(UI.exp.mode).tracks.length)return toast('Nothing to export yet');
  const f=new File([u8],nm+'.mid',{type:'audio/midi'});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:nm});return;}catch(e){if(e&&e.name==='AbortError')return;}}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=nm+'.mid';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);toast('Saved '+nm+'.mid');
}
const GM_LANE={35:'kick',36:'kick',37:'rim',38:'snare',40:'snare',39:'clap',42:'chat',44:'chat',46:'ohat',45:'tom',47:'tom',48:'tom',50:'tom'};
function importMidi(u8){
  const m=parseMidi(u8),p=defaultProject();p.name='Imported';p.bpm=clamp(Math.round(m.bpm||120),40,240);p.layers=[];
  let end=BAR;const syn=[],dr=[];
  for(const t of m.tracks){const s=t.notes.filter(n=>n.ch!==9),d=t.notes.filter(n=>n.ch===9);if(s.length)syn.push({name:t.name,notes:s});dr.push(...d);for(const n of t.notes)end=Math.max(end,n.s+n.d);}
  p.bars=SONG_OPTS.find(b=>b*BAR>=end)||32;const limit=p.bars*BAR,names=['Super Saw','Reese Rumble','Sub Weight','Soft Keys','Pluck Lead','Pad Wash','Stab Chord'];
  if(dr.length){
    const l=newDrums(0);l.patterns=[];l.clips=[];const CH=2*BAR;
    for(let c=0;c*CH<limit;c++){const ns=dr.filter(n=>n.s>=c*CH&&n.s<(c+1)*CH);if(!ns.length)continue;const pt=newPatDrums('Drums '+(l.patterns.length+1));pt.steps=32;
      for(const n of ns){const id=GM_LANE[n.p]||'perc',k=Math.min(31,Math.round((n.s-c*CH)/24));pt.pats[id][k]=Math.max(30,n.v);}
      l.patterns.push(pt);l.clips.push({id:uid(),pat:pt.id,s:c*CH,len:Math.min(CH,limit-c*CH)});}
    if(!l.patterns.length)l.patterns.push(newPatDrums('Pattern 1'));l.active=l.patterns[0].id;p.layers.push(l);
  }
  syn.slice(0,MAX_LAYERS-p.layers.length).forEach((t,i)=>{
    const l=newSynth((t.name||'Track '+(i+1)).slice(0,14),names[i%names.length],p.layers.length);l.patterns=[];l.clips=[];const CH=8*BAR;
    for(let c=0;c*CH<limit;c++){const ns=t.notes.filter(n=>n.s>=c*CH&&n.s<(c+1)*CH);if(!ns.length)continue;
      const mx=Math.max(...ns.map(n=>n.s+n.d))-c*CH,bars=PAT_BARS.find(b=>b*BAR>=mx)||8,pt=newPatSynth('Part '+(l.patterns.length+1),bars);
      pt.notes=ns.map(n=>({id:uid(),s:n.s-c*CH,d:Math.max(6,n.d),p:clamp(n.p,12,119),v:clamp(n.v||100,1,127)}));
      l.patterns.push(pt);l.clips.push({id:uid(),pat:pt.id,s:c*CH,len:Math.min(pt.bars*BAR,limit-c*CH)});}
    if(!l.patterns.length)l.patterns.push(newPatSynth('Pattern 1',4));l.active=l.patterns[0].id;p.layers.push(l);
  });
  if(!p.layers.length)return null;p.selId=(p.layers.find(l=>l.type==='synth')||p.layers[0]).id;return normalize(p);
}
function loadProject(p){
  if(Seq.playing)stop();flushSave();P=p;Hist.u=[];Hist.r=[];UI.sel.clear();UI.clip=null;Seq.dirty=true;Seq.startTick=0;Seq.pos=0;
  applyMix();applyAllFx();Store.save(P);R.inited=false;if(R.H){sizeCanvases();}
  if(curLayer().type==='drums'&&(UI.tab==='roll'||UI.tab==='sound'))UI.tab='drums';
  SongHost();renderAll();showTab(UI.tab);
}
function SongHost(){$('#tab-song').innerHTML='';}

// ====================== projects dialog ======================
function projectsDialog(){
  const w=el('div'),r=el('div','row');
  const nw=el('button','b on','＋ New');nw.onclick=()=>{closeModal();loadProject(defaultProject());};
  const rn=el('button','b','Rename');rn.onclick=()=>textModal('Project name',P.name,v=>{P.name=v.slice(0,40);dirty();flushSave();projectsDialog();});
  const du=el('button','b','Duplicate');du.onclick=()=>{flushSave();const c=normalize(JSON.parse(JSON.stringify(P)));c.id=uid();c.name=P.name+' copy';closeModal();loadProject(c);};
  r.append(nw,rn,du);w.append(r);w.append(el('div','cat','Saved on this device'));
  flushSave();Store.save(P);
  for(const it of Store.idx()){
    const row=el('div','prow'),nm=el('div','nm',it.name+(it.id===P.id?' ●':''));nm.append(el('small',null,new Date(it.updated).toLocaleString()));
    nm.onclick=()=>{const p=Store.load(it.id);if(p){closeModal();loadProject(p);}};row.append(nm);
    if(it.id!==P.id){const d=el('button','b warn','✕');d.onclick=()=>confirmModal('Delete project','Delete "'+it.name+'"?',()=>{Store.del(it.id);projectsDialog();});row.append(d);}
    w.append(row);
  }
  modal(P.name,w);
}

// ====================== transport UI hooks ======================
function uiStopped(){const ph=$('#ph');if(ph)ph.style.display='none';if(UI.dcells&&UI._dcur>=0){UI.dcells.forEach(r=>r[UI._dcur]&&r[UI._dcur].classList.remove('cur'));UI._dcur=-1;}}
function uiSeek(){uiFrame();}
function uiFrame(){
  const pos=Seq.pos;
  if(UI.tab==='song'){
    const ph=$('#ph');if(ph){ph.style.display='';const x=HEADW+pos/BAR*songBp();ph.style.left=x+'px';
      if(Seq.playing){const sc=$('#songwrap'),vx=x-sc.scrollLeft;if(vx>sc.clientWidth-30||vx<HEADW)sc.scrollLeft=Math.max(0,x-HEADW-20);}}
  }else if(UI.tab==='drums'&&UI.dcells){
    const l=drumLayer();if(!l)return;const pat=activePat(l),pl=patLen(l,pat);let step=-1;
    if(Seq.playing){
      if(Seq.mode==='song'){const c=l.clips.find(c=>c.pat===pat.id&&pos>=c.s&&pos<c.s+c.len);if(c)step=Math.floor(((pos-c.s)%pl)/24);}
      else step=Math.floor((pos%pl)/24);
    }
    if(step!==UI._dcur){if(UI._dcur>=0)UI.dcells.forEach(r=>r[UI._dcur]&&r[UI._dcur].classList.remove('cur'));if(step>=0)UI.dcells.forEach(r=>r[step]&&r[step].classList.add('cur'));UI._dcur=step;}
  }
}

// ====================== init ======================
function bindTop(){
  $('#btnPlay').onclick=()=>{if(Seq.playing)stop();else play();};
  $('#btnMode').onclick=()=>setMode(Seq.mode==='song'?'pat':'song');
  const sb=$('#bars');SONG_OPTS.forEach(b=>sb.add(new Option(b+' bars',b)));
  sb.onchange=e=>{P.bars=+e.target.value;Seq.dirty=true;dirty();if(UI.tab==='song')renderSong();};
  $('#bpm').onchange=e=>{P.bpm=clamp(Math.round(+e.target.value)||120,40,240);Seq.dirty=true;dirty();renderTop();};
  $('#btnMetro').onclick=()=>{P.metro=!P.metro;dirty();renderTop();};
  $('#btnUndo').onclick=undo;$('#btnRedo').onclick=redo;$('#btnMenu').onclick=projectsDialog;
  $$('#tabs button').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
  $('#fileIn').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
    try{const p=importMidi(new Uint8Array(await f.arrayBuffer()));if(!p)return toast('No notes found in that file');pushHist();closeModal();loadProject(p);toast('Imported '+f.name);}catch(err){toast('Could not read that MIDI file');}};
  document.addEventListener('keydown',e=>{
    if(e.target.matches&&e.target.matches('input[type=text],input[type=number],select'))return;
    if(e.code==='Space'){e.preventDefault();if(Seq.playing)stop();else play();}
    else if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();e.shiftKey?redo():undo();}
    else if((e.ctrlKey||e.metaKey)&&e.key==='y'){e.preventDefault();redo();}
    else if((e.key==='Delete'||e.key==='Backspace')&&UI.tab==='roll'){$('#tDel').click();}
    else if((e.ctrlKey||e.metaKey)&&e.key==='a'&&UI.tab==='roll'){e.preventDefault();$('#tAll').click();}
  });
}
function init(){
  let p=null;const last=Store.last();if(last)p=Store.load(last);if(!p)p=defaultProject();P=p;
  bindTop();initRoll();
  renderAll();showTab('song');applyMix&&0;
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  window.SP={get P(){return P;},UI,V,R,Seq,Rec,Lit,A,midiBytes,importMidi,buildMidi,parseMidi,exportTracks,loadProject,showTab,stampClip,selectLayer,defaultProject,normalize,renderAll,undo,redo,curLayer,activePat};
}
init();
