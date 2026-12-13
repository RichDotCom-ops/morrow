# Marrow glass-figure story video kit

Reference video: `v/girl-fell-two-miles-glass.mp4` (made from these exact files). Each new video = copy the `_j` files to a new letter, change the story, scenes, camera and captions.

## Setup (fresh machine)
```
cd marketing/video
npm i three@0.170.0
pip install kokoro-onnx soundfile scipy opencv-python-headless cairocffi playwright --break-system-packages
mkdir -p models tts ~/.fonts && cp fonts/*.ttf ~/.fonts/ && fc-cache -f
curl -L -o models/kokoro-v1.0.int8.onnx https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.int8.onnx
curl -L -o models/voices-v1.0.bin https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
(nohup python3 -m http.server 8111 >/dev/null 2>&1 &)   # serve this folder
```
Chrome: `/usr/bin/google-chrome` with swiftshader args (see frames_j.py).

## Pipeline
1. `tts_j.py` – female voice (Kokoro `af_heart`), one wav per line → prints durations. Last line is the Marrow line.
2. `scene_j.html` – Three.js scene, `window.renderAt(t)`. Posable glass figure (`makeRig`, `pose`, `walk`, `lerpPose`): sit, stand, walk, lie down, point. Sets are groups toggled by time (sky / jungle here). Build a NEW place each time (city street, rooftop, ocean, desert, snow, hospital, etc.) and have the figure DO something (walk, run, climb, fall, swim, reach) – never just sitting at a table.
3. `shotj.py t1 t2 ...` – renders stills to /tmp to check framing (portrait is narrow: keep the figure centered, ~4 m camera distance for a standing figure).
4. `frames_j.py` – renders all 3D frames (set DUR = end of 3D part).
5. `comp_j.py out.mp4` – captions (word-by-word, KEY words highlighted yellow), hook title + yellow pill at top, @marrow.team watermark, flashes, optional counter badge, then the Marrow end card (logo, marrow.team, tagline) with the waving green Marrow character (`endo/` frames). Set VO lines/timings, KEY, END, DUR. `comp_j.py /tmp/x.png 12.3` renders one frame to check.
6. `aud_j.py j` – music + whooshes/dings + voice at the VO start times → `final_j.wav`.
7. `ffmpeg -i v.mp4 -i final_j.wav -c:v copy -c:a aac -b:a 192k -shortest out.mp4`
