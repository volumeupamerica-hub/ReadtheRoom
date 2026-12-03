import json,sys,math,collections
M=json.load(open(sys.argv[1]));P=M['profile'];W=P['window']
def step(s,k,c):
    i,spk,st,cr,g,ms,tags,opened,expired=s
    c=dict(c)
    if 'alt' in c and c['alt']['needs'] in tags: c.update(c['alt'])
    if 'dIf' in c:
        ok=i>=c['dIf']['min'];d=c['dIf']['hi' if ok else 'lo'];tag='good' if ok else 'miss'
    else: d,tag=c['d'],c['tag']
    st=st+1 if c['style']=='safe' else 0
    if d>0:
        d=math.floor(d*P['styleMult'][c['style']])
        if st:
            e=P['staleness'][min(st,len(P['staleness']))-1]
            d=d if e=='full' else d//2 if e=='half' else e
    i=max(0,min(100,i+d))
    if c.get('spark') and tag=='good' and expired is None: spk=k
    cr+=tag=='creep';g+=tag=='good';ms+=tag=='miss'
    if c.get('sets'):tags=tags|{c['sets']}
    op=i>=W['min'] and spk is not None and k-spk<W['length'] and not cr and (opened is None or k-opened<W['maxOpenBeats']) and (expired is None or W['reopens'])
    if opened is not None and not op and expired is None: expired=k
    if op and opened is None: opened=k
    return (i,spk,st,cr,g,ms,tags,opened,expired),op
def timing(s,k,op):
    i,spk,st,cr,g,ms,tags,opened,expired=s
    if cr:return 'off'
    if op:return 'open'
    if i>=W['min']-8 and ((spk is None) or expired==k):return 'close'
    return 'off'
res=collections.defaultdict(float);reach=collections.Counter();maxi=0;openat=collections.Counter();safe_num=0;blunt=0;ever=0;n=0
def go(k,s,p,allsafe,wasopen):
    global maxi,safe_num,blunt,ever,n
    for c in M['beats'][k]['choices']:
        s2,op=step(s,k,c);q=p/len(M['beats'][k]['choices']);a=allsafe and c['style']=='safe'
        i,spk,cr=s2[0],s2[1],s2[3];maxi=max(maxi,i);t=timing(s2,k,op)
        if t=='open':
            reach['number']+=1
            if a:safe_num+=1
            if i>=P['bluntMin']:blunt+=1;reach['blunt']+=1
        if t=='close':
            reach['close']+=1
            reach['backupYes' if i>=P['instaMin'] and spk is not None else 'secondNo']+=1
        if t=='off':reach['politeNo']+=1
        if op and not wasopen:openat[k+1]+=q
        if k+1<len(M['beats']):go(k+1,s2,q,a,wasopen or op)
        else:
            n+=1
            if wasopen or op:ever+=q
        # random player: ask after each beat with equal chance
        res['num']+=q*(t=='open')/len(M['beats'])
        if s2[3]>=2:reach['screenshotted']+=1
go(0,(P['start'] if 'start' in P else M['start'],None,0,0,0,0,frozenset(),None,None),1,True,False)
print('routes',n,'max interest',maxi)
print('random player (random lines, random ask beat) gets number: %.1f%%'%(100*res['num']))
print('routes where a window ever opens: %.1f%%'%(100*ever))
print('first window by beat',{k:round(100*v,1) for k,v in sorted(openat.items())})
print('safe-only number states',safe_num,'blunt successes',blunt);print(dict(reach))
