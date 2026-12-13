import cv2, numpy as np, cairocffi as cairo, math, subprocess, sys
W,H,FPS=720,1280,30; DUR=28.6; END=24.4
LIME=(0.776,0.957,0.196); YEL=(1.0,0.83,0.23); INK=(0.04,0.04,0.05)
F="Poppins"
VO=[(0.3,"In 1971, a seventeen-year-old girl fell two miles from the sky.",5.03),(5.7,"Still strapped to her seat. Into the Amazon.",2.62),(8.7,"She woke up alone. No map. One shoe.",2.43),(11.5,"Then she remembered one thing her dad told her.",2.37),(14.2,"Find water. Follow it. It leads to people.",2.79),(17.4,"So for eleven days, she walked.",1.81),(19.6,"And on day eleven, she found people.",2.13),(22.0,"One thing she remembered saved her life.",2.13)]
KEY={"1971,","two","miles","Amazon.","alone.","shoe.","dad","water.","Follow","eleven","people.","saved"}
words=[]
for st,txt,d in VO:
    ws=txt.split();wt=[len(w)+3 for w in ws];tot=sum(wt);acc=0
    for w,k in zip(ws,wt):words.append((st+d*0.92*acc/tot,w,st+d));acc+=k
# chunk into groups of up to 3 words within a line
groups=[]
for st,txt,d in VO:
    ln=[w for w in words if w[2]==st+d]
    for j in range(0,len(ln),3):
        g=ln[j:j+3];end=ln[j+3][0] if j+3<len(ln) else st+d+0.15
        groups.append((g[0][0],end,g))
def cl(x):return max(0.,min(1.,x))
def eo(t):t=cl(t);return 1-(1-t)**3
def back(t,c=1.8):t=cl(t);return 1+(c+1)*(t-1)**3+c*(t-1)**2
def font(c,s,bold=True):c.select_font_face(F,cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL);c.set_font_size(s)
def rrect(c,x,y,w,h,r):
    c.new_path();c.arc(x+w-r,y+r,r,-math.pi/2,0);c.arc(x+w-r,y+h-r,r,0,math.pi/2);c.arc(x+r,y+h-r,r,math.pi/2,math.pi);c.arc(x+r,y+r,r,math.pi,3*math.pi/2);c.close_path()
def shadow_text(c,s,x,y,rgb):
    c.move_to(x+2,y+3);c.set_source_rgba(0,0,0,.55);c.show_text(s);c.move_to(x,y);c.set_source_rgb(*rgb);c.show_text(s)
def logo(c,cx,cy,s):
    c.save();c.translate(cx-s/2,cy-s/2);c.scale(s/100,s/100);rrect(c,0,0,100,100,27);c.set_source_rgb(*LIME);c.fill()
    c.set_source_rgb(*INK);c.set_line_width(10.5);c.set_line_cap(cairo.LINE_CAP_ROUND);c.set_line_join(cairo.LINE_JOIN_ROUND)
    c.new_path();c.move_to(27,73);c.line_to(27,47);c.arc(38.5,47,11.5,math.pi,0);c.line_to(50,73);c.move_to(50,47);c.arc(61.5,47,11.5,math.pi,0);c.line_to(73,56);c.stroke();c.arc(73,73,6.5,0,2*math.pi);c.fill();c.restore()
