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
const aliases={'first-steps':['The Fantastic Four: First Steps','Fantastic Four: First Steps','The Fantastic 4: First Steps'],'strange-2':['Doctor Strange in the Multiverse of Madness'],'brand-new-day':['Spider-Man: Brand New Day'],'x2':['X2','X2: X-Men United'],'ff-2015':['Fantastic Four','Fant4stic'],'thunderbolts':['Thunderbolts*','Thunderbolts','The New Avengers'],'avengers':['The Avengers','Marvel’s The Avengers'],'dd-1':['Daredevil','Marvel’s Daredevil'],'dd-2':['Daredevil','Marvel’s Daredevil'],'dd-3':['Daredevil','Marvel’s Daredevil'],'punisher-1':['The Punisher','Marvel’s The Punisher'],'punisher-2':['The Punisher','Marvel’s The Punisher'],'defenders':['The Defenders','Marvel’s The Defenders']};
const split=x=>{const m=x.title.match(/\s*:?\s+Season\s+(\d+)$/i);return {name:m?x.title.slice(0,m.index).trim():x.title,season:m?Number(m[1]):null}};
const tv=x=>['SERIES','SHORTS'].includes(x.type);
const media={titles:{},characters:{},castByTitle:{},tmdb:false,generatedAt:new Date().toISOString()};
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
 if(!found&&x.id==='first-steps'){
  const f=await get('/find/tt10676052',{external_source:'imdb_id'});
  const candidates=(f?.movie_results||[]).filter(y=>String(y.release_date||'').startsWith('2025'));
  if(candidates.length===1){found=candidates[0];const d=await get(`/movie/${found.id}`,{language:'en-US'});if(d)found={...found,...d};}
 }
 if(!found)return;
 let poster=found.poster_path,runtimeMinutes=null,seasonData=null;if(type==='movie'&&!poster){const d=await get(`/movie/${found.id}`,{language:'en-US'});if(d){poster=d.poster_path;found={...found,...d};}}
 if(type==='tv'&&season){const s=seasonData=await get(`/tv/${found.id}/season/${season}`,{language:'en-US'});if(!s||String(s.air_date||'').slice(0,4)!==String(x.year))return;poster=s.poster_path||poster;}
 resolvedTitles.set(x.id,{type,id:found.id,season:type==='tv'?(season||1):null});
 const a={poster:image(poster,'w342'),posterLarge:image(poster,'w500'),backdrop:image(found.backdrop_path,'w780'),source:`https://www.themoviedb.org/${type}/${found.id}`,kind:'tmdb'};
 if(!x.minutes||x.runtime_estimated){try{if(type==='movie'){const d=await get(`/movie/${found.id}`,{language:'en-US'});runtimeMinutes=Number(d?.runtime)||null;}else if(season){const es=seasonData?.episodes||[];if(es.length&&es.every(e=>Number(e.runtime)>0))runtimeMinutes=es.reduce((n,e)=>n+Number(e.runtime),0);}}catch(e){if(/authentication failed/.test(e.message))throw e;}}
 if(runtimeMinutes>0)a.runtimeMinutes=runtimeMinutes;
 if(a.poster||a.backdrop||a.runtimeMinutes)media.titles[x.id]=a;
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
 if(!person&&(['steve','pepper'].includes(c.id)||matches.length!==1||!matches[0].profile_path)){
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


// Per-title role resolution: match credits, not the global Codex actor photo.
// Exact aliases are editorial hints, never a substitute for a matching credit.
const roleAliases={
 'Tony Stark':['Iron Man'],'Steve Rogers':['Captain America'],'Bruce Banner':['Bruce Banner / Hulk','Bruce Banner / The Hulk'],'Betty Ross':['Elizabeth Ross','Elizabeth Betty Ross'],'Emil Blonsky':['Abomination','Emil Blonsky / Abomination'],
 'Rhodey':['James Rhodes','James Rhodey Rhodes','James "Rhodey" Rhodes','War Machine','Lt. Col. James Rhodes'],'Natasha Romanoff':['Black Widow'],'Ivan Vanko':['Whiplash'],'Pepper Potts':['Virginia Pepper Potts','Virginia Potts','Virginia "Pepper" Potts','Rescue'],'Nick Fury':['Nicholas Fury'],
 'Bucky Barnes':['James Buchanan Barnes','Winter Soldier'],'Peggy Carter':['Margaret Carter','Agent Carter'],'Red Skull':['Johann Schmidt'],'Sam Wilson':['Falcon'],'T\'Challa':['Black Panther'],'Peter Quill':['Star-Lord'],'Rocket':['Rocket Raccoon'],'Baby Groot':['Groot'],
 'Pietro Maximoff':['Quicksilver'],'Wanda Maximoff':['Scarlet Witch'],'Scott Lang':['Ant-Man'],'Hope van Dyne':['Hope Van Dyne / Wasp','The Wasp'],'Hope':['Hope van Dyne','The Wasp'],'Janet':['Janet van Dyne'],'Darren Cross':['Yellowjacket'],'Stephen Strange':['Doctor Strange','Dr. Stephen Strange'],'Doctor Strange':['Stephen Strange','Dr. Stephen Strange'],'Ancient One':['The Ancient One'],'Mordo':['Karl Mordo','Baron Mordo'],
 'MJ':['Michelle Jones','Michelle Jones-Watson','Michelle MJ Jones','Michelle Jones Watson'],'Ned':['Ned Leeds'],'Adrian Toomes':['Vulture'],'Mysterio':['Quentin Beck'],'Zemo':['Helmut Zemo','Baron Zemo'],'Killmonger':['Erik Killmonger','Erik Stevens','N\'Jadaka','N\'Jadaka / Erik Killmonger'],'Ghost':['Ava Starr'],'Carol Danvers':['Captain Marvel'],'Loki':['Loki Laufeyson'],'Mobius':['Mobius M. Mobius'],'Captain Carter':['Peggy Carter'],'The Watcher':['Watcher','Uatu'],'Strange Supreme':['Doctor Strange Supreme','Stephen Strange Supreme'],
 'Red Guardian':['Alexei Shostakov','Alexei Alanovich Shostakov'],'Melina':['Melina Vostokoff'],'Dreykov':['General Dreykov'],'Wenwu':['Xu Wenwu'],'Xialing':['Xu Xialing'],'Matt Murdock':['Daredevil','Matt Murdock / Daredevil'],'Foggy Nelson':['Franklin Foggy Nelson','Franklin Nelson'],'Wilson Fisk':['Kingpin'],'Kingpin':['Wilson Fisk'],'Frank Castle':['Punisher','The Punisher'],'Elektra':['Elektra Natchios'],'Danny Rand':['Iron Fist'],'Micro':['David Lieberman'],'Billy Russo':['Jigsaw'],'Benjamin Poindexter':['Bullseye','Dex Poindexter'],'Maya Lopez':['Echo'],'Clint Barton':['Hawkeye'],
 'Mary Jane':['Mary Jane Watson','Mary Jane Watson / MJ'],'Uncle Ben':['Ben Parker'],'Otto Octavius':['Doctor Octopus','Doc Ock','Dr. Otto Octavius'],'Norman Osborn':['Green Goblin'],'Harry Osborn':['New Goblin'],'Sandman':['Flint Marko'],'Curt Connors':['Dr. Curt Connors','Lizard','The Lizard'],'Electro':['Max Dillon'],'Venom':['Venom (voice)'],'Cletus Kasady':['Carnage'],'Peter B. Parker':['Peter B Parker'],'Miguel O\'Hara':['Spider-Man 2099'],'The Spot':['Spot','Jonathan Ohnn'],
 'Marc Spector':['Moon Knight'],'Steven Grant':['Mr. Knight'],'Layla':['Layla El-Faouly'],'Kamala Khan':['Ms. Marvel'],'Bruno':['Bruno Carrelli'],'Nakia':['Nakia Bahadir'],'Kamran':['Kamran'],'Gorr':['Gorr the God Butcher'],'Jennifer Walters':['She-Hulk'],'Jack Russell':['Werewolf by Night'],'Man-Thing':['Ted'],'Riri Williams':['Ironheart'],'Namor':['K\'uk\'ulkan'],'Kang':['Kang the Conqueror'],'High Evolutionary':['The High Evolutionary'],'Agatha Harkness':['Agatha'],'G\'iah':['Giah'],'Charles Xavier':['Professor X','Professor Charles Xavier'],'Professor X':['Charles Xavier','Professor Charles Xavier'],'Magneto':['Erik Lehnsherr','Erik Lensherr'],'Erik Lehnsherr':['Magneto','Erik Lensherr'],'Wolverine':['Logan','James Howlett'],'Logan':['Wolverine','James Howlett'],'Rogue':['Marie'],'Jean Grey':['Phoenix'],'Cyclops':['Scott Summers'],'Mystique':['Raven','Raven Darkholme'],'William Stryker':['Stryker','Colonel William Stryker'],'Stryker':['William Stryker','Colonel William Stryker'],'Victor Creed':['Sabretooth'],'Wade Wilson':['Deadpool'],'Apocalypse':['En Sabah Nur'],'Laura':['X-23','Laura Kinney'],'Vanessa':['Vanessa Carlysle'],'Ajax':['Francis Freeman'],'Cable':['Nathan Summers'],'Domino':['Neena Thurman'],'Russell':['Russell Collins','Firefist'],'Dani Moonstar':['Danielle Moonstar','Mirage'],'Rahne Sinclair':['Wolfsbane'],'Illyana Rasputin':['Magik'],
 'Reed Richards':['Mister Fantastic','Mr. Fantastic'],'Sue Storm':['Susan Storm','Invisible Woman'],'Johnny Storm':['Human Torch'],'Ben Grimm':['The Thing','Thing','Benjamin Grimm'],'Victor von Doom':['Doctor Doom','Dr. Doom','Victor Von Doom'],'Doctor Doom':['Victor von Doom','Dr. Doom'],'Silver Surfer':['Norrin Radd'],'Cassandra Nova':['Cassandra Nova Xavier'],'Billy Maximoff':['Billy Kaplan','William Kaplan','Wiccan'],'Thaddeus Ross':['Thunderbolt Ross','President Thaddeus Ross','President Ross','Thaddeus Thunderbolt Ross','Red Hulk'],'Samuel Sterns':['The Leader','Dr. Samuel Sterns'],'Bob':['Robert Reynolds','Sentry','The Void'],'Valentina':['Valentina Allegra de Fontaine'],'Parker Robbins':['The Hood'],'Natalie':['Natalie Washington','N.A.T.A.L.I.E.'],'Simon Williams':['Wonder Man'],'Tommy Shepherd':['Tommy Maximoff','Speed']
};
const perTitleAliases={
 'strange-2':{'Doctor Strange':['Dr. Stephen Strange','Stephen Strange','Stephen Strange / Doctor Strange','Doctor Stephen Strange','Doctor Strange / Sinister Strange / Defender Strange'],'Stephen Strange':['Doctor Strange','Dr. Stephen Strange']},
 'xmen':{'Charles Xavier':['Professor Charles Xavier','Professor Xavier','Professor X','Charles Xavier / Professor X']},
 'first-class':{'Charles Xavier':['Charles Xavier / Professor X','Professor X','Charles Xavier (young)']},
 'logan':{'Charles Xavier':['Charles Xavier / Professor X','Professor X','Professor Charles Xavier']},
 'cap-1':{'Bucky Barnes':['James Buchanan Barnes','James Buchanan “Bucky” Barnes','James “Bucky” Barnes','James Barnes','Bucky']},
 'brand-new-day':{'Jean Grey':['Jean','Jean Grey / Phoenix'],'Bruce Banner':['Bruce Banner / Hulk','Hulk']},
 'hulk':{'Bruce Banner':['Bruce Banner','Bruce Banner / The Hulk']},
 'spider-home':{'MJ':['Michelle','Michelle Jones','Michelle Jones-Watson']},
 'spider-verse-1':{'Gwen Stacy':['Gwen Stacy / Spider-Woman','Spider-Woman']},
 'spider-verse-2':{'Gwen Stacy':['Gwen Stacy / Spider-Woman','Spider-Woman']},
 'iron-man-2':{'Rhodey':['Lt. Col. James "Rhodey" Rhodes']},
 'what-if-1':{'Ultron':['Infinity Ultron']},
 'no-way-home':{'Peter Parker':['Peter Parker / Spider-Man','Peter Parker / Spider-Man (Peter 1)','Peter Parker / Spider-Man (Peter One)']}
};
// In the multi-Spider-Man film the primary Peter is the MCU lead; other Peters remain separate.
const preferredCast={'first-steps':{'Reed Richards':'Pedro Pascal','Sue Storm':'Vanessa Kirby','Johnny Storm':'Joseph Quinn','Ben Grimm':'Ebon Moss-Bachrach','Galactus':'Ralph Ineson','Silver Surfer':'Julia Garner'},'strange-2':{'Doctor Strange':'Benedict Cumberbatch','Stephen Strange':'Benedict Cumberbatch'},'xmen':{'Charles Xavier':'Patrick Stewart'},'first-class':{'Charles Xavier':'James McAvoy'},'logan':{'Charles Xavier':'Patrick Stewart'},'cap-1':{'Bucky Barnes':'Sebastian Stan','James Buchanan Barnes':'Sebastian Stan'},'brand-new-day':{'Jean Grey':'Sadie Sink','Bruce Banner':'Mark Ruffalo'},'iron-man':{'Pepper Potts':'Gwyneth Paltrow'},'no-way-home':{'Peter Parker':'Tom Holland'},'hulk':{'Bruce Banner':'Edward Norton'},'spider-1':{'Peter Parker':'Tobey Maguire'},'spider-2':{'Peter Parker':'Tobey Maguire'},'spider-3':{'Peter Parker':'Tobey Maguire'},'asm-1':{'Peter Parker':'Andrew Garfield'},'asm-2':{'Peter Parker':'Andrew Garfield'}};
// Independently checked casting for these specific titles. Never borrow a
// portrait from a different continuity or substitute a later recast.
const verifiedPortraitCast={
 'loki-1':{'Sylvie':'Sophia Di Martino'},
 'loki-2':{'Sylvie':'Sophia Di Martino','Ouroboros':'Ke Huy Quan'},
 'wakanda':{'Riri Williams':'Dominique Thorne'},
 'ironheart':{'Riri Williams':'Dominique Thorne'},
 'deadpool-wolverine':{'Paradox':'Matthew Macfadyen'},
 'agatha':{'Billy Maximoff':'Joe Locke'},
 'visionquest':{'Billy Maximoff':'Joe Locke','Tommy Shepherd':'Ruaridh Mollica'}
};
Object.assign(roleAliases,{'Sylvie':['Sylvie Laufeydottir','Sylvie / Loki Variant'],'Ouroboros':['O.B.','OB','Ouroboros / O.B.'],'Paradox':['Mr. Paradox','Mister Paradox'],'Billy Maximoff':['Billy','Billy Kaplan','William Kaplan','Wiccan','Teen'],'Tommy Shepherd':['Tommy','Thomas','Thomas Shepherd','Tommy Maximoff','Speed']});
for(const [id,roles] of Object.entries(verifiedPortraitCast))preferredCast[id]={...preferredCast[id],...roles};
const groupRoles=new Set(['Other Peters','Wakandan War Dogs','Hatut Zeraze']);
const animated=new Set(['spider-verse-1','spider-verse-2','what-if-1','what-if-2','what-if-3','xmen97-1','xmen97-2','spider-friendly','eyes-wakanda','marvel-zombies','groot-1','groot-2']);
// Roles can have aliases, e.g. "Emil Blonsky / Abomination", or voice markers.
// Score exact full role above exact alternative segments; avoid substring matches.
function roleParts(role){
 const clean=String(role||'').replace(/\((?:voice|uncredited|archive footage|credited only|as [^)]*)\)/gi,'').trim();
 const parts=[clean,...clean.split(/\s*[/|;]\s*|\s+aka\s+|\s+a\.k\.a\.\s+/i)];
 for(const m of clean.matchAll(/\(([^)]+)\)/g))parts.push(m[1]);
 parts.push(clean.replace(/\([^)]*\)/g,'').trim());
 return [...new Set(parts.map(normalize).filter(Boolean))];
}
function resolveRole(x,label,cast,extraAliases=[]){
 if(groupRoles.has(label))return null;
 const primary=normalize(label), alternatives=new Set([...(roleAliases[label]||[]),...(perTitleAliases[x.id]?.[label]||[]),...extraAliases].map(normalize));
 const scored=[];
 for(const person of cast){if(!person.id||!person.name)continue;
  const roles=person.roles?.length?person.roles.map(r=>r.character):[person.character];
  for(const role of roles){const parts=roleParts(role);if(!parts.length)continue;
   let score=parts[0]===primary?100:parts.includes(primary)?90:alternatives.has(parts[0])?75:parts.some(p=>alternatives.has(p))?65:0;
   if(!score)continue;
   // Avoid substituting an archived or uncredited appearance for the actor.
   if(/archive footage|uncredited/i.test(String(role)))score-=15;
   scored.push({person,role:String(role||''),score});
  }
 }
 const preferred=preferredCast[x.id]?.[label];
 if(preferred){const credited=scored.filter(r=>normalize(r.person.name)===normalize(preferred));if(credited.length)return credited.sort((a,b)=>b.score-a.score)[0];const exact=[...new Map(cast.filter(p=>p.id&&normalize(p.name)===normalize(preferred)).map(p=>[p.id,p])).values()];if(exact.length===1)return {person:exact[0],role:String(exact[0].character||label),score:50};return null;}
 if(!scored.length)return null;
 const best=Math.max(...scored.map(r=>r.score));const winners=[...new Map(scored.filter(r=>r.score===best).map(r=>[r.person.id,r])).values()];
 // Several equally plausible actors = ambiguity; do not guess from popularity.
 return winners.length===1?winners[0]:null;
}
// Exact-name person search is allowed only for independently verified title
// casting, even when episode credits are absent. Ambiguous matches stay blank.
async function knownCastPerson(name,t){
 const r=await get('/search/person',{query:name,include_adult:false,language:'en-US'});
 const matches=(r?.results||[]).filter(p=>p.id&&normalize(p.name)===normalize(name)&&p.known_for_department==='Acting');
 const unique=[...new Map(matches.map(p=>[p.id,p])).values()];
 const credited=t?unique.filter(p=>(p.known_for||[]).some(v=>v.id===t.id&&v.media_type===t.type)):[];
 return credited.length===1?credited[0]:unique.length===1?unique[0]:null;
}
async function titleCast(x){
 const t=resolvedTitles.get(x.id),verified=verifiedPortraitCast[x.id]||{};
 if(!t&&!Object.keys(verified).length)return;
 const soft=async(fn)=>{try{return await fn()}catch(e){if(/authentication failed/.test(e.message))throw e;console.warn(`Cast lookup fallback: ${x.id}: ${e.message}`);return null;}};
 let cast=[];
 if(t){
  const route=t.type==='movie'?`/movie/${t.id}/credits`:`/tv/${t.id}/season/${t.season}/aggregate_credits`;
  const credits=await soft(()=>get(route,{language:'en-US'}));cast=credits?.cast||[];
  if(t.type==='tv'&&!cast.length){const season=await soft(()=>get(`/tv/${t.id}/season/${t.season}/credits`,{language:'en-US'}));cast=season?.cast||[];}
 }
 if(!cast.length&&!Object.keys(verified).length)return;
 const entries=Object.create(null);
 const tasks=x.characters.map(label=>({key:label,label,aliases:[]}));
 for(const c of codex.filter(c=>c.titles.includes(x.id))){tasks.push({key:`codex:${c.id}`,label:c.name,aliases:[c.hero,...c.aliases]});}
 for(const task of tasks){
  const variant=task.key==='codex:peter-raimi'?'Tobey Maguire':task.key==='codex:peter-amazing'?'Andrew Garfield':task.key==='codex:peter'?'Tom Holland':null;
  const candidates=variant?cast.filter(a=>normalize(a.name)===normalize(variant)):cast;
  const matchTitle=variant&&x.id==='no-way-home'?{...x,id:'variant-no-way-home'}:x;
  const checkedRole=Object.keys(verified).find(label=>[task.label,...task.aliases].some(v=>normalize(v)===normalize(label)));
  const checkedName=checkedRole?verified[checkedRole]:null;
  let m=resolveRole(matchTitle,task.label,candidates,task.aliases);
  // If a named role is known independently, discard a conflicting match.
  if(checkedName&&(!m||normalize(m.person.name)!==normalize(checkedName))){
   const exact=[...new Map(candidates.filter(a=>a.id&&normalize(a.name)===normalize(checkedName)).map(a=>[a.id,a])).values()];
   const p=exact.length===1?exact[0]:await soft(()=>knownCastPerson(checkedName,t));
   m=p?{person:p,role:checkedRole}:null;
  }
  if(!m)continue;
  const actor=m.person;let paths=[actor.profile_path].filter(Boolean);
  // Fetch a distinct fallback path for these reported missing portraits, not just
  // a differently sized URL to the same photo. Other roles keep bounded lookups.
  if(!paths.length||checkedName){
   const d=await soft(()=>get(`/person/${actor.id}`,{language:'en-US'}));if(d?.profile_path)paths.push(d.profile_path);
   if(!paths.length||checkedName){const im=await soft(()=>get(`/person/${actor.id}/images`));paths.push(...(im?.profiles||[]).slice(0,3).map(p=>p.file_path));}
  }
  if(checkedName&&!paths.length){const person=await soft(()=>knownCastPerson(checkedName,t));if(person?.id===actor.id&&person.profile_path)paths.push(person.profile_path);}
  const urls=[...new Set(paths.flatMap(p=>[image(p,'w185'),image(p,'h632'),image(p,'original')]).filter(Boolean))];
  entries[task.key]={name:checkedName||actor.name,role:m.role,voice:animated.has(x.id)||/\bvoice\b/i.test(m.role),url:urls[0]||null,alternates:urls.slice(1),source:`https://www.themoviedb.org/person/${actor.id}`};
 }
 if(Object.keys(entries).length)media.castByTitle[x.id]=entries;
}

