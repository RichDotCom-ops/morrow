# Marrow video kit

Toolkit for making @marrow.team Instagram Reels (1080x1920, 30 fps). Lives on the `video-kit` branch of RichDotCom-ops/morrow (not served by GitHub Pages; main is).
**Read RULES.md first: the working rules between Hassen and Claude (Dec 7).**

## HASSEN'S FAVORITE ANIMATION STYLE (Dec 7 night): the "Night run" look. Use it by default.
Hassen: "Very good, I like this animation style way better", then clarified: "not the city but the ANIMATION style". So the city is NOT the point. Vary the location every video (apartment, office at night, rooftop, park, train, cafe, bedroom, parking lot, beach, mountain trail); keep the animation style of "Night run to clear your head" (id 18063554915797488, template examples/styles/3d-night-city.html, sound recipe examples/styles/3d-toy-town.snd.py):
1. Animation look: clean 3D toy-proportioned hero (blocky body, round head, simple face with moods, hoodie with lime accents, lime shoe soles), smooth walk/run cycle with forward lean and bob, real-time-lit scene with moody low-key lighting (dark background, warm practical lights, soft pools of light, fog for depth, lime #C6F432 accents), ACES tone mapping. Clean and uncluttered, one hero, few props.
2. Motion: a tracking camera that follows the hero (side or 3/4 view), gentle push-ins, quick flash-cuts between 4-5 short scenes, props and thought bubbles that float, swirl and fly (bubbles orbiting the head, then streaming into a plan card), a glowing lime orb as the "solution" object.
3. Story: relatable "good story" with a twist, about 17-20 s, Ryan 0.95 voice, hook text in the first second, no logo before the last third. Metaphor objects make the idea visible (thought bubbles, battery gauge, plan card).
4. Marrow posts: Marrow arrives as the lime orb in the last third, then end card (logo tile, marrow.team, Free for teams). Fun posts: story first, then the smart ending card.
5. Never let the character clip into objects: he stands or moves in front of walls and poles with clear space, tables get a solid front panel, lying poses sit ON the mattress.
6. Camera far enough: portrait frame is narrow (half-width about 0.2 x distance). Tracking shots at camera z about 12-14, look-at offset +1.1 in x so he sits left of center and bubbles/cards fit on the right. Check a keyframe of every scene: nothing cropped at the left/right edge, no text over faces.
7. Text: Bricolage 800 top hook at y 270 (max 2 lines, one lime word), Inter 800 captions at y 1600, white with dark stroke, safe area y 250-1650.
8. Keep usage light: voice, TS= keyframes (5-6), one full render, mux, check 3-4 frames, post. Save the finished scene as a template.

## USE THE 3D CHARACTER-STORY STYLE FOR THE NEXT VIDEOS (Hassen, Dec 7 evening)
Hassen found a viral (15M views) 3D cartoon story (cozy lit rooms, one chunky cartoon character, relatable "you do X but forget Y" twist) and said: "Make sure to use this kinda animations for next video since it looks watchable." So from now on, make the NEXT videos (fun AND marrow) in this style: a 3D cartoon character in a few short, cozy, well-lit scenes, each scene = one prop-rich diorama, a relatable story with a twist, big Bricolage hook text on top, Inter word captions, same Ryan 0.95 voice.
- Working template: examples/styles/3d-character-story.html (+ .snd.py, .lines.txt). Copy it to a work dir, change lines/scenes/props. It has mkChar() (hoodie color, skin tone, moods, arms, talking mouth), room(), lights(), canvas-texture signs, per-scene camera moves, flash cuts.
- Rules learned: keep the character BEHIND furniture (z about -0.9) and give every desk/table a solid front panel so his body never clips through objects; camera x1.4/z x1.75 pull-back so props do not fill the screen; keep top text out of the way of props.
- Fun posts: relatable everyday moments (not office humor) ending with the smart Marrow card. Marrow posts: story first, Marrow only as the payoff in the last third.
- Reference post: "You never forget coffee, Wi-Fi, pizza... but the meeting" (id 17917553214512798). Check its watch time/skip rate on the 8:17 run and compare with the 3D scale videos.

## MARROW VIDEOS = RELATABLE 3D STORY + MARROW AT THE END (Hassen, Dec 8 5:56 AM; replaces the "3D scale" rule for Mix=marrow)
Hassen sent a 10 s ad with ~10M views (frames: examples/reference-relatable-story-ad.jpg) and said: "make actual content relatable and add Marrow at the end". Copy its STRUCTURE (never its brand, characters or exact scenes):
1. 0-3 s RELATABLE MOMENT: a cute low-poly 3D character (simple rounded body, big head, clothes in warm colors, soft lighting, real-looking room/street/office) in an everyday team moment people know: phone buzzes "Meeting in 5 min", group chat blowing up "wait who's doing the slides??", walking into a meeting late, the "I'll remember it" guy forgetting, 2 AM "what did we decide?" panic, the friend who never reads the notes.
2. 3-8 s MARROW INSIDE THE WORLD: the product appears as floating phone/laptop UI cards in the 3D scene (redraw Marrow's real UI in brand colors: plan card with owners and dates, "Marrow AI is listening" pill, "Sam: send the deck by Fri" note, "Link copied"). Never a slideshow of screenshots.
3. 8-11 s PAYOFF: the characters are fine now (high five, walk out together, everyone knows who does what).
4. LAST 2-3 s END CARD: Marrow logo, a bold 2-line headline in Bricolage 800 (black + lime word), a lime button ("Start a free meeting ->"), and a share line ("Send this to the friend who says 'I'll remember'"). marrow.team visible.
Captions: one short lowercase line at a time, centered low, thin italic serif-like style is OK here (white with soft shadow), e.g. "marrow fixes that." Voice optional but if used: the locked Earth voice, calm, 1 short line per beat. Total 10-16 s (short beats long). Soft music + small sound effects (notification ding, whoosh).
Truthful: only show what Marrow really does; label any example data as example if it could look real.

## TEXT MUST LOOK GOOD (Hassen, Dec 7 3:50 PM) - on-screen captions and titles
Hassen: "the text gotta look good too". Every video's on-screen text must look premium, like a top creator's Reels:
- Fonts: load them in the scene page with @font-face from ../fonts/: bricolage.woff2 (Bricolage Grotesque, weight 800, for titles, hooks and numbers) and inter.woff2 (Inter 700-800, for word captions). Never fall back to Arial/Times/system default. Caveat (cav.woff2) only for small handwritten accents.
- Captions: 2-4 words at a time, centered, Inter 800 at 64-76 px, white with a soft dark shadow (0 4px 18px rgba(0,0,0,.55)) or a 6 px dark stroke so they read on any background. The word being spoken turns lime #C6F432 (or pops in scale 1.0 -> 1.12 -> 1.0). Short lines, never a wall of text.
- Titles/hooks: Bricolage Grotesque 800, 110-160 px, tight letter-spacing (-0.03em), line-height 1.0, max 3 lines, one key word in lime. Animate in (slide up + fade or scale pop, 200-300 ms), never just appear.
- Numbers on counters (meters, km, tons): Bricolage 800 with tabular look, big, and a smaller unit label in Inter 600.
- Safe area: keep all text between y 250 and 1650 (captions may sit at ~1500-1650 when the scene needs the bottom), x 80-1000. Nothing hidden behind Instagram's buttons on the right/bottom.
- Spelling and grammar checked; numbers match the voiceover; no text overlapping other text.
- In the keyframe check, look at the text specifically: if anything is small, cramped, low-contrast or overlapping, fix it before the full render.

## HOOK FIRST, MARROW LAST (Hassen, Dec 7 3:43 PM) - applies to EVERY Marrow (business) video from now on
Data: 3D "how big / how deep / how high" videos keep viewers (29-39% skip in 3 s, 11-14 s watch); videos that open by pitching Marrow lose ~70% in 3 s (Claude+Marrow 71%, Meet Marrow 73-78%).
- Open business videos like the fun ones: a surprising question, number or 3D visual in the first second that has nothing to sell (e.g. "Your team forgets 50% of a meeting in an hour?" only if true and sourced, a 3D scene, a scale reveal).
- No logo, no product name, no app screen in the first 3 seconds. Build curiosity for 60-70% of the video.
- Bring Marrow in only in the last third as the payoff/answer, then end on marrow.team.
- Caption line 1 is the curiosity hook too, not the product name.

## STEP UP (Hassen + Claude, Dec 7; applies from the 12:17 run on) - read before every video
Why: 30-day IG summary = 7,146 views but only 17 followers (-5.6%). People watch, nobody follows. 3D scale videos hold best (9-13 s avg watch, skip ~0.38); pitch-style Marrow videos get ~100 views.
- SERIES: 3D scale videos are a numbered series "Scale #N" (Earth=#1, Ocean=#2, Altitude=#3, biggest animals=#4, next=#5...). Show "SCALE #N" small on screen in the first second; give every new one the next number.
- FOLLOW REASON: end card of every 3D scale video says (spoken + on screen) "Follow for Scale #N+1". Fun videos still keep the Marrow smart ending line, but put the follow line FIRST, then Marrow.
- CAPTION: add "Follow for the next one" as part of line 2 (still exactly 5 hashtags, no emojis).
- Business (Mix=marrow) posts: no more pure product videos. Wrap Marrow in a hook people like (relatable moment, curiosity, a scale/reveal) and keep the real product shown for only the last few seconds.
- TEST: every 4th fun post is a relatable-moment video (everyday human moments people know are true and send to a friend, e.g. grandma slips you money behind mom's back; the table all fighting to pay the bill; the friend who got rejected then tells the homies the opposite). Animated 2D or 3D, never filmed people, no brand names, end with marrow.team. Compare its watch time and skip rate with the 3D ones.
- Hassen replies to comments in the first hour (Claude can't). Mention in the morning report which video is getting comments.

## Account strategy (Hassen's rules, most important, latest: Dec 5 1 PM)
Hassen: "I don't want them office-like or types-like. Normal, good, watchable, actually engaging videos people like. 2 out of 4 about the business, the other 2 any content that's fun to watch, so people follow."
- Mix: alternate. 2 of every 4 posts are about the business (Marrow), 2 of 4 are fun posts on ANY topic. Rule: if the last post in POSTED.md has Mix=marrow, this one is Mix=fun; otherwise this one is Mix=marrow.
- Fun posts (Mix=fun): NOT office humor, NOT "types of people", NOT meeting jokes. Pick whatever is genuinely fun to watch for a broad audience: mind-blowing facts, "you've been doing this wrong" life hacks, satisfying/oddly-satisfying visuals, optical illusions, quick riddles/brain teasers with a reveal, "wait for it" twists, tiny mysteries/story-time with a payoff, science/space/history moments, before/after transformations, "rate this" or "can you spot it" challenges, motivation with a real story. No pitch during the video; end with the 2-3 s smart ending card (see "Fun videos: smart ending"). Caption asks a question or challenge people answer in comments.
- Business posts (Mix=marrow): about Marrow and building it. Still entertaining first: a real hook and story, then Marrow. Formats: a problem Marrow fixes told as a story, a feature reveal, "Marrow now works with Claude", building-a-startup moments, a quick demo with a twist. Audience: teams and people who work with others.
- Avoid: "5 types of...", "POV: your coworker...", "Meeting Crimes", generic office jokes (we already did these; they all look and feel the same).
- Judge success by watch time, shares and saves. A video only counts as good if people actually watch it to the end and like it.

## Hashtags and captions for reach (Hassen: "stronger hashtags so we get more views")
- Instagram now allows at most 5 hashtags per post (since Dec 2025). Use exactly 5, never more.
- Hashtag picks (Hassen, Dec 8): 2 broad-but-active tags people browse (#relatable #worklife), 2 niche audience tags (#startuplife #remotework #agencylife #smallbusinessowner #teamlead), 1 topic tag (#productivitytips #studytips #scienceisfun etc.). Never generic dead tags like #meetings #startup #teamwork alone. Also put plain keywords in the first caption line (Instagram search reads captions more than tags).
- Make them specific and relevant, not generic: no #fyp, #explorepage, #viral, #reels, #trending (they don't help reach). Mix: 1 broad topic tag (e.g. #productivity, #sciencefacts, #lifehacks), 2 mid-size niche tags that match the exact subject (e.g. #meetingtips, #brainteaser, #opticalillusion), 1-2 specific tags (e.g. #aitools, #claudeai, #startuplife).
- Instagram ranks by keywords too: put 2-3 plain search words in the first caption line and on screen in the first seconds (e.g. "AI meeting notes", "brain teaser", "life hack").
- Caption: line 1 = hook with keywords; line 2 = a question or challenge for comments; then the 5 hashtags. No emojis.

## Posting schedule
3 videos a day (Hassen, Dec 7 2:39 PM: "just do 3", after briefly trying 5): 8:17 AM, 12:17 PM, 8:17 PM Louisville time. Stats are pulled on the 8:17 AM run. Keep the half Marrow, half fun mix.

## NARRATION (Hassen, Dec 8): slow and coherent
Hassen: the voice talked too fast and the speech did not make sense; he wants good narration. Write a connected story in full sentences (not fragments), use Piper ryan with --length_scale 1.18 (slower), leave pauses between sentences, and make sure the narration alone tells the story. Check that each line fits its scene before rendering.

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
Hassen: "make sure it's not just space... 3D but nice and watchable stuff people will actually watch". Never two space videos in a row; rotate themes.
Hassen LOVED the ocean depth dive (Dec 6 lunch, "it really good"; "I want this style but different subject"): use it as the model for fun videos: a 3D journey with a live meter (depth/height/size counter), real objects for scale (diver, Burj Khalifa, Titanic, Everest), a big final reveal, and a question at the end. Ideas (verify every number):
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

## HASSEN'S FAVORITE STYLE (Dec 8): STICKMAN DUO, use this by default
Hassen: "This style is so much better." Default for ALL posts now (Marrow and fun), replacing 3D and kinetic-text unless he asks otherwise.
- Format (inspired by @neuronvisuals, but ALWAYS our own original scene, never a copy of theirs): dark room (#08080A), two hanging lamps with soft light cones, two white stickmen (thick round strokes, filled head) standing behind one table, small spaced caps labels over each (e.g. NO PLAN vs CLEAR PLAN, IN HIS HEAD vs WRITTEN DOWN), a one-line deep-meaning quote at the top (lime on the key words; credit the author in small grey text if it's a real quote), a counter on the table front (#1 vs #11) with a small label (TASKS DONE, IDEAS KEPT), music only (no voice), soft sound on each action, 14-17 s, last ~2.5 s = dark end card with Marrow logo, one short line and marrow.team. @marrow.team watermark small bottom right.
- DIFFERENT BACKGROUND COLOR EVERY VIDEO (Hassen, Dec 8: "make sure it different colors background so it doesn't look same video"). Check the last 3 rows of POSTED.md and pick a color not used by them. Keep it dark and rich so the white stickmen and lamps still glow: deep navy #0B1530, deep forest #0C1F17, deep plum #1E0F2B, deep wine #2A0E14, deep teal #0A2427, deep brown #22160E, deep indigo #161236, charcoal blue #141A22 (the two Dec 8 posts were near-black #08080A). Match the table/floor tone to the background, and note the color in POSTED.md.
- Templates: examples/styles/stickman-duo.html (No plan vs Clear plan) and examples/styles/stickman-duo-ideas.html (ideas jar); music: examples/styles/stickman-duo-music.py. Render with Playwright render(t) at 30 fps, JPEG frames piped to ffmpeg.
- The left character shows the common mistake, the right one shows the better habit; the lesson works for life in general and quietly ties to meetings/plans/teams. Marrow only on the end card.
- Captions: line 1 = the quote/lesson, line 2 = a reflective question, short Marrow line, 5 hashtags like #mindset #selfimprovement #productivitytips #startuplife plus one topic tag.

## TEST Dec 8-9: text + graph reels vs 3D (Hassen's call)
Tonight's Marrow reels are the new kinetic-text + graph style: 'Who was supposed to send that?' (18213519973372433) and 'Stop taking notes in meetings' (18157904461561158), plus 'forgetting curve' if it went up. Hassen: "We going to see tmw morning the videos views, if not we going back to 3D."
On the Dec 9 8:17 AM run, BEFORE making the video: pull views, skip rate and avg watch for these posts and compare with the 3D videos (Earth is tiny 1,309; biggest animals 1,186) and past Marrow posts (26-125 views).
- If the text+graph reels clearly beat past Marrow posts (about 200+ views or skip rate under 0.5): keep this style for Marrow posts. Ready-made files to post next, one per Marrow slot: v/where-meetings-go.mp4, v/five-versions.mp4 (captions in POSTED notes below), then make new ones in the same style (k3 engine: kinetic text + graph, Ryan 0.95 voice, calm beat).
- If not: go back to 3D for every post (Marrow posts = 3D relatable story with Marrow at the end).
Write the result in one line in POSTED.md.
Captions: where-meetings-go: "Where do your meetings actually go? Lots of talking, fewer decisions, even less written down, and barely anything done. Marrow catches the decisions, owners and deadlines so nothing falls off. Which bar is your team stuck on?" #relatable #worklife #smallbusinessowner #teamlead #productivitytips. five-versions: "Five people, one meeting, five different versions of what you agreed on. Sound familiar? Marrow gives your team one version: decisions, owners and deadlines in one place. Tag the coworker who always remembers it differently." #relatable #worklife #startuplife #remotework #productivitytips

## Planned posts (Hassen approved; make EXACTLY these on their date/slot, overriding the fun/marrow alternation)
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
Last checked 2026-12-08 ~13 UTC (Windsor cache ~2 h old; Dec 8 posts not yet in data): same picture. Scale videos (biggest animals 1,186 / skip 0.33, how far in 1 s 576 / 0.31 / 13.5 s watch) beat every Marrow post (26-125 views, skip 0.47-0.83). Latest Dec 7 view: night run 118, charge-up 213, coffee/Wi-Fi 125.
- Dec 7: biggest animals 1,186 views skip 0.33 watch 11.4 s; how far in 1 s 576 views skip 0.31 watch 13.5 s; altitude 164; relatable coffee/Wi-Fi 125 skip 0.51; night run 118 skip 0.62; charge-up 213 skip 0.43; 'plan' product 26 skip 0.83. Fun 3D scale still wins; Marrow-first posts lose.
Older:
- Best views: "Which one are you? Send this to your group chat" (types-of-people): 1,436 views, 56 shares, 3 saves, 32 likes, skip 0.45, avg watch 9.3 s. Still the only post with real shares.
- "Earth is tiny" 3D space (fun): 1,309 views, skip 0.38, avg watch 9.5 s (longest watch time of any post), 8 likes, 0 shares. 3D scale reveals hold people.
- Dominoes ASMR "wait for the end": 1,185 views, skip 0.33 (lowest), avg watch 6.7 s, 0 shares/saves.
- Corporate humor "Some meetings just act like they're moving you forward": 667 views, skip 0.36, 0 shares.
- "Marrow now works with Claude" (desktop-ui business): 39 views so far, skip 0.63, avg watch 3.8 s. Business posts opening on a screen/problem still get skipped; lead with motion and a big visual.
- 2026-12-05 sticker-style posts stalled at ~110-120 views, skip 0.49-0.59. "Meet Marrow" / "Link in bio": 11-82 views, skip 0.53-0.78.
- Ocean dive 3D (fun): 698 views, skip 0.38, avg watch 12.9 s (best watch time yet). Earth 3D 1,320 views. Where-did-that-decision-go 3D business: 98 views, skip 0.48. Claude desktop-ui: 56 views, skip 0.64.
- Takeaway: 3D visual hooks win on watch time and skip rate (Earth 0.38, dominoes 0.33); shares only come from "send this to someone" content. Business posts need the 3D/visual hook before any product.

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

## Naming rule (Hassen, Dec 7)
Never put other brand names (e.g. Miro) in video titles or hooks; use "Claude + Marrow" style framing.
