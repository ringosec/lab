# Builds brand/catalog.svg: the mark in every place it appears. Run: python3 brand/kit/catalog.py
# Surface colors come from approved.py's rule: the gap is the surface, no tile takes its color.
import math
def se(a=80,n=5,N=240):
    p=[]
    for i in range(N):
        t=2*math.pi*i/N; c,s_=math.cos(t),math.sin(t)
        p.append(f'{a*math.copysign(abs(c)**(2/n),c):.2f},{a*math.copysign(abs(s_)**(2/n),s_):.2f}')
    return 'M'+' L'.join(p)+'Z'
SE=se(); R=[(-100,-100,78,106),(-6,-100,106,106),(-100,22,78,78),(-6,22,106,78)]
K,B,G,W,T,GA,CREAM,PAPER='#121212','#A8552A','#8E9196','#FFFFFF','#E9D4CA','#5E6166','#ECE7DD','#F4F2EC'
ON={W:(K,B,G,K),PAPER:(K,B,GA,K),CREAM:(K,B,GA,K),K:(W,B,G,W),B:(W,W,W,W),'#1E1E1E':(W,B,G,W)}
INK={W:K,PAPER:K,CREAM:K,K:W,B:W,'#1E1E1E':W}
uid=[0]
def mark(x,y,size,bg=W,tiles=None):
    uid[0]+=1; t=tiles or ON[bg]
    r=''.join(f'<rect x="{a}" y="{b}" width="{w}" height="{h}" rx="5" fill="{c}"/>' for (a,b,w,h),c in zip(R,t))
    return f'<clipPath id="m{uid[0]}"><path d="{SE}"/></clipPath><g transform="translate({x},{y}) scale({size/160:.4f})"><g clip-path="url(#m{uid[0]})">{r}</g></g>'
def lockup(x,y,size,bg):  # x,y = mark center; plain "ringo", one ink color
    fs=size*0.92
    return mark(x,y,size,bg)+f'<text x="{x+size*0.62:.1f}" y="{y+fs*0.33:.1f}" font-size="{fs:.1f}" font-weight="800" letter-spacing="{-fs*0.03:.2f}" fill="{INK[bg]}">ringo</text>'
def h2(y,t,sub=''):
    return f'<text x="60" y="{y}" font-size="26" font-weight="700" fill="{K}">{t}</text>'+(f'<text x="60" y="{y+28}" font-size="16" fill="#666">{sub}</text>' if sub else '')
def cap(x,y,t,c='#555',a='middle'): return f'<text x="{x}" y="{y}" font-size="15" fill="{c}" text-anchor="{a}">{t}</text>'
H=2700
s=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 {H}" font-family="Inter,Helvetica,Arial"><rect width="1600" height="{H}" fill="{PAPER}"/>'
s+=f'<text x="60" y="80" font-size="40" font-weight="800" fill="{K}">Ringo brand catalog</text>'+cap(60,112,'One mark, four colors. The gap between the squares is always the surface; no square takes the surface color.','#666','start')

# 1. primary lockups on each surface
y=170; s+=h2(y,'Logo: mark + ringo')
for i,bg in enumerate([W,K,B]):
    x=60+i*500; s+=f'<rect x="{x}" y="{y+30}" width="480" height="170" rx="16" fill="{bg}"'+(' stroke="#DDD"' if bg==W else '')+'/>'+lockup(x+150,y+115,70,bg)
    s+=cap(x+240,y+225,{W:'on white',K:'on black',CREAM:'on cream',B:'on brown'}[bg])

# 2. header nav
y=470; s+=h2(y,'Header nav','mark at 28px, wordmark 26px')
for j,bg in enumerate([W,K]):
    yy=y+50+j*100; ink=INK[bg]; mute='#666' if bg==W else '#AAA'
    s+=f'<rect x="60" y="{yy}" width="1480" height="76" rx="12" fill="{bg}"'+(' stroke="#DDD"' if bg==W else '')+'/>'+lockup(100,yy+38,28,bg)
    s+=''.join(f'<text x="{x}" y="{yy+44}" font-size="17" fill="{mute}">{t}</text>' for x,t in [(900,'Product'),(1000,'Pricing'),(1090,'Docs'),(1170,'Changelog')])
    s+=f'<rect x="1340" y="{yy+18}" width="170" height="40" rx="10" fill="{B}"/><text x="1425" y="{yy+44}" font-size="17" font-weight="700" fill="{W}" text-anchor="middle">Install</text>'

# 3. hero
y=760; s+=h2(y,'Hero')
s+=f'<rect x="60" y="{y+30}" width="1480" height="520" rx="20" fill="{K}"/>'+lockup(110,y+90,30,K)
s+=f'<text x="110" y="{y+260}" font-size="64" font-weight="800" letter-spacing="-1.5" fill="{W}">Keep the code you didn’t write</text>'
s+=f'<text x="110" y="{y+335}" font-size="64" font-weight="800" letter-spacing="-1.5" fill="{W}">safe and current.</text>'
s+=f'<text x="110" y="{y+395}" font-size="22" fill="#AAA">One grouped fix PR a week, only for what your code actually reaches.</text>'
s+=f'<rect x="110" y="{y+435}" width="230" height="56" rx="12" fill="{B}"/><text x="225" y="{y+471}" font-size="20" font-weight="700" fill="{W}" text-anchor="middle">npx ringo scan</text>'
s+=mark(1290,y+290,300,K)

