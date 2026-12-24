"""A straight-on cut of a wall out of the nearest clear 360-degree street photo, with a metre grid to measure doors, windows and bands on, for photo_walls.py. x: metres from the left for somebody facing the
wall; h: above the ground at its middle; pink: the outline and the roof. The camera's place is only good to a few metres, so fit the grid to the corners seen. Needs MAPILLARY_TOKEN; run from the repository root.
  python tools/pa/wall_grid.py out.jpg 394:1 638:4:1      (building : edge of its outline : which photo, 0 the best : metres to move the camera along the wall, shows more to the sides)
Photos: Mapillary contributors, CC BY-SA 4.0."""
import sys,json,math,os,glob,numpy as np,cv2,urllib.request
import read_walls as r
from shapely.geometry import LineString,Polygon; from shapely.strtree import STRtree
I=[i for i in r.photos() if i['is_pano']]; C=np.array([r.cam(i)[:2] for i in I]); T=r.terrain()
B={b['i']:b for f in glob.glob('public/data-pa/c/*.json') for b in json.load(open(f)).get('b',[])}
IDS=list(B); TR=STRtree([Polygon(list(zip(B[i]['p'][::2],B[i]['p'][1::2]))).buffer(0) for i in IDS]); S=40; rows=[]
for q in sys.argv[2:]:
    v=q.split(':'); i0,e=int(v[0]),int(v[1]); rk=int(v[2]) if len(v)>2 else 0; go=float(v[3]) if len(v)>3 else 0; M=2 if len(v)<4 else 9; b=B[i0]; p=list(zip(b['p'][::2],b['p'][1::2])); a,d=p[e],p[(e+1)%len(p)]; s=1 if sum(x[0]*y[1]-y[0]*x[1] for x,y in zip(p,p[1:]+p[:1]))>0 else -1
    L=math.dist(a,d); nx,nz=(d[1]-a[1])/L*s,-(d[0]-a[0])/L*s; m=((a[0]+d[0])/2,(a[1]+d[1])/2)
    rx,rz=nz,-nx      # to the right for somebody facing the wall
    if (d[0]-a[0])*rx+(d[1]-a[1])*rz<0: a,d=d,a; rev=1
    else: rev=0
    D=C-m; H=np.hypot(*D.T); f=(D@[nx,nz])/np.maximum(H,.1); sc=np.where((f>.45)&(H>4)&(H<45),np.abs(H-max(8,min(20,L*.7)))+(1-f)*25,1e3); k=0; j=-1
    for jj in np.argsort(sc)[:200]:
        if sc[jj]>900: break
        if any(IDS[t]!=i0 for t in TR.query(LineString([C[jj],(m[0]+nx*.3,m[1]+nz*.3)]),predicate='intersects')): continue
        if k and min(math.dist(C[jj],c) for c in got)<3: continue
        got=(got if k else [])+[C[jj]]
        if k==rk: j=jj; break
        k+=1
    if j<0: print('no photo',q); continue
    i=I[j]; pth=f'data/cache/pano/{i["id"]}.jpg'; os.makedirs('data/cache/pano',exist_ok=True)
    if not os.path.exists(pth): open(pth,'wb').write(urllib.request.urlopen(r.get(i['id'],fields='thumb_original_url')['thumb_original_url'],timeout=60).read())
    im=cv2.imread(pth); c=r.cam(i); cy=T(c[0],c[1])+2.3; g=T(m[0]+nx,m[1]+nz); top=max(7,b['g']+b['e']-g+3); W=int((L+2*M)*S); Hh=int((top+1.5)*S)
    A=(np.arange(W)+.5)/S-M; Y=top-(np.arange(Hh)+.5)/S; aa,yy=np.meshgrid(A,Y); ux,uz=(d[0]-a[0])/L,(d[1]-a[1])/L; c=(c[0]+ux*go,c[1]+uz*go,*c[2:])
    P=np.stack([a[0]+ux*aa,g+yy,a[1]+uz*aa],-1).reshape(-1,3); Xp,Yp,_=r.project(i,P,c,cy)
    o=cv2.remap(im,(Xp*im.shape[1]).reshape(Hh,W).astype('f4'),(Yp*im.shape[0]).reshape(Hh,W).astype('f4'),1,borderMode=cv2.BORDER_WRAP); o=cv2.convertScaleAbs(o,alpha=1.25,beta=18)
    for t in range(-M,int(L)+M+1):
        x=int((t+M)*S); cv2.line(o,(x,0),(x,Hh),(0,255,255) if t%5==0 else (150,150,150),1); cv2.putText(o,str(t),(x+2,12),0,.4,(0,0,255),1)
    for t in range(-1,int(top)+1): y=int((top-t)*S); cv2.line(o,(0,y),(W,y),(0,255,0) if t==0 else (150,150,150),1); cv2.putText(o,str(t),(2,y-2),0,.4,(0,0,255),1)
    for t in (0,L): x=int((t+M)*S); cv2.line(o,(x,0),(x,Hh),(255,0,255),2)
    y=int((top-(b['g']+b['e']-g))*S); cv2.line(o,(0,y),(W,y),(255,0,255),1)
    cv2.putText(o,f"{q} L{L:.1f} rev{rev} dist{H[j]:.0f} front{f[j]:.2f} base{g-b['g']:.1f} e{b['e']} n({nx:.1f},{nz:.1f})",(40,30),0,.55,(0,0,0),3); cv2.putText(o,f"{q} L{L:.1f} rev{rev} dist{H[j]:.0f} front{f[j]:.2f} base{g-b['g']:.1f} e{b['e']}",(40,30),0,.55,(255,255,255),1); rows.append(o)
W=max(o.shape[1] for o in rows); cv2.imwrite(sys.argv[1],np.vstack([cv2.copyMakeBorder(o,0,6,0,W-o.shape[1],cv2.BORDER_CONSTANT) for o in rows]),[1,85])
