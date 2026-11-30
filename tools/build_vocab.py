#!/usr/bin/env python3
"""tools/vocab_src/ 의 일본어 어휘 원고 → data/vocab-ja.json

- 활용형·오답 보기·규칙 설명은 conj.py 가 자동으로 만들어요.
- 예문 속 **표시한 부분**이 그 단어의 활용형과 정확히 같은지, 한자마다 루비가 달렸는지 검사해요.
사용법: python3 tools/build_vocab.py
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools", "vocab_src"))
import conj
from conj import SEG, plain, kana
import t1, t2, t3a, t3b, t4

PACKS = t1.PACKS + t2.PACKS + t3a.PACKS + t3b.PACKS + t4.PACKS
CJK = re.compile(r"[一-鿿々]")
HIRA = re.compile(r"^[ぁ-ゖー]+$")
MARK = re.compile(r"\*\*(.+?)\*\*")
errors = []


def err(m):
    errors.append(m)
    print("✗", m)


def check_ruby(s, where):
    outside = SEG.sub("", s).replace("**", "")
    if CJK.search(outside):
        err(f"{where}: 루비 없는 한자 → {outside}")
    for k, r in SEG.findall(s):
        if not all(CJK.match(c) for c in k):
            err(f"{where}: 루비 밑글자가 한자가 아님 {k}")
        if not HIRA.match(r):
            err(f"{where}: 읽기가 히라가나가 아님 {r}")


POS_LABEL = {"v1": "동사 · 1그룹(5단)", "v2": "동사 · 2그룹(1단)", "v3": "동사 · 3그룹(불규칙)", "i": "い형용사", "na": "な형용사", "n": "명사", "adv": "부사"}
LABELS = {
    "v": {"dict": ["사전형", "~하다"], "masu": ["ます형", "~합니다"], "masen": ["ません", "~하지 않습니다"], "mashita": ["ました", "~했습니다"],
          "nai": ["ない형", "~하지 않다"], "nakatta": ["なかった", "~하지 않았다"], "te": ["て형", "~하고 / ~해 주세요"], "ta": ["た형", "~했다"],
          "tara": ["たら", "~하면 / ~했더니"], "tai": ["たい형", "~하고 싶다"], "pot": ["가능형", "~할 수 있다"], "vol": ["의지형", "~하자 / ~해야지"],
          "ba": ["ば형", "~하면 (조건)"], "pass": ["수동형", "~당하다 / ~받다"], "caus": ["사역형", "~하게 하다"]},
    "i": {"dict": ["기본형", "~하다"], "pol": ["です", "~해요"], "neg": ["부정", "~하지 않다"], "negpol": ["부정(정중)", "~하지 않아요"],
          "past": ["과거", "~했다"], "pastpol": ["과거(정중)", "~했어요"], "pastneg": ["과거 부정", "~하지 않았다"], "te": ["て형", "~하고 / ~해서"],
          "adv": ["부사형", "~하게"], "ba": ["ば형", "~하면"], "tara": ["たら", "~하면 / ~했더니"]},
    "na": {"dict": ["기본형(だ)", "~이다"], "pol": ["です", "~예요"], "neg": ["부정", "~하지 않다"], "negpol": ["부정(정중)", "~하지 않아요"],
           "past": ["과거", "~했다"], "pastpol": ["과거(정중)", "~했어요"], "pastneg": ["과거 부정", "~하지 않았다"], "te": ["て형", "~하고 / ~해서"],
           "adv": ["부사형(に)", "~하게"], "attr": ["명사 수식(な)", "~한 + 명사"], "ba": ["ば형(なら)", "~하다면"], "tara": ["たら", "~하면 / ~했더니"]},
}
TABLE = {
    "v": [["기본", ["dict"]], ["ます형", ["masu", "masen", "mashita"]], ["ない형", ["nai", "nakatta"]], ["て형 · た형", ["te", "ta", "tara"]],
          ["하고 싶다", ["tai"]], ["가능 · 의지", ["pot", "vol"]], ["조건", ["ba"]], ["수동 · 사역", ["pass", "caus"]]],
    "i": [["기본", ["dict", "pol"]], ["부정", ["neg", "negpol"]], ["과거", ["past", "pastpol", "pastneg"]], ["연결 · 부사", ["te", "adv"]], ["조건", ["ba", "tara"]]],
    "na": [["기본", ["dict", "pol"]], ["명사 수식 · 부사", ["attr", "adv"]], ["부정", ["neg", "negpol"]], ["과거", ["past", "pastpol", "pastneg"]],
           ["て형", ["te"]], ["조건", ["ba", "tara"]]],
}
TIERS = {1: ["기초 다지기", "학원에서 배웠을 법한 기본 단어를 정확하게 · 활용 연습 중심"],
         2: ["일상 확장", "여행·친구와의 대화에서 바로 쓰는 단어"],
         3: ["한 단계 위", "표현이 훨씬 풍부해지는 N3 단어"]}
GROUP = lambda pos: "v" if pos.startswith("v") else pos


def build_word(pid, n, sp, tier):
    w = sp["w"]
    wid = f"{pid}-{n:02d}"
    check_ruby(w, wid)
    pos = sp["pos"]
    forms = conj.forms_of(w, pos, sp["lim"], sp["yoi"])
    word = {"id": wid, "w": w, "kana": kana(w), "pos": pos, "tier": tier, "ko": sp["ko"], "note": sp["note"]}
    if forms:
        word["forms"] = forms
        word["drill"] = conj.drill_forms(pos, forms)
        word["wrong"] = conj.wrong_forms(w, pos, forms, sp["yoi"])
        ov = conj.rule_override(w, pos, forms, sp["yoi"])
        if ov:
            word["rule"] = ov
        for k in word["drill"]:
            if not word["wrong"].get(k):
                err(f"{wid} {w}: '{k}' 오답 보기가 없어요")
    if len(sp["ex"]) != 2:
        err(f"{wid} {w}: 예문이 2개가 아니에요")
    exs = []
    for j, e in enumerate(sp["ex"], 1):
        ja, ko = e[0], e[1]
        explicit = e[2] if len(e) > 2 else None
        check_ruby(ja, f"{wid}-예문{j}")
        marks = MARK.findall(ja)
        if len(marks) != 1:
            err(f"{wid}-예문{j}: **표시**가 정확히 1개여야 해요 ({len(marks)}개)")
            continue
        m = marks[0]
        form = None
        if forms:
            keys = [k for k, v in forms.items() if v == m]
            if explicit:
                if explicit not in keys:
                    err(f"{wid}-예문{j}: '{m}' 은(는) {explicit} 형이 아니에요 → 가능한 형 {keys}")
                form = explicit
            elif len(keys) == 1:
                form = keys[0]
            elif not keys:
                err(f"{wid}-예문{j}: 표시 '{m}' 이(가) {w} 의 어떤 활용형과도 달라요 (활용형: {plain(' / '.join(forms.values()))})")
            else:
                err(f"{wid}-예문{j}: 표시 '{m}' 의 형태가 여러 개({keys}) → 세 번째 칸에 형을 적어 주세요")
        elif m != w:
            err(f"{wid}-예문{j}: 표시 '{m}' 이(가) 단어 {w} 와 달라요")
        exs.append({"ja": ja, "ko": ko, "form": form})
    word["ex"] = exs
    if not sp["ko"] or not sp["note"]:
        err(f"{wid}: 뜻/설명이 비었어요")
    return word


DEMO = [  # 활용 규칙 페이지용 대표 단어 (단어장과 무관)
    ("v1", "{買|か}う", "사다"), ("v1", "{書|か}く", "쓰다"), ("v1", "{泳|およ}ぐ", "헤엄치다"), ("v1", "{話|はな}す", "말하다"),
    ("v1", "{待|ま}つ", "기다리다"), ("v1", "{死|し}ぬ", "죽다"), ("v1", "{遊|あそ}ぶ", "놀다"), ("v1", "{読|よ}む", "읽다"), ("v1", "{乗|の}る", "타다"),
    ("v2", "{食|た}べる", "먹다"), ("v2", "{見|み}る", "보다"), ("v3", "する", "하다"), ("v3", "{来|く}る", "오다"),
    ("i", "{高|たか}い", "높다 · 비싸다"), ("i", "いい", "좋다"), ("na", "{静|しず}か", "조용하다"),
]


def main():
    packs = []
    seen = set()
    for p in PACKS:
        if p["id"] in seen:
            err(f"팩 id 중복 {p['id']}")
        seen.add(p["id"])
        words = [build_word(p["id"], n, sp, p["tier"]) for n, sp in enumerate(p["words"], 1)]
        pk = {"id": p["id"], "tier": p["tier"], "emoji": p["emoji"], "title": p["title"], "desc": p["desc"], "themes": p["themes"], "words": words}
        if p.get("custom"):
            pk["custom"] = True
        packs.append(pk)
    demo = []
    for pos, w, ko in DEMO:
        yoi = plain(w) == "いい"
        f = conj.forms_of(w, pos, False, yoi)
        demo.append({"w": w, "ko": ko, "pos": pos, "forms": f})
    allw = [w for p in packs for w in p["words"]]
    ids = [w["id"] for w in allw]
    if len(ids) != len(set(ids)):
        err("단어 id 중복")
    plains = {}
    for w in allw:
        plains.setdefault(plain(w["w"]), []).append(w["id"])
    for k, v in plains.items():
        if len(v) > 1:
            print("△ 같은 단어가 여러 팩에 있어요:", k, v)
    data = {"lang": "ja", "tiers": {str(k): v for k, v in TIERS.items()}, "pos": POS_LABEL, "labels": LABELS, "table": TABLE,
            "rules": conj.rule_table(), "demo": demo, "packs": packs}
    out = os.path.join(ROOT, "data", "vocab-ja.json")
    if errors:
        print(f"\n문제 {len(errors)}개 — 파일을 쓰지 않았어요.")
        sys.exit(1)
    json.dump(data, open(out, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    by = {}
    for w in allw:
        by[w["pos"]] = by.get(w["pos"], 0) + 1
    print(f"팩 {len(packs)}개, 단어 {len(allw)}개 {by}, 예문 {sum(len(w['ex']) for w in allw)}개 → {out} ({os.path.getsize(out) // 1024}KB)")


if __name__ == "__main__":
    main()
