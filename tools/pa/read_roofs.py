"""Measures the roofs of Port Angeles houses, and of the shops and offices whose roof in the game was clearly off, in the 2017 lidar (tools/regions/pa.json names it): how each part slopes, and how high its eave and ridge are.
Run from the repository root after small_roofs.py; needs laspy[lazrs], 3 GB of memory and about 6 minutes. Writes tools/regions/pa-roofs.json.   python tools/pa/read_roofs.py"""
import collections, glob, json, math, multiprocessing as mp, re
import cv2, numpy as np
from shapely import contains_xy
from shapely.geometry import Polygon

C, CAP = .5, 1.2      # size of a square; a miss counts no more than this


def points(B, R):
    """Lidar points within a metre and a half of every building: which building, x, z, height, class."""
    import laspy, requests
    from laspy.copc import Bounds
    L, (ox, oz) = R['lidar'], R['origin']; w = json.load(open('public/data-pa/world.json')); X0, Z0, W, H = int(w['x0']), int(w['z0']), int(w['w'] * w['cell']), int(w['h'] * w['cell']); lab = np.zeros((H, W), np.int32); dx, dz = R.get('lidar_shift', (0, 0)); keep = []
    for k, b in sorted(enumerate(B), key=lambda t: -Polygon(np.array(t[1]['p']).reshape(-1, 2)).area): q = Polygon(np.array(b['p']).reshape(-1, 2) + [dx, dz]).buffer(.7); cv2.fillPoly(lab, [np.round(np.array(q.exterior.coords) - [X0 + .5, Z0 + .5]).astype(np.int32)], k + 1)
    x0, y1 = X0 + ox, oz - Z0
    for row in requests.get(L['base'] + L['index'], timeout=120).text.splitlines()[1:]:
        n, rest = row.split(',', 1); v = [float(q) for q in re.findall(r'-?\d+\.?\d*', rest.replace('np.float64', ''))]
        if not (v[0] < x0 + W and v[1] > x0 and v[2] < y1 and v[3] > y1 - H): continue
        with laspy.CopcReader.open(L['base'] + n.strip()) as r: q = r.query(Bounds(mins=np.array([x0, y1 - H]), maxs=np.array([x0 + W, y1])))
        u, t, z, c = np.asarray(q.x) - x0, y1 - np.asarray(q.y), np.asarray(q.z, np.float32), np.asarray(q.classification, np.uint8); m = (u >= 0) & (u < W) & (t >= 0) & (t < H) & (c == 1); u, t, z, c = u[m], t[m], z[m], c[m]; l = lab[t.astype(int), u.astype(int)]; k = l > 0
        keep.append(np.stack([l[k], u[k] + X0, t[k] + Z0, z[k], c[k]], 1).astype(np.float32)); print(n, len(keep[-1]), flush=True)
    P = np.concatenate(keep); return P[np.argsort(P[:, 0], kind='stable')]


def angle(p):
    """The way most of the walls run, 0 to a quarter turn."""
    w=collections.defaultdict(float); E=[(math.dist(a,d),math.atan2(d[1]-a[1],d[0]-a[0])%(math.pi/2)) for a,d in zip(p,p[1:]+p[:1])]
    for L,t in E: w[round(t/.0349)%45]+=L
    k=max(w,key=lambda k:w[k]+w.get((k+1)%45,0)+w.get((k-1)%45,0)); s=c=0
    for L,t in E:
        e=(t-k*.0349+math.pi/4)%(math.pi/2)-math.pi/4
        if abs(e)<.06: s+=e*L; c+=L
    return k*.0349+(s/c if c else 0)


def red(v,gap=.6):
    """Places along a line, without those too close to the last."""
    o=[]
    for x in sorted(v):
        if not o or x-o[-1]>gap: o.append(x)
    return o


