# Indice dei blocchi: per ogni file, il riquadro di ciascun gruppo di righe (dai piedi dei parquet).
import re,struct,io,sys,pickle,time,requests,pyarrow.parquet as pq; from concurrent.futures import ThreadPoolExecutor
U='https://overturemaps-us-west-2.s3.amazonaws.com/'; R='release/2026-12-16.0/'; s=requests.Session(); s.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=24,max_retries=4))
def ls(p):
    o=[]; t=''
    while 1:
        x=s.get(U,params={'list-type':2,'prefix':p,**({'continuation-token':t} if t else {})},timeout=40).text; o+=[(k,int(z)) for k,z in re.findall(r'<Key>([^<]+\.parquet)</Key>.*?<Size>(\d+)</Size>',x)]; m=re.search(r'<NextContinuationToken>([^<]+)',x)
        if not m: return o
        t=m[1]
def rng(k,a,b): 
    r=s.get(U+k,headers={'Range':f'bytes={a}-{b}'},timeout=60); r.raise_for_status(); return r.content
def foot(kz):
    k,z=kz; t=rng(k,z-8,z-1); n=struct.unpack('<I',t[:4])[0]; f=rng(k,z-8-n,z-1); md=pq.read_metadata(io.BytesIO(b'PAR1'+f)); out=[]; ix={md.schema.column(i).path:i for i in range(md.num_columns)}
    for g in range(md.num_row_groups):
        r=md.row_group(g); st=[r.column(ix['bbox.'+c]).statistics for c in ('xmin','xmax','ymin','ymax')]; out.append((g,st[0].min,st[1].max,st[2].min,st[3].max,r.num_rows))
    return k,z,out,n
if __name__=='__main__':
    for th,t in [a.split('/') for a in sys.argv[1:]]:
        T=time.time(); L=ls(f'{R}theme={th}/type={t}/'); 
        with ThreadPoolExecutor(20) as P: I=list(P.map(foot,L))
        pickle.dump(I,open(f'indice-{t}.pkl','wb')); print(t,len(L),'file',sum(z for _,z in L)>>30,'GB, gruppi',sum(len(i[2]) for i in I),'piedi MB',sum(i[3] for i in I)>>20,f'{time.time()-T:.0f}s',flush=True)
