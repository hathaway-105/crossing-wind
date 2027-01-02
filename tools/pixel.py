# 像素繪圖核心：曲線管狀身體、團塊、多邊形、鰭、音符（90x73 格，輸出時放大 3 倍）
import sys,math
import os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
import figures as F, make_art as M
GW,GH,hx=F.GW,F.GH,F.hx;X,Y=F.GX,F.GY;A_=lambda x:np.array(x,float)
PE=['1c2c50','4a78a4','8cc4d8','cdeef0','ffffff'];TE=['08283c','0e5468','1c8c94','4cc8bc','b4f4dc'];NV=['080c24','141c48','26346c','4058a0','7c98d8'];VI=['1c1040','3c2478','6c48b0','a484e0','dcc8ff'];CO=['4c0c30','98204c','e04c70','ff94a0','ffd8d4'];GO=['4c3010','94641c','d8a03c','f8d878','fff8d0'];BL=['04060e','0a1020','141c34','24304c','3c4c70'];SL=['28304c','566484','8c9cb8','c4d0e0','ffffff'];IN=hx('0a0814');TO=hx('fff6e0');NE=hx('5cecff');PK=hx('ff6ca8')
SK=['8c4c50','d09080','f0c0a4','fde0c8','fff2e4'];WT=['1c4470','3c8cb8','7cccdc','bcf0f0','f4ffff'];VH=['1c0c40','40207c','7040b4','a878e0','dcb8ff'];RH=['580c28','a02040','dc4858','ff8c80','ffd0b8'];GH_=['08301c','0f6438','2ca45c','78dc8c','d8ffd4'];BH=['102c40','205c74','3c98ac','7cccd4','d0f8f4'];YH=['6c4010','b47c20','ecb840','ffe07c','fffad0'];SH=['485074','8490b4','b8c4dc','e4ecf8','ffffff']
class Be:
    def __init__(s):s.im=np.zeros((GH,GW,3));s.m=np.zeros((GH,GW),bool);s.f=F.Fig(np.random.default_rng(1));s.f.im=s.im;s.f.m=s.m
    def _w(s,m,i,c):C=np.array([hx(k) for k in c]);s.im[m]=C[np.clip(i,0,4)[m]];s.m|=m
    def tube(s,P,w0,w1,c,far=0,fin=None,sc=False,mid=None):
        """沿曲線的管狀身體：法線受光，末端可變細"""
        P=[A_(p) for p in P];Q=[]
        E=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]
        for a,b,c_,d in zip(E,E[1:],E[2:],E[3:]):
            for t in np.linspace(0,1,14,endpoint=False):Q.append(.5*((2*b)+(c_-a)*t+(2*a-5*b+4*c_-d)*t*t+(3*b-a-3*c_+d)*t**3))
        Q=np.array(Q+[P[-1]]);n=len(Q);T=np.gradient(Q,axis=0);T/=np.hypot(*T.T)[:,None]+1e-6;u=np.linspace(0,1,n);w=w0+(w1-w0)*u
        if mid:w=w+mid*np.sin(u*math.pi)
        D=np.hypot(X[...,None]-Q[:,0],Y[...,None]-Q[:,1])/np.maximum(w/2,.55);k=D.argmin(-1);d=D.min(-1);m=d<=1
        nx,ny=(X-Q[k,0])/np.maximum(w[k]/2,.55),(Y-Q[k,1])/np.maximum(w[k]/2,.55);l=-(nx*.35+ny*.85);i=np.where(l>.55,4,np.where(l>-.05,3,np.where(l>-.6,2,1)))
        if sc:i=np.where(m&((k//3+(nx*2).round().astype(int))%3==0)&(l<.5),i-1,i)
        s._w(m,i-far,c)
        return Q,T
    def blob(s,cx,cy,rx,ry,c,rot=0,far=0):
        x,y=X-cx,Y-cy;a=x*math.cos(rot)+y*math.sin(rot);b=-x*math.sin(rot)+y*math.cos(rot);d=(a/rx)**2+(b/ry)**2;m=d<=1;l=-(x/rx*.35+y/ry*.85)
        s._w(m,np.where(l>.55,4,np.where(l>-.05,3,np.where(l>-.6,2,1)))-far,c)
    def poly(s,P,c,far=0,sh=1):
        m=s.f.mask([tuple(map(float,p)) for p in P],False)
        if not m.any():return
        ys=np.where(m)[0];v=(Y-ys.min())/(np.ptp(ys)+1);i=np.where(v<.25,4,np.where(v<.65,3,2)) if sh else np.full(m.shape,3);i=np.where(m&~np.roll(m,-1,0),1,i);s._w(m,i-far,c)
    def fan(s,o,a0,a1,r,c,n=5,far=0,ridge=None):
        """鰭：放射狀骨刺加膜"""
        o=A_(o);P=[o];A=np.linspace(a0,a1,n)
        for i,a in enumerate(A):
            P.append(o+A_([math.cos(a),math.sin(a)])*r)
            if i<n-1:b=(a+A[i+1])/2;P.append(o+A_([math.cos(b),math.sin(b)])*r*.78)
        s.poly(P,c,far)
        for a in A:s.f.line(o,o+A_([math.cos(a),math.sin(a)])*(r-1),hx(c[max(0,1-far)]) if ridge is None else ridge,1)
    def mouth(s,x,y,w,h,rot=0,lip=CO,tongue=True,t=None):
        """嘴：唇、口腔、尖牙、舌"""
        a=(X-x)*math.cos(rot)+(Y-y)*math.sin(rot);b=-(X-x)*math.sin(rot)+(Y-y)*math.cos(rot);q=np.clip(1-(a/(w/2))**2,0,1);e=h/2*q**.6
        L=(np.abs(a)<w/2+1)&(np.abs(b)<h/2*np.clip(1-(a/(w/2+1.4))**2,0,1)**.6+1.1);s._w(L,np.where(b<0,3,2),lip);I=(np.abs(a)<w/2)&(np.abs(b)<e);s.im[I]=hx('1c0418');s.m|=L|I
        if tongue and h>=5:
            g=I&(((a-w*.05)/(w*.24))**2+((b-h*.34)/(h*.3))**2<1);s.im[g]=hx('e0487c');g2=g&(b<h*.2);s.im[g2]=hx('ff8cac')
        p=2.6 if w>12 else 2.;tr=np.abs((a/p)%1-.5)*2;hgt=(h*.34 if h>4 else 1.);s.im[I&((b<-e+hgt*(1-tr)+.35)|(b>e-hgt*.8*(tr)-.1))]=TO
    def note(s,x,y,k=0,c=NE,z=1):note(s.im,x,y,k,c,z,s.m)
def note(l,x,y,k=0,c=NE,z=1,m=None):
    """音符：0 八分、1 連音、2 四分、3 十六分"""
    o=[]
    def head(a,b):o.extend([(a+i,b+j) for i in range(-1,2) for j in(0,1)]+[(a,b-1),(a+1,b-1)] if z==1 else [(a+i,b+j) for i in range(-2,3) for j in range(-1,2)]+[(a,b-2),(a+1,b-2),(a-1,b+2)])
    st=6*z+1
    if k==1:
        head(x,y);head(x+6*z,y-1)
        for j in range(st):o+=[(x+z,y-1-j),(x+7*z,y-2-j)]
        for i in range(6*z+1):o+=[(x+z+i,y-st-(i//(4*z))),(x+z+i,y-st+1-(i//(4*z)))]
    else:
        head(x,y);o+=[(x+z,y-1-j) for j in range(st)]
        if k in(0,3):o+=[(x+z+1,y-st+1),(x+z+2,y-st+2),(x+z+2,y-st+3)]+([(x+z+1,y-st+2)] if z>1 else [])
        if k==3:o+=[(x+z+1,y-st+3),(x+z+2,y-st+4)]
    o={(int(a),int(b)) for a,b in o}
    for a,b in o:
        for d,e in((1,0),(0,1),(-1,0),(0,-1)):
            p=(a+d,b+e)
            if p not in o and 0<=p[0]<GW and 0<=p[1]<GH:l[p[1],p[0]]=l[p[1],p[0]]*.35
    for a,b in o:
        if 0<=a<GW and 0<=b<GH:
            l[b,a]=c
            if m is not None:m[b,a]=True
def halo(l,x,y,r,c,k=.7):g=np.exp(-((X-x)**2+(Y-y)**2)/(r*r))[...,None]*k;return l*(1-g)+A_(c)*g
def put(l,b,sh=True):
    """把人物貼到背景上，加一圈深色外框"""
    o=np.zeros_like(b.m)
    for a,c in((0,1),(0,-1),(1,0),(-1,0)):o|=np.roll(b.m,(a,c),(0,1))
    l[o&~b.m]=l[o&~b.m]*.25+A_([10,8,20])*.5;l[b.m]=b.im[b.m];return l
