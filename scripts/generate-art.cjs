#!/usr/bin/env node
"use strict";
// Original deterministic SVG artwork. Node.js standard library only.
function generateArtwork() {
  const themes={
    dark:{bg:"#101D22",ink:"#EDECE1",muted:"#A7C0BC",grid:"#426064",teal:"#7EC1B5",gold:"#F5BC79",soft:"#203B40"},
    light:{bg:"#F7F3E9",ink:"#203B3A",muted:"#456460",grid:"#A9BCB1",teal:"#376F68",gold:"#914B22",soft:"#E1E9DF"}
  };
  const f=n=>Number(n.toFixed(3));
  const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  const font='Space Grotesk, DM Sans, system-ui, sans-serif';
  const mono='ui-monospace, SFMono-Regular, Consolas, monospace';
  function plate(t,w,h,title,desc,body) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="title desc">
<title id="title">${esc(title)}</title><desc id="desc">${esc(desc)}</desc>
<rect width="${w}" height="${h}" rx="10" fill="${t.bg}"/>
<rect x="1" y="1" width="${w-2}" height="${h-2}" rx="9" fill="none" stroke="${t.grid}" stroke-opacity=".55"/>
<g font-family="${font}" fill="${t.ink}">${body}</g>
</svg>\n`;
  }
  const N=7;
  const mass=Array.from({length:N+1},(_,i)=>Array(i+1).fill(0));
  const dist=Array.from({length:N+1},(_,i)=>Array(i+1).fill(Infinity));
  const pred=Array.from({length:N+1},(_,i)=>Array(i+1).fill(null));
  const edges=[];
  mass[0][0]=1;dist[0][0]=0;
  function pos(i,j) {return [f(116+110*i),f(269+46*(j-i/2)-12*Math.sin(i*Math.PI/N))];}
  for(let i=0;i<N;i++)for(let j=0;j<=i;j++){
    const p=.5+.12*Math.sin((i+1)*Math.PI/4+j*Math.PI/6);
    for(let d=0;d<2;d++){
      const k=j+d, probability=d?p:1-p;
      const target=.5*(i+1)+.7*Math.sin((i+1)*Math.PI/3);
      const cost=1+.5*(k-target)**2-.15*Math.log(probability);
      const flow=mass[i][j]*probability;
      mass[i+1][k]+=flow;
      const e={i,j,k,probability,cost,flow};
      edges.push(e);
      if(dist[i][j]+cost<dist[i+1][k]){
        dist[i+1][k]=dist[i][j]+cost;
        pred[i+1][k]=e;
      }
    }
  }
  const best=dist[N].indexOf(Math.min(...dist[N]));
  const route=[];
  for(let i=N,j=best;i>0;i--){const e=pred[i][j];route.unshift(e);j=e.j;}
  // Independently enumerate all 2^7 paths to confirm the shortest path.
  let brute=Infinity, enumerated=0;
  function walk(i,j,cost){if(i===N){brute=Math.min(brute,cost);enumerated++;return;}for(const e of edges.filter(e=>e.i===i&&e.j===j))walk(i+1,e.k,cost+e.cost);}
  walk(0,0,0);
  const errors=[];
  mass.forEach((row,i)=>{if(Math.abs(row.reduce((a,b)=>a+b,0)-1)>1e-12)errors.push("mass at "+i);});
  if(edges.length!==56||route.length!==N||enumerated!==128||Math.abs(brute-dist[N][best])>1e-10)errors.push("shortest path");
  const weights=[0,0,0];
  mass[N].forEach((p,j)=>weights[j%3]+=p);
  if(Math.abs(weights.reduce((a,b)=>a+b,0)-1)>1e-12)errors.push("harmonic weights");
  if(errors.length)throw Error(errors.join(", "));
  const routeNodes=new Set(["0:0",...route.map(e=>`${e.i+1}:${e.k}`)]);
  const curve=e=>{const [x,y]=pos(e.i,e.j),[u,v]=pos(e.i+1,e.k),dx=u-x;return `M${x} ${y}C${f(x+.43*dx)} ${y} ${f(u-.43*dx)} ${v} ${u} ${v}`;};
  function forge(t){
    let s=`<text x="34" y="37" font-size="16" font-weight="600" letter-spacing="2.8">THE FORGE OF POSSIBILITY</text>
<text x="966" y="37" text-anchor="end" font-family="${mono}" fill="${t.muted}" font-size="13">PLATE 01</text>
<path d="M34 54H966" stroke="${t.grid}" stroke-opacity=".65"/>
<defs><clipPath id="field"><rect x="32" y="70" width="936" height="378"/></clipPath></defs>
<g clip-path="url(#field)">`;
    // Wavefronts share the origin of the branching lattice.
    for(let r=110;r<=880;r+=110)s+=`<circle cx="116" cy="269" r="${r}" fill="none" stroke="${t.grid}" stroke-width=".8" stroke-opacity=".32" stroke-dasharray="2 7"/>`;
    for(let i=1;i<=N;i++){
      const [x]=pos(i,0);
      s+=`<path d="M${x} 80V445" stroke="${t.grid}" stroke-width=".8" stroke-opacity=".2"/>`;
    }
    // Each edge width encodes transported probability mass.
    for(const e of edges)s+=`<path d="${curve(e)}" fill="none" stroke="${t.teal}" stroke-opacity="${f(.24+.44*Math.sqrt(e.flow))}" stroke-width="${f(.85+9*Math.sqrt(e.flow))}" stroke-linecap="round"/>`;
    for(const e of route)s+=`<path d="${curve(e)}" fill="none" stroke="${t.bg}" stroke-width="7" stroke-linecap="round"/><path d="${curve(e)}" fill="none" stroke="${t.gold}" stroke-width="3.2" stroke-linecap="round"/>`;
    for(let i=1;i<=N;i++)for(let j=0;j<=i;j++){
      const [x,y]=pos(i,j),r=f(2.4+14*Math.sqrt(mass[i][j])),on=routeNodes.has(`${i}:${j}`);
      s+=`<circle cx="${x}" cy="${y}" r="${f(r+4)}" fill="none" stroke="${on?t.gold:t.teal}" stroke-opacity=".18"/><circle cx="${x}" cy="${y}" r="${r}" fill="${t.bg}" stroke="${on?t.gold:t.teal}" stroke-width="${on?2.3:1.25}"/><circle cx="${x}" cy="${y}" r="${on?2.3:1.6}" fill="${on?t.gold:t.teal}"/>`;
    }
    s+="</g>";
    // An original pixel hammer, not a reproduction of the user's avatar.
    s+=`<circle cx="116" cy="269" r="27" fill="${t.bg}" stroke="${t.gold}" stroke-width="1.8"/><circle cx="116" cy="269" r="34" fill="none" stroke="${t.gold}" stroke-opacity=".4" stroke-dasharray="2 5"/>`;
    const seed=["0000000","0111100","0111100","0001000","0001000","0001000","0000000"];
    for(let y=0;y<7;y++)for(let x=0;x<7;x++)if(seed[y][x]==="1")s+=`<rect x="${102+x*4}" y="${255+y*4}" width="3.5" height="3.5" fill="${t.gold}"/>`;
    s+=`<text x="116" y="318" text-anchor="middle" font-family="${mono}" font-size="12" fill="${t.muted}" letter-spacing="1.1">SEED</text>
<text x="116" y="85" text-anchor="middle" font-family="${mono}" font-size="12" fill="${t.muted}">0</text>`;
    for(let i=1;i<=N;i++){const [x]=pos(i,0);s+=`<text x="${x}" y="85" text-anchor="middle" font-family="${mono}" font-size="12" fill="${t.muted}">${i}</text>`;}
    for(let j=0;j<=N;j++){const [x,y]=pos(N,j);s+=`<text x="${x+26}" y="${y+4}" font-size="12" font-family="${mono}" fill="${j===best?t.gold:t.muted}">${(100*mass[N][j]).toFixed(1)}%</text>`;}
    s+=`<path d="M34 452H966" stroke="${t.grid}" stroke-opacity=".65"/>
<text x="35" y="474" font-family="${mono}" font-size="12" fill="${t.muted}" letter-spacing=".8">HARMONIC TRACE / 1 : 2 : 3</text>
<text x="966" y="474" text-anchor="end" font-family="${mono}" font-size="12" fill="${t.muted}">OUTCOME MASS AS AMPLITUDE</text>
<path d="M35 520H965" stroke="${t.grid}" stroke-dasharray="2 6" stroke-opacity=".7"/>`;
    const wave=(which)=>Array.from({length:361},(_,k)=>{
      const u=k/360, phase=2*Math.PI*3*u;
      const v=which===-1?weights.reduce((acc,a,j)=>acc+a*Math.sin((j+1)*phase),0):weights[which]*Math.sin((which+1)*phase);
      return `${k?"L":"M"}${f(35+930*u)} ${f(520-40*v)}`;
    }).join("");
    for(let j=0;j<3;j++)s+=`<path d="${wave(j)}" stroke="${t.teal}" stroke-opacity="${.35+j*.12}" stroke-width=".9" fill="none"/>`;
    s+=`<path d="${wave(-1)}" stroke="${t.gold}" stroke-width="2" fill="none"/>
<path d="M35 566h20" stroke="${t.gold}" stroke-width="3" stroke-linecap="round"/><text x="64" y="570" font-size="13" fill="${t.ink}">least-cost route</text>
<circle cx="277" cy="565" r="5" stroke="${t.teal}" fill="none"/><text x="290" y="570" font-size="13" fill="${t.ink}">probability mass</text>
<text x="966" y="570" text-anchor="end" font-family="${mono}" font-size="11" fill="${t.muted}">A MODEL, NOT A FORECAST</text>`;
    return plate(t,1000,590,"The Forge of Possibility","A pixel hammer at the origin seeds a seven-step recombining probability lattice. Gold marks the computed minimum-cost route. Node and edge sizes encode probability mass. The lower waveform combines three harmonics weighted by terminal probabilities.",s);
  }
  function confluence(t){
    const labels=["Mathematics","Operations research","Valuation","Entrepreneurship","Technology","Music & storytelling"];
    const cx=500,cy=209,r=132;
    const points=labels.map((_,i)=>[f(cx+r*Math.cos(-Math.PI/2+i*Math.PI/3)),f(cy+r*Math.sin(-Math.PI/2+i*Math.PI/3))]);
    let s=`<text x="34" y="35" font-size="15" font-weight="600" letter-spacing="2.5">CONFLUENCE</text><text x="966" y="35" text-anchor="end" font-family="${mono}" font-size="13" fill="${t.muted}">PLATE 02</text><path d="M34 50H966" stroke="${t.grid}" stroke-opacity=".65"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${t.grid}" stroke-dasharray="2 7" stroke-width="1.2"/>`;
    // Seven deliberately selected relationships; exact meanings are in the README.
    const links=[[0,1],[0,2],[0,5],[1,3],[2,3],[4,5],[5,2]];
    for(const [a,b] of links){
      const [x,y]=points[a],[u,v]=points[b];
      const isGold=(a===0&&b===5)||(a===1&&b===3)||(a===5&&b===2);
      s+=`<path d="M${x} ${y} Q${cx} ${cy} ${u} ${v}" fill="none" stroke="${isGold?t.gold:t.teal}" stroke-opacity="${isGold?.83:.63}" stroke-width="${isGold?2:1.5}"/>`;
    }
    for(let i=0;i<6;i++){
      const [x,y]=points[i];
      s+=`<circle cx="${x}" cy="${y}" r="11" fill="${t.bg}" stroke="${t.teal}" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="3" fill="${t.gold}"/>`;
      // Place labels clear of chords, maintaining room for long names.
      let lx=x,ly=y+5,anchor="middle";
      if(i===0){lx=x+20;ly=y+5;anchor="start";}
      else if(i===3){ly=y+32;}
      else if(i===1||i===2){lx=x+23;anchor="start";}
      else {lx=x-23;anchor="end";}
      s+=`<text x="${lx}" y="${ly}" font-size="19" font-weight="500" text-anchor="${anchor}">${esc(labels[i])}</text>`;
    }
    s+=`<text x="34" y="398" font-family="${mono}" font-size="12" fill="${t.muted}" letter-spacing="1.2">SIX DISCIPLINES / SEVEN CONNECTIONS</text><text x="966" y="398" text-anchor="end" font-family="${mono}" font-size="12" fill="${t.muted}">ONE FIELD OF POSSIBILITY</text>`;
    return plate(t,1000,420,"Confluence","Six interests form a chord diagram: mathematics, operations research, valuation, entrepreneurship, technology, and music and storytelling. Seven connections are described in the accompanying text.",s);
  }
  function studies(){
    const t=themes.light;
    const names=["01  Harmonic atlas","02  Frontier of choice","03  Digital archetype","04  Orbital confluence","05  Forge of possibility"];
    let s=`<text x="32" y="35" font-size="17" font-weight="600" letter-spacing="2">FIVE COMPOSITION STUDIES</text><path d="M32 51H968" stroke="${t.grid}"/>`;
    const coords=[[35,68],[355,68],[675,68],[195,300],[515,300]];
    for(let q=0;q<5;q++){
      const [x,y]=coords[q];
      s+=`<g transform="translate(${x} ${y})"><rect width="290" height="207" rx="4" fill="${t.soft}" fill-opacity=".45" stroke="${q===4?t.gold:t.grid}" stroke-width="${q===4?2:1}"/><text x="12" y="24" font-size="15" font-weight="600">${names[q]}</text><g transform="translate(145 112)" fill="none" stroke="${t.teal}" stroke-width="1.2">`;
      if(q===0){
        for(let k=0;k<4;k++){const d=Array.from({length:241},(_,i)=>{const a=2*Math.PI*i/240;return `${i?"L":"M"}${f(95*Math.sin(3*a+k*.17))} ${f(59*Math.sin(4*a))}`;}).join("");s+=`<path d="${d}" opacity="${.32+k*.16}" stroke="${k===3?t.gold:t.teal}"/>`;}
      }else if(q===1){
        for(let k=0;k<5;k++)s+=`<path d="M-110 ${50-k*16} Q-30 ${-65+k*9} 110 ${-45+k*18}" opacity=".65"/>`;
        const dots=Array.from({length:21},(_,i)=>[f(-103+10*i),f(42-.75*i-72*Math.sin(i/20*Math.PI/2))]);s+=`<path d="${dots.map(([a,b],i)=>`${i?"L":"M"}${a} ${b}`).join("")}" stroke="${t.gold}" stroke-width="3"/>`;
      }else if(q===2){
        for(let i=0;i<8;i++)for(let j=0;j<12;j++){if(((i*7+j*3)%(i+3))<2)s+=`<rect x="${-108+j*18}" y="${-64+i*16}" width="${i<4?12:7}" height="${i<4?12:7}" fill="${i===3?t.gold:t.teal}" stroke="none" opacity="${.35+i*.07}"/>`;}
      }else if(q===3){
        const pts=Array.from({length:6},(_,i)=>[f(70*Math.cos(i*Math.PI/3)),f(70*Math.sin(i*Math.PI/3))]);s+=`<circle r="70" stroke-dasharray="2 5"/>`;
        for(let i=0;i<6;i++){let [a,b]=pts[i], [u,v]=pts[(i+2)%6];s+=`<path d="M${a} ${b}Q0 0 ${u} ${v}" stroke="${i%2?t.teal:t.gold}"/><circle cx="${a}" cy="${b}" r="4" fill="${t.bg}"/>`;}
      }else{
        for(let i=0;i<5;i++)for(let j=0;j<=i;j++){let x1=-110+i*44,y1=(j-i/2)*24;for(let d=0;d<2;d++){let x2=x1+44,y2=(j+d-(i+1)/2)*24;s+=`<path d="M${x1} ${y1} Q${x1+22} ${y1} ${x2} ${y2}" stroke="${j===Math.floor(i/2)&&d===i%2?t.gold:t.teal}" opacity=".85"/>`;}}
        s+=`<rect x="-115" y="-5" width="10" height="10" fill="${t.gold}" stroke="none"/>`;
      }
      s+=`</g><text x="12" y="194" font-family="${mono}" font-size="11" fill="${q===4?t.gold:t.muted}">${q===4?"SELECTED / SYNTHESIS":"EXPLORATORY STUDY"}</text></g>`;
    }
    return plate(t,1000,540,"Five composition studies","Five thumbnail sketches: harmonic Lissajous curves, an optimization frontier, pixel recursion, orbital chord geometry, and the selected branching lattice.",s);
  }
  const files={};
  for(const [name,t] of Object.entries(themes)){
    files[`assets/forge-${name}.svg`]=forge(t);
    files[`assets/confluence-${name}.svg`]=confluence(t);
  }
  files["assets/studies.svg"]=studies();
  return {files,diagnostics:{layers:mass.length,nodes:mass.flat().length,edges:edges.length,pathsEnumerated:enumerated,terminalMass:mass[N].map(f),minimumCost:f(brute),route:route.map(e=>e.k),weights:weights.map(f)}};
}

const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const { files, diagnostics } = generateArtwork();
const check = process.argv.includes("--check");
for (const [name, content] of Object.entries(files)) {
  const target = path.join(root, name);
  if (check) {
    if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== content) {
      throw new Error("Artwork differs from generator: " + name);
    }
  } else {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
}
console.log(JSON.stringify(diagnostics, null, 2));
console.log(check ? "All artwork is reproducible." : "Artwork generated.");
