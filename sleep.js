/* 수면 탭 — 잔잔한 이야기를 딱 한 번만 재생 (반복 없음, 꺼짐 타이머) */
(() => {
  const L3 = window.L3, { view, esc } = L3, $ = s => document.querySelector(s);
  // 음성을 새로 만들면 v 숫자를 올리고 파일 이름도 맞추기 (휴대폰에 저장된 옛 파일을 안 쓰게)
  const STORIES = [
    { id: "night-train", v: 2, group: "잔잔한 이야기", emoji: "🚂", title: "밤기차", min: 40, desc: "밤기차를 타고 바닷가 여관에 도착해 잠드는 이야기" },
    { id: "burgundy", v: 1, group: "와인", emoji: "🍷", title: "부르고뉴, 포도밭의 사계절", min: 44, desc: "와인 생산자 마리와 함께 보내는 부르고뉴의 한 해" },
    { id: "paris-1976", v: 2, group: "와인", emoji: "🏆", title: "파리의 심판", min: 31, desc: "1976년, 캘리포니아 와인이 프랑스 와인을 이긴 날" },
    { id: "france-tour", v: 1, group: "와인", emoji: "🚆", title: "프랑스 와인 기차 여행", min: 27, desc: "보르도, 루아르, 샹파뉴, 알자스, 론, 프로방스를 지나는 여행" },
    { id: "old-world", v: 1, group: "와인", emoji: "🐓", title: "구대륙 와인 여행", min: 29, desc: "이탈리아, 스페인, 독일의 와인과 전해 오는 이야기" },
    { id: "new-world", v: 1, group: "와인", emoji: "🌎", title: "신대륙 와인 여행", min: 25, desc: "미국, 남미, 호주, 뉴질랜드, 남아프리카의 와인 이야기" },
    { id: "le-mans", v: 1, group: "모터스포츠", emoji: "🏁", title: "르망 24시", min: 25, desc: "하루를 꼬박 달리는 경주, 밤과 새벽의 풍경" },
    { id: "nurburgring", v: 1, group: "모터스포츠", emoji: "🌲", title: "뉘르부르크링", min: 24, desc: "숲속의 긴 길, 초록 지옥이라 불리는 서킷 이야기" },
    { id: "f1-2026", v: 1, group: "모터스포츠", emoji: "🏎️", title: "F1 2026 시즌", min: 24, desc: "새 규칙과 가장 젊은 챔피언, 한 해를 돌아보는 이야기" },
    { id: "voyager", v: 1, group: "우주", emoji: "🛰️", title: "보이저호의 여행", min: 24, desc: "가장 먼 곳까지 간 작은 탐사선 이야기" },
    { id: "solar-system", v: 1, group: "우주", emoji: "🪐", title: "태양계 산책", min: 25, desc: "태양에서 명왕성까지 걸어갔다 돌아오는 이야기" },
    { id: "self-intro", v: 1, group: "내 이야기", emoji: "🙋", title: "자기소개", min: 9, desc: "사는 곳, 하는 일, 취미를 소개하는 연습용 문장" },
    { id: "my-job", v: 1, group: "내 이야기", emoji: "🔬", title: "내가 하는 일", min: 24, desc: "반도체 설비 엔지니어의 일을 쉽게 풀어낸 이야기" },
  ];
  STORIES.forEach(s => { s.file = `audio/sleep/${s.id}-v${s.v}.m4a`; });
  const LN = { en: "영어", ja: "일본어", fr: "프랑스어" };
  const opt = Object.assign({ ko: false, yomi: false }, L3.S.sleep); // 자막 설정 (기기에 저장)
  const TIMERS = [[0, "끝까지"], [15, "15분"], [30, "30분"]];
  const FADE = 20; // 타이머가 끝나기 전 소리가 서서히 줄어드는 시간(초)
  const st = { cur: null, state: "idle", timer: 0, left: 0, deadline: 0, msg: "", job: 0, subs: null, line: -1 };
  let audio = null, url = null;
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const here = () => location.hash === "#sleep";

  function ensure() {
    if (audio) return;
    audio = new Audio(); audio.loop = false;
    audio.addEventListener("play", () => { st.state = "on"; if (st.timer) st.deadline = Date.now() + st.left * 1000; paint(); });
    audio.addEventListener("pause", () => {
      if (st.state !== "on") return;
      st.state = "paused"; if (st.timer) st.left = Math.max(1, (st.deadline - Date.now()) / 1000); paint();
    });
    audio.addEventListener("ended", () => stop("이야기가 끝났어요. 잘 자요 🌙"));
    audio.addEventListener("error", () => { if (st.cur) stop("재생하지 못했어요. 다시 눌러 주세요."); });
    audio.addEventListener("timeupdate", tick);
  }
  // 화면이 꺼져 있어도 재생 중에는 timeupdate 가 계속 와서 타이머가 동작해요
  function tick() {
    if (st.state === "on" && st.timer) {
      const left = (st.deadline - Date.now()) / 1000;
      if (left <= 0) return stop("타이머가 끝나서 멈췄어요. 잘 자요 🌙");
      audio.volume = Math.min(1, left / FADE);
    }
    paint();
  }
  function setTimer(min) {
    st.timer = min; st.left = min * 60; st.deadline = Date.now() + st.left * 1000;
    if (audio) audio.volume = 1;
    render();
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
    st.cur = s; st.state = "loading"; st.left = st.timer * 60; st.msg = ""; st.subs = null; st.line = -1; render();
    fetch(`data/sleep/${s.id}.json`).then(r => r.ok ? r.json() : null).then(j => { if (job === st.job) { st.subs = j; st.line = -1; paint(); } }).catch(() => {});
    let b;
    try { b = await getBlob(s.file, p => { if (job === st.job && here() && $("#sl-msg")) $("#sl-msg").textContent = `처음 한 번만 내려받는 중… ${p}%`; }); }
    catch (e) { if (job === st.job) stop("내려받지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."); return; }
    if (job !== st.job) return; // 그 사이 정지했으면 무시
    url = URL.createObjectURL(b); audio.src = url; audio.volume = 1; st.state = "paused"; media(s);
    audio.play().catch(() => {}); render();
  }
  function stop(msg) {
    st.job++; st.cur = null; st.state = "idle"; st.msg = msg || "";
    if (audio) { audio.pause(); audio.removeAttribute("src"); audio.load(); audio.volume = 1; }
    if (url) { URL.revokeObjectURL(url); url = null; }
    if ("mediaSession" in navigator) navigator.mediaSession.metadata = null;
    L3.bindMedia();
    if (here()) render();
  }
  const seek = d => { if (audio && st.cur && audio.duration) { audio.currentTime = Math.min(audio.duration - 1, Math.max(0, audio.currentTime + d)); paint(); } };
  const toggle = () => audio.paused ? audio.play().catch(() => {}) : audio.pause();
  function media(s) { // 잠금화면 조작
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession, on = (k, f) => { try { ms.setActionHandler(k, f); } catch (e) {} };
    ms.metadata = new MediaMetadata({ title: s.title, artist: "하루 세 언어 · 수면", artwork: [{ src: "icons/icon-512.png", sizes: "512x512", type: "image/png" }] });
    on("play", () => audio.play()); on("pause", () => audio.pause()); on("stop", () => stop(""));
    on("nexttrack", null); on("previoustrack", null);
    on("seekbackward", () => seek(-10)); on("seekforward", () => seek(10));
  }
  // 지금 읽는 문장을 화면에 보여주기. 한 줄 = [시작 초, 언어, 문장, 한국어, 장면 번호]
  function caption(t) {
    const box = $("#sl-cap"); if (!box || !st.subs) return;
    const L = st.subs.lines; let i = st.line >= 0 && L[st.line][0] <= t + .05 ? st.line : 0;
    while (i + 1 < L.length && L[i + 1][0] <= t + .05) i++;
    if (i === st.line && box.dataset.i === String(i)) return;
    st.line = i; box.dataset.i = i;
    const [, lang, tx, ko, sc] = L[i];
    box.innerHTML = `<div class="sl-sc">${sc + 1}. ${esc(st.subs.scenes[sc])} · ${LN[lang]}</div><p class="sl-tx" lang="${lang}">${lang === "ja" ? L3.ruby(tx) : esc(tx)}</p><p class="sl-ko">${esc(ko)}</p>`;
  }
  function setOpt(k) { opt[k] = !opt[k]; L3.S.sleep = { ...opt }; L3.save(); applyOpt(); }
  function applyOpt() {
    const box = $("#sl-cap"); if (box) { box.classList.toggle("ko", opt.ko); box.classList.toggle("yomi", opt.yomi); }
    view.querySelectorAll("[data-opt]").forEach(b => b.setAttribute("aria-pressed", opt[b.dataset.opt]));
  }
  function paint() {
    if (!here() || !st.cur || !$("#sl-pp")) return;
    const d = audio.duration || st.cur.min * 60, t = audio.currentTime || 0, on = !audio.paused;
    $("#sl-pp").textContent = on ? "⏸" : "▶"; $("#sl-pp").setAttribute("aria-label", on ? "일시정지" : "재생");
    $("#sl-prog").style.width = `${t / d * 100}%`;
    if (st.state === "loading") return;
    caption(t);
    const left = st.timer ? (on ? (st.deadline - Date.now()) / 1000 : st.left) : 0;
    $("#sl-msg").textContent = `${fmt(t)} / ${fmt(d)}` + (st.timer ? ` · ${Math.max(1, Math.ceil(left / 60))}분 뒤 꺼짐` : " · 끝나면 꺼짐");
  }
  function render() {
    const c = st.cur, busy = st.state === "loading";
    view.innerHTML = `
      ${c ? "" : `<div class="card"><h3>🌙 수면</h3><p class="muted">한 번만 재생하고 스스로 꺼져요. 재생한 뒤 화면을 꺼도 계속 들려요.</p></div>`}
      ${c ? `<div class="card player"><div class="now">${c.emoji} ${esc(c.title)}</div>
          <div class="bar"><i id="sl-prog"></i></div>
          <div class="ctrl"><button id="sl-b" class="sk" aria-label="10초 뒤로" ${busy ? "disabled" : ""}>−10<small>초</small></button><button id="sl-pp" class="main" aria-label="재생" ${busy ? "disabled" : ""}>▶</button><button id="sl-f" class="sk" aria-label="10초 앞으로" ${busy ? "disabled" : ""}>+10<small>초</small></button></div>
          <p class="muted" id="sl-msg" style="text-align:center;margin:0">${busy ? "준비하는 중…" : ""}</p>
          <div class="sl-timer sl-opt" role="group" aria-label="자막 설정"><button data-opt="ko">한국어 해설</button><button data-opt="yomi">요미가나</button></div>
          <div class="sl-cap" id="sl-cap"></div>
          <button class="btn ghost" id="sl-stop" style="margin:0">⏹ 정지</button></div>`
        : (st.msg ? `<p class="muted" role="status">${esc(st.msg)}</p>` : "")}
      <div class="sl-label" id="sl-tl">꺼짐 타이머</div>
      <div class="sl-timer" role="group" aria-labelledby="sl-tl">${TIMERS.map(([m, l]) => `<button data-min="${m}" aria-pressed="${st.timer === m}">${l}</button>`).join("")}</div>
      ${c ? "" : STORIES.map((s, i) => `${i && STORIES[i - 1].group === s.group ? "" : `<div class="sl-label">${esc(s.group)}</div>`}<button class="sl-story" data-story="${s.id}"><b>${s.emoji} ${esc(s.title)} <small>${s.min}분</small></b><span>${esc(s.desc)}</span></button>`).join("")}`;
    view.querySelectorAll("[data-min]").forEach(b => b.onclick = () => setTimer(+b.dataset.min));
    view.querySelectorAll("[data-opt]").forEach(b => b.onclick = () => setOpt(b.dataset.opt)); applyOpt();
    view.querySelectorAll("[data-story]").forEach(b => b.onclick = () => start(b.dataset.story));
    if (c) { $("#sl-pp").onclick = toggle; $("#sl-stop").onclick = () => stop(""); $("#sl-b").onclick = () => seek(-10); $("#sl-f").onclick = () => seek(10); paint(); }
  }
  window.L3sleep = { render, stop: () => { if (st.cur) stop(""); }, pause: () => { if (audio && !audio.paused) audio.pause(); } };
})();
