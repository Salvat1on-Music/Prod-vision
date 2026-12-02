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
function segBar(get,set,small,mod){
  const d=el('div','seg'+(small?' sm':'')),N=10;for(let i=0;i<N;i++)d.append(el('i'));
  const upd=()=>{const v=get();[...d.children].forEach((c,i)=>c.classList.toggle('lit',i<Math.round(v*N)));};
  const fromEv=e=>{const r=d.getBoundingClientRect();return clamp(1-(e.clientY-r.top)/r.height,0,1);};
  let dr=false;
  d.addEventListener('pointerdown',e=>{d.setPointerCapture(e.pointerId);dr=true;set(fromEv(e));upd();});
  d.addEventListener('pointermove',e=>{if(dr){set(fromEv(e));upd();}});
  const end=()=>{dr=false;};d.addEventListener('pointerup',end);d.addEventListener('pointercancel',end);
  d.update=upd;upd();if(mod&&typeof modBind==='function')modBind(d,mod,get,true);return d;
}
function cornerSeg(label,get,set,right,fmt,mod){
  const d=el('div','cn'+(right?' r':'')),tx=el('div','tx'),lbl=el('div','lb',label);if(mod&&UI.assign)lbl.append(modDot(mod));tx.append(lbl);
  const vl=el('div','vl');const f=fmt||(v=>Math.round(v*100)+'%');vl.textContent=f(get());tx.append(vl);
  const sg=segBar(get,v=>{set(v);vl.textContent=f(v);},false,mod);d.append(sg,tx);return d;
}
function cornerStep(label,list,get,set,right,after,dd){
  const d=el('div','cn'+(right?' r':'')),tx=el('div','tx'),sl=el('div','sl2');
  const b1=el('button',null,'‹'),b2=el('button',null,'›');let sp;
  if(dd){sp=el('select','ddsel');list.forEach((n,i)=>sp.add(new Option(n,i)));sp.onchange=()=>{set(+sp.value);after&&after();};}
  else sp=el('span');
  const upd=()=>{if(dd)sp.value=get();else sp.textContent=list[get()];};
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
function updateTabStates(){const l=curLayer();$$('#tabs button').forEach(b=>{const t=b.dataset.tab;b.classList.toggle('dis',((t==='roll'||t==='sound')&&l.type==='drums')||(t==='drums'&&!drumLayer()));});}
function renderLayers(){
  updateTabStates();const h=$('#layers');h.innerHTML='';
  for(const l of P.layers){
    const c=el('div','chip'+(l.id===P.selId?' act':'')+(l.mute?' mute':''));c.style.setProperty('--c',l.color);
    c.append(el('i'),el('span',null,l.name));
    const s=el('button','sb'+(l.solo?' on':''),'S');s.title='Solo';
    s.onpointerdown=e=>e.stopPropagation();s.onclick=e=>{e.stopPropagation();toggleSolo(l);};
    c.append(s);c.onclick=()=>{if(l.id===P.selId)layerMenu(l);else selectLayer(l.id);};h.append(c);
  }
  if(P.layers.length<MAX_LAYERS){const a=el('button','chip','＋');a.style.padding='0 12px';a.onclick=()=>addLayerDialog();h.append(a);}
}
function layerMenu(l){
  const w=el('div'),col=el('div');col.style.cssText='display:flex;flex-direction:column;gap:8px';
  const b=(t,f,cls)=>{const x=el('button','b'+(cls?' '+cls:''),t);x.style.height='40px';x.onclick=()=>{closeModal();f();};col.append(x);};
  b('Rename',()=>textModal('Rename layer',l.name,v=>{l.name=v.slice(0,14);dirty();renderLayers();renderTab();}));
  b(l.mute?'Unmute':'Mute',()=>{l.mute=!l.mute;applyMix();dirty();renderLayers();renderTab();});
  b(l.solo?'Unsolo':'Solo',()=>toggleSolo(l));
  b('Remove layer',()=>removeLayer(l),'warn');
  w.append(col);modal(l.name,w);
}
function removeLayer(l){
  if(P.layers.length<2)return toast('Keep at least one layer');
  confirmModal('Remove layer','Remove "'+l.name+'" and all its patterns?',()=>{pushHist();P.layers=P.layers.filter(x=>x!==l);if(P.selId===l.id)P.selId=(P.layers.find(x=>x.type==='synth')||P.layers[0]).id;UI.clip=null;Seq.dirty=true;dirty();applyMix();
    if(curLayer().type==='drums'&&(UI.tab==='roll'||UI.tab==='sound'))UI.tab='drums';renderAll();showTab(UI.tab);},'Remove');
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
  if(t==='song'&&Seq.mode!=='song'){setMode('song');toast('Song mode: all clips play');}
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
function patBar(host,tr,opts){opts=opts||{};
  host.innerHTML='';host.className='tb sub';if(!tr)return;host.style.setProperty('--c',tr.color);
  for(const p of tr.patterns){
    const b=el('button','b pc'+(p.id===tr.active?' on':''),p.name);
    b.onclick=()=>{if(tr.active===p.id){textModal('Rename pattern',p.name,v=>{p.name=v.slice(0,20);dirty();refreshPatBars();});return;}tr.active=p.id;UI.sel.clear();dirty();refreshPatBars();if(UI.tab==='roll'){clampView();draw();}};
    host.append(b);
  }
  const add=el('button','b','＋ New');add.onclick=()=>{pushHist();const pt=tr.type==='synth'?newPatSynth('Pattern '+(tr.patterns.length+1),4):newPatDrums('Pattern '+(tr.patterns.length+1));tr.patterns.push(pt);tr.active=pt.id;dirty();refreshPatBars();if(UI.tab==='roll'){clampView();draw();}};
  const cp=el('button','b','Copy');cp.onclick=()=>{pushHist();const src=activePat(tr),pt=deepClone(src);pt.id=uid();pt.name=(src.name+' b').slice(0,20);if(pt.notes)pt.notes.forEach(n=>n.id=uid());tr.patterns.push(pt);tr.active=pt.id;dirty();refreshPatBars();};
  host.append(add,cp);
  if(opts.del){const del=el('button','b warn','Delete pattern');del.onclick=()=>{
    const p=activePat(tr),last=tr.patterns.length<2;
    confirmModal('Delete pattern',last?'Empty "'+p.name+'" and remove its clips from the song?':'Delete "'+p.name+'" and its clips?',()=>{pushHist();
      tr.clips=tr.clips.filter(c=>c.pat!==p.id);
      if(last){const np=tr.type==='synth'?newPatSynth('Pattern 1',p.bars):newPatDrums('Pattern 1');if(tr.type==='drums')np.steps=p.steps;tr.patterns=[np];tr.active=np.id;}
      else{tr.patterns=tr.patterns.filter(x=>x!==p);tr.active=tr.patterns[0].id;}
      UI.sel.clear();dirty();refreshPatBars();},last?'Empty':'Delete');};host.append(del);}
  const p=activePat(tr);
  if(tr.type==='synth'){const lb=el('button','b',p.bars+' bar'+(p.bars>1?'s':''));lb.onclick=()=>{pushHist();p.bars=PAT_BARS[(PAT_BARS.indexOf(p.bars)+1)%PAT_BARS.length];dirty();refreshPatBars();if(UI.tab==='roll'){clampView();draw();}};host.append(lb);}
  else{const lb=el('button','b',p.steps+' steps');lb.onclick=()=>{pushHist();p.steps=p.steps===16?32:16;dirty();refreshPatBars();if(UI.tab==='drums')renderDrums();};host.append(lb);
    const gs=el('select');gs.title='Groove presets';gs.add(new Option('Grooves ▾',''));
    for(const [gn,items] of GROOVES){const og=gn?document.createElement('optgroup'):gs;if(gn)og.label=gn;for(const nm in items)og.append(new Option(nm,nm));if(gn)gs.append(og);}
    gs.onchange=()=>{const nm=gs.value;if(!nm)return;pushHist();applyPattern(p,nm);dirty();renderDrums();toast(nm==='Clear'?'Cleared':'Groove: '+nm);};host.append(gs);
    const sp=el('span');sp.style.flex='1';const adv=el('button','b advb','⚙ Advanced');adv.onclick=()=>drumAdvanced(tr);host.append(sp,adv);}
}
function refreshPatBars(){
  const l=curLayer();
  if(UI.tab==='song')patBar($('#pb-song'),l,{del:true});if(UI.tab==='roll')patBar($('#rollpat'),l);if(UI.tab==='drums'){patBar($('#pb-drums'),drumLayer());renderDrums();}
  if(UI.tab==='song')renderSong();
}

// ====================== SONG (playlist) ======================
const HEADW=96;
function songBp(){return UI.barPx;}
function renderSong(){
  const host=$('#tab-song');
  if(!host.firstChild){host.innerHTML='<div id="pb-song"></div><div class="tb sub" id="cb-song"></div><div id="songwrap"><div id="songgrid"></div></div>';}
  const sc=$('#songwrap'),sl=sc.scrollLeft,st=sc.scrollTop;
  patBar($('#pb-song'),curLayer(),{del:true});renderClipBar();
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
  s.onclick=e=>{e.stopPropagation();toggleSolo(tr);};const mo=el('button',null,'⋯');mo.onclick=e=>{e.stopPropagation();layerMenu(tr);};ms.append(m,s,mo);h.append(ms);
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
function pickSample(l,laneId){
  const i=document.createElement('input');i.type='file';i.accept='audio/*,.wav,.mp3,.ogg,.flac,.m4a,.aif,.aiff';
  i.onchange=()=>{const f=i.files[0];if(f){UI.lane=laneId;importSample(l,laneId,f);}};i.click();
}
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
    row.style.setProperty('--c',`hsl(${laneHue(LANES.indexOf(ln))},78%,62%)`);
    lab.innerHTML=ln.custom?`<span>${cfg.sample?cfg.name:ln.name}</span>`:`<span>${ln.name}</span>`;
    if(ln.custom&&!cfg.sample){const pl=el('button','plus','＋');pl.title='Load a sample';pl.onclick=e=>{e.stopPropagation();pickSample(l,ln.id);};lab.append(pl);}
    else{const mb=el('button',null,cfg.mute?'✕':'♪');mb.onclick=e=>{e.stopPropagation();cfg.mute=!cfg.mute;dirty();renderDrums();};lab.append(mb);}
    if(ln.custom){row.addEventListener('dragover',e=>{e.preventDefault();});row.addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f){UI.lane=ln.id;importSample(l,ln.id,f);}});}
    lab.onclick=()=>{UI.lane=ln.id;auditionDrum(l,ln.id);renderDrums();};row.append(lab);
    const cells=[];
    for(let k=0;k<n;k++){const v=pat.pats[ln.id][k],c=el('div','dc'+(k%4===0&&k?' g4':'')+(k%4===0?' beat':'')+(v?' on':''));c.style.setProperty('--v',(v/127).toFixed(2));c.dataset.l=ln.id;c.dataset.k=k;row.append(c);cells.push(c);}
    UI.dcells.push(cells);dw.append(row);
  }
  let paint=null,sus=null;
  const ensureLens=id=>{pat.lens=pat.lens||{};if(!pat.lens[id])pat.lens[id]=new Array(32).fill(1);return pat.lens[id];};
  const paintRow=id=>{const cells=UI.dcells[LANES.findIndex(x=>x.id===id)];if(!cells)return;
    for(let k=0;k<n;k++){cells[k].classList.remove('on','tail','hd');cells[k].style.setProperty('--v','0');}
    for(let k=0;k<n;k++){const v=pat.pats[id][k];if(!v)continue;const L=Math.min(lenAt(pat,id,k),n-k),vv=(v/127).toFixed(2);cells[k].classList.add('on');cells[k].style.setProperty('--v',vv);
      if(L>1){cells[k].classList.add('hd');for(let j=1;j<L;j++){cells[k+j].classList.add('tail');cells[k+j].style.setProperty('--v',vv);}}}};
  paintRow('808');
  const headFor=(id,k)=>{for(let j=k;j>=0;j--){if(pat.pats[id][j]&&j+Math.min(lenAt(pat,id,j),n-j)>k)return j;}return -1;};
  const nextHead=(id,h)=>{for(let j=h+1;j<n;j++)if(pat.pats[id][j])return j;return n;};
  const setCell=(c,v)=>{const id=c.dataset.l,k=+c.dataset.k;pat.pats[id][k]=v;c.classList.toggle('on',!!v);c.style.setProperty('--v',(v/127).toFixed(2));};
  dw.addEventListener('pointerdown',e=>{
    const c=e.target.closest('.dc');if(!c)return;audioInit();const id=c.dataset.l,k=+c.dataset.k;UI.lane=id;
    if(id==='808'){ // drag out to hold the 808 for as long as you like
      let h=headFor(id,k),created=false;
      if(h<0){pushHist();pat.pats[id][k]=100;ensureLens(id)[k]=1;h=k;created=true;paintRow(id);auditionDrum(l,id);dirty();}
      sus={id,h,k0:k,created,moved:false,pushed:false};return;
    }
    pushHist();const cur=pat.pats[id][k];
    if(!cur){paint=100;setCell(c,100);}else{paint=null;const nv=cur===100?127:cur===127?60:0;setCell(c,nv);if(!nv)paint=0;}
    if(pat.pats[id][k])auditionDrum(l,id);dirty();
  });
  dw.addEventListener('pointermove',e=>{
    if(sus){const c=document.elementFromPoint(e.clientX,e.clientY);if(!c||!c.classList||!c.classList.contains('dc')||c.dataset.l!==sus.id)return;
      const k2=+c.dataset.k,nl=clamp(k2-sus.h+1,1,nextHead(sus.id,sus.h)-sus.h);
      if(nl!==lenAt(pat,sus.id,sus.h)){if(!sus.created&&!sus.pushed){pushHist();sus.pushed=true;}ensureLens(sus.id)[sus.h]=nl;sus.moved=true;paintRow(sus.id);dirty();}
      return;}
    if(paint===null||!(e.buttons||e.pressure>0))return;const c=document.elementFromPoint(e.clientX,e.clientY);if(!c||!c.classList||!c.classList.contains('dc'))return;
    const id=c.dataset.l,k=+c.dataset.k,cur=pat.pats[id][k];
    if(paint>0&&!cur){setCell(c,paint);dirty();}else if(paint===0&&cur){setCell(c,0);dirty();}
  });
  const stopP=()=>{
    if(sus&&!sus.moved&&!sus.created){const s=sus;pushHist();
      if(s.k0===s.h){const cur=pat.pats[s.id][s.h],nv=cur===100?127:cur===127?60:0;pat.pats[s.id][s.h]=nv;if(!nv)ensureLens(s.id)[s.h]=1;else auditionDrum(l,s.id);}
      else ensureLens(s.id)[s.h]=s.k0-s.h; // tap a tail cell: shorten the hold to there
      paintRow(s.id);dirty();}
    sus=null;paint=null;};
  dw.addEventListener('pointerup',stopP);dw.addEventListener('pointercancel',stopP);
  dw.addEventListener('contextmenu',e=>e.preventDefault());
  // lane panel
  const lp=$('#lp'),ln=LANES.find(x=>x.id===UI.lane)||LANES[0],cfg=l.lanes[ln.id];
  lp.innerHTML='';lp.style.setProperty('--c',`hsl(${laneHue(LANES.indexOf(ln))},78%,62%)`);lp.append(el('h3',null,ln.name+' sound'));
  lp.addEventListener('dragover',e=>e.preventDefault());lp.addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f&&ln.custom)importSample(l,ln.id,f);});
  const ch=el('div','chips');
  if(ln.id==='808'){const hn=el('div',null,'<span style="color:var(--dim);font-size:12px">Drag across the 808 row to hold a note longer — up to 2 bars on a 32-step pattern.</span>');hn.style.cssText='width:100%;margin-bottom:6px';ch.append(hn);}
  if(ln.custom){
    const info=el('div',null,cfg.sample?'Sample: <b>'+cfg.name+'</b>':'No sample loaded — tap ＋ or drop an audio file here');info.style.cssText='width:100%;margin-bottom:6px';ch.append(info);
    const ld=el('button','b on',cfg.sample?'Replace…':'＋ Load sample');ld.onclick=()=>pickSample(l,ln.id);ch.append(ld);
    if(cfg.sample){const cl=el('button','b warn','Clear');cl.onclick=()=>{pushHist();delete cfg.sample;delete cfg.name;dirty();renderDrums();};ch.append(cl);}
  }
  (ln.variants||[]).forEach((nm,i)=>{const b=el('button','b pc'+(cfg.var===i?' on':''),nm);b.style.setProperty('--c',l.color);b.onclick=()=>{cfg.var=i;dirty();[...ch.children].forEach((c,j)=>c.classList.toggle('on',j===i));auditionDrum(l,ln.id);};ch.append(b);});
  lp.append(ch);
  lp.append(mkSlider('Volume',0,1.4,cfg.vol,v=>{cfg.vol=v;dirty();},{fmt:v=>Math.round(v*100)+'%'}));
  lp.append(mkSlider('Pitch',-12,12,cfg.pitch,v=>{cfg.pitch=v;dirty();},{step:.5,fmt:v=>(v>0?'+':'')+v+' st'}));
  lp.append(ln.custom?mkSlider('Decay',.1,1,Math.min(1,cfg.decay),v=>{cfg.decay=v;dirty();},{fmt:v=>v>=.99?'full':Math.round(v*100)+'%'}):mkSlider('Decay',.4,2.5,cfg.decay,v=>{cfg.decay=v;dirty();},{fmt:v=>'×'+v.toFixed(2)}));
  const t=el('button','b','▶ Preview');t.onclick=()=>auditionDrum(l,ln.id);t.style.marginTop='6px';lp.append(t);
  const s2=host.querySelector('.scroll');s2.scrollTop=top;
}

