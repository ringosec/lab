# Builds brand/approved.svg: every avatar Ofri approved (2026-12-13), and fails if any
# tile is under 3:1 against its circle. Rule: the gap is the circle, and no tile takes
# the circle's color. Run: python3 brand/kit/approved.py
import sys
src=open(__file__.replace('approved.py','catalog.py')).read()
ns={}; exec(src[:src.index('uid=[0]')],ns); SE,R=ns['SE'],ns['R']
K,B,G,W,T,GA,CREAM='#121212','#A8552A','#8E9196','#FFFFFF','#E9D4CA','#5E6166','#ECE7DD'
V=[('white on brown',B,(W,W,W,W)),('color on black',K,(W,B,G,W)),('color on white',W,(K,B,G,K)),
   ('white on black',K,(W,W,W,W)),('color on cream',CREAM,(K,B,GA,K)),('brown field',B,(K,W,T,K)),
   ('four colors on black',K,(G,B,W,G)),('white goal on black',K,(G,W,G,G)),
   ('merle on white',W,(G,B,K,G)),('goal in one color',B,(T,W,T,T)),
   ('gray lines on cream (brand only, white tiles 1.2:1)',CREAM,(W,B,K,W),G)]
def L(h):
    f=lambda c:c/12.92 if c<=0.03928 else ((c+0.055)/1.055)**2.4
    r,g,b=[f(int(h[i:i+2],16)/255) for i in (1,3,5)]; return .2126*r+.7152*g+.0722*b
cr=lambda a,b:(max(L(a),L(b))+.05)/(min(L(a),L(b))+.05)
bad=[(n,c,round(cr(c,bg),2)) for n,bg,t,*g in V if 'brand only' not in n for c in set(t) if cr(c,bg)<3]
s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 640" font-family="Inter,Helvetica,Arial"><rect width="1600" height="640" fill="#F4F2EC"/>'
s+='<text x="54" y="60" font-size="28" font-weight="700" fill="#121212">Approved avatars: the gap is the circle, no tile takes its color</text>'
for i,(n,bg,t,*g) in enumerate(V):
    cx,cy=146+(i%6)*262,200+(i//6)*270
    s+=f'<circle cx="{cx}" cy="{cy}" r="88" fill="{bg}"'+(' stroke="#DDD" stroke-width="2"' if bg==W else '')+'/>'
    s+=f'<clipPath id="a{i}"><path d="{SE}"/></clipPath><g transform="translate({cx-2},{cy+1.5}) scale({92/160})"><g clip-path="url(#a{i})">'+(f'<rect x="-100" y="-100" width="200" height="200" fill="{g[0]}"/>' if g else '')
    s+=''.join(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="5" fill="{c}"/>' for (x,y,w,h),c in zip(R,t))+'</g></g>'
    s+=f'<text x="{cx}" y="{cy+122}" font-size="15" fill="#444" text-anchor="middle">{n}</text>'
open(__file__.replace('kit/approved.py','approved.svg'),'w').write(s+'</svg>')
if bad: sys.exit(f'under 3:1: {bad}')
print('all tiles >= 3:1')
