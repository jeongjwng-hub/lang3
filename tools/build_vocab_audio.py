#!/usr/bin/env python3
"""data/vocab-ja.json 으로 어휘 발음·예문·활용 낭독 클립을 만듭니다.

audio/vocab/ja/<단어id>.m4a      단어 발음
audio/vocab/ja/<단어id>-1.m4a    예문 1   (-2 도 마찬가지)
audio/vocab/ja/<단어id>-f.m4a    활용형을 차례로 읽어 주는 낭독 (동사·형용사만)
이미 만든 클립은 내용이 같으면 건너뜁니다.   사용법: python3 tools/build_vocab_audio.py
"""
import json, os, re, sys
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_audio as ba

ROOT = ba.ROOT
OUT = os.path.join(ROOT, "audio", "vocab", "ja")
SEG = re.compile(r"\{([^|}]+)\|([^}]+)\}")
plain = lambda s: SEG.sub(r"\1", s).replace("**", "")
kana = lambda s: SEG.sub(r"\2", s).replace("**", "")

CHANT = {"v": ["dict", "masu", "nai", "te", "ta", "tai", "pot", "vol", "ba", "pass", "caus"],
         "i": ["dict", "neg", "past", "pastneg", "te", "adv", "ba"],
         "na": ["dict", "attr", "neg", "past", "pastneg", "te", "adv", "ba"]}


def one(job):
    name, lang_text, key = job
    out = os.path.join(OUT, name + ".m4a")
    ba.build(out, f"{ba.ENGINE}|ja|{key}",
             lambda: ba.silence(0.15) + ba.speak("ja", lang_text) + ba.silence(0.3))
    return name


def chant_job(w):
    grp = "v" if w["pos"].startswith("v") else w["pos"]
    forms = w.get("forms")
    if not forms:
        return None
    keys = [k for k in CHANT[grp] if k in forms]
    parts, seen = [], set()
    for k in keys:
        t = kana(forms[k])
        if t not in seen:  # 가능형=수동형처럼 같은 글자는 한 번만
            seen.add(t); parts.append(t)
    text = "。".join(parts) + "。"
    return (w["id"] + "-f", text, text)


def main():
    data = json.load(open(os.path.join(ROOT, "data", "vocab-ja.json"), encoding="utf-8"))
    jobs = []
    for p in data["packs"]:
        for w in p["words"]:
            t = plain(w["w"])
            jobs.append((w["id"], t, t))
            for i, e in enumerate(w["ex"], 1):
                t = plain(e["ja"])
                jobs.append((f"{w['id']}-{i}", t, t))
            c = chant_job(w)
            if c:
                jobs.append(c)
    done = 0
    with ThreadPoolExecutor(max_workers=4) as ex:
        for name in ex.map(one, jobs):
            done += 1
            if done % 25 == 0 or done == len(jobs):
                print(f"{done}/{len(jobs)}", flush=True)
    clips = sorted(f"audio/vocab/ja/{n}.m4a" for n, _, _ in jobs)
    json.dump({"clips": clips}, open(os.path.join(ROOT, "audio", "vocab", "manifest.json"), "w"), indent=0)
    print("완료:", len(clips), "클립")


if __name__ == "__main__":
    main()
