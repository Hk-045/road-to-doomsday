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
const cache=new Map(), resolvedTitles=new Map();let count=0;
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
 resolvedTitles.set(x.id,{type,id:found.id});
 let poster=found.poster_path;
 if(type==='tv'&&season){const s=await get(`/tv/${found.id}/season/${season}`,{language:'en-US'});if(!s||String(s.air_date||'').slice(0,4)!==String(x.year))return;poster=s.poster_path||poster;}
 const a={poster:image(poster,'w342'),posterLarge:image(poster,'w500'),backdrop:image(found.backdrop_path,'w780'),source:`https://www.themoviedb.org/${type}/${found.id}`,kind:'tmdb'};
 if(a.poster||a.backdrop)media.titles[x.id]=a;
}
const firstFamily = new Set(['reed','sue','johnny','ben']);
const preferredRoles={reed:'Reed Richards',sue:'Sue Storm',johnny:'Johnny Storm',ben:'Ben Grimm'};
// IMDb title ID verified against the film's published credits. Resolve independently
// of poster search so a title-name mismatch cannot prevent actor photos.
let familyCredits;
async function getFamilyCredits(){
 if(!familyCredits)familyCredits=(async()=>{
  let t=resolvedTitles.get('first-steps');
  if(!t){const f=await get('/find/tt10676052',{external_source:'imdb_id'});const m=(f?.movie_results||[]).find(x=>String(x.release_date||'').startsWith('2025'));if(m)t={type:'movie',id:m.id};}
  return t?(await get(`/movie/${t.id}/credits`,{language:'en-US'}))?.cast||[]:[];
 })();
 return familyCredits;
}
async function character(c){
 // Resolve Doom from the verified shared actor record after the character pool.
 if(c.id==='doom')return;
 const name=c.actor.split(';')[0].replace(/\s*\([^)]*\)/g,'').trim();
 const isName=p=>normalize(p.name)===normalize(name)||normalize(p.original_name)===normalize(name);
 let person=null, matches=[];
 const soft=async(fn)=>{try{return await fn()}catch(e){if(/authentication failed/.test(e.message))throw e;console.warn(`Actor lookup fallback: ${c.id}: ${e.message}`);return null;}};
 if(firstFamily.has(c.id)){
  const cast=await soft(getFamilyCredits)||[];
  const exact=cast.filter(isName);
  const role=exact.filter(p=>normalize(p.character).includes(normalize(preferredRoles[c.id])));
  if(role.length===1)person=role[0];else if(exact.length===1)person=exact[0];
 }
 const r=await soft(()=>get('/search/person',{query:name,include_adult:false,language:'en-US'}));
 matches=(r?.results||[]).filter(isName);
 if(!person&&(c.id==='steve'||matches.length!==1||!matches[0].profile_path)){
  for(const id of c.titles){
   const t=resolvedTitles.get(id);if(!t)continue;
   const credits=await soft(()=>get(`/${t.type}/${t.id}/credits`,{language:'en-US'}));
   const cast=(credits?.cast||[]).filter(isName);
   const unique=[...new Map(cast.map(p=>[p.id,p])).values()];
   if(unique.length===1){person=unique[0];break;}
  }
 }
 if(!person&&matches.length===1&&matches[0].known_for_department==='Acting')person=matches[0];
 if(!person){console.warn(`Actor unresolved: ${c.id} (${name})`);return;}
 // The search or credit record may lack a profile even if other images exist.
 const same=matches.find(p=>p.id===person.id);
 const paths=[person.profile_path,same?.profile_path].filter(Boolean);
 if(!paths.length){
  const details=await soft(()=>get(`/person/${person.id}`,{language:'en-US'}));
  if(details?.profile_path)paths.push(details.profile_path);
 }
 if(paths.length<2){
  const photos=await soft(()=>get(`/person/${person.id}/images`));
  for(const p of (photos?.profiles||[]).slice().sort((a,b)=>(b.vote_count||0)-(a.vote_count||0)).slice(0,3))paths.push(p.file_path);
 }
 const urls=[...new Set(paths.flatMap(p=>[image(p,'h632'),image(p,'w185'),image(p,'original')]).filter(Boolean))];
 if(!urls.length){console.warn(`Actor image unavailable: ${c.id} (${name})`);return;}
 media.characters[c.id]={url:urls[0],alternates:urls.slice(1),kind:'actor',name,source:`https://www.themoviedb.org/person/${person.id}`};
}

if(token){await get('/configuration');await pool(catalog,title);await pool(codex,character);media.tmdb=Object.keys(media.titles).length+Object.keys(media.characters).length>0;}
else console.log('TMDB_READ_TOKEN not set; retaining illustration fallback.');
// The announced actor is also Iron Man; this is not a Doom costume image.
const rdj=media.characters['iron-man'];
if(rdj?.kind==='actor' && normalize(rdj.name)===normalize('Robert Downey Jr.')){
 media.characters.doom={...rdj,announcedRole:true};
}
if(token && !Object.keys(media.titles).length)throw Error('No TMDB title images resolved. Check API access and build logs.');
// Approved assets are explicitly supplied by the site owner. Never infer a character from a scene image.
for(const [id,v] of Object.entries(manual.titles||{})){if(!catalog.some(x=>x.id===id)||!v.source||!v.permission)continue;const a={...media.titles[id]};for(const k of ['poster','posterLarge','backdrop'])if(safeUrl(v[k]))a[k]=v[k];if(a.poster&&!a.posterLarge)a.posterLarge=a.poster;a.source=v.source;a.permission=v.permission;media.titles[id]=a;}
for(const [id,v] of Object.entries(manual.characters||{})){if(!codex.some(x=>x.id===id)||!v.source||!v.permission||!safeUrl(v.url))continue;media.characters[id]={url:v.url,kind:'character',source:v.source,permission:v.permission};}
const output=path.join(cwd,'dist');await fs.rm(output,{recursive:true,force:true});await fs.mkdir(output,{recursive:true});
for(const f of ['index.html','style.css','catalog.js','expanded.js','codex.js','app.js','codex-ui.js','favicon.svg','content-sources.txt','media-ui.js','share-card.png','robots.txt','sitemap.xml'])await fs.copyFile(path.join(cwd,f),path.join(output,f));
try{await fs.cp(path.join(cwd,'assets'),path.join(output,'assets'),{recursive:true})}catch(e){if(e.code!=='ENOENT')throw e;}
const js='window.MEDIA = '+JSON.stringify(media,null,2)+';\n';await fs.writeFile(path.join(output,'media.js'),js);
console.log('Characters without photos: '+codex.filter(c=>!media.characters[c.id]).map(c=>c.id).join(', '));
console.log(`Media build: ${Object.keys(media.titles).length}/${catalog.length} title assets, ${Object.values(media.characters).filter(x=>x.kind==='actor').length} actor portraits, ${Object.values(media.characters).filter(x=>x.kind==='character').length} approved in-character images; ${count} API requests.`);
