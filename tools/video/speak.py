# Turns sentences into speech with Kokoro, a free voice that runs on this Mac. Reads [{voice, lang, speed, text, file}] from standard input.
import json, sys, os, numpy as np, soundfile as sf, onnxruntime as ort
from kokoro_onnx import Kokoro
base = os.environ['GN_VOICE']; jobs = json.load(sys.stdin)
o = ort.SessionOptions(); o.intra_op_num_threads = 4  # leave the rest of the Mac free
k = Kokoro.from_session(ort.InferenceSession(f'{base}/kokoro-v1.0.int8.onnx', o, providers=['CPUExecutionProvider']), f'{base}/voices-v1.0.bin')
for j in jobs:
    a, sr = k.create(j['text'], voice=j['voice'], speed=j['speed'], lang=j['lang'])
    loud = np.where(np.abs(a) > 0.012)[0]
    if len(loud): a = a[max(0, loud[0] - int(sr * .03)): loud[-1] + int(sr * .09)]
    a = a / max(1e-6, np.sqrt(np.mean(a ** 2))) * 0.085; m = np.abs(a).max()
    if m > .97: a = a * .97 / m
    sf.write(j['file'], a, sr)
