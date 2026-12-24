import requests,json,os,time
from pyproj import Transformer
from region import R,W,S,E,N
from fetch_checks import check_extent,holes,get_tile
A='uw-sim-data-fetch/0.1';s=requests.Session();s.headers['User-Agent']=A
def jget(u,**p):
    for i in range(6):
        try:
            r=s.get(u,params=p,timeout=120)
            if r.ok and r.content: return r.json()
        except Exception as e: print('retry',e)
        time.sleep(3)
    raise SystemExit('fail '+u)
# Seattle building outlines 2023
if R['outlines']=='seattle' and not os.path.exists('sea_outlines.geojson'):
    U='https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query'
    fs=[]
    while True:
        j=jget(U,where='1=1',geometry=f'{W},{S},{E},{N}',geometryType='esriGeometryEnvelope',inSR=4326,outSR=4326,spatialRel='esriSpatialRelIntersects',outFields='OUTLINE_ID,PIN,COMMENT_',f='geojson',resultOffset=len(fs),resultRecordCount=2000,orderByFields='OBJECTID')
        fs+=j['features']
        if len(j['features'])<2000: break
    json.dump({'type':'FeatureCollection','features':fs},open('sea_outlines.geojson','w'));print('outlines',len(fs))
# 3DEP DTM, 2 m, EPSG:32610
t=Transformer.from_crs(4326,32610,always_xy=True)
xs,ys=zip(*[t.transform(x,y) for x in(W,E) for y in(S,N)])
x0,x1=int(min(xs))//10*10,int(max(xs))//10*10+10;y0,y1=int(min(ys))//10*10,int(max(ys))//10*10+10
print('utm',x0,y0,x1,y1)
check_extent({'x0':x0,'y0':y0,'x1':x1,'y1':y1})
D=R.get('dem') or {}
if D.get('kind')=='usgs1m' and not os.path.exists('dtm.tif'):
    # USGS 1 m elevation tiles made from the same flight as the region's lidar, so roof heights and ground agree. Tiles are 10 km squares named by their top left corner, with a 6 m collar.
    import numpy as np,tifffile,cv2
    C=D.get('cache','../cache');os.makedirs(C,exist_ok=True);o=np.full((y1-y0,x1-x0),np.nan,np.float32);fail=[]
    for tx in range(x0//10000,(x1-1)//10000+1):
        for ty in range(y0//10000+1,(y1-1)//10000+2):
            for q in [D,*D.get('also',[])]:   # `also`: other surveys, which fill what the first one did not fly
                n=q['name'].format(x=tx,y=ty);f=os.path.join(C,n)
                if not os.path.exists(f):
                    g=get_tile(s,q['base']+n,f)
                    if g=='404': print('no tile',n);continue   # not published: the set stops offshore
                    if g: fail.append(n);continue
                t=tifffile.imread(f);L,T=tx*10000-6,ty*10000+6   # left and top edge of the tile
                c0,c1,r0,r1=max(x0-L,0),min(x1-L,t.shape[1]),max(T-y1,0),min(T-y0,t.shape[0])
                if c1<=c0 or r1<=r0: continue
                v=t[r0:r1,c0:c1].astype(np.float32);v[v<-1e4]=np.nan;d=o[r0+y1-T:r1+y1-T,c0+L-x0:c1+L-x0];d[np.isnan(d)]=v[np.isnan(d)]
    holes('elevation tiles',fail)
    bad=np.isnan(o);print('dem coverage',1-bad.mean())
    if bad.all(): raise SystemExit('no elevation tiles over this area')
    if bad.any(): o[bad]=np.nanmin(o)   # the tiles stop offshore; open water sits at the lowest, flattened level
    tifffile.imwrite('dtm.tif',cv2.resize(o,((x1-x0)//2,(y1-y0)//2),interpolation=cv2.INTER_AREA))
if not os.path.exists('dtm.tif'):
    w,h=(x1-x0)//2,(y1-y0)//2
    j=jget('https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage',bbox=f'{x0},{y0},{x1},{y1}',bboxSR=32610,imageSR=32610,size=f'{w},{h}',format='tiff',pixelType='F32',interpolation='RSP_BilinearInterpolation',f='json')
    print(j);open('dtm.tif','wb').write(s.get(j['href'],timeout=200).content)
json.dump({'x0':x0,'y0':y0,'x1':x1,'y1':y1},open('extent.json','w'))
import tifffile;a=tifffile.imread('dtm.tif');print(a.shape,a.min(),a.max())
