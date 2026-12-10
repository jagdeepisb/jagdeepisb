import {readFile,writeFile} from 'node:fs/promises';
const USER="jagdeepisb";
function summarizeRepos(rows, now) {
  const own=rows.filter(r=>r.private===false && r.owner?.login?.toLowerCase()===USER && r.name!==USER && r.fork===false);
  if(own.some(r=>!Number.isSafeInteger(r.stargazers_count)||r.stargazers_count<0||!Number.isFinite(Date.parse(r.pushed_at)))) throw Error("Invalid repository data");
  return {projects:own.length,stars:own.reduce((s,r)=>s+r.stargazers_count,0),pushed:own.filter(r=>Date.parse(r.pushed_at)>now-86400000&&Date.parse(r.pushed_at)<=now).length};
}

function count(x){if(!Number.isSafeInteger(x)||x<0)throw Error("Invalid count");return x;}

function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));}

function stamp(s){return s?s.slice(0,16).replace("T"," ")+" UTC":"not yet measured";}

function reading(g,k){return g?.values&&Number.isSafeInteger(g.values[k])?g.values[k].toLocaleString("en-US"):"—";}

function status(g){return !g?.at?"Awaiting first reading":(g.stale?"Cached · ":"")+stamp(g.at);}

function render(s){
 const tile=(x,y,label,key,g,desc)=>`<g><rect x="${x}" y="${y}" width="248" height="95" rx="8" fill="#0b1a32" stroke="#244c78"/><text x="${x+15}" y="${y+22}" fill="#a9c9f7" font-size="12" letter-spacing=".6">${esc(label)}</text><text x="${x+15}" y="${y+57}" fill="#edf6ff" font-size="32" font-weight="600">${esc(reading(g,key))}</text><text x="${x+15}" y="${y+79}" fill="#a9c9f7" font-size="11">${esc(desc)}</text></g>`;
 const g=s.github,h=s.hn,m=s.math;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 374" width="840" height="374" role="img" aria-labelledby="title desc">
<title id="title">The Observatory — public activity and collective curiosity</title><desc id="desc">Public projects ${esc(reading(g,"projects"))}, stars ${esc(reading(g,"stars"))}, projects pushed ${esc(reading(g,"pushed"))}; Hacker News stories ${esc(reading(h,"stories"))}, Show HN ${esc(reading(h,"show"))}, mathematics questions ${esc(reading(m,"questions"))}. See text snapshot for source times.</desc>
<defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#071326"/><stop offset="1" stop-color="#102b50"/></linearGradient><pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#4974a7" stroke-opacity=".12"/></pattern></defs>
<rect width="840" height="374" rx="12" fill="url(#bg)"/><rect width="840" height="374" rx="12" fill="url(#grid)"/>
<g font-family="ui-monospace, SFMono-Regular, Consolas, monospace"><text x="32" y="34" fill="#edf6ff" font-size="22" letter-spacing="2">THE OBSERVATORY</text><text x="32" y="53" fill="#a9c9f7" font-size="11">A small window into creation and collective curiosity.</text>
<path d="M660 45 Q678 9 696 45 T732 45 T768 45 T804 45" stroke="#5ea9ff" stroke-width="1.5" fill="none" opacity=".7"/>
<text x="32" y="82" fill="#7fb6ff" font-size="12" letter-spacing="1">01 / MY PUBLIC WORK</text><text x="808" y="82" text-anchor="end" fill="#a9c9f7" font-size="10">${esc(status(g))}</text>
${tile(32,94,"PUBLIC PROJECTS","projects",g,"Owned · non-fork")}${tile(296,94,"STARS RECEIVED","stars",g,"Across public projects")}${tile(560,94,"PROJECTS PUSHED","pushed",g,"Rolling 24-hour window")}
<text x="32" y="219" fill="#7fb6ff" font-size="12" letter-spacing="1">02 / COLLECTIVE CURIOSITY · 24H</text>
${tile(32,231,"HN STORIES","stories",h,"Hacker News submissions")}${tile(296,231,"SHOW HN","show",h,"Community project posts")}${tile(560,231,"MATH QUESTIONS","questions",m,"Mathematics Stack Exchange")}
<text x="32" y="343" fill="#a9c9f7" font-size="10">HN: ${esc(status(h))}</text><text x="808" y="343" text-anchor="end" fill="#a9c9f7" font-size="10">Math: ${esc(status(m))}</text>
<text x="32" y="361" fill="#a9c9f7" font-size="10">Refresh scheduled every 3 hours · — means unavailable · sources below</text></g></svg>\n`;
}

function markdown(s){
 return `# The Observatory — latest readings\n\nAll timestamps are UTC. Each rolling 24-hour measurement ends at its own source timestamp. Cached data is explicitly identified.\n\n| Metric | Value | Source timestamp |\n| --- | ---: | --- |\n${[["Owned public non-fork projects","github","projects"],["Stars on those projects","github","stars"],["Those projects pushed in last 24h","github","pushed"],["Hacker News stories submitted in last 24h","hn","stories"],["Show HN stories submitted in last 24h","hn","show"],["Mathematics Stack Exchange questions in last 24h","math","questions"]].map(([l,g,k])=>`| ${l} | ${reading(s[g],k)} | ${status(s[g])} |`).join("\n")}\n\n[GitHub public repositories](https://github.com/jagdeepisb?tab=repositories) · [Hacker News API](https://hn.algolia.com/api) · [Mathematics Stack Exchange](https://math.stackexchange.com/questions) · [Stack Exchange API](https://api.stackexchange.com/docs/questions)\n\nSee [methodology](METHOD.md). A dash is missing data, not zero.\n`;
}

