"""Finds dormers on the houses of Port Angeles in the 2017 lidar: places where the ground echo stands above the slope of the roof that read_roofs.py measured. Small gables and lean-tos of many
sizes are tried all along both slopes, and the one that explains most is taken, then the next. Run from the repository root after make_roofs.py and before make_dormers.py; needs laspy[lazrs],
3 GB of memory and about 35 minutes. Writes tools/regions/pa-dormers.json.   python tools/pa/read_dormers.py"""
import glob, json, math, multiprocessing as mp, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from read_roofs import points

C = .5      # size of a square
ABOUT = 'Dormers and low cross gables of Port Angeles houses measured in the 2017 lidar, by building id. Each: middle x, z and angle of the wing of the roof it stands on, which side of the ridge, how far along the ridge, width, how far from the ridge its front is, 0 gable or 1 lean-to, slope, highest point of the front in metres above the ground at the building.'


def roof(b,w,x,z):
    cx,cz,W,l,a,rh,hip=w[:7]; e=max(b['e'],w[7] if len(w)>7 else 0); c,s=math.cos(a),math.sin(a); u,v=(x-cx)*c+(z-cz)*s,-(x-cx)*s+(z-cz)*c
    k=0*u if hip==2 else 1-abs(v)/(l/2)
    if hip==1: k=np.minimum(k,(W/2-abs(u))/max(min(l,W)/2,.1))
    return np.where((abs(u)<=W/2+.1)&(abs(v)<=l/2+.1),e+(rh-e)*k.clip(0,1),-9.)


