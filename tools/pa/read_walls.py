"""Reads the real wall colours of Port Angeles buildings from Mapillary street photos (CC BY-SA 4.0, credited in NOTICE.md). Only one colour for each building is kept, never a photo or anything in it.
Run from the repo root with a Mapillary client token in the MAPILLARY_TOKEN variable; about 20 minutes. Writes tools/regions/pa-walls.json, which tools/pa/wall_colors.py puts on the map.
Needs numpy, opencv and shapely. What was read so far is kept in data/cache/pa-walls.jsonl, so a run that stops can go on."""
import base64, collections, concurrent.futures as cf, glob, json, math, os, threading, time, urllib.parse, urllib.request
import numpy as np, cv2
from shapely.geometry import LineString, Point, Polygon
from shapely import STRtree
KEY = os.environ.get('MAPILLARY_TOKEN', ''); OX, OY = json.load(open('public/data-pa/world.json'))['origin']

def get(path, **k):
    for t in range(4):
        try: return json.load(urllib.request.urlopen(urllib.request.Request('https://graph.mapillary.com/' + path + '?' + urllib.parse.urlencode(k), headers={'Authorization': 'OAuth ' + KEY}), timeout=60))
        except Exception as e: last = getattr(e, 'code', type(e).__name__); time.sleep(1.5 * (t + 1))
    raise RuntimeError(f'{path} {last}')

def utm(lon,lat):
    a=6378137;f=1/298.257222101;k0=.9996;e2=f*(2-f);ep=e2/(1-e2);p=math.radians(lat);l=math.radians(lon+123)
    N=a/math.sqrt(1-e2*math.sin(p)**2);T=math.tan(p)**2;C=ep*math.cos(p)**2;A=math.cos(p)*l
    M=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*p-(3*e2/8+3*e2**2/32+45*e2**3/1024)*math.sin(2*p)+(15*e2**2/256+45*e2**3/1024)*math.sin(4*p)-(35*e2**3/3072)*math.sin(6*p))
    return 500000+k0*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep)*A**5/120), k0*(M+N*math.tan(p)*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep)*A**6/720)), math.radians((lon+123)*math.sin(p))

def cam(i):
    x,y,g=utm(*i['computed_geometry']['coordinates']); return x-OX,OY-y,g

def rot(i):
    return cv2.Rodrigues(np.array(i['computed_rotation'],float))[0]

def project(i,P,c,y):
    """P: n,3 game points (x,up,z) -> image x,y in 0..1, in front"""
    g=c[2]; d=np.stack([P[:,0]-c[0],-(P[:,2]-c[1]),P[:,1]-y],1); cg,sg=math.cos(g),math.sin(g)
    d=np.stack([d[:,0]*cg+d[:,1]*sg,-d[:,0]*sg+d[:,1]*cg,d[:,2]],1)@rot(i).T   # grid to true east/north
    if i['camera_type'] in('spherical','equirectangular'):
        return np.arctan2(d[:,0],d[:,2])/(2*np.pi)+.5, .5+np.arctan2(d[:,1],np.hypot(d[:,0],d[:,2]))/np.pi, np.ones(len(d),bool)
    f,k1,k2=i['camera_parameters']; W,H=i['width'],i['height']; z=np.where(d[:,2]>.1,d[:,2],1e9); u,v=d[:,0]/z,d[:,1]/z; r=u*u+v*v; q=f*(1+r*(k1+r*k2)); m=max(W,H)
    return u*q*m/W+.5, v*q*m/H+.5, (d[:,2]>.5)&(r<.8)

def terrain():
    w=json.load(open('public/data-pa/world.json')); b=np.fromfile('public/data-pa/terrain.bin','<u2')[:w['w']*w['h']].reshape(w['h'],w['w'])*w['hs']+w['hmin']
    return lambda x,z: float(b[int(min(w['h']-1,max(0,round((z-w['z0'])/w['cell'])))),int(min(w['w']-1,max(0,round((x-w['x0'])/w['cell']))))])

def buildings():
    B={}
    for f in glob.glob('public/data-pa/c/*.json'):
        for b in json.load(open(f)).get('b',[]): B[b['i']]=b
    return B

