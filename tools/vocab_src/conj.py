"""일본어 활용 엔진.

사전형(루비 표기: {漢字|よみ}) 을 받아 각 활용형(루비 표기)을 만들어 줍니다.
앱의 활용표·활용 퀴즈·예문 빈칸이 전부 여기서 나온 값을 쓰기 때문에,
사람이 하나하나 쓰다가 생기는 오타가 없어요.
"""
import re

SEG = re.compile(r"\{([^|}]+)\|([^}]+)\}")


def plain(s):
    return SEG.sub(r"\1", s)


def kana(s):
    return SEG.sub(r"\2", s)


# 1그룹(5단) 끝글자 → (あ단, い단, え단, お단, て, た)
GODAN = {
    "う": ("わ", "い", "え", "お", "って", "った"),
    "く": ("か", "き", "け", "こ", "いて", "いた"),
    "ぐ": ("が", "ぎ", "げ", "ご", "いで", "いだ"),
    "す": ("さ", "し", "せ", "そ", "して", "した"),
    "つ": ("た", "ち", "て", "と", "って", "った"),
    "ぬ": ("な", "に", "ね", "の", "んで", "んだ"),
    "ぶ": ("ば", "び", "べ", "ぼ", "んで", "んだ"),
    "む": ("ま", "み", "め", "も", "んで", "んだ"),
    "る": ("ら", "り", "れ", "ろ", "って", "った"),
}

VERB_ALL = ["dict", "masu", "masen", "mashita", "nai", "nakatta", "te", "ta", "tara", "tai", "pot", "vol", "ba", "pass", "caus"]
VERB_LIM = ["dict", "masu", "masen", "mashita", "nai", "nakatta", "te", "ta", "tara", "ba"]
I_ALL = ["dict", "pol", "neg", "negpol", "past", "pastpol", "pastneg", "te", "adv", "ba", "tara"]
NA_ALL = ["dict", "pol", "neg", "negpol", "past", "pastpol", "pastneg", "te", "adv", "attr", "ba", "tara"]
NOT_DRILLED = {"dict", "pol"}

# ---------------------------------------------------------------- 동사 활용


def v1(w):
    s, e = w[:-1], w[-1]
    a, i, ee, o, te, ta = GODAN[e]
    if kana(w) == "いく":  # 行く: て·た 형만 예외
        te, ta = "って", "った"
    f = {"dict": w, "masu": s + i + "ます", "masen": s + i + "ません", "mashita": s + i + "ました",
         "nai": s + a + "ない", "nakatta": s + a + "なかった", "te": s + te, "ta": s + ta, "tara": s + ta + "ら",
         "tai": s + i + "たい", "pot": s + ee + "る", "vol": s + o + "う", "ba": s + ee + "ば",
         "pass": s + a + "れる", "caus": s + a + "せる"}
    if kana(w) == "ある":  # ある: 부정은 あらない가 아니라 ない
        f["nai"], f["nakatta"] = "ない", "なかった"
    return f


def v2(w):
    s = w[:-1]
    return {"dict": w, "masu": s + "ます", "masen": s + "ません", "mashita": s + "ました",
            "nai": s + "ない", "nakatta": s + "なかった", "te": s + "て", "ta": s + "た", "tara": s + "たら",
            "tai": s + "たい", "pot": s + "られる", "vol": s + "よう", "ba": s + "れば",
            "pass": s + "られる", "caus": s + "させる"}


def _kuru(r, rest):
    return "{来|%s}%s" % (r, rest)


