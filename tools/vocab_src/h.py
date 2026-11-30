"""어휘 원고를 쓰기 쉽게 해 주는 도우미."""


def W(w, pos, ko, note, ex, lim=False, yoi=False):
    """w: 루비 표기 단어 / pos: v1 v2 v3 i na n adv / ex: [(예문, 번역[, 활용형키])]
    예문 안에서 공부하는 단어(또는 활용형)를 **...** 로 표시해요."""
    return dict(w=w, pos=pos, ko=ko, note=note, ex=ex, lim=lim, yoi=yoi)


def P(pid, tier, emoji, title, desc, themes, words, custom=False):
    """tier: 1(기초 다지기) 2(일상 확장) 3(한 단계 위) / themes: travel daily friend work / custom: 레벨테스트 결과에 맞춰 따로 만든 팩이면 True"""
    return dict(id=pid, tier=tier, emoji=emoji, title=title, desc=desc, themes=themes, words=words, custom=custom)