def mvt(s):
    """Rings (0..1, y down) of a detection."""
    b=base64.b64decode(s); out=[]
    def var(b,p):
        r=s=0
        while 1:
            c=b[p];p+=1;r|=(c&127)<<s;s+=7
            if c<128: return r,p
    def fields(b):
        p=0
        while p<len(b):
            t,p=var(b,p)
            if t&7==0: v,p=var(b,p)
            elif t&7==2: n,p=var(b,p); v=b[p:p+n]; p+=n
            elif t&7==5: v=b[p:p+4];p+=4
            else: v=b[p:p+8];p+=8
            yield t>>3,v
    for f,l in fields(b):
        if f!=3: continue
        F=list(fields(l)); E=next((v for k,v in F if k==5),4096)
        for k,v in F:
            if k!=2: continue
            for a,g in fields(v):
                if a!=4: continue
                p=x=y=0; ring=[]
                while p<len(g):
                    c,p=var(g,p)
                    if c&7==7: out.append(np.array(ring)/E); ring=[]; continue
                    for _ in range(c>>3):
                        a1,p=var(g,p);a2,p=var(g,p);x+=(a1>>1)^-(a1&1);y+=(a2>>1)^-(a2&1);ring.append((x,y))
                if ring: out.append(np.array(ring)/E)
    return out

def photos():
    """Where every photo in the box was taken, and which way it looks."""
    F = 'id,captured_at,computed_geometry,is_pano,camera_type,camera_parameters,width,height,computed_rotation,creator'
    def box(b, d=0):
        v = get('images', fields=F, bbox=','.join('%.5f' % q for q in b), limit=2000)['data']
        if len(v) < 1900 or d > 2: return v
        w, s, e, n = b; x, y = (w + e) / 2, (s + n) / 2; return [i for q in ((w, s, x, y), (x, s, e, y), (w, y, x, n), (x, y, e, n)) for i in box(q, d + 1)]
    W, S, E, N = json.load(open('tools/regions/pa.json'))['bbox']; st = .005
    with cf.ThreadPoolExecutor(8) as p: r = list(p.map(box, [(W + i * st, S + j * st, W + i * st + st, S + j * st + st) for i in range(math.ceil((E - W) / st)) for j in range(math.ceil((N - S) / st))]))
    return [i for i in {q['id']: q for v in r for q in v}.values() if i.get('computed_geometry') and i.get('computed_rotation') and (i['is_pano'] or i.get('camera_parameters'))]

def plan(I):
    """Up to five photos for each building that show a wall of it with no other building in between: photo -> [(building, its walls)]."""
    T=terrain(); B=buildings(); L=[b for b in B.values() if b['e']>1.6]; G=[Polygon(list(zip(b['p'][::2],b['p'][1::2]))).buffer(0) for b in L]; tr=STRtree(G)
    C=[cam(i) for i in I]; pt=STRtree([Point(c[0],c[1]) for c in C]); V=collections.defaultdict(list)
    for bi,(b,g) in enumerate(zip(L,G)):
        near=pt.query(g.buffer(38)); 
        if not len(near): continue
        r=list(zip(b['p'][::2],b['p'][1::2])); s=np.array(r+[r[0]]); area=sum(p[0]*q[1]-q[0]*p[1] for p,q in zip(s,s[1:])); cand=[]
        for n in near:
            c=C[n]; o=Point(c[0],c[1]); tot=0; walls=[]
            for k,(p,q) in enumerate(zip(s,s[1:])):
                l=np.hypot(*(q-p)); 
                if l<1.5: continue
                nx,nz=(q[1]-p[1])/l,-(q[0]-p[0])/l
                if area<0: nx,nz=-nx,-nz
                m=(p+q)/2; dx,dz=c[0]-m[0],c[1]-m[1]; d=math.hypot(dx,dz); cs=(dx*nx+dz*nz)/max(d,.1)
                if cs>.3 and d>4: tot+=l*cs/max(d,8); walls.append(k)
            if walls: cand.append((tot*(1 if I[n]['is_pano'] else 1.2),n,walls))
        cand.sort(key=lambda t:-t[0]); used=[]; seq=0
        for sc,n,w in cand:
            if len(used)>=5 or sc<.12: break
            c=C[n]
            if any(math.hypot(c[0]-C[m][0],c[1]-C[m][1])<6 for m in used): continue
            ok=[]
            for k in w:
                m=(s[k]+s[k+1])/2; ln=LineString([(c[0],c[1]),tuple(m+(np.array(c[:2])-m)*.04)])
                if not any(j!=bi and G[j].intersects(ln) for j in tr.query(ln)) and not (G[bi].intersection(ln).length>.5): ok.append(k)
            if not ok: continue
            if not I[n]['is_pano']:
                P=np.array([[*(s[k]+s[k+1])/2] for k in ok]); X,Y,f=project(I[n],np.stack([P[:,0],np.full(len(P),b['g']+b['e']/2),P[:,1]],1),c,T(c[0],c[1])+2.3)
                ok=[k for k,x,yy,ff in zip(ok,X,Y,f) if ff and .05<x<.95 and .05<yy<.95]
                if not ok: continue
            used.append(n); V[I[n]['id']].append((b['i'],ok))
    print('photos', len(V), 'views', sum(map(len, V.values()))); return dict(V)

