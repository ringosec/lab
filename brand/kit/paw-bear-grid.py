# Structured paw-bear: built on a 24-unit grid. One limb shape (a 4x6 capsule) used four times,
# every gap is 1 unit, head is a rounded inverted triangle with 2-unit corner radius.
import os,math
S=os.environ['S']; U=8  # 1 unit = 8 px in a 192 box (24 units)
K,B,G,W,CR,FUR='#121212','#A8552A','#8E9196','#FFFFFF','#ECE7DD','#C9A27E'
def cap(cx,cy,rot):  # 4u wide x 6u tall capsule
    return f'<rect x="{-2*U}" y="{-3*U}" width="{4*U}" height="{6*U}" rx="{2*U}" transform="translate({cx*U},{cy*U}) rotate({rot})" FILL/>'
# head: inverted triangle, corners (-6,-9) (6,-9) (0,1), rounded by a 4u stroke (=2u radius)
HEAD=(f'<g FILL><circle cx="{-2.8*U}" cy="{-5.4*U}" r="{4.2*U}"/><circle cx="{2.8*U}" cy="{-5.4*U}" r="{4.2*U}"/>'
      f'<path d="M{-5*U},{-5.4*U} L{5*U},{-5.4*U} L0,{0.4*U} Z" stroke-width="{4*U}" stroke-linejoin="round"/></g>')
LIMBS=[('arm',-8.4,-0.4,-32),('arm',8.4,-0.4,32),('leg',-2.4,6.9,4),('leg',2.4,6.9,-4)]
def bear(cols,x,y,size):
    k=size/(24*U); g=f'<g transform="translate({x},{y}) scale({k})">'
    g+=HEAD.replace('FILL',f'fill="{cols["head"]}" stroke="{cols["head"]}"')
    for p,cx,cy,r in LIMBS: g+=cap(cx,cy,r).replace('FILL',f'fill="{cols[p]}"')
    return g+'</g>'
def word(x,y,fs,ink,dot):
    k=fs/64
    return (f'<text x="{x}" y="{y}" font-size="{fs}" font-weight="800" letter-spacing="{-2.5*k:.2f}" fill="{ink}">rıngo</text>'
            f'<rect x="{x+24*k:.1f}" y="{y-49*k:.1f}" width="{13*k:.1f}" height="{13*k:.1f}" rx="{3.2*k:.1f}" fill="{dot}"/>')
one=lambda c:{'head':c,'arm':c,'leg':c}
F='font-family="Inter,Helvetica,Arial,sans-serif"'
s=f'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" {F}><rect width="1600" height="900" fill="#F4F2EC"/>'
s+=f'<text x="54" y="58" font-size="26" font-weight="700" fill="{K}">Paw-bear on a grid: one limb shape used four times, a head with the soft dip of the real pad</text>'
# construction panel
cx,cy,sz=230,290,360; k=sz/(24*U)
s+=f'<rect x="{cx-sz/2}" y="{cy-sz/2}" width="{sz}" height="{sz}" fill="{W}" stroke="#DDD"/>'
for i in range(25):
    o=-sz/2+i*sz/24; w='#E4E4E4' if i%4 else '#C8C8C8'
    s+=f'<line x1="{cx+o}" y1="{cy-sz/2}" x2="{cx+o}" y2="{cy+sz/2}" stroke="{w}" stroke-width="1"/><line x1="{cx-sz/2}" y1="{cy+o}" x2="{cx+sz/2}" y2="{cy+o}" stroke="{w}" stroke-width="1"/>'
s+=f'<g opacity="0.85">'+bear(one(K),cx,cy,sz)+'</g>'
s+=f'<text x="{cx}" y="{cy+sz/2+28}" text-anchor="middle" font-size="16" fill="#555">24-unit grid · limbs 4×6 · head: two r4.2 lobes, 1-unit dip</text>'
# avatars
four={'head':B,'arm':G,'leg':K}
wall=[(B,one(K),'black on brown'),(K,one(W),'white on black'),(W,one(K),'black on white'),
      (CR,four,'4-color: brown head = goal'),(K,{'head':B,'arm':W,'leg':W},'brown head on black'),(FUR,one(K),'on doodle fur')]
for i,(bg,c,t) in enumerate(wall):
    x=560+(i%3)*260; y=180+(i//3)*230
    s+=f'<circle cx="{x}" cy="{y}" r="92" fill="{bg}"'+(' stroke="#DDD" stroke-width="2"' if bg==W else '')+'/>'+bear(c,x,y+4,132)
    s+=f'<text x="{x}" y="{y+118}" text-anchor="middle" font-size="16" fill="#555">{t}</text>'
y=600
s+=f'<rect x="54" y="{y}" width="740" height="96" rx="12" fill="{W}" stroke="#E2E2E2"/>'+bear(one(K),104,y+48,56)+word(142,y+64,44,K,B)
s+=f'<rect x="814" y="{y}" width="733" height="96" rx="12" fill="{K}"/>'+bear({'head':B,'arm':W,'leg':W},864,y+48,56)+word(902,y+64,44,W,B)
for j,(bg,c) in enumerate(((None,one(K)),(B,one(K)),(K,one(W)),(None,four))):
    for m,sz in enumerate((32,16)):
        x=104+j*150+m*50; yy=y+190
        if bg: s+=f'<circle cx="{x}" cy="{yy}" r="{sz/2}" fill="{bg}"/>'
        s+=bear(c,x,yy,sz*(0.74 if bg else 1))
s+=f'<text x="700" y="{y+196}" font-size="16" fill="#555">32px and 16px: plain, on brown, on black, 4-color</text>'
open(S+'/bear2.svg','w').write(s+'</svg>')
