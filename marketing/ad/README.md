# Marrow motion-graphic ad kit
Reference: `film_ref.py` + `audio_ref.py` made the Marrow launch film (fast kinetic type, real product screenshots in `shots/`, cuts, whooshes, music). Fonts used: Bricolage Grotesque (headline) and Geist (body) – install from ../carousel/fonts to ~/.fonts. Lime #C6F432, ink #0B0B0C.
The waving green Marrow character end overlay is in ../video/endo/ (81 RGBA frames, 720x1280 – scale x1.5 for 1080x1920) and character stills are in ../carousel/assets/char_*.png.
Female voice: Kokoro af_heart, see ../video/README.md for model download and ../video/tts_j.py.
Run: `python3 film_ref.py out.mp4` (rawvideo -> ffmpeg), `python3 audio_ref.py` -> final.wav, then mux.
