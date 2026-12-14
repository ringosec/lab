import math,os,re
S=os.environ['S']
K,B,G,W,T,GA,CR='#121212','#A8552A','#8E9196','#FFFFFF','#E9D4CA','#5E6166','#ECE7DD'
def se(cx,cy,rx,ry,n=2.0,rot=0,N=160):
    r=math.radians(rot);P=[]
    for i in range(N):
        t=2*math.pi*i/N;c,s=math.cos(t),math.sin(t)
        x=rx*math.copysign(abs(c)**(2/n),c);y=ry*math.copysign(abs(s)**(2/n),s)
        P.append(f'{cx+x*math.cos(r)-y*math.sin(r):.2f},{cy+x*math.sin(r)+y*math.cos(r):.2f}')
    return 'M'+' L'.join(P)+'Z'
# teddy paw on a 200 box: one plush silhouette (palm + 4 fused toe bumps), pads inset
TOES=[(-56,-44,-30),(-20,-66,-10),(20,-66,10),(56,-44,30)]
def sil(): return [se(0,22,80,70,n=2.4)]+[se(x,y,27,29,rot=a) for x,y,a in TOES]
def pads(): return [se(0,32,44,34,n=2.3)]+[se(x,y*1.0+4,11,14,rot=a) for x,y,a in TOES]
def paw(silc,padc,toec,x,y,size,gap=None):
    k=size/200;g=f'<g transform="translate({x},{y+4*k}) scale({k})">'
    g+=''.join(f'<path d="{d}" fill="{silc}"/>' for d in sil())
    P=pads(); g+=f'<path d="{P[0]}" fill="{padc}"/>'+''.join(f'<path d="{d}" fill="{toec}"/>' for d in P[1:])
    return g+'</g>'
def word(x,y,fs,ink,dot):
    k=fs/64
    return (f'<text x="{x}" y="{y}" font-size="{fs}" font-weight="800" letter-spacing="{-2.5*k:.2f}" fill="{ink}">rıngo</text>'
            f'<rect x="{x+24*k:.1f}" y="{y-49*k:.1f}" width="{13*k:.1f}" height="{13*k:.1f}" rx="{3.2*k:.1f}" fill="{dot}"/>')
F='font-family="Inter,Helvetica,Arial,sans-serif"'
V=[('A. Black plush, brown pads',K,B,B),('B. Brown plush, cream pads (classic teddy)',B,T,T),('C. Black plush, brown pad, gray toes (4-color)',K,B,G)]
s=f'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="{60+len(V)*300}" {F}><rect width="1600" height="100%" fill="#F4F2EC"/>'
for r,(lab,a,b,c) in enumerate(V):
    y0=30+r*300
    s+=f'<text x="54" y="{y0+24}" font-size="24" font-weight="700" fill="{K}">{lab}</text>'
    s+=paw(a,b,c,150,y0+150,170)
    for i,bg in enumerate((W,CR,K if a!=K else B)):
        cx=380+i*200
        s+=f'<circle cx="{cx}" cy="{y0+150}" r="80" fill="{bg}"'+(' stroke="#DDD" stroke-width="2"' if bg==W else '')+'/>'
        s+=paw(a if not(bg==K and a==K) else W,b,c,cx,y0+150,104) if not(bg==B and a==B) else paw(W,B,B,cx,y0+150,104)
    s+=f'<rect x="980" y="{y0+60}" width="566" height="84" rx="12" fill="{W}" stroke="#E2E2E2"/>'+paw(a,b,c,1022,y0+102,44)+word(1052,y0+116,40,K,B)
    s+=paw(a,b,c,1022,y0+210,32)+paw(a,b,c,1070,y0+210,16)+f'<text x="1100" y="{y0+216}" font-size="16" fill="#555">32px / 16px</text>'
open(S+'/teddy.svg','w').write(s+'</svg>')
