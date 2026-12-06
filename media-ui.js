'use strict';
// Loaded before app.js. Keep data and runtime rendering independent.
const titleAsset=x=>window.MEDIA?.titles?.[x.id]||{};
const characterAsset=c=>window.MEDIA?.characters?.[c.id]||null;
const titleCastAsset=(x,label)=>window.MEDIA?.castByTitle?.[x.id]?.[label]||null;
function retryCastPhoto(img){let urls=[];try{urls=JSON.parse(img.dataset.alternates||'[]')}catch(e){}const next=urls.shift();if(next){img.dataset.alternates=JSON.stringify(urls);img.src=next;}else{img.remove();}}
function titleCastPhoto(label,a){const initials=label.split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase();return `<span class="title-cast-avatar" aria-hidden="true"><span>${safe(initials)}</span>${a?.url?`<img src="${safe(a.url)}" alt="" loading="lazy" decoding="async" data-alternates="${safe(JSON.stringify(a.alternates||[]))}" onerror="retryCastPhoto(this)">`:``}</span>`;}
function mediaImage(url,cls,alt='',extra=''){return url?`<img class="${cls}" src="${safe(url)}" alt="${safe(alt)}" loading="lazy" decoding="async" onerror="this.remove()" ${extra}>`:'';}
function posterPhoto(x){const a=titleAsset(x);return mediaImage(a.poster||a.posterLarge,'movie-photo');}
function storyBackdrop(x){const a=titleAsset(x);return a.backdrop?`<div class="story-backdrop" aria-hidden="true">${mediaImage(a.backdrop,'backdrop-photo')}</div>`:'';}
function retryCharacterPhoto(img){let urls=[];try{urls=JSON.parse(img.dataset.alternates||'[]')}catch(e){};const next=urls.shift();if(next){img.dataset.alternates=JSON.stringify(urls);img.src=next;}else{img.parentElement.remove();}}
function characterPhoto(c,small){const a=characterAsset(c);if(!a)return '';const label=a.kind==='character'?'CHARACTER PHOTO':a.announcedRole?'ANNOUNCED ACTOR':'ACTOR PHOTO';return `<span class="portrait-photo-layer"><img class="real-portrait" src="${safe(a.url)}" alt="" loading="lazy" decoding="async" data-alternates="${safe(JSON.stringify(a.alternates||[]))}" onload="this.parentElement.classList.add('loaded')" onerror="retryCharacterPhoto(this)">${small?'':`<span class="photo-label">${label}</span>`}</span>`;}

function creditMedia(){const m=window.MEDIA||{};const el=document.getElementById('mediaCredits');if(!el)return;const n=Object.keys(m.titles||{}).length;const a=Object.values(m.characters||{});el.textContent=`${n} title image sets · ${a.filter(x=>x.kind==='actor').length} actor photos · ${a.filter(x=>x.kind==='character').length} approved character photos · ${Object.values(m.castByTitle||{}).flatMap(Object.values).filter(x=>x.url).length} title-cast portrait links (including related dossiers). Unavailable artwork uses original illustrations or initials.`;if(m.tmdb){document.getElementById('tmdbCredit').hidden=false;const img=document.getElementById('tmdbLogo'),text=document.getElementById('tmdbLogoText');if(img&&text&&m.tmdbLogo){img.onload=()=>{img.hidden=false;text.hidden=true};img.onerror=()=>{img.hidden=true;text.hidden=false;img.removeAttribute('src')};img.src=m.tmdbLogo.startsWith('./')?'/'+m.tmdbLogo.slice(2):m.tmdbLogo;}}}
document.addEventListener('DOMContentLoaded',creditMedia);

// Homepage intentionally retains the original standalone Doom artwork.