function drumAdvanced(tr){
  if(!tr)return;const w=el('div'),lane=LANES.find(x=>x.id===UI.lane)||LANES[0],cfg=tr.lanes[lane.id];
  const chips=el('div','chips');
  LANES.forEach(ln=>{const b=el('button','b'+(ln.id===lane.id?' on':''),ln.name);b.onclick=()=>{UI.lane=ln.id;drumAdvanced(tr);};chips.append(b);});
  w.append(chips);
  const fx=el('div','card');fx.style.marginTop='10px';fx.append(el('h3',null,lane.name+' · shape'));
  const rps=[];
  const v=viz(110,(x,W,H)=>{
    const T=Math.max(.5,(cfg.len||0)*1.4,.3),X=t=>8+t/T*(W-16);gridBG(x,W,H,[.25,.5,.75],[.5]);
    const pts=[],len=cfg.len||0,fs=Math.max(.003,len*clamp(cfg.fade==null?.5:cfg.fade,0,1));
    for(let i=0;i<=220;i++){const t=i/220*T;let g=Math.exp(-t*(3.2/Math.max(.15,cfg.decay||1)));
      const tr_=cfg.tr||0;if(tr_>0)g*=1+tr_*1.6*Math.exp(-t/.012);else if(tr_<0)g*=1+tr_*.85*Math.exp(-t/(.02+.02*-tr_));
      if(len>0){if(t>=len)g=0;else if(t>len-fs)g*=(len-t)/fs;}
      pts.push([X(t),H-8-clamp(g/2.6,0,1)*(H-18)]);}
    glowLine(x,pts,H-8);x.fillStyle='rgba(255,255,255,.5)';x.font='11px system-ui';x.fillText(len>0?'length '+Math.round(len*1000)+' ms':'natural length',8,14);});
  fx.append(v);rps.push(v.paint);const rp=()=>rps.forEach(f=>f());
  const sl=(lab,min,max,get,set,o)=>{fx.append(mkSlider(lab,min,max,get(),val=>{set(val);dirty();rp();},o));};
  sl('Transient',-1,1,()=>cfg.tr||0,val=>cfg.tr=val,{fmt:val=>Math.abs(val)<.02?'off':(val>0?'+':'')+Math.round(val*100)+'%'});
  sl('Length',0,2,()=>cfg.len||0,val=>cfg.len=val<.015?0:val,{step:.005,fmt:val=>val<.015?'natural':Math.round(val*1000)+' ms'});
  sl('Fade',0,1,()=>cfg.fade==null?.5:cfg.fade,val=>cfg.fade=val,{fmt:val=>val<.03?'brick wall':Math.round(val*100)+'%'});
  const pv=el('button','b on','▶ Preview '+lane.name);pv.onclick=()=>auditionDrum(tr,lane.id);pv.style.marginTop='6px';fx.append(pv);
  w.append(fx);
  const ck=el('label','ck');const i=el('input');i.type='checkbox';i.checked=!!P.hatChoke;i.onchange=()=>{P.hatChoke=i.checked;dirty();};ck.append(i,el('span',null,'Closed hat chokes open hat'));w.append(ck);
  const nt=el('div',null,'<span style="color:var(--dim);font-size:12px">Transient boosts or softens the first few ms. Length cuts the drum off after that time; Fade sets whether the cut is a brick wall or a slow fade-out.</span>');w.append(nt);
  modal('Drum advanced',w);
}
// ====================== SOUND (Venom-style synth page) ======================
const KB={oct:3,held:new Map(),full:false};
const ENG_KEYS=['wave','sub','metal','noise'],ENG_NAMES=['WAVE','SUB','ADVANCED SYNTHESIS','NOISE'];
function renderSound(){
  const host=$('#tab-sound'),l=curLayer();
  if(!l||l.type!=='synth'){host.innerHTML='<div class="empty">Select a synth layer</div>';return;}
  host.style.setProperty('--c',RED);
  host.innerHTML='';
  const bar=el('div','sbar'),pn=el('div','pname'),pv=el('button',null,'‹'),pnx=el('button',null,'›'),pname=el('span',null,l.presetName||'Init');
  pv.onclick=()=>cyclePreset(l,-1);pnx.onclick=()=>cyclePreset(l,1);pname.onclick=()=>presetModal(l);
  pn.append(pv,pname,pnx);pn.id='pnm';
  const sv=el('button','b','Save');sv.onclick=()=>textModal('Save preset',l.presetName&&!allPresets().find(p=>p.name===l.presetName&&!p.user)?l.presetName:'My '+(l.name),v=>{
    USER_PRESETS=USER_PRESETS.filter(p=>p.name!==v);USER_PRESETS.push({name:v,patch:deepClone(l.patch)});saveUserPresets();l.presetName=v;dirty();renderSound();toast('Saved preset "'+v+'"');},'Save');
  const tabs=el('div','stabs');
  [['sound','SOUND'],['mod','FILTER'],['mods','MOD'],['fx','FX']].forEach(([k,n])=>{const b=el('button',UI.sp===k?'act':'',n);b.onclick=()=>{UI.sp=k;renderSound();};tabs.append(b);});
  if(!UI.sp)UI.sp='sound';[...tabs.children].forEach((b,i)=>b.classList.toggle('act',['sound','mod','mods','fx'][i]===UI.sp));
  const asg=el('button','b'+(UI.assign?' on':''),'◎ Assign');asg.title='Show modulation circles next to each control';asg.onclick=()=>{UI.assign=!UI.assign;renderSound();};
  bar.append(pn,sv,asg,tabs);host.append(bar);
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
  if(UI.sp==='mod')modPage(l,body);else if(UI.sp==='mods')modsPage(l,body);else if(UI.sp==='fx')fxPage(l,body);else enginePage(l,body);
  body.scrollTop=keep;
}
function pat_(l){return l.patch;}
function enginePage(l,body){
  const E=l.patch.eng,k=UI.eng||(UI.eng='wave'),e=E[k];
  const ep=el('div','ep'),hex=el('div','hexw'),cv=el('canvas');hex.append(cv);
  const eb=el('button','b editb','WAVETABLE');eb.style.pointerEvents='none';eb.textContent=ENG_NAMES[ENG_KEYS.indexOf(k)];hex.append(eb);
  const redraw=()=>drawHex(cv,l,k);
  const chg=()=>{dirty();redraw();};
  const sg=(lab,prop,right,fmt,mod)=>cornerSeg(lab,()=>e[prop],v=>{e[prop]=v;chg();},right,fmt,mod);
  const st=(lab,list,prop,right)=>cornerStep(lab,list,()=>e[prop],v=>{e[prop]=v;},right,chg);
  ep.append(hex);
  if(k==='wave'){
    ep.append(cornerStep('TABLE',TABLES.map(t=>t.name),()=>e.table,v=>{e.table=v;},false,chg,true),cornerStep('WARP',WARPS,()=>e.wm,v=>{e.wm=v;},true,chg,true),sg('MORPH','morph',false,null,'morph'),sg('AMOUNT','wa',true,null,'warp'));
  }else if(k==='sub'){
    ep.append(cornerStep('SHAPE',['Sine','Tri','Square','Saw'],()=>e.shape,v=>{e.shape=v;},false,chg,true),cornerStep('OCTAVE',['-3','-2','-1','0'],()=>e.pitch<=-36?0:e.pitch===-24?1:e.pitch===-12?2:3,v=>{e.pitch=[-36,-24,-12,0][v];},true,chg,true),sg('GRIT','grit',false),sg('THICK','thick',true));
  }else if(k==='metal'){
    ep.append(cornerStep('TYPE',['Ring mod','FM','Phase dist.','Clang','Wavefold','PWM','Formant'],()=>e.type,v=>{e.type=v;},false,()=>{chg();fillSBody(l,$('#sbody'));},true),sg('AMOUNT','amt',true,null,'aamt'),sg(['RATIO','RATIO','RESONANCE','RATIO','TONE','WIDTH','FORMANT'][e.type]||'RATIO','ratio',false,null,'aratio'),sg('DRIVE','drive',true));
  }else{
    ep.append(cornerStep('FILTER',['Low','Band','High','Off'],()=>e.type,v=>{e.type=v;},false,()=>{chg();fillSBody(l,$('#sbody'));},true),sg('TONE','tone',true,null,'ntone'),sg('RESO','reso',false));
  }
  body.append(ep);
  // engine selector + mini mixer
  const eb2=el('div','eb'),et=el('div','etabs'),mm=el('div','mm');
  ENG_KEYS.forEach((kk,i)=>{
    const b=el('button',kk===k?'act':'');b.innerHTML='<span class="ei">'+['〜','⫴','⚙','▦'][i]+'</span><span>'+ENG_NAMES[i]+'</span>';b.onclick=()=>{UI.eng=kk;fillSBody(l,$('#sbody'));};et.append(b);
    const col=el('div','col'),on=el('button',E[kk].on?'on':'',ENG_NAMES[i][0]);
    on.onclick=()=>{E[kk].on=E[kk].on?0:1;on.classList.toggle('on',!!E[kk].on);dirty();};
    col.append(on,segBar(()=>E[kk].lvl,v=>{E[kk].lvl=v;dirty();},true,['wlvl','slvl','alvl','nlvl'][i]));if(UI.assign)col.append(modDot(['wlvl','slvl','alvl','nlvl'][i]));mm.append(col);
  });
  eb2.append(et,mm);body.append(eb2);
  if(k==='wave'||k==='metal'){
    const orow=el('div','octrow');orow.append(el('span','octl','OCTAVE'));
    for(let o=-3;o<=3;o++){const b=el('button','b'+(Math.round(e.pitch/12)===o?' on':''),o>0?'+'+o:String(o));
      b.onclick=()=>{e.pitch=clamp(o*12+(e.pitch-12*Math.round(e.pitch/12)),-36,36);dirty();fillSBody(l,$('#sbody'));auditionNote(l,60,100);};orow.append(b);}
    body.append(orow);
  }
  const sl=el('div','card');sl.style.marginTop='10px';
  if(k==='wave'){
    sl.append(mkSlider('Swarm',0,1,e.swarm,v=>{e.swarm=v;dirty();},{fmt:v=>Math.round(v*100)+'%',mod:'spread'}),
      mkSlider('Semitones',-36,36,e.pitch,v=>{e.pitch=v;dirty();},{step:1,fmt:v=>(v>0?'+':'')+v+' st',mod:'wpitch'}),
      mkSlider('Fine',-1,1,e.fine,v=>{e.fine=v;dirty();},{fmt:v=>Math.round(v*100)+' ct'}));
  }else if(k==='metal')sl.append(mkSlider('Semitones',-36,36,e.pitch,v=>{e.pitch=v;dirty();},{step:1,fmt:v=>(v>0?'+':'')+v+' st'}));
  else if(k==='noise'||k==='sub')sl.append(el('div',null,'<span style="color:var(--dim);font-size:12px">Use the bars on the right to set level, and the corner controls for character.</span>'));
  if(sl.children.length)body.append(sl);
  redraw();requestAnimationFrame(redraw);
}
function drawHex(cv,l,k){
  const r=cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1),W=Math.round((r.width||160)*dpr),H=Math.round((r.height||150)*dpr);
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
  const x=cv.getContext('2d'),e=l.patch.eng[k],col=getComputedStyle(cv).getPropertyValue('--c').trim()||l.color;
  x.clearRect(0,0,W,H);const cx=W/2,cy=H/2,R=Math.min(W,H*1.05)/2-4;
  const hexP=(r)=>{x.beginPath();for(let i=0;i<6;i++){const a=Math.PI/3*i+Math.PI/6;x[i?'lineTo':'moveTo'](cx+r*Math.cos(a),cy+r*Math.sin(a));}x.closePath();};
  // bevelled steel frame, dark core, red neon edge
  hexP(R);x.fillStyle='#16181d';x.fill();x.lineWidth=5*dpr;x.strokeStyle='#4a4d55';x.stroke();
  hexP(R-5*dpr);const bg=x.createRadialGradient(cx,cy,2,cx,cy,R);bg.addColorStop(0,'#3a0a12');bg.addColorStop(.7,'#12060a');bg.addColorStop(1,'#050204');x.fillStyle=bg;x.fill();
  x.save();x.shadowColor='#ff2d4a';x.shadowBlur=14*dpr;x.lineWidth=2.2*dpr;x.strokeStyle='#ff3b57';hexP(R-5*dpr);x.stroke();x.restore();
  x.save();x.globalAlpha=.25;x.strokeStyle='#ff6b7a';x.lineWidth=1*dpr;x.beginPath();x.moveTo(cx,cy-R*.8);x.lineTo(cx,cy+R*.8);x.moveTo(cx-R*.7,cy);x.lineTo(cx+R*.7,cy);x.stroke();x.restore();
  const N=160,ys=new Float32Array(N);
  if(k==='wave'){
    const h=waveHarmonics(e.table,e.morph,e.wm,e.wa);
    for(let i=0;i<N;i++){const t=i/N*Math.PI*2;let y=0;for(let n=1;n<h.re.length;n++)y+=h.re[n]*Math.cos(n*t)+h.im[n]*Math.sin(n*t);ys[i]=y;}
  }else for(let i=0;i<N;i++){const t=i/N*Math.PI*2;
    if(k==='sub'){ys[i]=[Math.sin(t),2/Math.PI*Math.asin(Math.sin(t)),Math.sign(Math.sin(t)),1-i/N*2][e.shape|0];}
    else if(k==='metal'){const ra=1+e.ratio*3;ys[i]=e.type===4?Math.sin(Math.sin(t)*(1+e.amt*9)*1.2):e.type===5?(i/N<.1+e.ratio*.8?1:-1):e.type===6?Math.sin(t)*Math.sin(t*(1+e.ratio*14))*e.amt+Math.sin(t)*(1-e.amt):e.type===0?Math.sin(t)*Math.sin(t*ra*2):e.type===1?Math.sin(t+e.amt*3*Math.sin(t*ra*2)):e.type===2?pdCurve(e.amt,e.ratio)[Math.round(i/N*2047)]:Math.sign(Math.sin(t))*Math.sin(t*(2+ra*2));}
    else ys[i]=(Math.sin(i*12.9898)*43758.5453%1)*2-1;}
  let m=0;for(let i=0;i<N;i++)m=Math.max(m,Math.abs(ys[i]));if(m<1e-6)m=1;
  for(const pass of [0,1]){x.save();x.beginPath();x.lineJoin='round';
    if(pass===0){x.lineWidth=4*dpr;x.strokeStyle='#ff2d4a';x.shadowColor='#ff2d4a';x.shadowBlur=12*dpr;}else{x.lineWidth=1.4*dpr;x.strokeStyle='#ffd0d6';}
    for(let i=0;i<N;i++){const px=cx-R*.78+i/(N-1)*R*1.56,py=cy-ys[i]/m*R*.5;x[i?'lineTo':'moveTo'](px,py);}x.stroke();x.restore();}
}
function sliderCard(title,body){const c=el('div','card'),h=el('h3',null,title);c.append(h);body.append(c);return {c,h};}
// ---- modulation: sources, targets, assign circles, MOD tab ----
const MOD_TARGETS={morph:'Wave morph',warp:'Wave warp amount',wlvl:'Wave level',wpitch:'Wave pitch (±4 oct)',spread:'Swarm spread',slvl:'Sub level',aamt:'Adv. synthesis amount',aratio:'Adv. synthesis ratio / reso',alvl:'Adv. synthesis level',nlvl:'Noise level',ntone:'Noise tone',fcut:'Filter cutoff',fres:'Filter resonance',vol:'Volume',spitch:'Sub pitch',xfcut:'FX filter cutoff',xfres:'FX filter resonance',xdisp:'Disperser frequency',xshift:'Frequency shift',xwidth:'Stereo width'};
const MOD_SRC=[['lfo1','LFO 1'],['lfo2','LFO 2'],['lfo3','LFO 3'],['env','Mod envelope'],['vel','Velocity'],['key','Keytrack'],['rand','Random']];
const SRC_NAME=Object.fromEntries(MOD_SRC);
function modDot(dst){
  const l=curLayer(),n=l.patch.mod.slots.filter(s=>s.dst===dst).length,b=el('button','mdot'+(n?' has':''),n?String(n):'');
  b.title='Modulate '+MOD_TARGETS[dst];b.onpointerdown=e=>e.stopPropagation();b.onclick=e=>{e.stopPropagation();modMenu(dst);};return b;
}
function modMenu(dst){
  const l=curLayer(),M=l.patch.mod,w=el('div'),mine=M.slots.filter(s=>s.dst===dst);
  const refresh=()=>{if(UI.tab==='sound')renderSound();};
  if(!mine.length)w.append(Object.assign(el('div'),{textContent:'Nothing modulates this yet. Pick a source to attach:',style:'color:var(--dim);margin-bottom:8px'}));
  for(const s of mine){
    const row=el('div','prow');row.style.flexWrap='wrap';
    const sl=mkSlider(SRC_NAME[s.src],-1,1,s.amt,v=>{s.amt=v;dirty();},{fmt:v=>(v>0?'+':'')+Math.round(v*100)+'%'});sl.style.flex='1';sl.style.minWidth='220px';sl.querySelector('.sn').style.width='96px';
    const rm=el('button','b warn','✕');rm.onclick=()=>{pushHist();M.slots=M.slots.filter(x=>x!==s);dirty();closeModal();refresh();modMenu(dst);};
    row.append(sl,rm);w.append(row);
  }
  w.append(el('div','cat','Add source'));
  const ch=el('div','chips');
  for(const [id,name] of MOD_SRC){if(mine.some(s=>s.src===id)||(dst[0]==='x'&&!/^lfo/.test(id)))continue;
    const b=el('button','b',name);b.onclick=()=>{if(M.slots.length>=12)return toast('12 modulations max');pushHist();M.slots.push({src:id,dst,amt:.5});UI.assign=false;dirty();closeModal();refresh();modMenu(dst);};ch.append(b);}
  w.append(ch);
  const done=el('button','b on','Done');done.style.marginTop='12px';done.onclick=()=>{closeModal();refresh();};w.append(done);
  modal('Modulate · '+MOD_TARGETS[dst],w);
}
// ---- live modulation bars (purple range inside each assigned control) ----
const MODREG=[],MODSCALE={fcut:.4334,wpitch:48/72,spitch:48/72};
function modBind(host,dst,pos0,vertical){const ghost=el('i','mghost'),bar=el('i','mbar');if(vertical){ghost.classList.add('v');bar.classList.add('v');}host.append(ghost,bar);MODREG.push({host,dst,pos0,vertical,ghost,bar});}
function liveAcc(l,dst){const n=Lit.now();for(let i=A.visV.length-1;i>=0;i--){const v=A.visV[i];if(v.lid===l.id&&v.mod&&n>=v.t0-.02&&(v.rel==null||n<v.rel+Math.max(.3,l.patch.amp.r*1.6)+.05))return v.mod[dst]||0;}return null;}
function setRange(e,vert,a,b){const w=Math.max(b-a,.015);e.style.display='block';if(vert){e.style.bottom=(a*100)+'%';e.style.height=(w*100)+'%';}else{e.style.left='calc(8px + (100% - 16px) * '+a+')';e.style.width='calc((100% - 16px) * '+w+')';}}
function modLoop(){
  requestAnimationFrame(modLoop);
  const l=typeof curLayer==='function'?curLayer():null;if(!l||!l.patch||!l.patch.mod||!MODREG.length)return;
  for(let i=MODREG.length-1;i>=0;i--){const r=MODREG[i];if(!r.host.isConnected){MODREG.splice(i,1);continue;}
    const sl=l.patch.mod.slots.filter(s=>s.dst===r.dst);
    if(!sl.length){r.ghost.style.display=r.bar.style.display='none';continue;}
    const sc=MODSCALE[r.dst]||1,p0=clamp(r.pos0(),0,1),ab=sl.reduce((a,s)=>a+Math.abs(s.amt),0)*sc;
    setRange(r.ghost,r.vertical,clamp(p0-ab,0,1),clamp(p0+ab,0,1));
    const la=liveAcc(l,r.dst);
    if(la==null)r.bar.style.display='none';else{const p1=clamp(p0+la*sc,0,1);setRange(r.bar,r.vertical,Math.min(p0,p1),Math.max(p0,p1));}}
}
requestAnimationFrame(modLoop);

