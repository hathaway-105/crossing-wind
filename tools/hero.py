# 人物卡圖：動漫式姿勢庫＋服裝＋道具＋特效。用法：python3 tools/hero.py [卡片 id ...]（不給 id 就全部重畫）
import json,zlib
from pixel import *
def R_(a):c,s=math.cos(a),math.sin(a);return lambda o,u,v:(o[0]+c*u-s*v,o[1]+s*u+c*v)
U=lambda a:A_([math.cos(a),math.sin(a)])
SKINS=[['8c4c50','d09080','f0c0a4','fde0c8','fff2e4'],['7c4038','c07c64','e4a888','f8d0b0','ffe8d4'],['5c2c28','985840','c48460','e4ac84','f8ccA8'.lower()],['3c1c20','6c3c30','985c44','bc8060','dca888']]
HAIR=[['12101c','241f34','3c3650','5c5674','8c88a4'],['28140c','4c2818','744428','a06c40','d0a070'],['40200c','78401c','b06c30','dca050','fcd494'],['4c1420','84283c','b84850','e07c70','ffb8a0'],['3c4058','686e8c','98a0bc','c8d0e4','f4f8ff'],['102c44','1c5068','348094','64b4bc','b0e4e0']]
WOOD=['30180c','5c3018','8c5028','b87c44','e0b074'];LE=['24141c','442430','6c3c3c','98604c','c89068'];PAGE=['7c6c5c','b8a888','e0d4b4','f8f0dc','ffffff'];GL=['1c5c74','3c98ac','7cd0d8','c0f4f0','ffffff'];LF=['0c3018','1c5c28','3c9038','78c850','c8f48c'];FI=['8c1c1c','dc4420','fc8c30','ffd458','fffce0'];GN=['20202c','3c3c50','646480','9898b4','d0d0e4']
# 各屬性的衣著配色：[主色, 副色]
CL={'red':[(['4c0c1c','8c1c2c','c83838','f06c54','ffb088'],['281420','4c2434','784050','a86c74','dcaCa4'.lower()]),(['2c1430','582450','8c3c70','c4648c','f4a0b0'],['5c1c18','9c3824','d86838','f8a050','ffd890']),(['341418','642820','984830','cc7844','f4b470'],['3c0c1c','781c30','b43444','e46464','ffa898']),(['301c28','583440','8c5c60','c09088','f0c8b4'],['6c1020','a82430','e04c44','fc8864','ffc8a0'])],
 'blue':[(['0c2050','1c4090','3470cc','64a8f0','b4e0ff'],['1c2c48','34547c','5c84ac','94b8d8','d8ecfc']),(['0c3448','146080','2c94b0','64c8d4','bcf4ec'],['182450','2c4088','5068bc','8c9ce4','ccd4fc']),(['202460','3c449c','6470d0','98a4f4','d4dcff'],['0c3c50','1c6c80','40a0ac','84d4d0','d0fcf0']),(['3c4870','6c7ca8','a0b0d4','d0dcf4','ffffff'],['14306c','2854ac','4c88e4','8cc0fc','d0ecff'])],
 'green':[(['083420','10603c','28945c','60c884','b4f4b4'],['3c3010','6c5820','a08838','d0bc60','f4ec a8'.replace(' ','')]),(['283c10','4c681c','7c9830','b4cc54','e8f4a0'],['0c3834','186860','389c8c','74d0b8','c8fce4']),(['0c3c40','186c6c','3ca09c','7cd4c8','ccfcec'],['28400c','50701c','88a838','c0d868','ecfcb0']),(['503c1c','886c34','bc9c54','e4cc88','fcf0c4'],['0c3c20','1c6c38','44a058','88d488','d0fcc0'])],
 'yellow':[(['5c2c08','985410','d08828','f4bc4c','fff0a0'],['2c2438','504460','807090','b4a4bc','e4dcec']),(['48201c','804030','b87048','e0a470','fcd8ac'],['503008','8c5c14','c89430','f4cc60','fff4b8']),(['2c2834','54485c','887888','bcacb0','ece4dc'],['6c2c0c','ac5418','e08834','fcb860','ffe8b0']),(['604010','a07420','d8a83c','f8d870','fffcc8'],['3c1c20','6c3438','a05c54','d49480','f8ccb4'])]}
