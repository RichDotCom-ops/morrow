import cv2,numpy as np,cairocffi as cairo,math,os,shutil
HERE=os.path.dirname(os.path.abspath(__file__));A=os.path.join(HERE,'assets')+'/'
os.makedirs(os.path.expanduser('~/.fonts'),exist_ok=True)
for f in os.listdir(os.path.join(HERE,'fonts')):
    d=os.path.expanduser('~/.fonts/'+f)
    if not os.path.exists(d):shutil.copy(os.path.join(HERE,'fonts',f),d);os.system('fc-cache -f >/dev/null 2>&1')
W,H=1080,1350
INK=(0.06,0.06,0.07);GREY=(0.25,0.27,0.3);LIME=(0.776,0.957,0.196)
def bg():
    y=np.linspace(0,1,H)[:,None,None];top=np.array([248,249,247],np.float32);bot=np.array([200,245,226],np.float32)
    return ((top*(1-y**1.6)+bot*(y**1.6))*np.ones((H,W,3),np.float32))
def load_char(n):
    im=cv2.imread(A+f'char_{n}.png',cv2.IMREAD_UNCHANGED);ys,xs=np.where(im[...,3]>8);return im[ys.min():ys.max()+1,xs.min():xs.max()+1]
def paste(canvas,img,cx,cy,scale=1,angle=0):
    h,w=img.shape[:2];M=cv2.getRotationMatrix2D((w/2,h/2),angle,scale);M[0,2]+=cx-w/2;M[1,2]+=cy-h/2
    rgba=cv2.warpAffine(img,M,(W,H),flags=cv2.INTER_LINEAR,borderValue=(0,0,0,0)).astype(np.float32)
    a=rgba[...,3:]/255.;canvas[:]=canvas*(1-a)+rgba[...,:3]*a
def card(canvas,path,cx,cy,w,radius=26,shadow=True):
    im=cv2.imread(path);h=int(im.shape[0]*w/im.shape[1]);im=cv2.resize(im,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)
    x0,y0=int(cx-w/2),int(cy-h/2)
    m=np.zeros((h,w),np.uint8);cv2.rectangle(m,(radius,0),(w-radius,h),255,-1);cv2.rectangle(m,(0,radius),(w,h-radius),255,-1)
    for (px,py) in [(radius,radius),(w-radius-1,radius),(radius,h-radius-1),(w-radius-1,h-radius-1)]:cv2.circle(m,(px,py),radius,255,-1,cv2.LINE_AA)
    if shadow:
        sh=np.zeros((H,W),np.float32);cv2.rectangle(sh,(x0+6,y0+20),(x0+w-6,y0+h+20),1,-1);sh=cv2.GaussianBlur(sh,(0,0),26)[...,None]
        canvas[:]=canvas*(1-.22*sh)
    a=(m.astype(np.float32)/255)[...,None];reg=canvas[y0:y0+h,x0:x0+w];reg[:]=reg*(1-a)+im*a
    return y0,y0+h
def text(arr,items):
    s=cairo.ImageSurface.create_for_data(arr,cairo.FORMAT_ARGB32,W,H);c=cairo.Context(s)
    for kind,t,x,y,size,col,align in items:
        c.select_font_face("Bricolage Grotesque 96pt ExtraBold" if kind=='h' else "Geist",0,0);c.set_font_size(size)
        w=c.text_extents(t)[4];xx=x-w/2 if align=='c' else x
        c.move_to(xx,y);c.set_source_rgb(*col);c.show_text(t)
    s.flush()
def finish(canvas,items,name):
    arr=np.zeros((H,W,4),np.uint8);arr[...,:3]=np.clip(canvas,0,255).astype(np.uint8);arr[...,3]=255;text(arr,items);cv2.imwrite(name,arr[...,:3]);return arr[...,:3]
def logo_png(size):
    s=cairo.ImageSurface(cairo.FORMAT_ARGB32,size,size);c=cairo.Context(s);c.scale(size/100,size/100)
    def rr(x,y,w,h,r):
        c.new_path();c.arc(x+w-r,y+r,r,-math.pi/2,0);c.arc(x+w-r,y+h-r,r,0,math.pi/2);c.arc(x+r,y+h-r,r,math.pi/2,math.pi);c.arc(x+r,y+r,r,math.pi,3*math.pi/2);c.close_path()
    rr(0,0,100,100,27);c.set_source_rgb(*LIME);c.fill();c.set_source_rgb(.043,.043,.047);c.set_line_width(10.5);c.set_line_cap(1);c.set_line_join(1)
    c.new_path();c.move_to(27,73);c.line_to(27,47);c.arc(38.5,47,11.5,math.pi,0);c.line_to(50,73);c.move_to(50,47);c.arc(61.5,47,11.5,math.pi,0);c.line_to(73,56);c.stroke();c.arc(73,73,6.5,0,2*math.pi);c.fill()
    s.flush();return np.frombuffer(s.get_data(),np.uint8).reshape(size,size,4).copy()
plain=load_char('plain');lap=load_char('laptop')
def save_jpg(img,name):cv2.imwrite(name,img,[cv2.IMWRITE_JPEG_QUALITY,92])
