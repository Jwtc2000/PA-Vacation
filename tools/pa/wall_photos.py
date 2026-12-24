"""Cuts the best view of each building's wall out of the street photos, straightened, to see what it is made of. tools/regions/pa-wall-kinds.json was read from these by eye.
Run from the repository root with MAPILLARY_TOKEN set; 2 minutes for 900 buildings. Pictures go to data/cache/walls.   python tools/pa/wall_photos.py [building ids, or styles such as store panel]"""
import concurrent.futures as cf, math, os, sys, urllib.request
import cv2, numpy as np
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Polygon
from shapely.strtree import STRtree
sys.path.insert(0, os.path.dirname(__file__)); import read_walls as rw
from read_yards import EYE

OUT = 'data/cache/walls'; ALL = ['store', 'panel', 'brick', 'industrial', 'brickmod', 'workshop', 'stone', 'firehall', 'concrete', 'garage']


def views(i,n=2):
    """Walls of a building and the photo that sees each best, with no other building between: score, edge, photo, where along and how far off it was taken, length."""
    b=B[i]; p=np.array(b['p']).reshape(-1,2); ar=sum(p[k][0]*p[(k+1)%len(p)][1]-p[(k+1)%len(p)][0]*p[k][1] for k in range(len(p))); s=1 if ar>0 else -1; out=[]
    for e in range(len(p)):
        a,q=p[e],p[(e+1)%len(p)]; L=np.hypot(*(q-a))
        if L<3.5: continue
        u=(q-a)/L; nn=np.array([u[1],-u[0]])*s; m=(a+q)/2
        for k in K.query_ball_point(m,38+L/2):
            r=C[k]-m; f=r@nn; t=r@u
            if f<4: continue
            tt=np.clip(t,-L/2,L/2); d=np.hypot(f,t-tt); foot=m+u*tt*.9
            ang=math.atan2(L/2-t,f)-math.atan2(-L/2-t,f); 
            sight=LineString([C[k],foot+nn*.3])
            if d>36 or any(IDS[j]!=i for j in TR.query(sight,predicate='intersects')): continue
            out.append((ang*min(1,14/d)+min(L,16)*.02,e,k,t,f,L))
    out.sort(reverse=True); r=[]
    for o in out:
        if all(o[1]!=x[1] for x in r): r.append(o)
        if len(r)==n: break
    return r


def crop(i,v,H=190,Wm=330,R=0):
    """One wall as seen square on; with R, its nearest 11 by 6 metres at R pixels to the metre."""
    b=B[i]; _,e,k,t,f,L=v; p=np.array(b['p']).reshape(-1,2); a,q=p[e],p[(e+1)%len(p)]; u=(q-a)/L; g=min(T(*a),T(*q)); w=min(L,11 if R else 18); c0=np.clip(t+L/2,w/2,L-w/2); h=min(b['tp']+.4,6) if R else min(b['tp']+1.2,9); s=R or min(H/h,Wm/w); nx,ny=int(w*s),int(h*s)
    X=c0-w/2+(np.arange(nx)+.5)/s; Y=h-(np.arange(ny)+.5)/s-(0 if R else .4); xx,yy=np.meshgrid(X,Y); G=np.stack([a[0]+u[0]*xx.ravel(),yy.ravel()+g,a[1]+u[1]*xx.ravel()],1)
    ar=sum(p[j][0]*p[(j+1)%len(p)][1]-p[(j+1)%len(p)][0]*p[j][1] for j in range(len(p)))
    im=S[k]; c=rw.cam(im); cu,cv,_=rw.project(im,G,c,T(c[0],c[1])+EYE)
    src=cv2.imdecode(np.frombuffer(urllib.request.urlopen(rw.get(im['id'],fields='thumb_original_url')['thumb_original_url'],timeout=90).read(),np.uint8),1); HH,WW=src.shape[:2]
    o=cv2.remap(src,((cu%1)*WW).reshape(ny,nx).astype(np.float32),(cv*HH).reshape(ny,nx).astype(np.float32),1)
    return o[:,::-1] if ar>0 else o


def main(args, out=OUT, R=0):
    global B, S, C, K, T, IDS, TR
    B = rw.buildings(); S = [i for i in rw.photos() if i['is_pano']]; C = np.array([rw.cam(i)[:2] for i in S]); K = cKDTree(C); T = rw.terrain(); IDS = list(B)
    TR = STRtree([Polygon(list(zip(b['p'][::2], b['p'][1::2]))).buffer(0) for b in B.values()]); os.makedirs(out, exist_ok=True)
    ids = [int(a) for a in args] if args and args[0].isdigit() else [i for i, b in B.items() if b['s'] in (args or ALL) and not b.get('bg')]; J = [(i, v) for i in ids for v in views(i, 1)]
    def go(j):
        try: return cv2.imwrite(f'{out}/{j[0]}.jpg', crop(*j, R=R))
        except Exception as e: print(j[0], type(e).__name__); return False
    with cf.ThreadPoolExecutor(12) as ex: print(sum(ex.map(go, J)), 'of', len(ids), 'buildings seen')


if __name__ == '__main__': main(sys.argv[1:])
