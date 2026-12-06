# Marrow video kit

Toolkit for making @marrow.team Instagram Reels (1080x1920, 30 fps). Lives on the `video-kit` branch of RichDotCom-ops/morrow (not served by GitHub Pages; main is).

## Account strategy (Hassen's rules, most important, latest: Dec 5 1 PM)
Hassen: "I don't want them office-like or types-like. Normal, good, watchable, actually engaging videos people like. 2 out of 4 about the business, the other 2 any content that's fun to watch, so people follow."
- Mix: alternate. 2 of every 4 posts are about the business (Marrow), 2 of 4 are fun posts on ANY topic. Rule: if the last post in POSTED.md has Mix=marrow, this one is Mix=fun; otherwise this one is Mix=marrow.
- Fun posts (Mix=fun): NOT office humor, NOT "types of people", NOT meeting jokes. Pick whatever is genuinely fun to watch for a broad audience: mind-blowing facts, "you've been doing this wrong" life hacks, satisfying/oddly-satisfying visuals, optical illusions, quick riddles/brain teasers with a reveal, "wait for it" twists, tiny mysteries/story-time with a payoff, science/space/history moments, before/after transformations, "rate this" or "can you spot it" challenges, motivation with a real story. No pitch during the video; end with the 2-3 s smart ending card (see "Fun videos: smart ending"). Caption asks a question or challenge people answer in comments.
- Business posts (Mix=marrow): about Marrow and building it. Still entertaining first: a real hook and story, then Marrow. Formats: a problem Marrow fixes told as a story, a feature reveal, "Marrow now works with Claude", building-a-startup moments, a quick demo with a twist. Audience: teams and people who work with others.
- Avoid: "5 types of...", "POV: your coworker...", "Meeting Crimes", generic office jokes (we already did these; they all look and feel the same).
- Judge success by watch time, shares and saves. A video only counts as good if people actually watch it to the end and like it.

## Hashtags and captions for reach (Hassen: "stronger hashtags so we get more views")
- Instagram now allows at most 5 hashtags per post (since Dec 2025). Use exactly 5, never more.
- Make them specific and relevant, not generic: no #fyp, #explorepage, #viral, #reels, #trending (they don't help reach). Mix: 1 broad topic tag (e.g. #productivity, #sciencefacts, #lifehacks), 2 mid-size niche tags that match the exact subject (e.g. #meetingtips, #brainteaser, #opticalillusion), 1-2 specific tags (e.g. #aitools, #claudeai, #startuplife).
- Instagram ranks by keywords too: put 2-3 plain search words in the first caption line and on screen in the first seconds (e.g. "AI meeting notes", "brain teaser", "life hack").
- Caption: line 1 = hook with keywords; line 2 = a question or challenge for comments; then the 5 hashtags. No emojis.

## Posting schedule (Hassen, Dec 6): 4 videos a day at 5:17 AM, 8:17 AM, 12:17 PM, 8:17 PM Louisville time.
SKIP: 2026-12-06 early (5:17) slot was already made (posted, media 17973038919232374) and posted by hand ("One tap later", curiosity 3D product video). If today is 2026-12-06 and this is the 5:17 run, do nothing and stop.
Curiosity rule for Marrow videos (Hassen): make people think "wait, what is this?" - show the real product doing something impressive (messy talk in, clean plan out) with little explanation, premium 3D look, lots of motion and sound effects, end on marrow.team. Use DESKTOP screenshots of the site (1280x800+), never phone-size.

## Voice: sound like a real person (Hassen, Dec 6)
Piper ryan/lessac sound robotic. Use Kokoro (much more human) for every voiceover:
```
pip install "sherpa-onnx==1.10.46" --break-system-packages   # newer versions need a lexicon for this model
curl -sL -o k.tar.bz2 https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-en-v0_19.tar.bz2 && tar xjf k.tar.bz2   # ~320 MB, from GitHub
python3 tts/kokoro.py "line text" 6 v0.wav 1.0     # args: text, speaker id, out wav, speed. Writes 24 kHz mono.
```
Speaker ids (reference only, Hassen chose 6): 6 am_michael (warm US male), 5 am_adam (energetic US male), 9 bm_george (British, documentary), 1 af_bella (bright US female), 3 af_sarah (calm US female).
HASSEN LOCKED THE VOICE (Dec 6, final): use the SAME voice as the "Earth is tiny" 3D space video for EVERY video: Piper ryan, then a slightly deeper pitch:
  echo "$line" | piper -m voices/en-us-ryan-medium.onnx --length_scale 1.0 -f r$i.wav
  ffmpeg -y -i r$i.wav -af "asetrate=22050*0.95,aresample=22050,atempo=1/0.95*1.04" v$i.wav
