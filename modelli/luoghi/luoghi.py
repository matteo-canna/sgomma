# Dai dati aperti (Overture/OpenStreetMap, quote Terrarium) ai dintorni veri di ogni circuito, nella scala del gioco: src/contenuti/luoghi/<id>.json
import sys,json,base64,os,shapely.affinity,numpy as np,pyarrow.parquet as pq,shapely; from shapely import wkb; from shapely.geometry import Polygon,LineString; from PIL import Image,ImageDraw
from allinea import Map,C,P
ALT=dict(monaco=24,baku=19,singapore=45,lasvegas=16,miami=9,madrid=16,melbourne=8,montreal=12,messico=8,interlagos=7,shanghai=10,yasmarina=14,lusail=8,sepang=8) # altezza tipica di chi non la dichiara
CLS=dict(apartments='a',residential='a',dormitory='a',house='h',detached='h',semidetached_house='h',terrace='h',bungalow='h',farm='h',cabin='h',hotel='c',commercial='c',office='c',retail='c',supermarket='c',industrial='i',warehouse='i',manufacture='i',hangar='i',barn='i',church='k',chapel='k',cathedral='k',mosque='k',roof='r',carport='r',stadium='s',grandstand='g')
def tab(k,t):
    f=f'dati/{k}-{t}.parquet'
    if not os.path.exists(f): return []
    b=pq.read_table(f).to_pydict(); n=len(b['geometry']); return [dict(g=wkb.loads(b['geometry'][i]),c=b['class'][i],u=b['subtype'][i],h=b.get('height',[None]*n)[i],f=b.get('num_floors',[None]*n)[i],n=b.get('nome',[None]*n)[i]) for i in range(n)]
