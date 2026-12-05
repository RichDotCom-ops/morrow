# Marrow video kit

Toolkit for making @marrow.team Instagram Reels (1080x1920, 30 fps). Lives on the `video-kit` branch of RichDotCom-ops/morrow (not served by GitHub Pages; main is).

## Account strategy (Hassen's rule, most important)
The page must NOT feel like an advertisement every day. It should be an account office workers enjoy following even before they become customers.
- ~4 of 5 posts: no pitch. Office/meeting comedy, coworker types, POV skits, "Meeting Crimes", lesson-learned stories, quick genuinely useful tips (run a 15-min meeting, write a follow-up people read, say no to a meeting, good 1:1s), satisfying/ASMR with an office twist. Only the @marrow.team watermark; optional soft end line like "follow for more office survival". Caption invites tags/comments, no link push.
- ~1 of 5 posts: features Marrow (feature, story where Marrow fixes it, works-with-Claude). Still hook + story first, Marrow near the end.
- Rule of thumb: if any of the last 4 posts in POSTED.md has Mix=marrow, this post is Mix=value.
- Build recurring series with consistent names ("Meeting Crimes #N", "Office Types", "60-second meeting fix") so people come back.
- Judge success by shares and saves first, then views.

## Queue (use before making a new Marrow post)
- When the mix rule allows the next Marrow post, do NOT make a new video: post the ready video https://marrow.team/v/works-with-claude.mp4 ("Marrow now works with Claude", 25 s), thumb_offset 7000. Caption (no emojis):
  "Six meetings this week. What did you decide on Tuesday?\n\nMarrow now works with Claude. Ask Claude about your team's meetings and it answers from what was actually said. Setup at marrow.team/claude\n\n#ai #claude #meetings #productivity #startup #worklife #officelife #smallbusiness"
  Then remove this queue entry and log the post with Mix=marrow.

## Product, audience, brand rules (must follow)
- Marrow (https://marrow.team) is a free AI team meeting workspace: a place where teams meet and talk; the AI listens, summarizes, keeps track of the meeting (decisions, who does what, deadlines) and answers questions about it later.
- Audience: office teams (small agencies, startups, office workers). NOT students, school or group projects.
- Never call Marrow a "notes taker". Never fake testimonials, user counts or reviews. No made-up statistics; keep claims general.
- Every video: `@marrow.team` watermark top-right (text only, no Instagram logo/icon).
- Voiceover: no echo / no reverb (snd.py already has none; don't add any).
- Instagram caption: NO emojis anywhere in the caption. Plain text + hashtags. End with marrow.team.
- Hook first (first 1-2 s must grab attention), story/joke in the middle, Marrow only near the end. Videos that open with "Meet Marrow" or "link in bio" flop (75%+ skip).
- 20-30 s long. Word-by-word pop captions at y=1830.

## What has performed (update this section each run)
- Best: "Which one are you? Send this to your group chat" (types-of-people format): 1,436 views, 56 shares.
- Dominoes ASMR hook: 1,185 views but almost no likes/shares (hook works, no connection to Marrow).
- "Meet Marrow" / "Link in bio" posts: 4-27 views.

## Pipeline
```
pip install piper-tts --break-system-packages   # if `piper` missing
# work dir, e.g. /tmp/vid; copy template/* there, fonts are referenced as ../fonts/ so put work dir inside the kit: kit/work/
```
1. Write `tts.txt` (one voice line per row; say "Marrow dot team" for the URL) and `lines2.txt` (same lines as shown in captions, e.g. `marrow.team`).
2. Voices (Piper):
   - ryan (male, 22050 Hz): `voices/en-us-ryan-medium.onnx`
   - lessac (female, 16000 Hz): `voices/en-us-lessac-medium.onnx`
   - `echo "$line" | piper -m voices/en-us-ryan-medium.onnx --length_scale 1.02 -f r$i.wav`
   - optional pitch: `ffmpeg -i r$i.wav -af "asetrate=SR*P,aresample=SR,atempo=1/P" v$i.wav` (SR = voice's real rate, P e.g. 0.97). Output must be v0.wav, v1.wav, ...
   - Measure durations with ffprobe, then choose line start times ST with ~0.3 s gaps.
3. `words.py`: set `ST=[...]`, run -> writes data.js (window.WORDS word timings for captions).
4. Write `body.part` (scenes). Copy the style from `examples/*.body.part`: array `SC=[[start,end,t=>{...}],...]`, helpers from head.part (bg, blob, stk, popT, TX, pbubble, badge, title, stamp...). Keep the caption block, render() with camera punch-zoom + shake, `@marrow.team` watermark, final fade. `window.SCT` = scene ranges.
   `cat head.part body.part > video.html`
5. Preview keyframes before full render: `TS=1,5.2,9 node rec.js` -> k1.jpg ... Look at them, fix overflow/overlap.
6. Full render: `node rec.js` -> scene0.mp4..sceneN.mp4 (Playwright + ffmpeg; Chromium preinstalled, don't install playwright).
7. Sound: edit `snd.py`: set `D=` (duration) and the voice start tuple `for i,at in enumerate((...))` to the same ST; replace the effects/music block between `def glass():` and `def load(p)` with new SFX (whooshes on cuts, pops, thuds, chimes) and music. Run -> snd.wav.
8. Join + mux:
```
for i in $(seq 0 N); do echo "file scene$i.mp4"; done > list.txt
ffmpeg -y -f concat -i list.txt -c copy v.mp4
ffmpeg -y -i v.mp4 -i snd.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -shortest -movflags +faststart out.mp4
```
9. Check 3-4 frames from out.mp4 before posting.

## Posting
- Put the mp4 on the main branch at `v/<slug>.mp4` (main branch of RichDotCom-ops/morrow, push with `git -c push.negotiate=true push origin main`). GitHub Pages serves it at https://marrow.team/v/<slug>.mp4 after ~1-2 minutes.
- Post with the Windsor.ai for Social Media connector: connector `instagram`, account `17841437674402716` (marrow.team), action `create_video_post`, params {video_url, caption, share_to_feed:true, thumb_offset: ms of a strong frame}.
- Log every post in POSTED.md on this branch (date, slot, title, format, hook, caption, media id).