Do NOT use Kokoro/Michael (Hassen changed his mind). Write lines the way a person talks (contractions, short sentences).
Write lines the way a person talks: contractions, short sentences, a question now and then ("And Jupiter? Eleven Earths fit across it."). Do NOT pitch-shift Kokoro. Voice line wavs are 24 kHz: snd scripts must resample when loading (ffmpeg -ar). Still no echo/reverb.

## 3D topic variety (not just space)
Hassen: "make sure it's not just space... 3D but nice and watchable stuff people will actually watch". Never two space videos in a row; rotate themes. Ideas (verify every number):
- Ocean depth dive (Burj Khalifa, Titanic ~3,800 m, Everest in the Mariana Trench)
- Deepest hole humans dug (Kola Superdeep Borehole ~12.2 km) vs Everest / ocean
- Biggest animals ever side by side (human, elephant, T. rex, megalodon estimates, blue whale)
- Fastest things race (cheetah, F1 car, jet, bullet, Earth's orbit, light)
- Tallest buildings stacked (house, Statue of Liberty, Eiffel Tower, Burj Khalifa, Jeddah Tower plan)
- Tsunami and wave heights vs buildings; volcano/eruption scale
- Oddly satisfying 3D: marble runs, domino chain reactions (dominoes got 1,185 views), perfect-fit puzzles, color sorting
- Inside things: zoom from your hand down to a cell, DNA, an atom
- "What if" scenarios with a reveal (all 8 billion people stood together: how much space)

## Fun videos: smart ending (Hassen's rule, Dec 6)
Let people enjoy the WHOLE fun video with no pitch. Then add a 2-3 s end card that ties the topic to Marrow with a clever twist, spoken + on screen, then "marrow.team" (and "Free for teams"). The line must connect to the video's topic, not be a generic ad. Examples:
- Space scale: "The universe is huge. Your team's to-do list shouldn't feel like it. Marrow, free at marrow.team"
- Ocean depth: "Some things are hard to find. What your team decided shouldn't be. Marrow, free at marrow.team"
- Speed/time: "Light takes 8 minutes to reach us. Your meeting recap takes one tap. Marrow, free at marrow.team"
Keep it short, confident, never "notes taker", never "link in bio". Caption may add one line: "Made by Marrow, free AI meeting workspace for teams: marrow.team".

## Planned posts (Hassen approved; make EXACTLY these on their date/slot, overriding the fun/marrow alternation)
### 2026-12-06 morning (8:17) - Mix=marrow, Style=3d, voice = Earth video voice (Piper ryan 0.95): "Where did that decision go?"
USE THIS EXACT SCRIPT (approved by Hassen). Voice lines (Piper ryan + pitch 0.95, the Earth video voice):
1. "You just had a great meeting. Quick question... what did you actually decide?"   [3D: dark room, a glowing meeting table; big on-screen text "WHAT DID YOU DECIDE?" slams in at 0.3 s]
2. "Monday's call. Three big decisions. Sam's doing the deck. The client wants it Friday."   [three glowing 3D cards rise from the table: "Decided: launch Jan 15", "Sam: deck by Friday", "Client: wants it Friday"]
3. "By Wednesday? Gone. Nobody remembers who said what."   [cards crack and drift apart, falling into darkness; "WEDNESDAY" label; low boom]
4. "That's why Marrow exists."   [lime-green glossy Marrow "m" orb lights up in the center]
5. "Your team meets in Marrow, and it catches everything. What you decided, who's doing it, and by when."   [orb pulls the cards back; they snap into a clean plan panel: Decided / Who does what / By when]
6. "And later? Just ask. What did we promise the client? Done."   [chat bubble asks it; answer appears: "Deck to the client by Friday. Sam owns it."]
7. "Marrow. Free for teams, at marrow.team."   [end card: Marrow logo + "Free for teams" + marrow.team]
Caption: "What did your team actually decide in that meeting?\nWhere do your meeting decisions end up? Marrow is free at marrow.team\n\n#meetings #teamwork #productivity #smallbusiness #aitools"
### 2026-12-06 lunch (12:17) - Mix=fun, Style=3d: "How deep is the ocean really?"
Same scale-reveal energy as the Betelgeuse video but DESCENDING. Hook: "The ocean is deeper than you think." 3D dive with a depth meter: scuba diver depth, Burj Khalifa (828 m) underwater, Titanic wreck (~3,800 m), then Mount Everest (8,849 m) dropped into the Mariana Trench (Challenger Deep ~10,935 m) with ~2 km of water still above its peak. Verify every number with a web search first. Darkening water, particles, sonar pings, deep boom at the trench. End: "Would you go down there?" then the smart ending card: "Some things are hard to find. What your team decided shouldn't be. Marrow, free at marrow.team" (see "Fun videos: smart ending"). Hashtags e.g. #ocean #marianatrench #deepsea #sizecomparison #titanic.
### 2026-12-06 night (20:17) - Mix=marrow, Style=3d: "Marrow in 3D"
Hook: "This is what a meeting should leave behind." Real screenshots of Marrow (take them with Playwright from https://marrow.team/ : landing hero, the demo canvas via "Start a free meeting", the plan view, the Claude page marrow.team/claude.html) mapped onto floating 3D glass panels that fly past the camera with depth of field / glow: a call, notes, the plan building itself, asking Claude. Premium product-launch feel, upbeat music. End: "Free at marrow.team". Remove each entry from this section after posting it.

## Visual style rotation (Hassen: "stop making every video look the same")
Every post must use a DIFFERENT visual style from each of the last 3 posts (see the Style column in POSTED.md). The blob/sticker style (head.part: blobs, stickers, popT) is used at most 1 in 4 posts. Pick from:
1. sticker - colorful blobs + sticker text (head.part, examples/*.body.part). Max 1 in 4.
2. kinetic-type - text only: huge bold words slamming in on black/white or one bold color, fast cuts on every word, no characters.
3. chat-screen - the story told as a fake phone chat (iMessage/Slack/Teams-like but unbranded): bubbles appear, typing dots, read receipts, notification pops.
4. desktop-ui - a fake computer screen: calendar filling up, inbox, cursor clicking, windows popping (examples/styles/desktop-ui.html).
5. handwritten - marker/whiteboard or notebook paper, lines drawing on, Caveat/Permanent Marker fonts (fonts/), sticky notes (examples/styles/asmr-handwritten.html).
6. mono-spotlight - black and white, one spotlight, dramatic serif type, slow push-ins (examples/styles/mono-spotlight.html).
7. cinematic-gold - dark cinematic, gold glow, particles, big serif titles (examples/styles/cinematic-gold.html).
8. sepia-cartoon - vintage sepia cartoon scene, film grain (examples/styles/sepia-cartoon.html).
9. news-broadcast - fake breaking-news show: lower thirds, ticker, "BREAKING: this meeting could have been an email".
10. retro-game - 8-bit pixel look: "Meeting Boss Fight", health bars, level up, pixel font made of rects.
11. red-arrow-screenshots - real screenshots with red arrows/circles and zooms (examples/styles/red-arrow-screenshots.html).
12. comic-panels - comic strip panels, halftone dots, speech balloons, POW sound words.
12. 3d - real 3D scenes with three.js (npm install three@0.149.0, load node_modules/three/build/three.min.js; WebGLRenderer preserveDrawingBuffer:true; render(t) deterministic). Example: examples/styles/3d-space.html (procedural planet textures, camera pull-back, DOM labels/captions) + 3d-space.snd.py (pad music, whooshes, booms). Hassen likes 3D animation.
Also vary: color palette, caption style (position, font, color), music mood, and voice (ryan/lessac, pitch). Never reuse the same opening layout twice in a row.
The styles/ examples are full pages using examples/styles/helpers.js; copy techniques, not layouts.

## Make every video watchable and engaging (checklist before posting)
- Hook in the first second: on-screen text + voice line that creates a question or tension ("Your coworker just did this...", "Stop doing this in meetings"). No logo, no intro, no "hi guys".
- Something changes on screen every 1-2 seconds (cut, zoom punch, new element, text pop). No static holds longer than 2 s.
- 18-28 s total. Cut any line that does not move the story or the joke.
- One clear payoff near the end (punchline, twist, useful answer). End so it loops back into the start or ends on a question people answer in comments.
- Big readable text (nothing under ~40 px at 1080 wide), word-by-word captions, high contrast, inside safe area (y 250-1650, captions at 1830).
- Relatable specifics beat generic claims (a real-sounding meeting moment, not "meetings are bad").
- Sound: music bed + SFX on every cut/pop; voice clearly louder than music; no echo.
- Caption: see "Hashtags and captions for reach" (exactly 5 hashtags, keywords in line 1, no emojis).
- Style differs from the last 3 posts (Visual style rotation).
- Watch your own keyframes and ask: would I keep watching after 2 seconds? Would I send this to a coworker? If not, rewrite the hook.

## Queue (use before making a new Marrow post)
- (empty) Make a new business video when the mix rule says Mix=marrow.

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
Last checked 2026-12-06 00:20 UTC (Reels from the last 14 days; Windsor cache ~7 h old, so the newest posts are undercounted):
- Best: "Which one are you? Send this to your group chat" (types-of-people format): 1,436 views, 56 shares, 3 saves, 32 likes, skip 0.45, avg watch 9.3 s. Only post with real shares.
- Dominoes ASMR "wait for the end": 1,185 views, skip 0.33, avg watch 6.7 s, 0 shares/saves (visual hook holds people, no connection).
- Corporate humor "Some meetings just act like they're moving you forward": 426 views, skip 0.37, 0 shares.
- 2026-12-05 sticker-style posts all stalled at ~110-117 views, skip 0.49-0.59, 0 shares: Meeting Crimes (117, skip 0.49), The lesson (113, skip 0.53), office 5 types (112, skip 0.59).
- "Meet Marrow" / "Link in bio" posts: 11-42 views, skip 0.53-0.78.
- Takeaway: lowest skip comes from pure visual hooks (dominoes, 0.33); shares come only from "send this to someone" relatable content. The office/sticker look has stopped working; fun posts should go for strong visual or curiosity hooks, business posts need a story before Marrow.

## Pipeline
```
pip install piper-tts --break-system-packages   # if `piper` missing
# work dir, e.g. /tmp/vid; copy template/* there, fonts are referenced as ../fonts/ so put work dir inside the kit: kit/work/
```
1. Write `tts.txt` (one voice line per row; say "Marrow dot team" for the URL) and `lines2.txt` (same lines as shown in captions, e.g. `marrow.team`).
2. Voices (Piper):
   - (old, robotic; prefer Kokoro, see "Voice: sound like a real person") ryan (male, 22050 Hz): `voices/en-us-ryan-medium.onnx`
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

If create_video_post fails with 'container status: ERROR' right after pushing (GitHub Pages not deployed yet), post with https://raw.githubusercontent.com/RichDotCom-ops/morrow/main/v/<slug>.mp4 instead; it works immediately.
- Put the mp4 on the main branch at `v/<slug>.mp4` (main branch of RichDotCom-ops/morrow, push with `git -c push.negotiate=true push origin main`). GitHub Pages serves it at https://marrow.team/v/<slug>.mp4 after ~1-2 minutes.
- Post with the Windsor.ai for Social Media connector: connector `instagram`, account `17841437674402716` (marrow.team), action `create_video_post`, params {video_url, caption, share_to_feed:true, thumb_offset: ms of a strong frame}.
- Log every post in POSTED.md on this branch (date, slot, title, format, hook, caption, media id).
