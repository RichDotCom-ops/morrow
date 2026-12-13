import cv2, numpy as np, cairocffi as cairo, math, sys, subprocess
W, H, FPS, DUR = 1080, 1350, 30, 21.0
LIME = (0.776, 0.957, 0.196); INK = (0.043, 0.043, 0.047)
HEAD, BODY = "Bricolage Grotesque 96pt ExtraBold", "Geist"
D = __import__("os").path.dirname(__import__("os").path.abspath(__file__))+"/shots/"

def cl(x): return max(0., min(1., x))
def ph(t, a, b): return cl((t-a)/(b-a))
def eo(t): t = cl(t); return 1-(1-t)**4
def ei(t): t = cl(t); return t**3
def eio(t): t = cl(t); return 4*t**3 if t < .5 else 1-(-2*t+2)**3/2
def back(t, c=2.2): t = cl(t); return 1+(c+1)*(t-1)**3+c*(t-1)**2

# ---------- assets
def rounded(img, r):
    h, w = img.shape[:2]; m = np.full((h, w), 255, np.uint8)
    for (cx, cy) in [(r, r), (w-r-1, r), (r, h-r-1), (w-r-1, h-r-1)]:
        m[max(0, cy-r):cy+r+1, max(0, cx-r):cx+r+1] = 0
    for (cx, cy) in [(r, r), (w-r-1, r), (r, h-r-1), (w-r-1, h-r-1)]:
        cv2.circle(m, (cx, cy), r, 255, -1, cv2.LINE_AA)
    cv2.rectangle(m, (r, 0), (w-r-1, h-1), 255, -1); cv2.rectangle(m, (0, r), (w-1, h-r-1), 255, -1)
    return img, m
IM = {k: rounded(cv2.imread(D+f"{k}.png"), 22) for k in ("all", "chat", "ask")}
IM.update({k: rounded(cv2.imread(D+f"{k}_c.png"), 22) for k in ("doc", "canvas", "plan")})