BAD=('nature--vegetation','object--vehicle','object--support','human','nature--sky','nature--terrain','object--fence','construction--barrier','void--ego','construction--flat','object--trash','object--sign','object--traffic')
def read(V, I, cache):
    """The biggest patches of one colour on each wall, photo by photo. Photos are looked at and thrown away; only the numbers are kept, in cache."""
    T, B, lock, err = terrain(), buildings(), threading.Lock(), []; done = {json.loads(l)['im'] for l in open(cache)} if os.path.exists(cache) else set(); out = open(cache, 'a'); I = {i['id']: i for i in I}
    def one(k):
        try:
            i=I[k]; r=get(k,fields='thumb_2048_url,detections.fields(value,geometry)'); im=cv2.imdecode(np.frombuffer(urllib.request.urlopen(r['thumb_2048_url'],timeout=60).read(),np.uint8),1); H,W=im.shape[:2]
            house=np.zeros((H,W),np.uint8); bad=np.zeros((H,W),np.uint8); road=np.zeros((H,W),np.uint8); sky=np.zeros((H,W),np.uint8)
            for d in r.get('detections',{}).get('data',[]):
                v=d['value']; m=house if 'structure--building' in v else road if v=='construction--flat--road' else sky if v=='nature--sky' else bad if v.startswith(BAD) else None
                if m is not None: cv2.fillPoly(m,[np.round(q*[W,H]).astype(np.int32) for q in mvt(d['geometry'])],255)
                if v=='construction--flat--road': cv2.fillPoly(bad,[np.round(q*[W,H]).astype(np.int32) for q in mvt(d['geometry'])],255)
            bad=cv2.dilate(bad,np.ones((5,5),np.uint8)); lab=cv2.cvtColor(im.astype(np.float32)/255,cv2.COLOR_BGR2LAB); c=cam(i); y=T(c[0],c[1])+2.3
            rp=lab[road>0]; sp=lab[sky>0][::7]; sl=[np.percentile(sp,p,axis=0).round(1).tolist() for p in (20,50,80)] if len(sp)>200 else None; rl=np.median(rp,0).round(1).tolist() if len(rp)>500 else None; gl=[]
            for bi,ks in V[k]:
                b=B[bi]; s=np.array(list(zip(b['p'][::2],b['p'][1::2]))); s=np.vstack([s,s[:1]]); P=[]
                for a in ks:
                    p,q=s[a],s[a+1]; l=np.hypot(*(q-p)); t=np.arange(.4,l-.3,.12)/l; h=np.arange(b['g']+.9,b['g']+max(1.4,min(b['e'],9)-.35),.12); tt,hh=np.meshgrid(t,h); xy=p+(q-p)*tt.ravel()[:,None]; P.append(np.stack([xy[:,0],hh.ravel(),xy[:,1]],1))
                P=np.concatenate(P); 
                if len(P)<20: continue
                X,Y,f=project(i,P,c,y); X=np.round(X%1*W if i['is_pano'] else X*W).astype(int); Y=np.round(Y*H).astype(int); f&=(X>=0)&(X<W)&(Y>=0)&(Y<H); X,Y=X[f],Y[f]
                if len(X)<20: continue
                u=np.unique(Y.astype(np.int64)*W+X); Y,X=u//W,u%W; g=(house[Y,X]>0)&(bad[Y,X]==0); px=lab[Y[g],X[g]]
                if len(px)<60 or g.mean()<.25: continue
                # biggest patch of one color: the wall, not windows, trim or shade
                km=np.random.default_rng(0).choice(len(px),min(3000,len(px)),False); q=px[km]; cv2.setRNGSeed(1); _,la,ce=cv2.kmeans(q.astype(np.float32),min(5,len(q)//12),None,(3,20,.5),6,cv2.KMEANS_PP_CENTERS); n=np.bincount(la.ravel(),minlength=len(ce))/len(q)
                o=np.argsort(-n); gl.append(dict(b=bi,n=int(len(px)),share=round(float(g.mean()),2),d=round(float(np.hypot(P[:,0].mean()-c[0],P[:,2].mean()-c[1])),1),k=[[round(float(n[j]),2),*[round(float(v),1) for v in ce[j]]] for j in o]))
            with lock: out.write(json.dumps(dict(im=k,s=i.get('creator',{}).get('id'),t=i['captured_at'],pano=i['is_pano'],road=rl,sky=sl,mean=[round(float(v),1) for v in lab[H//3:H*2//3].reshape(-1,3).mean(0)],v=gl))+'\n'); out.flush()
        except Exception as e: err.append(type(e).__name__+str(e)[:60].split('?')[0])
    with cf.ThreadPoolExecutor(10) as p: list(p.map(one, [k for k in V if k not in done]))
    print('photos that failed', len(err), err[:3])

def merge(k):
    k=[(n,np.array(c)) for n,*c in k if c[0]>17]; best=None
    for n,c in k:
        w=[(m,d) for m,d in k if np.hypot(*(d-c)[1:])<5+.0*c[0] and abs(d[0]-c[0])<11]; t=sum(m for m,_ in w); u=sum(m*d for m,d in w)/t
        s=t*(1+c[0]/120)   # of two equal patches the lighter one is the wall
        if best is None or s>best[0]: best=(s,t,u)
    return best

def decide(cache):
    """One paint colour for each building. Photos of the same drive share their light, so walls in the shade of a blue sky are balanced against walls seen on overcast days, and the photos of a building vote."""
    B, V = buildings(), []
    for l in open(cache):
        q=json.loads(l)
        if not q['sky'] : continue
        for x in q['v']:
            m=merge(x['k'])
            if m and m[1]>.3 and x['n']>=100: V.append((x['b'],q['sky'],q['road'],q['mean'],m[1],m[2],x['n'],x['share'],x['d'],q['pano'],q['im'],q['s'],q['t']))
    def lin(lab): return cv2.cvtColor(np.float32(lab)[None],cv2.COLOR_LAB2LBGR)[0]
    def lab(l): return cv2.cvtColor(np.float32(l)[None],cv2.COLOR_LBGR2LAB)[0]
    b=np.array([v[0] for v in V]); sky=np.array([v[1][1] for v in V]); W=np.array([v[5] for v in V]); share=np.array([v[4]*v[7] for v in V]); dist=np.array([v[8] for v in V]); 
    t=np.array([v[12] for v in V]); who=np.array([v[11] for v in V])
    oc=(np.abs(sky[:,2])<9)&(sky[:,0]>70); LI=lin(W); ref=np.median(LI[oc],0)
    kind=np.where(oc,0,np.where((W[:,0]>72)|((W[:,0]>38)&(W[:,2]>-4)),2,1)); G=LI.copy(); left=np.zeros(len(V),bool)
    g=collections.defaultdict(list)
    for k in range(len(V)): g[(who[k],t[k]//900000,kind[k])].append(k)
    big=collections.defaultdict(list)
    for key,v in g.items(): big[(key[0],key[2])]+=v
    for key,v in g.items():
        if len(v)<25: v2=big[(key[0],key[2])]
        else: v2=v
        if len(v2)<25: left[v]=True; continue
        m=np.median(LI[v2],0)
        if key[2]==0: f=np.ones(3)
        elif key[2]==1: f=ref/m
        else: f=.8/3.5   # sunlit walls are close to right as they are
        G[v]=LI[v]*f
    P=lab(np.clip(G*3.5,0,1)); P[:,1]=(P[:,1]+.6); P[:,2]=(P[:,2]+.6)
    w=share*np.where(kind==0,1,.45)*np.clip(14/dist,.4,1); w[left]=0
    out={}; conf={}
    for i in np.unique(b):
        if B.get(i,{}).get('s') not in('house','shed','store','panel','workshop','industrial','garage'): continue
        k=np.where((b==i)&(w>0))[0]
        if not len(k): continue
        best=(0,)
        for j in k:
            d=np.hypot((P[k,0]-P[j,0])/1.6,np.hypot(P[k,1]-P[j,1],P[k,2]-P[j,2])); n=k[d<9]; s=w[n].sum()*(1+np.hypot(*P[j,1:])/60)
            if s>best[0]: best=(s,n)
        s,n=best
        if s<.6*w[k].sum() and len(k)>1 and len(n)<2: continue
        if len(n)==1 and w[n[0]]<.16: continue
        c=np.average(P[n],axis=0,weights=w[n]); ch=np.hypot(c[1],c[2])
        if c[0]>80 and c[2]<4 and ch>16: continue   # a glaring blue or green is a misread, not a paint
        c[1:]*=min(1,48/max(ch,1)); c[0]=np.clip(c[0],27,92); r=(cv2.cvtColor(np.float32(c)[None,None],cv2.COLOR_LAB2RGB)[0,0]*255).round().clip(0,255).astype(int); out[int(i)]='#%02x%02x%02x'%tuple(r); conf[int(i)]=(len(n),len(k),bool((kind[n]==0).any()))
    print(len(out), 'buildings; two or more photos agree on', sum(c[0] > 1 for c in conf.values())); return out

if __name__ == '__main__':
    os.makedirs('data/cache', exist_ok=True); C = 'data/cache/pa-walls.jsonl'
    if KEY: I = photos(); print('photos in town', len(I)); read(plan(I), I, C)
    json.dump(decide(C), open('tools/regions/pa-walls.json', 'w'), separators=(',', ':'), sort_keys=True)
