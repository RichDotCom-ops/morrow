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

## Low-cost daily run (make_reel.py)
One command does everything: `python3 make_reel.py configs/<name>.json /tmp/out.mp4` (about 1 minute). It starts the local site if needed, records real footage with `rec_cfg.js` from the config's steps, fills template.html, renders, makes music (key/tempo vary by seed) and muxes. It also writes `/tmp/out_sheet.jpg`: 7 frames of the final video in one image. Look at that ONE image; don't render keyframes separately.
- Configs: `configs/*.json` (owners, sketch, client, standup, offsite). `configs/used.txt` logs `YYYY-MM-DD name`; use the least recently used config. To make a new one, copy a config and change only words: title, open (two words, 8 characters max each), line1, line2, end, the typed notes (1 Decision + 3 Actions with @names, each line 45 characters max) and the three labels. Keep crops and steps unless the layout changes.
- Step types: type, canvas, zoom, sticky, drag (box/circ/arrow), organize, check, view, hold, wait; `"full":"x"` saves a full screenshot for crop tuning. Crops are [x,y,w,h] in the 2160x1350 capture. Avoid the circle tool (it opens a label prompt).

## No-AI daily agent (GitHub Actions)
`.github/workflows/daily-reel.yml` runs `daily.py` every day at about 12:20 PM Louisville time with no Claude calls. It picks the least recently used scenario from `scenarios.json` (titles logged in `configs/used.txt`), builds the reel with make_reel.py, commits `v/reel-DATE.mp4`, and posts it with the Instagram Graph API using its pre-written caption. Result: `status.json`.
- Secret `IG_ACCESS_TOKEN` (repo Settings > Secrets and variables > Actions). Optional variables `IG_USER_ID` (default 17841437674402716) and `IG_GRAPH_HOST` (`graph.facebook.com` for a Facebook-login token, `graph.instagram.com` for an Instagram-login token).
- Add new days of content by adding scenarios to `scenarios.json` (open words 8 characters max, note lines 45 max, sticky text 11 max).
- Test without posting: Actions > Daily reel (no AI) > Run workflow > dry run.