MG={'red':('ff5c6c','ffe0d0'),'blue':('5cecff','ffffff'),'green':('7cf8a0','f4ffd0'),'yellow':('ffd048','ffffff')}
# ---- 姿勢：H 頭(x,y,傾斜) C 胸 P 腰 a 前手(肘,手) b 後手 k 前腳(膝,踝) l 後腳 ang 道具角度 h 道具在哪隻手 fx 特效 w 披風飄向
PO=dict(
 slash=dict(H=(53,21,.15),C=(47,31),P=(40,43),a=[(55,37),(64,42)],b=[(38,31),(28,37)],k=[(54,50),(63,65)],l=[(31,52),(17,64)],ang=.45,fx='arc',w=(-1,-.1)),
 raise_=dict(H=(45,21,-.15),C=(44,32),P=(43,45),a=[(54,26),(57,14)],b=[(34,36),(38,44)],k=[(50,55),(55,67)],l=[(38,55),(32,67)],ang=-1.25,fx='rays',w=(-.6,.6)),
 jump=dict(H=(50,17,.2),C=(45,27),P=(39,38),a=[(41,17),(35,9)],b=[(37,19),(31,12)],k=[(53,42),(47,54)],l=[(29,46),(17,52)],ang=-2.5,fx='speed',w=(-.7,-.7)),
 crouch=dict(H=(49,30,.1),C=(44,40),P=(37,50),a=[(36,45),(27,51)],b=[(54,44),(63,42)],k=[(53,51),(56,66)],l=[(27,58),(16,66)],ang=2.8,fx='dust',w=(-1,.1)),
 thrust=dict(H=(51,24,.1),C=(44,33),P=(36,43),a=[(54,35),(64,33)],b=[(35,36),(26,33)],k=[(48,49),(57,65)],l=[(26,54),(12,65)],ang=-.02,fx='speed',w=(-1,-.2)),
 spin=dict(H=(43,20,-.1),C=(45,31),P=(46,44),a=[(57,34),(67,29)],b=[(35,35),(26,41)],k=[(53,54),(47,67)],l=[(39,54),(34,65)],ang=-.35,fx='ring',w=(1,-.2)),
 shoulder=dict(H=(46,20,.05),C=(45,31),P=(44,44),a=[(55,37),(57,27)],b=[(35,37),(39,45)],k=[(51,55),(56,67)],l=[(40,55),(35,67)],ang=-2.6,fx='',w=(-.5,.9)),
 kneel=dict(H=(46,29,.25),C=(43,39),P=(39,50),a=[(54,42),(61,36)],b=[(52,46),(60,43)],k=[(52,52),(53,66)],l=[(34,63),(21,66)],ang=1.57,fx='crack',w=(-.8,.5)),
 point=dict(H=(46,20,0),C=(44,31),P=(42,44),a=[(56,31),(69,28)],b=[(34,36),(31,47)],k=[(51,54),(58,67)],l=[(34,55),(26,67)],ang=-1.75,h='b',fx='rays',w=(-.9,.3)),
 run=dict(H=(57,22,.2),C=(50,31),P=(41,41),a=[(42,37),(34,44)],b=[(60,37),(68,31)],k=[(54,45),(59,58)],l=[(32,50),(20,46)],ang=2.75,fx='speed',w=(-1,-.1)),
 back=dict(H=(34,22,-.25),C=(39,32),P=(47,42),a=[(50,28),(59,22)],b=[(29,37),(21,32)],k=[(58,45),(67,54)],l=[(50,54),(57,67)],ang=-.7,fx='dust',w=(.5,-.8)),
 float_=dict(H=(46,24,.1),C=(44,35),P=(43,48),a=[(54,42),(59,35)],b=[(37,43),(50,42)],k=[(58,52),(45,59)],l=[(31,54),(44,61)],ang=-1.2,fx='circle',w=(-.6,-.5)),
 cast=dict(H=(45,18,0),C=(45,29),P=(44,41),a=[(57,27),(66,19)],b=[(33,27),(24,19)],k=[(48,52),(42,64)],l=[(41,53),(35,63)],ang=-1.1,fx='circle',w=(-.3,-.8)),
 lean=dict(H=(45,20,.2),C=(42,31),P=(39,43),a=[(51,38),(57,31)],b=[(36,39),(50,38)],k=[(53,43),(56,55)],l=[(37,55),(34,67)],ang=-1.1,fx='rock',w=(-.8,.5)),
 gaze=dict(H=(42,20,-.5),C=(42,31),P=(44,44),a=[(52,28),(54,18)],b=[(50,32),(53,22)],k=[(51,54),(54,67)],l=[(38,54),(30,66)],ang=-.65,fx='stars',w=(-.9,.2)),
 throw=dict(H=(43,20,.05),C=(42,31),P=(42,43),a=[(33,24),(25,15)],b=[(54,31),(65,27)],k=[(56,43),(63,55)],l=[(37,55),(31,67)],ang=-2.3,fx='arc2',w=(-.7,-.3)),
 airshot=dict(H=(48,19,.25),C=(44,28),P=(37,38),a=[(35,24),(47,28)],b=[(54,31),(64,34)],k=[(51,42),(46,54)],l=[(27,44),(15,49)],ang=.3,h='b',fx='speed',w=(-.7,-.7)),
 draw=dict(H=(46,20,0),C=(43,31),P=(41,43),a=[(34,28),(46,28)],b=[(54,30),(65,29)],k=[(50,53),(58,66)],l=[(33,54),(24,66)],ang=0,h='b',fx='speed',w=(-.9,.2)),
 skyshot=dict(H=(40,31,-.55),C=(40,42),P=(41,53),a=[(31,42),(39,36)],b=[(50,35),(58,27)],k=[(53,54),(54,67)],l=[(36,64),(24,67)],ang=-.75,h='b',fx='stars',w=(-1,.1)),
 heavy=dict(H=(47,24,.2),C=(44,34),P=(41,46),a=[(38,24),(30,17)],b=[(35,27),(32,20)],k=[(52,55),(61,66)],l=[(32,56),(22,66)],ang=-2.35,fx='spark',w=(-.6,.5)),
 smith=dict(H=(44,28,.35),C=(40,38),P=(34,48),a=[(50,33),(52,22)],b=[(50,47),(59,51)],k=[(46,53),(46,66)],l=[(29,61),(17,66)],ang=-1.2,fx='anvil',w=(-.8,.4)),
 lift=dict(H=(45,27,0),C=(45,38),P=(45,50),a=[(56,31),(54,19)],b=[(34,31),(36,19)],k=[(55,57),(58,67)],l=[(35,57),(32,67)],ang=-1.57,h='2',fx='rays',w=(-.5,.8)),
 offer=dict(H=(44,20,.1),C=(43,31),P=(43,44),a=[(53,36),(64,32)],b=[(34,37),(36,45)],k=[(47,55),(47,67)],l=[(38,55),(32,66)],ang=-1.57,fx='glow',w=(-.7,.6)),
 stride=dict(H=(48,20,.05),C=(45,31),P=(42,43),a=[(55,32),(63,24)],b=[(34,35),(27,42)],k=[(51,53),(59,65)],l=[(34,54),(23,64)],ang=1.57,fx='',w=(-1,.2)),
 dive=dict(H=(60,39,.9),C=(52,32),P=(43,26),a=[(63,35),(74,43)],b=[(50,43),(57,54)],k=[(33,22),(23,28)],l=[(35,15),(24,11)],ang=.55,fx='speed2',w=(-.8,-.8)),
 boss=dict(H=(45,19,0),C=(45,30),P=(45,43),a=[(56,36),(43,35)],b=[(34,36),(48,33)],k=[(52,54),(58,67)],l=[(38,54),(32,67)],ang=-1.57,h='o',fx='circle',w=(-.6,.7)),
 tip=dict(H=(46,20,.12),C=(44,31),P=(42,44),a=[(56,27),(51,18)],b=[(34,37),(29,45)],k=[(47,55),(41,67)],l=[(39,55),(47,67)],ang=2.2,h='b',fx='',w=(-.9,.3)),
 sweep=dict(H=(43,25,.25),C=(42,36),P=(41,47),a=[(53,41),(62,47)],b=[(50,45),(57,49)],k=[(51,56),(58,67)],l=[(33,57),(24,67)],ang=.35,fx='dust2',w=(-.8,.4)))
def fxback(b,l,p,at,r):
    """身後的特效，畫在背景上"""
    c,w=map(hx,MG[at]);f=p['fx'];C=p['C'];q=lambda x,y:np.hypot(X-x,Y-y)
    def line(a,d,k=.8,t=1,col=c):
        g=F.Fig(r);g.line(a,d,col,t);l[g.m]=l[g.m]*(1-k)+g.im[g.m]*k
    if f in('speed','speed2'):
        for i in range(13):
            y=8+i*4.7+r.uniform(-1,1);x=r.uniform(-4,34);L=r.uniform(12,34);line((x,y),(x+L,y+(0 if f=='speed' else L*.5)),.55,1+(i%4==0),w if i%4==0 else c)
    if f in('rays','glow'):
        o=p['a'][1] if f=='glow' or p['a'][1]==(57,14) else (45,18)
        for i in range(16):a=i*math.pi/8+.2;line(A_(o)+U(a)*9,A_(o)+U(a)*(17 if i%2 else 25),.5,1,w if i%2 else c)
    if f=='circle':
        o=(45,34);a=np.arctan2(Y-o[1],X-o[0]);d=q(*o)
        for R,t in((30,1.1),(26.5,.6),(18,.6)):l[np.abs(d-R)<t]=l[np.abs(d-R)<t]*.35+A_(c)*.65
        m=(np.abs(d-28.3)<1.2)&((a*8/math.pi)%1<.4);l[m]=w
        for k in range(3):
            for s in(0,math.pi):a1=k*2.094+s-.52;line(A_(o)+U(a1)*26,A_(o)+U(a1+2.094)*26,.55)
    if f=='stars':
        P=[(58+r.uniform(-4,26),5+r.uniform(0,24)) for _ in range(8)]
        for a,d in zip(P,P[1:]):line(a,d,.4)
        for x,y in P:
            for d in((0,0),(1,0),(-1,0),(0,1),(0,-1)):
                i,j=int(x+d[0]),int(y+d[1])
                if 0<=i<GW and 0<=j<GH:l[j,i]=w
    if f=='ring':
        d=np.hypot((X-46)/33,(Y-38)/11);m=np.abs(d-1)<.07;l[m]=c;l[np.abs(d-1)<.025]=w
