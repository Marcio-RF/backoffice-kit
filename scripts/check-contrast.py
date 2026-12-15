# WCAG contrast check for the theme tokens in globals.css (light and dark).
# Usage: python scripts/check-contrast.py src/app/globals.css
import re,sys,math
css=open(sys.argv[1],encoding='utf-8').read()
def block(name):
    m=re.search(re.escape(name)+r'\s*\{(.*?)\n\}',css,re.S); return dict(re.findall(r'--([\w-]+):\s*([^;]+);',m.group(1)))
def oklch2rgb(s):
    m=re.match(r'oklch\(([\d.]+) ([\d.]+) ([\d.]+)(?: / (\d+)%)?\)',s.strip()); L,C,H=map(float,m.groups()[:3]); a=(int(m.group(4))/100) if m.group(4) else 1
    h=math.radians(H); A=C*math.cos(h); B=C*math.sin(h)
    l=(L+0.3963377774*A+0.2158037573*B)**3; mm=(L-0.1055613458*A-0.0638541728*B)**3; s_=(L-0.0894841775*A-1.2914855480*B)**3
    r=4.0767416621*l-3.3077115913*mm+0.2309699292*s_; g=-1.2684380046*l+2.6097574011*mm-0.3413193965*s_; b=-0.0041960863*l-0.7034186147*mm+1.7076147010*s_
    return [min(1,max(0,x)) for x in (r,g,b)],a
def lum(c): return sum(w*x for w,x in zip((0.2126,0.7152,0.0722),c))
def enc(x): return 12.92*x if x<=0.0031308 else 1.055*x**(1/2.4)-0.055
def dec(x): return x/12.92 if x<=0.04045 else ((x+0.055)/1.055)**2.4
# Alpha blends happen on gamma-encoded sRGB, as the browser paints them (oklch2rgb returns linear RGB).
def mix(fg,a,bg): return [dec(enc(f)*a+enc(b)*(1-a)) for f,b in zip(fg,bg)]
def ratio(f,b):
    L1,L2=sorted([lum(f)+0.05,lum(b)+0.05]); return L2/L1
pairs=[('foreground','background'),('muted-foreground','background'),('muted-foreground','card'),('muted-foreground','muted'),('primary-foreground','primary'),('primary','background'),('destructive','background'),('success','card'),('warning','card'),('info','card'),('destructive','card'),('sidebar-foreground','sidebar'),('muted-foreground','sidebar'),('ring','background')]
# Pairs the blocks build: StatusBadge puts foreground text on a 10% tint of each state over the card.
tints=('success','warning','info','destructive')
failed=False
def row(label,r,need,warn_only=False):
    global failed
    ok=r>=need; failed|=not ok and not warn_only
    print(f'  {label:36} {r:5.2f} {"OK" if ok else ("warn" if warn_only else "FAIL")}')
for mode in (':root','.dark'):
    t=block(mode); print(mode)
    for f,b in pairs:
        bg,_=oklch2rgb(t[b]); fg,a=oklch2rgb(t[f])
        row(f'{f} on {b}',ratio(mix(fg,a,bg),bg),3 if f=='ring' else 4.5)
    card,_=oklch2rgb(t['card']); text,_=oklch2rgb(t['foreground'])
    for s_ in tints:
        tone,_=oklch2rgb(t[s_]); tint=mix(tone,0.1,card)
        row(f'foreground on {s_}/10 (badge)',ratio(text,tint),4.5)
        # State-coloured text on its own tint: not used by the badge, shown so a block that tries it knows.
        row(f'{s_} on {s_}/10',ratio(tone,tint),4.5,warn_only=True)
sys.exit(1 if failed else 0)
