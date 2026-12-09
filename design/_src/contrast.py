def lum(h):
    h=h.lstrip('#'); r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    f=lambda c: c/12.92 if c<=0.03928 else ((c+0.055)/1.055)**2.4
    return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b)
def cr(a,b):
    la,lb=lum(a),lum(b)
    if la<lb: la,lb=lb,la
    return (la+0.05)/(lb+0.05)
pairs=[('#EDEDED','#0F0F0F'),('#A8A8A8','#0F0F0F'),('#808080','#0F0F0F'),('#808080','#0A0A0A'),('#666666','#0F0F0F'),('#4A4A4A','#0F0F0F'),('#FF4A1C','#0F0F0F'),('#FF4A1C','#0A0A0A'),('#0A0A0A','#FF4A1C'),('#FFFFFF','#FF4A1C'),('#F2486B','#0F0F0F'),('#4FCB8B','#0F0F0F'),('#F2B84B','#0F0F0F'),('#4C9AFF','#0F0F0F'),('#EDEDED','#262626'),('#FFFFFF','#2E2E2E'),('#A8A8A8','#141414'),('#808080','#141414'),('#52CF8A','#0F0F0F'),('#7A7A7A','#0F0F0F')]
for a,b in pairs: print(a,b,round(cr(a,b),2))
