import glob, json, re, sys
rows=[];seen={};errs=[]
NG=['恋愛','結婚','離婚','交際','病','逮捕','事件','炎上','父','母','兄','姉','妹','弟','家族','体重','妊娠','死']
OK=['死ぬのがいいわ','家族になろうよ','国民の妹','事件簿','姉妹']
for f in sorted(glob.glob('data/hints/*.txt')):
    for i,l in enumerate(open(f,encoding='utf8'),1):
        l=l.rstrip('\n')
        if not l or l.startswith('#'): continue
        p=l.split('|')
        if len(p)!=11: errs.append(f'{f}:{i} fields={len(p)} {l[:30]}'); continue
        n,g,sex,genre,birth,agency,tie,h2,h3,intro,color=[x.strip() for x in p]
        k=n+'|'+g
        if k in seen: errs.append(f'{f}:{i} duplicate {k}'); continue
        seen[k]=1
        if not (n and sex in('M','F') and genre and h2 and h3 and intro): errs.append(f'{f}:{i} missing {k}')
        g2=g.replace('元','')
        for fld in (birth,agency,tie,h2,h3):
            if n in fld or (g2 and len(g2)>1 and g2 in fld): errs.append(f'{f}:{i} name leak {k}: {fld}')
        for fld in (h2,h3,tie):
            for w in NG:
                if w in fld and not any(o in fld for o in OK): errs.append(f'{f}:{i} NG[{w}] {k}: {fld}')
        for fld in (h2,h3):
            if len(fld)>52: errs.append(f'{f}:{i} long({len(fld)}) {k}')
        if not re.fullmatch(r'#[0-9a-fA-F]{6}',color): errs.append(f'{f}:{i} color {k}')
        rows.append({'n':n,'g':g,'sex':sex,'genre':genre,'prof':[x for x in ('男性' if sex=='M' else '女性',genre,birth,agency,tie) if x],'hint2':h2,'hint3':h3,'intro':intro,'color':color})
print(len(rows),'entries');print('\n'.join(errs) or 'no errors')
if '--write' in sys.argv:
    json.dump(rows,open('data/hints.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
