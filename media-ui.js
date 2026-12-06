'use strict';
// Loaded before app.js. Keep data and runtime rendering independent.
const titleAsset=x=>window.MEDIA?.titles?.[x.id]||{};
const characterAsset=c=>window.MEDIA?.characters?.[c.id]||null;
function mediaImage(url,cls,alt='',extra=''){return url?`<img class="${cls}" src="${safe(url)}" alt="${safe(alt)}" loading="lazy" decoding="async" onerror="this.remove()" ${extra}>`:'';}
function posterPhoto(x){const a=titleAsset(x);return mediaImage(a.poster||a.posterLarge,'movie-photo');}
function storyBackdrop(x){const a=titleAsset(x);return a.backdrop?`<div class="story-backdrop" aria-hidden="true">${mediaImage(a.backdrop,'backdrop-photo')}</div>`:'';}
function characterPhoto(c,small){const a=characterAsset(c);if(!a)return '';const label=a.kind==='character'?'CHARACTER PHOTO':'ACTOR PHOTO';return `<span class="portrait-photo-layer">${mediaImage(a.url,'real-portrait','', 'onload="this.parentElement.classList.add(\'loaded\')"')}${small?'':`<span class="photo-label">${label}</span>`}</span>`;}
function creditMedia(){const m=window.MEDIA||{};const el=document.getElementById('mediaCredits');if(!el)return;const n=Object.keys(m.titles||{}).length;const a=Object.values(m.characters||{});el.textContent=`${n} title image sets · ${a.filter(x=>x.kind==='actor').length} actor photos · ${a.filter(x=>x.kind==='character').length} approved character photos. Unavailable artwork uses original illustrations.`;if(m.tmdb)document.getElementById('tmdbCredit').hidden=false;}
document.addEventListener('DOMContentLoaded',creditMedia);

function heroMedia(){const hero=document.querySelector('.hero');const a=window.MEDIA?.titles?.endgame||window.MEDIA?.titles?.['infinity-war'];if(!hero||!a?.backdrop)return;const layer=document.createElement('div');layer.className='hero-media';layer.setAttribute('aria-hidden','true');const img=document.createElement('img');img.alt='';img.decoding='async';img.onload=()=>layer.classList.add('loaded');img.onerror=()=>layer.remove();layer.append(img);hero.prepend(layer);img.src=a.backdrop;}
document.addEventListener('DOMContentLoaded',heroMedia);