def v3(w):
    if w.endswith("する"):
        s = w[:-2]
        return {"dict": w, "masu": s + "します", "masen": s + "しません", "mashita": s + "しました",
                "nai": s + "しない", "nakatta": s + "しなかった", "te": s + "して", "ta": s + "した", "tara": s + "したら",
                "tai": s + "したい", "pot": s + "できる", "vol": s + "しよう", "ba": s + "すれば",
                "pass": s + "される", "caus": s + "させる"}
    if w == "{来|く}る":
        return {"dict": w, "masu": _kuru("き", "ます"), "masen": _kuru("き", "ません"), "mashita": _kuru("き", "ました"),
                "nai": _kuru("こ", "ない"), "nakatta": _kuru("こ", "なかった"), "te": _kuru("き", "て"), "ta": _kuru("き", "た"),
                "tara": _kuru("き", "たら"), "tai": _kuru("き", "たい"), "pot": _kuru("こ", "られる"), "vol": _kuru("こ", "よう"),
                "ba": _kuru("く", "れば"), "pass": _kuru("こ", "られる"), "caus": _kuru("こ", "させる")}
    raise ValueError(f"3그룹 동사를 모르겠어요: {w}")


# ---------------------------------------------------------------- 형용사 활용


def adj_i(w, yoi=False):
    s = (w[:-2] + "よ") if yoi else w[:-1]  # いい → よ (よくない, よかった …)
    return {"dict": w, "pol": w + "です", "neg": s + "くない", "negpol": s + "くないです", "past": s + "かった",
            "pastpol": s + "かったです", "pastneg": s + "くなかった", "te": s + "くて", "adv": s + "く",
            "ba": s + "ければ", "tara": s + "かったら"}


def adj_na(w):
    return {"dict": w + "だ", "pol": w + "です", "neg": w + "じゃない", "negpol": w + "じゃないです",
            "past": w + "だった", "pastpol": w + "でした", "pastneg": w + "じゃなかった", "te": w + "で",
            "adv": w + "に", "attr": w + "な", "ba": w + "なら", "tara": w + "だったら"}


def forms_of(w, pos, lim=False, yoi=False):
    if pos == "v1":
        f = v1(w)
    elif pos == "v2":
        f = v2(w)
    elif pos == "v3":
        f = v3(w)
    elif pos == "i":
        f = adj_i(w, yoi)
    elif pos == "na":
        f = adj_na(w)
    else:
        return {}
    if lim and pos.startswith("v"):
        f = {k: f[k] for k in VERB_LIM}
    return f


def drill_forms(pos, forms):
    return [k for k in forms if k not in NOT_DRILLED]


# ---------------------------------------------------------------- 흔한 실수(오답 보기)


def _dedupe(xs, correct):
    out = []
    for x in xs:
        if x != correct and x not in out:
            out.append(x)
    return out


