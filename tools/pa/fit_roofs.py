"""Fits a roof to every building of a part of town, from the points of the 2017 lidar (tools/regions/pa.json names it).
A roof is made of up to nine rectangles that run with the walls, each a gable, hip, flat, single slope, barn or clipped gable. They are moved, added and taken away at random, and what leaves the least
between the roof and the points stays. Small dormers are then looked for in what still sticks out. Needs laspy[lazrs], numba and scipy, 3 GB of memory and about 25 seconds for each building and core.
Run from the repository root. Writes tools/regions/pa-roofs-<part>.json for photo_roofs.py and keeps what is already there, so the ones changed by eye stay.   python tools/pa/fit_roofs.py south [id,id,...]"""
import collections, glob, json, math, multiprocessing as mp, os, re, sys
import cv2, numpy as np
from numba import njit
from scipy import ndimage as nd
from shapely import contains_xy
from shapely.geometry import Polygon
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from read_roofs import angle

C=.4
# kinds: 0 gable,1 hip,2 barn,3 clipped gable, each with its ridge along u; +4 the same along v; 8 flat; 9..12 lean-to, high at its u0 / u1 / v0 / v1 side
BARN=.62   # where the slope of a barn roof breaks, from the ridge outwards, and how much of the rise the upper part takes
UP=.3
@njit(cache=True)
def shape(k,u,v,a,b,c,d):
    if k==8: return 0.
    if k==9: return (b-u)/(b-a)
    if k==10: return (u-a)/(b-a)
    if k==11: return (d-v)/(d-c)
    if k==12: return (v-c)/(d-c)
    if k>=4: u,v,a,b,c,d,k=v,u,c,d,a,b,k-4
    S=(d-c)/2; q=abs(v-(c+d)/2)/S; t=1-q; e=min(u-a,b-u)
    if k==1: return max(0.,min(t,e/min(S,(b-a)/2)))
    if k==2: return 1-UP*q/BARN if q<BARN else (1-UP)*(1-q)/(1-BARN)
    if k==3: return max(0.,min(t,.55+e/S))
    return t
@njit(cache=True)
def cells(E,F,n,U,V):
    k=int(E[4])
    for i in range(n):
        u,v=U[i],V[i]
        if u<E[0] or u>E[1] or v<E[2] or v>E[3]: F[i]=-9.
        else: F[i]=E[5]+E[6]*shape(k,u,v,E[0],E[1],E[2],E[3])
@njit(cache=True)
def loss(F,m,n,Y,In,E,lam,pen,skip=-1):
    s=0.
    for i in range(n):
        h=-9.
        for j in range(m):
            if j!=skip and F[j,i]>h: h=F[j,i]
        if In[i]:
            y=Y[i]
            if y<0: continue
            if h<-1: s+=.95
            else:
                d=y-h; s+=min(d,.7) if d>0 else min(-d,1.1)
        elif h>-1: s+=pen
    return s
@njit(cache=True)
def lsq(E,F,m,j,n,U,V,Y,In,W,T):
    # heights of element j: robust line of y over its shape, on the cells no other element explains better
    k=int(E[4]); c=0
    for i in range(n):
        W[i]=0.
        if not In[i] or Y[i]<0: continue
        u,v=U[i],V[i]
        if u<E[0] or u>E[1] or v<E[2] or v>E[3]: continue
        o=-9.
        for q in range(m):
            if q!=j and F[q,i]>o: o=F[q,i]
        if o>Y[i]-.18: continue
        T[i]=shape(k,u,v,E[0],E[1],E[2],E[3]); W[i]=1.; c+=1
    if c<8: return False
    a,b=0.,0.
    for it in range(6):
        sw=st=sy=0.
        for i in range(n):
            if W[i]>0: sw+=W[i]; st+=W[i]*T[i]; sy+=W[i]*Y[i]
        mt,my=st/sw,sy/sw; vt=cv_=0.
        for i in range(n):
            if W[i]>0: vt+=W[i]*(T[i]-mt)**2; cv_+=W[i]*(T[i]-mt)*(Y[i]-my)
        r=0. if k==8 or vt<1e-6 else cv_/vt
        S=(E[3]-E[2])/2 if k<4 else (E[1]-E[0])/2
        if k>=9: S=(E[1]-E[0]) if k<11 else (E[3]-E[2])
        r=min(max(r,(.09 if k<9 else .02)*S if k!=8 else 0.),(1.35 if k!=2 and k!=6 else 2.)*S); a=my-r*mt; b=r
        for i in range(n):
            if W[i]>0: W[i]=1/max(.08,abs(Y[i]-a-b*T[i])**1.2)
    E[5]=a; E[6]=b; return a>1.7
