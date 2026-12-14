# Paw-bear traced from the photo: chunky, uneven pads (the "wild" look), shown YC-wall style.
import os,math
S=os.environ['S']
K,B,G,W,CR,FUR='#121212','#A8552A','#8E9196','#FFFFFF','#ECE7DD','#C9A27E'
def smooth(pts):  # closed Catmull-Rom -> cubic bezier path
    n=len(pts); d=f'M{pts[0][0]:.1f},{pts[0][1]:.1f}'
    for i in range(n):
        p0,p1,p2,p3=pts[i-1],pts[i],pts[(i+1)%n],pts[(i+2)%n]
        c1=(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6); c2=(p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6)
        d+=f' C{c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}'
    return d+'Z'
def egg(cx,cy,w,h,rot,taper,n=14):  # wider at the bottom when taper>0
    r=math.radians(rot); out=[]
    for i in range(n):
        t=2*math.pi*i/n; x=w/2*math.cos(t)*(1+taper*math.sin(t)); y=h/2*math.sin(t)
        out.append((cx+x*math.cos(r)-y*math.sin(r),cy+x*math.sin(r)+y*math.cos(r)))
    return out
# coordinates read off the photo (986x1276), centred on the paw
O=(478,705)
PAD=[(300,452),(378,420),(446,428),(480,448),(520,424),(602,414),(668,438),(692,498),(662,570),(592,640),(522,690),(470,702),(418,690),(358,640),(300,580),(274,512)]
TOES=[egg(258,688,160,196,-18,0.08),egg(702,712,156,190,20,0.08),egg(372,878,166,238,-8,0.14),egg(560,862,158,228,9,0.14)]
SHAPES=[('head',PAD),('arm',TOES[0]),('arm',TOES[1]),('leg',TOES[2]),('leg',TOES[3])]
EXT=620  # paw spans ~620 photo px
def bear(cols,x,y,size):
    k=size/EXT; g=f'<g transform="translate({x},{y}) scale({k}) translate({-O[0]},{-O[1]})">'
    for part,pts in SHAPES: g+=f'<path d="{smooth(pts)}" fill="{cols[part]}"/>'
    return g+'</g>'
def word(x,y,fs,ink,dot):
    k=fs/64
    return (f'<text x="{x}" y="{y}" font-size="{fs}" font-weight="800" letter-spacing="{-2.5*k:.2f}" fill="{ink}">rıngo</text>'
            f'<rect x="{x+24*k:.1f}" y="{y-49*k:.1f}" width="{13*k:.1f}" height="{13*k:.1f}" rx="{3.2*k:.1f}" fill="{dot}"/>')
one=lambda c:{'head':c,'arm':c,'leg':c}
four={'head':B,'arm':G,'leg':K}
tile=lambda x,y,s,bg,c,stroke=False:(f'<rect x="{x-s/2}" y="{y-s/2}" width="{s}" height="{s}" rx="{s*0.22}" fill="{bg}"'+(' stroke="#DDD" stroke-width="2"' if stroke else '')+'/>'+bear(c,x,y+s*0.02,s*0.64))
s=f'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" font-family="Inter,Helvetica,Arial,sans-serif"><rect width="1600" height="900" fill="#F4F2EC"/>'
s+=f'<text x="54" y="58" font-size="26" font-weight="700" fill="{K}">Paw-bear traced from the photo: chunky, uneven pads, on YC-wall tiles</text>'
wall=[(B,one(K),'black on brown',0),(K,one(W),'white on black',0),(W,one(K),'black on white',1),(FUR,one(K),'on doodle fur',0),
      (K,{'head':B,'arm':W,'leg':W},'brown head on black',0),(CR,four,'4-color: brown head = goal',0)]
for i,(bg,c,t,st) in enumerate(wall):
    x=150+(i%6)*250; y=210
    s+=tile(x,y,190,bg,c,st)+f'<text x="{x}" y="{y+124}" text-anchor="middle" font-size="16" fill="#555">{t}</text>'
y=420
s+=f'<rect x="54" y="{y}" width="740" height="96" rx="12" fill="{W}" stroke="#E2E2E2"/>'+bear(one(K),104,y+48,60)+word(146,y+64,44,K,B)
s+=f'<rect x="814" y="{y}" width="733" height="96" rx="12" fill="{K}"/>'+bear({'head':B,'arm':W,'leg':W},864,y+48,60)+word(906,y+64,44,W,B)
yy=640
for j,(bg,c) in enumerate(((B,one(K)),(K,one(W)),(W,one(K)),(None,one(K)))):
    for m,sz in enumerate((64,32,16)):
        x=110+j*330+[0,80,130][m]
        s+=(tile(x,yy,sz,bg,c,bg==W) if bg else bear(c,x,yy,sz))
s+=f'<text x="54" y="{yy+80}" font-size="16" fill="#555">64, 32 and 16px: on brown, on black, on white, bare</text>'
open(S+'/bear3.svg','w').write(s+'</svg>')
