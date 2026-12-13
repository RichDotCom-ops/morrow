# Launch-style reel ("Meet Marrow", Dec 13 2026) — Hassen's chosen daily reel format

Reference: an Apple-style product launch reel (light grey #F1F0F3 background, clean Inter text, cards, a dock click, then real app footage). First post: v/meet-marrow-launch.mp4 (IG media 18009902717795211).
Make each new one DIFFERENT: new opening words/cards, a different feature, different typed text/drawing, different labels and end line.

## Pieces
- `rec.js` — records REAL Marrow app footage. Run the site locally from the repo root: `python3 -m http.server 8765 &`, then `node rec.js` (from a work dir with an `fr/` folder). It opens the guest canvas (`go('app','draft')`), clicks "Essential only" + "Skip" (tour), hides #demo-bar, sets the title, then saves frames: `a_*` typing notes in Document, `b_*` drawing on the Canvas tab (tools: `[data-t=pen|box|circ|arrow|sticky|erase]`, sticky asks for a label: type + Enter), `c_*` Plan tab after clicking `#org` (Organize Plan). Change the typed notes, shapes and tabs every time (e.g. All three view, @mentions as owners, voice/mic button, comments, Page view/Outline). Supabase calls fail offline; that's fine for the guest canvas.
  Convert PNG frames to JPG (cv2) to keep the page light.
- `template.html` — the video page. Replace FA_/FB_/FC_ with JSON lists of frame paths. Scenes: s1 "Meet [card fan] Marrow", s2 "Marrow is your / card / team's memory.", s3 dock + cursor click on the Marrow icon (other icons are generic, never other brands), s4 app window with labels per segment (SEG = [start, frames, label, crop[x,y,w,h] in 2160x1350 frame px]), s5 end card (logo, Marrow, your team's memory., marrow.team). Crops must keep text readable on a phone (scale >= ~0.65).
- `shot.js` — `node shot.js <name> 1,2,3` keyframes; `DUR=13.6 node shot.js <name>` full render to <name>_v.mp4.
- `snd.py` — light pluck music + click on dock, typing ticks, whooshes on segment cuts, chime on end card. Music only, no voice.
Mux: `ffmpeg -i X_v.mp4 -i snd.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -shortest -movflags +faststart out.mp4`.
Character images: marketing/carousel/assets/char_plain.png, char_laptop.png; logo via kit.logo_png.