def grid(b, q, sh):
    """The lidar over a building in half-metre squares that line up with its walls: heights above b.g, and which squares are inside."""
    p=list(zip(b['p'][::2],b['p'][1::2])); P=Polygon(p).buffer(0); a=angle(p); c,s=math.cos(a),math.sin(a); rot=lambda x,z:(x*c+z*s,-x*s+z*c)
    q=q[q[:,4]==1]; x,z,h=q[:,1]-sh[0],q[:,2]-sh[1],q[:,3]-b['g']; k=(h>1.7)&(h<14); u,v=rot(x[k],z[k]); h=h[k]; o=[rot(*e) for e in p]; U0,V0=min(e[0] for e in o),min(e[1] for e in o); nu,nv=max(2,math.ceil((max(e[0] for e in o)-U0)/C)),max(2,math.ceil((max(e[1] for e in o)-V0)/C))
    i,j=((v-V0)/C).astype(int),((u-U0)/C).astype(int); k=(u>=U0)&(v>=V0)&(i<nv)&(j<nu); H=np.full((nv,nu),np.nan); i,j,h=i[k],j[k],h[k]; r=np.lexsort((h,i*nu+j)); key=(i*nu+j)[r]; 
    if len(key):
        t=np.r_[0,np.flatnonzero(np.diff(key))+1]; e=np.r_[t[1:],len(key)]; H.flat[key[t]]=h[r[(t+e)//2]]
    cu,cv=U0+(np.arange(nu)+.5)*C,V0+(np.arange(nv)+.5)*C; O=Polygon(o).buffer(0); In=contains_xy(O,*np.meshgrid(cu,cv)); return P,O,a,o,H,In,cu,cv


def solve(job):
    """Parts whose roofs together miss the lidar least. Every rectangle between the walls' lines and the lines where the height jumps is tried as a gable either way, a hip and
    a flat roof; the one that explains most is taken, then the next, as long as each earns its keep."""
    b, q, sh = job; P,O,a,o,H,In,cu,cv=grid(b,q,sh); c,s=math.cos(a),math.sin(a); ok=In&~np.isnan(H); share=ok.sum()/max(1,In.sum())
    if share<.45 or In.sum()<60: return b['i'],None,round(float(share),2)
    us,vs=[e[0] for e in o],[e[1] for e in o]
    def jumps(H,ok,centres):        # lines across which the height jumps along three metres or more
        d=np.abs(H[:,2:]-H[:,:-2]); g=np.where(np.isnan(d),0,np.clip(d-.7,0,1)).sum(0)*C; return [(float(g[k]),float((centres[k]+centres[k+2])/2)) for k in range(len(g)) if g[k]>1.6 and g[k]>=g[max(0,k-2):k+3].max()]
    us=red(us)+[x for _,x in sorted(jumps(H,ok,cu),reverse=True)[:4]]; vs=red(vs)+[x for _,x in sorted(jumps(H.T,ok.T,cv),reverse=True)[:4]]; us,vs=red(us,.45),red(vs,.45)
    if len(us)>11: us=us[:1]+sorted(us[1:-1],key=lambda x:min(abs(x-us[0]),abs(x-us[-1])))[-9:]+us[-1:]; us=sorted(us)
    if len(vs)>11: vs=vs[:1]+sorted(vs[1:-1],key=lambda x:min(abs(x-vs[0]),abs(x-vs[-1])))[-9:]+vs[-1:]; vs=sorted(vs)
    I,J=np.nonzero(ok); y=H[ok]; uu,vv=cu[J],cv[I]; cand=[]; med=np.median(y)
    Iu=np.cumsum(np.pad(In,((1,0),(1,0))),0).cumsum(1)
    for i0 in range(len(us)):
        for i1 in range(i0+1,len(us)):
            W=us[i1]-us[i0]
            if W<2.4: continue
            ku=(uu>us[i0])&(uu<us[i1])
            for j0 in range(len(vs)):
                for j1 in range(j0+1,len(vs)):
                    D=vs[j1]-vs[j0]
                    if D<2.4 or W*D<8: continue
                    a0,a1=np.searchsorted(cu,[us[i0],us[i1]]); b0,b1=np.searchsorted(cv,[vs[j0],vs[j1]]); n=(a1-a0)*(b1-b0); inside=Iu[b1,a1]-Iu[b0,a1]-Iu[b1,a0]+Iu[b0,a0]
                    if n==0 or inside<.93*n: continue
                    k=np.flatnonzero(ku&(vv>vs[j0])&(vv<vs[j1]))
                    if len(k)<.45*n: continue
                    Y=y[k]; mu,mv=(us[i0]+us[i1])/2,(vs[j0]+vs[j1])/2
                    for ax in (0,1):
                        L,S,U,V=(W,D,uu[k]-mu,vv[k]-mv) if ax==0 else (D,W,vv[k]-mv,uu[k]-mu); base=(1-abs(V)/(S/2)).clip(0,1)
                        for hip in (0,1,2):
                            if hip==1 and L<S*.98 or hip==2 and ax: continue
                            t=np.minimum(base,(L/2-abs(U))/(S/2)).clip(0,1) if hip==1 else base*(hip!=2); w=np.ones(len(Y)); 
                            if len(Y)<12: continue
                            for it in range(4):
                                if hip==2: m=np.median(Y); r=0.; f=np.full(len(Y),m)
                                else:
                                    sw=w.sum(); mt,my=(w*t).sum()/sw,(w*Y).sum()/sw; vt=(w*(t-mt)**2).sum(); r=float((w*(t-mt)*(Y-my)).sum()/max(vt,1e-6)); r=min(max(r,0.),.6*S); m=my-r*mt; f=m+r*t
                                d=abs(Y-f); w=1/np.maximum(d,.12)
                            if hip!=2 and r<.05*S/1: continue
                            if m<1.9: continue
                            cand.append((k,f,m,r,ax,hip,us[i0],vs[j0],us[i1],vs[j1]))
    cur=np.full(len(y),-9.); loss=np.full(len(y),CAP); pick=[]; 
    if not cand: return b['i'],None,round(float(share),2)
    for step in range(6):
        best=None
        for q in cand:
            k,f=q[0],q[1]; nw=np.maximum(cur[k],f); g=(loss[k]-np.minimum(abs(y[k]-nw),CAP)).sum()*C*C-(.07*len(k)*C*C if q[5]==2 else 0)
            if best is None or g>best[0]: best=(g,q)
        if best[0]<max(3.6,.025*P.area): break
        q=best[1]; k=q[0]; cur[k]=np.maximum(cur[k],q[1]); loss[k]=np.minimum(abs(y[k]-cur[k]),CAP); pick.append(q)
    # a wing that others have made needless goes
    def total(L):
        t=np.full(len(y),-9.)
        for q in L: t[q[0]]=np.maximum(t[q[0]],q[1])
        return np.minimum(abs(y-t),CAP).sum()*C*C
    k=0
    while k<len(pick) and len(pick)>1:
        r=pick[:k]+pick[k+1:]
        if total(r)-total(pick)<max(4.,.028*P.area): pick=r; k=0
        else: k+=1
    # a smaller copy of a wing inside it, with its ridge the same way, is noise
    same=lambda p,q: p is not q and p[4]==q[4] and abs(p[3]/(p[9]-p[7] if p[4]==0 else p[8]-p[6])-q[3]/(q[9]-q[7] if q[4]==0 else q[8]-q[6]))<.12 and p[6]>=q[6]-.6 and p[7]>=q[7]-.6 and p[8]<=q[8]+.6 and p[9]<=q[9]+.6 and abs(p[2]+p[3]-q[2]-q[3])<.9 and (p[8]-p[6])*(p[9]-p[7])<(q[8]-q[6])*(q[9]-q[7])
    pick=[p for p in pick if not any(same(p,q) for q in pick)]
    out=[]
    for k,f,m,r,ax,hip,x0,z0,x1,z1 in pick:
        U,V=(x0+x1)/2,(z0+z1)/2; W,D=x1-x0,z1-z0; out.append([round(U*c-V*s,2),round(U*s+V*c,2),round(W if ax==0 else D,2),round(D if ax==0 else W,2),round((a+ax*math.pi/2)%math.pi,3),round(float(m+r),2),hip,round(float(m),2)])
    return b['i'],out,round(float(share),2),round(total(pick)/(len(y)*C*C),3),round(was(b,uu,vv,y,a),3)


def was(b,uu,vv,y,a):
    """How far the roof the building has now lies from the lidar, in metres on average."""
    c,s=math.cos(a),math.sin(a); x,z=uu*c-vv*s,uu*s+vv*c; t=np.full(len(y),float(b['e']))
    for cx,cz,w,l,a,rh,hip,*o in b['r'].get('r',[]):
        e=max(b['e'],o[0] if o else 0); c,s=math.cos(a),math.sin(a); u,v=(x-cx)*c+(z-cz)*s,-(x-cx)*s+(z-cz)*c; k=0*u if hip==2 else 1-abs(v)/(l/2)
        if hip==1: k=np.minimum(k,(w/2-abs(u))/max(min(l,w)/2,.1))
        t=np.where((abs(u)<=w/2+.3)&(abs(v)<=l/2+.3),np.maximum(t,e+(rh-e)*k.clip(0,1)),t)
    for q in b['r'].get('u',[]) or []: t=np.where(contains_xy(Polygon(list(zip(q['p'][::2],q['p'][1::2]))),x,z),q['y1'],t)
    return float(np.minimum(abs(t-y),CAP).mean())


def main():
    R = json.load(open('tools/regions/pa.json')); B = list({b['i']: b for f in sorted(glob.glob('public/data-pa/c/*.json')) for b in json.load(open(f)).get('b', []) if b['s'] not in ('shed', 'canopy') and not b.get('bg')}.values()); P = points(B, R); s = np.searchsorted(P[:, 0], np.arange(1, len(B) + 2)); sh = R.get('lidar_shift', (0, 0))
    with mp.Pool() as pool: F = pool.map(solve, ((b, P[s[k]:s[k + 1]], sh) for k, b in enumerate(B)), chunksize=16)
    home = {b['i'] for b in B if b['s'] == 'house'}; O = {i: w for i, w, _, *e in F if w and e[0] <= .6 and i in home}; S = {i: w for i, w, _, *e in F if w and e[0] <= .6 and e[1] - e[0] > .15 and i not in home}       # run it on chunks that make_roofs.py has not changed yet
    about = 'Roofs of Port Angeles houses measured in the 2017 lidar, by building id. Each part: middle x, z, length along the ridge, width across it, angle, height of the ridge, 0 gable, 1 hip or 2 flat, height of the eave; heights in metres above the ground at the building.'
    open('tools/regions/pa-roofs.json', 'w').write('{"about":' + json.dumps(about) + ',\n"roofs":{\n' + ',\n'.join(f'"{i}":' + json.dumps(w, separators=(',', ':')) for i, w in sorted(O.items())) + '},\n"shops":{\n' + ',\n'.join(f'"{i}":' + json.dumps(w, separators=(',', ':')) for i, w in sorted(S.items())) + '}}\n'); print(len(O), 'of', len(B))


if __name__ == '__main__': main()