def wrong_forms(w, pos, forms, yoi=False):
    """각 활용형마다 학습자가 자주 하는 틀린 형태를 만들어요."""
    M = {}
    if pos == "v1":
        s, e = w[:-1], w[-1]
        a, i, ee, o, te, ta = GODAN[e]
        cur_te = forms["te"][len(s):]
        pool = [p for p in ("って", "んで", "いて", "いで") if p != cur_te]
        if e not in "くぐ":
            pool = [p for p in pool if p != "いで"]
        te_w = [s + p for p in pool] + [s + "て"]
        ta_w = [x[:-1] + ("だ" if x.endswith("で") else "た") for x in te_w]
        M = {"masu": [s + a + "ます", s + o + "ます", w + "ます"],
             "masen": [s + a + "ません", s + o + "ません", w + "ません"],
             "mashita": [s + a + "ました", s + o + "ました", w + "ました"],
             "nai": [s + i + "ない", s + o + "ない", w + "ない"],
             "nakatta": [s + i + "なかった", s + o + "なかった", w + "なかった"],
             "te": te_w, "ta": ta_w, "tara": [x + "ら" for x in ta_w],
             "tai": [s + a + "たい", s + ee + "たい", w + "たい"],
             "pot": [s + a + "れる", s + "られる", s + i + "れる"],
             "vol": [s + "よう", s + a + "う", s + ee + "う"],
             "ba": [s + i + "ば", s + a + "ば", w + "ば"],
             "pass": [s + a + "せる", s + a + "られる", s + i + "れる"],
             "caus": [s + a + "れる", s + a + "させる", s + i + "せる"]}
        if kana(w) == "ある":
            M["nai"] = [s + a + "ない", s + i + "ない"]
            M["nakatta"] = [s + a + "なかった", s + i + "なかった"]
    elif pos == "v2":
        s = w[:-1]
        te_w = [s + "って", s + "んで"]
        ta_w = [s + "った", s + "んだ"]
        M = {"masu": [s + "ります", w + "ます"], "masen": [s + "りません", w + "ません"], "mashita": [s + "りました", w + "ました"],
             "nai": [s + "らない", w + "ない"], "nakatta": [s + "らなかった", w + "なかった"],
             "te": te_w, "ta": ta_w, "tara": [x + "ら" for x in ta_w],
             "tai": [s + "りたい", w + "たい"],
             "pot": [s + "える", w + "れる"], "vol": [s + "ろう", s + "おう", w + "よう"],
             "ba": [s + "ば", w + "ば"],
             "pass": [s + "させる", w + "られる", s + "えられる"],
             "caus": [s + "られる", s + "せる", w + "させる"]}
    elif pos == "v3" and w.endswith("する"):
        s = w[:-2]
        M = {"masu": [s + "すます", s + "しります"], "masen": [s + "すません", s + "しりません"], "mashita": [s + "すました", s + "しりました"],
             "nai": [s + "すない", s + "しらない"], "nakatta": [s + "すなかった", s + "しらなかった"],
             "te": [s + "すて", s + "しって"], "ta": [s + "すた", s + "しった"], "tara": [s + "すたら", s + "しったら"],
             "tai": [s + "すたい", s + "しりたい"], "pot": [s + "しれる", s + "すれる", s + "される"],
             "vol": [s + "しろう", s + "すよう"], "ba": [s + "しれば", s + "すば"],
             "pass": [s + "しられる", s + "すれる", s + "させる"], "caus": [s + "しさせる", s + "すせる", s + "される"]}
    elif pos == "v3":  # 来る
        K = _kuru
        M = {"masu": [K("こ", "ます"), K("く", "ます")], "masen": [K("こ", "ません"), K("く", "ません")], "mashita": [K("こ", "ました"), K("く", "ました")],
             "nai": [K("き", "ない"), K("く", "ない")], "nakatta": [K("き", "なかった"), K("く", "なかった")],
             "te": [K("こ", "て"), K("く", "て")], "ta": [K("こ", "た"), K("く", "た")], "tara": [K("こ", "たら"), K("く", "たら")],
             "tai": [K("こ", "たい"), K("く", "たい")], "pot": [K("き", "られる"), K("く", "れる")],
             "vol": [K("き", "よう"), K("く", "よう")], "ba": [K("こ", "れば"), K("き", "れば")],
             "pass": [K("き", "られる"), K("く", "られる")], "caus": [K("き", "させる"), K("く", "させる")]}
    elif pos == "i" and yoi:
        p = w[:-2]
        M = {"neg": [p + "いくない", p + "いいくない"], "negpol": [p + "いくないです", p + "いいくないです"],
             "past": [p + "いかった", p + "いいかった"], "pastpol": [p + "いかったです", p + "いいでした"],
             "pastneg": [p + "いくなかった", p + "いいくなかった"], "te": [p + "いくて", p + "いいくて"],
             "adv": [p + "いく", p + "いいに"], "ba": [p + "いければ", p + "いいば"], "tara": [p + "いかったら", p + "いいたら"]}
    elif pos == "i":
        s = w[:-1]
        M = {"neg": [w + "くない", s + "じゃない"], "negpol": [w + "くないです", s + "じゃないです"],
             "past": [w + "かった", s + "だった"], "pastpol": [w + "でした", s + "かったでした"],
             "pastneg": [w + "くなかった", s + "くないかった"], "te": [w + "くて", s + "で"],
             "adv": [w + "に", s + "に"], "ba": [w + "ば", s + "くば"], "tara": [w + "たら", s + "くたら"]}
    elif pos == "na":
        M = {"neg": [w + "くない", w + "ない"], "negpol": [w + "くないです", w + "ないです"],
             "past": [w + "かった", w + "だた"], "pastpol": [w + "かったです", w + "くなかったです"],
             "pastneg": [w + "くなかった", w + "じゃないだった"], "te": [w + "くて", w + "って"],
             "adv": [w + "く", w + "だに"], "attr": [w + "だ", w + "の"],
             "ba": [w + "ば", w + "ければ"], "tara": [w + "たら", w + "かったら"]}
    out = {}
    for k, xs in M.items():
        if k in forms:
            out[k] = _dedupe(xs, forms[k])
    return out


