# 大顆像素人物：在 90x73 的格子上以衣物剪影與色塊作畫，再放大 3 倍
import math
import numpy as np
from PIL import Image,ImageDraw
GW,GH,S=90,73,6
GY,GX=np.mgrid[0:GH,0:GW].astype(float)
hx=lambda s:np.array([int(s[i:i+2],16) for i in(0,2,4)],float)
LEA=['24141c','44282a','6c4434','94643f','bc8c58'];SLATE=['141826','222a3c','364256','505f70','74848e'];BONE=['3c3038','6c5c58','a08c78','ccb898','ece0c4'];STEEL=['1c2234','3c465c','68788c','9cacb8','dce8ec'];GOLD=['402418','7c4c1c','b8802c','e0b44c','fce8a0'];DARK=['100e1a','1c1a2c','2e2c42','46445c','646480']
CLOTH={'red':[['2c0e1a','58182a','8c2c34','b84c40','dc7c58'],['28142c','4c2044','783058','a44c68','cc7c80'],['2c1a18','543028','844a34','b07048','d49c68']],
 'blue':[['10183a','1c305c','2c5084','4878a8','7ca8c8'],['102430','18424e','28666c','48908c','80b8a8'],['1c1a3c','343062','544e8c','7c78b0','a8a8d0']],
 'green':[['0c2420','184434','2c6844','50905a','88b87c'],['1e2814','38481e','5a6c2c','869444','b4bc70'],['10282c','1c484a','306c66','549484','8cbca4']],
 'yellow':[['30180e','643414','985c1c','c88c30','ecc060'],['2c1c1c','563832','866050','b08c70','d4b898'],['242030','443e54','6c6478','968c98','c0b8b8']]}
SKIN=[None,['a8685c','dca088','f8ccac','ffe8d0'],['8c5444','c48864','e8b48c','fcd8b0'],['6c4434','a06c4c','c8946c','e4b88c'],['50342e','80523e','a87456','c89470']]
HAIR=[['0e0c18','1a1828','2c2a3e','44425a'],['20121a','3c2024','623630','8c5840'],['24242e','444652','6c7078','9ca0a0']]
class Fig:
    def __init__(s,r):s.r=r;s.im=np.zeros((GH,GW,3));s.m=np.zeros((GH,GW),bool);s.ph=r.uniform(0,6)
    def curve(s,P,k=6):
        P=np.array(P,float);n=len(P);o=[]
        for i in range(n):
            a,b,c,d=P[i-1],P[i],P[(i+1)%n],P[(i+2)%n]
            for t in np.linspace(0,1,k,endpoint=False):o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
        return o
    def mask(s,P,smooth=True):
        I=Image.new('L',(GW*S,GH*S));ImageDraw.Draw(I).polygon([(x*S,y*S) for x,y in(s.curve(P) if smooth else P)],fill=255)
        return np.array(I.resize((GW,GH),Image.BOX))>118
    def part(s,P,c,dark=0,fold=.16,ang=.25,freq=.95,smooth=True,edge=True):
        m=s.mask(P,smooth) if not isinstance(P,np.ndarray) else P
        if not m.any():return m
        ys,xs=np.where(m);lo=np.full(GH,99.);hi=np.zeros(GH)
        for y in np.unique(ys):q=xs[ys==y];lo[y],hi[y]=q.min(),q.max()
        u=(GX-lo[:,None])/np.maximum(hi-lo,1)[:,None];v=(GY-ys.min())/max(1,np.ptp(ys))
        t=.66-.5*np.clip(1-u,0,1)**1.5-.15*np.maximum(0,u-.8)*3-.2*v+fold*np.sin(freq*(GX+GY*ang)+s.ph)+.07*np.sin(GY*.8+GX*.35+s.ph*2)-dark
        n=len(c);i=np.clip((t*n).astype(int),0,n-1)
        if edge:
            up,dn=np.roll(m,1,0),np.roll(m,-1,0);l,rr=np.roll(m,1,1),np.roll(m,-1,1)
            i=np.where(m&(~l|~dn),0,i);i=np.where(m&~rr&l,np.minimum(i,1),i);i=np.where(m&~up&l&rr,np.minimum(i+1,n-1),i)
        C=np.array([hx(k) for k in c]);s.im[m]=C[i[m]];s.m|=m;return m
    def limb(s,P,W,c,**k):
        P=[np.array(p,float) for p in P];L,R=[],[]
        for i,p in enumerate(P):
            d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]);d/=np.linalg.norm(d)+1e-6;n=np.array([-d[1],d[0]])*W[i]/2;L.append(p+n);R.append(p-n)
        d=P[-1]-P[-2];d=d/(np.linalg.norm(d)+1e-6);return s.part(L+[P[-1]+d*W[-1]*.25]+R[::-1],c,**k)
    def px(s,pts,c):
        c=hx(c) if isinstance(c,str) else c
        for x,y in pts:
            x,y=int(round(x)),int(round(y))
            if 0<=x<GW and 0<=y<GH:s.im[y,x]=c;s.m[y,x]=True
    def line(s,a,b,c,w=1):
        n=int(max(abs(b[0]-a[0]),abs(b[1]-a[1])))+1;Q=[(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t) for t in np.linspace(0,1,n)]
        st=abs(b[1]-a[1])>abs(b[0]-a[0]);s.px([(x+(j if st else 0),y+(0 if st else j)) for x,y in Q for j in range(w)],c)