def fxfront(b,p,at,r):
    c,w=map(hx,MG[at]);f=p['fx']
    def arc(o,R,a0,a1,t=3.4,sq=1.):
        a=np.arctan2((Y-o[1])*sq,X-o[0]);d=np.hypot(X-o[0],(Y-o[1])*sq);u=np.clip((a-a0)/(a1-a0),0,1);h=t*np.sin(u*math.pi)**.7*(a>a0)*(a<a1)
        for k,col in((1,c),(.55,w)):m=(d<R+.3)&(d>R-h*k)&(h>.4);b.im[m]=col;b.m|=m
    if f=='arc':arc((40,38),42,-1.45,.75,5)
    if f=='arc2':arc((42,34),33,-2.9,-1.2,4)
    if f=='ring':
        d=np.hypot((X-46)/33,(Y-38)/11);m=(np.abs(d-1)<.1)&(Y>41);b.im[m]=c;b.im[(np.abs(d-1)<.04)&(Y>41)]=w;b.m|=m
    if f in('dust','dust2','crack'):
        x0=16 if f!='dust2' else 64
        for i in range(7):b.blob(x0+r.uniform(-9,9),67+r.uniform(-4,2),r.uniform(1.4,3.4),r.uniform(1.2,2.6),GN if at!='green' else LF)
        if f=='crack':
            for s in(-1,1):b.f.line((61,68),(61+s*10,71),w,1);b.f.line((61+s*6,69),(61+s*12,66),c,1)
    if f in('spark','anvil'):
        o=(66,52) if f=='anvil' else (26,12)
        for i in range(11):a=r.uniform(-3.1,0) if f=='anvil' else r.uniform(0,6.28);d=r.uniform(5,14);b.f.line(A_(o)+U(a)*d,A_(o)+U(a)*(d+2.4),w if i%3 else c,1)
def motes(l,at,r):
    """屬性粒子：紅火星、藍水珠、綠葉、黃金屑"""
    c,w=map(hx,MG[at])
    for i in range(16):
        x,y=int(r.integers(2,87)),int(r.integers(6,66));S={'red':[(0,0),(0,1)],'blue':[(0,0),(1,0),(0,1),(1,1)],'green':[(0,0),(1,-1),(1,0)],'yellow':[(0,0),(1,0),(-1,0),(0,1),(0,-1)]}[at]
        for a,d in S:
            if 0<=x+a<GW and 0<=y+d<GH:l[y+d,x+a]=w if i%3==0 else c
def gear(b,x,y,R,c=GO,n=8,a0=0,far=0):
    for i in range(n):a=a0+i*2*math.pi/n;d=U(a);k=A_([-d[1],d[0]]);o=A_((x,y));b.poly([o+d*R*.8-k*R*.26,o+d*R*1.22-k*R*.18,o+d*R*1.22+k*R*.18,o+d*R*.8+k*R*.26],c,far)
    b.blob(x,y,R,R,c,far=far);m=np.abs(np.hypot(X-x,Y-y)-R*.68)<.6;b.im[m]=hx(c[1]);m=np.hypot(X-x,Y-y)<R*.34;b.im[m]=IN;m=np.hypot(X-x,Y-y)<R*.16;b.im[m]=hx(c[4])