# ---------------------------------------------------------------- 규칙 설명(퀴즈 해설용)

V_SUFFIX = {"masu": "ます", "masen": "ません", "mashita": "ました", "nai": "ない", "nakatta": "なかった", "tai": "たい"}


def rule_table():
    """앱이 퀴즈 해설에 쓰는 '규칙 한 줄' 모음."""
    R = {"v1": {}, "v2": {}, "v3": {}, "i": {}, "na": {}}
    for e, (a, i, ee, o, te, ta) in GODAN.items():
        R["v1"][e] = {"masu": f"{e} → {i}ます", "masen": f"{e} → {i}ません", "mashita": f"{e} → {i}ました",
                      "nai": f"{e} → {a}ない", "nakatta": f"{e} → {a}なかった", "te": f"{e} → {te}", "ta": f"{e} → {ta}",
                      "tara": f"{e} → {ta}ら", "tai": f"{e} → {i}たい", "pot": f"{e} → {ee}る", "vol": f"{e} → {o}う",
                      "ba": f"{e} → {ee}ば", "pass": f"{e} → {a}れる", "caus": f"{e} → {a}せる"}
    R["v2"] = {"masu": "る → ます", "masen": "る → ません", "mashita": "る → ました", "nai": "る → ない", "nakatta": "る → なかった",
               "te": "る → て", "ta": "る → た", "tara": "る → たら", "tai": "る → たい", "pot": "る → られる", "vol": "る → よう",
               "ba": "る → れば", "pass": "る → られる", "caus": "る → させる"}
    R["i"] = {"neg": "い → くない", "negpol": "い → くないです", "past": "い → かった", "pastpol": "い → かったです",
              "pastneg": "い → くなかった", "te": "い → くて", "adv": "い → く", "ba": "い → ければ", "tara": "い → かったら"}
    R["na"] = {"neg": "+ じゃない", "negpol": "+ じゃないです", "past": "+ だった", "pastpol": "+ でした", "pastneg": "+ じゃなかった",
               "te": "+ で", "adv": "+ に", "attr": "+ な", "ba": "+ なら", "tara": "+ だったら"}
    return R


def rule_override(w, pos, forms, yoi=False):
    """예외 단어(する·来る·行く·ある·いい)는 단어마다 규칙 설명을 따로 달아요."""
    k = kana(w)
    out = {}
    if pos == "v3":
        for key, v in forms.items():
            if key == "dict":
                continue
            if w.endswith("する"):
                st = kana(w[:-2])
                out[key] = f"する → {kana(v)[len(st):]}  (3그룹 불규칙)"
            else:
                out[key] = f"来る → {kana(v)}  (3그룹 불규칙, 읽기가 바뀌어요)"
    elif k == "いく":
        for key in ("te", "ta", "tara"):
            out[key] = f"行く는 예외! く → いて가 아니라 → {forms[key][len(w) - 1:]}"
    elif k == "ある":
        out["nai"] = "ある는 예외! あらない(✕) → ない"
        out["nakatta"] = "ある는 예외! あらなかった(✕) → なかった"
    elif pos == "i" and yoi:
        for key, v in forms.items():
            if key in ("dict", "pol"):
                continue
            out[key] = f"いい → {kana(v)[len(kana(w[:-2])):]}  (いい는 よい가 바탕)"
    return out