if(token){await get('/configuration');await pool(catalog,title);await pool(codex,character);await pool(catalog,titleCast);media.tmdb=Object.keys(media.titles).length+Object.keys(media.characters).length>0;}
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
for(const f of ['index.html','style.css','catalog.js','expanded.js','codex.js','app.js','codex-ui.js','favicon.svg','content-sources.txt','media-ui.js','guide.js','share-card.png','robots.txt','sitemap.xml'])await fs.copyFile(path.join(cwd,f),path.join(output,f));
try{await fs.cp(path.join(cwd,'assets'),path.join(output,'assets'),{recursive:true})}catch(e){if(e.code!=='ENOENT')throw e;}
// Cache the approved TMDB brand asset locally if the official host is reachable.
if(media.tmdb){const url='https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg';media.tmdbLogo=url;try{const r=await fetch(url,{signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error('HTTP '+r.status);const svg=await r.text();if(svg.length>80000||!/<svg[\s>]/i.test(svg)||/<(?:script|foreignObject|!DOCTYPE|!ENTITY)\b/i.test(svg)||/\son\w+\s*=/i.test(svg))throw Error('Unexpected logo response');await fs.writeFile(path.join(output,'tmdb-logo.svg'),svg);media.tmdbLogo='./tmdb-logo.svg';}catch(e){console.warn('TMDB logo local fetch failed; official URL and text fallback retained: '+e.message);}}
const js='window.MEDIA = ' +JSON.stringify(media,null,2)+';\n';await fs.writeFile(path.join(output,'media.js'),js);
const curated=catalog.flatMap(x=>x.characters.map(label=>({id:x.id,label,entry:media.castByTitle[x.id]?.[label]})));
console.log(`Title cast: ${curated.filter(x=>x.entry).length}/${curated.length} curated roles matched; ${curated.filter(x=>x.entry?.url).length} portraits; ${Object.keys(media.castByTitle).length}/${catalog.length} titles with cast matches.`);
for(const x of curated.filter(x=>!x.entry?.url))console.log(`Title cast portrait unavailable: ${x.id} / ${x.label}`);
console.log('Characters without photos: '+codex.filter(c=>!media.characters[c.id]).map(c=>c.id).join(', '));
console.log(`Media build: ${Object.keys(media.titles).length}/${catalog.length} title assets, ${Object.values(media.characters).filter(x=>x.kind==='actor').length} actor portraits, ${Object.values(media.characters).filter(x=>x.kind==='character').length} approved in-character images; ${count} API requests.`);

// Individual title pages: no framework migration, real HTML metadata for crawlers.
const origin='https://road-to-doomsday-iota.vercel.app';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const homepage=await read('index.html');
for(const x of catalog){
 const url=`${origin}/stories/${x.id}/`,name=`${x.title} (${x.year}) | Road to Doomsday`,desc=x.intro+' Read the English or Hinglish spoiler-controlled story guide.';
 const preview=media.titles[x.id]?.backdrop;
 let html=homepage.replace('<body>',`<body data-story="${esc(x.id)}">`).replace('<title>Road to Doomsday</title>',`<title>${esc(name)}</title>`).replace(/(<meta name="description" content=")[^"]*(")/,'$1'+esc(desc)+'$2').replace(/(<meta property="og:title" content=")[^"]*(")/,'$1'+esc(name)+'$2').replace(/(<meta property="og:description" content=")[^"]*(")/,'$1'+esc(desc)+'$2').replace(/(<meta property="og:url" content=")[^"]*(")/,'$1'+url+'$2').replace(/(<link rel="canonical" href=")[^"]*(")/,'$1'+url+'$2').replace(/(src|href)="\.\//g,'$1="/');
 if(preview&&safeUrl(preview)){html=html.replace(/(<meta property="og:image" content=")[^"]*(")/,'$1'+esc(preview)+'$2').replace(/(<meta name="twitter:image" content=")[^"]*(")/,'$1'+esc(preview)+'$2').replace(/<meta property="og:image:(?:width|height)"[^>]*>/g,'').replace(/(<meta property="og:image:alt" content=")[^"]*(")/,'$1'+esc(x.title+' artwork')+'$2');}
 const folder=path.join(output,'stories',x.id);await fs.mkdir(folder,{recursive:true});await fs.writeFile(path.join(folder,'index.html'),html);
}
await fs.writeFile(path.join(output,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[origin+'/',...catalog.map(x=>origin+'/stories/'+x.id+'/')].map(url=>'<url><loc>'+esc(url)+'</loc></url>').join('')+'</urlset>');
console.log('Generated '+catalog.length+' title-specific sharing pages.');