function modsPage(l,body){
  const M=l.patch.mod,rps=[],lives=[];
  const shp=(sh,ph)=>{ph=((ph%1)+1)%1;return sh===0?Math.sin(ph*6.2832):sh===1?1-4*Math.abs(ph-.5):sh===2?(ph<.5?1:-1):1-2*ph;};
  const now_=()=>Lit.now(),act=()=>{const n=now_();return A.visV.filter(v=>v.lid===l.id&&n>=v.t0-.02&&(v.rel==null||n<v.rel+Math.max(.3,l.patch.amp.r*1.6)+.05)).slice(-4);};
  const grid=el('div','mgrid'),left=el('div','mcol'),right=el('div','mcol');grid.append(left,right);body.append(grid);
  modShapes(M);
  const shapeEd=(h,o)=>{
    const yT=(y,H)=>H-6-(y-o.y0)/(o.y1-o.y0)*(H-12),xyOf=(p,W,H)=>[6+p[0]*(W-12),yT(p[1],H)];
    const v=viz(h,(x,W,H)=>{const pts=[];gridBG(x,W,H,[.25,.5,.75],[.5]);for(let k=0;k<=160;k++){const xx=k/160;pts.push([6+xx*(W-12),yT(o.at(xx),H)]);}glowLine(x,pts,o.fill?H-6:0);
        o.pts().forEach((p,i)=>{const q=xyOf(p,W,H);dot(x,q[0],q[1],i?5:5.5);});},null,o.live);
    const cv=v.querySelector('canvas');let drag=-1,last={t:0,x:0,y:0};
    const pos=e=>{const r=cv.getBoundingClientRect();return {px:e.clientX-r.left,py:e.clientY-r.top,W:r.width,H:r.height};};
    const near=q=>{let b=-1,bd=20;o.pts().forEach((p,i)=>{const c=xyOf(p,q.W,q.H),d=Math.hypot(c[0]-q.px,c[1]-q.py);if(d<bd){bd=d;b=i;}});return b;};
    const val=q=>({x:clamp((q.px-6)/(q.W-12),0,1),y:clamp(o.y0+(1-(q.py-6)/(q.H-12))*(o.y1-o.y0),o.y0,o.y1)});
    cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);const q=pos(e),i=near(q),now=performance.now(),pts=o.pts();
      const dbl=now-last.t<340&&Math.hypot(q.px-last.x,q.py-last.y)<26;last={t:now,x:q.px,y:q.py};drag=-1;
      if(dbl){last.t=0;
        if(i>0&&pts.length>2){pushHist();pts.splice(i,1);}
        else if(i<0&&pts.length<8){pushHist();const vv=val(q);let k=1;while(k<pts.length&&pts[k][0]<vv.x)k++;pts.splice(k,0,[clamp(vv.x,.01,o.maxX),vv.y]);}
        else{if(i<0)toast('8 points max');return;}
        o.change();v.paint();return;}
      drag=i;});
    cv.addEventListener('pointermove',e=>{if(drag<0)return;const q=pos(e),vv=val(q),pts=o.pts(),p=pts[drag];p[1]=vv.y;
      if(drag>0){const lo=pts[drag-1][0]+.002,hi=drag<pts.length-1?pts[drag+1][0]-.002:o.maxX;p[0]=clamp(vv.x,lo,Math.max(lo,hi));}
      o.change();v.paint();});
    const end=()=>{drag=-1;};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
    return v;
  };
  ['lfo1','lfo2','lfo3'].forEach((id,i)=>{
    const L=M[id],card=el('div','card mc'),hd=el('div','mh');
    const ss=el('select');['Sine','Tri','Square','Saw','Custom'].forEach((n,k)=>ss.add(new Option(n,k)));ss.value=L.pre!=null?L.pre:L.shape;
    const rs=el('select');LFO_DIVS.forEach((d,k)=>rs.add(new Option(d[0],k)));rs.value=L.rate;
    const mb=el('button','b mmode');mb.onclick=()=>{L.mode=L.mode===1?0:1;dirty();setMb();v.paint();};
    const setMb=()=>{mb.textContent=L.mode===1?'1×':'∞';mb.title=L.mode===1?'One-shot: runs once per note':'Continuous: loops while the note is held';mb.classList.toggle('on',L.mode===1);};
    hd.append(el('b',null,'LFO'+(i+1)),ss,rs,mb);
    const v=shapeEd(50,{y0:-1,y1:1,maxX:.995,pts:()=>L.pts,at:x=>lfoAt(L,x),change:()=>{L.pre=4;ss.value=4;dirty();},
      live:(x,W,H)=>{for(const vv of act()){const rawp=((now_()-vv.t0)*(P.bpm/60))/LFO_DIVS[L.rate][1],fr=L.mode===1?Math.min(.999,rawp):rawp%1,px=6+fr*(W-12),py=H-6-(lfoAt(L,fr)+1)/2*(H-12);
        x.save();x.strokeStyle='rgba(255,255,255,.45)';x.beginPath();x.moveTo(px,0);x.lineTo(px,H);x.stroke();x.restore();dot(x,px,py,4);}}});
    setMb();
    ss.onchange=()=>{const k=+ss.value;if(k<4){const pr=LFO_PRE[k];L.pts=pr.pts.map(p=>p.slice());L.sm=pr.sm;L.shape=k;L.pre=k;dirty();v.paint();}};
    rs.onchange=()=>{L.rate=+rs.value;dirty();v.paint();};
    lives.push(v);rps.push(v.paint);card.append(hd,v);left.append(card);
  });
  const E=M.env,ec=el('div','card mc'),eh=el('div','mh');
  const ls=el('select');[[.1,'100ms'],[.2,'200ms'],[.4,'400ms'],[.8,'800ms'],[1.5,'1.5s'],[3,'3s']].forEach(([vv,n])=>ls.add(new Option(n,vv)));
  const closest=[.1,.2,.4,.8,1.5,3].reduce((a,b)=>Math.abs(b-E.len)<Math.abs(a-E.len)?b:a);ls.value=closest;E.len=closest===E.len?E.len:E.len;
  const emb=el('button','b mmode');emb.onclick=()=>{E.mode=E.mode===0?1:0;dirty();setEmb();ev.paint();};
  const setEmb=()=>{emb.textContent=E.mode===0?'∞':'1×';emb.title=E.mode===0?'Looping envelope':'One-shot: runs once per note';emb.classList.toggle('on',E.mode!==0);};
  eh.append(el('b',null,'Mod env'),ls,emb);
  const ev=shapeEd(50,{y0:0,y1:1,maxX:1,fill:1,pts:()=>E.pts,at:x=>modEnvAt(E,x*E.len),change:()=>{dirty();},
    live:(x,W,H)=>{for(const vv of act()){const raw=(now_()-vv.t0)/E.len,fr=E.mode===0?raw%1:clamp(raw,0,1),px=6+fr*(W-12),py=H-6-modEnvAt(E,fr*E.len)*(H-12);
      x.save();x.strokeStyle='rgba(255,255,255,.45)';x.beginPath();x.moveTo(px,0);x.lineTo(px,H);x.stroke();x.restore();dot(x,px,py,4);}}});
  ls.onchange=()=>{E.len=+ls.value;dirty();ev.paint();};setEmb();
  ec.append(eh,ev);left.append(ec);rps.push(ev.paint);lives.push(ev);
  // ---- right: every modulation ----
  const lc=el('div','card mc'),lh=el('div','mh');lh.append(el('b',null,'Modulations'));
  const addb=el('button','b on','＋');addb.style.cssText='min-width:30px;height:28px;padding:0 8px;margin-left:auto';lh.append(addb);lc.append(lh);right.append(lc);
  addb.onclick=()=>{
    const w=el('div'),ss=el('select'),ts=el('select');ss.style.width=ts.style.width='100%';ts.style.marginTop='8px';
    MOD_SRC.forEach(([id,n])=>ss.add(new Option(n,id)));Object.keys(MOD_TARGETS).forEach(k=>ts.add(new Option(MOD_TARGETS[k],k)));
    const ok=el('button','b on','Add');ok.style.marginTop='12px';ok.onclick=()=>{if(ts.value[0]==='x'&&!/^lfo/.test(ss.value)){closeModal();return toast('Effects can only be modulated by LFOs');}if(M.slots.some(s=>s.src===ss.value&&s.dst===ts.value)){closeModal();return toast('Already assigned');}
      if(M.slots.length>=12){closeModal();return toast('12 modulations max');}pushHist();M.slots.push({src:ss.value,dst:ts.value,amt:.5});dirty();closeModal();fillSBody(l,$('#sbody'));};
    w.append(el('div','cat','Source'),ss,el('div','cat','Target'),ts,ok);modal('New modulation',w);};
  lc.append(Object.assign(el('div'),{textContent:'Shape LFOs and the envelope: double-tap to add a point (8 max), drag points, double-tap a point to remove it.',style:'color:var(--dim);font-size:11px;line-height:1.4;padding:2px 0 6px'}));
  if(!M.slots.length)lc.append(Object.assign(el('div'),{textContent:'Nothing assigned. Turn on ◎ Assign and tap a circle next to any control, or press ＋.',style:'color:var(--dim);font-size:12px;padding:6px 0;line-height:1.4'}));
  for(const s of M.slots){
    const row=el('div','mrow'),top=el('div','mt');
    top.append(Object.assign(el('span'),{textContent:SRC_NAME[s.src]+' → '+MOD_TARGETS[s.dst]}));
    const rm=el('button',null,'✕');rm.onclick=()=>{pushHist();M.slots=M.slots.filter(x=>x!==s);dirty();fillSBody(l,$('#sbody'));};top.append(rm);
    const sl=mkSlider('',-1,1,s.amt,v=>{s.amt=v;dirty();},{fmt:v=>(v>0?'+':'')+Math.round(v*100)+'%'});
    row.append(top,sl);lc.append(row);
  }
  requestAnimationFrame(()=>rps.forEach(f=>f()));
  if(UI._liveRaf2)cancelAnimationFrame(UI._liveRaf2);let was=false;
  const tick=()=>{if(!body.isConnected||UI.tab!=='sound'||UI.sp!=='mods'){UI._liveRaf2=0;return;}const on=act().length>0;if(on||was)lives.forEach(v=>v.paint());was=on;UI._liveRaf2=requestAnimationFrame(tick);};
  UI._liveRaf2=requestAnimationFrame(tick);
}
// ---- interactive red visuals ----
const RED='#ff3b57',RED2='#ff7a5c';
function viz(h,draw,drag,live){
  const w=el('div','viz'),cv=el('canvas');w.append(cv);w.style.height=h+'px';
  const paint=()=>{const r=cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1),W=Math.max(10,Math.round(r.width)),H=Math.round(r.height);if(!r.width)return;
    if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}
    const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);draw(x,W,H);if(live)live(x,W,H);};
  w.paint=paint;w.hasLive=!!live;
  if(drag){
    let on=false;const pos=e=>{const r=cv.getBoundingClientRect();return [clamp((e.clientX-r.left)/r.width,0,1),clamp((e.clientY-r.top)/r.height,0,1),r.width,r.height];};
    cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);on=true;const p=pos(e);drag(p[0],p[1],'down',p[2],p[3]);paint();});
    cv.addEventListener('pointermove',e=>{if(!on)return;const p=pos(e);drag(p[0],p[1],'move',p[2],p[3]);paint();});
    const end=()=>{on=false;};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  }
  new ResizeObserver(()=>paint()).observe(w);
  return w;
}
function glowLine(x,pts,fill){
  if(fill){const g=x.createLinearGradient(0,0,0,fill);g.addColorStop(0,'rgba(255,59,87,.45)');g.addColorStop(1,'rgba(255,59,87,0)');x.fillStyle=g;x.beginPath();pts.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0],p[1]));x.lineTo(pts[pts.length-1][0],fill);x.lineTo(pts[0][0],fill);x.closePath();x.fill();}
  x.save();x.shadowColor=RED;x.shadowBlur=10;x.strokeStyle=RED;x.lineWidth=2.5;x.lineJoin='round';x.beginPath();pts.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0],p[1]));x.stroke();x.restore();
}
function dot(x,px,py,r){x.save();x.shadowColor=RED;x.shadowBlur=12;x.fillStyle='#fff';x.beginPath();x.arc(px,py,r||6,0,7);x.fill();x.strokeStyle=RED;x.lineWidth=3;x.stroke();x.restore();}
function gridBG(x,W,H,vx,hy){x.strokeStyle='rgba(255,255,255,.07)';x.lineWidth=1;x.beginPath();(vx||[]).forEach(v=>{x.moveTo(Math.round(v*W)+.5,0);x.lineTo(Math.round(v*W)+.5,H);});(hy||[]).forEach(v=>{x.moveTo(0,Math.round(v*H)+.5);x.lineTo(W,Math.round(v*H)+.5);});x.stroke();}
function biqMag(type,fc,Q,f){
  const fs=44100,w0=2*Math.PI*clamp(fc,10,20000)/fs,cw=Math.cos(w0),sw=Math.sin(w0),al=sw/(2*Q);let b0,b1,b2;
  if(type===0){b0=(1-cw)/2;b1=1-cw;b2=b0;}else if(type===1){b0=(1+cw)/2;b1=-(1+cw);b2=b0;}else if(type===2){b0=al;b1=0;b2=-al;}else{b0=1;b1=-2*cw;b2=1;}
  const a0=1+al,a1=-2*cw,a2=1-al,w=2*Math.PI*f/fs,c1=Math.cos(w),s1=Math.sin(w),c2=Math.cos(2*w),s2=Math.sin(2*w);
  const nr=b0+b1*c1+b2*c2,ni=-(b1*s1+b2*s2),dr=a0+a1*c1+a2*c2,di=-(a1*s1+a2*s2);
  return Math.sqrt((nr*nr+ni*ni)/(dr*dr+di*di));
}
const fQ=F=>F.type<2?Math.pow(10,F.res/20):Math.max(.7,F.res);
function modPage(l,body){
  const p=l.patch,F=p.filt,Am=p.amp,Lf=p.lfo,G=p.glob,rps=[],syncs=[],lives=[],rp=()=>{rps.forEach(f=>f());syncs.forEach(f=>f());},ch=()=>{dirty();rp();};
  const sl=(c,lab,min,max,get,set,o)=>{const w=mkSlider(lab,min,max,get(),v=>{set(v);ch();},o);syncs.push(()=>w.setVal(get()));c.append(w);};
  const add=v=>{rps.push(v.paint);if(v.hasLive)lives.push(v);return v;};
  const now_=()=>Lit.now(),act=()=>{const n=now_();return A.visV.filter(v=>v.lid===l.id&&n>=v.t0-.02&&(v.rel==null||n<v.rel+Math.max(.3,Am.r*1.6)+.05)).slice(-4);};
  // ---- FILTER ----
  const fc=sliderCard('Filter',body);
  fc.c.append(stepBtns(['Low pass','High pass','Band','Notch'],()=>F.type,v=>{F.type=v;ch();}));
  const fx2=f=>Math.log(f/20)/Math.log(1000);
  fc.c.append(add(viz(150,(x,W,H)=>{
    gridBG(x,W,H,[100,1000,10000].map(fx2),[.5]);x.fillStyle='rgba(255,255,255,.35)';x.font='10px system-ui';[[100,'100'],[1000,'1k'],[10000,'10k']].forEach(([f,t])=>x.fillText(t,fx2(f)*W+3,H-4));
    const pts=[],Q=fQ(F);for(let i=0;i<=120;i++){const f=20*Math.pow(1000,i/120),db=20*Math.log10(Math.max(1e-4,biqMag(F.type,F.cut,Q,f)));pts.push([i/120*W,H-8-clamp((db+40)/64,0,1)*(H-16)]);}
    glowLine(x,pts,H);const cf=biqMag(F.type,F.cut,Q,F.cut),cy=H-8-clamp((20*Math.log10(Math.max(1e-4,cf))+40)/64,0,1)*(H-16);dot(x,fx2(F.cut)*W,cy);
  },(fx,fy,ph)=>{F.cut=clamp(20*Math.pow(1000,fx),30,18000);F.res=clamp((.78-fy)/.66*20,0,20);dirty();rp();},(x,W,H)=>{
    const fe=F.envOn===0?0:F.env,Q=fQ(F);
    for(const v of act()){
      if(v.mod&&(v.mod.fcut||v.mod.fres)){const mc=clamp(F.cut*Math.pow(2,(v.mod.fcut||0)*4),30,19000),mq=fQ({...F,res:clamp(F.res+(v.mod.fres||0)*20,0,40)}),pp=[];for(let i=0;i<=120;i++){const f=20*Math.pow(1000,i/120),db=20*Math.log10(Math.max(1e-4,biqMag(F.type,mc,mq,f)));pp.push([i/120*W,H-8-clamp((db+40)/64,0,1)*(H-16)]);}x.save();x.strokeStyle='rgba(190,120,255,.9)';x.lineWidth=2;x.shadowColor='#a24bff';x.shadowBlur=8;x.beginPath();pp.forEach((q,i)=>x[i?'lineTo':'moveTo'](q[0],q[1]));x.stroke();x.restore();}
const t=now_()-v.t0,peak=F.cut*Math.pow(2,fe*5),sus=F.cut*Math.pow(2,fe*5*F.s);let cut=F.cut;
      if(Math.abs(fe)>.01)cut=t<Math.max(.002,F.a)?F.cut*Math.pow(peak/F.cut,t/Math.max(.002,F.a)):sus+(peak-sus)*Math.exp(-(t-Math.max(.002,F.a))/(F.d/3+.005));
      if(Lf.depth>0&&Lf.target===0)cut*=Math.pow(2,lfoV(t*(P.bpm/60)/LFO_DIVS[Lf.rate][1])*Lf.depth*4800/1200);
      if(v.mod&&v.mod.fcut)cut*=Math.pow(2,v.mod.fcut*4);
      cut=clamp(cut,30,19000);const db=20*Math.log10(Math.max(1e-4,biqMag(F.type,cut,Q,cut)));const px=fx2(cut)*W,py=H-8-clamp((db+40)/64,0,1)*(H-16);
      x.save();x.strokeStyle='rgba(255,255,255,.35)';x.beginPath();x.moveTo(px,0);x.lineTo(px,H);x.stroke();x.restore();dot(x,px,py,5);}})));
  fc.c.append(el('div',null,'<span style="color:var(--dim);font-size:11px">Drag the dot: left/right = cutoff, up/down = resonance</span>'));
  sl(fc.c,'Cutoff',30,18000,()=>F.cut,v=>F.cut=v,{log:true,mod:'fcut',fmt:v=>v>=1000?(v/1000).toFixed(1)+' k':Math.round(v)+' Hz'});
  sl(fc.c,'Resonance',0,20,()=>F.res,v=>F.res=v,{mod:'fres'});
  fc.c.append(toggleBtn('Filter envelope',()=>F.envOn!==0,v=>{F.envOn=v?1:0;ch();}));
  sl(fc.c,'Env amount',-1,1,()=>F.env,v=>F.env=v,{fmt:v=>(v>0?'+':'')+Math.round(v*100)+'%'});
  fc.c.append(el('div',null,'<span style="color:var(--dim);font-size:11px">+ starts open and closes (right → left) · − starts closed and opens (left → right)</span>'));
  sl(fc.c,'Env decay',.02,3,()=>F.d,v=>F.d=v,{log:true,fmt:v=>v.toFixed(2)+' s'});
  // ---- AMP ENVELOPE ----
  const ac=sliderCard('Amp envelope',body);
  const PAD=16,SEGF=.27,HOLD=.15,TMIN=.001;
  const seg=(t,max,W)=>Math.log(clamp(t,TMIN,max)/TMIN)/Math.log(max/TMIN)*SEGF*(W-2*PAD),inv=(dx,max,W)=>TMIN*Math.pow(max/TMIN,clamp(dx/(SEGF*(W-2*PAD)),0,1));
  const envPts=(W,H)=>{const top=PAD,bot=H-PAD,x0=PAD,x1=x0+seg(Am.a,4,W),x2=x1+seg(Am.d,4,W),x3=x2+HOLD*(W-2*PAD),x4=x3+seg(Am.r,5,W),ys=bot-(bot-top)*Am.s;return [[x0,bot],[x1,top],[x2,ys],[x3,ys],[x4,bot]];};
  let hnd=0;
  ac.c.append(add(viz(130,(x,W,H)=>{const pts=envPts(W,H);gridBG(x,W,H,[],[.25,.5,.75]);glowLine(x,pts,H-PAD);[1,2,4].forEach(i=>dot(x,pts[i][0],pts[i][1],5.5));
      x.fillStyle='rgba(255,255,255,.4)';x.font='10px system-ui';[[1,'A'],[2,'D/S'],[4,'R']].forEach(([i,t])=>x.fillText(t,pts[i][0]+8,pts[i][1]-8<12?pts[i][1]+16:pts[i][1]-8));
  },(fx,fy,ph,W,H)=>{const pts=envPts(W,H),px=fx*W,py=fy*H;
    if(ph==='down'){let best=1e9;hnd=1;[1,2,4].forEach(i=>{const d=Math.hypot(pts[i][0]-px,(pts[i][1]-py)*.6);if(d<best){best=d;hnd=i;}});}
    const top=PAD,bot=H-PAD;
    if(hnd===1)Am.a=inv(px-PAD,4,W);
    else if(hnd===2){Am.d=inv(px-pts[1][0],4,W);Am.s=clamp((bot-py)/(bot-top),0,1);}
    else Am.r=inv(px-pts[3][0],5,W);dirty();rp();},(x,W,H)=>{
    const pts=envPts(W,H),n=now_(),top=pts[1][1],bot=pts[0][1],a=Math.max(.002,Am.a),d=Math.max(.01,Am.d);
    for(const v of act()){const t=n-v.t0;let px,py;
      if(v.rel!=null&&n>=v.rel){const f=clamp((n-v.rel)/(Math.max(.01,Am.r)*1.3),0,1);px=pts[3][0]+(pts[4][0]-pts[3][0])*f;py=pts[3][1]+(bot-pts[3][1])*f;}
      else if(t<a){const f=t/a;px=pts[0][0]+(pts[1][0]-pts[0][0])*f;py=bot+(top-bot)*f;}
      else if(t<a+d*3){const f=clamp((t-a)/(d*2),0,1);px=pts[1][0]+(pts[2][0]-pts[1][0])*f;py=top+(pts[2][1]-top)*f;}
      else{const f=clamp((t-a-d*3)/4,0,1);px=pts[2][0]+(pts[3][0]-pts[2][0])*f*.9;py=pts[2][1];}
      x.save();x.strokeStyle='rgba(255,255,255,.4)';x.beginPath();x.moveTo(px,0);x.lineTo(px,H);x.stroke();x.restore();dot(x,px,py,5);}})));
  ac.c.append(el('div',null,'<span style="color:var(--dim);font-size:11px">Drag the dots: A = attack, D/S = decay + sustain level, R = release</span>'));
  sl(ac.c,'Attack',.001,4,()=>Am.a,v=>Am.a=v,{log:true,fmt:v=>v.toFixed(3)+' s'});sl(ac.c,'Decay',.01,4,()=>Am.d,v=>Am.d=v,{log:true,fmt:v=>v.toFixed(2)+' s'});
  sl(ac.c,'Sustain',0,1,()=>Am.s,v=>Am.s=v,{fmt:v=>Math.round(v*100)+'%'});sl(ac.c,'Release',.01,5,()=>Am.r,v=>Am.r=v,{log:true,fmt:v=>v.toFixed(2)+' s'});
  // ---- LFO ----
  const lc=sliderCard('LFO',body);
  lc.c.append(stepBtns(['Cutoff','Volume','Pitch'],()=>Lf.target,v=>{Lf.target=v;ch();}),stepBtns(['Sine','Tri','Square','Saw'],()=>Lf.shape,v=>{Lf.shape=v;ch();}));
  const lfoV=ph=>{ph=((ph%1)+1)%1;return [Math.sin(ph*Math.PI*2),1-4*Math.abs(ph-.5),ph<.5?1:-1,1-2*ph][Lf.shape]||0;};
  lc.c.append(add(viz(120,(x,W,H)=>{
    const cyc=4/LFO_DIVS[Lf.rate][1],mid=H/2,amp=Math.max(.04,Lf.depth)*(H/2-12);gridBG(x,W,H,[.25,.5,.75],[.5]);
    const pts=[];for(let i=0;i<=400;i++){const t=i/400;pts.push([t*W,mid-lfoV(t*cyc)*amp]);}
    x.save();x.globalAlpha=Lf.depth>0?1:.35;glowLine(x,pts);x.restore();
    x.fillStyle='rgba(255,255,255,.55)';x.font='11px system-ui';x.fillText(LFO_DIVS[Lf.rate][0]+'  ·  depth '+Math.round(Lf.depth*100)+'%',8,14);
  },(fx,fy)=>{Lf.rate=clamp(Math.round(fx*(LFO_DIVS.length-1)),0,LFO_DIVS.length-1);Lf.depth=clamp(1-(fy-.08)/.8,0,1);dirty();rp();},(x,W,H)=>{
    const cyc=4/LFO_DIVS[Lf.rate][1],mid=H/2,amp=Math.max(.04,Lf.depth)*(H/2-12);
    for(const v of act()){const t=now_()-v.t0,beats=t*(P.bpm/60),fr=(beats/4)%1,px=fr*W,py=mid-lfoV(fr*cyc)*amp;
      x.save();x.strokeStyle='rgba(255,255,255,.45)';x.beginPath();x.moveTo(px,0);x.lineTo(px,H);x.stroke();x.restore();dot(x,px,py,5);}})));
  lc.c.append(el('div',null,'<span style="color:var(--dim);font-size:11px">Drag: left/right = speed (synced to tempo), up/down = depth</span>'));
  sl(lc.c,'Rate',0,LFO_DIVS.length-1,()=>Lf.rate,v=>Lf.rate=v,{step:1,fmt:v=>LFO_DIVS[v][0]});sl(lc.c,'Depth',0,1,()=>Lf.depth,v=>Lf.depth=v,{fmt:v=>Math.round(v*100)+'%'});
  const gc=sliderCard('Voice',body);
  if(UI.assign){const vr=el('div','sl');vr.append(modDot('vol'),Object.assign(el('span','sn'),{textContent:'Volume'}),Object.assign(el('span'),{textContent:'modulate the voice volume',style:'color:var(--dim);font-size:12px'}));gc.c.append(vr);}
  gc.c.append(toggleBtn('Mono / legato',()=>G.mono,v=>{G.mono=v;dirty();}),mkSlider('Glide',0,.6,G.gl,v=>{G.gl=v;dirty();},{fmt:v=>v.toFixed(2)+' s'}),mkSlider('Octave',-2,2,G.oct,v=>{G.oct=v;dirty();},{step:1,fmt:v=>(v>0?'+':'')+v}));
  requestAnimationFrame(rp);
  if(UI._liveRaf)cancelAnimationFrame(UI._liveRaf);let was=false;
  const tick=()=>{
    if(!body.isConnected||UI.tab!=='sound'||UI.sp!=='mod'){UI._liveRaf=0;return;}
    const on=act().length>0;if(on||was)lives.forEach(v=>v.paint());was=on;UI._liveRaf=requestAnimationFrame(tick);};
  UI._liveRaf=requestAnimationFrame(tick);
}
const DIST_ORDER=[4,0,1,2,3],DIST_NAMES={4:'Saturate',0:'Soft clip',1:'Hard clip',2:'Fold',3:'Crush'};
function fxPage(l,body){
  const F=l.patch.fx,rps=[],syncs=[],rp=()=>{rps.forEach(f=>f());syncs.forEach(f=>f());},ap=()=>{applyFx(l);dirty();rp();};
  const add=v=>{rps.push(v.paint);return v;},pc=v=>Math.round(v*100)+'%';
  const mk=(title,f,fill)=>{const {c,h}=sliderCard(title,body);h.append(el('span','grow'),toggleBtn('On',()=>f.on,v=>{f.on=v;ap();}));fill(c);};
  const S=(c,lab,min,max,get,set,o)=>{const w=mkSlider(lab,min,max,get(),v=>{set(v);ap();},o);syncs.push(()=>w.setVal(get()));c.append(w);};
  mk('Distortion / Saturation',F.dist,c=>{
    const d=F.dist,r=el('div','chips');DIST_ORDER.forEach(t=>{const b=el('button','b'+(d.type===t?' on':''),DIST_NAMES[t]);b.onclick=()=>{d.type=t;[...r.children].forEach(x=>x.classList.toggle('on',x===b));ap();};r.append(b);});c.append(r);
    c.append(add(viz(120,(x,W,H)=>{gridBG(x,W,H,[.5],[.5]);x.strokeStyle='rgba(255,255,255,.18)';x.beginPath();x.moveTo(0,H);x.lineTo(W,0);x.stroke();
      const cv=distCurve(d.type,d.drive),pts=[];for(let i=0;i<=160;i++){const k=Math.round(i/160*2047);pts.push([i/160*W,H/2-cv[k]*(H/2-6)]);}glowLine(x,pts);
      x.fillStyle='rgba(255,255,255,.5)';x.font='11px system-ui';x.fillText('drive '+pc(d.drive)+' · mix '+pc(d.mix),8,14);},
      (fx,fy)=>{d.mix=clamp(fx,0,1);d.drive=clamp(1-(fy-.05)/.9,0,1);ap();})));
    S(c,'Drive',0,1,()=>d.drive,v=>d.drive=v,{fmt:pc});S(c,'Mix',0,1,()=>d.mix,v=>d.mix=v,{fmt:pc});});
  ensureFx(F);
  const FTY=['Low pass','High pass','Band pass','Notch','Low shelf','High shelf','Peak','Phaser','Comb','Formant'];
  const fmag=(d,f)=>{const ty=d.type|0,cut=d.cut,q=Math.max(.7,d.res);
    if(ty<4)return biqMag(ty,cut,ty<2?Math.max(.5,d.res):q,f);
    if(ty===4)return 1+(Math.pow(10,(d.res*1.6-8)/20)-1)/(1+Math.pow(f/cut,4));
    if(ty===5)return 1+(Math.pow(10,(d.res*1.6-8)/20)-1)/(1+Math.pow(cut/f,4));
    if(ty===6)return 1+(Math.pow(10,(d.res*1.6-8)/20)-1)*Math.exp(-Math.pow(Math.log2(f/cut),2)*2);
    if(ty===7)return Math.abs(Math.cos(Math.log2(f/cut)*4))*.8+.2;
    if(ty===8){const g=clamp(d.res/12,.1,.95);return Math.sqrt(1+g*g+2*g*Math.cos(2*Math.PI*f/Math.max(30,cut)));}
    const vp=clamp(Math.log(cut/30)/Math.log(600),0,1)*4,vi=Math.min(3,Math.floor(vp)),vf=vp-vi;let s=.12;for(let k=0;k<3;k++){const fc=VOWELS[vi][k]*(1-vf)+VOWELS[vi+1][k]*vf;s+=Math.exp(-Math.pow(Math.log2(f/fc),2)*(6+d.res*.5));}return s;};
  mk('Filter',F.filt,c=>{const d=F.filt,sel=el('select');sel.style.cssText='width:100%;height:36px;margin-bottom:6px';FTY.forEach((n,i)=>sel.add(new Option(n,i)));sel.value=d.type;sel.onchange=()=>{d.type=+sel.value;ap();};c.append(sel);
    c.append(add(viz(96,(x,W,H)=>{gridBG(x,W,H,[.25,.5,.75],[.25,.5,.75]);const pts=[];for(let i=0;i<=200;i++){const f=20*Math.pow(1000,i/200),db=20*Math.log10(Math.max(1e-4,fmag(d,f)));pts.push([i/200*W,H-8-clamp((db+30)/54,0,1)*(H-16)]);}glowLine(x,pts);},
      (fx,fy)=>{d.cut=clamp(30*Math.pow(600,fx),30,18000);d.res=clamp((1-fy)*14,0,20);ap();})));
    S(c,'Cutoff',30,18000,()=>d.cut,v=>d.cut=v,{log:true,mod:'xfcut',fmt:v=>v>=1000?(v/1000).toFixed(1)+' k':Math.round(v)+' Hz'});S(c,'Resonance',0,20,()=>d.res,v=>d.res=v,{mod:'xfres',fmt:v=>v.toFixed(1)});S(c,'Mix',0,1,()=>d.mix,v=>d.mix=v,{fmt:pc});});
  mk('Phase disperser · 32 all-pass',F.disp,c=>{const d=F.disp;
    c.append(add(viz(80,(x,W,H)=>{gridBG(x,W,H,[],[.5]);for(let i=0;i<32;i++){const fq=clamp(d.freq*Math.pow(2,(i/31-.5)*2*(.4+d.spread*3)),30,18000),px=Math.log(fq/20)/Math.log(1000)*W,h=(.25+Math.min(1,(.35+d.amt*5)/6)*.7)*(H-14);
        x.save();x.strokeStyle='rgba(255,59,87,.85)';x.shadowColor='#ff3b57';x.shadowBlur=6;x.lineWidth=2;x.beginPath();x.moveTo(px,H-6);x.lineTo(px,H-6-h*(0.55+.45*Math.sin(i*1.7)));x.stroke();x.restore();}},
      (fx,fy)=>{d.freq=clamp(40*Math.pow(200,fx),40,8000);d.amt=clamp(1-fy,0,1);ap();})));
    S(c,'Amount',0,1,()=>d.amt,v=>d.amt=v,{fmt:pc});S(c,'Frequency',40,8000,()=>d.freq,v=>d.freq=v,{log:true,mod:'xdisp',fmt:v=>Math.round(v)+' Hz'});S(c,'Spread',0,1,()=>d.spread,v=>d.spread=v,{fmt:pc});S(c,'Mix',0,1,()=>d.mix,v=>d.mix=v,{fmt:pc});});
  mk('Frequency shifter',F.fshift,c=>{const d=F.fshift;
    const bt=el('div','chips');[['Low','lo'],['Mid','mid'],['High','hi']].forEach(([n,k])=>bt.append(toggleBtn(n,()=>d[k],v=>{d[k]=v;ap();})));c.append(bt);
    c.append(add(viz(76,(x,W,H)=>{const bands=[[0,.3,'lo'],[.3,.7,'mid'],[.7,1,'hi']],sh=clamp(d.hz/1000,-1,1)*W*.18;gridBG(x,W,H,[],[]);
      bands.forEach(([a,b,k])=>{x.save();x.globalAlpha=.25;x.fillStyle='#fff';for(let i=0;i<9;i++){const px=(a+(b-a)*(i+.5)/9)*W,hh=(H-20)*(.45+.4*Math.sin(i*2.1+a*9));x.fillRect(px-2,H-8-hh,4,hh);}x.restore();
        if(d[k]){x.save();x.fillStyle='#ff3b57';x.shadowColor='#ff3b57';x.shadowBlur=8;for(let i=0;i<9;i++){const px=(a+(b-a)*(i+.5)/9)*W+sh,hh=(H-20)*(.45+.4*Math.sin(i*2.1+a*9));x.fillRect(px-2,H-8-hh,4,hh);}x.restore();}});},
      (fx)=>{d.hz=clamp(Math.round((fx*2-1)*1000),-1000,1000);ap();})));
    S(c,'Shift',-1000,1000,()=>d.hz,v=>d.hz=Math.round(v),{mod:'xshift',step:1,fmt:v=>(v>0?'+':'')+Math.round(v)+' Hz'});S(c,'Mix',0,1,()=>d.mix,v=>d.mix=v,{fmt:pc});});
  mk('Chorus',F.chorus,c=>{const d=F.chorus;
    c.append(add(viz(90,(x,W,H)=>{gridBG(x,W,H,[],[.5]);const cyc=1+d.rate*1.5,pts=[],pts2=[];for(let i=0;i<=200;i++){const t=i/200;pts.push([t*W,H/2-Math.sin(t*Math.PI*6)*(H/2-14)]);
      pts2.push([t*W,H/2-Math.sin(t*Math.PI*6+d.depth*2.2*Math.sin(t*Math.PI*2*cyc))*(H/2-14)]);}
      x.save();x.globalAlpha=.3;x.strokeStyle='#fff';x.lineWidth=1.5;x.beginPath();pts.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0],p[1]));x.stroke();x.restore();glowLine(x,pts2);},
      (fx,fy)=>{d.rate=clamp(.1*Math.pow(50,fx),.1,5);d.depth=clamp(1-fy,0,1);ap();})));
    S(c,'Rate',.1,5,()=>d.rate,v=>d.rate=v,{log:true,fmt:v=>v.toFixed(1)+' Hz'});S(c,'Depth',0,1,()=>d.depth,v=>d.depth=v,{fmt:pc});S(c,'Mix',0,1,()=>d.mix,v=>d.mix=v,{fmt:pc});});
  mk('Widener',F.wide,c=>{const d=F.wide;
    c.append(add(viz(80,(x,W,H)=>{gridBG(x,W,H,[],[.5]);const cx=W/2,cy=H/2,sp=(.15+d.width*.8)*W*.4;
      for(const sgn of [-1,1]){const g=x.createRadialGradient(cx+sgn*sp,cy,2,cx+sgn*sp,cy,H*.55);g.addColorStop(0,'rgba(255,59,87,.85)');g.addColorStop(1,'rgba(255,59,87,0)');x.fillStyle=g;x.beginPath();x.arc(cx+sgn*sp,cy,H*.55,0,7);x.fill();}
      x.save();x.globalAlpha=.4*d.depth+.1;x.strokeStyle='#fff';x.beginPath();x.ellipse(cx,cy,sp+H*.3,H*.4,0,0,7);x.stroke();x.restore();dot(x,cx-sp,cy,5);dot(x,cx+sp,cy,5);},
      (fx,fy)=>{d.width=clamp(fx,0,1);d.depth=clamp(1-fy,0,1);ap();})));
    S(c,'Width',0,1,()=>d.width,v=>d.width=v,{mod:'xwidth',fmt:pc});S(c,'Depth',0,1,()=>d.depth,v=>d.depth=v,{fmt:pc});S(c,'Mix',0,1,()=>d.mix,v=>d.mix=v,{fmt:pc});});
  mk('Delay',F.delay,c=>{const d=F.delay;
    c.append(stepBtns(DLY_DIVS.map(x=>x[0]),()=>d.div,v=>{d.div=v;ap();}));
    c.append(add(viz(100,(x,W,H)=>{const bw=Math.max(5,W/40),n=Math.min(14,Math.floor(DLY_DIVS[d.div][1]>0?W/(DLY_DIVS[d.div][1]*W/6):6)+1),sp=DLY_DIVS[d.div][1]*W/6;
      x.fillStyle='rgba(255,255,255,.35)';x.fillRect(8,H-8-(H-20),bw,H-20);
      x.save();x.shadowColor=RED;x.shadowBlur=8;x.fillStyle=RED;for(let i=1;i<14;i++){const px=8+i*sp,lv=d.mix*Math.pow(d.fb,i-1);if(px>W-bw||lv<.02)break;const h=lv*(H-20);x.fillRect(px,H-8-h,bw,h);}x.restore();},
      (fx,fy)=>{d.mix=clamp(fx,0,1);d.fb=clamp((1-fy)*.9,0,.9);ap();})));
    S(c,'Feedback',0,.9,()=>d.fb,v=>d.fb=v,{fmt:pc});S(c,'Mix',0,1,()=>d.mix,v=>d.mix=v,{fmt:pc});});
  mk('Reverb',F.reverb,c=>{const d=F.reverb;
    c.append(stepBtns(['Small','Medium','Large'],()=>d.size,v=>{d.size=v;ap();}));
    c.append(add(viz(90,(x,W,H)=>{const len=(.3+d.size*.3)*W,pts=[];let seed=7;for(let i=0;i<=200;i++){const t=i/200*W;seed=(seed*16807)%2147483647;const rip=.75+.25*(seed/2147483647);const lv=t>len*1.3?0:Math.exp(-t/len*4.2)*rip;pts.push([t,H-6-lv*(.3+d.mix*.7)*(H-14)]);}
      glowLine(x,pts,H-6);},(fx,fy)=>{d.size=clamp(Math.floor(fx*3),0,2);d.mix=clamp(1-fy,0,1);ap();})));
    S(c,'Mix',0,1,()=>d.mix,v=>d.mix=v,{fmt:pc});});
  requestAnimationFrame(rp);
}

