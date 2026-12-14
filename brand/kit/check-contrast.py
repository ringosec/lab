"""Fails (exit 1) if any brand color pair is below its WCAG bar.
Graphics: AA 3:1 (WCAG 1.4.11). Text: AA 4.5:1, AAA 7:1 (1.4.3/1.4.6).
WCAG has no AAA level for graphics; our AAA variants hold marks to 4.5:1."""
import sys
def L(h):
    f=lambda c:c/12.92 if c<=0.03928 else ((c+0.055)/1.055)**2.4
    r,g,b=[f(int(h[i:i+2],16)/255) for i in (1,3,5)]
    return .2126*r+.7152*g+.0722*b
def cr(a,b):
    x,y=sorted([L(a),L(b)],reverse=True);return (x+.05)/(y+.05)
K,B,G,W='#121212','#A8552A','#8E9196','#FFFFFF'
# (variant file, background, foreground colors, minimum ratio)
CASES=[
 ('mark.svg / lockup.svg / icon.svg (AA, on white)',W,[K,B,G],3),
 ('mark-aaa.svg (AAA, on white)',W,[K,B,'#5E6166'],4.5),
 ('mark-dark.svg (AA, on black)',K,[W,B,G],3),
 ('mark-dark-aaa.svg (AAA, on black)',K,[W,'#D06A38',G],4.5),
 ('mark-white.svg on brown/black (AA)',B,[W],3),('mark-white.svg on black',K,[W],4.5),
 ('mark-black.svg on white',W,[K],4.5),
 ('avatar-brown.svg (AA)',B,[W,'#E9D4CA'],3),
 ('avatar-aaa.svg (AAA)',K,[W,G],4.5),
 ('wall: color on cream','#ECE7DD',[K,B,'#5E6166'],3),
 ('wall: brown field',B,[K,W,'#E9D4CA'],3),
 ('coat mark: tiles on the black cross and coat (AA)',K,[G,B,W],3),
 ('nav Install button',B,[W],4.5),
 ('wordmark text, light (AAA)',W,[K],7),('wordmark text, dark (AAA)',K,[W],7),
 ('og.svg tagline (AAA)',W,['#4A4A4A'],7),('og.svg handle (AA)',W,['#5E6166'],4.5),
]
bad=0
for name,bg,fgs,mn in CASES:
    for fg in fgs:
        r=cr(fg,bg); ok=r>=mn; bad+=not ok
        print(f"{'PASS' if ok else 'FAIL'} {r:5.2f} >= {mn}  {fg} on {bg}  {name}")
sys.exit(1 if bad else 0)