vy,vx=np.mgrid[0:H,0:W];vig=1-0.55*np.clip(((vx-W/2)/(W*0.75))**2+((vy-H/2)/(H*0.7))**2,0,1);vig=vig[...,None].astype(np.float32)
rng=np.random.default_rng(3);GR=[rng.integers(-7,8,(H//2,W//2)).astype(np.int16) for _ in range(5)]
def frame(i):
    t=i/FPS
    if t<END:
        img=cv2.imread(f"fr_j/{min(i,731):04d}.jpg")
        # bloom
        small=cv2.resize(img,(W//4,H//4),interpolation=cv2.INTER_AREA)
        br=np.clip(small.astype(np.int16)-120,0,255).astype(np.uint8)
        bl=cv2.GaussianBlur(br,(0,0),9);bl=cv2.resize(bl,(W,H))
        img=cv2.add(img,cv2.multiply(bl,np.array([1.25,1.25,1.25,0])))
        img=(img*vig).astype(np.uint8)
        # cut flash
        for c0 in (11.6,14.2,17.2,21.6):
            if 0<=t-c0<0.1:img=cv2.addWeighted(img,1,np.full_like(img,255),0.25*(1-(t-c0)/0.1),0)
        for lf in (0.55,0.75,2.9):
            if 0<=t-lf<0.18:img=cv2.addWeighted(img,1,np.full_like(img,255),0.5*(1-(t-lf)/0.18),0)
        if 8.35<t<8.6:img=(img*cl((8.6-t)/0.25)).astype(np.uint8)
        if 8.6<=t<8.9:img=(img*cl((t-8.6)/0.3)).astype(np.uint8)
        if t>END-0.35:img=(img*cl((END-t)/0.35)).astype(np.uint8)
    else:
        img=np.zeros((H,W,3),np.uint8);img[:]=(12,11,11)
    g=cv2.resize(GR[i%5].astype(np.float32),(W,H),interpolation=cv2.INTER_NEAREST)[...,None]
    img=np.clip(img.astype(np.float32)+g,0,255).astype(np.uint8)
    arr=np.zeros((H,W,4),np.uint8);arr[...,:3]=img;arr[...,3]=255
    s=cairo.ImageSurface.create_for_data(arr,cairo.FORMAT_ARGB32,W,H);c=cairo.Context(s)
    if t<END-0.2:
        # hook at top
        a=eo(t/0.35)
        font(c,40);l1="She fell 2 miles from the sky.";w=c.text_extents(l1)[4];c.save();c.translate(0,(1-a)*-20);shadow_text(c,l1,W/2-w/2,200,(1,1,1))
        font(c,40);l2="One memory saved her life.";w=c.text_extents(l2)[4]
        rrect(c,W/2-w/2-14,216,w+28,58,10);c.set_source_rgb(*YEL);c.fill();c.move_to(W/2-w/2,259);c.set_source_rgb(*INK);c.show_text(l2);c.restore()
        # watermark (no Instagram icon)
        font(c,20);m="@marrow.team";w=c.text_extents(m)[4];c.move_to(W-40-w,330);c.set_source_rgba(1,1,1,.65);c.show_text(m)
        if 17.4<=t<21.9:
            d=11 if t>=19.6 else 1+int((t-17.4)/2.2*10)
            q=eo((t-17.4)/0.3)*(1-eo((t-21.6)/0.3));font(c,30);lab=f"DAY {d}";w=c.text_extents(lab)[4]
            rrect(c,W/2-w/2-18,292,w+36,50,25);c.set_source_rgba(*LIME,q);c.fill();c.move_to(W/2-w/2,328);c.set_source_rgba(*INK,q);c.show_text(lab)
        # captions
        for a0,b0,g in groups:
            if not(a0<=t<b0):continue
            font(c,44);sp=c.text_extents(" ")[4];ws=[c.text_extents(x[1])[4] for x in g];tot=sum(ws)+sp*(len(g)-1);x=W/2-tot/2;y=1010
            for k,(wt,wd,_) in enumerate(g):
                if t<wt:x+=ws[k]+sp;continue
                active=t<(g[k+1][0] if k+1<len(g) else b0)
                p=back(cl((t-wt)/0.15))
                c.save();c.translate(x+ws[k]/2,y-15);c.scale(.7+.3*p,.7+.3*p);c.translate(-ws[k]/2,15)
                if active and wd.strip(".,?") in {k2.strip(".,?") for k2 in KEY}|{wd.strip('.,?')} :
                    hl=wd.strip(".,?") in {k2.strip(".,?") for k2 in KEY}
                else: hl=False
                if active and hl:
                    rrect(c,-8,-38,ws[k]+16,52,8);c.set_source_rgb(*YEL);c.fill();c.move_to(0,0);c.set_source_rgb(*INK);c.show_text(wd)
                else:
                    c.move_to(0,0);c.text_path(wd);c.set_line_width(7);c.set_line_join(cairo.LINE_JOIN_ROUND);c.set_source_rgba(0,0,0,.75);c.stroke_preserve();c.set_source_rgb(*((1,1,1) if active else (0.88,0.88,0.9)));c.fill()
                c.restore();x+=ws[k]+sp
    else:
        u=t-END
        gr=cairo.RadialGradient(W/2,560,20,W/2,560,420);gr.add_color_stop_rgba(0,*LIME,.18*eo(u/0.6));gr.add_color_stop_rgba(1,*LIME,0);c.set_source(gr);c.paint()
        p=back(cl((u-0.1)/0.45),2.2)
        if p>0.01:c.save();c.translate(W/2,560);c.scale(p,p);logo(c,0,0,150);c.restore()
        q=eo((u-0.45)/0.4);font(c,62);s1="marrow.team";w=c.text_extents(s1)[4];c.move_to(W/2-w/2,735+(1-q)*25);c.set_source_rgba(1,1,1,q);c.show_text(s1)
        r=eo((u-0.8)/0.4);font(c,32,False);s2="Remembers what your team can't forget.";w=c.text_extents(s2)[4];c.move_to(W/2-w/2,790+(1-r)*20);c.set_source_rgba(*LIME,r);c.show_text(s2)
        font(c,20);m="@marrow.team";w=c.text_extents(m)[4];c.move_to(W-40-w,330);c.set_source_rgba(1,1,1,.5);c.show_text(m)
        s.flush();o=cv2.imread(f"endo/{min(int(u*FPS),80):03d}.png",-1)
        if o is not None:
            a=o[...,3:4].astype(np.float32)/255;arr[...,:3]=(arr[...,:3]*(1-a)+o[...,:3]*a).astype(np.uint8)
        return arr
    s.flush();return arr
if __name__=="__main__":
    out=sys.argv[1]
    if out.endswith(".png"):cv2.imwrite(out,frame(int(float(sys.argv[2])*FPS))[...,:3]);sys.exit()
    p=subprocess.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","bgra","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-c:v","libx264","-crf","20","-preset","veryfast","-pix_fmt","yuv420p",out],stdin=subprocess.PIPE)
    for k in range(int(DUR*FPS)):p.stdin.write(frame(k).tobytes())
    p.stdin.close();sys.exit(p.wait())
