# Builds brand/catalog.svg: the logo wall, nav bars, small sizes and wordmark on one sheet.
import math
K,B,G,W,T,GA,BL='#121212','#A8552A','#8E9196','#FFFFFF','#E9D4CA','#5E6166','#D06A38'
CREAM,PAPER='#ECE7DD','#F4F2EC'
def se(a=80,n=5,N=240):
    p=[]
    for i in range(N):
        t=2*math.pi*i/N; c,s=math.cos(t),math.sin(t)
        p.append(f'{a*math.copysign(abs(c)**(2/n),c):.2f},{a*math.copysign(abs(s)**(2/n),s):.2f}')
    return 'M'+' L'.join(p)+'Z'
SE=se(); R=[(-100,-100,78,106),(-6,-100,106,106),(-100,22,78,78),(-6,22,106,78)]
uid=[0]
def mark(tl,goal,bl,br,x,y,size):  # mark is 160 wide (-80..80)
    uid[0]+=1; k=size/160
    t=''.join(f'<rect x="{a}" y="{b}" width="{w}" height="{h}" rx="5" fill="{c}"/>' for (a,b,w,h),c in zip(R,(tl,goal,bl,br)))
    return (f'<clipPath id="q{uid[0]}"><path d="{SE}"/></clipPath>'
            f'<g transform="translate({x},{y}) scale({k})"><g clip-path="url(#q{uid[0]})">{t}</g></g>')
def word(x,y,fs,ink,dot):  # dotless i + brown tile dot
    k=fs/64
    return (f'<text x="{x}" y="{y}" font-size="{fs}" font-weight="800" letter-spacing="{-2.5*k:.2f}" fill="{ink}">rıngo</text>'
            f'<rect x="{x+24*k:.1f}" y="{y-49*k:.1f}" width="{13*k:.1f}" height="{13*k:.1f}" rx="{3.2*k:.1f}" fill="{dot}"/>')
F='font-family="Inter,Helvetica,Arial,sans-serif"'
s=f'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1460" {F}><rect width="1600" height="1460" fill="{PAPER}"/>'
h=lambda y,t: f'<text x="54" y="{y}" font-size="27" font-weight="700" fill="{K}">{t}</text>'
cap=lambda x,y,t,c='#555': f'<text x="{x}" y="{y}" text-anchor="middle" font-size="17" fill="{c}">{t}</text>'
# 1. logo wall
s+=h(60,'Ringo on a YC-style logo wall (circle crop)')
wall=[(B,None,(T,W,T,T),'white on brown','AA'),(K,None,(W,B,G,W),'color on black','AA'),
      (W,'#DDD',(K,B,G,K),'color on white','AA'),(K,None,(W,W,W,W),'white on black','AAA'),
      (CREAM,None,(K,B,GA,K),'color on cream','AA'),(B,None,(K,W,T,K),'brown field','AA')]
for i,(bg,ring,tiles,t,lvl) in enumerate(wall):
    cx=146+i*262
    s+=f'<circle cx="{cx}" cy="200" r="88" fill="{bg}"'+(f' stroke="{ring}" stroke-width="2"' if ring else '')+'/>'
    s+=mark(*tiles,cx-2,201.5,92)
    s+=cap(cx,322,t)+cap(cx,346,lvl,'#8A8A8A')
# 2. nav bars
s+=h(440,'Nav-bar lockup, like Port, Contour, Sun, Orion (~22px mark)')
for j,(bg,ink,tiles,ln) in enumerate([(W,K,(K,B,G,K),'#E2E2E2'),(K,W,(W,B,G,W),K)]):
    y=480+j*120
    x=54
    s+=f'<rect x="{x}" y="{y}" width="1493" height="92" rx="12" fill="{bg}" stroke="{ln}"/>'
    s+=mark(*tiles,x+44,y+46,30)+word(x+70,y+58,40,ink,B)
    s+=f'<text x="{x+1160}" y="{y+53}" font-size="19" fill="{"#555" if bg==W else "#BBB"}">Product     Pricing     Docs</text>'
    s+=f'<rect x="{x+1380}" y="{y+26}" width="88" height="40" rx="8" fill="{B}"/><text x="{x+1424}" y="{y+52}" text-anchor="middle" font-size="16" font-weight="600" fill="{W}">Install</text>'
# 3. small sizes
s+=h(800,'At real size: 32px and 16px')
for i,(bg,tiles) in enumerate([(B,(T,W,T,T)),(K,(W,B,G,W)),(W,(K,B,G,K)),(CREAM,(K,B,GA,K))]):
    x=110+i*190
    s+=f'<circle cx="{x}" cy="860" r="16" fill="{bg}" stroke="#DDD" stroke-width="{1 if bg==W else 0}"/>'+mark(*tiles,x-0.9,860.7,19)
    s+=f'<circle cx="{x+60}" cy="860" r="8" fill="{bg}" stroke="#DDD" stroke-width="{0.5 if bg==W else 0}"/>'+mark(*tiles,x+60-0.45,860.35,9.5)
s+=f'<text x="880" y="866" font-size="17" fill="#555">Favicon (no circle):</text>'+mark(K,B,G,K,1080,860,32)+mark(K,B,G,K,1130,860,16)
# 4. wordmark
s+=h(990,'Wordmark: tie the name to the mark')
s+=f'<rect x="54" y="1030" width="720" height="380" rx="16" fill="{W}"/>'
s+=mark(K,B,G,K,150,1130,104)+word(220,1167,96,K,B)
s+=f'<text x="220" y="1218" font-size="18" font-weight="600" fill="{K}">Lockup: mark + ringo</text><text x="220" y="1244" font-size="16" fill="#555">the dot of the i is the brown goal tile</text>'
s+=word(110,1345,80,K,B)+f'<text x="400" y="1335" font-size="16" fill="#555">wordmark alone still reads as Ringo</text>'
s+=f'<rect x="827" y="1030" width="720" height="380" rx="16" fill="{K}"/>'
s+=mark(W,B,G,W,923,1130,104)+word(993,1167,96,W,B)
s+=f'<circle cx="960" cy="1320" r="62" fill="{B}"/>'+mark(T,W,T,T,957,1322,72)
s+=f'<text x="1050" y="1312" font-size="18" font-weight="600" fill="{W}">Avatar + dark lockup</text><text x="1050" y="1338" font-size="16" fill="#BBB">what GitHub, a YC wall and a nav bar show</text>'
open('catalog.svg','w').write(s+'</svg>')
