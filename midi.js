'use strict';
// Minimal Standard MIDI File writer / reader. Ticks are 96 per quarter note.
function vlq(n){n=Math.max(0,Math.round(n));const b=[n&127];while((n>>=7)>0)b.unshift((n&127)|128);return b;}
function bstr(s){return Array.from(new TextEncoder().encode(s));}
function mchunk(id,data){const l=data.length;const o=new Uint8Array(8+l);for(let i=0;i<4;i++)o[i]=id.charCodeAt(i);o[4]=(l>>>24)&255;o[5]=(l>>>16)&255;o[6]=(l>>>8)&255;o[7]=l&255;o.set(data,8);return o;}
// opts: {name,bpm,bars,tracks:[{name,channel,notes:[{s,d,p,v}]}]}
function buildMidi(o){
  const total=o.bars*384;
  const cond=[];const nm=bstr(o.name||'Sketch');
  cond.push(0,0xFF,0x03,...vlq(nm.length),...nm);
  cond.push(0,0xFF,0x58,4,4,2,24,8);
  const us=Math.round(60000000/o.bpm);
  cond.push(0,0xFF,0x51,3,(us>>16)&255,(us>>8)&255,us&255);
  cond.push(...vlq(total),0xFF,0x2F,0);
  const parts=[mchunk('MThd',new Uint8Array([0,1,0,o.tracks.length+1,0,96])),mchunk('MTrk',new Uint8Array(cond))];
  for(const tr of o.tracks){
    const ev=[];const ch=tr.channel&15;
    for(const n of tr.notes){
      const s=Math.max(0,Math.round(n.s)),e=s+Math.max(1,Math.round(n.d));
      const p=Math.max(0,Math.min(127,n.p)),v=Math.max(1,Math.min(127,Math.round(n.v)));
      ev.push({t:s,o:1,b:[0x90|ch,p,v]});ev.push({t:e,o:0,b:[0x80|ch,p,0]});
    }
    ev.sort((a,b)=>a.t-b.t||a.o-b.o);
    const d=[];const tn=bstr(tr.name||'Track');
    d.push(0,0xFF,0x03,...vlq(tn.length),...tn);
    let last=0;
    for(const e of ev){d.push(...vlq(e.t-last),...e.b);last=e.t;}
    d.push(...vlq(Math.max(0,total-last)),0xFF,0x2F,0);
    parts.push(mchunk('MTrk',new Uint8Array(d)));
  }
  let len=0;for(const p of parts)len+=p.length;
  const out=new Uint8Array(len);let q=0;for(const p of parts){out.set(p,q);q+=p.length;}
  return out;
}
function parseMidi(u){
  let p=0;
  const r32=()=>{const v=((u[p]<<24)|(u[p+1]<<16)|(u[p+2]<<8)|u[p+3])>>>0;p+=4;return v;};
  const r16=()=>{const v=(u[p]<<8)|u[p+1];p+=2;return v;};
  if(u.length<14||String.fromCharCode(u[0],u[1],u[2],u[3])!=='MThd')throw new Error('Not a MIDI file');
  p=4;const hl=r32();r16();const nt=r16();const div=r16();p=8+hl;
  if(div&0x8000)throw new Error('SMPTE timing not supported');
  const scale=96/div;let bpm=120,tempoSet=false;const tracks=[];
  while(p+8<=u.length&&tracks.length<nt){
    const id=String.fromCharCode(u[p],u[p+1],u[p+2],u[p+3]);p+=4;const len=r32();const end=Math.min(p+len,u.length);
    if(id!=='MTrk'){p=end;continue;}
    let t=0,run=0,name='';const on=new Map(),notes=[];
    while(p<end){
      let d=0,b;do{b=u[p++];d=(d<<7)|(b&127);}while((b&128)&&p<end);t+=d;
      let st=u[p];
      if(st>=128){p++;if(st<0xF0)run=st;}else st=run;
      if(st===0xFF){
        const type=u[p++];let l=0;do{b=u[p++];l=(l<<7)|(b&127);}while((b&128)&&p<end);
        if(type===3&&!name)name=new TextDecoder().decode(u.subarray(p,p+l));
        if(type===0x51&&l===3&&!tempoSet){bpm=60000000/((u[p]<<16)|(u[p+1]<<8)|u[p+2]);tempoSet=true;}
        p+=l;
      }else if(st===0xF0||st===0xF7){let l=0;do{b=u[p++];l=(l<<7)|(b&127);}while((b&128)&&p<end);p+=l;}
      else{
        const hi=st&0xF0,ch=st&15,n=(hi===0xC0||hi===0xD0)?1:2;
        const a=u[p],c=n===2?u[p+1]:0;p+=n;
        const key=ch*128+a;
        if(hi===0x90&&c>0){if(!on.has(key))on.set(key,[]);on.get(key).push({t,v:c});}
        else if(hi===0x80||(hi===0x90&&c===0)){const arr=on.get(key);if(arr&&arr.length){const q=arr.shift();notes.push({s:Math.round(q.t*scale),d:Math.max(1,Math.round((t-q.t)*scale)),p:a,v:q.v,ch});}}
      }
    }
    p=end;tracks.push({name,notes});
  }
  return {bpm:Math.round(bpm),tracks};
}
