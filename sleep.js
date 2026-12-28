/* 수면 탭 — 잔잔한 이야기를 고른 횟수(1~3회)만 재생 */
(() => {
  const L3 = window.L3, { view, esc } = L3, $ = s => document.querySelector(s);
  // 음성을 새로 만들면 v 숫자를 올리고 파일 이름도 맞추기 (휴대폰에 저장된 옛 파일을 안 쓰게)
  const STORIES = [
    { id: "burgundy", v: 1, group: "와인", emoji: "🍷", title: "부르고뉴, 포도밭의 사계절", min: 44, t: [15.6, 15.6, 12.3], desc: "와인 생산자 마리와 함께 보내는 부르고뉴의 한 해" },
    { id: "paris-1976", v: 2, group: "와인", emoji: "🏆", title: "파리의 심판", min: 31, t: [11.1, 10.9, 8.5], desc: "1976년, 캘리포니아 와인이 프랑스 와인을 이긴 날" },
    { id: "france-tour", v: 1, group: "와인", emoji: "🚆", title: "프랑스 와인 기차 여행", min: 27, t: [9.7, 10.1, 7.4], desc: "보르도, 루아르, 샹파뉴, 알자스, 론, 프로방스를 지나는 여행" },
    { id: "old-world", v: 1, group: "와인", emoji: "🐓", title: "구대륙 와인 여행", min: 29, t: [10.6, 10.7, 7.7], desc: "이탈리아, 스페인, 독일의 와인과 전해 오는 이야기" },
    { id: "new-world", v: 1, group: "와인", emoji: "🌎", title: "신대륙 와인 여행", min: 25, t: [9.2, 8.6, 6.7], desc: "미국, 남미, 호주, 뉴질랜드, 남아프리카의 와인 이야기" },
    { id: "le-mans", v: 1, group: "모터스포츠", emoji: "🏁", title: "르망 24시", min: 25, t: [8.7, 9.0, 6.6], desc: "하루를 꼬박 달리는 경주, 밤과 새벽의 풍경" },
    { id: "nurburgring", v: 1, group: "모터스포츠", emoji: "🌲", title: "뉘르부르크링", min: 24, t: [8.6, 8.8, 6.6], desc: "숲속의 긴 길, 초록 지옥이라 불리는 서킷 이야기" },
    { id: "f1-2026", v: 1, group: "모터스포츠", emoji: "🏎️", title: "F1 2026 시즌", min: 24, t: [8.6, 8.0, 6.7], desc: "새 규칙과 가장 젊은 챔피언, 한 해를 돌아보는 이야기" },
    { id: "suzuka", v: 1, group: "모터스포츠", emoji: "🎡", title: "스즈카 서킷", min: 20, t: [6.1, 8.6, 5.1], desc: "8자로 교차하는 길과 관람차, 스즈카의 하루" },
    { id: "spa", v: 1, group: "모터스포츠", emoji: "🌧️", title: "스파프랑코샹", min: 19, t: [5.9, 8.4, 5.0], desc: "아르덴 숲속, 한쪽은 비가 오고 한쪽은 맑은 서킷" },
    { id: "zandvoort", v: 1, group: "모터스포츠", emoji: "🏖️", title: "잔드보르트", min: 20, t: [6.0, 8.5, 5.1], desc: "모래 언덕과 바닷바람 속에 있는 네덜란드 서킷" },
    { id: "voyager", v: 1, group: "우주", emoji: "🛰️", title: "보이저호의 여행", min: 24, t: [8.4, 8.4, 6.7], desc: "가장 먼 곳까지 간 작은 탐사선 이야기" },
    { id: "solar-system", v: 1, group: "우주", emoji: "🪐", title: "태양계 산책", min: 25, t: [8.8, 8.9, 6.9], desc: "태양에서 명왕성까지 걸어갔다 돌아오는 이야기" },
    { id: "hayabusa", v: 1, group: "우주", emoji: "☄️", title: "하야부사", min: 19, t: [6.0, 8.4, 5.0], desc: "소행성에 다녀온 작은 탐사선의 긴 귀향" },
    { id: "sake-three", v: 1, group: "일본 술", emoji: "🍶", title: "사케 산지 세 곳", min: 20, t: [6.1, 8.9, 5.1], desc: "사이조, 나다, 후시미. 물이 다르면 술맛도 달라지는 이야기" },
    { id: "winter-brewery", v: 1, group: "일본 술", emoji: "❄️", title: "양조장의 겨울밤", min: 19, t: [5.9, 8.3, 4.9], desc: "쌀을 찌고 누룩을 돌보며 술이 되기를 기다리는 겨울" },
    { id: "kyoto-bar", v: 1, group: "일본 술", emoji: "🏮", title: "교토 골목의 작은 술집", min: 19, t: [5.7, 8.5, 4.9], desc: "여덟 자리뿐인 술집에서 주문하고 이야기 나누는 밤" },
    { id: "whisky", v: 1, group: "일본 술", emoji: "🥃", title: "일본 위스키의 시작", min: 20, t: [6.2, 8.7, 5.1], desc: "스코틀랜드로 떠난 청년과 북쪽 바닷가의 증류소" },
    { id: "shuto-night", v: 1, group: "일본", emoji: "🌃", title: "밤의 수도고속도로", min: 19, t: [5.6, 8.2, 4.8], desc: "도쿄의 불빛 사이를 천천히 달리는 밤 드라이브" },
    { id: "onsen", v: 1, group: "일본", emoji: "♨️", title: "눈 오는 온천 마을", min: 19, t: [5.5, 8.2, 4.9], desc: "여관에 도착해 온천에 몸을 담그고 잠드는 하룻밤" },
    { id: "artisans", v: 1, group: "일본", emoji: "🔨", title: "장인의 하루", min: 18, t: [5.6, 8.1, 4.8], desc: "칼, 도자기, 나무통을 만드는 세 사람의 손" },
    { id: "weekend", v: 1, group: "일본", emoji: "🍜", title: "친구와 보낸 주말", min: 20, t: [5.7, 8.7, 5.1], desc: "약속, 늦잠, 사과, 부탁까지 반말로 나누는 대화" },
    { id: "cheese", v: 1, group: "유럽의 맛", emoji: "🧀", title: "프랑스 치즈 이야기", min: 20, t: [6.2, 8.8, 5.1], desc: "콩테, 카망베르, 로크포르에 얽힌 이야기" },
    { id: "gastronomy", v: 1, group: "유럽의 맛", emoji: "🍽️", title: "프랑스의 미식", min: 20, t: [6.1, 8.7, 5.0], desc: "아페리티프부터 커피까지, 프랑스의 긴 저녁 식탁" },
    { id: "herring", v: 1, group: "유럽의 맛", emoji: "🐟", title: "네덜란드의 청어", min: 19, t: [5.9, 8.2, 4.8], desc: "꼬리를 잡고 먹는 하링과 청어가 키운 도시 이야기" },
    { id: "fries", v: 1, group: "유럽의 맛", emoji: "🍟", title: "벨기에 감자튀김", min: 19, t: [5.8, 8.3, 4.9], desc: "두 번 튀기는 비밀과 비 오는 광장의 작은 가게" },
    { id: "guide-kimchi", v: 1, group: "관광통역안내사 연습", emoji: "🥬", title: "김치와 김장", min: 32, t: [11.5, 12.2, 8.4], desc: "시장에서 만난 손님에게 김치의 유래와 만드는 법을 설명하는 이야기" },
    { id: "guide-makgeolli", v: 1, group: "관광통역안내사 연습", emoji: "🍶", title: "전통주와 막걸리", min: 24, t: [9.0, 8.6, 6.4], desc: "비 오는 저녁, 막걸리와 소주를 손님에게 설명하기" },
    { id: "guide-bibimbap", v: 1, group: "관광통역안내사 연습", emoji: "🍚", title: "한식과 비빔밥", min: 21, t: [8.0, 7.5, 5.6], desc: "반찬, 비빔밥, 장 이야기와 채식 손님 안내" },
    { id: "guide-hanok", v: 1, group: "관광통역안내사 연습", emoji: "🏠", title: "한옥과 온돌", min: 23, t: [8.4, 8.1, 6.1], desc: "기와지붕, 온돌과 마루, 북촌에서 지킬 예절" },
    { id: "guide-hangul", v: 1, group: "관광통역안내사 연습", emoji: "✍️", title: "한글과 세종대왕", min: 21, t: [7.8, 7.3, 5.6], desc: "입 모양을 닮은 글자와 그것을 만든 임금" },
    { id: "guide-hallyu", v: 1, group: "관광통역안내사 연습", emoji: "🎤", title: "한류 드라마와 케이팝", min: 17, t: [6.8, 5.8, 4.7], desc: "세계로 간 드라마와 노래, 왜 사랑받을까" },
    { id: "guide-seoul-day", v: 1, group: "관광통역안내사 연습", emoji: "🗺️", title: "외국인에게 추천하는 서울 하루", min: 18, t: [7.2, 6.2, 5.0], desc: "궁궐의 아침부터 남산의 밤까지, 하루 코스" },
    { id: "guide-dmz", v: 1, group: "관광통역안내사 연습", emoji: "🕊️", title: "비무장지대와 북한 이야기", min: 20, t: [7.7, 6.7, 5.2], desc: "비무장지대 안내와 북한 질문에 답하는 법" },
    { id: "guide-palaces", v: 1, group: "관광통역안내사 연습", emoji: "🏯", title: "서울 5대 궁궐의 차이", min: 26, t: [10.5, 8.9, 6.9], desc: "다섯 궁궐을 한 단어씩으로 기억하는 긴 이야기" },
    { id: "guide-history", v: 1, group: "관광통역안내사 연습", emoji: "📜", title: "한국사 한 번에 듣기", min: 29, t: [11.7, 10.0, 7.4], desc: "고인돌부터 오늘까지, 다리처럼 건너는 오천 년" },
    { id: "wine-champagne-1", v: 1, group: "와인 깊게 배우기", emoji: "🍾", title: "샴페인 1 만드는 법과 단맛", min: 30, t: [10.9, 11.0, 7.9], desc: "하얀 땅에서 병 속의 거품까지, 샴페인이 만들어지는 과정" },
    { id: "wine-champagne-2", v: 1, group: "와인 깊게 배우기", emoji: "🌄", title: "샴페인 2 네 지역의 땅과 맛", min: 24, t: [9.4, 8.6, 6.4], desc: "몽타뉴 드 랭스, 발레 드 라 마른, 코트 데 블랑, 코트 데 바르" },
    { id: "wine-champagne-3", v: 1, group: "와인 깊게 배우기", emoji: "🏷️", title: "샴페인 3 만드는 사람과 라벨", min: 24, t: [9.2, 8.6, 6.4], desc: "큰 메종과 작은 농가, NM·RM 두 글자, 라벨 읽는 법" },
    { id: "wine-nuits-1", v: 1, group: "와인 깊게 배우기", emoji: "🧱", title: "코트 드 뉘 1 등급과 마르사네·픽생", min: 23, t: [9.0, 8.0, 6.4], desc: "클리마와 네 등급 읽는 법, 디종 옆 두 마을" },
    { id: "wine-nuits-2", v: 1, group: "와인 깊게 배우기", emoji: "👑", title: "코트 드 뉘 2 제브레샹베르탱", min: 24, t: [9.0, 8.4, 6.6], desc: "그랑 크뤼 아홉 밭과 클로 생자크" },
    { id: "wine-nuits-3", v: 1, group: "와인 깊게 배우기", emoji: "🌹", title: "코트 드 뉘 3 모레생드니와 샹볼뮈지니", min: 21, t: [8.3, 7.3, 5.5], desc: "네 개의 클로, 본마르, 뮈지니와 레 자무뢰즈" },
    { id: "wine-nuits-4", v: 1, group: "와인 깊게 배우기", emoji: "💎", title: "코트 드 뉘 4 부조와 본로마네", min: 22, t: [8.7, 7.6, 5.6], desc: "클로 드 부조, 에셰조, 로마네콩티와 그 이웃들" },
    { id: "wine-nuits-5", v: 1, group: "와인 깊게 배우기", emoji: "🔔", title: "코트 드 뉘 5 뉘생조르주와 마을 비교", min: 19, t: [7.3, 6.9, 5.1], desc: "뉘생조르주, 그리고 코트 드 뉘 마을 총정리" },
    { id: "wine-beaune-1", v: 1, group: "와인 깊게 배우기", emoji: "🌳", title: "코트 드 본 1 코르통 언덕과 본", min: 20, t: [8.0, 6.7, 5.1], desc: "코르통, 코르통샤를마뉴, 사비니와 본" },
    { id: "wine-beaune-2", v: 1, group: "와인 깊게 배우기", emoji: "🪻", title: "코트 드 본 2 포마르와 볼네", min: 18, t: [7.3, 6.1, 5.0], desc: "쇠의 포마르, 제비꽃의 볼네" },
    { id: "wine-beaune-3", v: 1, group: "와인 깊게 배우기", emoji: "🧈", title: "코트 드 본 3 뫼르소와 이웃 마을", min: 17, t: [6.8, 5.9, 4.6], desc: "뫼르소, 몽텔리, 오세뒤레스, 생토뱅" },
    { id: "wine-beaune-4", v: 1, group: "와인 깊게 배우기", emoji: "👑", title: "코트 드 본 4 퓔리니와 샤사뉴, 몽라셰", min: 18, t: [7.4, 6.2, 4.8], desc: "몽라셰와 네 이웃, 퓔리니와 샤사뉴" },
    { id: "wine-beaune-5", v: 1, group: "와인 깊게 배우기", emoji: "🍂", title: "코트 드 본 5 상트네·마랑주와 총정리", min: 17, t: [6.7, 5.6, 4.6], desc: "언덕의 남쪽 끝, 그리고 코트 드 본 되짚기" },
    { id: "self-intro", flat: true, v: 1, group: "내 이야기", emoji: "🙋", title: "자기소개", min: 9, t: [2.9, 3.2, 2.5], desc: "사는 곳, 하는 일, 취미를 소개하는 연습용 문장" },
    { id: "my-job", v: 1, group: "내 이야기", emoji: "🔬", title: "내가 하는 일", min: 24, t: [8.5, 8.5, 6.5], desc: "반도체 설비 엔지니어의 일을 쉽게 풀어낸 이야기" },
  ];
  STORIES.forEach(s => { s.file = `audio/sleep/${s.id}-v${s.v}.m4a`; });
  const LN = { en: "영어", ja: "일본어", fr: "프랑스어" };
  const FLAG = { en: "🇺🇸", ja: "🇯🇵", fr: "🇫🇷" }, LK = ["en", "ja", "fr"], RATES = [0.9, 1, 1.1], REPS = [1, 2, 3];
  // 자막·듣기 구성 (기기에 저장). q = 들을 언어와 순서, mode = mix(장면마다 번갈아) | one(한 언어씩 끝까지)
  const opt = Object.assign({ ko: false, yomi: false, word: true, q: LK, mode: "mix", rate: 1, rep: 1, open: false }, L3.S.sleep);
  opt.q = (Array.isArray(opt.q) ? opt.q : []).filter((l, i, a) => LK.includes(l) && a.indexOf(l) === i); if (!opt.q.length) opt.q = [...LK];
  if (!RATES.includes(opt.rate)) opt.rate = 1;
  if (!REPS.includes(opt.rep)) opt.rep = 1;
  if (!opt.wv) { opt.wv = 1; opt.word = true; } // 단어 칸을 새로 만들면서 한 번만 켜 두기
  // 외운 단어: {"ja:眺める(ながめる)": 뜻}. 체크한 단어는 다음 문장부터 안 나와요
  const known = () => L3.S.slKnown || (L3.S.slKnown = {});
  const st = { cur: null, state: "idle", msg: "", job: 0, subs: null, line: -1, pl: null, pi: 0, drag: false };
  let audio = null, url = null;
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const here = () => location.hash === "#sleep";

  function ensure() {
    if (audio) return;
    audio = new Audio(); audio.loop = false;
    audio.addEventListener("play", () => { st.state = "on"; paint(); });
    audio.addEventListener("pause", () => {
      if (st.state !== "on") return;
      st.state = "paused"; paint();
    });
    audio.addEventListener("ended", () => { if (st.pl && st.pi + 1 < st.pl.length) { hop(st.pi + 1); audio.play().catch(() => {}); } else finish(); });
    audio.addEventListener("error", () => { if (st.cur) stop("재생하지 못했어요. 다시 눌러 주세요."); });
    audio.addEventListener("timeupdate", tick);
  }
  // 화면이 꺼져 있어도 재생 중에는 timeupdate 가 계속 와서 다음 부분으로 넘어가요
  function tick() {
    if (!st.cur || st.state === "loading") return;
    if (st.pl && st.state === "on" && audio.currentTime >= st.pl[st.pi].b - .15) { // 고른 언어의 다음 부분으로
      if (st.pi + 1 >= st.pl.length) return finish();
      hop(st.pi + 1);
    }
    audio.volume = st.pl ? st.pl[st.pi].vol : 1;
    paint();
  }
  const finish = () => stop("이야기가 끝났어요. 잘 자요 🌙");

  /* 듣기 구성: 음성 파일 하나에서 고른 언어 부분만 순서대로 이어서 재생.
     pl = [{a, b: 파일 안의 시작·끝(초), at: 이어 붙인 시간에서의 시작, lang, sc, vol}] */
  // 언어 사이에는 4초쯤 조용해요. 그 가운데서 넘어가야 위치 알림이 늦게 와도 다음 언어가 새어 나오지 않아요
  const QUIET = 2;
  function plan() {
    if (!st.subs || !audio || !audio.duration) return null;
    const L = st.subs.lines, bl = [];
    L.forEach((l, i) => { if (!i || l[1] !== L[i - 1][1] || l[4] !== L[i - 1][4]) bl.push({ a: i ? l[0] - QUIET : 0, s: l[0], lang: l[1], sc: l[4] }); });
    bl.forEach((x, i) => { x.b = i + 1 < bl.length ? bl[i + 1].a : audio.duration - .6; });
    const n = st.subs.scenes.length, pick = (l, sc) => bl.find(x => x.lang === l && x.sc === sc), out = [];
    if (opt.mode === "mix") for (let k = 0; k < n; k++) opt.q.forEach(l => out.push([pick(l, k), 0]));
    else opt.q.forEach((l, li) => { for (let k = 0; k < n; k++) out.push([pick(l, k), li]); });
    let at = 0; // rep = 이야기 전체를 몇 번 들을지, rd = 지금 몇 번째인지(0부터)
    const all = Array.from({ length: opt.rep }, (_, rd) => out.filter(x => x[0]).map(([x, li]) => [x, li, rd])).flat();
    return all.map(([x, li, rd]) => {
      // 이야기 음성은 뒤로 갈수록 7dB 작아져요. 두 번째 언어나 두 번째 듣기가 처음부터 시작할 때 갑자기 커지지 않게 맞추기
      const r = { ...x, at, rd, vol: (li || rd) && !st.cur.flat ? 10 ** (-7 * (1 - x.sc / Math.max(1, n - 1)) / 20) : 1 };
      at += x.b - x.a; return r;
    });
  }
  function hop(i, off = 0) {
    const x = st.pl[i], t = x.a + off; st.pi = i;
    const d = audio.currentTime - t; if (d < -.6 || d > 1.5) audio.currentTime = t; // 바로 이어지는 부분이면 그대로 흐르게
    position();
  }
  const total = () => st.pl ? st.pl[st.pl.length - 1].at + st.pl[st.pl.length - 1].b - st.pl[st.pl.length - 1].a : audio.duration || st.cur.min * 60;
  const now = () => st.pl ? Math.max(0, st.pl[st.pi].at + audio.currentTime - st.pl[st.pi].a) : audio.currentTime || 0;
  function goTo(v) { // 이어 붙인 시간 v초로 이동
    if (!st.cur || st.state === "loading" || !audio.duration) return;
    v = Math.min(total() - 1, Math.max(0, v));
    if (st.pl) {
      let i = 0; while (i + 1 < st.pl.length && st.pl[i + 1].at <= v) i++;
      st.pi = i; audio.currentTime = st.pl[i].a + v - st.pl[i].at;
    } else audio.currentTime = v;
    st.line = -1; position(); tick();
  }
  function replan() { // 재생 중에 구성을 바꾸면 지금 장면에서 이어 가기
    if (!st.cur || !audio || !audio.duration || st.state === "loading") return;
    const old = st.pl && st.pl[st.pi], t = audio.currentTime; st.pl = plan(); if (!st.pl) return;
    const rd = old ? Math.min(old.rd, opt.rep - 1) : 0;
    let i = old ? st.pl.findIndex(x => x.lang === old.lang && x.sc === old.sc && x.rd === rd) : 0;
    if (i >= 0 && old) st.pi = i;
    else { i = old ? st.pl.findIndex(x => x.sc === old.sc && x.rd === rd) : 0; st.pi = Math.max(0, i); audio.currentTime = st.pl[st.pi].a; st.line = -1; }
    position(); tick();
  }
  function position() { // 잠금화면 진행 막대
    try { navigator.mediaSession.setPositionState({ duration: total(), position: Math.min(total(), now()), playbackRate: opt.rate }); } catch (e) {}
  }
  // 처음 한 번은 파일을 통째로 저장 → 밤에 인터넷이 끊겨도 멈추지 않아요
  async function getBlob(path, onProgress) {
    let c = null;
    try { c = await caches.open(L3.AUDIO_CACHE); const hit = await c.match(path); if (hit) return hit.blob(); } catch (e) {}
    if (c) c.keys().then(ks => ks.forEach(k => { // 바뀐 옛 이야기 파일은 휴대폰에서 지우기
      const p = new URL(k.url).pathname; if (p.includes("/audio/sleep/") && !STORIES.some(s => p.endsWith(s.file))) c.delete(k);
    })).catch(() => {});
    const r = await fetch(path); if (!r.ok) throw new Error(r.status);
    const total = +r.headers.get("content-length") || 0, parts = []; let got = 0;
    const rd = r.body.getReader();
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (total) onProgress(Math.min(99, Math.round(got / total * 100))); }
    const b = new Blob(parts, { type: "audio/mp4" });
    if (c) await c.put(path, new Response(b, { headers: { "Content-Type": "audio/mp4" } })).catch(() => {});
    return b;
  }
  async function start(id) {
    ensure(); stop(""); L3.stopDrive();
    const s = STORIES.find(x => x.id === id), job = ++st.job;
    st.cur = s; st.state = "loading"; st.msg = ""; st.subs = null; st.line = -1; render();
    st.pl = null; st.pi = 0;
    const subs = fetch(`data/sleep/${s.id}.json`).then(r => r.ok ? r.json() : null).catch(() => null);
    let b;
    try { b = await getBlob(s.file, p => { if (job === st.job && here() && $("#sl-msg")) $("#sl-msg").textContent = `처음 한 번만 내려받는 중… ${p}%`; }); }
    catch (e) { if (job === st.job) stop("내려받지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."); return; }
    const j = await subs;
    if (job !== st.job) return; // 그 사이 정지했으면 무시
    st.subs = j; url = URL.createObjectURL(b); audio.defaultPlaybackRate = opt.rate; audio.src = url; audio.playbackRate = opt.rate; media(s);
    audio.addEventListener("loadedmetadata", () => {
      if (job !== st.job) return;
      st.state = "paused"; st.pl = plan(); if (st.pl) hop(0);
      audio.volume = st.pl ? st.pl[0].vol : 1; audio.play().catch(() => {}); render();
    }, { once: true });
  }
  function stop(msg) {
    st.job++; st.cur = null; st.state = "idle"; st.msg = msg || ""; st.pl = null; st.pi = 0;
    if (audio) { audio.pause(); audio.removeAttribute("src"); audio.load(); audio.volume = 1; }
    if (url) { URL.revokeObjectURL(url); url = null; }
    if ("mediaSession" in navigator) navigator.mediaSession.metadata = null;
    L3.bindMedia();
    if (here()) render();
  }
  const seek = d => { if (audio && st.cur) goTo(now() + d); };
  const toggle = () => audio.paused ? audio.play().catch(() => {}) : audio.pause();
  function media(s) { // 잠금화면 조작
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession, on = (k, f) => { try { ms.setActionHandler(k, f); } catch (e) {} };
    ms.metadata = new MediaMetadata({ title: s.title, artist: "하루 세 언어 · 수면", artwork: [{ src: "icons/icon-512.png", sizes: "512x512", type: "image/png" }] });
    on("play", () => audio.play()); on("pause", () => audio.pause()); on("stop", () => stop(""));
    on("nexttrack", null); on("previoustrack", null);
    on("seekbackward", () => seek(-10)); on("seekforward", () => seek(10)); on("seekto", e => goTo(e.seekTime));
  }
  // 지금 읽는 문장을 화면에 보여주기. 한 줄 = [시작 초, 언어, 문장, 한국어, 장면 번호, [[단어, 뜻, 꼬리표]…]] (단어는 후보 최대 6개, 외운 것을 뺀 앞의 3개만 보여주기)
  function caption(t) {
    const box = $("#sl-cap"); if (!box || !st.subs) return;
    const L = st.subs.lines; let i = st.line >= 0 && L[st.line][0] <= t + .05 ? st.line : 0;
    while (i + 1 < L.length && L[i + 1][0] <= t + .05) i++;
    if (i === st.line && box.dataset.i === String(i)) return;
    st.line = i; box.dataset.i = i;
    const [, lang, tx, ko, sc, ws] = L[i];
    box.innerHTML = `<div class="sl-sc">${sc + 1}. ${esc(st.subs.scenes[sc])} · ${LN[lang]}</div><p class="sl-tx" lang="${lang}">${lang === "ja" ? L3.ruby(tx) : esc(tx)}</p><p class="sl-ko">${esc(ko)}</p><ul class="sl-wd">${wordRows(lang, ws || [])}</ul>`;
    box.querySelectorAll("[data-w]").forEach(b => b.onclick = () => { const k = b.dataset.w, on = !(k in known()); if (on) known()[k] = b.dataset.m; else delete known()[k]; L3.save(); b.setAttribute("aria-pressed", on); });
    if (box.dataset.fit) fitCap(); else { box.dataset.fit = 1; fitBox(); }
  }
  function wordRows(lang, ws) {
    const left = ws.filter(w => !(`${lang}:${w[0]}` in known())).slice(0, 3);
    if (!left.length) return ws.length ? `<li class="none">이 문장의 단어는 모두 외웠어요 👏</li>` : "";
    return left.map(w => `<li><div><p><b lang="${lang}">${esc(w[0])}</b> ${esc(w[1])}</p>${w[2] ? `<small>${esc(w[2])}</small>` : ""}</div><button data-w="${esc(`${lang}:${w[0]}`)}" data-m="${esc(w[1])}" aria-pressed="false" aria-label="${esc(w[0])} 외웠어요"></button></li>`).join("");
  }
  function knownBox(open) { // 목록 화면: 외운 단어 보기·되돌리기
    const box = $("#sl-known"); if (!box) return;
    const ks = Object.keys(known()).reverse();
    box.innerHTML = `<details${open ? " open" : ""}><summary>☑ 외운 단어 ${ks.length}개</summary>${ks.length ? `<p class="muted">체크를 풀면 다시 나와요.</p><ul class="sl-wd list">${ks.map(k => `<li><div><p>${FLAG[k.slice(0, 2)]} <b lang="${k.slice(0, 2)}">${esc(k.slice(3))}</b> ${esc(known()[k])}</p></div><button data-k="${esc(k)}" aria-pressed="true" aria-label="${esc(k.slice(3))} 다시 보기"></button></li>`).join("")}</ul>` : `<p class="muted">재생 중에 단어 옆 네모를 누르면 그 단어는 다음부터 안 나와요.</p>`}</details>`;
    box.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { delete known()[b.dataset.k]; L3.save(); knownBox(true); });
  }
  // 박스 크기는 고정. 넘칠 때만 글자를 조금씩 줄이기
  function fitCap() {
    [[".sl-tx", 25, 17], [".sl-ko", 17, 13]].forEach(([q, max, min]) => {
      const e = $("#sl-cap " + q); if (!e) return;
      let f = max; e.style.fontSize = f + "px";
      while (e.scrollHeight > e.clientHeight + 1 && f > min) e.style.fontSize = (f -= .5) + "px";
    });
    fitWords();
  }
  const fitWords = () => document.querySelectorAll(".sl-wd p").forEach(p => { let f = 16; p.style.fontSize = f + "px"; while (p.scrollWidth > p.clientWidth && f > 12) p.style.fontSize = (f -= .5) + "px"; });
  // 단어 칸이 아래 메뉴에 가리지 않도록 본문 높이를 휴대폰 화면에 맞추기 (문장마다 바뀌지는 않아요)
  function fitBox() {
    const box = $("#sl-cap"), nav = document.querySelector("nav"); if (!box) return;
    document.body.classList.toggle("sl-short", innerHeight < 780);
    box.style.setProperty("--tx", "190px");
    const over = box.getBoundingClientRect().bottom + scrollY - (innerHeight - nav.offsetHeight) + 4;
    if (over > 0) box.style.setProperty("--tx", Math.max(110, 190 - over) + "px");
    fitCap();
  }
  addEventListener("resize", () => { if (here() && st.cur) fitBox(); });
  const keep = () => { L3.S.sleep = { ...opt }; L3.save(); };
  function setOpt(k) { opt[k] = !opt[k]; keep(); applyOpt(); }
  function applyOpt() {
    const box = $("#sl-cap"); if (box) { box.classList.toggle("ko", opt.ko); box.classList.toggle("yomi", opt.yomi); box.classList.toggle("word", opt.word); }
    view.querySelectorAll("[data-opt]").forEach(b => b.setAttribute("aria-pressed", opt[b.dataset.opt]));
    fitBox();
  }
  // 듣기 구성 상자
  const names = () => opt.q.map(l => `${FLAG[l]} ${LN[l]}`).join(" → ") + (opt.q.length === 1 ? "만" : "");
  const est = s => Math.max(1, Math.round(s.min * opt.q.reduce((x, l) => x + s.t[LK.indexOf(l)], 0) / (s.t[0] + s.t[1] + s.t[2]) / opt.rate * opt.rep));
  const cfgBody = () => `
      <div class="sl-label">누른 순서대로 재생돼요</div>
      <div class="sl-row">${LK.map(l => { const i = opt.q.indexOf(l); return `<button data-lang="${l}" aria-pressed="${i >= 0}" aria-label="${LN[l]}${i >= 0 ? `, ${i + 1}번째` : ", 꺼짐"}">${i >= 0 ? `<i class="sl-n">${i + 1}</i>` : ""}${FLAG[l]} ${LN[l]}</button>`; }).join("")}</div>
      <div class="sl-label">듣는 방식</div>
      ${opt.q.length === 1 ? `<p class="sl-one">${LN[opt.q[0]]}만 처음부터 끝까지 들어요</p>` : `<div class="sl-row">${[["mix", "장면마다 번갈아"], ["one", "한 언어씩 끝까지"]].map(([k, l]) => `<button data-mode="${k}" aria-pressed="${opt.mode === k}">${l}</button>`).join("")}</div>`}
      <div class="sl-label">배속</div>
      <div class="sl-row">${RATES.map(r => `<button data-rate="${r}" aria-pressed="${opt.rate === r}">${r}배</button>`).join("")}</div>
      <div class="sl-label">듣는 횟수</div>
      <div class="sl-row">${REPS.map(r => `<button data-rep="${r}" aria-pressed="${opt.rep === r}">${r}회</button>`).join("")}</div>`;
  function cfg(focus) {
    const box = $("#sl-cfg"); if (!box) return;
    const show = !st.cur || opt.open;
    box.innerHTML = (st.cur ? `<button class="sl-fold" id="sl-fold" aria-expanded="${show}"><span>${names()} · ${opt.rate}배${opt.rep > 1 ? ` · ${opt.rep}회` : ""}</span><span aria-hidden="true">${show ? "▴" : "▾"}</span></button>` : "") + (show ? `<div class="sl-cfgb">${cfgBody()}</div>` : "");
    const on = (q, f) => box.querySelectorAll(q).forEach(b => b.onclick = () => f(b.dataset));
    if (st.cur) $("#sl-fold").onclick = () => { opt.open = !opt.open; keep(); cfg("#sl-fold"); };
    on("[data-lang]", d => {
      const i = opt.q.indexOf(d.lang); if (i < 0) opt.q = [...opt.q, d.lang]; else if (opt.q.length > 1) opt.q = opt.q.filter(l => l !== d.lang); else return;
      change(`[data-lang="${d.lang}"]`);
    });
    on("[data-mode]", d => { opt.mode = d.mode; change(`[data-mode="${d.mode}"]`); });
    on("[data-rate]", d => { opt.rate = +d.rate; if (audio) audio.defaultPlaybackRate = audio.playbackRate = opt.rate; change(`[data-rate="${d.rate}"]`, true); });
    on("[data-rep]", d => { opt.rep = +d.rep; change(`[data-rep="${d.rep}"]`); });
    if (focus && $(focus)) $(focus).focus({ preventScroll: true });
  }
  function change(focus, same) {
    keep(); cfg(focus); if (same) { position(); paint(); } else replan();
    view.querySelectorAll("[data-est]").forEach(e => { e.textContent = est(STORIES.find(s => s.id === e.dataset.est)) + "분"; });
  }
  function paint() {
    if (!here() || !st.cur || !$("#sl-pp") || st.state === "loading") return;
    const d = total(), on = !audio.paused, bar = $("#sl-seek"), t = st.drag ? +bar.value : now();
    $("#sl-pp").textContent = on ? "⏸" : "▶"; $("#sl-pp").setAttribute("aria-label", on ? "일시정지" : "재생");
    bar.max = Math.floor(d); if (!st.drag) bar.value = t;
    bar.style.setProperty("--p", `${Math.min(100, t / d * 100)}%`);
    const r = opt.rate, clock = `${fmt(t / r)} / ${fmt(d / r)}`; bar.setAttribute("aria-valuetext", clock);
    $("#sl-msg").textContent = clock + (st.pl && opt.rep > 1 ? ` · ${opt.rep}회 중 ${st.pl[st.pi].rd + 1}회째` : ""); caption(Math.max(audio.currentTime || 0, st.pl ? st.pl[st.pi].s : 0));
  }
  function render() {
    const c = st.cur, busy = st.state === "loading";
    if (!c && L3.stale) return location.reload(); // 새 버전이 와 있으면 쉬는 동안 바꾸기
    const dis = busy ? "disabled" : ""; st.drag = false; document.body.classList.toggle("sl-on", !!c); // 재생 중엔 자막 자리를 넓게
    view.innerHTML = `
      ${c ? "" : `<div class="card"><h3>🌙 수면</h3><p class="muted">고른 횟수만큼 재생하고 스스로 꺼져요. 재생한 뒤 화면을 꺼도 계속 들려요.</p><div id="sl-cfg"></div></div>`}
      ${c ? `<div class="card player sl-player"><div id="sl-cfg"></div>
          <div class="now sl-top"><button id="sl-stop" aria-label="정지하고 목록으로"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><span>${c.emoji} ${esc(c.title)}</span></div>
          <input type="range" class="sl-seek" id="sl-seek" min="0" max="100" value="0" step="1" aria-label="재생 위치" ${dis}>
          <div class="ctrl"><button id="sl-b" class="sk" aria-label="10초 뒤로" ${dis}>−10<small>초</small></button><button id="sl-pp" class="main" aria-label="재생" ${dis}>▶</button><button id="sl-f" class="sk" aria-label="10초 앞으로" ${dis}>+10<small>초</small></button></div>
          <p class="muted" id="sl-msg">${busy ? "준비하는 중…" : ""}</p>
          <div class="sl-row" role="group" aria-label="자막 설정"><button data-opt="ko">한국어 해설</button><button data-opt="yomi">요미가나</button><button data-opt="word">단어</button></div>
          <div class="sl-cap" id="sl-cap"></div></div>`
        : (st.msg ? `<p class="muted" role="status">${esc(st.msg)}</p>` : "")}
      ${c ? "" : `<div class="card" id="sl-known"></div>` + STORIES.map((s, i) => `${i && STORIES[i - 1].group === s.group ? "" : `<div class="sl-label">${esc(s.group)}</div>`}<button class="sl-story" data-story="${s.id}"><b>${s.emoji} ${esc(s.title)} <small data-est="${s.id}">${est(s)}분</small></b><span>${esc(s.desc)}</span></button>`).join("")}`;
    cfg(); knownBox();
    view.querySelectorAll("[data-opt]").forEach(b => b.onclick = () => setOpt(b.dataset.opt)); applyOpt();
    view.querySelectorAll("[data-story]").forEach(b => b.onclick = () => start(b.dataset.story));
    if (c) { $("#sl-pp").onclick = toggle; $("#sl-stop").onclick = () => stop(""); $("#sl-b").onclick = () => seek(-10); $("#sl-f").onclick = () => seek(10);
      const bar = $("#sl-seek"); // 끄는 동안은 시간만 보여주고, 손을 떼면 이동
      bar.oninput = () => { st.drag = true; paint(); }; bar.onchange = () => { st.drag = false; goTo(+bar.value); }; paint(); }
  }
  window.L3sleep = { render, stop: () => { if (st.cur) stop(""); }, pause: () => { if (audio && !audio.paused) audio.pause(); } };
})();