async function json(url){
 const r=await fetch(url,{headers:{"User-Agent":"jagdeepisb-public-observatory/1.0","Accept":"application/json"},signal:AbortSignal.timeout(20000)});
 if(!r.ok)throw Error("HTTP "+r.status);
 return r.json();
}

async function github(now){
 let all=[];
 for(let page=1;page<=100;page++){
  const rows=await json("https://api.github.com/users/"+USER+"/repos?type=owner&per_page=100&page="+page);
  if(!Array.isArray(rows))throw Error("Invalid repository response");
  all.push(...rows);
  if(rows.length<100)return summarizeRepos(all,now);
 }
 throw Error("Pagination safety limit");
}

async function hn(now){
 const end=Math.floor(now/1000),start=end-86400;
 const get=async tag=>{
  const q=new URLSearchParams({tags:tag,numericFilters:`created_at_i>${start},created_at_i<=${end}`,hitsPerPage:"1"});
  const d=await json("https://hn.algolia.com/api/v1/search?"+q);
  if(d.exhaustiveNbHits===false||d.exhaustive?.nbHits===false)throw Error("Approximate HN count");
  return count(d.nbHits);
 };
 const [stories,show]=await Promise.all([get("story"),get("show_hn")]);
 if(show>stories)throw Error("Inconsistent HN counts");
 return {stories,show};
}

async function math(now){
 const end=Math.floor(now/1000);
 const q=new URLSearchParams({site:"math",sort:"creation",fromdate:String(end-86399),todate:String(end),filter:"total"});
 const d=await json("https://api.stackexchange.com/2.3/questions?"+q);
 return {questions:count(d.total)};
}

async function refresh(previous,now){
 const tasks={github,hn,math};
 const out={};
 await Promise.all(Object.entries(tasks).map(async ([k,fn])=>{
  try{out[k]={at:new Date(now).toISOString(),values:await fn(now),stale:false};}
  catch(e){console.error(k+": "+e.message);out[k]={...(previous[k]||{at:null,values:null}),stale:true};}
 }));
 return Object.fromEntries(Object.keys(tasks).map(k=>[k,out[k]]));
}

function selfTest(){
 const assert=(v)=>{if(!v)throw Error("Self-test failed");};
 const now=Date.parse("2026-12-10T00:00:00Z");
 const base={private:false,owner:{login:USER},fork:false,stargazers_count:2,pushed_at:"2026-12-09T23:00:00Z"};
 const result=summarizeRepos([{...base,name:"a"},{...base,name:USER},{...base,name:"private",private:true},{...base,name:"fork",fork:true},{...base,name:"old",pushed_at:"2026-12-09T00:00:00Z"}],now);
 assert(result.projects===2&&result.stars===4&&result.pushed===1);
 assert(reading({values:{x:0}},"x")==="0"&&reading(null,"x")==="—");
 assert(esc("<&")=== "&lt;&amp;");
 assert(render({}).includes("Awaiting first reading"));
 assert(status({at:"2026-12-10T00:00:00Z",stale:true}).startsWith("Cached"));
 assert(markdown({}).includes("missing data"));
}

selfTest();
if(!process.argv.includes("--self-test")){
 const prev=JSON.parse(await readFile("observatory/snapshot.json","utf8"));
 const next=await refresh(prev,Date.now());
 await writeFile("observatory/snapshot.json",JSON.stringify(next,null,2)+"\n");
 await writeFile("observatory/dashboard.svg",render(next));
 await writeFile("observatory/latest.md",markdown(next));
 if(Object.values(next).some(g=>g.stale))console.warn("Some sources unavailable; retained prior readings where possible.");
}
