from kokoro_onnx import Kokoro
import soundfile as sf
k=Kokoro('models/kokoro-v1.0.int8.onnx','models/voices-v1.0.bin')
L=["In 1971, a seventeen-year-old girl fell two miles from the sky.",
"Still strapped to her seat. Into the Amazon.",
"She woke up alone. No map. One shoe.",
"Then she remembered one thing her dad told her.",
"Find water. Follow it. It leads to people.",
"So for eleven days, she walked.",
"And on day eleven, she found people.",
"One thing she remembered saved her life.",
"Marrow remembers what your team can't afford to forget."]
for i,t in enumerate(L):
    a,sr=k.create(t,voice='af_heart',speed=0.98,lang='en-us');sf.write(f'tts/j{i}.wav',a,sr);print(i,round(len(a)/sr,2),sr)