// ---- docked keyboard + REC ----
function buildKeyboard(l){
  const w=el('div','skb'),row=el('div','kbrow');
  const om=el('button','b','Oct −'),op=el('button','b','Oct +'),lab=el('span','lab');
  const setLab=()=>{lab.textContent='C'+(KB.oct-1)+' – C'+(KB.oct+(KB.full?2:1));};
  om.onclick=()=>{KB.oct=clamp(KB.oct-1,1,7);setLab();layoutKeys();};op.onclick=()=>{KB.oct=clamp(KB.oct+1,1,7);setLab();layoutKeys();};
  const rec=el('button','b rec','● REC');rec.id='btnRec';rec.onclick=()=>toggleRec();
  const qn=toggleBtn('Quantize',()=>Rec.quant,v=>{Rec.quant=!!v;});
  const fsb=el('button','b fsb','⛶');fsb.title='Full-screen keyboard';
  const pl=el('button','b plf','▶');pl.title='Play / stop';pl.onclick=()=>$('#btnPlay').click();
  const setFull=on=>{KB.full=on;setLab();w.classList.toggle('kfull',on);fsb.textContent=on?'✕ Close':'⛶';fsb.classList.toggle('on',on);layoutKeys();
    try{if(on&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{});else if(!on&&document.fullscreenElement)document.exitFullscreen();}catch(e){}};
  fsb.onclick=()=>setFull(!KB.full);
  row.append(om,lab,op,rec,qn,pl,fsb);setLab();
  const kb=el('div');kb.id='kbd';w.append(row,kb);
  function layoutKeys(){
    kb.innerHTML='';const base=KB.oct*12+12,whites=[],blacks=[];
    for(let i=0;i<=(KB.full?36:24);i++){const p=base+i;(isBlack(p)?blacks:whites).push(p);}
    const wn=whites.length,ww=100/wn;
    whites.forEach((p,i)=>{const k=el('div','k');k.dataset.p=p;if(p%12===0)k.innerHTML='<span>C'+(p/12-1)+'</span>';k.style.left=(i*ww)+'%';k.style.width=ww+'%';k.style.setProperty('--kc',`hsl(${hueOf(p)},80%,60%)`);kb.append(k);});
    blacks.forEach(p=>{const wi=whites.indexOf(p-1);const k=el('div','k blk');k.dataset.p=p;k.style.left=((wi+1)*ww-ww*.3)+'%';k.style.width=ww*.6+'%';k.style.setProperty('--kc',`hsl(${hueOf(p)},85%,58%)`);kb.append(k);});
  }
  if(KB.full)w.classList.add('kfull'),fsb.textContent='✕ Close',fsb.classList.add('on');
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
  const v=startVoice(l,p,t,100);KB.held.set(pid,{p,v,el:k,t0:t,lid:l.id,lit:Lit.add(p,t,t+3600,l.id)});k.classList.add('dn');Rec.down(p,100);
}
function kbUp(pid){
  const h=KB.held.get(pid);if(!h)return;KB.held.delete(pid);
  const t=A.ctx.currentTime;if(h.v)h.v.release(t);if(h.lit)h.lit.e=t;h.el.classList.remove('dn');Rec.up(h.p);
}
// while keys are held, any patch change re-triggers them softly (no attack restart) so tweaks are heard immediately
let liveT=0;
function liveTweak(){
  if(liveT||!KB.held.size||UI.tab!=='sound')return;
  liveT=setTimeout(()=>{liveT=0;const l=curLayer();if(!l||l.type!=='synth'||!A.ctx)return;const t=A.ctx.currentTime+.004;
    for(const h of KB.held.values()){if(!h.v||h.lid!==l.id)continue;const nv=startVoice(l,h.p,t,100,{soft:true,age:t-h.t0});if(nv){const old=h.v;old.kill(t);h.v=nv;}}},70);
}
async function toggleRec(){
  const l=curLayer();if(!l||l.type!=='synth')return;
  if(Rec.armed){Rec.armed=false;Rec.finish();return;}
  const cur=activePat(l);
  if(cur.notes&&cur.notes.length){ // every take lands on its own new track (same sound), so takes stack and play together
    pushHist();const bars=cur.bars||4,base=String(l.name).replace(/ take \d+$/,''),n=P.layers.filter(x=>String(x.name).startsWith(base+' take')).length+2;
    const nl=JSON.parse(JSON.stringify(l));nl.id=uid();nl.name=base+' take '+n;nl.mute=false;nl.solo=false;nl.color=COLORS[P.layers.length%8];
    const np=newPatSynth('Take '+n,bars);nl.patterns=[np];nl.active=np.id;nl.clips=[{id:uid(),pat:np.id,s:0,len:bars*BAR}];
    P.layers.splice(P.layers.indexOf(l)+1,0,nl);Seq.dirty=true;dirty();selectLayer(nl.id);toast('New track "'+nl.name+'" for this take');}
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
    if(P.layers.length>1){const d=el('button','b warn','✕');d.title='Remove layer';d.onclick=()=>removeLayer(l);r.append(d);}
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
    const notes=[],cb=l.type==='synth'?(t,e)=>notes.push({s:t,d:e.d,p:e.p,v:e.v}):(t,e)=>notes.push({s:t,d:e.len>1?e.len*24:12,p:LANES.find(x=>x.id===e.id).gm,v:e.v});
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

// ---- landscape: nav tabs live in the header row; portrait: nav on top under the header ----
(function(){const mq=matchMedia('(max-height:480px)'),tabs=document.getElementById('tabs'),top=document.getElementById('top'),app=document.getElementById('app');
  const place=()=>{if(mq.matches){top.append(tabs);tabs.classList.add('inhead');}else{app.insertBefore(tabs,document.getElementById('layers'));tabs.classList.remove('inhead');}};
  place();mq.addEventListener?mq.addEventListener('change',place):mq.addListener(place);})();