def item(b,t,h,a,at,z=1.):
    """道具：h 手的位置，a 方向。z 放大倍率"""
    h=A_(h);d=U(a);n=A_([-d[1],d[0]]);n=-n if n[1]>0 else n;c,w=map(hx,MG[at]);p=lambda u,v=0:h+d*u*z+n*v*z;L=b.f.line
    if t=='sword':
        L(p(-6),p(3),hx(LE[3]),2);b.poly([p(3,-5),p(5,-5),p(5,5),p(3,5)],GO);b.poly([p(5,-2.4),p(25,-2),p(31,1),p(26,2.4),p(5,2.4)],SL);L(p(6,.4),p(27,.6),c,1);b.blob(*p(-7),1.5,1.5,GO)
    elif t=='spear':
        L(p(-22),p(20),hx(WOOD[2]),2);b.poly([p(19,-3),p(25,-3.6),p(36,0),p(25,3.6),p(19,3)],SL);L(p(21),p(33),c,1);b.tube([p(18,1),p(13,5),p(9,4)],3,1,FI)
    elif t=='trident':
        L(p(-22),p(22),hx(GO[2]),2);b.poly([p(21,-7),p(24,-7),p(24,7),p(21,7)],GO)
        for s in(-6.5,0,6.5):b.poly([p(23,s-1.4),p(32,s-1),p(36 if s==0 else 34,s),p(32,s+1),p(23,s+1.4)],SL)
    elif t=='axe':
        L(p(-10),p(20),hx(WOOD[2]),2);b.poly([p(11,1),p(8,9),p(14,13),p(20,13),p(24,8),p(20,1)],SL);b.poly([p(12,-1),p(11,-6),p(16,-8),p(20,-6),p(19,-1)],SL);L(p(10,10),p(21,12),w,1)
    elif t=='bow':
        P=[p(-4,0)]
        e1,e2=h-n*0+A_([-d[0]*9,-d[1]*9])+n*20*z,h-d*9-n*20*z;b.tube([e1,h+d*1+n*10*z,h+d*2.5,h+d*1-n*10*z,e2],2.2,2.2,WOOD);b.blob(*e1,1.4,1.4,GO);b.blob(*e2,1.4,1.4,GO);s=h-d*19;L(e1,s,w,1);L(s,e2,w,1);L(s-d*2,h+d*9,hx(WOOD[3]),1);b.poly([h+d*8-n*2.4,h+d*14,h+d*8+n*2.4],SL)
    elif t=='hammer':
        L(p(-9),p(20),hx(WOOD[2]),2);b.poly([p(15,-9),p(25,-9),p(25,9),p(15,9)],GN if at!='yellow' else GO);b.poly([p(14,7),p(26,7),p(26,11),p(14,11)],SL);b.poly([p(14,-7),p(26,-7),p(26,-11),p(14,-11)],SL);L(p(20,-5),p(20,5),c,1)
    elif t=='torch':
        L(p(-7),p(9),hx(WOOD[2]),3);b.poly([p(8,-3.4),p(12,-4),p(12,4),p(8,3.4)],GO);o=p(15)
        for k,(rx,hh) in enumerate(((6.4,17),(4.4,12),(2.4,7))):b.poly([o+[-rx,1],o+[-rx*.7,-hh*.5],o+[-rx*.2,-hh*.4],o+[rx*.1,-hh],o+[rx*.5,-hh*.5],o+[rx,-hh*.6],o+[rx,1],o+[0,4]],[FI,['dc4420','fc8c30','ffb040','ffe070','fffce0'],['ffd458','fff0a0','fffce0','ffffff','ffffff']][k],sh=k==0)
    elif t=='staff':
        L(p(-24),p(18),hx(WOOD[2]),2);b.tube([p(17),p(22,6),p(29,4),p(29,-4),p(22,-6),p(18,-2)],2.4,1.6,GO);b.blob(*p(24),3.4,3.4,GL);b.f.px([p(24)+[-1,-1]],hx('ffffff'))
    elif t=='lantern':
        L(h,h+[0,5],hx(GN[2]),1);x,y=h+[0,12*z];m=(np.hypot(X-x,Y-y)<13)&(np.hypot(X-x,Y-y)>11.6);b.im[m]=hx('fff0a0');b.m|=m;b.poly([(x-5,y-5),(x-3,y-8),(x+3,y-8),(x+5,y-5)],GO);b.poly([(x-4.4,y-5),(x+4.4,y-5),(x+4.4,y+5),(x-4.4,y+5)],['f8a030','fcc850','fff0a0','fffce0','ffffff']);b.poly([(x-5,y+5),(x+5,y+5),(x+5,y+7),(x-5,y+7)],GO);L((x-2,y-5),(x-2,y+4),hx(GO[1]),1);L((x+2,y-5),(x+2,y+4),hx(GO[1]),1)
    elif t=='scroll':
        P=[h+[-15,3],h+[-5,-3],h+[6,2],h+[17,-5],h+[25,-3]];Q,D=b.tube(P,9,9,PAGE)
        for o in(-2.4,0,2.4):
            for k in range(4,len(Q)-4,6):b.f.line(Q[k]+[0,o],Q[k+3]+[0,o],hx(MG[at][0]) if (k//6)%3==0 else hx('5c4c5c'),1)
        for e in(P[0],P[-1]):b.tube([A_(e)+[0,-6.4],A_(e)+[0,6.4]],3,3,WOOD)
    elif t=='plant':
        b.tube([h+[0,3],h+d*6,h+d*13+n*2],1.8,1.2,LF)
        for u,s in((4,1),(6,-1),(9,1),(11,-1)):o=h+d*u;e=o+d*3+n*s*7;b.poly([o,o+d*4+n*s*3,e,o+d*.4+n*s*4.4],LF)
        o=h+d*16+n*2;F_=[FI,['8c2c6c','d0509c','f88cc4','ffc8e0','ffffff'],['b87c14','f0b82c','ffe06c','fff8b8','ffffff'],['5c50b0','8c84e0','bcb8fc','e4e4ff','ffffff']][int(h[0]*3+h[1])%4]
        for k in range(6):b.blob(*(o+U(k*1.047)*3.4),2.3,2.3,F_)
        b.blob(*o,1.7,1.7,GO)
    elif t=='book':
        o=h+[0,-3];
        for s in(-1,1):b.poly([o+[0,4],o+[0,-6],o+[s*6,-8.4],o+[s*13,-6.4],o+[s*13,4],o+[s*6,2]],PAGE if s>0 else ['746454','a89878','d0c4a4','f0e4cc','ffffff'])
        b.f.line(o+[-13,5],o+[0,6],hx(LE[2]),1);b.f.line(o+[0,6],o+[13,5],hx(LE[2]),1)
        for k in range(3):b.f.line(o+[3,-4+k*2.6],o+[10,-5+k*2.6],hx('7c6c7c'),1);b.f.line(o+[-10,-5+k*2.6],o+[-3,-4+k*2.6],c if k==1 else hx('7c6c7c'),1)
        for x,y in((-9,-14),(-2,-18),(6,-13),(12,-19)):b.poly([o+[x-2,y],o+[x,y-1.6],o+[x+3,y+.4],o+[x,y+1.6]],PAGE)
    elif t=='orb':
        x,y=h+[0,-9];b.blob(x,y,7,7,GL if at!='yellow' else GO);m=np.abs(np.hypot((X-x)/11,(Y-y)/3.4)-1)<.16;b.im[m&(Y>y-1)]=w;b.m|=m&(Y>y-1);m=np.abs(np.hypot((X-x)/3.2,(Y-y)/10)-1)<.16;b.im[m]=c;b.m|=m;b.f.px([(x-2,y-3),(x-3,y-2)],hx('ffffff'))
    elif t=='hoe':
        L(p(-16),p(19),hx(WOOD[2]),2);b.poly([p(17,2),p(20,2),p(21,-9),p(15,-10)],SL);L(p(16,-9),p(21,-8),w,1)
    elif t=='flask':
        x,y=h+[0,-6];b.poly([(x-1.6,y-9),(x+1.6,y-9),(x+1.6,y-3),(x-1.6,y-3)],GL);b.blob(x,y+1,5.8,5.6,GL);m=(((X-x)/5)**2+((Y-y-1)/4.8)**2<1)&(Y>y+.5);b.im[m]=c;b.f.line((x-2.4,y-9.6),(x+2.4,y-9.6),hx(WOOD[3]),2)
        for u,v,s in((1,-13,1.4),(4,-17,1.8),(-1,-20,1.2),(5,-23,1)):b.blob(x+u,y+v,s,s,GL)
    elif t=='spindle':
        L(h+[0,-15],h+[0,11],hx(WOOD[3]),2);b.blob(h[0],h[1]-5,4.4,7,['a89c98','d0c8c0','ece8dc','fcfcf4','ffffff']);b.blob(h[0],h[1]+6,5,1.8,WOOD)
        Q=[h+[0,-12],h+[-16,-20],h+[-30,-6],h+[-22,12]];b.tube(Q,1,1,['ffffff']*5)
    elif t=='gear':gear(b,*(h+d*9),9.5*z,GO,9,.2);gear(b,*(h+d*9+[12,11]),5,SL,7,.1)
    elif t=='sextant':
        o=p(3);b.poly([o+[-9,8],o+[0,-11],o+[9,8],o+[6,8],o+[0,-4],o+[-6,8]],GO);a_=np.arctan2(Y-o[1]+11,X-o[0]);r=np.hypot(X-o[0],Y-o[1]+11);m=(np.abs(r-20)<1.5)&(a_>.95)&(a_<2.2);b.im[m]=hx(GO[3]);b.m|=m;L(o+[0,-10],o+[4,8],w,1);b.tube([o+[-9,-1],o+[7,-4]],3,3.4,SL)
def hero(at,spec,pose,seed,ang=None,it=None,outfit=None,palette=None,hairc=None,skin=None,eye=None,boots=None,cape=None,extra=None,scale=1.,noback=False):
    """回傳 (背景用函式, Be)。spec：性別 髮型 頭飾 道具"""
    r=np.random.default_rng(seed);sex,hs,hat,tool=spec.split()[:4];tool=it or tool;p=dict(PO[pose]);p['ang']=p['ang'] if ang is None else ang;A,B=palette or CL[at][int(r.integers(4))]
    sk=skin or SKINS[[0,1,1,2][int(r.integers(4))] if hat not in('turban',) else 1+int(r.integers(2))];hr=hairc or HAIR[int(r.choice([0,1,2,3,4,5],p=[.3,.22,.16,.1,.1,.12]))]
    outfit=outfit or ('armor' if tool in('sword','spear','axe','trident') or hat=='helm' else 'robe' if hat in('turban','hood') or tool in('book','scroll') and hat=='cap' else 'coat' if tool in('sextant','orb','lantern','staff','bow') else 'vest')
    cape=(outfit=='armor' or hat in('crown','helm') or r.random()<.35) if cape is None else cape
    H=A_(p['H'][:2]);rot=p['H'][2];C,P=A_(p['C']),A_(p['P']);m=sex=='m';ax=(P-C)/np.hypot(*(P-C));n=A_([ax[1],-ax[0]]);at_=lambda o,u,v:tuple(A_(o)+n*u+ax*v);b=Be();L=R_(rot);wf=A_(p['w']);sw=5.6 if m else 4.7
    gold=GO if at!='yellow' else SL
    # 披風
    if cape:
        base=at_(C,-1,-3.4)
        for k in range(5):
            s=(k-2)*.24;e=A_([wf[0]*math.cos(s)-wf[1]*math.sin(s),wf[0]*math.sin(s)+wf[1]*math.cos(s)]);e=e/np.hypot(*e)*(37-abs(k-2)*4-(k%2)*3);nn=A_([-e[1],e[0]])/30
            b.tube([base,A_(base)+e*.35+nn*3+[0,2],A_(base)+e*.7-nn*3+[0,2],A_(base)+e-nn*1+[0,3]],4.6,1,B,1+(k%2),mid=5.4)
    # 後髮
    hb={'long':[(([-5,4],[-12,7],[-18,4]),6),(([-4,8],[-10,14],[-16,15]),5)],'tail':[(([-7,-3],[-15,-3],[-23,3]),5.4),(([-7,-1],[-13,5],[-19,10]),4)],'bun':[],'short':[],'bald':[]}[hs]
    def fl(q):q=A_(q);return H+A_([-abs(q[0])*(1 if wf[0]<0 else -1),q[1]+wf[1]*6])
    for q,w in hb:b.tube([L(H,-.5,-1.5)]+[fl(z) for z in q],w,1,hr,1)
    if hat=='band':
        for k in(0,1):b.tube([L(H,-3.6,-2)]+[fl(z) for z in((-8,-4+k*3),(-14,-1+k*4),(-20,-5+k*5))],1.8,1.2,A if k else B)
    sl=outfit in('robe','coat','dress');bt=boots or LE
    def arm(e,h,s,far):
        S=at_(C,s,-3);b.tube([S,e,h],4 if m else 3.3,2.8 if m else 2.3,A if sl else sk,far)
        e,h=A_(e),A_(h);d=h-e;g=np.hypot(*d)+1e-6
        if outfit in('robe','dress'):b.poly([e+d*.15+[0,-2.2],e+d*.85+[0,-2.2],e+d*.95+[0,4.4],e+d*.55+[0,7],e+d*.1+[0,3]],A,far)
        else:b.tube([e+d*.2,e+d*.84],4,3.6,{'armor':SL,'vest':LE,'coat':B}[outfit],far)
        b.blob(h[0],h[1],1.9,1.9,sk,far=far);b.f.px([h+d/g*2.2],hx(sk[3-far]))
        if outfit=='armor':b.blob(S[0],S[1],3.8,3.2,A,far=far);b.f.line((S[0]-3,S[1]+1.6),(S[0]+3,S[1]+1.6),hx(gold[3]),1)
        elif outfit=='vest':b.tube([S,(A_(S)*.5+e*.5)],4.8,4,B,far)
    def leg(k,t,s,far):
        h=at_(P,s,1);k,t=A_(k),A_(t);c=sk if outfit=='dress' else B if outfit!='vest' else A;b.tube([h,k],5.8 if m else 5.2,4.4,c,far);b.tube([k,t],4.4,3.2,c,far);b.tube([k+(t-k)*.35,t],4.8,3.8,bt if outfit!='armor' else GN,far)
        d=(t-k)/(np.hypot(*(t-k))+1e-6);q=A_([-d[1],d[0]]);q=q if q[0]>0 else -q;b.poly([t-d*1.5-q*2.2,t-d*2+q*1.6,t+d*.4+q*5,t+d*1.9+q*5,t+d*1.9-q*2.4],bt if outfit!='armor' else GN,far)
        if outfit=='armor':b.blob(k[0],k[1],2.5,2.3,SL,far=far)
    ih=p.get('h','a');H2=(A_(p['a'][1])+A_(p['b'][1]))/2
    def tool_():
        if tool=='none':return
        o={'a':p['a'][1],'b':p['b'][1],'2':H2,'o':(64,20)}[ih];item(b,tool,o,p['ang'],at,scale if tool in('hammer','axe','gear','sword') else 1)
    if ih in('b','o') and tool!='bow':tool_()
    if extra:extra(b,p)
    arm(*p['b'],-sw*.8,1);leg(*p['l'],-2,1);leg(*p['k'],2.2,0)
    if outfit in('robe','dress'): # 一整片裙擺，隨動作展開
        q=.5 if outfit=='robe' else .02;ks,ls=p['k'],p['l'];hem=lambda z:A_(z[0])+(A_(z[1])-A_(z[0]))*q
        K_,L_=hem(ks),hem(ls);(K_,L_)=(K_,L_) if K_[0]>=L_[0] else (L_,K_);K_=K_+[3.4,0]+wf*1.5;L_=L_+[-3.4,0]+wf*4;hp=[A_(at_(P,sw-.8,-1)),A_(at_(P,-sw+.8,-1))];hp=hp if hp[0][0]>=hp[1][0] else hp[::-1];md=(K_+L_)/2+[0,3]
        b.poly([hp[1],hp[0],(hp[0]+K_)/2+[1.4,0],K_,K_*.66+L_*.34+[0,3.4],md-[0,1.6],L_*.66+K_*.34+[0,3.4],L_,(hp[1]+L_)/2+[-1.4,0]],A)
        for z in(.25,.5,.75):b.f.line(hp[1]*(1-z)+hp[0]*z+[0,4],(L_*(1-z)+K_*z)+[0,1],hx(A[1 if z==.5 else 2]),1)
        b.f.line(L_+[1,-1],md+[0,-2.6],hx(B[3]),1);b.f.line(md+[0,-2.6],K_+[-1,-1],hx(B[3]),1)
    elif outfit=='coat':
        for (k,t),s,fr in((p['l'],-2.4,1),(p['k'],2.4,0)):k=A_(k);h=A_(at_(P,s,-.5));b.tube([h,h*.35+k*.65+[0,.5],k+wf*1.6+[0,1]],7.4,6,A,fr)
        b.tube([at_(P,-3,0),A_(at_(P,-3,6))+wf*7,A_(at_(P,-3,10))+wf*15],7,5,A,1)
    # 軀幹
    b.tube([tuple(H*.55+C*.45),at_(C,0,-4)],3.6 if m else 2.8,3.8,sk);g=np.hypot(*(P-C));wa=4 if m else 3.1
    b.poly([at_(C,-sw,-3.8),at_(C,-2,-5),at_(C,2,-5),at_(C,sw,-3.8),at_(C,sw-.8,2),at_(C,wa,g*.62),at_(C,sw-.6,g+1.4),at_(C,-sw+.6,g+1.4),at_(C,-wa,g*.62),at_(C,-sw+.8,2)],A)
    if outfit=='armor':
        b.poly([at_(C,-sw-.2,-3),at_(C,0,-4),at_(C,sw+.2,-3),at_(C,sw-.6,2.6),at_(C,0,4.6),at_(C,-sw+.6,2.6)],SL if r.random()<.5 else A);b.f.line(at_(C,-sw,-2.6),at_(C,0,-1),hx(gold[3]),1);b.f.line(at_(C,0,-1),at_(C,sw,-2.6),hx(gold[3]),1);b.f.px([at_(C,0,1),at_(C,0,2)],hx(MG[at][0]))
        for s in(-1,0,1):b.poly([at_(P,s*3.4-2,0),at_(P,s*3.4+2,0),at_(P,s*3.8+1.8,5.4),at_(P,s*3.8-1.8,5.4)],A if s else B)
    elif outfit in('robe','dress'):b.f.line(at_(C,-3.4,-4),at_(C,1,1),hx(B[3]),2);b.f.line(at_(C,3.4,-4),at_(C,1,1),hx(B[3]),2);b.poly([at_(P,-sw+.4,-3),at_(P,sw-.4,-3),at_(P,sw-.4,.4),at_(P,-sw+.4,.4)],B);b.tube([at_(P,1,0),A_(at_(P,1,6))+wf*2,A_(at_(P,1,11))+wf*5],2.2,1.6,gold)
    elif outfit=='coat':b.poly([at_(C,-1.6,-4.6),at_(C,1.6,-4.6),at_(C,2,g),at_(C,-2,g)],PAGE);b.f.line(at_(C,-2,-4.4),at_(C,-2.2,g),hx(gold[3]),1);b.f.line(at_(C,2,-4.4),at_(C,2.2,g),hx(gold[3]),1);b.f.line(at_(P,-sw+.8,-1),at_(P,sw-.8,-1),hx(LE[2]),2)
    else:
        b.poly([at_(C,-1.8,-4.6),at_(C,1.8,-4.6),at_(C,1.4,4),at_(C,-1.4,4)],PAGE);b.poly([at_(P,-sw+.6,-2),at_(P,sw-.6,-2),at_(P,sw-.2,1),at_(P,-sw+.2,1)],LE);b.f.px([at_(P,0,-.6),at_(P,1,-.6)],hx(gold[3]))
        b.poly([at_(P,-sw+.4,0),at_(P,sw-.4,0),at_(P,sw+1,5),at_(P,0,6.4),at_(P,-sw-1,5)],A)
    if (outfit!='armor' and r.random()<.5) or cape:b.tube([at_(C,-3.4,-4.6),at_(C,0,-3.2),at_(C,3.4,-4.6)],3,3,B)
    # 頭
    ex=eye or {'red':'e03030','blue':'2c7cf0','green':'1c9c54','yellow':'d08010'}[at]
    b.blob(*L(H,-3.7,.8),1.4,1.6,sk);b.blob(H[0],H[1],4.5,5,sk,rot)
    if hs!='bald':b.blob(*L(H,-.9,-2.5),5.3,3.9,hr,rot);b.tube([L(H,-3.8,-2),L(H,-4.2,1),L(H,-3.6,4 if hs!='short' else 2)],3,1.4,hr);b.tube([L(H,.4,-4.4),L(H,3.2,-2.8),L(H,4.4,0)],2.6,1,hr);b.tube([L(H,-.2,-4),L(H,.8,-1)],2.6,1,hr)
    if hs=='short' and hat in('none','band','crown'):
        for u,v,x,y in((-3,-4,-8,-7),(-1,-5.4,-4,-10),(-4,-1,-9,-2),(1.6,-5.4,1,-9)):b.tube([L(H,u,v),L(H,x,y)],3,.8,hr)
    if hs=='bun' and hat!='hood':b.blob(*L(H,-2.6,-7.4),2.6,2.6,hr);b.f.line(L(H,-5.4,-6),L(H,.4,-7),hx(gold[3]),1)
    if hs=='tail':b.blob(*L(H,-5,-3.4),1.6,1.6,gold)
    for u in(.9,3.5):b.f.px([L(H,u,.8)],IN);b.f.px([L(H,u,1.9)],hx(ex))
    if m:b.f.line(L(H,.2,-.5),L(H,1.5,-.3),hx(hr[0]),1)
    b.f.px([L(H,2.4,3.9)],hx('a84c4c'));
    if m and (hs in('long','bald') or hat in('turban','hood')) and r.random()<.75:b.poly([L(H,-1.4,3),L(H,1.2,3.4),L(H,4.2,3),L(H,3.4,6),L(H,2,8.4),L(H,-.4,6)],hr);b.f.px([L(H,2.4,3.9)],hx('a84c4c'))
    if hat=='band':b.f.line(L(H,-4.6,-2.2),L(H,4.4,-2.6),hx(B[3]),2);b.f.px([L(H,2,-2.5)],hx(gold[4]))
    if hat=='crown':b.poly([L(H,-4.6,-4),L(H,-5,-8.6),L(H,-2.6,-6.4),L(H,-.4,-9.6),L(H,1.8,-6.4),L(H,4.2,-8.6),L(H,4,-4)],gold);b.f.px([L(H,-.4,-5.2)],hx(MG[at][0]))
    if hat=='turban':
        b.blob(*L(H,-.8,-4.4),6.2,4,B,rot);b.blob(*L(H,-1,-6.6),4.6,2.8,B,rot)
        for k in(-3,0,3):b.f.line(L(H,k-2,-2),L(H,k+1.4,-7.4),hx(B[1]),1)
        b.blob(*L(H,2.4,-5),1.4,1.6,gold);b.tube([L(H,2.4,-6),L(H,1.4,-10),L(H,-1,-12)],1.8,1,PAGE)
    if hat=='hood':
        b.poly([L(H,-2,6),L(H,-5.8,3),L(H,-6.4,-3),L(H,-3,-7.4),L(H,1.4,-7.4),L(H,5,-4),L(H,4.4,-2.2),L(H,0,-3.4),L(H,-2.6,-1),L(H,-2.6,3)],B);b.f.line(L(H,-2.6,2.6),L(H,-2.4,-1),hx(gold[3]),1);b.f.line(L(H,-2.4,-1),L(H,4,-3),hx(gold[3]),1)
    if hat=='helm':
        b.poly([L(H,-5.4,1),L(H,-5.4,-4),L(H,-2,-7.4),L(H,2,-7.4),L(H,5.2,-3.4),L(H,5,-1.4),L(H,-2.4,-1.4),L(H,-3,3)],SL);b.f.line(L(H,-4.6,-2),L(H,5,-2.2),hx(gold[3]),1);b.tube([L(H,0,-7),L(H,-5,-12),L(H,-12,-10),A_(L(H,-17,-5))],4.4,1.4,B if at!='red' else FI);b.poly([L(H,1.6,-6),L(H,5,-11),L(H,3.6,-5)],gold)
    if hat=='cap':
        if hs=='bun':b.poly([L(H,-5,-3),L(H,-4.6,-8),L(H,2.4,-9.4),L(H,4.4,-3.4)],B);b.f.line(L(H,-5,-3.4),L(H,4.6,-3.6),hx(gold[3]),1);b.tube([L(H,-5,-5),L(H,-10,-5.4),A_(L(H,-15,-3))+wf*2],2.2,1.4,B)
        else:b.blob(*L(H,-1.4,-5),6.6,3,B,rot-.15);b.f.line(L(H,-5,-3.2),L(H,4.6,-3.4),hx(B[1]),1);b.tube([L(H,-3,-6),L(H,-9,-11),L(H,-15,-10)],3,1,PAGE)
    # 前手與道具
    if ih=='b' and tool=='bow':item(b,'bow',p['b'][1],p['ang'],at);
    if ih in('a','2'):tool_()
    if ih=='b' and tool=='bow':arm(*p['b'],-sw*.8,1)
    if ih=='2':arm(*p['b'],-sw*.8,0)
    arm(*p['a'],sw*.8,0)
    if pose=='smith' and tool in('hammer','gear'):b.poly([(56,57),(76,57),(79,60),(70,62),(70,66),(74,69),(60,69),(64,66),(64,62)],GN);b.poly([(60,54),(72,54),(72,57),(60,57)],FI)
    if pose=='lean':b.poly([(50,69),(52,59),(58,56),(66,57),(70,63),(72,69)],GN)
    fxfront(b,p,at,r);return b,p,r
BGC={}
def bgs(seed,at,dim=.52):
    A=M.Art(seed,at);M.background(A);l=A.im[1::3,1::3].astype(float)[:GH,:GW];return l*dim+l.mean((0,1))*.12
def compose(l,b,p=None,flip=False,at='red',r=None,shadow=True,dx=0):
    if p:l=halo(l,45,32,32,hx(MG[at][0]),.26);fxback(b,l,p,at,r);motes(l,at,r)
    if flip:l=l[:,::-1].copy();b.im=b.im[:,::-1].copy();b.m=b.m[:,::-1].copy()
    if dx:
        z=np.zeros_like(b.m);i=np.zeros_like(b.im)
        if dx>0:z[:,dx:]=b.m[:,:-dx];i[:,dx:]=b.im[:,:-dx]
        else:z[:,:dx]=b.m[:,-dx:];i[:,:dx]=b.im[:,-dx:]
        b.m,b.im=z,i
    if shadow:l[((X-45-dx)/30)**2+((Y-69)/2.6)**2<1]*=.5
    return put(l,b,0)
def save(l,path):Image.fromarray(np.clip(l,0,255).astype(np.uint8)).quantize(160,dither=0).save(path,optimize=True)

# 每名人物的姿勢（同屬性內不重複）：id -> (姿勢, 道具角度)
MAP={'red':dict(zip([*range(1,28)],['slash','crouch','dive','jump','draw','run','skyshot','sweep:.05','back','lift','thrust','throw','point','airshot','offer:-1.35','float_','stride:-1.15','spin','tip','raise_','kneel','heavy','shoulder','boss','smith','lean:-1.75','cast'])),
 'blue':dict(zip([*range(2,28)],['stride:-1.45','skyshot','smith','draw','thrust','throw','point','float_','lean','kneel','tip','cast','spin','boss','crouch','sweep:.05','lift','raise_','run','slash','offer','dive','shoulder','gaze','jump','back'])),
 'green':dict(zip([*range(1,28)],['offer','raise_','float_','cast','sweep','lift','lean','heavy','gaze','spin','back','shoulder','smith','kneel:-1.4','run:-2','throw','dive:-.9','tip:-2.1','boss','jump','stride','point','thrust','skyshot','draw:-1.2','crouch','slash'])),
 'yellow':dict(zip([*range(1,28)],['offer','smith','heavy','lift','throw','spin','gaze','draw','float_','slash','shoulder','boss','cast','dive','back','thrust','stride','kneel:-1.2','raise_','jump','run','crouch','skyshot','sweep:-.3','tip','lean','point']))}
SKIN_={'red-011':3,'red-018':3,'red-020':3,'red-012':2,'red-014':2,'red-015':2,'red-009':2,'red-001':1,'red-002':1,'red-007':0,'red-025':1,'blue-006':2,'blue-017':2,'blue-022':2,'blue-015':2}
def person(c):
    at,i=c['attr'],int(c['id'][-3:]);ps,_,g=MAP[at][i].partition(':');seed=zlib.crc32((c['id']+c['name']).encode());sp=c['art'];sx,hs,hat,tool=sp.split()[:4]
    k=dict(skin=SKINS[SKIN_[c['id']]]) if c['id'] in SKIN_ else {}
    if hat in('cap','turban') or SKIN_.get(c['id'],0)>1:k['hairc']=HAIR[[0,0,1,4][seed%4] if c['cost']>=3 else seed%2]
    b,p,r=hero(at,sp,ps,seed,ang=float(g) if g else None,palette=CL[at][(i*3+i//4)%4],**k);l=bgs(seed,at)
    if c['kind']=='extra' or c['cost']>=6:
        col,w=map(hx,MG[at]);l=halo(l,45,30,36,col,.45)
        for q,t in((34,1.4),(31,.6)):d=np.abs(np.hypot(X-45,Y-34)-q);l[d<t]=l[d<t]*.3+A_(hx('ffe08c'))*.7
        for a in range(24):
            for q in(36.5,38):x,y=A_((45,34))+U(a*math.pi/12)*q;(0<=int(x)<GW and 0<=int(y)<GH) and l.__setitem__((int(y),int(x)),hx('fff4c0'))
    return compose(l,b,p,i%3==0,at,r)
# 場景卡：id -> (姿勢, 道具, 服裝設定, 面向是否翻轉)
SC={'red':{28:('run','f long hood','sword'),29:('throw','f bun none','orb'),30:('point','m long helm','sword'),31:('raise_','f tail helm','axe'),32:('dive','m long band','spear'),33:('heavy','m short band','hammer'),34:('jump','m short helm','torch'),35:('slash','m long helm','sword'),36:('smith','m short none','hammer'),37:('crouch','f tail none','spear'),38:('thrust','f bun none','spear'),39:('kneel','m bun band','sword'),40:('sweep','m short helm','spear')},
 'blue':{28:('stride','m long turban','staff'),29:('lift','m short band','orb'),30:('dive','m short none','none'),31:('float_','f bun none','plant'),32:('lean','m bun none','book'),33:('skyshot','m long turban','sextant'),34:('point','m short cap','staff'),35:('kneel','m bun cap','lantern'),36:('back','m short cap','none'),37:('draw','m short hood','scroll'),38:('boss','f long hood','orb'),39:('offer','m bun none','book'),40:('raise_','f bun none','lantern')},
 'green':{28:('sweep','m bun cap','hoe'),29:('cast','m long cap','book'),30:('boss','m bun cap','book'),31:('gaze','m short cap','plant'),32:('crouch','m long turban','hoe'),33:('lift','f tail band','plant'),34:('run','m bun none','plant'),35:('tip','m long cap','staff'),36:('offer','f bun none','torch'),37:('spin','f long none','plant'),38:('point','m bun cap','scroll'),39:('kneel','f bun hood','plant'),40:('throw','f long hood','flask')},
 'yellow':{28:('point','m bun cap','scroll'),29:('back','m bun cap','gear'),30:('shoulder','m bun cap','hammer'),31:('smith','m long none','hammer'),32:('cast','m short cap','book'),33:('stride','m bun cap','staff'),34:('gaze','m bald hood','orb'),35:('skyshot','m long turban','sextant'),36:('run','m short none','gear'),37:('spin','f tail none','gear'),38:('lift','m short band','gear'),39:('heavy','m short hood','hammer'),40:('jump','m bun none','hammer')}}
def scene(c):
    at,i=c['attr'],int(c['id'][-3:]);ps,sp,tool=SC[at][i];seed=zlib.crc32((c['id']+c['name']).encode());s=-1 if i%2 else 1
    A=M.Art(seed,at);M.background(A);base=A.im.copy();M.scene(A,c['art']);ob=A.im[1::3,1::3].astype(float)[:GH,:GW];m=A.mask[1::3,1::3][:GH,:GW];l=base[1::3,1::3].astype(float)[:GH,:GW]*.62
    full=m.mean()>.62;dx=0 if full else 15*s;O=np.zeros_like(ob);Mk=np.zeros_like(m)
    if dx>0:O[:,dx:]=ob[:,:-dx];Mk[:,dx:]=m[:,:-dx]
    elif dx<0:O[:,:dx]=ob[:,-dx:];Mk[:,:dx]=m[:,-dx:]
    else:O,Mk=ob,m
    o=np.zeros_like(Mk)
    for a,d in((0,1),(0,-1),(1,0),(-1,0)):o|=np.roll(Mk,(a,d),(0,1))
    l[o&~Mk]*=.35;l[Mk]=O[Mk]*(.62 if full else .84);b,p,r=hero(at,sp+' '+tool,ps,seed,palette=CL[at][i%4]);hxo=45-17*s
    l=halo(l,hxo,36,22,hx(MG[at][0]),.28);motes(l,at,r);return compose(l,b,None,s<0 if ps not in('back',) else s>0,at,r,True,-17*s if s>0 else 17)
def noah(k):
    """諾亞：淺藍髮側馬尾、白洋裝、藍披風與三角法杖；反轉為粉髮黑衣紅劍"""
    HB=['3c6c94','6ca4c8','a0d0e8','d0ecf8','ffffff'];WD=['64789c','9cb0cc','d0dcec','f0f6fc','ffffff'];CP=['0c1c54','1c3c94','2c5cc8','5490ec','a4ccff'];HP=['7c2848','bc5478','ec8ca8','fcc0cc','fff0f0'];BK=['08080f','14141f','242434','3c3c50','5c5c74'];RD=['5c1020','a82034','ec4858','ff9ca0','ffe4e0']
    def staff(b,h,a,up=15):
        h=A_(h);d=U(a);n=A_([-d[1],d[0]]);b.f.line(h-d*28,h+d*(up-7),hx(SL[2]),2);b.f.line(h-d*3,h+d*1,hx(GO[3]),3);o=h+d*up;P=[o+d*8,o-d*6+n*8,o-d*6-n*8]
        for a_,c_ in zip(P,P[1:]+P[:1]):b.tube([a_,c_],2.2,2.2,GO)
        b.blob(o[0],o[1]-.5,3,3.6,GL);b.f.px([o-[1,2]],hx('ffffff'))
    ps,g=[('kneel',-1.5),('stride',-1.35),('slash',.45),('cast',-1.2)][k-1];inv=k==3;at='red' if inv else 'blue';p=PO[ps];ang=p['ang'] if g is None else g
    b,p,r=hero(at,'f tail none '+('sword' if inv else 'none'),ps,70+k,ang=ang,outfit='coat' if inv else 'dress',boots=BK if inv else CP,palette=(BK,RD) if inv else (WD,CP),hairc=HP if inv else HB,skin=SK,eye='f03048' if inv else '2c6cf0',cape=k!=1)
    if not inv:
        h=p['a'][1];staff(b,h,ang,[21,13,0,9][k-1]);b.blob(h[0],h[1],2,2,SK)
    l=bgs(300+k*7,'blue')
    if inv:l=255-l*1.2;l=l*.16+A_([70,10,30])*.6;l=halo(l,45,34,32,(255,80,100),.5)
    if k==4:
        l=halo(l,45,30,34,(150,230,255),.5);q=[(30,10),(37,24),(33,33),(42,44),(36,55)]
        for a,d in zip(q,q[1:]):b.f.line(A_(a)+[8,0],A_(d)+[8,0],hx('5cf4ff'),1)
        for s in(-1,1):b.fan((45,30),(-.9 if s>0 else math.pi+.9)-.7,(-.9 if s>0 else math.pi+.9)+.7,3,WT,3)
    return compose(l,b,p,k==2,at,r)
if __name__=='__main__':
    os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'));want=sys.argv[1:]
    for c in json.load(open('public/cards/base.json')):
        if c['art']=='cat' or want and c['id'] not in want:continue
        save(person(c) if c['kind'] in('char','extra') else scene(c),f"public/art/{c['id']}.png")
    for k in range(1,5):
        if not want or f'noah-00{k}' in want:save(noah(k),f'public/art/noah-00{k}.png')
