# Marrow daily carousel kit
Slides are 1080x1350 (4:5). `from kit import *` gives:
- `bg()` soft white-to-mint gradient canvas (float32 HxWx3, BGR)
- `paste(canvas, plain|lap, cx, cy, scale, angle)` the green furry Marrow character (plain, or holding a laptop). Peek it from an edge, hang it from the top (angle 180), or sit it at the bottom.
- `card(canvas, A+'chat.png'|'plan_c.png'|'ask.png'|'doc_c.png'|'canvas_c.png', cx, cy, width)` real product screenshots as rounded cards
- `finish(canvas, items, 'out.png')` draws text. items: ('h'|'b', text, x, y, size, color, 'l'|'c'). 'h' = Bricolage bold headline (INK), 'b' = Geist body (GREY). LIME accent.
- `logo_png(size)` the Marrow logo as BGRA for paste()
- `save_jpg(img, path)` Instagram needs JPEG
Style: lots of white space, headline 70-80px top-left, character always somewhere, last slide has logo + "marrow.team".
