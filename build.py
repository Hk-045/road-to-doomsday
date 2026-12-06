import json,re,html
from pathlib import Path
ROOT=Path(__file__).parent
base=ROOT/'src/base.json'
old=json.loads(base.read_text())
phase={'iron-man':1,'avengers':1,'infinity-war':3,'endgame':3,'wandavision':4,'loki-1':4,'strange-2':4,'loki-2':5}
priority=['cap-1','avengers','infinity-war','endgame','loki-1','loki-2','shang-chi','no-way-home','strange-2','wakanda','deadpool-wolverine','brave-new-world','thunderbolts','first-steps','xmen','x2']
# Editorial context added in addition to official collection.
extra=['iron-man','thor','cap-2','ultron','civil-war','strange','ragnarok','wandavision','falcon','black-panther','spider-far','spider-1','spider-2','asm-1','asm-2','logan','deadpool','deadpool-2']
colors={'1':'aeb8bd','2':'b7a270','3':'a64e4b','4':'40ad89','5':'689ea0','6':'6fba6f','X-Men':'a18b57','Spider-Verse':'b94f4e','Fantastic Four':'64a9b7','Street-level':'a66e76'}
C=[]
for x in old:
 x['phase']=phase[x['id']];x['universe']='MCU';x['review']='draft';x['remember_hi']=[];x['sort']=0
 if x['id']=='avengers':x['requires']=['iron-man','thor','cap-1','hulk','iron-man-2']
 if x['id']=='infinity-war':x['requires']=['civil-war','ragnarok','guardians-2','strange','black-panther']
 if x['id']=='endgame':x['requires']=['infinity-war','antman-2','cap-marvel']
 if x['id']=='strange-2':x['requires']=['wandavision','strange','no-way-home']
 if x['id']=='wandavision':x['requires']=['endgame','ultron']
 C.append(x)
for file in ['films','series','legacy']:
 for line in (ROOT/'src'/f'{file}.txt').read_text().splitlines():
  if not line or line.startswith('#'):continue
  id,title,year,p,n,req,chars,en,hi=line.split('|'); n=int(n); legacy=file=='legacy'; typ='MOVIE' if file=='films' or (legacy and n>=90) else 'SPECIAL' if n==0 else 'SERIES'; universe=p if legacy else 'MCU'; ph=0 if legacy else int(p)
  if id in ['brand-new-day']:typ='MOVIE'
  if id in ['werewolf','holiday','punisher-one']:typ='SPECIAL'
  if id in ['groot-1','groot-2']:typ='SHORTS'
  if id.startswith('what-if') or id in ['marvel-zombies','spider-friendly']:universe='Alternate animation'
  rt=f'{n//60}h {n%60:02d}m' if typ=='MOVIE' and n else f'{n} episodes' if typ in ['SERIES','SHORTS'] else 'Special' if typ=='SPECIAL' else 'Film'
  # First sentence is the short recap; full recap includes the resolution where reviewed.
  # Keep key points as original sentence extracts, not generic generated filler.
  split=lambda s:re.split(r'(?<=[.!?])\s+(?=[A-Z])',s)
  es,hs=split(en),split(hi)
  C.append(dict(id=id,title=title,year=year,phase=ph,universe=universe,type=typ,runtime=rt,minutes=n if typ=='MOVIE' else 0,chapter=f'Phase {ph}' if ph else p,number='',color=colors[p],mark=''.join(w[0] for w in re.findall(r'[A-Za-z0-9]+',title) if w.lower() not in ['the','of','and','in','a','to'])[:3].upper(),requires=req.split(';') if req else [],intro=f'{title} — {"MCU" if not legacy else p} story guide.',quick_en=' '.join(es[:2]),full_en=en,quick_hi=' '.join(hs[:2]),full_hi=hi,characters=chars.split(';'),remember=es[-2:],remember_hi=hs[-2:],review='provisional' if 'provisional' in en.lower() else 'draft'))
# Existing key points in natural Hinglish.
for x in C:
 if not x.get('remember_hi'):x['remember_hi']=re.split(r'(?<=[.!?])\s+(?=[A-Z])',x['full_hi'])[-2:]
 x['official']=x['id'] in priority
 x['essential']=x['official'] or x['id'] in extra
 x['reading']=max(1,round(max(len(x['full_en'].split()),len(x['full_hi'].split()))/180))
 if x['id'] in ['marvel-zombies','eyes-wakanda','what-if-3','spider-friendly']:x['review']='overview'
 if x['id'] in ['iron-man','avengers','infinity-war','endgame','wandavision','loki-1','strange-2','loki-2']:x['type']='SERIES' if x['id'] in ['wandavision','loki-1','loki-2'] else 'MOVIE'
# Curated order in which all prerequisites can be navigated, separate from release view.
seq='iron-man hulk iron-man-2 thor cap-1 avengers iron-man-3 thor-2 cap-2 guardians-1 ultron antman civil-war strange guardians-2 spider-home ragnarok black-panther infinity-war antman-2 cap-marvel endgame spider-far wandavision falcon loki-1 black-widow what-if-1 shang-chi eternals dd-1 dd-2 defenders dd-3 punisher-1 punisher-2 hawkeye spider-1 spider-2 spider-3 asm-1 asm-2 venom venom-2 spider-verse-1 no-way-home moon-knight strange-2 ms-marvel thor-4 groot-1 she-hulk werewolf wakanda holiday quantumania guardians-3 spider-verse-2 secret-invasion groot-2 loki-2 marvels what-if-2 echo ff-2005 ff-2007 ff-2015 xmen x2 xlast xorigins first-class wolverine dofp apocalypse dark-phoenix deadpool logan deadpool-2 new-mutants deadpool-wolverine xmen97-1 agatha venom-3 what-if-3 spider-friendly brave-new-world daredevil-ba-1 thunderbolts ironheart first-steps eyes-wakanda marvel-zombies wonder-man daredevil-ba-2 punisher-one brand-new-day xmen97-2 visionquest'.split()
ids={x['id'] for x in C}; assert len(ids)==len(C); assert set(seq)==ids,(ids-set(seq),set(seq)-ids)
for x in C:assert set(x['requires'])<=ids,(x['id'],x['requires'])
C.sort(key=lambda x:seq.index(x['id']))
for i,x in enumerate(C):x['number']=str(i+1).zfill(2);x['sort']=i
(ROOT/'src/catalog.js').write_text('window.CATALOG = '+json.dumps(C,ensure_ascii=False,indent=2)+';\n')
print('Catalog:',len(C),'MCU phase films:',sum(x['phase']>0 and x['type']=='MOVIE' for x in C),'series/seasons:',sum(x['type']=='SERIES' for x in C),'provisional:',sum(x['review'] in ['provisional','overview'] for x in C))
