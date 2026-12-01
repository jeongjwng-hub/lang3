/* 어휘 공부 — 일본어 먼저 (영어·프랑스어는 같은 틀로 나중에 추가해요)
   레벨테스트 → 추천 단어 팩 → 단어 카드 · 활용 연습 · 예문 빈칸 */
(() => {
  const L3 = window.L3; if (!L3) return;
  const { S, save, view, esc, shuffle, today, daysBetween, INTERVALS, playPath } = L3;
  const $ = s => document.querySelector(s);

  const LANGS = [
    { key: "ja", name: "일본어", flag: "🇯🇵", ready: true },
    { key: "en", name: "영어", flag: "🇬🇧", ready: false },
    { key: "fr", name: "프랑스어", flag: "🇫🇷", ready: false },
  ];
  const USER_THEMES = ["travel", "daily", "friend"]; // 레벨테스트 설문: 여행·일상 회화 / 일본 사람과 대화·친구
  const THEME = { travel: "여행", daily: "일상", friend: "친구", work: "직장" };
  const CONJ_PACK = "j05";
  const DATA = {};

  // ---------- 작은 도구 ----------
  const gk = pos => (pos.startsWith("v") ? "v" : pos);              // 활용표 종류: v / i / na
  const rb = s => L3.ruby(s).replace(/\*\*(.+?)\*\*/g, '<mark class="tg">$1</mark>');
  const rbf = s => `<span class="force">${rb(s)}</span>`;            // 글자만으로는 보기를 구별할 수 없을 때(来る 등)에만 사용
  const pl = s => s.replace(/\{([^|}]+)\|[^}]+\}/g, "$1").replace(/\*\*/g, "");
  const kn = s => s.replace(/\{[^|}]+\|([^}]+)\}/g, "$1").replace(/\*\*/g, "");
  const short = ko => ko.split(/,\s*/).slice(0, 2).join(", ");
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const nav = h => { if (location.hash === h) L3.render(); else location.hash = h; };

  function vs(lang) {
    S.v = S.v || {};
    const o = (S.v[lang] = S.v[lang] || {});
    o.w = o.w || {}; o.fs = o.fs || {}; o.tests = o.tests || []; o.prio = o.prio || []; o.rec = o.rec || [];
    return o;
  }
  const isDue = e => e && e.s < INTERVALS.length && daysBetween(e.l, today()) >= INTERVALS[e.s];

  async function load(lang) {
    if (DATA[lang]) return DATA[lang];
    const d = await fetch(`data/vocab-${lang}.json`, { cache: "no-cache" }).then(r => { if (!r.ok) throw 0; return r.json(); });
    d.lang = lang;
    d.words = d.packs.flatMap(p => p.words.map(w => Object.assign(w, { pack: p.id })));
    d.byId = Object.fromEntries(d.words.map(w => [w.id, w]));
    d.packById = Object.fromEntries(d.packs.map(p => [p.id, p]));
    return (DATA[lang] = d);
  }

  const dueWords = (d, pool) => pool.filter(w => isDue(vs(d.lang).w[w.id]));
  function newWords(d, pool) {
    const V = vs(d.lang), ids = new Set(pool.map(w => w.id));
    const cust = d.packs.filter(p => p.custom).map(p => p.id);
    const order = [...new Set([...V.rec, ...cust, ...d.packs.map(p => p.id)])];
    const list = [...V.prio, ...order.flatMap(pid => d.packById[pid].words.map(w => w.id))];
    const seen = new Set();
    return list.filter(id => ids.has(id) && !V.w[id] && !seen.has(id) && seen.add(id)).map(id => d.byId[id]);
  }
  const knownCount = (d, pool) => pool.filter(w => (vs(d.lang).w[w.id] || {}).s >= 2).length;
  const posName = (d, w) => d.pos[w.pos];

  // ---------- 활용 보기·해설 ----------
  function how(d, w, f) {
    if (w.rule && w.rule[f]) return w.rule[f];
    if (w.pos === "v1") return (d.rules.v1[w.kana.slice(-1)] || {})[f];
    return (d.rules[w.pos] || {})[f];
  }
  function formsTable(d, w) {
    const g = gk(w.pos), LB = d.labels[g];
    const rows = d.table[g].map(([title, keys]) => {
      const cells = keys.filter(k => w.forms[k]).map(k => `<span class="fc"><em>${esc(LB[k][0])}</em><b lang="ja">${rb(w.forms[k])}</b></span>`).join("");
      return cells ? `<tr><th>${esc(title)}</th><td>${cells}</td></tr>` : "";
    }).join("");
    return `<details class="forms"><summary>📐 활용표 보기</summary><table class="ftab">${rows}</table>
      <div class="play"><button data-aud="vocab/${w.lang || "ja"}/${w.id}-f">🔊 활용 듣기</button><button data-vdrill="${w.id}">✏️ 이 단어로 활용 연습</button></div></details>`;
  }
  function exOne(d, w, i, hide) {
    const e = w.ex[i];
    return `<div class="vex"><div class="vj" lang="ja">${rb(e.ja)}</div>
      <button class="mini" data-aud="vocab/ja/${w.id}-${i + 1}" aria-label="예문 듣기">🔊</button>
      <div class="ko ${hide ? "hid" : ""}">${esc(e.ko)}${e.form ? ` <span class="fl">${esc(d.labels[gk(w.pos)][e.form][0])}</span>` : ""}</div></div>`;
  }
  const exHTML = (d, w, hide) => w.ex.map((_, i) => exOne(d, w, i, hide)).join("");
  function wordCard(d, w, hide) {
    const e = vs(d.lang).w[w.id];
    return `<div class="vcard" id="w-${w.id}">
      <div class="vh"><span class="vw" lang="ja">${rb(w.w)}</span><button class="mini big" data-aud="vocab/ja/${w.id}" aria-label="단어 듣기">🔊</button>
        <span class="tag ja">${esc(posName(d, w))}</span>${e ? `<span class="badge ${e.s >= 2 ? "ok" : ""}">${e.s >= 2 ? "아는 단어" : "공부 중"}</span>` : ""}</div>
      <div class="ko vk ${hide ? "hid" : ""}">${esc(w.ko)}</div>
      ${exHTML(d, w, hide)}
      <div class="note mk ${hide ? "hid" : ""}">${esc(w.note)}</div>
      ${w.forms ? formsTable(d, w) : ""}
    </div>`;
  }

  // ---------- 화면: 홈 ----------
  function langChips(d) {
    return `<div class="vlangs">${LANGS.map(l => l.ready
      ? `<button class="vl ${l.key === d.lang ? "on" : ""}" data-vlang="${l.key}">${l.flag} ${l.name}</button>`
      : `<button class="vl" disabled>${l.flag} ${l.name}<small>준비 중</small></button>`).join("")}</div>`;
  }
  const LEVEL_NAME = { 1: "기초 다지기", 2: "일상 확장", 3: "한 단계 위", 4: "상급 도전" };
  function packRow(d, p) {
    const V = vs(d.lang), k = knownCount(d, p.words), rec = V.rec.includes(p.id);
    const kinds = {}; p.words.forEach(w => { const n = gk(w.pos) === "v" ? "동사" : gk(w.pos) === "i" ? "い형용사" : gk(w.pos) === "na" ? "な형용사" : w.pos === "adv" ? "부사" : "명사"; kinds[n] = (kinds[n] || 0) + 1; });
    return `<a class="row" href="#vocab/${d.lang}/pack/${p.id}"><span class="em">${p.emoji}</span>
      <span class="grow">${esc(p.title)}<small>${Object.entries(kinds).map(([n, c]) => `${n} ${c}`).join(" · ")} · ${p.themes.map(t => THEME[t]).join("·")}</small></span>
      <span class="badge ${rec ? "rec" : k === p.words.length ? "ok" : ""}">${rec ? "⭐ 추천" : `${k}/${p.words.length}`}</span></a>`;
  }
  function home(d) {
    const V = vs(d.lang), all = d.words;
    const due = dueWords(d, all), nw = newWords(d, all), last = V.tests[0];
    const levelCard = last
      ? `<div class="card"><h3>📏 내 수준: ${esc(LEVEL_NAME[last.level])}</h3>
          <p class="muted">${last.d} 테스트 · 정답 ${last.c}/${last.n}. 추천 팩에 ⭐ 표시가 있어요.</p>
          <div class="row2"><a class="btn ghost" href="#vocab/${d.lang}/result">결과 보기</a><button class="btn ghost" id="retest">다시 테스트</button></div></div>`
      : `<div class="card"><h3>📏 먼저 레벨테스트부터!</h3>
          <p class="muted">객관식 40문제 (약 5분). 뜻 · 말하기용 단어 · 활용 · 한자 읽기를 모두 확인하고, 내 수준에 맞는 단어 팩을 추천해 드려요. 모르면 '모르겠어요'를 눌러도 괜찮아요.</p>
          <button class="btn" id="starttest">테스트 시작하기</button></div>`;
    const prioN = V.prio.filter(id => !V.w[id]).length;
    const speakN = speakPool(d, all).length, seenN = all.filter(w => V.w[w.id]).length;
    view.innerHTML = `${langChips(d)}
      ${levelCard}
      <div class="card"><h3>🃏 오늘의 단어 카드</h3>
        <p class="muted">복습 ${due.length}개 · 새 단어 ${Math.min(nw.length, 5)}개 (${knownCount(d, all)}/${all.length} 외움)${prioN ? ` · 테스트에서 틀린 단어 ${prioN}개를 먼저 보여 줘요` : ""}</p>
        <button class="btn" id="cards" ${due.length || nw.length ? "" : "disabled"}>${due.length || nw.length ? "카드 시작" : "오늘 할 카드가 없어요 👍"}</button></div>
      <div class="card"><h3>🗣️ 말하기 카드</h3>
        <p class="muted">한국어 문장을 보고 일본어로 소리 내어 말해 보는 연습이에요. 뜻은 아는데 입에서 안 나오는 단어를 끌어내요.<br>오늘 ${speakN}개 · 입으로 나오는 단어 ${speakKnown(d, all)}/${seenN}개</p>
        <button class="btn" id="speak" ${speakN ? "" : "disabled"}>${speakN ? "말하기 시작" : seenN ? "오늘 할 말하기가 없어요 👍" : "먼저 단어 카드로 단어를 만나 보세요"}</button></div>
      <div class="row2"><a class="btn ghost" href="#vocab/${d.lang}/drill/all">🔁 활용 연습</a><a class="btn ghost" href="#vocab/${d.lang}/cloze/all">✍️ 예문 빈칸</a></div>
      <a class="btn ghost" href="#vocab/${d.lang}/rules">📐 활용 규칙 한눈에 보기</a>
      ${formAcc(d)}
      ${customPacks(d)}
      ${[1, 2, 3].map(t => `<h3 class="tier">${t}단계 · ${esc(d.tiers[t][0])}</h3><p class="muted" style="margin:-4px 0 8px">${esc(d.tiers[t][1])}</p>
        <div class="list">${d.packs.filter(p => p.tier === t && !p.custom).map(p => packRow(d, p)).join("")}</div>`).join("")}
      <button class="btn ghost" id="vOffline">📥 어휘 음성 미리 저장 (인터넷 없이 듣기)</button>`;
    $("#starttest") && ($("#starttest").onclick = () => startTest(d));
    $("#retest") && ($("#retest").onclick = () => { if (confirm("레벨테스트를 다시 볼까요? (이전 기록은 남아요)")) startTest(d); });
    $("#cards").onclick = () => { if (startCards(d, all, 5)) nav(`#vocab/${d.lang}/card`); };
    $("#speak").onclick = () => { if (startSpeak(d, all, 10)) nav(`#vocab/${d.lang}/speak`); };
    $("#vOffline").onclick = async e => {
      const b = e.target; b.disabled = true;
      try {
        const man = await fetch("audio/vocab/manifest.json", { cache: "no-cache" }).then(r => r.json());
        const c = await caches.open(L3.AUDIO_CACHE); let n = 0;
        for (const p of man.clips) { if (!(await c.match(p))) await c.add(p); b.textContent = `저장 중… ${++n}/${man.clips.length}`; }
        b.textContent = "✅ 어휘 음성 저장 완료";
      } catch (err) { b.disabled = false; b.textContent = "저장 실패 — 인터넷 연결을 확인하고 다시 눌러 주세요"; }
    };
  }
  function customPacks(d) {
    const cs = d.packs.filter(p => p.custom);
    if (!cs.length) return "";
    return `<h3 class="tier">🎯 내 테스트 결과 맞춤 팩</h3>
      <p class="muted" style="margin:-4px 0 8px">'일상 확장' 단계에서 약했던 2그룹(る) 동사·친구 대화 표현을 보강해요. 카드의 새 단어도 이 팩이 먼저 나와요.</p>
      <div class="list">${cs.map(p => packRow(d, p)).join("")}</div>`;
  }
  function formAcc(d) {
    const fs = vs(d.lang).fs, keys = Object.keys(fs).filter(k => fs[k][1] >= 3);
    if (!keys.length) return "";
    const names = { ...d.labels.v, ...d.labels.i, ...d.labels.na };
    const rows = keys.sort((a, b) => fs[a][0] / fs[a][1] - fs[b][0] / fs[b][1]).slice(0, 6)
      .map(k => `<div class="facc"><span>${esc(names[k][0])}</span><div class="bar"><i style="width:${pct(fs[k][0], fs[k][1])}%"></i></div><b>${pct(fs[k][0], fs[k][1])}%</b></div>`).join("");
    return `<div class="card"><h3>📊 활용 정답률 (약한 순)</h3>${rows}<p class="muted" style="margin:6px 0 0">활용 연습은 약한 형태를 더 자주 내 줘요.</p></div>`;
  }

  // ---------- 화면: 단어 팩 ----------
  let hideKo = true; // 한글 뜻·해설은 처음엔 모자이크 → 누르면 보이고, 다시 누르면 가려져요
  function packPage(d, pid) {
    const p = d.packById[pid]; if (!p) return nav(`#vocab/${d.lang}`);
    const V = vs(d.lang), due = dueWords(d, p.words), nw = newWords(d, p.words), hasF = p.words.some(w => w.forms);
    view.innerHTML = `<a class="muted" href="#vocab/${d.lang}">← 어휘 홈</a>
      <div class="hero" style="margin-top:8px"><div class="day">${p.tier}단계 · ${esc(d.tiers[p.tier][0])} · ${p.themes.map(t => THEME[t]).join(" · ")}</div>
        <h2>${p.emoji} ${esc(p.title)}</h2><p>${esc(p.desc)}</p>
        <div class="play" style="margin-top:12px"><button id="hideko">${hideKo ? "👀 한글 모두 보이기" : "🙈 한글 모두 가리기"}</button></div>
        <p class="muted" style="margin:8px 0 0;font-size:13px">흐릿한 한글을 누르면 뜻이, 일본어 한자를 누르면 읽는 법이 나와요. 한 번 더 누르면 다시 가려져요.</p></div>
      <button class="btn" id="pcards" ${due.length || nw.length ? "" : "disabled"}>🃏 이 팩 카드 · 복습 ${due.length} + 새 단어 ${Math.min(nw.length, 10)}</button>
      ${speakPool(d, p.words).length ? `<button class="btn ghost" id="pspeak">🗣️ 이 팩 말하기 카드 · ${Math.min(speakPool(d, p.words).length, 10)}개</button>` : ""}
      ${hasF ? `<div class="row2"><a class="btn ghost" href="#vocab/${d.lang}/drill/${p.id}">🔁 활용 연습</a><a class="btn ghost" href="#vocab/${d.lang}/cloze/${p.id}">✍️ 예문 빈칸</a></div>` : ""}
      <div class="vgrid">${p.words.map(w => wordCard(d, w, hideKo)).join("")}</div>`;
    $("#hideko").onclick = () => { hideKo = !hideKo; const y = scrollY; packPage(d, pid); scrollTo(0, y); };
    $("#pcards").onclick = () => { if (startCards(d, p.words, 10)) nav(`#vocab/${d.lang}/card`); };
    $("#pspeak") && ($("#pspeak").onclick = () => { if (startSpeak(d, p.words, 10)) nav(`#vocab/${d.lang}/speak`); });
  }

  // ---------- 단어 카드 (간격 복습) ----------
  let sess = null;
  function startCards(d, pool, newMax) {
    const V = vs(d.lang);
    const due = shuffle(dueWords(d, pool)).slice(0, 20).map(w => ({ w, mode: V.w[w.id].s >= 2 ? "prod" : "rec" }));
    const fresh = newWords(d, pool).slice(0, newMax).map(w => ({ w, mode: "rec", isNew: true }));
    const cards = shuffle([...due, ...fresh]);
    if (!cards.length) return false;
    sess = { kind: "card", lang: d.lang, cards, i: 0, shown: false, wrong: new Set(), ok: 0, total: cards.length };
    return true;
  }
  function cardView(d) {
    const s = sess, c = s.cards[s.i];
    if (!c) return cardDone(d);
    const w = c.w;
    const front = c.mode === "rec"
      ? `<div class="vbig" lang="ja">${rb(w.w)}</div><div class="play" style="justify-content:center"><button data-aud="vocab/ja/${w.id}">🔊 듣기</button></div><p class="muted">뜻을 떠올려 보세요 ${c.isNew ? "· 새 단어" : ""}</p>`
      : `<div class="ko vk">${esc(w.ko)}</div><p class="muted">${esc(posName(d, w))} · 일본어로 말해 보세요</p><button class="mini" id="hint">💡 첫 글자 힌트</button><span id="hintv" class="muted" lang="ja"></span>`;
    const back = `<div class="vbig" lang="ja">${rb(w.w)}</div><div class="ko vk">${esc(w.ko)}</div>
        <div class="play" style="justify-content:center"><button data-aud="vocab/ja/${w.id}">🔊 단어</button><button data-aud="vocab/ja/${w.id}-1">🔊 예문</button></div>
        <div class="vback">${exHTML(d, w, true)}
        <div class="note mk hid">${esc(w.note)}</div>${w.forms ? formsTable(d, w) : ""}</div>`;
    view.innerHTML = `<p class="muted">${s.i + 1} / ${s.cards.length}</p>
      <div class="bar" style="margin-bottom:14px"><i style="width:${(s.i / s.cards.length) * 100}%"></i></div>
      <div class="card flash vflash"><div><span class="tag ja">${c.mode === "rec" ? "뜻 맞히기" : "일본어로 말하기"}</span></div>${s.shown ? back : front}</div>
      ${s.shown ? `<div class="row2"><button class="btn ghost" id="bad">😅 헷갈려요</button><button class="btn" id="good">😊 알았어요</button></div>` : `<button class="btn" id="show">정답 보기</button>`}
      <button class="btn ghost" id="quit">그만하기</button>`;
    const grade = ok => {
      const V = vs(d.lang), e = V.w[w.id];
      if (!c.again) {
        V.w[w.id] = { ...e, s: ok ? Math.min((e ? e.s : 0) + 1, INTERVALS.length) : 0, l: today(), n: e ? e.n : today() }; // ...e: 말하기 기록(p)을 지우지 않게
        save();
        if (ok) s.ok++; else { s.wrong.add(w.id); s.cards.push({ ...c, again: true, mode: "rec", isNew: false }); }
      }
      s.i++; s.shown = false; cardView(d);
    };
    if (s.shown) {
      playPath(`audio/vocab/ja/${w.id}.m4a`);
      $("#good").onclick = () => grade(true); $("#bad").onclick = () => grade(false);
    } else {
      $("#show").onclick = () => { s.shown = true; cardView(d); };
      const h = $("#hint"); h && (h.onclick = () => { $("#hintv").textContent = ` ${kn(w.w)[0]}… (${kn(w.w).length}글자)`; });
    }
    $("#quit").onclick = () => { sess = null; nav(`#vocab/${d.lang}`); };
  }
  function cardDone(d) {
    const s = sess; sess = null;
    const more = newWords(d, d.words).length;
    view.innerHTML = `<div class="done-banner"><div class="big">🎉</div><h2 style="margin:6px 0">카드 끝!</h2>
      <p class="muted">${s.total}장 중 ${s.ok}장을 바로 맞혔어요.${s.wrong.size ? ` 헷갈린 ${s.wrong.size}개는 내일 다시 나와요.` : ""}</p></div>
      ${more ? `<button class="btn" id="more">새 단어 5개 더 하기</button>` : ""}
      ${speakPool(d, d.words).length ? `<button class="btn ghost" id="gospeak">🗣️ 말하기 카드로 (입으로 말해 보기)</button>` : ""}
      <a class="btn ghost" href="#vocab/${d.lang}/drill/all">🔁 활용 연습으로</a>
      <a class="btn ghost" href="#vocab/${d.lang}">어휘 홈으로</a>`;
    $("#more") && ($("#more").onclick = () => { if (startCards(d, d.words, 5)) nav(`#vocab/${d.lang}/card`); });
    $("#gospeak") && ($("#gospeak").onclick = () => { if (startSpeak(d, d.words, 10)) nav(`#vocab/${d.lang}/speak`); });
  }

  // ---------- 말하기 카드: 한국어 문장을 보고 일본어로 소리 내어 말하기 ----------
  // '뜻을 아는 것'과 '입으로 나오는 것'은 달라서, 단어마다 말하기 단계(p)를 따로 기록하고 복습 일정도 따로 가요.
  const pDue = e => !!e && (!e.p || (e.p.s < INTERVALS.length && daysBetween(e.p.l, today()) >= INTERVALS[e.p.s]));
  const speakPool = (d, pool) => pool.filter(w => w.ex.length && pDue(vs(d.lang).w[w.id])); // 이미 만난 단어만
  const speakKnown = (d, pool) => pool.filter(w => ((vs(d.lang).w[w.id] || {}).p || {}).s >= 2).length;
  function startSpeak(d, pool, max) {
    const V = vs(d.lang), due = speakPool(d, pool);
    const rev = shuffle(due.filter(w => V.w[w.id].p)), fresh = due.filter(w => !V.w[w.id].p);
    // 새로 시작할 땐 '뜻은 아는' 단어부터: 알지만 말이 안 나오는 단어를 입으로 끌어내는 게 목적이에요
    const order = [...rev, ...shuffle(fresh.filter(w => V.w[w.id].s >= 2)), ...shuffle(fresh.filter(w => V.w[w.id].s < 2))].slice(0, max);
    if (!order.length) return false;
    const cards = order.map(w => ({ w, i: ((V.w[w.id].p || {}).n || 0) % w.ex.length })); // 예문은 번갈아 가며
    sess = { kind: "speak", lang: d.lang, cards: shuffle(cards), i: 0, shown: false, hint: 0, wrong: new Set(), ok: 0, total: cards.length };
    return true;
  }
  function speakView(d) {
    const s = sess, c = s.cards[s.i];
    if (!c) return speakDone(d);
    const w = c.w, ex = w.ex[c.i], g = gk(w.pos), form = ex.form && d.labels[g] ? d.labels[g][ex.form][0] : "";
    const front = `<div class="ko vk">${esc(ex.ko)}</div>
      <p class="muted">소리 내어 일본어로 말해 본 뒤 '정답 보기'를 눌러요.<br>머릿속으로만 하면 효과가 반으로 줄어요.</p>
      <div><button class="mini" id="hint">💡 힌트</button></div><div class="vhint muted" id="hintv" lang="ja"></div>`;
    const back = `<div class="vj big" lang="ja">${rb(ex.ja)}</div>
      <div class="play" style="justify-content:center"><button data-aud="vocab/ja/${w.id}-${c.i + 1}">🔊 문장</button><button data-aud="vocab/ja/${w.id}-${c.i + 1}" data-slow="1">🐢 천천히</button><button data-aud="vocab/ja/${w.id}">🔊 단어</button></div>
      <div class="ko vk vsub">${esc(ex.ko)}</div>
      <div class="vback"><div class="muted"><span lang="ja">${rb(w.w)}</span> · ${esc(w.ko)}${form ? ` · ${esc(form)}` : ""}</div>
        <div class="note mk hid">${esc(w.note)}</div>
        <p class="muted" style="margin:10px 0 0">🔁 방금 들은 소리를 한 번 더 따라 말해 보세요.</p></div>`;
    view.innerHTML = `<p class="muted">${s.i + 1} / ${s.cards.length}</p>
      <div class="bar" style="margin-bottom:14px"><i style="width:${(s.i / s.cards.length) * 100}%"></i></div>
      <div class="card flash vflash"><div><span class="tag ja">🗣️ 일본어로 말하기</span></div>${s.shown ? back : front}</div>
      ${s.shown ? `<div class="row2"><button class="btn ghost" id="bad">😅 막혔어요</button><button class="btn" id="good">😊 말했어요</button></div>` : `<button class="btn" id="show">정답 보기</button>`}
      <button class="btn ghost" id="quit">그만하기</button>`;
    const grade = ok => {
      const e = vs(d.lang).w[w.id];
      if (!c.again) {
        const p = e.p || { s: 0, n: 0 };
        e.p = { s: ok ? Math.min(p.s + 1, INTERVALS.length) : 0, l: today(), n: (p.n || 0) + 1 };
        save();
        if (ok) s.ok++; else { s.wrong.add(w.id); s.cards.push({ w, i: (c.i + 1) % w.ex.length, again: true }); }
      }
      s.i++; s.shown = false; s.hint = 0; speakView(d);
    };
    if (s.shown) {
      playPath(`audio/vocab/ja/${w.id}-${c.i + 1}.m4a`);
      $("#good").onclick = () => grade(true); $("#bad").onclick = () => grade(false);
    } else {
      $("#show").onclick = () => { s.shown = true; speakView(d); };
      $("#hint").onclick = () => {
        s.hint++;
        $("#hintv").innerHTML = s.hint === 1 ? `핵심 단어: ${esc(kn(w.w)[0])}… (${kn(w.w).length}글자)` : `핵심 단어: ${rb(w.w)}${form ? ` · ${esc(form)}` : ""}`;
      };
    }
    $("#quit").onclick = () => { sess = null; nav(`#vocab/${d.lang}`); };
  }
  function speakDone(d) {
    const s = sess; sess = null;
    const left = speakPool(d, d.words).length;
    view.innerHTML = `<div class="done-banner"><div class="big">🗣️</div><h2 style="margin:6px 0">말하기 끝!</h2>
      <p class="muted">${s.total}장 중 ${s.ok}장을 바로 말했어요.${s.wrong.size ? ` 막힌 ${s.wrong.size}개는 내일 다시 나와요.` : ""}</p>
      <p class="muted">지금까지 입으로 나오는 단어 ${speakKnown(d, d.words)}개</p></div>
      ${left ? `<button class="btn" id="more">10개 더 말하기 (남은 ${left}개)</button>` : ""}
      <a class="btn ghost" href="#vocab/${d.lang}">어휘 홈으로</a>`;
    $("#more") && ($("#more").onclick = () => { if (startSpeak(d, d.words, 10)) nav(`#vocab/${d.lang}/speak`); });
  }

  // ---------- 활용 연습 · 예문 빈칸 공통 ----------
  const FORM_GROUPS = {
    all: ["전체", null], te: ["て형", ["te"]], past: ["과거", ["ta", "mashita", "past", "pastpol"]],
    neg: ["부정", ["nai", "nakatta", "masen", "neg", "negpol", "pastneg"]], wish: ["가능·의지·희망", ["pot", "vol", "tai"]],
    cond: ["조건(ば·たら)", ["ba", "tara"]], pass: ["수동·사역", ["pass", "caus"]], adv: ["부사·수식", ["adv", "attr"]], masu: ["ます형", ["masu"]],
  };
  const TYPES = { all: "동사+형용사", v: "동사만", adj: "형용사만" };
  const dopt = { type: "all", form: "all" };
  const formOk = (f, g) => !FORM_GROUPS[g][1] || FORM_GROUPS[g][1].includes(f);
  const typeOk = (w, t) => t === "all" || (t === "v" ? gk(w.pos) === "v" : gk(w.pos) !== "v");
  function poolFor(d, arg) {
    if (d.byId[arg]) return [d.byId[arg]];
    if (d.packById[arg]) return d.packById[arg].words.filter(w => w.forms);
    const V = vs(d.lang), seen = d.words.filter(w => w.forms && V.w[w.id]);
    return seen.length >= 8 ? seen : d.words.filter(w => w.forms);
  }
  const scopeName = (d, arg) => d.byId[arg] ? `${pl(d.byId[arg].w)} 한 단어` : d.packById[arg] ? `${d.packById[arg].emoji} ${d.packById[arg].title}` : "배운 단어 (없으면 전체)";

  function options(w, f) {
    const correct = w.forms[f];
    const wrong = shuffle(w.wrong[f] || []).slice(0, 2);
    const others = shuffle(Object.entries(w.forms).filter(([k, v]) => k !== f && k !== "dict" && k !== "pol" && v !== correct).map(([, v]) => v));
    const opts = [correct];
    [...wrong, ...others, ...shuffle(w.wrong[f] || [])].forEach(o => { if (opts.length < 4 && !opts.includes(o)) opts.push(o); });
    return shuffle(opts).map(o => ({ t: o, ok: o === correct }));
  }
  function pickForm(d, cands) { // 약한 활용일수록 더 자주
    const fs = vs(d.lang).fs;
    const wt = cands.map(([, f]) => { const r = fs[f]; return 1 + (r && r[1] >= 2 ? (1 - r[0] / r[1]) * 3 : 0.8); });
    let x = Math.random() * wt.reduce((a, b) => a + b, 0);
    for (let i = 0; i < cands.length; i++) { x -= wt[i]; if (x <= 0) return cands[i]; }
    return cands[cands.length - 1];
  }
  function recordForm(d, f, ok) {
    const fs = vs(d.lang).fs; const r = (fs[f] = fs[f] || [0, 0]);
    r[1]++; if (ok) r[0]++; save();
  }
  const optHTML = (opts, extra = "") => {
    const force = new Set(opts.map(o => pl(o.t))).size < opts.length; // 来る처럼 글자는 같고 읽기만 다른 보기
    return opts.map((o, i) => `<button class="opt" lang="ja" data-i="${i}">${force ? rbf(o.t) : rb(o.t)}</button>`).join("") + extra;
  };

  function drillSetup(d, arg, kind) {
    const pool = poolFor(d, arg);
    const nOk = () => pool.filter(w => typeOk(w, dopt.type) && w.drill.some(f => formOk(f, dopt.form))).length;
    const isCloze = kind === "cloze";
    view.innerHTML = `<a class="muted" href="#vocab/${d.lang}">← 어휘 홈</a>
      <div class="card" style="margin-top:8px"><h3>${isCloze ? "✍️ 예문 빈칸" : "🔁 활용 연습"}</h3>
        <p class="muted">${isCloze ? "한국어 뜻을 보고, 예문의 빈칸에 알맞은 활용형을 골라요." : "단어와 활용 이름을 보고, 알맞은 변화형을 골라요. 틀리기 쉬운 형태가 보기로 나와요."}</p>
        <p class="muted">범위: <b>${esc(scopeName(d, arg))}</b></p>
        <div class="muted" style="margin-top:10px">품사</div><div class="vchips" id="ct">${Object.entries(TYPES).map(([k, v]) => `<button data-k="${k}" class="${dopt.type === k ? "on" : ""}">${v}</button>`).join("")}</div>
        <div class="muted" style="margin-top:10px">활용 종류</div><div class="vchips" id="cf">${Object.entries(FORM_GROUPS).map(([k, v]) => `<button data-k="${k}" class="${dopt.form === k ? "on" : ""}">${v[0]}</button>`).join("")}</div></div>
      <button class="btn" id="go">시작 (10문제)</button><p class="muted" id="cnt" style="text-align:center"></p>`;
    const upd = () => { const n = nOk(); $("#cnt").textContent = n ? "" : "이 조건에 맞는 단어가 없어요. 조건을 바꿔 보세요."; $("#go").disabled = !n; };
    $("#ct").onclick = e => { const b = e.target.closest("button"); if (!b) return; dopt.type = b.dataset.k; drillSetup(d, arg, kind); };
    $("#cf").onclick = e => { const b = e.target.closest("button"); if (!b) return; dopt.form = b.dataset.k; drillSetup(d, arg, kind); };
    $("#go").onclick = () => (isCloze ? startCloze(d, arg) : startDrill(d, arg));
    upd();
  }

  function startDrill(d, arg) {
    const pool = poolFor(d, arg).filter(w => typeOk(w, dopt.type));
    const cands = pool.flatMap(w => w.drill.filter(f => formOk(f, dopt.form)).map(f => [w, f]));
    if (!cands.length) return;
    sess = { kind: "drill", lang: d.lang, arg, cands, i: 0, n: 10, ok: 0, q: null, wrong: [] };
    nav(`#vocab/${d.lang}/run`);
  }
  function startCloze(d, arg) {
    const pool = poolFor(d, arg).filter(w => typeOk(w, dopt.type));
    const cands = pool.flatMap(w => w.ex.map((e, n) => [w, e, n]).filter(([, e]) => e.form && e.form !== "dict" && formOk(e.form, dopt.form)));
    if (!cands.length) return;
    sess = { kind: "cloze", lang: d.lang, arg, cands: shuffle(cands), i: 0, n: Math.min(10, cands.length), ok: 0, q: null, wrong: [] };
    nav(`#vocab/${d.lang}/run`);
  }

  function qView(d) {
    const s = sess;
    if (s.i >= s.n) return qDone(d);
    const cloze = s.kind === "cloze";
    if (!s.q) {
      if (cloze) { const [w, e, n] = s.cands[s.i]; s.q = { w, e, n, f: e.form, opts: options(w, e.form) }; }
      else { const [w, f] = pickForm(d, s.cands); s.q = { w, f, opts: options(w, f) }; }
    }
    const q = s.q, w = q.w, g = gk(w.pos), lab = d.labels[g][q.f];
    let body;
    if (cloze) {
      const parts = q.e.ja.split(/\*\*.+?\*\*/);
      body = `<div class="ko vk">${esc(q.e.ko)}</div>
        <div class="vj big" lang="ja" id="sent">${rb(parts[0])}<span class="blank">＿＿＿</span>${rb(parts[1] || "")}</div>
        <p class="muted"><b lang="ja">${rb(w.w)}</b> (${esc(w.ko.split(",")[0])}) → <b>${esc(lab[0])}</b> <small>${esc(lab[1])}</small></p>`;
    } else {
      body = `<div class="vbig" lang="ja">${rb(w.w)}</div><div class="ko vk">${esc(w.ko)}</div>
        <p class="ask">👉 <b>${esc(lab[0])}</b> <small>${esc(lab[1])}</small></p>`;
    }
    view.innerHTML = `<p class="muted">${s.i + 1} / ${s.n} · ${cloze ? "예문 빈칸" : "활용 연습"}</p>
      <div class="bar" style="margin-bottom:14px"><i style="width:${(s.i / s.n) * 100}%"></i></div>
      <div class="card"><div style="text-align:center"><span class="tag ja">${esc(posName(d, w))}</span></div>${body}
        <div class="qopts">${optHTML(q.opts)}</div><div id="fb"></div></div>
      <button class="btn ghost" id="quit">그만하기</button>`;
    $("#quit").onclick = () => { sess = null; nav(`#vocab/${d.lang}`); };
    view.querySelector(".qopts").onclick = e => {
      const b = e.target.closest(".opt"); if (!b || q.done) return;
      q.done = true;
      const o = q.opts[+b.dataset.i];
      view.querySelectorAll(".opt").forEach((x, i) => q.opts[i].ok && x.classList.add("right"));
      if (!o.ok) b.classList.add("wrong"); else s.ok++;
      recordForm(d, q.f, o.ok);
      if (!o.ok) s.wrong.push(w.id);
      const rule = how(d, w, q.f);
      if (cloze) { $("#sent").innerHTML = `${rb(parts0(q))}<mark class="tg">${rb(w.forms[q.f])}</mark>${rb(parts1(q))}`; playPath(`audio/vocab/ja/${w.id}-${q.n + 1}.m4a`); }
      const ex = !cloze && w.ex.find(x => x.form === q.f);
      $("#fb").innerHTML = `<div class="fb ${o.ok ? "ok" : "bad"}"><b>${o.ok ? "✅ 정답!" : "❌ 정답은 "}${o.ok ? "" : `<span lang="ja">${rb(w.forms[q.f])}</span>`}</b>
        ${rule ? `<div class="rule">🔎 규칙: ${esc(rule)}</div>` : ""}
        ${ex ? `<div class="vex"><div class="vj" lang="ja">${rb(ex.ja)}</div><div class="ko">${esc(ex.ko)}</div></div>` : ""}
        <button class="btn" id="next">${s.i + 1 >= s.n ? "결과 보기" : "다음 문제"}</button></div>`;
      $("#next").onclick = () => { s.i++; s.q = null; qView(d); };
    };
  }
  const parts0 = q => q.e.ja.split(/\*\*.+?\*\*/)[0];
  const parts1 = q => q.e.ja.split(/\*\*.+?\*\*/)[1] || "";

  function qDone(d) {
    const s = sess; sess = null;
    const weak = [...new Set(s.wrong)].map(id => d.byId[id]);
    view.innerHTML = `<div class="done-banner"><div class="big">${s.ok >= s.n * 0.8 ? "🎉" : "💪"}</div><h2 style="margin:6px 0">${s.n}문제 중 ${s.ok}개 정답</h2>
      <p class="muted">${s.ok === s.n ? "완벽해요!" : weak.length ? "틀린 단어는 활용표에서 다시 확인해 보세요." : ""}</p></div>
      ${weak.length ? `<div class="list">${weak.map(w => `<a class="row" href="#vocab/${d.lang}/pack/${w.pack}"><span class="grow"><span lang="ja">${rb(w.w)}</span><small>${esc(w.ko)}</small></span></a>`).join("")}</div>` : ""}
      <button class="btn" id="again">한 번 더</button><a class="btn ghost" href="#vocab/${d.lang}">어휘 홈으로</a>`;
    $("#again").onclick = () => (s.kind === "cloze" ? startCloze(d, s.arg) : startDrill(d, s.arg));
  }

  // ---------- 레벨테스트 ----------
  const VOICE = { か: "が", き: "ぎ", く: "ぐ", け: "げ", こ: "ご", さ: "ざ", し: "じ", す: "ず", せ: "ぜ", そ: "ぞ", た: "だ", ち: "じ", つ: "ず", て: "で", と: "ど", は: "ば", ひ: "び", ふ: "ぶ", へ: "べ", ほ: "ぼ" };
  const UNVOICE = Object.fromEntries(Object.entries(VOICE).map(([a, b]) => [b, a]));
  function mutations(k) {
    const a = [...k], out = new Set();
    a.forEach((c, i) => {
      const rep = x => out.add(a.slice(0, i).join("") + x + a.slice(i + 1).join(""));
      if (VOICE[c]) rep(VOICE[c]);
      if (UNVOICE[c]) rep(UNVOICE[c]);
      if (c === "う" && i > 0) out.add(a.slice(0, i).join("") + a.slice(i + 1).join(""));        // 장음 빼기
      if (c === "っ") out.add(a.slice(0, i).join("") + a.slice(i + 1).join(""));                   // 촉음 빼기
      if (i > 0 && i < a.length - 1 && "おこそとのほもよろごぞどぼぽ".includes(c)) out.add(a.slice(0, i + 1).join("") + "う" + a.slice(i + 1).join(""));   // 장음 넣기
      if (i + 1 < a.length) out.add(a.slice(0, i).join("") + a[i + 1] + a[i] + a.slice(i + 2).join("")); // 순서 바꾸기
    });
    out.delete(k);
    return shuffle([...out]);
  }
  const toks = ko => ko.replace(/\([^)]*\)/g, "").split(/[,\/·\s~]+/).filter(Boolean).map(t => t.replace(/(하다|이다|다)$/, "")).filter(t => t.length);
  const sameKind = (a, b) => gk(a.pos) === gk(b.pos) || (a.pos === "n" && b.pos === "n");

  function buildTest(d) {
    const W = d.words, used = new Set();
    const take = (t, filter, n) => {
      const got = shuffle(W.filter(w => w.tier === t && !used.has(w.id) && filter(w))).slice(0, n);
      got.forEach(w => used.add(w.id)); return got;
    };
    const near = (w, pred) => shuffle(W.filter(x => x.id !== w.id && Math.abs(x.tier - w.tier) <= 1 && pred(x)));
    const qs = [];
    const spec = [["mean", [5, 5, 4], () => true], ["prod", [3, 4, 3], () => true], ["conj", [2, 3, 3], w => w.forms && w.drill.length], ["read", [2, 3, 3], w => /[一-鿿]/.test(pl(w.w)) && kn(w.w).length >= 3]];
    spec.forEach(([type, counts, filter]) => {
      [1, 2, 3].forEach(t => take(t, filter, counts[t - 1]).forEach(w => {
        const q = { type, w, tier: w.tier };
        if (type === "mean") {
          const my = new Set(toks(w.ko));
          const ds = near(w, x => sameKind(w, x) && !toks(x.ko).some(t => my.has(t))).slice(0, 3);
          q.opts = shuffle([{ t: esc(short(w.ko)), ok: true }, ...ds.map(x => ({ t: esc(short(x.ko)), ok: false }))]);
        } else if (type === "prod") {
          const ds = near(w, x => sameKind(w, x) && pl(x.w) !== pl(w.w)).slice(0, 3);
          { const ws = [w, ...ds].map(x => x.w), f = new Set(ws.map(pl)).size < ws.length; // 글자가 같은 보기가 있을 때만 후리가나 고정
            q.opts = shuffle([{ t: f ? rbf(w.w) : rb(w.w), ok: true }, ...ds.map(x => ({ t: f ? rbf(x.w) : rb(x.w), ok: false }))]); }
        } else if (type === "conj") {
          q.f = shuffle(w.drill)[0];
          const os = options(w, q.f), f = new Set(os.map(o => pl(o.t))).size < os.length; // 읽기만 다른 보기(来る)는 후리가나 고정
          q.opts = os.map(o => ({ t: f ? rbf(o.t) : rb(o.t), ok: o.ok }));
        } else {
          const ms = mutations(kn(w.w)).slice(0, 3);
          q.opts = shuffle([{ t: esc(kn(w.w)), ok: true }, ...ms.map(m => ({ t: esc(m), ok: false }))]);
        }
        qs.push(q);
      }));
    });
    return qs;
  }
  const SEC = { mean: "① 뜻 맞히기", prod: "② 일본어로 말하기", conj: "③ 활용", read: "④ 한자 읽기" };
  function startTest(d) {
    sess = { kind: "test", lang: d.lang, qs: buildTest(d), i: 0, ans: [] };
    nav(`#vocab/${d.lang}/test`);
  }
  function testView(d) {
    const s = sess, q = s.qs[s.i];
    if (!q) return finishTest(d);
    const w = q.w; let body;
    if (q.type === "mean") body = `<div class="vbig" lang="ja">${rb(w.w)}</div><p class="ask">뜻은?</p>`;
    else if (q.type === "prod") body = `<div class="ko vk">${esc(short(w.ko))}</div><p class="ask">일본어로 알맞은 것은? <small>(${esc(posName(d, w))})</small></p>`;
    else if (q.type === "conj") { const lab = d.labels[gk(w.pos)][q.f]; body = `<div class="vbig" lang="ja">${rb(w.w)}</div><div class="ko vk">${esc(w.ko)}</div><p class="ask">👉 <b>${esc(lab[0])}</b> <small>${esc(lab[1])}</small></p>`; }
    else body = `<div class="vbig" lang="ja">${esc(pl(w.w))}</div><p class="ask">읽는 법은?</p>`;
    view.innerHTML = `<p class="muted">${s.i + 1} / ${s.qs.length} · ${SEC[q.type]}</p>
      <div class="bar" style="margin-bottom:14px"><i style="width:${(s.i / s.qs.length) * 100}%"></i></div>
      <div class="card">${body}<div class="qopts">${q.opts.map((o, i) => `<button class="opt" lang="ja" data-i="${i}">${o.t}</button>`).join("")}
        <button class="opt dk" data-i="-1">모르겠어요</button></div></div>
      <button class="btn ghost" id="quit">테스트 그만하기</button>`;
    $("#quit").onclick = () => { if (confirm("테스트를 그만할까요? 지금까지의 답은 저장되지 않아요.")) { sess = null; nav(`#vocab/${d.lang}`); } };
    view.querySelector(".qopts").onclick = e => {
      const b = e.target.closest(".opt"); if (!b) return;
      const i = +b.dataset.i;
      s.ans[s.i] = { ok: i >= 0 && q.opts[i].ok, unk: i < 0 };
      s.i++; testView(d); scrollTo(0, 0);
    };
  }
  function recommend(d, level, conjAcc) {
    const t = Math.min(level, 3), score = p => p.themes.filter(x => USER_THEMES.includes(x)).length;
    const sorted = ts => d.packs.filter(p => p.tier === ts).sort((a, b) => score(b) - score(a));
    const rec = sorted(t).slice(0, 3).map(p => p.id);
    if (level < 3) { const nx = sorted(t + 1)[0]; if (nx) rec.push(nx.id); }
    if (conjAcc != null && conjAcc < 0.6 && !rec.includes(CONJ_PACK)) rec.unshift(CONJ_PACK);
    return rec;
  }
  function finishTest(d) {
    const s = sess, V = vs(d.lang);
    const tier = [[0, 0], [0, 0], [0, 0]], types = { mean: [0, 0], prod: [0, 0], conj: [0, 0], read: [0, 0] }, missed = [];
    s.qs.forEach((q, i) => {
      const a = s.ans[i] || { ok: false, unk: true };
      types[q.type][1]++; if (a.ok) types[q.type][0]++;
      if (q.type !== "conj") { tier[q.tier - 1][1]++; if (a.ok) tier[q.tier - 1][0]++; }
      if (!a.ok) missed.push(q.w.id);
      else if ((q.type === "mean" || q.type === "prod") && !V.w[q.w.id]) V.w[q.w.id] = { s: 2, l: today(), n: today() }; // 아는 단어: 7일 뒤 다시 확인
    });
    const acc = t => (tier[t][1] ? tier[t][0] / tier[t][1] : 1);
    const level = acc(0) < 0.6 ? 1 : acc(1) < 0.6 ? 2 : acc(2) < 0.75 ? 3 : 4;
    const conjAcc = types.conj[1] ? types.conj[0] / types.conj[1] : null;
    const rec = recommend(d, level, conjAcc);
    const c = s.ans.filter(a => a && a.ok).length;
    V.tests.unshift({ d: today(), n: s.qs.length, c, tier, types, level, rec, missed });
    V.tests = V.tests.slice(0, 5);
    V.rec = rec;
    V.prio = [...new Set([...missed, ...V.prio])].filter(id => !V.w[id] || V.w[id].s < 2);
    save(); sess = null;
    nav(`#vocab/${d.lang}/result`);
  }
  function resultView(d) {
    const V = vs(d.lang), r = V.tests[0];
    if (!r) return nav(`#vocab/${d.lang}`);
    const bar = (label, a) => `<div class="facc"><span>${label}</span><div class="bar"><i style="width:${pct(a[0], a[1])}%"></i></div><b>${a[1] ? pct(a[0], a[1]) + "%" : "-"}</b></div>`;
    const tp = r.types, acc = k => (tp[k][1] ? tp[k][0] / tp[k][1] : null);
    const adv = [];
    if (r.level === 1) adv.push("학원에서 배운 기본 단어를 더 탄탄히 하는 게 우선이에요. 1단계 팩에서 활용(て형·ない형)을 입에 붙여 보세요.");
    if (r.level === 2) adv.push("기본은 탄탄해요! 여행·친구 대화에 바로 쓰는 2단계 단어를 넓힐 때예요.");
    if (r.level === 3) adv.push("일상 단어는 잘 알아요. 표현이 풍부해지는 3단계(N3 단어)에 도전해 보세요.");
    if (r.level === 4) adv.push("지금 단어장은 거의 다 알고 있어요. 다음 단계 단어를 추가해 달라고 요청해 주세요!");
    if (acc("mean") != null && acc("prod") != null && acc("prod") < acc("mean") - 0.2) adv.push("뜻은 아는데 일본어로 꺼내기는 약해요 → 카드에서 '일본어로 말하기' 모드를 자주 해 주세요. (아는 단어도 복습할 때 말하기로 나와요.)");
    if (acc("conj") != null && acc("conj") < 0.6) adv.push("활용(변화형)이 약해요 → '활용이 헷갈리는 말' 팩과 🔁 활용 연습을 먼저 하세요.");
    if (acc("read") != null && acc("read") < 0.6) adv.push("한자 읽기가 약해요 → 후리가나를 켜 두고 단어를 읽는 습관을 들이세요.");
    const copy = `일본어 어휘 레벨테스트 ${r.d} · 정답 ${r.c}/${r.n} · 판정: ${LEVEL_NAME[r.level]} · 1단계 ${pct(r.tier[0][0], r.tier[0][1])}% · 2단계 ${pct(r.tier[1][0], r.tier[1][1])}% · 3단계 ${pct(r.tier[2][0], r.tier[2][1])}% · 뜻 ${pct(tp.mean[0], tp.mean[1])}% · 말하기 ${pct(tp.prod[0], tp.prod[1])}% · 활용 ${pct(tp.conj[0], tp.conj[1])}% · 한자읽기 ${pct(tp.read[0], tp.read[1])}% · 틀린 단어: ${r.missed.map(id => pl(d.byId[id].w)).join(", ")}`;
    view.innerHTML = `<a class="muted" href="#vocab/${d.lang}">← 어휘 홈</a>
      <div class="done-banner" style="margin-top:8px"><div class="big">📏</div><h2 style="margin:6px 0">${esc(LEVEL_NAME[r.level])} 단계</h2><p class="muted">${r.d} · ${r.n}문제 중 ${r.c}개 정답</p></div>
      <div class="card"><h3>단계별 정답률</h3>${bar("1단계 기초", r.tier[0])}${bar("2단계 일상", r.tier[1])}${bar("3단계 N3", r.tier[2])}</div>
      <div class="card"><h3>영역별 정답률</h3>${bar("뜻 맞히기", tp.mean)}${bar("일본어로 말하기", tp.prod)}${bar("활용", tp.conj)}${bar("한자 읽기", tp.read)}</div>
      <div class="card"><h3>💡 학습 방향</h3>${adv.map(a => `<p style="margin:6px 0">• ${esc(a)}</p>`).join("")}</div>
      <h3 class="tier">⭐ 추천 단어 팩 (이 순서로!)</h3>
      <div class="list">${r.rec.map(id => packRow(d, d.packById[id])).join("")}</div>
      ${r.missed.length ? `<div class="card"><h3>틀리거나 모른 단어 ${r.missed.length}개</h3><p class="muted">카드 학습에서 가장 먼저 나와요.</p>
        <div class="vmiss">${r.missed.map(id => `<span lang="ja">${rb(d.byId[id].w)}</span>`).join("")}</div></div>` : ""}
      <button class="btn" id="goCards">🃏 틀린 단어부터 카드 학습</button>
      <button class="btn ghost" id="copy">📋 결과 복사 (Claude에게 보여 주면 맞춤 단어를 더 만들어요)</button>
      <button class="btn ghost" id="retest">다시 테스트</button>`;
    $("#goCards").onclick = () => { if (startCards(d, d.words, 5)) nav(`#vocab/${d.lang}/card`); };
    $("#retest").onclick = () => startTest(d);
    $("#copy").onclick = async e => {
      try { await navigator.clipboard.writeText(copy); e.target.textContent = "✅ 복사됐어요! 채팅에 붙여넣어 주세요"; }
      catch (err) { prompt("아래 내용을 복사해 주세요", copy); }
    };
  }

  // ---------- 활용 규칙 ----------
  function rulesView(d) {
    const col = (list, keys, LB) => `<div class="tscroll"><table class="rtab"><tr><th></th>${keys.map(k => `<th>${esc(LB[k][0])}</th>`).join("")}</tr>
      ${list.map(x => `<tr><th lang="ja">${rb(x.w)}<small>${esc(x.ko)}</small></th>${keys.map(k => `<td lang="ja">${rb(x.forms[k] || "")}</td>`).join("")}</tr>`).join("")}</table></div>`;
    const dm = pos => d.demo.filter(x => x.pos === pos);
    view.innerHTML = `<a class="muted" href="#vocab/${d.lang}">← 어휘 홈</a>
      <div class="card" style="margin-top:8px"><h3>📐 활용 규칙 한눈에</h3><p class="muted">표를 옆으로 밀어서 볼 수 있어요. 규칙을 외우기보다, 🔁 활용 연습으로 입에 붙이는 게 빨라요.</p></div>
      <div class="card"><h3>① 동사 그룹 구분</h3>
        <p style="margin:6px 0"><b>3그룹(불규칙)</b> 〜する(명사+する), 来る — 이 둘뿐이에요.</p>
        <p style="margin:6px 0"><b>2그룹(1단)</b> 끝이 <b>る</b>이고 그 앞이 <b>い단·え단</b> 소리: 食べる, 見る, 起きる, 寝る</p>
        <p style="margin:6px 0"><b>1그룹(5단)</b> 나머지 전부: 買う · 書く · 泳ぐ · 話す · 待つ · 死ぬ · 遊ぶ · 読む · 乗る</p>
        <p class="note" style="margin-top:8px">⚠️ 모양은 2그룹인데 1그룹인 동사: <b>帰る・入る・走る・知る・切る・要る</b> — 帰らない/帰って처럼 변해요.</p></div>
      <div class="card"><h3>② 1그룹 (끝글자가 바뀌어요)</h3>${col(dm("v1"), ["dict", "masu", "nai", "te", "ta", "pot", "vol", "ba"], d.labels.v)}</div>
      <div class="card"><h3>③ 2그룹 · 3그룹</h3><p class="muted">2그룹은 る만 떼고 붙이면 끝! 3그룹은 통째로 외워요.</p>${col([...dm("v2"), ...dm("v3")], ["dict", "masu", "nai", "te", "ta", "pot", "vol", "ba"], d.labels.v)}</div>
      <div class="card"><h3>④ い형용사</h3><p class="muted">い를 빼고 〜くない / 〜かった / 〜くて. 예외는 いい → よ.</p>${col(dm("i"), ["dict", "neg", "past", "pastneg", "te", "adv", "ba"], d.labels.i)}</div>
      <div class="card"><h3>⑤ な형용사</h3><p class="muted">단어 뒤에 붙는 말만 바뀌어요 (だ/じゃない/だった/で/に/な).</p>${col(dm("na"), ["dict", "neg", "past", "pastneg", "te", "adv", "attr", "ba"], d.labels.na)}</div>
      <div class="card"><h3>⑥ 외워 둘 예외</h3>
        <p style="margin:6px 0">• 行く → 行<b>って</b>/行<b>った</b> (行いて ✕)</p>
        <p style="margin:6px 0">• ある → <b>ない</b> (あらない ✕)</p>
        <p style="margin:6px 0">• いい → <b>よ</b>くない / <b>よ</b>かった (いくない ✕)</p>
        <p style="margin:6px 0">• 来る → きます / <b>こ</b>ない / きて (읽기가 바뀜)</p>
        <a class="btn ghost" href="#vocab/${d.lang}/pack/${CONJ_PACK}" style="margin-top:10px">⚠️ 활용이 헷갈리는 말 팩으로</a></div>`;
  }

  // ---------- 라우팅 ----------
  function render(h) {
    const [, lang = "ja", sub, arg] = h.split("/");
    const ready = LANGS.find(l => l.key === lang && l.ready);
    if (!ready) return nav("#vocab/ja");
    if (!DATA[lang]) {
      view.innerHTML = `<p class="muted">단어장을 불러오는 중…</p>`;
      load(lang).then(() => { if (location.hash === h) render(h); }).catch(() => { view.innerHTML = `<p class="muted">단어장을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>`; });
      return;
    }
    const d = DATA[lang];
    switch (sub) {
      case undefined: return home(d);
      case "pack": return packPage(d, arg);
      case "rules": return rulesView(d);
      case "result": return resultView(d);
      case "drill": return drillSetup(d, arg || "all", "drill");
      case "cloze": return drillSetup(d, arg || "all", "cloze");
      case "card": return sess && sess.kind === "card" ? cardView(d) : nav(`#vocab/${lang}`);
      case "speak": return sess && sess.kind === "speak" ? speakView(d) : nav(`#vocab/${lang}`);
      case "run": return sess && (sess.kind === "drill" || sess.kind === "cloze") ? qView(d) : nav(`#vocab/${lang}`);
      case "test": return sess && sess.kind === "test" ? testView(d) : nav(`#vocab/${lang}`);
      default: return home(d);
    }
  }

  view.addEventListener("click", e => {
    if (!location.hash.startsWith("#vocab")) return;
    const mk = e.target.closest(".mk"); if (mk) return mk.classList.toggle("hid");
    const lb = e.target.closest("[data-vlang]"); if (lb) return nav(`#vocab/${lb.dataset.vlang}`);
    const dr = e.target.closest("[data-vdrill]"); if (dr) return nav(`#vocab/ja/drill/${dr.dataset.vdrill}`);
  });

  window.L3vocab = { render, _data: DATA };
})();
