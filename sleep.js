/* 수면 탭 — 잔잔한 이야기를 딱 한 번만 재생 (반복 없음, 꺼짐 타이머) */
(() => {
  const L3 = window.L3, { view, esc } = L3, $ = s => document.querySelector(s);
  // 음성을 새로 만들면 파일 이름의 v 숫자를 올리기 (휴대폰에 저장된 옛 파일을 안 쓰게)
  const STORIES = [
    { id: "night-train", file: "audio/sleep/night-train-v2.m4a", emoji: "🚂", title: "밤기차", min: 40,
      desc: "밤기차를 타고 바닷가 여관에 도착해 잠드는 이야기. 장면마다 영어 → 일본어 → 프랑스어로 들려줘요." },
    { id: "burgundy", file: "audio/sleep/burgundy-v1.m4a", emoji: "🍷", title: "부르고뉴, 포도밭의 사계절", min: 44,
      desc: "와인 생산자 마리의 한 해를 따라가는 부르고뉴 이야기. 일본어는 SJPT에 쓰는 연결 표현과 묘사로 들려줘요." },
  ];
  const TIMERS = [[0, "끝까지"], [15, "15분"], [30, "30분"]];
  const FADE = 20; // 타이머가 끝나기 전 소리가 서서히 줄어드는 시간(초)
  const st = { cur: null, state: "idle", timer: 0, left: 0, deadline: 0, msg: "", job: 0 };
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
    st.cur = s; st.state = "loading"; st.left = st.timer * 60; st.msg = ""; render();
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
  function paint() {
    if (!here() || !st.cur || !$("#sl-pp")) return;
    const d = audio.duration || st.cur.min * 60, t = audio.currentTime || 0, on = !audio.paused;
    $("#sl-pp").textContent = on ? "⏸" : "▶"; $("#sl-pp").setAttribute("aria-label", on ? "일시정지" : "재생");
    $("#sl-prog").style.width = `${t / d * 100}%`;
    if (st.state === "loading") return;
    const left = st.timer ? (on ? (st.deadline - Date.now()) / 1000 : st.left) : 0;
    $("#sl-msg").textContent = `${fmt(t)} / ${fmt(d)}` + (st.timer ? ` · ${Math.max(1, Math.ceil(left / 60))}분 뒤 꺼짐` : " · 끝나면 꺼짐");
  }
  function render() {
    const c = st.cur, busy = st.state === "loading";
    view.innerHTML = `
      <div class="card"><h3>🌙 수면</h3><p class="muted">한 번만 재생하고 스스로 꺼져요. 재생한 뒤 화면을 꺼도 계속 들려요.</p></div>
      ${c ? `<div class="card player"><div class="now">${c.emoji} ${esc(c.title)}</div>
          <div class="bar"><i id="sl-prog"></i></div>
          <div class="ctrl"><button id="sl-b" class="sk" aria-label="10초 뒤로" ${busy ? "disabled" : ""}>−10<small>초</small></button><button id="sl-pp" class="main" aria-label="재생" ${busy ? "disabled" : ""}>▶</button><button id="sl-f" class="sk" aria-label="10초 앞으로" ${busy ? "disabled" : ""}>+10<small>초</small></button></div>
          <p class="muted" id="sl-msg" style="text-align:center;margin:0">${busy ? "준비하는 중…" : ""}</p>
          <button class="btn ghost" id="sl-stop" style="margin-top:12px">⏹ 정지</button></div>`
        : (st.msg ? `<p class="muted" role="status">${esc(st.msg)}</p>` : "")}
      <div class="sl-label" id="sl-tl">꺼짐 타이머</div>
      <div class="sl-timer" role="group" aria-labelledby="sl-tl">${TIMERS.map(([m, l]) => `<button data-min="${m}" aria-pressed="${st.timer === m}">${l}</button>`).join("")}</div>
      ${c ? "" : STORIES.map(s => `<button class="sl-story" data-story="${s.id}"><b>${s.emoji} ${esc(s.title)} <small>${s.min}분</small></b><span>${esc(s.desc)}</span><em>▶ 재생</em></button>`).join("")}`;
    view.querySelectorAll("[data-min]").forEach(b => b.onclick = () => setTimer(+b.dataset.min));
    view.querySelectorAll("[data-story]").forEach(b => b.onclick = () => start(b.dataset.story));
    if (c) { $("#sl-pp").onclick = toggle; $("#sl-stop").onclick = () => stop(""); $("#sl-b").onclick = () => seek(-10); $("#sl-f").onclick = () => seek(10); paint(); }
  }
  window.L3sleep = { render, stop: () => { if (st.cur) stop(""); }, pause: () => { if (audio && !audio.paused) audio.pause(); } };
})();
