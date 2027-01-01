# 產生 270x219 的 16-bit 風格卡圖。用法：python3 tools/make_art.py [卡片 id ...]
import json,sys,math,zlib
import numpy as np
from PIL import Image,ImageDraw
from figures import compose
W,H=270,219
Y,X=np.mgrid[0:H,0:W].astype(float)
BAY=np.tile(np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16-.47,(H//4+1,W//4+1))[:H,:W]
hx=lambda s:tuple(int(s[i:i+2],16) for i in(0,2,4))
INK=(14,13,34)
SKY={'red':['18071a','34102a','5c1838','8c2440','c03c40','e46c48','f8a860'],'blue':['0b1038','101a52','152870','1b3c92','2358b4','3580d0','5cb0e4'],
 'green':['04181c','08282c','0e403c','16604c','26845c','4cac70','94d48c'],'yellow':['180f20','30182c','543030','845030','b47c34','dca844','f8dc80']}
NEON={'red':('ff5c6c','ffd8dc'),'blue':('5ce4ff','e0fcff'),'green':('5cf8a8','dcffec'),'yellow':('ffd048','fff6cc')}
SIL={'red':('4c1430','240a20'),'blue':('1f4f9e','12275e'),'green':('0e4c44','062824'),'yellow':('5c3828','2c1a24')}
MAIN={'red':[['3c0c20','781828','b82c34','e85844','ffa070'],['341030','641c48','982c54','d04c64','f88c8c'],['2c1424','5c2030','8c3c34','c06840','e8a060']],
 'blue':[['0c1c50','18388c','2860c0','489ce4','9cdcfc'],['101c44','1c4870','2c7c9c','54b4bc','a8ecdc'],['201c5c','3c388c','6060c0','8c94e4','c8d0fc']],
 'green':[['08302c','105444','1c8058','48b46c','a4e490'],['1c3018','38541c','648428','98b43c','d8e074'],['0c2c3c','14505c','207c78','44ac94','94e0bc']],
 'yellow':[['4c2014','884018','c47420','f0b030','fff088'],['3c2020','704030','a87048','d4a468','f8dca0'],['302438','5c4450','8c7068','c0a888','ecdcb8']]}
NEU=[['1c1c34','343858','5c6484','98a4bc','e0e8f0'],['241c28','443840','70605c','a89888','e4d8c0'],['101428','1c2444','303c64','505c8c','8490b8']]
METAL=['20243c','505c78','8c9cb4','ccd8e4','ffffff'];GOLD=['5c3010','a06018','e0a030','fcd868','fffcc8']
def ramp(v,c,d=.7):
    n=len(c);i=np.clip(np.floor(v*n+BAY*d),0,n-1).astype(int);return np.array([hx(k) for k in c],np.uint8)[i]
class Art:
    def __init__(s,seed,attr):
        s.r=np.random.default_rng(seed);s.attr=attr;s.im=np.zeros((H,W,3),np.uint8);s.mask=np.zeros((H,W),bool)
    def pil(s,f,fig=True):
        I=Image.fromarray(s.im);d=ImageDraw.Draw(I);f(d);n=np.array(I)
        if fig:s.mask|=(n!=s.im).any(2)
        s.im=n
    def outline(s,m):
        e=np.zeros_like(m)
        for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
            q=np.roll(m,(dy,dx),(0,1));e|=q
        s.im[e&~m]=INK;s.mask|=e|m
    def paint(s,h,c,dark=0):
        m=h>-50;s.outline(m);f=np.where(m,h,0);gy,gx=np.gradient(f);gx=np.clip(gx,-2.2,2.2);gy=np.clip(gy,-2.2,2.2)
        v=(-gx*.34+gy*.58+.72)/np.sqrt(gx*gx+gy*gy+1);s.im[m]=ramp(np.clip(v*.9+.07-dark,0,1),c,.55)[m]
    def limb(s,P,R,c,dark=0,n=7):
        P=np.array(P,float);Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]);o=[]
        for i in range(1,len(Q)-2):
            for t in np.linspace(0,1,n,endpoint=False):
                a,b,d,e=Q[i-1:i+3];o.append(.5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(3*b-a-3*d+e)*t**3))
        o=np.array(o+[P[-1]]);rs=np.interp(np.linspace(0,1,len(o)),np.linspace(0,1,len(R)),R);h=np.full((H,W),-99.)
        for a,b,ra,rb in zip(o,o[1:],rs,rs[1:]):
            x0,x1=int(max(0,min(a[0],b[0])-ra-2)),int(min(W,max(a[0],b[0])+ra+3));y0,y1=int(max(0,min(a[1],b[1])-ra-2)),int(min(H,max(a[1],b[1])+ra+3))
            if x0>=x1 or y0>=y1:continue
            XX,YY=X[y0:y1,x0:x1],Y[y0:y1,x0:x1];dx,dy=b-a;t=np.clip(((XX-a[0])*dx+(YY-a[1])*dy)/(dx*dx+dy*dy+1e-6),0,1)
            R_=ra+(rb-ra)*t;D=(XX-a[0]-t*dx)**2+(YY-a[1]-t*dy)**2
            h[y0:y1,x0:x1]=np.maximum(h[y0:y1,x0:x1],np.where(D<R_*R_,np.sqrt(np.maximum(R_*R_-D,0)),-99))
        s.paint(h,c,dark)
    def poly(s,P,c,folds=()):
        I=Image.new('1',(W,H));ImageDraw.Draw(I).polygon([tuple(p) for p in P],fill=1);m=np.array(I)
        s.outline(m);ys=np.array(P)[:,1];v=.72-(Y-ys.min())/(np.ptp(ys)+1)*.42+np.sin((X*.9-Y*.45)*.22)*.17
        s.im[m]=ramp(np.clip(v,0,1),c,.5)[m]
        s.pil(lambda d:[d.line([tuple(map(float,p)) for p in f],fill=hx(c[0])) for f in folds])
    def ell(s,x,y,a,b,c,dark=0):
        q=1-((X-x)/a)**2-((Y-y)/b)**2;s.paint(np.where(q>0,np.sqrt(np.maximum(q,0))*min(a,b),-99),c,dark)