# 4. OG card (1200x630 shown at half size) + social
y=1350; s+=h2(y,'Open Graph card (1200×630, shown at half size) and social avatars')
s+=f'<rect x="60" y="{y+30}" width="600" height="315" rx="12" fill="{K}"/>'+mark(160,y+130,96,K)
s+=f'<text x="100" y="{y+260}" font-size="34" font-weight="800" fill="{W}">Keep the code you didn’t</text><text x="100" y="{y+300}" font-size="34" font-weight="800" fill="{W}">write safe and current.</text>'
s+=f'<text x="640" y="{y+325}" font-size="16" font-weight="700" fill="#AAA" text-anchor="end">ringo.security</text>'
s+=f'<rect x="700" y="{y+30}" width="600" height="315" rx="12" fill="{W}" stroke="#DDD"/>'+lockup(830,y+187,90,W)
s+=cap(360,y+375,'OG: dark')+cap(1000,y+375,'OG: light')
for i,bg in enumerate([K,B]):
    cx=1400+i*0; cy=y+110+i*170
    s+=f'<circle cx="{cx+40}" cy="{cy}" r="62" fill="{bg}"/>'+mark(cx+39,cy+1,64,bg)+cap(cx+40,cy+85,'GitHub / X avatar' if i==0 else 'LinkedIn avatar')

# 5. favicon and app icons at real size
y=1810; s+=h2(y,'Favicon and app icons, real size')
s+=f'<rect x="60" y="{y+40}" width="560" height="56" rx="10" fill="#DEE1E6"/><rect x="72" y="{y+50}" width="240" height="46" rx="8" fill="{W}"/>'+mark(94,y+73,16,W)+f'<text x="112" y="{y+79}" font-size="14" fill="#333">Ringo · Keep it current</text>'
s+=f'<rect x="330" y="{y+50}" width="240" height="46" rx="8" fill="#2B2B2B"/>'+mark(352,y+73,16,K)+f'<text x="370" y="{y+79}" font-size="14" fill="#DDD">Ringo · dark tab</text>'
s+=cap(340,y+125,'browser tab, 16px')
for i,(sz,bg) in enumerate([(32,W),(32,K),(48,W),(48,K)]):
    x=720+i*90; s+=f'<rect x="{x-34}" y="{y+40}" width="68" height="68" rx="10" fill="{bg}"'+(' stroke="#DDD"' if bg==W else '')+'/>'+mark(x,y+74,sz,bg)
s+=cap(855,y+135,'favicon 32 and 48px')
s+=f'<rect x="1130" y="{y+30}" width="180" height="180" rx="40" fill="{K}"/>'+mark(1220,y+120,118,K)+cap(1220,y+235,'app icon (iOS, PWA, 180px)')
s+=f'<rect x="1350" y="{y+30}" width="180" height="180" rx="40" fill="{B}"/>'+mark(1440,y+120,118,B)+cap(1440,y+235,'app icon, brown')

# 6. one-color versions
y=2110; s+=h2(y,'One color (print, embroidery, partner logo walls)')
for i,(bg,ink) in enumerate([(W,K),(K,W),(B,W),(CREAM,K)]):
    x=60+i*380; s+=f'<rect x="{x}" y="{y+30}" width="360" height="150" rx="16" fill="{bg}"'+(' stroke="#DDD"' if bg==W else '')+'/>'
    s+=mark(x+90,y+105,60,bg,(ink,)*4)+f'<text x="{x+127}" y="{y+123}" font-size="55" font-weight="800" letter-spacing="-1.6" fill="{ink}">ringo</text>'

# 7. clear space and minimum size
y=2380; s+=h2(y,'Clear space and minimum size')
s+=f'<rect x="60" y="{y+30}" width="700" height="220" rx="16" fill="{W}" stroke="#DDD"/><rect x="140" y="{y+80}" width="540" height="120" fill="none" stroke="{B}" stroke-dasharray="6 6"/>'+lockup(250,y+140,80,W)
s+=cap(410,y+235,'keep one square-width of space around the lockup')
s+=f'<text x="820" y="{y+100}" font-size="18" fill="{K}">Minimum: mark 16px, lockup 80px wide.</text><text x="820" y="{y+135}" font-size="18" fill="{K}">Never recolor the squares outside these surfaces,</text><text x="820" y="{y+165}" font-size="18" fill="{K}">stretch the mark, or add an outline or shadow.</text>'
open(__file__.replace('kit/catalog.py','catalog.svg'),'w').write(s+'</svg>')