# 姿勢：頭、頸、胸、髖、前肘手、後肘手、前膝腳、後膝腳
POSES={'walk':((46,11),(45,18),(45,23),(44,38),(53,29),(56,37),(37,29),(34,38),(50,51),(55,66),(40,52),(33,64)),
 'hold':((45,11),(44,18),(44,23),(44,38),(52,31),(59,28),(36,30),(38,39),(48,52),(51,66),(41,52),(38,66)),
 'raise':((44,12),(44,19),(44,24),(43,39),(54,23),(61,15),(35,30),(31,37),(51,51),(57,66),(38,53),(31,66)),
 'lunge':((51,15),(49,21),(48,27),(42,41),(58,28),(67,26),(38,31),(31,35),(56,50),(60,66),(36,54),(24,65)),
 'rest':((45,11),(45,18),(45,23),(45,38),(54,29),(58,36),(36,29),(41,35),(49,52),(53,66),(42,52),(39,66))}
ARM='sword spear axe trident hammer bow torch'.split();ROBE='scroll book orb flask'.split()
def draw(r,attr,spec,neon,item):
    g,hair,hat,tool,sk=spec.split();F=Fig(r);fem=g=='f';sn=SKIN[int(sk)];n=hx(neon);main=CLOTH[attr][r.integers(3)];alt=[SLATE,DARK,BONE][r.integers(3)];hc=HAIR[r.choice([0,0,1]) if int(sk)<2 else 0]
    if hat=='cap' and r.random()<.3:hc=HAIR[2]
    pose=r.choice(['lunge','raise','walk']) if tool in ARM else 'raise' if tool=='lantern' and r.random()<.5 else r.choice(['hold','walk','rest']) if tool in('staff','hoe') else r.choice(['hold','hold','raise'])
    H,N,C,P,fe,fh,be,bh,fk,ff,bk,bf=[np.array(p,float) for p in POSES[pose]]
    if tool in ARM:out=r.choice(['armor','cloak','coat']) if not(hat in('crown','turban') and r.random()<.35) else 'robe'
    elif tool in ROBE or hair=='bun' and not fem:out=r.choice(['robe','robe','coat'])
    elif fem:out=r.choice(['dress','dress','coat'])
    else:out=r.choice(['coat','jacket','cloak','robe'])
    sh=7.2 if fem else 8.6;fs,bs=C+[sh*.72,-3],C+[-sh*.78,-3];w=r.uniform(.7,1.4) # 風力
    jag=lambda a,b,k,d:[(a[0]+(b[0]-a[0])*i/k+r.uniform(-.5,.5),a[1]+(b[1]-a[1])*i/k+(d if i%2 else 0)+r.uniform(-.6,.6)) for i in range(k+1)]
    lean=pose=='lunge'
    def leg(k,f,hx_,d,c=alt):
        F.limb([P+[hx_,-1],k,f*.75+k*.25],[8.5,6.6,5.2],c,dark=d,fold=.12,ang=-.4);b=LEA if r.random()<2 else LEA
        F.limb([k*.42+f*.58,f+[0,-1]],[6.4,5.4],b,dark=d,fold=.06);F.part([f+[-3,-3],f+[2.5,-3],f+[6.4,-.4],f+[6.6,1.6],f+[-3.2,1.6]],b,dark=d,fold=.03,smooth=False)
    # 後方：披風、長髮、衣襬
    if out=='cloak':
        e=P+[-20*w-4,20];F.part([N+[3,1],N+[-7,2],C+[-13-3*w,9],P+[-15*w-3,4]]+jag(e,P+[3,26 if not lean else 20],6,-3)+[P+[5,0]],main,dark=.14,fold=.2,ang=.5,smooth=False)
    if out=='coat':F.part([P+[-7,-5],P+[6,-5]]+jag(P+[9,22],P+[-12-7*w,23],6,-2.5)+[P+[-11-2*w,8]],main,dark=.24,fold=.16,smooth=False)
    if hair=='long':F.part([H+[1,-4],H+[-5,-3],H+[-8-2*w,6],H+[-10-5*w,15],H+[-5-5*w,19],H+[-4,11],H+[1,6]],hc,fold=.12,ang=.7)
    if hair=='tail':F.part([H+[-3,-3],H+[-9,-2],H+[-15-3*w,4],H+[-17-4*w,11],H+[-10,6],H+[-4,1]],hc,fold=.1,ang=.9)
    F.limb([bs,be,bh],[6.4,5.6,4.6],main,dark=.24,fold=.1);F.part([bh+[-1.6,-1.4],bh+[1.8,-1.4],bh+[2,2],bh+[-1.4,2.2]],sn,dark=.05,fold=0,smooth=False)
    if out not in('robe','dress'):leg(bk,bf,-2.4,.2);leg(fk,ff,2.2,0)
    else:
        for f,d in((bf,.2),(ff,0)):F.part([f+[-3,-4],f+[2.5,-4],f+[6,-.4],f+[6.2,1.6],f+[-3,1.6]],LEA,dark=d,fold=0,smooth=False)
    belt=lambda y,c=LEA:(F.line(P+[-7,y],P+[6.5,y],c[1],2),F.px([P+[3,y],P+[4,y]],GOLD[3]))
    body=[N+[-3,0],bs+[-1.6,1],C+[-sh+.6,7],P+[-7,-1],P+[6.6,-1],C+[sh-.8,7],fs+[1.8,1],N+[3,0]]
    if out=='robe':
        L=(bf+ff)/2;F.part([P+[-7,-8],P+[6.6,-8],P+[8.5,8]]+jag([ff[0]+5,ff[1]-3],[bf[0]-5-3*w,bf[1]-2],5,1.2)+[P+[-10-1.5*w,8]],main,fold=.2,ang=.14,freq=.8,smooth=False)
        F.part([P+[1,-6],P+[5,-6],[ff[0]+1,ff[1]-5],[ff[0]-4,ff[1]-4]],alt,fold=.06,smooth=False)
        F.part(body,main,fold=.13,ang=-.5);F.line(N+[2,1],P+[-4,-7],alt[3],2);F.line(N+[-2,1],C+[1,5],alt[2],1);F.part([P+[-7.4,-8],P+[6.8,-8],P+[7,-4],P+[-7.6,-4]],alt,fold=.1,smooth=False);F.line(P+[2,-4],P+[3,6],alt[3],1)
    elif out=='dress':
        F.part([P+[-6,-7],P+[5.6,-7],P+[10,8]]+jag([ff[0]+6,ff[1]-6],[bf[0]-6-4*w,bf[1]-5],5,1.5)+[P+[-11-2*w,8]],main,fold=.22,ang=.2,freq=.75,smooth=False)
        F.part([P+[0,-6],P+[5.5,-6],P+[8,9],[ff[0]+2,ff[1]-11],[ff[0]-7,ff[1]-10],P+[-2,6]],BONE,fold=.12,ang=.1);F.part(body,main,fold=.1);F.part([P+[-6.4,-8],P+[6,-8],P+[6,-5],P+[-6.4,-5]],LEA,fold=0,smooth=False)
        F.part([N+[-4,0],C+[-9,2],C+[-7,7],C+[3,5],C+[8,0],N+[3,0]],alt,fold=.14,ang=.9)
    elif out=='armor':
        F.part([P+[-7.5,-5],P+[7,-5],P+[10,10],P+[3,12],P+[-3,10],P+[-11-w,12]],main,fold=.2,smooth=False)
        for j in range(3):F.line(P+[-8-j*.7,0+j*3.6],P+[8+j*.6,0+j*3.6],GOLD[2-j%2],1)
        F.part(body,STEEL if r.random()<.6 else LEA,fold=.06);[F.line(C+[-sh+1.5,1+j*3.4],C+[sh-1.6,1+j*3.4],main[2],1) for j in range(4)];belt(-4)
    else:
        F.part(body,alt if out=='coat' else main,fold=.1,ang=-.4);F.line(N+[1,2],P+[2,-4],BONE[3],2)
        if out=='jacket':F.part([P+[-7.5,-5],P+[7,-5],P+[8,3],P+[-9-w,4]],main,fold=.12,smooth=False);F.line(N+[2,1],P+[2,2],main[0],1)
        belt(-4)
        if out=='coat':# 敞開的長外套，前襟露出內裡
            F.part([N+[-3,0],bs+[-2,0],C+[-sh-.4,7],P+[-9-w,4]]+jag(P+[-15-8*w,24],P+[-3-2*w,23],4,-2.5)+[P+[-2,2],C+[-1.5,4],N+[-.5,2]],main,fold=.18,ang=.42,smooth=False)
            F.part([N+[2.4,0],fs+[2,0],C+[sh+.4,8],P+[9,4],P+[11,17],P+[7,15],P+[5,2],C+[4.4,4]],main,fold=.14,smooth=False);F.part([N+[-3,0],C+[-5,3],C+[-1,5],N+[0,2]],main,dark=-.18,fold=0,smooth=False)
    if out in('cloak','armor') or r.random()<.25:# 肩披或圍巾
        q=alt if out!='cloak' else main;F.part([N+[-4,-1],bs+[-2.6,1],bs+[0,5],C+[1,2],fs+[1,3],fs+[1.6,-.4],N+[3.6,-1]],q,fold=.14,ang=.8);F.px([C+[2,0],C+[3,0]],GOLD[3])
    if out in('coat','jacket') and r.random()<.6:# 背帶與腰包
        F.line(fs+[-2,0],P+[-7,-1],LEA[1],2);b=P+[-11,0];F.part([b,b+[8,0],b+[8,7],b+[0,7]],LEA,fold=.04,smooth=False);F.line(b+[0,3],b+[7,3],LEA[0],1);F.px([b+[4,4]],GOLD[3])
    # 頭部：只留輪廓與陰影
    if hair!='bald':F.part([H+[-4.6,-4],H+[0,-6],H+[4,-4.6],H+[5,-1],H+[2,2],H+[-3.4,5],H+[-5.6,1]],hc,fold=.1)
    F.limb([N+[0,1],H+[0,2]],[4.4,4],sn,dark=.08,fold=0);F.part([H+[-1.4,-3],H+[4.2,-3],H+[4.8,1],H+[3.8,4.4],H+[.6,4.8],H+[-1.8,2.4]],sn,fold=0,dark=-.3,smooth=False)
    F.line(H+[-1,-2],H+[4,-2],sn[0],1);F.line(H+[1,-1],H+[4,-1],sn[1],1);F.px([H+[3,0]],sn[0])
    if not fem and r.random()<(.7 if hat in('turban','crown','hood') else .4):F.part([H+[-1.6,2],H+[4.6,2],H+[4,6.6],H+[1,6.4]],hc,fold=0,smooth=False)
    if hair!='bald':F.part([H+[-4.6,-4.4],H+[0,-6.4],H+[4.4,-5],H+[4.8,-2.6],H+[1,-3],H+[-1,1],H+[-4.8,2]],hc,dark=-.08,fold=.12,smooth=False)
    if hair=='bun':F.part([H+[-4.5,-9.5],H+[-.5,-9.5],H+[0,-6],H+[-5,-6]],hc,fold=.05);F.line(H+[-7,-7],H+[2,-8],GOLD[3],1)
    if hat=='band':F.line(H+[-5,-3],H+[4,-3],main[3],2);F.part([H+[-5,-3],H+[-13*w**.5,-1],H+[-12,2],H+[-5,-1]],main,fold=0,smooth=False)
    elif hat=='crown':F.line(H+[-4,-5],H+[4,-5],GOLD[2],2);F.px([H+[x,-6-(x%4==0)] for x in(-4,-2,0,2,4)]+[H+[0,-8]],GOLD[3]);F.px([H+[1,-5]],n)
    elif hat=='helm':F.part([H+[-5.6,0],H+[-5.4,-5],H+[-.5,-8.4],H+[4.6,-5.4],H+[5.6,-2],H+[1,-2],H+[-2,0],H+[-2.6,4]],STEEL,fold=.05);F.part([H+[-.5,-8],H+[-3,-12],H+[-10,-11],H+[-13,-5],H+[-7,-8]],main,fold=.1)
    elif hat=='turban':F.part([H+[-6.4,-3],H+[-5,-8],H+[0,-9.4],H+[5,-7],H+[5.8,-3.4],H+[0,-2.6]],BONE,fold=.2,ang=1.6);F.px([H+[4,-5]],n)
    elif hat=='cap':F.part([H+[-5.4,-3],H+[-5.4,-7.5],H+[-1,-10],H+[3.6,-7.6],H+[5,-3.4]],DARK,fold=.04,dark=-.14);F.line(H+[-5,-4],H+[5,-4],main[3],1)
    elif hat=='hood':F.part([H+[-7,4],H+[-7,-4],H+[-2,-8.6],H+[3.6,-7],H+[5.6,-3],H+[1,-3.4],H+[-1.6,0],H+[-1,6]],main,fold=.1,ang=.8)
    # 前手與道具
    item(F,tool,fh,pose,n)
    wide=out=='robe';F.limb([fs+[0,1],fe,fh],[7,6.4,7.8 if wide else 4.8],main if out!='jacket' or r.random()<.5 else alt,fold=.13,ang=.9)
    if wide and pose!='lunge':F.part([fe+[0,0],fh+[0,-2],fh+[1,3],fh+[-3,10],fe+[-1,6]],main,fold=.14,ang=.3)
    if out=='armor':F.part([fs+[-4,-2],fs+[1,-3.4],fs+[4.4,0],fs+[3.6,4],fs+[-3,4]],STEEL,fold=.05);F.line(fs+[-3,3],fs+[3,3],GOLD[3],1)
    F.part([fh+[-1.6,-1.8],fh+[1.8,-1.8],fh+[2.2,1.4],fh+[-1.4,1.8]],sn,fold=0,dark=-.28,smooth=False)
    return F