def find(job):
    """Dormers of one house. rest: how far the lidar is from the finished roof of that slope; er: from the dormer; g: how much better it fits, in square metres."""
    b,q,sh=job; out=[]
    if b['r']['t']!='g': return b['i'],out
    q=q[q[:,4]==1]; x,z,h=q[:,1]-sh[0],q[:,2]-sh[1],q[:,3]-b['g']; k=(h>1.7)&(h<14); x,z,h=x[k],z[k],h[k]
    for wi,w in enumerate(b['r']['r']):
        cx,cz,W,l,a,rh,hip=w[:7]; e=max(b['e'],w[7] if len(w)>7 else 0); D=l/2; m=(rh-e)/D
        if hip==2 or D<2.4 or W<3 or rh-e<1.2: continue
        others=np.full(len(x),-9.); 
        for j,o in enumerate(b['r']['r']):
            if j!=wi: others=np.maximum(others,roof(b,o,x,z))
        c,s=math.cos(a),math.sin(a); u,v=(x-cx)*c+(z-cz)*s,-(x-cx)*s+(z-cz)*c
        for side in(1,-1):
            d=v*side; ins=(d>0)&(d<D)&(abs(u)<W/2); R=rh-m*d
            free=ins&(others<R)
            if free.sum()<30: continue
            U,Dd,H=u[free],d[free],h[free]; nu,nd=int(math.ceil(W/C)),int(math.ceil(D/C)); i,j=((U+W/2)/C).astype(int),(Dd/C).astype(int); key=i*nd+j; o=np.lexsort((H,key)); kk=key[o]; t=np.r_[0,np.flatnonzero(np.diff(kk))+1]; en=np.r_[t[1:],len(kk)]; med=o[(t+en)//2]
            U,Dd,H=U[med],Dd[med],H[med]; Rr=rh-m*Dd; res=H-Rr; base=np.minimum(abs(res),1.); 
            if len(U)<.4*nu*nd: continue
            cur=Rr.copy(); got=[]
            for step in range(5):
                loss=np.minimum(abs(H-cur),1.); best=None
                for Wd in(1.5,2,2.5,3,3.5,4.2,5,6,7,8.5,10,12):
                    if Wd>W-.4: break
                    for u0 in np.arange(-W/2+Wd/2+.1,W/2-Wd/2,.25):
                        if any(abs(u0-g['u'])<(Wd+g['w'])/2+.2 for g in got): continue
                        ku=np.flatnonzero(abs(U-u0)<Wd/2)
                        if len(ku)<6: continue
                        if (loss[ku]).sum()*C*C<1.6: continue
                        for df in np.arange(max(1.5,D*.4),D+.01,.25):
                            kk=ku[Dd[ku]<df]
                            if len(kk)<5: continue
                            L0=loss[kk]; Rf=rh-m*df; hh=H[kk]; dd=Dd[kk]; uu=abs(U[kk]-u0); r0=Rr[kk]
                            for kind in(0,1):
                                for p in((.5,.8,1.) if kind==0 else (.12,.28)):
                                    if kind==0 and Wd>5: continue
                                    shape=-uu*p if kind==0 else (df-dd)*p
                                    front=(df-dd)<1.2
                                    if front.sum()<2: continue
                                    Ht=float(np.median((hh-shape)[front]))
                                    if Ht>rh+.15: continue
                                    fh=Ht-(Wd/2*p if kind==0 else 0)-Rf      # height of its front wall at the corners
                                    if fh<.7 or Ht-Rf>3.4: continue
                                    f=np.maximum(Ht+shape,r0); on=f>r0+.02
                                    if not on.any(): continue
                                    g=(L0-np.minimum(abs(hh-f),1.)).sum()*C*C - .06*Wd
                                    if best is None or g>best[0]:
                                        er=np.minimum(abs(hh-f),1.)[on].mean(); best=(g,dict(u=round(float(u0),2),w=Wd,d=round(float(df),2),k=kind,p=p,h=round(Ht,2),er=round(float(er),2),g=round(float(g),1),n=int(on.sum()),cov=round(float(on.sum()*C*C),1)),kk,f)
                if best is None or best[0]<1.5: break
                gd=best[1]; cur=cur.copy(); cur[best[2]]=best[3]; got.append(gd)
            out_r=float(np.median(np.minimum(abs(H-cur),1.)))
            for g in got: g.update(wing=wi,side=side,rest=round(out_r,2)); out.append(g)
    return b['i'],out


def good(q, b):
    """Sure enough to build. Told apart on 60 that street photos show: lean-tos that are none are low and fit loosely, and what stands at the eave of a flat roof is mostly the end of another wing."""
    w = b['r']['r'][q['wing']]; e = max(b['e'], w[7] if len(w) > 7 else 0); D = w[3] / 2; high = q['h'] - w[5] + (w[5] - e) / D * q['d']
    if q['rest'] > .3 or q['g'] < 1.8 or q['er'] > (.1 if q['w'] >= 7 else .13): return False
    if q['k']: return high >= .8 and w[5] - e >= 1.5
    return w[5] - e >= 1.6 and (q['g'] >= .9 * q['w'] and q['er'] <= .12 if q['d'] < .92 * D else q['er'] <= .09 and q['w'] >= 2.5)


def main():
    R = json.load(open('tools/regions/pa.json')); B = list({b['i']: b for f in sorted(glob.glob('public/data-pa/c/*.json')) for b in json.load(open(f)).get('b', []) if b['s'] == 'house' and not b.get('bg')}.values()); P = points(B, R); s = np.searchsorted(P[:, 0], np.arange(1, len(B) + 2)); sh = R.get('lidar_shift', (0, 0)); O = {}
    with mp.Pool() as pool: F = pool.map(find, [(b, P[s[k]:s[k + 1]], sh) for k, b in enumerate(B)], chunksize=8)
    for b, (i, l) in zip(B, F):
        l = [q for q in l if good(q, b)]
        if l: O[i] = [[*(b['r']['r'][q['wing']][t] for t in (0, 1, 4)), q['side'], q['u'], q['w'], q['d'], q['k'], q['p'], q['h']] for q in l]
    open('tools/regions/pa-dormers.json', 'w').write('{"about":' + json.dumps(ABOUT) + ',\n"dormers":{\n' + ',\n'.join(f'"{i}":' + json.dumps(w, separators=(',', ':')) for i, w in sorted(O.items())) + '}}\n'); print(len(O), 'of', len(B), 'houses', sum(map(len, O.values())), 'dormers')


if __name__ == '__main__': main()
