import math,os,re
S=os.environ['S']
K,B,G,W,T,GA='#121212','#A8552A','#8E9196','#FFFFFF','#E9D4CA','#5E6166'
def poly(pts): return 'M'+' L'.join(f'{x:.2f},{y:.2f}' for x,y in pts)+'Z'
def toe(cx,cy,rx,ry,rot,n=2.6,N=120):
    r=math.radians(rot);P=[]
    for i in range(N):
        t=2*math.pi*i/N;c,s=math.cos(t),math.sin(t)
        x=rx*math.copysign(abs(c)**(2/n),c);y=ry*math.copysign(abs(s)**(2/n),s)
        P.append((cx+x*math.cos(r)-y*math.sin(r),cy+x*math.sin(r)+y*math.cos(r)))
    return poly(P)
def pad(cx,cy,w,h,N=240):  # dog metacarpal pad: domed top, three soft lobes at the bottom
    P=[]
    for i in range(N):
        t=2*math.pi*i/N;c,s=math.cos(t),math.sin(t)   # s>0 = bottom (svg y down)
        x=w*math.copysign(abs(c)**(2/2.8),c);y=h*math.copysign(abs(s)**(2/2.8),s)
        if s<0: x*=1-0.22*(-s)**1.5                     # narrower dome
        if s>0: y*=1-0.07*s*(1-math.cos(3*(t-math.pi/2)))  # three lobes along the bottom edge
        P.append((cx+x,cy+y))
    return poly(P)
def shapes():
    sh=[pad(0,30,58,44)]
    R,cy=96,30
    for a,sc in((-58,.86),(-20,1),(20,1),(58,.86)):
        r=math.radians(a); x=R*math.sin(r); y=cy-R*math.cos(r)
        sh.append(toe(x,y,17*sc,23*sc,a))
    # optical centre: shift so bbox centre sits at 0,4
    pts=[tuple(map(float,p.split(','))) for d in sh for p in d[1:-1].split(' L')]
    xs,ys=[p[0] for p in pts],[p[1] for p in pts]; dx=-(min(xs)+max(xs))/2; dy=4-(min(ys)+max(ys))/2
    sc=200/max(max(xs)-min(xs),max(ys)-min(ys))
    return [re.sub(r'(-?\d+\.\d+),(-?\d+\.\d+)',lambda m:f'{(float(m[1])+dx)*sc:.2f},{(float(m[2])+dy)*sc:.2f}',d) for d in sh]
SH=shapes()
def paw(cols,x,y,size):
    k=size/200
    return f'<g transform="translate({x},{y}) scale({k})">'+''.join(f'<path d="{d}" fill="{c}"/>' for c,d in zip(cols,SH))+'</g>'
# tile mark from the kit, for side-by-side
m=open(os.path.expanduser('~/repos/ringosec/foundation/brand/kit/mark.svg')).read()
vb=[float(v) for v in re.search(r'viewBox="([^"]+)"',m).group(1).split()]; inner=re.sub(r'^.*?<svg[^>]*>|</svg>\s*$','',m,flags=re.S)
def tile(x,y,size): k=size/vb[2]; return f'<g transform="translate({x-size/2-vb[0]*k},{y-size/2-vb[1]*k}) scale({k})">{inner}</g>'
def word(x,y,fs,ink,dot):
    k=fs/64
    return (f'<text x="{x}" y="{y}" font-size="{fs}" font-weight="800" letter-spacing="{-2.5*k:.2f}" fill="{ink}">rıngo</text>'
            f'<rect x="{x+24*k:.1f}" y="{y-49*k:.1f}" width="{13*k:.1f}" height="{13*k:.1f}" rx="{3.2*k:.1f}" fill="{dot}"/>')
F='font-family="Inter,Helvetica,Arial,sans-serif"'
s=f'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="760" {F}><rect width="1600" height="760" fill="#F4F2EC"/>'
s+=f'<text x="54" y="60" font-size="26" font-weight="700" fill="{K}">Paw, redrawn: three-lobed pad is the goal (brown), four toes are upkeep</text>'
wall=[(B,[W,T,T,T,T]),(K,[B,W,G,G,W]),(W,[B,K,G,G,K]),('#ECE7DD',[B,K,GA,GA,K]),(K,[W]*5),(B,[K]*5)]
for i,(bg,c) in enumerate(wall):
    cx=146+i*262
    s+=f'<circle cx="{cx}" cy="200" r="88" fill="{bg}"'+(' stroke="#DDD" stroke-width="2"' if bg==W else '')+'/>'+paw(c,cx,200,104)
s+=f'<text x="54" y="370" font-size="26" font-weight="700" fill="{K}">Side by side: tile mark vs paw</text>'
for j,(lab,f) in enumerate((('Tile mark (current)',lambda x,y,z:tile(x,y,z)),('Paw',lambda x,y,z:paw([B,K,G,G,K],x,y,z)))):
    x0=54+j*773
    s+=f'<rect x="{x0}" y="400" width="720" height="320" rx="16" fill="{W}"/>'
    s+=f(x0+110,500,120)+word(x0+190,540,96,K,B)
    s+=f(x0+80,650,32)+f(x0+130,650,16)+f'<text x="{x0+170}" y="656" font-size="16" fill="#555">{lab} at 32px and 16px</text>'
open(S+'/paw2.svg','w').write(s+'</svg>')