def lowitem(F,t,h,pose,n):
    a={'lunge':-.12,'raise':-1.05,'walk':-.75,'hold':-1.25,'rest':-1.35}[pose];ca,sa=math.cos(a),math.sin(a);p=lambda l,o=0:np.array([h[0]+ca*l-sa*o,h[1]+sa*l+ca*o])
    rod=lambda a0,b0,c=LEA,w=2:F.line(p(a0),p(b0),c[2],w) or F.line(p(a0),p(b0),c[3],1)
    poly=lambda Q,c,**k:F.part([p(*q) for q in Q],c,smooth=False,**{'fold':.03,**k})
    if t=='sword':rod(-4,1);poly([(2,-1.8),(20,-1.4),(24,0),(20,1.6),(2,1.8)],STEEL);F.line(p(3),p(21),n,1);F.line(p(2,-3.4),p(2,3.4),GOLD[3],2)
    elif t in('spear','trident','staff','hoe'):
        if pose in('hold','rest','walk'):
            ca,sa=math.cos(-1.5),math.sin(-1.5)
        L=min(30,(h[1]-3)/max(.2,-sa)) if sa<-.3 else 24
        rod(-28 if sa<-.9 else -26,L-5)
        if t=='staff':c=p(L-4);F.part([c+[-3,-3],c+[3,-3],c+[3,3],c+[-3,3]],GOLD,fold=0);F.px([c,c+[1,0],c+[0,1],c+[1,1]],n)
        elif t=='hoe':poly([(L-7,0),(L-3,0),(L-4,9),(L-7,8)],STEEL)
        else:
            poly([(L-8,-2.2),(L,0),(L-8,2.2)],STEEL);F.line(p(L-7),p(L-1),n,1)
            if t=='trident':[F.line(p(L-9,o),p(L-2,o*1.15),STEEL[3],2) for o in(-5,5)];F.line(p(L-9,-5),p(L-9,5),STEEL[2],2)
    elif t=='axe':rod(-12,13);poly([(6,0),(5,8),(10,10),(15,7),(13,0)],STEEL);F.line(p(5,8),p(15,7),n,1)
    elif t=='hammer':rod(-11,12);poly([(9,-6),(15,-6),(15,6),(9,6)],STEEL);F.line(p(12,-5),p(12,5),n,1)
    elif t=='torch':rod(-7,8);c=p(10);F.part([c+[-4,3],c+[-3,-3],c+[0,-9],c+[3,-3],c+[4,3]],['7c2420','c04428','f08434','ffc860','fff4c0'],fold=.1,edge=False)
    elif t=='bow':
        Q=[p(5*math.cos(u)-1,17*math.sin(u)) for u in np.linspace(-1.5,1.5,10)];[F.line(q,z,GOLD[2],2) for q,z in zip(Q,Q[1:])];F.line(Q[0],p(-5),BONE[4],1);F.line(p(-5),Q[-1],BONE[4],1);F.line(p(-5),p(11),BONE[3],1);F.px([p(12),p(13)],n)
    else:
        c=h+[2,-5]
        if t=='book':F.part([c+[-7,-5],c+[0,-3],c+[7,-6],c+[7,2],c+[0,5],c+[-7,3]],BONE,fold=.04,smooth=False,dark=-.15);F.line(c+[0,-3],c+[0,4],LEA[1],1);[F.line(c+[2,y],c+[5,y-1],n,1) for y in(-2,0,2)]
        elif t=='scroll':F.part([c+[-5,-8],c+[6,-8],c+[6,4],c+[-5,4]],BONE,fold=.03,smooth=False,dark=-.15);[F.line(c+[x,-9],c+[x,5],GOLD[2],2) for x in(-6,6)];[F.line(c+[-3,y],c+[4,y],n,1) for y in(-5,-2,1)]
        elif t=='plant':F.line(c+[0,5],c+[1,-7],'3c6c34',1);[F.part([c+[0,y],c+[s*6,y-4],c+[s*4,y+1]],['18402c','2c6838','509448','88bc60'],fold=0,smooth=False) for s,y in((-1,2),(1,0),(-1,-3),(1,-5))];F.part([c+[-2,-11],c+[3,-11],c+[4,-7],c+[1,-5],c+[-2,-7]],['5c2040','a84468','e07c90','ffc0b8'],fold=.05)
        elif t=='orb':F.part([c+[-5,-3],c+[-3,-8],c+[2,-9],c+[6,-5],c+[5,1],c+[0,3],c+[-4,1]],GOLD,fold=.05);F.line(c+[-8,-1],c+[9,-5],n,1);F.px([c+[2,-6],c+[3,-6]],'ffffff')
        elif t=='flask':F.part([c+[-1,-9],c+[2,-9],c+[2,-4],c+[6,3],c+[-5,3],c+[-1,-4]],STEEL,fold=.03,smooth=False);F.line(c+[-3,1],c+[4,1],n,2);F.line(c+[-1,-10],c+[2,-10],LEA[2],2)
        elif t=='lantern':c=h+[1,6];F.part([c+[-4,-3],c+[4,-3],c+[4,6],c+[-4,6]],['805020','d09038','ffd870','fff8d0'],fold=0,dark=-.3,smooth=False);[F.line(c+[x,-3],c+[x,6],LEA[0],1) for x in(-4,0,4)];F.line(c+[-5,-4],c+[5,-4],GOLD[2],2);F.line(c+[-5,6],c+[5,6],GOLD[1],2)
        elif t=='spindle':F.line(c+[0,7],c+[2,-10],LEA[3],1);F.part([c+[-3,-4],c+[4,-5],c+[4,2],c+[-2,3]],BONE,fold=.2,ang=3)
        elif t=='sextant':F.line(c+[-6,2],c+[6,2],GOLD[3],2);F.line(c+[-5,1],c+[0,-9],GOLD[2],1);F.line(c+[5,1],c+[0,-9],GOLD[2],1);F.line(c+[0,-9],c+[2,1],n,1)
        elif t=='gear':
            c=c+[1,-2];[F.line(c,c+[math.cos(u)*8,math.sin(u)*8],GOLD[2],2) for u in np.arange(8)*math.pi/4];F.part([c+[math.cos(u)*6,math.sin(u)*6] for u in np.arange(8)*math.pi/4],GOLD,fold=0);F.px([c+[x,y] for x in(-1,0,1) for y in(-1,0,1)],DARK[0]);F.px([c],n)
def compose(bg,r,attr,spec,neon):
    """bg 為 270x219 的背景；回傳放大後的成品"""
    low=bg[1::3,1::3].astype(float)[:GH,:GW];mean=low.mean((0,1));low=low*.66+mean*.16
    F=draw(r,attr,spec,neon,lowitem);dx=int(r.integers(-3,4));flip=r.random()<.45;im,m=F.im,F.m
    if flip:im,m=im[:,::-1],m[:,::-1]
    im,m=np.roll(im,dx,1),np.roll(m,dx,1)
    ys,xs=np.where(m);cx=int(np.mean(xs[ys>55])) if (ys>55).any() else 45
    sh=((GX-cx)/21)**2+((GY-67.5)/2.6)**2<1;low[sh]*=.45
    o=np.zeros_like(m)
    for a,b in((0,1),(0,-1),(1,0),(-1,0)):o|=np.roll(m,(a,b),(0,1))
    low[o&~m]=low[o&~m]*.35+np.array([10,8,18])*.5
    low[m]=im[m];q=np.clip(low,0,255).astype(np.uint8);return q.repeat(3,0).repeat(3,1)[:219,:270]