# background: dark with grid, built once
BG = np.zeros((H, W, 3), np.uint8); BG[:] = (12, 11, 11)
for x in range(0, W, 90): cv2.line(BG, (x, 0), (x, H), (22, 21, 21), 1)
for y in range(0, H, 90): cv2.line(BG, (0, y), (W, y), (22, 21, 21), 1)
vig = np.zeros((H, W), np.float32); cv2.ellipse(vig, (W//2, H//2), (W//2+150, H//2+150), 0, 0, 360, 1, -1)
vig = cv2.GaussianBlur(vig, (0, 0), 160)[..., None]; BG = (BG*(0.35+0.65*vig)).astype(np.uint8)
rng = np.random.default_rng(7)
GRAIN = [rng.integers(-9, 10, (H//2, W//2), dtype=np.int16) for _ in range(6)]
GLOWK = np.zeros((H//4, W//4), np.float32); cv2.circle(GLOWK, (W//8, H//8), 70, 1, -1); GLOWK = cv2.GaussianBlur(GLOWK, (0, 0), 40)
LIMEB = np.array([50, 244, 198], np.float32)

def card_H(img, cx, cy, width, rx=0, ry=0, rz=0, z=0):
    h, w = img.shape[:2]; s = width/w
    pts = np.array([[-w/2, -h/2, 0], [w/2, -h/2, 0], [w/2, h/2, 0], [-w/2, h/2, 0]], np.float64)*s
    a, b, c = map(math.radians, (rx, ry, rz))
    Rx = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]])
    Ry = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]])
    Rz = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    p = pts @ (Rz @ Ry @ Rx).T; p[:, 2] += 1600 + z; f = 1600
    dst = np.stack([cx + p[:, 0]*f/p[:, 2], cy + p[:, 1]*f/p[:, 2]], 1).astype(np.float32)
    src = np.array([[0, 0], [w, 0], [w, h], [0, h]], np.float32)
    return cv2.getPerspectiveTransform(src, dst), dst

def put_card(out, key, cx, cy, width, rx=0, ry=0, rz=0, z=0, alpha=1.0, blur=0, glow=0.0):
    img, m = IM[key]
    Hm, dst = card_H(img, cx, cy, width, rx, ry, rz, z)
    # soft shadow + lime glow
    sm = np.zeros((H//4, W//4), np.float32); cv2.fillConvexPoly(sm, (dst/4 + [0, 12]).astype(np.int32), 1.0)
    sm = cv2.GaussianBlur(sm, (0, 0), 14); sm = cv2.resize(sm, (W, H))[..., None]
    out[:] = (out*(1-0.75*alpha*sm)).astype(np.uint8)
    if glow > 0:
        out[:] = np.clip(out + LIMEB*sm*glow*0.35*alpha, 0, 255).astype(np.uint8)
    wi = cv2.warpPerspective(img, Hm, (W, H), flags=cv2.INTER_LINEAR)
    wm = cv2.warpPerspective(m, Hm, (W, H), flags=cv2.INTER_LINEAR).astype(np.float32)[..., None]/255*alpha
    if blur > 1:
        k = int(blur); wi = cv2.blur(wi, (k, k//2+1)); wm = cv2.blur(wm, (k, k//2+1))[..., None]
    out[:] = (wi*wm + out*(1-wm)).astype(np.uint8)
    return Hm

def xf(Hm, x, y):
    v = Hm @ np.array([x, y, 1.0]); return v[0]/v[2], v[1]/v[2]

# ---------- cairo helpers
def font(c, fam, size): c.select_font_face(fam, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL); c.set_font_size(size)
def tw(c, s): return c.text_extents(s)[4]
def rrect(c, x, y, w, h, r):
    c.new_path(); c.arc(x+w-r, y+r, r, -math.pi/2, 0); c.arc(x+w-r, y+h-r, r, 0, math.pi/2); c.arc(x+r, y+h-r, r, math.pi/2, math.pi); c.arc(x+r, y+r, r, math.pi, 3*math.pi/2); c.close_path()
def logo(c, cx, cy, s, a=1):
    c.save(); c.translate(cx-s/2, cy-s/2); c.scale(s/100, s/100); rrect(c, 0, 0, 100, 100, 27); c.set_source_rgba(*LIME, a); c.fill()
    c.set_source_rgba(*INK, a); c.set_line_width(10.5); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND)
    c.new_path(); c.move_to(27, 73); c.line_to(27, 47); c.arc(38.5, 47, 11.5, math.pi, 0); c.line_to(50, 73)
    c.move_to(50, 47); c.arc(61.5, 47, 11.5, math.pi, 0); c.line_to(73, 56); c.stroke(); c.arc(73, 73, 6.5, 0, 2*math.pi); c.fill(); c.restore()

def slam(c, s, x, y, size, t0, t, rgb=(1, 1, 1), anchor="c", fam=HEAD):
    """word slams in: big->normal with chromatic split"""
    p = eo(ph(t, t0, t0+0.22))
    if p <= 0: return 0
    font(c, fam, size); w = tw(c, s)
    sc = 1 + 0.35*(1-p); ax = x - (w/2 if anchor == "c" else 0)
    c.save(); c.translate(ax + w/2, y - size*0.35); c.scale(sc, sc); c.translate(-w/2, size*0.35)
    if p < 1:
        off = 14*(1-p)
        for col, dx in (((1, 0.2, 0.3), -off), ((0.2, 0.8, 1), off)):
            c.move_to(dx, 0); c.set_source_rgba(*col, 0.5*(1-p)); c.show_text(s)
    c.move_to(0, 0); c.set_source_rgba(*rgb, min(1, p*1.6)); c.show_text(s); c.restore()
    return w

def glitch_out(c, s, x, y, size, t0, t, rgb=(1, 1, 1)):
    font(c, HEAD, size); w = tw(c, s); p = ph(t, t0, t0+0.45)
    if p >= 1: return
    x0 = x - w/2
    for i, ch in enumerate(s):
        cw = c.text_extents(ch)[4]; k = (i*37 % 11)/11
        a = 1 - cl((p - k*0.5)*3)
        dy = -60*cl((p-k*0.5)*3)**2*(1 if i % 2 else -1)
        if a > 0: c.move_to(x0, y+dy); c.set_source_rgba(*rgb, a); c.show_text(ch)
        x0 += cw

def bubble(c, s, x, y, t0, t, me=True):
    p = back(ph(t, t0, t0+0.35), 1.6)
    if p <= 0.01: return
    font(c, BODY, 46); w = tw(c, s); bw, bh = w+64, 96
    bx = x - bw if me else x
    c.save(); c.translate(bx + (bw if me else 0), y+bh); c.scale(p, p); c.translate(-(bx + (bw if me else 0)), -(y+bh))
    rrect(c, bx, y, bw, bh, 44); c.set_source_rgb(*(LIME if me else (0.17, 0.17, 0.18))); c.fill()
    c.move_to(bx+32, y+63); c.set_source_rgb(*(INK if me else (1, 1, 1))); c.show_text(s); c.restore()

def label(c, num, word, t0, t, t1):
    pin = eo(ph(t, t0, t0+0.3)); pout = ei(ph(t, t1-0.2, t1))
    if pin <= 0 or pout >= 1: return
    font(c, BODY, 34); c.move_to(80, 200 - (1-pin)*30); c.set_source_rgba(*LIME, pin*(1-pout)); c.show_text(num)
    font(c, HEAD, 170)
    x = 72
    for i, ch in enumerate(word):
        q = eo(ph(t, t0+0.03*i, t0+0.03*i+0.3)); cw = c.text_extents(ch)[4]
        c.save(); c.rectangle(0, 210, W, 190); c.clip()
        c.move_to(x, 370 + (1-q)*170 - pout*170); c.set_source_rgb(1, 1, 1); c.show_text(ch); c.restore()
        x += cw

FEAT = [  # t0, t1, key, num, word, sub
    (5.5, 7.0, "chat", "01", "Talk.", "Marrow listens while you meet."),
    (7.0, 8.5, "doc", "02", "Write.", "Notes that format themselves."),
    (8.5, 10.0, "canvas", "03", "Sketch.", "Draw the idea together, live."),
    (10.0, 11.5, "plan", "04", "Plan.", "Decisions land in the plan. Automatically."),
    (11.5, 13.5, "ask", "05", "Ask.", "Weeks later, it still remembers.")]

def frame(i):
    t = i/FPS
    out = BG.copy()
    # moving lime glow
    gx = int(W/2 + 260*math.sin(t*0.7)); gy = int(H*0.62 + 160*math.cos(t*0.5))
    inten = 0.25 + (0.5*eo(ph(t, 4.0, 4.4))*(1-ph(t, 4.4, 6)) if t >= 4 else 0)
    if t >= 5.5: inten = 0.22
    g = np.zeros((H, W), np.float32)
    k = cv2.resize(GLOWK, (W, H)); M = np.float32([[1, 0, gx-W/2], [0, 1, gy-H/2]]); g = cv2.warpAffine(k, M, (W, H))
    out[:] = np.clip(out + LIMEB*g[..., None]*inten, 0, 255).astype(np.uint8)
    shake = (0, 0)
    for st in (0.0, 0.5, 1.0, 4.0, 15.5, 16.5, 17.5):
        if 0 <= t-st < 0.18: e = 1-(t-st)/0.18; shake = (14*e*math.sin(t*140), 10*e*math.cos(t*121))
    hl = None
    # ---------- product cards
    for (a, b, key, num, word, sub) in FEAT:
        if a-0.05 <= t < b+0.3:
            pin = eo(ph(t, a, a+0.55)); pout = ei(ph(t, b-0.25, b+0.1))
            ry = -38*(1-pin) + 10 + (-4)*ph(t, a, b) - 60*pout
            rx = 14*(1-pin) + 6 - 20*pout
            cx = W/2 + 520*(1-pin) - 700*pout + shake[0]; cy = 840 + shake[1]
            wid = {"chat": 900, "ask": 980, "doc": 1000, "canvas": 1000, "plan": 1000}[key]
            Hm = put_card(out, key, cx, cy, wid*(0.97+0.06*ph(t, a, b)), rx=rx, ry=ry, rz=-3*(1-pin), z=-60*ph(t, a, b),
                          blur=60*max(1-pin, pout) if (1-pin) > 0.15 or pout > 0.1 else 0, glow=1.0)
            if key == "plan": hl = (Hm, t, a)
    if 13.5 <= t < 15.6:
        p = eo(ph(t, 13.5, 14.2)); po = ei(ph(t, 15.25, 15.6))
        put_card(out, "all", W/2 + shake[0], 900 - po*900, 1240*(0.75+0.25*p), rx=50*(1-p) + 8, ry=0, rz=6*(1-p), z=200*(1-p), alpha=1, glow=1.2, blur=50*po if po > 0.1 else 0)
    # grain
    gr = GRAIN[i % 6]; gr = cv2.resize(gr.astype(np.float32), (W, H), interpolation=cv2.INTER_NEAREST)[..., None]
    out = np.clip(out.astype(np.float32) + gr, 0, 255).astype(np.uint8)
    arr = np.zeros((H, W, 4), np.uint8); arr[..., :3] = out; arr[..., 3] = 255
    surf = cairo.ImageSurface.create_for_data(arr, cairo.FORMAT_ARGB32, W, H); c = cairo.Context(surf)
    c.translate(*shake)
    # ---------- intro
    if t < 4.0:
        if t < 1.0:
            slam(c, "Meetings", W/2, 640, 170, 0.0, t); slam(c, "end.", W/2, 800, 170, 0.5, t, LIME)
        elif t < 2.0:
            slam(c, "Decisions", W/2, 640, 170, 1.0, t)
            if t < 1.55: slam(c, "vanish.", W/2, 800, 170, 1.5, t, LIME)
            else: glitch_out(c, "vanish.", W/2, 800, 170, 1.55, t, LIME)
        else:
            fo = ei(ph(t, 3.7, 4.0))
            c.push_group()
            font(c, BODY, 30); s = "Team chat  ·  9:41 AM"; c.move_to(W/2-tw(c, s)/2, 430); c.set_source_rgba(1, 1, 1, 0.45*eo(ph(t, 2.0, 2.3))); c.show_text(s)
            bubble(c, "wait, what did we decide?", W-90, 500, 2.1, t, True)
            if 2.65 <= t < 3.2:
                rrect(c, 90, 640, 150, 90, 44); c.set_source_rgb(0.17, 0.17, 0.18); c.fill()
                for d in range(3):
                    a = 0.35+0.65*abs(math.sin((t*6 - d*0.5))); c.arc(130+d*36, 685, 10, 0, 2*math.pi); c.set_source_rgba(1, 1, 1, a); c.fill()
            bubble(c, "no idea", 90, 640, 3.2, t, False)
            bubble(c, "...anyone?", W-90, 780, 3.45, t, True)
            c.pop_group_to_source(); c.paint_with_alpha(1-fo)
            # squeeze to center
    # ---------- drop: Meet Marrow
    if 4.0 <= t < 5.6:
        f = 1-ph(t, 4.0, 4.25)
        if f > 0: c.set_source_rgba(*LIME, f); c.paint()
        p = back(ph(t, 4.05, 4.45), 2.6); po = ei(ph(t, 5.3, 5.6))
        if p > 0.01:
            c.save(); c.translate(W/2, 560 - po*400); c.rotate((1-p)*0.9); c.scale(p*(1-po*0.5), p*(1-po*0.5)); logo(c, 0, 0, 230, 1-po); c.restore()
        a = eo(ph(t, 4.35, 4.7))
        font(c, HEAD, 120); s1 = "Meet Marrow."; w = tw(c, s1)
        c.save(); c.rectangle(0, 680, W, 160); c.clip(); c.move_to(W/2-w/2, 800 + (1-a)*140 - po*160); c.set_source_rgb(1, 1, 1); c.show_text(s1); c.restore()
        b = eo(ph(t, 4.6, 4.95)); font(c, BODY, 40); s2 = "The meeting room with a memory."; w = tw(c, s2)
        c.move_to(W/2-w/2, 880); c.set_source_rgba(1, 1, 1, 0.7*b*(1-po)); c.show_text(s2)
    # ---------- feature labels
    for (a, b, key, num, word, sub) in FEAT:
        label(c, num, word, a, t, b)
        q = eo(ph(t, a+0.15, a+0.45))*(1-ei(ph(t, b-0.2, b)))
        if q > 0:
            font(c, BODY, 40); c.move_to(80, 450 + (1-q)*20); c.set_source_rgba(1, 1, 1, 0.75*q); c.show_text(sub)
    # plan highlight ring on the new decision
    if hl and 10.35 <= t < 11.3:
        Hm, _, a = hl; x, y = xf(Hm, 330, 273); p = eo(ph(t, 10.35, 10.7))
        c.identity_matrix(); w = 860*p
        rrect(c, x-w/2, y-34, w, 68, 20); c.set_line_width(5); c.set_source_rgb(*LIME); c.stroke()
    # all three
    if 13.5 <= t < 15.4:
        p = eo(ph(t, 13.7, 14.1)); po = ei(ph(t, 15.1, 15.4))
        font(c, HEAD, 120)
        for k, (s, col) in enumerate([("One room.", (1, 1, 1)), ("Every meeting.", LIME)]):
            q = eo(ph(t, 13.7+0.25*k, 14.05+0.25*k))
            w = tw(c, s); c.save(); c.rectangle(0, 140+k*130, W, 140); c.clip()
            c.move_to(W/2-w/2, 260+k*130 + (1-q)*140 - po*140); c.set_source_rgb(*col); c.show_text(s); c.restore()
    # tagline
    if 15.5 <= t < 17.6:
        po = ei(ph(t, 17.3, 17.6))
        c.push_group()
        font(c, HEAD, 104)
        lines = [("Other tools", 15.5, (1, 1, 1, 0.5)), ("summarize a meeting.", 15.75, (1, 1, 1, 0.5)), ("Marrow remembers", 16.5, (*LIME, 1)), ("all of them.", 16.75, (*LIME, 1))]
        for k, (s, t0, col) in enumerate(lines):
            q = eo(ph(t, t0, t0+0.3)); w = tw(c, s); y = 520 + k*125 + (40 if k >= 2 else 0)
            c.save(); c.rectangle(0, y-110, W, 140); c.clip(); c.move_to(W/2-w/2, y + (1-q)*130); c.set_source_rgba(*col); c.show_text(s); c.restore()
        c.pop_group_to_source(); c.paint_with_alpha(1-po)
    # end lockup
    if t >= 17.5:
        p = back(ph(t, 17.55, 18.0), 2.0)
        if p > 0.01:
            c.save(); c.translate(W/2-170+ (1-p)*170, 600); c.scale(p, p); logo(c, 0, 0, 150); c.restore()
        q = eo(ph(t, 17.8, 18.2)); font(c, HEAD, 130)
        c.save(); c.rectangle(W/2-80, 500, 500, 200); c.clip(); c.move_to(W/2-80 + (1-q)*-200, 645); c.set_source_rgba(1, 1, 1, q); c.show_text("marrow"); c.restore()
        r = eo(ph(t, 18.3, 18.7)); font(c, BODY, 44); s = "Free to start at marrow.team"; w = tw(c, s)
        rrect(c, W/2-w/2-40, 800, w+80, 96, 48); c.set_source_rgba(*LIME, r); c.fill()
        c.move_to(W/2-w/2, 864); c.set_source_rgba(*INK, r); c.show_text(s)
        f = 1-ph(t, 17.5, 17.65)
        if f > 0: c.identity_matrix(); c.set_source_rgba(1, 1, 1, 0.6*f); c.paint()
    # beat flashes on feature cuts
    for st in (5.5, 7.0, 8.5, 10.0, 11.5, 13.5, 15.5):
        if 0 <= t-st < 0.08: c.identity_matrix(); c.set_source_rgba(1, 1, 1, 0.25); c.paint()
    # letterbox fade out end
    if t > 20.3: c.identity_matrix(); c.set_source_rgba(0, 0, 0, ph(t, 20.3, 21.0)); c.paint()
    c.identity_matrix(); font(c, BODY, 28); s = "@marrow.team"; w = tw(c, s); c.move_to(W-50-w, 80); c.set_source_rgba(1, 1, 1, 0.55); c.show_text(s)
    surf.flush(); return arr

if __name__ == "__main__":
    o = sys.argv[1]
    if o.endswith(".png"): cv2.imwrite(o, frame(int(float(sys.argv[2])*FPS))[..., :3]); sys.exit()
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                          "-c:v", "libx264", "-crf", "17", "-preset", "veryfast", "-pix_fmt", "yuv420p", o], stdin=subprocess.PIPE)
    for k in range(int(DUR*FPS)): p.stdin.write(frame(k).tobytes())
    p.stdin.close(); sys.exit(p.wait())
