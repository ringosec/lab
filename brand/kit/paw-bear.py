# Upside-down doodle paw that reads as a teddy bear: big pad = head, outer toes = arms, inner toes = legs.
import os
S=os.environ['S']
K,B,G,W,CR,FUR='#121212','#A8552A','#8E9196','#FFFFFF','#ECE7DD','#C9A27E'
def shapes():
    head='M-46,-64 Q0,-74 46,-64 L22,-14 Q0,-6 -22,-14 Z'   # soft rounded triangle; the stroke rounds it
    return [('head',f'<path d="{head}" stroke-linejoin="round" stroke-width="52" FILL/>'),
            ('arm',f'<ellipse cx="0" cy="0" rx="23" ry="30" transform="translate(-78,14) rotate(-22)" FILL/>'),
            ('arm',f'<ellipse cx="0" cy="0" rx="23" ry="30" transform="translate(78,14) rotate(22)" FILL/>'),
            ('leg',f'<ellipse cx="0" cy="0" rx="23" ry="33" transform="translate(-27,70) rotate(5)" FILL/>'),
            ('leg',f'<ellipse cx="0" cy="0" rx="23" ry="33" transform="translate(27,70) rotate(-5)" FILL/>')]
def bear(cols,x,y,size,flip=False):
    k=size/220; g=f'<g transform="translate({x},{y-4*k}) scale({k}){" rotate(180)" if flip else ""}">'
    for part,el in shapes():
        c=cols[part]; g+=el.replace('FILL',f'fill="{c}" stroke="{c}"' if part=='head' else f'fill="{c}"')
    return g+'</g>'
def word(x,y,fs,ink,dot):
    k=fs/64
    return (f'<text x="{x}" y="{y}" font-size="{fs}" font-weight="800" letter-spacing="{-2.5*k:.2f}" fill="{ink}">rıngo</text>'
            f'<rect x="{x+24*k:.1f}" y="{y-49*k:.1f}" width="{13*k:.1f}" height="{13*k:.1f}" rx="{3.2*k:.1f}" fill="{dot}"/>')
one=lambda c:{'head':c,'arm':c,'leg':c}
four={'head':B,'arm':G,'leg':K}
F='font-family="Inter,Helvetica,Arial,sans-serif"'
s=f'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" {F}><rect width="1600" height="900" fill="#F4F2EC"/>'
s+=f'<text x="54" y="58" font-size="26" font-weight="700" fill="{K}">Turn a doodle paw over and it is a teddy bear: head, two arms, two legs</text>'
s+=f'<circle cx="200" cy="250" r="140" fill="{FUR}"/>'+bear(one(K),200,250,210,flip=True)+f'<text x="200" y="420" text-anchor="middle" font-size="16" fill="#555">the paw (as photographed)</text>'
s+=f'<text x="330" y="256" font-size="40" fill="#999">→</text>'
s+=f'<circle cx="520" cy="250" r="140" fill="{FUR}"/>'+bear(one(K),520,250,210)+f'<text x="520" y="420" text-anchor="middle" font-size="16" fill="#555">turned over: a teddy bear</text>'
wall=[(B,one(K),'black on brown'),(K,one(W),'white on black'),(W,one(K),'black on white'),(CR,four,'4-color: brown head = goal'),(K,{'head':B,'arm':W,'leg':W},'brown head on black')]
for i,(bg,c,t) in enumerate(wall):
    cx=760+(i%3)*270; cy=170+(i//3)*230
    s+=f'<circle cx="{cx}" cy="{cy}" r="92" fill="{bg}"'+(' stroke="#DDD" stroke-width="2"' if bg==W else '')+'/>'+bear(c,cx,cy,128)
    s+=f'<text x="{cx}" y="{cy+118}" text-anchor="middle" font-size="16" fill="#555">{t}</text>'
y=560
s+=f'<rect x="54" y="{y}" width="740" height="96" rx="12" fill="{W}" stroke="#E2E2E2"/>'+bear(one(K),104,y+48,52)+word(140,y+64,44,K,B)
s+=f'<rect x="814" y="{y}" width="733" height="96" rx="12" fill="{K}"/>'+bear({'head':B,'arm':W,'leg':W},864,y+48,52)+word(900,y+64,44,W,B)
for j,(bg,c) in enumerate(((None,one(K)),(B,one(K)),(K,one(W)),(None,four))):
    for m,sz in enumerate((32,16)):
        cx=104+j*150+m*50; cy=y+190
        if bg: s+=f'<circle cx="{cx}" cy="{cy}" r="{sz/2}" fill="{bg}"/>'
        s+=bear(c,cx,cy,sz*(0.72 if bg else 1))
s+=f'<text x="700" y="{y+196}" font-size="16" fill="#555">32px and 16px: plain, on brown, on black, 4-color</text>'
open(S+'/bear.svg','w').write(s+'</svg>')