@njit(cache=True)
def run(U,V,Y,In,lu,lv,lam,pen,its,seed,E0,m0,simple):
    np.random.seed(seed); n=len(U); M=9; E=np.zeros((M,7)); F=np.full((M,n),-9.); m=m0
    for j in range(m0): E[j]=E0[j]; cells(E[j],F[j],n,U,V)
    W=np.zeros(n); T=np.zeros(n); keep=np.zeros(n); u0,u1,v0,v1=lu.min(),lu.max(),lv.min(),lv.max()
    fr=lambda E,m: 0.
    def cost(E,m):
        s=lam*m
        for j in range(m):
            for e in (0,1):
                s+=.12*min(1.,np.min(np.abs(lu-E[j,e]))/.3)+.12*min(1.,np.min(np.abs(lv-E[j,e+2]))/.3)
            k=int(E[j,4]); s+=.5*(k in (2,3,6,7))+.3*(k in (1,5))*0
        return s
    cur=loss(F,m,n,Y,In,E,lam,pen)+cost(E,m)/(C*C); best=cur; BE=E.copy(); bm=m; T0=6.
    kinds=np.array([0,0,0,4,4,4,1,5,8,9,10,11,12,2,6,3,7]) if not simple else np.array([0,0,4,4,1,5,8,9,10,11,12])
    for it in range(its):
        tmp=T0*(1-it/its)**2+.02; z=np.random.random(); old=np.zeros(7); j=0
        if m==0 or (z<.18 and m<M):                      # one more
            j=m; e=np.zeros(7)
            for t in range(8):
                x=np.random.random()
                a,b=(lu[np.random.randint(len(lu))] if np.random.random()<.6 else np.random.uniform(u0,u1)),(lu[np.random.randint(len(lu))] if np.random.random()<.6 else np.random.uniform(u0,u1))
                c,d=(lv[np.random.randint(len(lv))] if np.random.random()<.6 else np.random.uniform(v0,v1)),(lv[np.random.randint(len(lv))] if np.random.random()<.6 else np.random.uniform(v0,v1))
                if x<.4:                                  # small ones: dormers, porches
                    a=np.random.uniform(u0,u1-1); b=a+np.random.uniform(1.4,5.); c=np.random.uniform(v0,v1-1); d=c+np.random.uniform(1.4,5.)
                a,b,c,d=min(a,b),max(a,b),min(c,d),max(c,d)
                if b-a>=1.4 and d-c>=1.4: break
            if b-a<1.4 or d-c<1.4 or b>u1+.1 or d>v1+.1: continue
            e[0],e[1],e[2],e[3],e[4]=a,b,c,d,kinds[np.random.randint(len(kinds))]
            if e[4] in (1,5) and ((b-a)<(d-c))==(e[4]==1): e[4]=6-e[4]
            if not lsq(e,F,m,j,n,U,V,Y,In,W,T): continue
            E[j]=e; cells(e,F[j],n,U,V); new=loss(F,m+1,n,Y,In,E,lam,pen)+cost(E,m+1)/(C*C)
            if new<cur or np.random.random()<math.exp((cur-new)/tmp): cur=new; m+=1
        elif z<.24 and m>1:                              # one less
            j=np.random.randint(m); EE=E.copy(); FF=F[j].copy()
            for q in range(j,m-1): EE[q]=E[q+1]
            new=loss(F,m,n,Y,In,E,lam,pen,j)+cost(EE,m-1)/(C*C)
            if new<cur or np.random.random()<math.exp((cur-new)/tmp):
                for q in range(j,m-1): F[q]=F[q+1]
                E[:]=EE; m-=1; cur=new
        else:                                            # another edge, kind or height
            j=np.random.randint(m); old[:]=E[j]; keep[:]=F[j]; e=old.copy(); q=np.random.random(); fit=True
            if q<.6:
                for t in range(1 if np.random.random()<.7 else 2):
                    k=np.random.randint(4); l=lu if k<2 else lv; x=e[k]+np.random.normal()*(.9 if np.random.random()<.3 else .25)
                    if np.random.random()<.4: x=l[np.argmin(np.abs(l-x))]
                    e[k]=min(max(x,l.min()),l.max())
                if np.random.random()<.25: w=np.random.normal()*.4; k=0 if np.random.random()<.5 else 2; e[k]=old[k]+w; e[k+1]=old[k+1]+w
            elif q<.78: e[4]=kinds[np.random.randint(len(kinds))]
            else: e[5]+=np.random.normal()*.12; e[6]=max(0. if e[4]==8 else .15,e[6]+np.random.normal()*.15); fit=False
            if e[1]-e[0]<1.4 or e[3]-e[2]<1.4: continue
            if e[4] in (1,5) and ((e[1]-e[0])<(e[3]-e[2]))==(e[4]==1): e[4]=6-e[4]
            if fit and not lsq(e,F,m,j,n,U,V,Y,In,W,T): continue
            E[j]=e; cells(e,F[j],n,U,V); new=loss(F,m,n,Y,In,E,lam,pen)+cost(E,m)/(C*C)
            if new<cur or np.random.random()<math.exp((cur-new)/tmp): cur=new
            else: E[j]=old; F[j]=keep
        if cur<best-1e-9: best=cur; BE[:]=E; bm=m
    return best,BE[:bm].copy()
