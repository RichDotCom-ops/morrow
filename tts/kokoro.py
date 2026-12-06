import sherpa_onnx, sys, wave, numpy as np
d='kokoro-en-v0_19/'
cfg=sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(model=d+'model.onnx',voices=d+'voices.bin',tokens=d+'tokens.txt',data_dir=d+'espeak-ng-data'),num_threads=4))
tts=sherpa_onnx.OfflineTts(cfg)
text=sys.argv[1]; sid=int(sys.argv[2]); out=sys.argv[3]; sp=float(sys.argv[4]) if len(sys.argv)>4 else 1.0
a=tts.generate(text,sid=sid,speed=sp); w=wave.open(out,"wb");w.setnchannels(1);w.setsampwidth(2);w.setframerate(a.sample_rate);w.writeframes((np.clip(np.array(a.samples),-1,1)*32767).astype("<i2").tobytes());w.close(); print(out,a.sample_rate,len(a.samples)/a.sample_rate)