def polys(g): return [g] if g.geom_type=='Polygon' else [p for q in g.geoms for p in polys(q)] if hasattr(g,'geoms') else []
def one(k):
    m=Map(k); pts=np.array(P[k]['points'],float); half,wall=P[k]['half'],P[k]['wall']; road=LineString(np.vstack([pts,pts[:1]])); lo,hi=pts.min(0),pts.max(0); cen=(lo+hi)/2; span=(hi-lo).max()+300; n=int(np.ceil(span/6))+1; cell=span/(n-1); org=cen-span/2
    ll=m.unplane((np.array([[a,b] for a in (org[0]-60,org[0]+span+60) for b in (org[1]-60,org[1]+span+60)])*[-1,1]-m.t)@m.R.T/m.s); clip=shapely.box(ll[:,0].min(),ll[:,1].min(),ll[:,0].max(),ll[:,1].max())
    dens=lambda r:m(np.asarray(r)[:,:2]); im=Image.new('L',(n*2,n*2),ord('.'))
    def paint(items,ch,line=0):
        mk=Image.new('L',im.size,0); d=ImageDraw.Draw(mk); px=lambda r:[tuple(v) for v in ((dens(r)-org)/cell*2+0.5)]
        for g in items:
            try: g=shapely.make_valid(g).intersection(clip)
            except Exception: continue
            for p in polys(g):
                p=p.segmentize(0.0004)
                if len(p.exterior.coords)>3: d.polygon(px(p.exterior.coords),fill=1); [d.polygon(px(r.coords),fill=0) for r in p.interiors]
            if line and 'Line' in g.geom_type: [d.line(px(q.segmentize(0.0004).coords),fill=1,width=line) for q in (g.geoms if hasattr(g,'geoms') else [g])]
        a=np.array(im); a[np.array(mk)>0]=ord(ch); im.paste(Image.fromarray(a))
    U,L,W,I=[tab(k,t) for t in ('land_use','land','water','infrastructure')]; pick=lambda T,*c:[o['g'] for o in T if o['c'] in c]
    paint(pick(U,'residential','commercial','industrial','retail','school','construction','railway','works','brownfield'),'p'); paint(pick(U,'farmland','meadow','orchard','farmyard','vineyard'),'o'); paint(pick(U,'grass','park','garden','fairway','rough','golf_course','recreation_ground','cemetery','village_green')+pick(L,'grassland','grass'),'g'); paint(pick(L,'scrub','heath','shrubbery','shrub'),'s'); paint(pick(L,'forest','wood'),'f'); paint(pick(L,'sand','beach')+pick(U,'bunker'),'d'); paint(pick(L,'bare_rock','scree','shingle'),'r'); paint(pick(U,'pedestrian','plaza')+pick(I,'parking'),'p'); paint(pick(U,'pitch','track','green'),'t')
    paint([o['g'] for o in W if o['c'] not in ('swimming_pool','fountain','wastewater','stream','ditch','drain','spring','waterfall','bay','strait','sea','gulf')],'w',2); paint(pick(I,'pier','breakwater','quay'),'m',2)
    gr=np.array(im)[::2,::2]; flat=gr.ravel(); cut=np.flatnonzero(np.r_[True,flat[1:]!=flat[:-1]]); ln=np.diff(np.r_[cut,len(flat)]); rle=''.join(chr(flat[c])+(str(v) if v>1 else '') for c,v in zip(cut,ln))
    pools=[[round(float(v),1) for v in (*c,s)] for g in pick(W,'swimming_pool') for c,s in [(m(np.array([[g.centroid.x,g.centroid.y]]))[0],np.sqrt(max(1,shapely.area(Polygon(m.plane(np.array(polys(g)[0].exterior.coords)[:,:2])))))*m.s if polys(g) else 0)] if s>5 and wall+s<road.distance(shapely.Point(c))<130]
    # edifici
    out=[]; stands=[]; names=[]; ku=max(m.s,0.78)
    for o in tab(k,'building'):
        for p in polys(o['g'])[:3]:
            e=np.array(p.exterior.coords)[:,:2]; area=Polygon(m.plane(e)).area; q=Polygon(m(e))
            if not q.is_valid: q=q.buffer(0)
            if q.is_empty or q.geom_type!='Polygon' or area<45: continue
            d=q.distance(road); 
            if o['c']=='grandstand' or (o['n'] and any(w in o['n'].lower() for w in ('tribun','grandstand','grada'))):
                c=q.minimum_rotated_rectangle; cc=np.array(c.exterior.coords); a=np.hypot(*(cc[1]-cc[0])); b=np.hypot(*(cc[2]-cc[1])); w=max(a,b)
                if d<70: u=road.project(q.centroid)/road.length; tp=road.interpolate(u,normalized=True); tq=road.interpolate((u+0.002)%1,normalized=True); t=np.array([tq.x-tp.x,tq.y-tp.y]); v=np.array([q.centroid.x-tp.x,q.centroid.y-tp.y]); stands.append([round(float(u),4),1 if -t[1]*v[0]+t[0]*v[1]>0 else -1,round(float(w)),round(float(d))]); continue
            h=o['h'] or (o['f'] or 0)*3.2 or (5 if o['c'] in ('roof','carport') else 7 if area<170 else 9 if o['c'] in ('industrial','warehouse','hangar') else ALT.get(k,8)*(0.75+0.5*((int(area*7)%10)/10)))
            if o['n'] and d<260: names.append((o['n'],round(q.centroid.x),round(q.centroid.y),round(h),round(area)))
            if d>((420 if k in ('monaco','interlagos') else 320 if k in ('messico','melbourne','baku','zandvoort') else 170) if h<30 else 420): continue
            tries=0
            while q.distance(road)<wall+2.6 and tries<9: # la strada è più larga del vero: ci si scosta, poi ci si restringe
                near=road.interpolate(road.project(q.centroid)); v=np.array([q.centroid.x-near.x,q.centroid.y-near.y]); r=np.hypot(*v)
                if r<1: break
                q=shapely.affinity.translate(q,*(v/r*3)) if tries<6 else shapely.affinity.scale(q,0.8,0.8); tries+=1
            if q.distance(road)<wall+2.6: continue
            q=q.simplify(1.1 if q.area>120 else 1.6); 
            if q.geom_type!='Polygon' or len(q.exterior.coords)>19: q=q.simplify(2.6)
            if q.area<14 or q.geom_type!='Polygon': continue
            q=shapely.geometry.polygon.orient(q,1); v=np.round(np.array(q.exterior.coords)[:-1]*2).astype(int); score=q.distance(road)-min(h,60)*1.2-min(q.area,900)*0.03; out.append((score,[CLS.get(o['c'],'o'),round(h*ku,1),*v[0].tolist(),*np.diff(v,axis=0).ravel().tolist()]))
    out.sort(key=lambda t:t[0]); out=[b for _,b in out[:1500 if k=='monaco' else 1100 if k in('baku','interlagos','messico','melbourne') else 620]]
    trees=[m(np.array([[g.x,g.y]]))[0] for g in pick(L,'tree') if g.geom_type=='Point']; trees=[t for t in trees if wall+3<road.distance(shapely.Point(t))<120]; step=max(1,len(trees)/500); trees=[[round(float(v)) for v in trees[int(i*step)]] for i in range(int(len(trees)/step))]
    # quote vere: differenza rispetto alla strada lì vicino (int8, metri per `k`), e montagne all'orizzonte
    Z=np.load(f'dati/{k}-quote.npz'); 
    def sample(A,v,ll): z,a,c=v; nn=2**z; x=((ll[:,0]+180)/360*nn-a)*256; y=((1-np.arcsinh(np.tan(np.radians(ll[:,1])))/np.pi)/2*nn-c)*256; x=np.clip(x,0,A.shape[1]-1.01); y=np.clip(y,0,A.shape[0]-1.01); i,j=x.astype(int),y.astype(int); f,g=x-i,y-j; return (A[j,i]*(1-f)+A[j,i+1]*f)*(1-g)+(A[j+1,i]*(1-f)+A[j+1,i+1]*f)*g
    V=Z['vicino'].astype(float); V=np.clip(V,np.percentile(V,.3),None); 
    for _ in range(4): V[1:-1,1:-1]=(V[1:-1,1:-1]+V[:-2,1:-1]+V[2:,1:-1]+V[1:-1,:-2]+V[1:-1,2:])/5
    inv=lambda g:m.unplane((np.asarray(g)*[-1,1]-m.t)@m.R.T/m.s); q=np.array([[org[0]+span*i/47,org[1]+span*j/47] for j in range(48) for i in range(48)]); hz=sample(V,Z['v'],inv(q)); line=np.array([[*road.interpolate(i/300,normalized=True).coords[0]] for i in range(300)]); hr=sample(V,Z['v'],inv(line)); w=1/(((q[:,None]-line[None])**2).sum(2)+60)**2; dh=(hz-(w*hr).sum(1)/w.sum(1))*max(m.s,0.7); kq=max(1,np.abs(dh).max()/126)
    base=np.median(hr); hor=[]; co=inv(np.array([cen]))[0]
    for a in range(72):
        t=a/72*2*np.pi; row=[]
        for km in (1.0,1.6,2.5,4,6.5,10,15): g=m.unplane(m.plane(co[None])+(np.array([[-np.cos(t),np.sin(t)]])@m.R.T)*km*1000); row.append(sample(Z['lontano'],Z['l'],g)[0]-base)
        hor.append([round(float(v)) for v in row])
    json.dump(dict(fonte='© OpenStreetMap, Overture Maps',scala=round(float(m.s),3),griglia=[round(float(org[0]),1),round(float(org[1]),1),round(float(cell),3),n],suolo=rle,quote=[round(float(kq),3),base64.b64encode(np.round(dh/kq).astype(np.int8).tobytes()).decode()],orizzonte=hor,edifici=out,alberi=trees,tribune=stands,piscine=pools[:60]),open(f'out/{k}.json','w'),separators=(',',':'),ensure_ascii=False)
    json.dump(names,open(f'out/{k}.nomi','w'),ensure_ascii=False,indent=0)
    I2=Image.fromarray(np.array([dict(zip('.gfwsdrpotm',[(200,205,190),(150,200,110),(60,130,60),(70,140,210),(150,170,90),(235,215,160),(150,140,130),(180,180,185),(215,205,130),(90,190,120),(120,120,130)]))[chr(c)] for c in flat],np.uint8).reshape(n,n,3)).resize((900,900),0); d=ImageDraw.Draw(I2); f=lambda a:[tuple(v) for v in (np.asarray(a,float)-org)/span*900]
    for b in out: v=np.cumsum(np.array(b[2:]).reshape(-1,2),0)/2; g=max(30,190-int(b[1]*2)); d.polygon(f(v),fill=(g,60,40))
    d.line(f(np.vstack([pts,pts[:1]])),fill=(20,20,25),width=max(3,int(half*2/span*900))); [d.point(f([t])[0],fill=(0,80,0)) for t in trees]
    for u,s,w,_ in stands: p=road.interpolate(u,normalized=True); x,y=f([[p.x,p.y]])[0]; d.ellipse([x-4,y-4,x+4,y+4],fill=(255,0,200))
    d.text((8,8),k,fill=(0,0,0),font_size=30); I2.transpose(0).save(f'out/{k}.png'); return f'{k:12s} edifici {len(out)} alberi {len(trees)} tribune {len(stands)} piscine {len(pools)} dh {dh.min():.0f}/{dh.max():.0f} oriz {max(max(r) for r in hor)} {os.path.getsize(f"out/{k}.json")>>10} KB'
if __name__=='__main__':
    from multiprocessing import Pool
    with Pool(4) as Q:
        for r in Q.imap_unordered(one,sys.argv[1:] or list(C)): print(r,flush=True)
