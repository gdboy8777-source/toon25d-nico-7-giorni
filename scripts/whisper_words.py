import sys, json
from faster_whisper import WhisperModel
src, out = sys.argv[1], sys.argv[2]
m = WhisperModel("medium", device="cpu", compute_type="int8")
segs, info = m.transcribe(src, language="it", word_timestamps=True, beam_size=5, vad_filter=False,
    initial_prompt="Nico, Sofia, Leo, Lorenzo, Matteo, liceo, Instagram. Venerdì sera, ti restano sette minuti.")
words = []
for s in segs:
    for w in (s.words or []):
        words.append({"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)})
    print(round(s.end, 1), s.text, flush=True)
json.dump({"duration": info.duration, "words": words}, open(out, "w"), ensure_ascii=False)
print(len(words), "words")
