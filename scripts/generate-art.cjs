#!/usr/bin/env node
'use strict';
// Deterministic, dependency-free profile art. Run with --check to verify assets.
function generateArtwork() {
  const themes = {
    dark: {bg:'#0C1020', ink:'#F4F5FF', muted:'#A9B3CE', grid:'#36415F', line:'#788AC5', accent:'#A9BAFF', panel:'#141C34'},
    light:{bg:'#F7F8FC', ink:'#18213C', muted:'#53617F', grid:'#C8D0E3', line:'#677BB8', accent:'#3452D6', panel:'#EDF0FA'}
  };
  const N=7, round=n=>+n.toFixed(3), tau=2*Math.PI;
  const mass=Array.from({length:N+1},(_,i)=>Array(i+1).fill(0));
  const cost=mass.map(row=>row.map(()=>Infinity)), previous=mass.map(row=>row.map(()=>null));
  const edges=[]; mass[0][0]=1; cost[0][0]=0;
  for(let i=0;i<N;i++)for(let j=0;j<=i;j++){
    const p=.5+.12*Math.sin((i+1)*Math.PI/4+j*Math.PI/6);
    for(let d=0;d<2;d++){
      const k=j+d, probability=d?p:1-p, flow=mass[i][j]*probability;
      const target=.5*(i+1)+.7*Math.sin((i+1)*Math.PI/3);
      const c=1+.5*(k-target)**2-.15*Math.log(probability);
      const e={i,j,k,flow,c}; edges.push(e); mass[i+1][k]+=flow;
      if(cost[i][j]+c<cost[i+1][k]){cost[i+1][k]=cost[i][j]+c;previous[i+1][k]=e;}
    }
  }
  const best=cost[N].indexOf(Math.min(...cost[N])), route=[];
  for(let i=N,j=best;i>0;i--){const e=previous[i][j];route.unshift(e);j=e.j;}
  let brute=Infinity, enumerated=0;
  function walk(i,j,c){if(i===N){brute=Math.min(brute,c);enumerated++;return;}for(const e of edges.filter(e=>e.i===i&&e.j===j))walk(i+1,e.k,c+e.c);}
  walk(0,0,0);
  const weights=[0,0,0];mass[N].forEach((p,j)=>weights[j%3]+=p);
  if(mass.some(row=>Math.abs(row.reduce((a,b)=>a+b,0)-1)>1e-12)||Math.abs(weights.reduce((a,b)=>a+b,0)-1)>1e-12||edges.length!==56||enumerated!==128||route.length!==N||Math.abs(brute-cost[N][best])>1e-10)throw Error('Mathematical invariant failed');
  const font='Space Grotesk, DM Sans, Arial, sans-serif';
  const safe=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const svg=(t,w,h,title,desc,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc"><title id="title">${safe(title)}</title><desc id="desc">${safe(desc)}</desc><rect width="${w}" height="${h}" rx="16" fill="${t.bg}"/><rect x=".5" y=".5" width="${w-1}" height="${h-1}" rx="15.5" stroke="${t.grid}" fill="none"/><g font-family="${font}" fill="${t.ink}">${body}</g></svg>\n`;
  const text=(x,y,s,size,fill,extra='')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${safe(s)}</text>`;
  const circle=(x,y,r,fill,stroke='none',extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" ${extra}/>`;
  const path=(d,color,width,opacity=1,extra='')=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" opacity="${opacity}" stroke-linecap="round" ${extra}/>`;
  const polar=(x,y,r,a)=>[round(x+r*Math.cos(a)),round(y+r*Math.sin(a))];
  const point=(i,j)=>i===0?[692,251]:polar(692,251,24+23*i,-Math.PI/2+(j-i/2)*tau/8);
  const arc=(x,y,r,a,b)=>{const p=polar(x,y,r,a),q=polar(x,y,r,b);return `M${p.join(' ')} A${r} ${r} 0 ${b-a>Math.PI?1:0} 1 ${q.join(' ')}`;};
  const edgePath=e=>{const a=point(e.i,e.j),b=point(e.i+1,e.k),mid=(e.i===0?0:24+23*e.i)+11.5;const c=polar(692,251,mid,-Math.PI/2+(e.j-e.i/2)*tau/8),d=polar(692,251,mid,-Math.PI/2+(e.k-(e.i+1)/2)*tau/8);return `M${a.join(' ')} C${c.join(' ')} ${d.join(' ')} ${b.join(' ')}`;};
  function forge(t){
    let s=text(40,43,'01 / THE FORGE OF POSSIBILITY',14,t.muted,'letter-spacing="2" font-weight="600"');
    s+=text(920,43,'COMPUTATIONAL STUDY',12,t.muted,'text-anchor="end" letter-spacing="1.5"');
    s+=path('M40 60H920',t.grid,1);
    s+=text(44,175,'Possible',65,t.ink,'font-weight="700" letter-spacing="-2.5"');
    s+=text(44,244,'futures.',65,t.accent,'font-weight="700" letter-spacing="-2.5"');
    s+=text(47,285,'Structure. Choice. Harmony.',19,t.muted);
    s+=path('M47 319H347',t.grid,1);
    s+=text(47,365,'128',42,t.ink,'font-weight="600" letter-spacing="-1.5"');
    s+=text(201,365,'36',42,t.ink,'font-weight="600" letter-spacing="-1.5"');
    s+=text(48,389,'possible paths',15,t.muted);s+=text(202,389,'states',15,t.muted);
    s+='<g transform="translate(692 251) scale(.79) translate(-692 -251)">';
    // A precise orbital coordinate system, not decorative texture.
    for(let i=1;i<=N;i++)s+=circle(692,251,24+23*i,'none',t.grid,'stroke-width=".8" opacity=".48"');
    for(let j=0;j<8;j++){const a=-Math.PI/2+(j-3.5)*tau/8,p=polar(692,251,208,a);s+=path(`M692 251L${p.join(' ')}`,t.grid,.85,.35);}
    s+=circle(692,251,200,'none',t.grid,'stroke-width="1" opacity=".8"');
    // Terminal mass determines arc length within each equal angular sector.
    mass[N].forEach((p,j)=>{const a=-Math.PI/2+(j-N/2)*tau/8,span=(tau/8)*p/Math.max(...mass[N])*.76;s+=path(arc(692,251,193,a-span/2,a+span/2),t.line,4,.74);});
    // The closed waveform uses the same three terminal probability weights.
    const harmonic=Array.from({length:361},(_,j)=>{const a=tau*j/360,h=weights.reduce((v,w,k)=>v+w*Math.sin(3*(k+1)*a),0);return `${j?'L':'M'}${polar(692,251,208+11*h,a-Math.PI/2).join(' ')}`;}).join('')+'Z';
    s+=path(harmonic,t.line,1.6,.85);
    // Probability flow and the minimum-cost route are computed, not hand placed.
    edges.forEach(e=>{s+=path(edgePath(e),t.line,round(.8+5.5*Math.sqrt(e.flow)),round(.29+.52*Math.sqrt(e.flow)));});
    route.forEach(e=>{s+=path(edgePath(e),t.bg,6.4,1);s+=path(edgePath(e),t.accent,3.1,1);});
    const selected=new Set(route.map(e=>`${e.i+1}:${e.k}`));
    for(let i=1;i<=N;i++)for(let j=0;j<=i;j++){
      const [x,y]=point(i,j),r=round(2+8*Math.sqrt(mass[i][j])),active=selected.has(`${i}:${j}`);
      s+=circle(x,y,r,t.bg,active?t.accent:t.line,`stroke-width="${active?2:1.2}"`);
      if(active)s+=circle(x,y,round(Math.max(1,r-2.4)),t.accent);
    }
    // Minimal pixel seed: an original hammer silhouette.
    s+=circle(692,251,16,t.panel,t.accent,'stroke-width="1.4"');
    const seed=['011110','011110','000100','000100','000100'];
    seed.forEach((row,y)=>[...row].forEach((p,x)=>{if(p==='1')s+=`<rect x="${682+x*3}" y="${243+y*3}" width="2.7" height="2.7" fill="${t.accent}"/>`;}));
    s+='</g>';
    s+=path('M40 438H920',t.grid,1);
    s+=path('M47 466H69',t.accent,3);s+=text(80,471,'Least-cost route',15,t.muted);
    s+=circle(282,466,4,t.bg,t.line,'stroke-width="1.5"');s+=text(295,471,'Probability',15,t.muted);
    s+=text(920,471,'OUTER ORBIT / HARMONICS 1:2:3',13,t.muted,'text-anchor="end" letter-spacing="1"');
    return svg(t,960,492,'Possible futures','An orbital probability lattice grown from a pixel hammer, with 36 states and 128 possible paths. Line width and node size encode probability; the accented route minimises illustrative cost. The outer orbit traces a 1:2:3 harmonic waveform derived from terminal probabilities.',s);
  }
  function confluence(t){
    const points=[[345,89],[345,160],[615,160],[615,231],[345,231],[615,89]];
    const names=['Mathematics','Operations research','Valuation','Entrepreneurship','Technology','Music & storytelling'];
    let s=text(40,40,'02 / CONFLUENCE',14,t.muted,'letter-spacing="2" font-weight="600"');
    s+=text(920,40,'SIX DISCIPLINES',12,t.muted,'text-anchor="end" letter-spacing="1.5"');
    s+=path('M40 55H920',t.grid,1);
    // Cross-column paths weave; same-column links bow inwards.
    const links=[[0,1],[0,2],[0,5],[1,3],[2,3],[4,5],[5,2]];
    links.forEach(([a,b])=>{const [x,y]=points[a],[u,v]=points[b];const bend=x===u?(x<480?425:535):480;const d=`M${x} ${y} C${bend} ${y} ${bend} ${v} ${u} ${v}`;const active=(a===0&&b===5)||(a===1&&b===3)||(a===5&&b===2);s+=path(d,t.bg,7);s+=path(d,active?t.accent:t.line,active?2.8:1.6,active?1:.8);});
    points.forEach(([x,y],i)=>{s+=circle(x,y,8,t.bg,t.line,'stroke-width="1.5"');s+=circle(x,y,3,t.accent);s+=text(x<480?x-22:x+22,y+7,names[i],22,t.ink,`text-anchor="${x<480?'end':'start'}" font-weight="500"`);});
    s+=path('M40 261H920',t.grid,1);
    return svg(t,960,278,'Confluence','Six disciplines connected by seven conceptual relationships: mathematics with operations research, valuation and music; operations research with entrepreneurship; valuation with entrepreneurship; technology with music; and music with valuation.',s);
  }
  const files={};for(const [name,t] of Object.entries(themes)){files[`assets/forge-${name}.svg`]=forge(t);files[`assets/confluence-${name}.svg`]=confluence(t);}
  return {files,diagnostics:{nodes:mass.flat().length,edges:edges.length,paths:enumerated,minimumCost:round(brute),route:route.map(e=>e.k),weights:weights.map(round)}};
}
if(require.main===module){
  const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..'),check=process.argv.includes('--check');
  const {files,diagnostics}=generateArtwork();
  for(const [name,content] of Object.entries(files)){
    const target=path.join(root,name);
    if(check){if(!fs.existsSync(target)||fs.readFileSync(target,'utf8')!==content)throw Error('Artwork differs: '+name);}
    else{fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,content);}
  }
  console.log(JSON.stringify(diagnostics,null,2));console.log(check?'All artwork is reproducible.':'Artwork generated.');
}
module.exports=generateArtwork;
