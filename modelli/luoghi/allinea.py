# Dalla mappa vera alla pista del gioco: somiglianza più uno spostamento morbido che segue l'asfalto.
import json,numpy as np
D={f['properties']['id']:f for f in json.load(open('../f1/c.geojson'))['features']}; C={}; exec([l for l in open('../f1/piste.py').read().split('\n') if l.startswith('C = dict')][0],globals()); P=json.load(open('../f1/piste.json'))
def rs(p,n): q=np.vstack([p,p[:1]]); s=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; t=np.linspace(0,s[-1],n,endpoint=False); return np.c_[np.interp(t,s,q[:,0]),np.interp(t,s,q[:,1])],s[-1]
def fit(a,b): # b ~ a*s*R+t
    ca,cb=a.mean(0),b.mean(0); u,d,vt=np.linalg.svd((a-ca).T@(b-cb)); R=u@vt; e=1.0
    if np.linalg.det(R)<0: u[:,-1]*=-1; d[-1]*=-1; R=u@vt
    s=d.sum()/((a-ca)**2).sum(); return s,R,cb-s*ca@R
class Map:
    def __init__(m,k):
        g=np.array(D[C[k][0]]['geometry']['coordinates'],float)[:,:2]; g=g[:-1] if np.allclose(g[0],g[-1]) else g; m.o=g[0]; m.c=np.cos(np.radians(g[:,1].mean())); p=m.plane(g); 
        if k=='singapore': p=np.vstack([p[:1],p[1:][::-1]])
        N=900; r,m.lr=rs(p,N); q=np.array(P[k]['points'],float); q=np.c_[-q[:,0],q[:,1]]; q,m.lg=rs(q,N); best=None
        for o in range(0,N,3):
            a=np.roll(r,-o,0); f=fit(a[::6],q[::6]); e=np.hypot(*(a[::6]@f[1]*f[0]+f[2]-q[::6]).T).mean()
            if best is None or e<best[0]: best=(e,o,f)
        r=np.roll(r,-best[1],0); j=np.arange(N)
        for it in range(4): # corrispondenza monotona, poi si rifà la somiglianza
            s,R,t=fit(r,q[j%N]); a=r@R*s+t; w=np.arange(-24,25); cost=np.stack([np.hypot(*(a-q[(np.arange(N)+x)%N]).T)+0.05*abs(x) for x in w],1); off=w[cost.argmin(1)].astype(float); k_=21; off=np.convolve(np.r_[off[-k_:],off,off[:k_]],np.ones(2*k_+1)/(2*k_+1),'valid'); j=np.round(np.arange(N)+off).astype(int)
        m.s,m.R,m.t=fit(r,q[j%N]); m.real=r; m.a=r@m.R*m.s+m.t; m.q=q[j%N]; m.d=m.q-m.a; m.err=np.hypot(*m.d.T); m.half,m.wall=P[k]['half'],P[k]['wall']
    def plane(m,g): g=np.asarray(g,float); return np.c_[(g[...,0].ravel()-m.o[0])*m.c*111320,(g[...,1].ravel()-m.o[1])*110540]
    def unplane(m,p): return np.c_[p[:,0]/m.c/111320+m.o[0],p[:,1]/110540+m.o[1]]
    def sim(m,p): return p@m.R*m.s+m.t
    def __call__(m,g,push=True): # lon/lat -> [x,z] del gioco
        p=m.sim(m.plane(g)); out=np.empty_like(p)
        for i in range(0,len(p),4000):
            q=p[i:i+4000]; r2=((q[:,None]-m.a[None,::3])**2).sum(2); w=1/(r2+100)**1.5; v=(w[...,None]*m.d[None,::3]).sum(1)/w.sum(1)[:,None]; r=np.sqrt(r2.min(1)); fade=np.exp(-(r/350)**2)[:,None]; z=q+v*fade
            if push: # la strada del gioco è più larga: chi le sta accanto si scosta
                near=m.a[::3][r2.argmin(1)]; u=(q-near)/np.maximum(r,1)[:,None]; z=z+u*(np.clip(m.wall+2-7*m.s,0,None)*np.exp(-r/70)*np.clip(r/(6*m.s),0,1))[:,None]
            out[i:i+4000]=z
        out[:,0]*=-1; return out
if __name__=='__main__':
    for k in C: m=Map(k); print(f'{k:12s} scala {m.s:.2f} scarto medio {m.err.mean():.0f} max {m.err.max():.0f} m')