def background(A,scene=False):
    r,at=A.r,A.attr;n,nb=map(hx,NEON[at]);a=r.uniform(-.3,.3)
    A.im=ramp(np.clip((Y+X*a)/235,0,1),SKY[at],.8)
    cx,cy,R=int(r.integers(105,175)),int(r.integers(72,100)),int(r.integers(54,76))
    k=r.integers(3);d=np.hypot(X-cx,Y-cy) if k!=1 else np.abs(X-cx)*.8+np.abs(Y-cy)*.8
    m=d<R;A.im[m]=ramp(np.clip(1-(Y-cy+R)/(2.3*R),0,1),SKY[at][3:]+[NEON[at][1]],.8)[m]
    for i in range(7):
        y=cy+6+i*8;M=m[y:y+1+i//2];A.im[y:y+1+i//2][M]=hx(SKY[at][3])
    A.im[(d>R+6)&(d<R+8)]=n;g=np.degrees(np.arctan2(Y-cy,X-cx));A.im[(d>R+12)&(d<R+15)&((g%45)<26)]=hx(SKY[at][5])
    f,b=map(hx,SIL[at]);lit=hx(SKY[at][5])
    def far(d,base,col,s):
        x=-10
        while x<W:
            w=int(r.integers(16,34)*s);h=int(r.integers(14,58));t=base-h
            if at=='red':
                d.polygon([(x,H),(x,t+6),(x+w/2,t-8),(x+w,t+6),(x+w,H)],fill=col)
            elif at=='blue':
                h//=2;d.rectangle([x,base-h*1.6,x+w*.6,H],fill=col);d.polygon([(x+w*.6,base-h*1.6),(x+w*1.1,base-h*.6),(x+w*1.1,H),(x+w*.6,H)],fill=col)
            elif at=='green':
                d.pieslice([x,t,x+w*1.3,t+w*1.3],180,360,fill=col);d.rectangle([x,min(H,t+w*.65),x+w*1.3,H],fill=col);d.line([x+w*.65,t-7,x+w*.65,t],fill=col)
            else:
                d.rectangle([x,t,x+w,H],fill=col);q=w*.42;d.ellipse([x+w/2-q,t-q,x+w/2+q,t+q],fill=col)
                for j in range(8):
                    u=j*math.pi/4;d.line([x+w/2,t,x+w/2+math.cos(u)*q*1.35,t+math.sin(u)*q*1.35],fill=col,width=3)
            for yy in range(int(base-h+14),H,7):
                for xx in range(x+4,int(x+w-3),6):
                    if r.random()<.22:d.rectangle([xx,yy,xx+1,yy+2],fill=lit)
            x+=w+int(r.integers(0,8))
    A.pil(lambda d:far(d,176,f,1),0);A.pil(lambda d:far(d,206,b,1.5),0)
    sl=r.uniform(-.07,.07);p=lambda x:197+(x-135)*sl
    def floor(d):
        d.polygon([(0,p(0)),(W,p(W)),(W,H),(0,H)],fill=hx(SKY[at][0]));d.line([0,p(0),W,p(W)],fill=n,width=2)
        for k in range(-14,15):d.line([135+k*13,p(135+k*13)+2,135+k*34,H],fill=hx(SKY[at][3]))
        d.line([0,p(0)+8,W,p(W)+8],fill=hx(SKY[at][3]))
        for _ in range(9):
            x,y,l=r.integers(-20,230),r.integers(20,190),r.integers(24,70);d.line([int(x),int(y),int(x+l),int(y-l*.28)],fill=[n,nb,lit][r.integers(3)])
    A.pil(floor,0);A.mask[:]=False
def scene(A,t):
    r=A.r;n,nb=map(hx,NEON[A.attr]);G=[hx(k) for k in GOLD];M=[hx(k) for k in METAL];S=[hx(k) for k in MAIN[A.attr][0]];N=[hx(k) for k in NEU[0]];wd=[hx(k) for k in('3c1c1c','70402c','a46c40','d8a468')]
    def gear(d,x,y,R,c=G,k=10,a=0):
        for w,q in((9,INK),(6,c[2])):
            for i in range(k):u=i*2*math.pi/k+a;d.line([x,y,x+math.cos(u)*R*1.18,y+math.sin(u)*R*1.18],fill=q,width=int(R*.05)+w)
        d.ellipse([x-R,y-R,x+R,y+R],fill=c[2],outline=INK,width=2);d.ellipse([x-R*.78,y-R*.78,x+R*.78,y+R*.78],outline=c[3],width=2);d.ellipse([x-R*.4,y-R*.4,x+R*.4,y+R*.4],fill=INK);d.ellipse([x-R*.2,y-R*.2,x+R*.2,y+R*.2],fill=nb)
    def f(d):
        if t=='ship':
            d.polygon([(66,142),(204,138),(184,180),(88,180)],fill=wd[1],outline=INK);d.polygon([(66,142),(204,138),(201,148),(70,152)],fill=wd[3]);[d.line([84,158+i*8,192-i*4,156+i*8],fill=wd[0]) for i in range(3)]
            for x,t0,w in((108,44,40),(158,34,46)):d.line([x,t0-8,x,142],fill=INK,width=5);d.line([x,t0-8,x,142],fill=wd[2],width=3);d.polygon([(x-w*.55,t0),(x+w*.5,t0+4),(x+w*.72,t0+40),(x+w*.5,t0+78),(x-w*.6,t0+74),(x-w*.35,t0+38)],fill=N[4],outline=INK);d.line([x-w*.35,t0+38,x+w*.72,t0+40],fill=n,width=3);d.polygon([(x,t0-16),(x+22,t0-12),(x,t0-7)],fill=S[3],outline=INK)
            for j in range(3):
                q=[(x,178+j*11+math.sin(x*.09+j*2)*5) for x in range(0,W+6,6)];d.polygon(q+[(W,H),(0,H)],fill=S[3-j]);d.line(q,fill=nb if j==0 else n,width=2)
        elif t=='castle':
            for x,w,h in((60,34,96),(176,34,104),(112,46,128)):
                d.rectangle([x,196-h,x+w,198],fill=N[2],outline=INK);d.rectangle([x+w*.65,197-h,x+w-1,197],fill=N[1]);[d.rectangle([x-3+i*(w+6)/4,186-h,x+3+i*(w+6)/4,197-h],fill=N[3],outline=INK) for i in range(5)];d.rectangle([x+w*.4,214-h,x+w*.4+6,228-h],fill=nb,outline=n)
            d.rectangle([40,146,230,200],fill=N[2],outline=INK);[d.rectangle([40+i*17,138,50+i*17,148],fill=N[3],outline=INK) for i in range(12)]
            for j in range(4):[d.line([42+i*22+(j%2)*11,154+j*11,54+i*22+(j%2)*11,154+j*11],fill=N[1]) for i in range(8)]
            d.pieslice([116,152,154,196],180,360,fill=INK);d.rectangle([116,173,154,200],fill=INK);d.line([135,40,135,68],fill=INK,width=3);d.polygon([(136,40),(168,47),(136,56)],fill=S[3],outline=INK)
        elif t in('fog','forest'):
            for i in range(9):
                x=12+i*31+int(r.integers(-8,8));h=int(r.integers(90,150));c=S[1+(i%2)]
                d.rectangle([x-4,190-h*.3,x+4,204],fill=wd[0]);[d.polygon([(x-28+k*6,196-k*h*.22-12),(x+28-k*6,196-k*h*.22-12),(x,196-k*h*.22-h*.42)],fill=c,outline=INK) for k in range(4)]
            k=7 if t=='fog' else 3
            for i in range(k):
                y=(92 if t=='fog' else 160)+i*15;[d.ellipse([x+(i%2)*20-34,y-7+math.sin(x)*3,x+(i%2)*20+34,y+8+math.sin(x)*3],fill=[N[3],N[4],nb][i%3]) for x in range(0 if i%2 else 60,W,86)]
            d.polygon([(135,56),(145,82),(135,108),(125,82)],fill=nb,outline=n)
        elif t=='wagon':
            d.polygon([(64,92),(206,88),(214,150),(58,154)],fill=wd[2],outline=INK);[d.line([62,104+i*12,210,100+i*12],fill=wd[0]) for i in range(4)];d.polygon([(60,92),(78,52),(190,48),(208,88)],fill=S[2],outline=INK);d.line([78,54,190,50],fill=S[4],width=3);[d.rectangle([92+i*36,112,104+i*36,122],fill=nb,outline=INK) for i in range(3)]
            for x in(92,182):gear(d,x,162,26,G,12)
        elif t=='flame':
            for k,c in enumerate((S[1],hx('e84830'),hx('fc9038'),hx('ffe070'),hx('fffce0'))):
                s=1-k*.19;q=[(135+math.cos(u)*58*s*(1+.18*math.sin(u*5)),150+math.sin(u)*44*s) for u in np.linspace(0,math.pi,12)];d.polygon(q+[(135-54*s,118),(135-30*s,136),(135-26*s,150-104*s),(135-4*s,150-62*s),(135+12*s,150-122*s),(135+30*s,150-58*s),(135+48*s,150-76*s)],fill=c,outline=INK if k==0 else None)
        elif t=='wave':
            for j,c in enumerate((S[1],S[2],S[3])):
                y=70+j*38;q=[(x,y+math.sin(x*.035+j*1.7)*22) for x in range(0,W+6,6)];d.polygon(q+[(W,H),(0,H)],fill=c);d.line(q,fill=nb,width=3);[d.arc([x-20,y+6,x+20,y+40],200,330,fill=n,width=2) for x in range(30+j*20,W,62)]
        elif t=='bell':
            d.polygon([(135,46),(162,62),(174,128),(194,158),(76,158),(96,128),(108,62)],fill=G[2],outline=INK);d.polygon([(112,66),(122,58),(112,128),(98,150),(88,150),(102,126)],fill=G[4]);d.line([82,148,188,148],fill=G[0],width=3);d.ellipse([123,154,147,178],fill=G[1],outline=INK);d.arc([122,30,148,56],0,360,fill=G[1],width=4)
            [d.arc([135-k,104-k,135+k,104+k],a,a+44,fill=n,width=3) for k in(84,98,112) for a in(-22,158)]
        elif t=='bridge':
            d.pieslice([40,96,230,286],180,360,fill=N[2],outline=INK);d.rectangle([0,118,W,142],fill=N[3],outline=INK);d.rectangle([0,142,62,200],fill=N[2]);d.rectangle([208,142,W,200],fill=N[2]);d.pieslice([64,134,206,276],180,360,fill=hx(SKY[A.attr][2]),outline=n,width=3)
            for x in(30,52,218,240):d.pieslice([x-10,146,x+10,176],180,360,fill=INK);d.rectangle([x-10,161,x+10,184],fill=INK)
            [d.line([i*17,96,i*17,118],fill=N[4],width=3) for i in range(17)];d.line([0,96,W,96],fill=n,width=3);d.rectangle([0,198,W,H],fill=S[2]);[d.line([i*40,205+i%3*4,i*40+24,205+i%3*4],fill=nb) for i in range(8)]
        elif t=='globe':
            d.ellipse([75,38,195,158],fill=S[2],outline=INK,width=2);[d.polygon([(a+x,b+y) for x,y in((0,0),(20,-9),(36,4),(26,20),(8,18))],fill=S[4]) for a,b in((94,68),(138,98),(104,118),(146,62))];[d.ellipse([135-w,38,135+w,158],outline=n) for w in(20,42)];d.line([75,98,195,98],fill=nb,width=2);d.arc([62,25,208,171],-70,110,fill=INK,width=7);d.arc([62,25,208,171],-70,110,fill=G[3],width=4);d.polygon([(127,168),(143,168),(162,196),(108,196)],fill=G[1],outline=INK)
        elif t=='book':
            d.polygon([(44,72),(135,92),(226,68),(232,166),(135,190),(38,170)],fill=wd[1],outline=INK);d.polygon([(50,66),(135,86),(135,180),(44,160)],fill=hx('f8f0dc'),outline=INK);d.polygon([(220,62),(135,86),(135,180),(226,156)],fill=hx('e8dcc0'),outline=INK);[d.line([62,86+i*12,122,100+i*12],fill=n if i%3 else S[1],width=2) for i in range(6)]
            d.ellipse([158,92,206,140],outline=S[2],width=3);d.line([182,88,182,144],fill=S[3],width=2);d.line([154,118,210,112],fill=S[3],width=2);[d.rectangle([x,y,x+4,y+4],fill=nb) for x,y in((110,60),(150,48),(178,40),(92,44),(134,34),(200,48))]
        elif t=='star':
            d.ellipse([75,38,195,158],fill=hx('fff0a0'),outline=G[2],width=3);d.ellipse([88,50,182,144],outline=hx('fffce8'),width=2);d.ellipse([142,70,164,92],fill=INK);d.line([30,128,240,44],fill=n,width=2);[d.ellipse([x-5,y-5,x+5,y+5],outline=n) for x,y in((58,117),(222,51))];d.polygon([(96,206),(128,166),(146,166),(178,206)],fill=N[2],outline=INK);d.line([136,172,186,126],fill=INK,width=15);d.line([136,172,184,128],fill=G[2],width=10);d.line([180,132,188,124],fill=nb,width=12)
        elif t in('lighthouse','lantern'):
            if t=='lighthouse':
                d.polygon([(146,64),(0,28),(0,96)],fill=hx('fff0a0'));d.polygon([(146,64),(W,34),(W,92)],fill=hx('fff0a0'));d.polygon([(124,82),(166,82),(178,202),(112,202)],fill=N[4],outline=INK);[d.polygon([(122-i*2.6,100+i*32),(168+i*2.8,100+i*32),(170+i*2.9,114+i*32),(121-i*2.7,114+i*32)],fill=S[3]) for i in range(3)];d.rectangle([126,50,164,82],fill=hx('fffce0'),outline=INK);d.polygon([(118,50),(172,50),(145,30)],fill=S[2],outline=INK);d.rectangle([116,80,174,86],fill=N[1],outline=INK);d.polygon([(70,H),(100,196),(192,196),(226,H)],fill=N[1],outline=INK)
            else:
                d.ellipse([75,48,195,168],fill=hx(SKY[A.attr][5]));d.arc([112,18,158,68],180,360,fill=G[2],width=5);d.polygon([(94,66),(176,66),(160,48),(110,48)],fill=G[2],outline=INK);d.rectangle([98,66,172,158],fill=hx('fff0a0'),outline=INK,width=2);d.ellipse([114,84,156,148],fill=hx('fffff0'));d.polygon([(135,86),(150,126),(135,144),(120,126)],fill=hx('fca040'));[d.line([x,66,x,158],fill=G[0],width=3) for x in(98,123,147,172)];d.rectangle([90,158,180,172],fill=G[2],outline=INK)
        elif t=='field':
            for i in range(9):y=112+i*13;d.polygon([(0,y),(W,y-10),(W,y+6),(0,y+16)],fill=[S[1],S[2],S[3]][i%3]);[d.polygon([(x-4,y+4-x*.037),(x,y-13-x*.037),(x+4,y+4-x*.037)],fill=[S[4],nb][i%2]) for x in range((i%2)*8,W,17)]
            d.line([135,40,135,128],fill=hx('38843c'),width=5);[d.polygon([(135,y),(135+s*38,y-22),(135+s*26,y+4)],fill=S[3],outline=INK) for s,y in((-1,116),(1,100),(-1,84),(1,70))];d.ellipse([120,24,150,54],fill=hx('fff0a0'),outline=G[2],width=2)
        elif t=='greenhouse':
            d.pieslice([46,42,224,220],180,360,fill=hx('a8e8dc'),outline=INK,width=2);d.rectangle([46,130,224,200],fill=hx('88d4c8'),outline=INK);[d.line([x,200,135+(x-135)*.3,46],fill=N[4],width=2) for x in(46,82,117,153,188,224)];[d.line([48,y,222,y],fill=N[4],width=2) for y in(98,130,164)]
            [(d.line([x,198,x,198-h],fill=wd[1],width=4),[d.polygon([(x,198-h+k*8),(x+s*20,188-h+k*10),(x+s*13,202-h+k*8)],fill=S[2+k%2],outline=INK) for s in(-1,1) for k in range(3)]) for x,h in((80,52),(135,92),(192,58))]
        elif t=='clock':
            d.rectangle([92,26,178,204],fill=wd[1],outline=INK);d.polygon([(84,30),(186,30),(135,4)],fill=S[2],outline=INK);d.rectangle([98,120,172,198],fill=INK);gear(d,122,150,20);gear(d,152,172,15,M,8,.3);d.ellipse([87,30,183,126],fill=hx('f8f0dc'),outline=G[1],width=5);[d.line([135+math.cos(i*math.pi/6)*36,78+math.sin(i*math.pi/6)*36,135+math.cos(i*math.pi/6)*41,78+math.sin(i*math.pi/6)*41],fill=INK,width=2) for i in range(12)];d.line([135,78,135,48],fill=INK,width=4);d.line([135,78,158,90],fill=n,width=4);d.ellipse([130,73,140,83],fill=G[2],outline=INK)
        else:gear(d,112,96,46);gear(d,184,140,32,M,9,.2);gear(d,78,166,24,M,8);
    A.pil(f)
    A.pil(lambda d:[d.line([x-4,y,x+4,y],fill=nb) or d.line([x,y-4,x,y+4],fill=nb) for x,y in zip(r.integers(20,250,7).tolist(),r.integers(20,120,7).tolist())],0)
def cat(path):Image.open('/home/claude/card/cards/art_cat_native.png').save(path)
if __name__=='__main__':
    for c in json.load(open('public/cards/base.json')):
        if len(sys.argv)>1 and c['id'] not in sys.argv[1:]:continue
        out=f"public/art/{c['id']}.png"
        if c['art']=='cat':cat(out);continue
        A=Art(zlib.crc32((c['id']+c['name']).encode()),c['attr']);background(A)
        if c['kind'] in('char','extra'):
            A.im=compose(A.im,A.r,c['attr'],c['art'],NEON[c['attr']][0])
        else:scene(A,c['art'])
        Image.fromarray(A.im).quantize(128,dither=0).save(out,optimize=True)
