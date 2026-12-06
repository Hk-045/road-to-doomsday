import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
const cwd=process.cwd();
const read=async n=>fs.readFile(path.join(cwd,n),'utf8');
const sandbox={window:{}};
vm.createContext(sandbox);
for(const f of ['catalog.js','codex.js'])vm.runInContext(await read(f),sandbox,{filename:f});
const {CATALOG:catalog,CODEX:codex}=sandbox.window;
const manual=JSON.parse(await read('approved-media.json'));
const token=(process.env.TMDB_READ_TOKEN||'').trim();
const normalize=s=>String(s||'').normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[^a-z0-9]/g,'');
const aliases={'x2':['X2','X2: X-Men United'],'ff-2015':['Fantastic Four','Fant4stic'],'thunderbolts':['Thunderbolts*','Thunderbolts','The New Avengers'],'avengers':['The Avengers','Marvel’s The Avengers'],'dd-1':['Daredevil','Marvel’s Daredevil'],'dd-2':['Daredevil','Marvel’s Daredevil'],'dd-3':['Daredevil','Marvel’s Daredevil'],'punisher-1':['The Punisher','Marvel’s The Punisher'],'punisher-2':['The Punisher','Marvel’s The Punisher'],'defenders':['The Defenders','Marvel’s The Defenders']};
const split=x=>{const m=x.title.match(/\s*:?\s+Season\s+(\d+)$/i);return {name:m?x.title.slice(0,m.index).trim():x.title,season:m?Number(m[1]):null}};
const tv=x=>['SERIES','SHORTS'].includes(x.type);
const media={titles:{},characters:{},tmdb:false,generatedAt:new Date().toISOString()};
const safeUrl=v=>typeof v==='string'&&(/^https:\/\/[^\s]+$/i.test(v)||/^\.\/assets\/[a-z0-9_./-]+$/i.test(v)&&!v.includes('..'));
const image=(p,size)=>typeof p==='string'&&/^\/[a-zA-Z0-9_.-]+$/.test(p)?`https://image.tmdb.org/t/p/${size}${p}`:null;
const apiBase='https://api.themoviedb.org/3';
const cache=new Map();let count=0;
async function get(route,params={}){
 const u=new URL(apiBase+route);for(const [k,v] of Object.entries(params))u.searchParams.set(k,String(v));const key=u.href;
 if(cache.has(key))return cache.get(key);
 const job=(async()=>{for(let i=0;i<3;i++){
   const res=await fetch(u,{headers:{Authorization:`Bearer ${token}`,accept:'application/json'},signal:AbortSignal.timeout(15000)});count++;
   if(res.status===401||res.status===403)throw Error('TMDB authentication failed. Check TMDB_READ_TOKEN.');
   if(res.status===404)return null;
   if((res.status===429||res.status>=500)&&i<2){await new Promise(r=>setTimeout(r,1000*(i+1)));continue;}
   if(!res.ok)throw Error(`TMDB HTTP ${res.status}`);return res.json();
 }})();cache.set(key,job);return job;
}
async function pool(items,fn){let index=0;await Promise.all(Array.from({length:4},async()=>{while(index<items.length){const x=items[index++];try{await fn(x)}catch(e){if(/authentication failed/.test(e.message))throw e;console.warn(`Media skipped: ${x.id}: ${e.message}`)}}}));}
async function title(x){
 const {name,season}=split(x),type=tv(x)?'tv':'movie';
 const variants=aliases[x.id]||[name];let found=null;
 const first=type==='tv'?catalog.find(y=>tv(y)&&normalize(split(y).name)===normalize(name)&&split(y).season===1):null;
 const expected=String(first?.year||x.year);
 for(const q of variants){const result=await get(`/search/${type}`,{query:q,include_adult:false,language:'en-US',...(type==='movie'?{year:x.year}:{first_air_date_year:expected})});
  const matches=(result?.results||[]).filter(y=>[y.title,y.original_title,y.name,y.original_name].some(v=>variants.some(a=>normalize(v)===normalize(a)))&&String(y.release_date||y.first_air_date||'').slice(0,4)===expected);
  if(matches.length===1){found=matches[0];break;}
 }
 if(!found)return;
 let poster=found.poster_path;
 if(type==='tv'&&season){const s=await get(`/tv/${found.id}/season/${season}`,{language:'en-US'});if(!s||String(s.air_date||'').slice(0,4)!==String(x.year))return;poster=s.poster_path||poster;}
 const a={poster:image(poster,'w342'),posterLarge:image(poster,'w500'),backdrop:image(found.backdrop_path,'w780'),source:`https://www.themoviedb.org/${type}/${found.id}`,kind:'tmdb'};
 if(a.poster||a.backdrop)media.titles[x.id]=a;
}
async function character(c){
 // TMDB person photos are actor headshots, NOT character stills.
 if(c.id==='doom')return;
 const name=c.actor.split(';')[0].replace(/\s*\([^)]*\)/g,'').trim();
 const r=await get('/search/person',{query:name,include_adult:false,language:'en-US'});
 const matches=(r?.results||[]).filter(p=>normalize(p.name)===normalize(name)&&p.profile_path&&p.known_for_department==='Acting');
 if(matches.length!==1)return;const p=matches[0];const url=image(p.profile_path,'h632');
 if(url)media.characters[c.id]={url,kind:'actor',name,source:`https://www.themoviedb.org/person/${p.id}`};
}
if(token){await get('/configuration');await pool(catalog,title);await pool(codex,character);media.tmdb=Object.keys(media.titles).length+Object.keys(media.characters).length>0;}
else console.log('TMDB_READ_TOKEN not set; retaining illustration fallback.');
if(token && !Object.keys(media.titles).length)throw Error('No TMDB title images resolved. Check API access and build logs.');
// Approved assets are explicitly supplied by the site owner. Never infer a character from a scene image.
for(const [id,v] of Object.entries(manual.titles||{})){if(!catalog.some(x=>x.id===id)||!v.source||!v.permission)continue;const a={...media.titles[id]};for(const k of ['poster','posterLarge','backdrop'])if(safeUrl(v[k]))a[k]=v[k];if(a.poster&&!a.posterLarge)a.posterLarge=a.poster;a.source=v.source;a.permission=v.permission;media.titles[id]=a;}
for(const [id,v] of Object.entries(manual.characters||{})){if(!codex.some(x=>x.id===id)||!v.source||!v.permission||!safeUrl(v.url))continue;media.characters[id]={url:v.url,kind:'character',source:v.source,permission:v.permission};}
const output=path.join(cwd,'dist');await fs.rm(output,{recursive:true,force:true});await fs.mkdir(output,{recursive:true});
for(const f of ['index.html','style.css','catalog.js','expanded.js','codex.js','app.js','codex-ui.js','favicon.svg','content-sources.txt','media-ui.js'])await fs.copyFile(path.join(cwd,f),path.join(output,f));
try{await fs.cp(path.join(cwd,'assets'),path.join(output,'assets'),{recursive:true})}catch(e){if(e.code!=='ENOENT')throw e;}
const js='window.MEDIA = '+JSON.stringify(media,null,2)+';\n';await fs.writeFile(path.join(output,'media.js'),js);
console.log(`Media build: ${Object.keys(media.titles).length}/${catalog.length} title assets, ${Object.values(media.characters).filter(x=>x.kind==='actor').length} actor portraits, ${Object.values(media.characters).filter(x=>x.kind==='character').length} approved in-character images; ${count} API requests.`);
