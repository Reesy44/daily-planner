# python check.py <settings.json> <folder>   Checks every page of the finished PDFs against Python's own calendar and the settings.
import calendar, datetime as D, glob, json, os, re, sys
from concurrent.futures import ProcessPoolExecutor
import pymupdf
HERE=os.path.dirname(os.path.abspath(__file__))
SET=sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'settings.json'); OUT=sys.argv[2] if len(sys.argv)>2 else os.path.join(HERE,'..','Plain version, no names')
C=lambda s:s.replace("'",'’')
def one(a):
    f,S=a; d=pymupdf.open(f); bad=[]; days=[]; small=99; fonts=set(); seen={}; name=os.path.basename(f); card='card' in f.lower()
    who=[C(x) for x in [S.get('husband')]+S.get('children',[])+S.get('others',[])]; duty=[C(x) for a in S.get('responsibilities',[]) for x in [a.get('area','')]+a.get('every_day',[]) if x]
    also=[C(x) for a in S.get('responsibilities',[]) for x in a.get('also',[])]; front=0
    for i,p in enumerate(d):
        n=i+1; side='right' if n%2 else 'left'; w=p.get_text(); ls=w.split('\n')
        if (round(p.rect.width),round(p.rect.height))!=(612,792): bad.append(f'p{n} size {p.rect}')
        lo,hi=(32.4,579.6) if card else (54,579.6) if side=='right' else (32.4,558); boxes=[]
        for b in p.get_text('dict')['blocks']:
            for l in b.get('lines',[]):
                for s in l['spans']:
                    if s['text'].strip():
                        small=min(small,s['size']); x0,_,x1,_=s['bbox']; y=s['origin'][1]; boxes.append((x0,y-s['size']*.62,x1,y+s['size']*.02,s['text']))
                        if x0<lo-3 or x1>hi+3: bad.append(f"p{n} text past the margin: {s['text']!r}")
        for j,u in enumerate(boxes):
            for v in boxes[j+1:]:
                if min(u[2],v[2])-max(u[0],v[0])>.5 and min(u[3],v[3])-max(u[1],v[1])>.5: bad.append(f'p{n} words overlap: {u[4]!r} and {v[4]!r}')
        if not card and n>1:
            for g in p.get_drawings():
                r=g['rect']
                if r.width>=612 and r.height>=792 and g.get('fill')==(1.0,1.0,1.0): continue   # the white page itself
                if r.x0<lo-1 or r.x1>hi+1 or r.y1>759.6 or r.y0<32.4: bad.append(f'p{n} line past the margin {r}')
        for x in p.get_fonts(): fonts.add(x[3])
        if 'How I want to invest' in w: front+=1; bad+= [f'p{n} My people lacks {x}' for x in who if x not in ls]
        if 'What is mine to do' in w: front+=1; bad+= [f'p{n} My responsibilities lacks {x}' for x in duty+also if x not in ls]
        if 'Birthdays and special days' in w and side=='left': front+=1; bad+=[f"birthday list lacks {b['name']}" for b in S.get('birthdays',[]) if C(b['name']) not in w+d[i+1].get_text()]
        if 'to pray for them' in w:
            m=re.search(r'(\w+) (\d+), (\d{4})',w)
            if side!='left': bad.append(f'p{n} a day starts on the wrong side')
            dt=D.date(int(m[3]),list(calendar.month_name).index(m[1]),int(m[2])); days.append(dt); nx=d[i+1].get_text().split('\n'); seen[dt]=nx
            if dt.strftime('%A') not in ls: bad.append(f'p{n} wrong weekday')
            if f'{m[1]} {m[2]}' not in nx: bad.append(f'p{n+1} does not match {dt}')
            bad+=[f'{dt} lacks {x}' for x in who if x not in ls]+[f'{dt} lacks {x}' for x in duty if x not in nx]
    if any(b-a!=D.timedelta(1) for a,b in zip(days,days[1:])): bad.append('a day is missing or doubled')
    if name.startswith('Book') and front!=3: bad.append(f'{front} of 3 front pages found')
    return name,len(d),days,round(small,1),sorted(fonts),bad,seen
if __name__=='__main__':
    S=json.load(open(SET,encoding='utf8')); Y=S['year']
    with ProcessPoolExecutor(6) as ex: res=list(ex.map(one,[(f,S) for f in sorted(glob.glob(OUT+'/*.pdf'))]))
    al=[]; ok=len(res)==6; notes={}
    for n,c,days,s,fo,bad,seen in res:
        print(n,'|',c,'pages |',len(days),'days | smallest type',s,'|',len(fo),'fonts |',(len(bad),bad[:6]) if bad else 'ok'); ok&=not bad
        if n.startswith('Book'): al+=days; notes.update(seen)
    full=al==[D.date(Y,1,1)+D.timedelta(i) for i in range(366 if calendar.isleap(Y) else 365)]; ok&=full
    for b in S.get('birthdays',[]):
        m=re.fullmatch(r'(?:\d{4}-)?(\d{1,2})[-/](\d{1,2})',b['date'])
        if not m: continue
        mo,da=int(m[1]),int(m[2]); dt=lambda y: D.date(y,3,1) if (mo,da)==(2,29) and not calendar.isleap(y) else D.date(y,mo,da)
        on=any(C(b['name']) in x and 'In one week' not in x for x in notes[dt(Y)]); r=[dt(y)-D.timedelta(7) for y in (Y,Y+1)]; rem=all('In one week: '+C(b['name']) in ' '.join(notes[x]) for x in r if x.year==Y)
        if not (on and rem): ok=False; print('  birthday wrong:',b,on,rem)
    print('every day of',Y,'in order:',full,'| ALL OK' if ok else '| NOT OK'); sys.exit(not ok)