def grid(b,P):
    p=np.array(b['p']).reshape(-1,2); a=angle([tuple(q) for q in p]); c,s=math.cos(a),math.sin(a); r=lambda x,z:(x*c+z*s,-x*s+z*c); pu,pv=r(p[:,0],p[:,1]); O=Polygon(list(zip(pu,pv))).buffer(0)
    U0,V0,U1,V1=pu.min(),pv.min(),pu.max(),pv.max(); nu,nv=int(math.ceil((U1-U0)/C)),int(math.ceil((V1-V0)/C)); y=P[:,2]-b['g']; u,v=r(P[:,0],P[:,1]); k=(y>1.6)&(y<13.5)&((P[:,3]==1)|(P[:,3]==6))&(u>=U0)&(v>=V0); u,v,y,nr=u[k],v[k],y[k],P[k,4]
    iu,iv=((u-U0)/C).astype(int),((v-V0)/C).astype(int); k=(iu<nu)&(iv<nv); iu,iv,y,nr=iu[k],iv[k],y[k],nr[k]; H=np.full(nu*nv,-9.); key=iv*nu+iu
    for one_ in (0,1):
        m=(nr==1) if one_ else np.ones(len(y),bool); o=np.lexsort((y[m],key[m])); kk=key[m][o]; yy=y[m][o]
        if not len(kk): continue
        t=np.r_[0,np.flatnonzero(np.diff(kk))+1]; e=np.r_[t[1:],len(kk)]; H[kk[t]]=yy[(t+e-1)//2 if one_ else t]
    gu,gv=np.meshgrid(U0+(np.arange(nu)+.5)*C,V0+(np.arange(nv)+.5)*C); In=contains_xy(O,gu,gv).ravel(); lu=np.array(sorted({round(q,2) for q in pu})); lv=np.array(sorted({round(q,2) for q in pv}))
    return a,gu.ravel(),gv.ravel(),H,In,lu,lv,O.area
def fit(b,P,its=60000,starts=3):
    a,U,V,Y,In,lu,lv,A=grid(b,P); ok=In&(Y>0); share=ok.sum()/max(1,In.sum())
    if ok.sum()<25: return None
    near=In.copy(); lam=.7+.003*A; E0=np.zeros((9,7)); R=[run(U,V,Y,In,lu,lv,lam,.6,its,s+1,E0,0,s==0) for s in range(starts)]; R.sort(key=lambda q:q[0]); c,E=R[0]
    F=np.full((len(E),len(U)),-9.)
    for j in range(len(E)): cells(E[j],F[j],len(U),U,V)
    h=F.max(0); d=np.abs(h-Y)[ok&(h>0)]; return dict(a=a,E=E,med=float(np.median(d)),good=float((d<.3).sum()/ok.sum()),share=float(share),cost=float(c))
def conv(b,F):
    a=F['a']; E=[list(q) for q in F['E']]; p=np.array(b['p']).reshape(-1,2); c,s=math.cos(a),math.sin(a); O=Polygon([(x*c+z*s,-x*s+z*c) for x,z in p]).buffer(0)
    K=lambda k:(k-4 if 4<=k<8 else k); al=lambda k:4<=k<8          # ridge along v
    area=lambda q:(q[1]-q[0])*(q[3]-q[2]); E.sort(key=lambda q:-area(q)); n=len(E); dm=[]; wings=[]
    lowest=2.45 if b['s']=='house' else 2.0
    def at(q,u,v):
        return q[5]+q[6]*shape(int(q[4]),u,v,*q[:4]) if q[0]-.05<=u<=q[1]+.05 and q[2]-.05<=v<=q[3]+.05 else -9
    for j,q in enumerate(E):
        k=int(q[4]); d=None
        if j and k in (0,4,9,10,11,12) and area(q)<.3*area(E[0]):
            for i,P in enumerate(wings):
                pk=int(P[4]); 
                if pk in (8,9,10,11,12): continue
                pv=al(pk); lo,hi=(P[0],P[1]) if pv else (P[2],P[3]); mid=(lo+hi)/2        # the parent's ridge line, across coordinate u or v
                if k in (0,4) and al(k)==pv: continue
                if k in (9,10) and not pv or k in (11,12) and pv: continue
                q0,q1=(q[0],q[1]) if pv else (q[2],q[3]); t0,t1=(q[2],q[3]) if pv else (q[0],q[1]); pt=(P[2],P[3]) if pv else (P[0],P[1])
                sd=1 if (q0+q1)/2>mid else -1; 
                if k in (9,10,11,12) and (k in (9,11))!=(sd==1): continue        # must fall away from the ridge
                fr=q1 if sd==1 else q0; dist=abs(fr-mid); half=(hi-lo)/2; ctr=(t0+t1)/2
                if t0<pt[0]-.3 or t1>pt[1]+.3 or dist>half-.35 or dist<.5: continue
                roof=P[5]+P[6]*(1-dist/half) if K(pk)!=2 else at(P,*((fr,ctr) if pv else (ctr,fr)))
                if q[5]<roof+.25 or q[5]+q[6]>P[5]+P[6]+.15: continue
                pcu=(P[2]+P[3])/2 if pv else (P[0]+P[1])/2; along=ctr-pcu
                # game frame of the parent: u axis = its ridge, v = turned a quarter; for ridge along v the angle is a+90, so its v axis is -u
                side=sd if not pv else -sd; W=t1-t0; dep=abs(q1-q0)
                d=[i,side,round(along,2),round(W,2),round(dist,2),0 if k in (0,4) else 1,round(q[6]/(W/2) if k in (0,4) else q[6]/dep,3),round(q[5]+(q[6] if k in (0,4) else 0),2)]; break
        if d: dm.append(d)
        else: wings.append(q)
    e=max(lowest,min(q[5] for q in wings)); R=[]
    for q in wings:
        k=int(q[4]); u,v=(q[0]+q[1])/2,(q[2]+q[3])/2; U,V=q[1]-q[0],q[3]-q[2]
        if k==8: w,l,t,g=U,V,a,2
        elif k<8: g=[0,1,3,4][K(k)]; w,l,t=(V,U,a+math.pi/2) if al(k) else (U,V,a)
        else: g=5; w,l,t={9:(V,U,a-math.pi/2),10:(V,U,a+math.pi/2),11:(U,V,a),12:(U,V,a+math.pi)}[k]
        ev=max(q[5],e); top=q[5]+q[6]
        if ev<e+.3: ev=e
        if g!=2: top=max(top,ev+.25)
        else: top=ev
        r=[round(u*c-v*s,2),round(u*s+v*c,2),round(w,2),round(l,2),round(t%(2*math.pi if g==5 else math.pi),3),round(top,2),g]+([round(ev,2)] if ev>e else [])
        # turning a ridge by half a turn swaps the sides of its dormers
        if g!=5 and not 0<=t<math.pi:
            for d in dm:
                if d[0]==len(R): d[1]*=-1; d[2]=round(-d[2],2)
        R.append(r)
    return dict(r=R,dm=dm,e=round(e,2))
def top(e0,R,dm,x,z):
    t=np.full(np.shape(x),float(e0)); own=np.full(np.shape(x),-1)
    for n,(cx,cz,w,l,a,rh,hip,*o) in enumerate(R):
        e=max(e0,o[0] if o else 0); c,s=math.cos(a),math.sin(a); u,v=(x-cx)*c+(z-cz)*s,-(x-cx)*s+(z-cz)*c; q_=abs(v)/(l/2); k=0*u if hip==2 else 1-q_
        if hip==1: k=np.minimum(k,(w/2-abs(u))/max(min(l,w)/2,.1))
        if hip==3: k=np.where(q_<.62,1-.3*q_/.62,.7*(1-q_)/.38)
        if hip==4: k=np.minimum(k,.55+(w/2-abs(u))/(l/2))
        if hip==5: k=(.5-v/l).clip(0,1)
        h=np.where((abs(u)<=w/2+.4)&(abs(v)<=l/2+.4),e+(rh-e)*k.clip(-.3,1),-9); own=np.where(h>t,n,own); t=np.maximum(t,h)
        for wi,sd,uo,dw,d,lean,kk,hh in dm:
            if wi!=n: continue
            q=v*sd; o_=abs(u-uo); f=np.where((o_<=dw/2+.2)&(q>0)&(q<=d+.2),(hh+(d-q)*min(kk,max(0,(rh-hh)/max(d,.1))) if lean else hh-o_*kk),-9); own=np.where(f>t,-2,own); t=np.maximum(t,f)
    return t,own
def dormers(b,F,P):
    if len(P)<60: return []
    x,z,y,c=P[:,0],P[:,1],P[:,2]-b['g'],P[:,3]; O=Polygon(np.array(b['p']).reshape(-1,2)).buffer(-.3); k=((c==1)|(c==6))&(y>2)&(y<13)&contains_xy(O,x,z); x,z,y=x[k],z[k],y[k]
    out=[]; R=F['r']
    for _ in range(6):
        t,own=top(F['e'],R,F['dm']+out,x,z); r=y-t; best=None
        for n,w in enumerate(R):
            if w[6]==2 or w[6]==5 or w[2]<4 or w[3]<4: continue
            cx,cz,W,L,a,rh=w[:6]; e=max(F['e'],w[7] if len(w)>7 else 0); ca,sa=math.cos(a),math.sin(a); u=(x-cx)*ca+(z-cz)*sa; v=-(x-cx)*sa+(z-cz)*ca
            if rh-e<1.2: continue
            m=(own==n)&(abs(u)<W/2)&(abs(v)<L/2)
            for sd in (1,-1):
                q=v*sd; f=m&(q>.2)&(r>.35)&(r<2.4)
                if f.sum()<8: continue
                iu=((u[f]+W/2)/.3).astype(int); iq=(q[f]/.3).astype(int); G=np.zeros((int(W/.3)+2,int(L/.6)+3),bool); G[iu,iq.clip(0,G.shape[1]-1)]=1
                lab,N=nd.label(nd.binary_closing(np.pad(G,2),np.ones((3,3)))[2:-2,2:-2],np.ones((3,3)))
                for j in range(1,N+1):
                    A=np.argwhere(lab==j); u0,u1=A[:,0].min()*.3-W/2,(A[:,0].max()+1)*.3-W/2; q0,q1=A[:,1].min()*.3,(A[:,1].max()+1)*.3
                    if not(.9<u1-u0<3.6 and .8<q1-q0) : continue
                    q1=min(q1,L/2-.35)
                    for uo in np.arange((u0+u1)/2-.3,(u0+u1)/2+.31,.15):
                        for dw in (1.4,1.7,2.,2.4,2.8,3.2):
                            if not(.7<dw/(u1-u0)<1.7): continue
                            I=m&(abs(u-uo)<dw/2)&(q>.3)&(q<q1)&(r>-.3); 
                            if I.sum()<10: continue
                            for kk in (.5,.75,1.):
                                o=abs(u-uo); h=np.median((y+o*kk)[I&(r>.25)]) if (I&(r>.25)).sum()>5 else 0
                                roof=rh-(rh-e)*q1/(L/2)
                                if not(roof+.7<h+0 and h<=rh+.1): continue
                                M=np.maximum(t,h-o*kk); er0=np.minimum(abs(y-t),.5)[I].sum(); er1=np.minimum(abs(y-M),.5)[I].sum(); good=(abs(y-M)[I]<.22).mean(); g=er0-er1-.02*I.sum()
                                if good>.62 and g>2 and (best is None or g>best[0]): best=(g,[n,sd,round(float(uo),2),dw,round(float(q1),2),0,kk,round(float(h),2)],good)
        if not best: break
        out.append(best[1])
    return out
def settle(F,P=None,g=0):
    '''a small gable that runs on to the eave is no dormer but a gable of the front wall: a wing of its own; and wings of a few hands' breadths go'''
    R=F['r']; keep=[]
    for d in F['dm']:
        w=R[d[0]]; e=max(F['e'],w[7] if len(w)>7 else 0); n,sd,uo,dw,q,lean,kk,h=d
        if lean or q<w[3]/2-.62 or h-e<.4 or w[6] not in (0,4): keep.append(d); continue
        W=min(2*(h-e)/max(kk,.35),dw*1.6,2*(w[2]/2-abs(uo))); L=w[3]/2; ca,sa=math.cos(w[4]),math.sin(w[4]); v=sd*L/2
        e=max(e,h-.72*W)
        R.append([round(w[0]+uo*ca-v*sa,2),round(w[1]+uo*sa+v*ca,2),round(L,2),round(W,2),round((w[4]+math.pi/2)%math.pi,3),h,0]+([round(e,2)] if e>F['e'] else []))
    F['dm']=keep; bad=[n for n,w in enumerate(R) if n and w[2]*w[3]<1.6 or min(w[2],w[3])<.6]
    if bad and len(bad)<len(R):
        to={}; j=0
        for n in range(len(R)):
            if n not in bad: to[n]=j; j+=1
        F['dm']=[[to[d[0]]]+d[1:] for d in F['dm'] if d[0] in to]; F['r']=[w for n,w in enumerate(R) if n not in bad]
    F['gone']=len(bad); R=F['r']; F['cut']=0
    for d in F['dm']: w=R[d[0]]; m=max(0,(w[2]-d[3])/2); d[2]=round(min(max(d[2],-m),m),2); d[3]=min(d[3],w[2])
    for w in R:                                    # no steeper than roofs are: the rest is wall
        e=max(F['e'],w[7] if len(w)>7 else 0)
        if w[6]!=2 and w[5]-e>.74*w[3]: w[7:]=[round(w[5]-.72*w[3],2)]
    for n,w in enumerate(R):                       # a side gable that comes out again just behind the ridge it runs into is cut off there
        if w[6] not in (0,1,4) or len(R)<2 or any(d[0]==n for d in F['dm']): continue
        oth=[q for m,q in enumerate(R) if m!=n]; dm=[]; ca,sa=math.cos(w[4]),math.sin(w[4])
        for sg in (1,-1):
            h0=min(w[3],w[2])/2 if w[6]==1 else 0; S=h0+np.arange(0,min(4,w[2]*.6-h0),.1); x=w[0]+sg*(w[2]/2-S)*ca; z=w[1]+sg*(w[2]/2-S)*sa; t=top(F['e'],oth,dm,x,z)[0]; pr=w[5]-t
            if len(S)<3 or pr[0]<.02: continue
            k=np.argmax(pr<=.12)
            if pr[k]>.12: continue
            if pr[0]>.6 or S[k]-h0>1.6:            # further out only where the lidar shows nothing of it
                if P is None or not len(P): continue
                u=((P[:,0]-w[0])*ca+(P[:,1]-w[1])*sa)*sg; v=-(P[:,0]-w[0])*sa+(P[:,1]-w[1])*ca; m=(abs(v)<.45)&(u>w[2]/2-S[k])&(u<w[2]/2-h0)
                if m.sum()<5: continue
                if np.median(P[m,2]-g-top(F['e'],oth,dm,P[m,0],P[m,1])[0])>.35*pr[:k+1].mean(): continue
            c=float(S[k])+.05-h0; w[0]=round(w[0]-sg*c/2*ca,2); w[1]=round(w[1]-sg*c/2*sa,2); w[2]=round(w[2]-c,2); F['cut']+=1
    return F


S = 250     # the lidar is read in squares of this size


def points(B):
    """Points within two metres of each building: x, z, height, class, number of returns."""
    import laspy, requests
    from laspy.copc import Bounds
    R = json.load(open('tools/regions/pa.json')); L = R['lidar']; ox, oz = R['origin']; dx, dz = R.get('lidar_shift', (0, 0)); ox += dx; oz -= dz; cell = collections.defaultdict(list); out = {i: [] for i in B}
    for i, b in B.items():
        P = Polygon(np.array(b['p']).reshape(-1, 2)).buffer(2); x0, z0, x1, z1 = P.bounds
        for a in range(int(x0 // S), int(x1 // S) + 1):
            for c in range(int(z0 // S), int(z1 // S) + 1): cell[a, c].append((i, P))
    for row in requests.get(L['base'] + L['index'], timeout=120).text.splitlines()[1:]:
        n, rest = row.split(',', 1); v = [float(q) for q in re.findall(r'-?\d+\.?\d*', rest.replace('np.float64', ''))]; mine = [k for k in cell if v[0] < (k[0] + 1) * S + ox and v[1] > k[0] * S + ox and v[2] < oz - k[1] * S and v[3] > oz - (k[1] + 1) * S]
        if not mine: continue
        with laspy.CopcReader.open(L['base'] + n.strip()) as r:
            for k in mine:
                q = r.query(Bounds(mins=np.array([k[0] * S + ox, oz - (k[1] + 1) * S]), maxs=np.array([(k[0] + 1) * S + ox, oz - k[1] * S]))); x, z = np.asarray(q.x) - ox, oz - np.asarray(q.y)
                y, c, nr = np.asarray(q.z, np.float32), np.asarray(q.classification), np.asarray(q.number_of_returns)
                for i, P in cell[k]:
                    a = P.bounds; m = np.flatnonzero((x > a[0]) & (x < a[2]) & (z > a[1]) & (z < a[3])); m = m[contains_xy(P, x[m], z[m])]
                    if len(m): out[i].append(np.stack([x[m], z[m], y[m], c[m], nr[m]], 1).astype(np.float64))
    return {i: np.concatenate(v) for i, v in out.items() if v}




def roof(a):
    b, P = a; f = fit(b, P, starts=4)
    if not f or f['good'] < .8 or f['share'] < .5: return b['i'], None        # a tree over it, or built later than 2017
    f['E'] = [list(map(float, e)) for e in f['E']]; F = conv(b, f); F['dm'] = F['dm'] + dormers(b, F, P); F = settle(F, P, b['g']); return b['i'], {k: F[k] for k in ('r', 'dm', 'e')}


def main():
    from part import part
    name = sys.argv[1]; only = {int(i) for i in sys.argv[2].split(',')} if len(sys.argv) > 2 else None; inn, path = part([name]), f'tools/regions/pa-roofs-{name}.json'
    D = json.load(open(path, encoding='utf8')) if os.path.exists(path) else dict(about='', roofs={}); B = {}
    for g in glob.glob('public/data-pa/c/*.json'):
        for b in json.load(open(g, encoding='utf8')).get('b', []):
            if (b['i'] in only if only else str(b['i']) not in D['roofs'] and inn(np.mean(b['p'][::2]), np.mean(b['p'][1::2]))) and b['s'] in ('house', 'shed') and not b.get('mo'): B[b['i']] = b
    P = points(B)
    with mp.Pool(max(1, os.cpu_count() - 1)) as p:
        for i, r in p.imap_unordered(roof, [(B[i], P[i]) for i in P]):
            if r: D['roofs'][str(i)] = r
    save(D, path); print(len(P), 'buildings with points,', len(D['roofs']), 'roofs in the list')


def save(D, path):
    row = lambda v: json.dumps(v, separators=(',', ':'))
    open(path, 'w', encoding='utf8').write('{"about":' + json.dumps(D['about'], ensure_ascii=False) + ',\n"roofs":{\n' + ',\n'.join(f'"{k}":{row(D["roofs"][k])}' for k in sorted(D['roofs'], key=int)) + '\n}}\n')


if __name__ == '__main__': main()
