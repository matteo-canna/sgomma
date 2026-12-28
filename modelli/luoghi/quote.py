import sys; sys.argv=['x','building','']; exec(open('prendi.py').read().split("if __name__")[0]); import requests; from PIL import Image
s=requests.Session()
def tile(z,x,y):
    p=f'dati/q-{z}-{x}-{y}.png'
    if not os.path.exists(p): r=s.get(f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png',timeout=30); r.raise_for_status(); open(p,'wb').write(r.content)
    a=np.asarray(Image.open(p).convert('RGB'),float); return a[...,0]*256+a[...,1]+a[...,2]/256-32768
def mosaic(k,z,m):
    x0,x1,y0,y1=box(k,m); n=2**z; X=lambda l:(l+180)/360*n; Y=lambda l:(1-np.arcsinh(np.tan(np.radians(l)))/np.pi)/2*n; a,b,c,d=int(X(x0)),int(X(x1)),int(Y(y1)),int(Y(y0)); return np.vstack([np.hstack([tile(z,i,j) for i in range(a,b+1)]) for j in range(c,d+1)]),a,c
for k in C:
    A,a,c=mosaic(k,14,300); B,e,f=mosaic(k,11,16000); np.savez_compressed(f'dati/{k}-quote.npz',vicino=A,v=(14,a,c),lontano=B,l=(11,e,f)); print(k,A.shape,B.shape,round(A.min()),round(B.max()),flush=True)
