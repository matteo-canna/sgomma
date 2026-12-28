# Ritaglia attorno a ogni circuito: edifici, acqua, usi del suolo, boschi, altezze.
import pickle,io,sys,time,math,os,json,numpy as np,pyarrow as pa,pyarrow.parquet as pq,struct; from concurrent.futures import ThreadPoolExecutor
from indice import rng
D={f['properties']['id']:f for f in json.load(open('../f1/c.geojson'))['features']}; C={}; exec([l for l in open('../f1/piste.py').read().split('\n') if l.startswith('C = dict')][0],globals())
class F(io.RawIOBase):
    def __init__(s,k,z): s.k,s.z,s.p=k,z,0
    def readable(s): return True
    def seekable(s): return True
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.z+o; return s.p
    def tell(s): return s.p
    def size(s): return s.z
    def read(s,n=-1): n=s.z-s.p if n<0 else n; b=rng(s.k,s.p,s.p+n-1) if n else b''; s.p+=len(b); return b
def box(k,m=900):
    g=np.array(D[C[k][0]]['geometry']['coordinates'],float)[:,:2]; dy=m/110540; dx=m/111320/np.cos(np.radians(g[0,1])); return g[:,0].min()-dx,g[:,0].max()+dx,g[:,1].min()-dy,g[:,1].max()+dy
def get(a):
    k,t=a; out=f'dati/{k}-{t}.parquet'
    if os.path.exists(out): return f'{k} {t} gia'
    T=time.time(); x0,x1,y0,y1=box(k); parts=[]; ng=0
    for key,z,gs,n in IX[t]:
        g=[i for i,a0,a1,b0,b1,_ in gs if a0<=x1 and a1>=x0 and b0<=y1 and b1>=y0]
        if not g: continue
        f=pq.ParquetFile(pa.PythonFile(F(key,z),mode='r'),pre_buffer=True); names=f.schema_arrow.names; cols=[c for c in ('geometry','bbox','height','num_floors','class','subtype','roof_shape','names','cartography','surface') if c in names]
        for i in g:
            tb=f.read_row_group(i,columns=cols); ng+=1; b=tb['bbox'].combine_chunks(); xm,xM,ym,yM=[np.asarray(b.field(c)) for c in ('xmin','xmax','ymin','ymax')]; tb=tb.filter(pa.array((xm<=x1)&(xM>=x0)&(ym<=y1)&(yM>=y0)))
            if 'names' in tb.column_names: tb=tb.set_column(tb.column_names.index('names'),'nome',pa.array([(v or {}).get('primary') for v in tb['names'].to_pylist()],pa.string()))
            if tb.num_rows: parts.append(tb.drop(['bbox']))
    if parts: pq.write_table(pa.concat_tables(parts,promote_options='default'),out)
    return f'{k} {t} {sum(p.num_rows for p in parts)} righe, {ng} blocchi, {time.time()-T:.0f}s'
if __name__=='__main__':
    ts=sys.argv[1].split(','); ks=sys.argv[2].split(',') if len(sys.argv)>2 else list(C); IX={t:pickle.load(open(f'indice-{t}.pkl','rb')) for t in ts}
    with ThreadPoolExecutor(8) as P:
        for r in P.map(lambda a:(lambda:get(a))() ,[(k,t) for t in ts for k in ks]): print(r,flush=True)
    print('FINE')
