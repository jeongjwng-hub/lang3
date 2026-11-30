/* 기기 간 학습 기록 옮기기 — 코드로 복사해서 다른 기기에서 "합치기".
   서버 없이 동작해요. 합치기는 기록을 더하는 방식이라 이 기기의 기록은 지워지지 않아요. */
(() => {
  const KEY = "lang3-state", BACKUP = "lang3-state-backup", MSG = "lang3-xfer-msg";
  const PREFIX = { gz: "L3S1:", raw: "L3S0:" };
  const LOCAL_ONLY = ["furi"]; // 기기마다 다른 설정(후리가나 켜기/끄기)은 옮기지 않아요
  const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);
  const keys = (...os) => [...new Set(os.flatMap(o => Object.keys(o || {})))];

  // ---------- 합치기 규칙 ----------
  const dateOf = x => (x && x.last) || (x && x.l) || "";
  // 복습 기록 {stage,last} / 어휘 {s,l,n}: 더 최근에 공부한 쪽, 같은 날이면 단계가 높은 쪽
  const newer = (a, b, step) => {
    if (!a) return b; if (!b) return a;
    if (dateOf(a) !== dateOf(b)) return dateOf(a) > dateOf(b) ? a : b;
    return (b[step] || 0) > (a[step] || 0) ? b : a;
  };
  const recMap = (a, b, step) => { const o = {}; keys(a, b).forEach(k => { o[k] = { ...newer((a || {})[k], (b || {})[k], step) }; }); return o; };
  const text = (a = "", b = "") => !b || a === b || a.includes(b) ? a : !a || b.includes(a) ? b : a + "\n— 다른 기기에서 —\n" + b;

  const mergeDone = (a, b) => { const o = { ...a }; keys(b).forEach(k => { o[k] = a && a[k] && a[k] < b[k] ? a[k] : b[k]; }); return o; };
  const mergeNotes = (a, b) => { const o = {}; keys(a, b).forEach(k => { o[k] = text((a || {})[k], (b || {})[k]); }); return o; };
  const mergeMarks = (a, b) => {
    const o = {};
    keys(a, b).forEach(vid => {
      const x = (a || {})[vid] || {}, y = (b || {})[vid] || {}; o[vid] = {};
      keys(x, y).forEach(id => { o[vid][id] = x[id] && y[id] ? { ...y[id], ...x[id], memo: text(x[id].memo, y[id].memo) } : { ...(x[id] || y[id]) }; });
    });
    return o;
  };
  const mergeLang = (a = {}, b = {}) => {
    const w = {};
    keys(a.w, b.w).forEach(id => {
      const x = (a.w || {})[id], y = (b.w || {})[id], r = { ...newer(x, y, "s") };
      const n = [x && x.n, y && y.n].filter(Boolean).sort()[0]; if (n) r.n = n; // 처음 만난 날은 더 이른 쪽
      if ((x && x.p) || (y && y.p)) r.p = { ...newer(x && x.p, y && y.p, "s") }; // 말하기 연습 기록(p)은 따로 합쳐요
      w[id] = r;
    });
    const fs = {};
    keys(a.fs, b.fs).forEach(f => { // 활용 연습 정답률 [맞힌 수, 푼 수]: 많이 푼 쪽
      const x = (a.fs || {})[f], y = (b.fs || {})[f];
      fs[f] = !x ? [...y] : !y ? [...x] : (y[1] > x[1] || (y[1] === x[1] && y[0] > x[0]) ? [...y] : [...x]);
    });
    const seen = new Set(), tests = [...(a.tests || []), ...(b.tests || [])]
      .filter(t => { const k = JSON.stringify(t); return seen.has(k) ? false : seen.add(k); })
      .sort((p, q) => (q.d || "").localeCompare(p.d || "")).slice(0, 5);
    const la = (a.tests || [])[0], lb = (b.tests || [])[0];
    const rec = !la && !lb ? [...new Set([...(a.rec || []), ...(b.rec || [])])] : (lb && (!la || lb.d > la.d) ? b.rec : a.rec) || [];
    const prio = [...new Set([...(a.prio || []), ...(b.prio || [])])].filter(id => !w[id] || w[id].s < 2);
    return { ...b, ...a, w, fs, tests, rec: [...rec], prio };
  };
  const mergeVocab = (a, b) => { const o = {}; keys(a, b).forEach(l => { o[l] = mergeLang((a || {})[l], (b || {})[l]); }); return o; };

  // a = 이 기기, b = 다른 기기에서 온 기록. 새 객체를 돌려줘요.
  function merge(a, b) {
    const o = {};
    keys(a, b).forEach(k => {
      const x = (a || {})[k], y = (b || {})[k];
      if (LOCAL_ONLY.includes(k)) { if (x !== undefined) o[k] = x; return; }
      if (k === "done") o[k] = mergeDone(x, y);
      else if (k === "rev") o[k] = recMap(x, y, "stage");
      else if (k === "tb") o[k] = recMap(x, y, "stage");
      else if (k === "notes") o[k] = mergeNotes(x, y);
      else if (k === "tbMark") o[k] = mergeMarks(x, y);
      else if (k === "v") o[k] = mergeVocab(x, y);
      else if (isObj(x) && isObj(y)) o[k] = { ...y, ...x };   // tbStar, tbPos 등: 같은 항목은 이 기기 것을 남김
      else o[k] = x !== undefined ? x : y;
    });
    return o;
  }

  const summary = s => {
    const n = o => Object.keys(o || {}).length;
    const words = Object.values(s.v || {}).reduce((t, l) => t + n(l && l.w), 0);
    const parts = [`완료한 주제 ${n(s.done)}개`, `어휘 단어 ${words}개`, `타블로 카드 ${n(s.tb) + n(s.tbStar)}개`, `메모 ${Object.values(s.notes || {}).filter(Boolean).length}개`];
    return parts.join(" · ");
  };

  // ---------- 코드 만들기 / 읽기 ----------
  const b64 = bytes => { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = t => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  const ymd = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

  async function encode(state) {
    const s = {}; Object.keys(state).filter(k => !LOCAL_ONLY.includes(k)).forEach(k => { s[k] = state[k]; });
    const bytes = new TextEncoder().encode(JSON.stringify({ v: 1, at: ymd(), s }));
    if (typeof CompressionStream === "function") { try { return PREFIX.gz + b64(await pipe(bytes, new CompressionStream("gzip"))); } catch (e) {} }
    return PREFIX.raw + b64(bytes);
  }
  async function decode(input) {
    const m = String(input || "").match(/L3S[01]:[A-Za-z0-9+/=\s]+/); // 앞뒤에 다른 글자가 붙어도 코드 부분만 찾아요
    if (!m) throw new Error("none");
    const code = m[0].replace(/\s+/g, ""), gz = code.startsWith(PREFIX.gz);
    let bytes = unb64(code.slice(5));
    if (gz) { if (typeof DecompressionStream !== "function") throw new Error("nogz"); bytes = await pipe(bytes, new DecompressionStream("gzip")); }
    const o = JSON.parse(new TextDecoder().decode(bytes));
    if (!o || o.v !== 1 || !isObj(o.s)) throw new Error("bad");
    return o;
  }

  // ---------- 화면 ----------
  const html = () => `
    <details class="card xfer" id="xfer"><summary><b>🔄 폰 ↔ 태블릿 기록 옮기기</b></summary>
      <p class="muted">학습 기록(완료한 주제, 복습 일정, 어휘 단어·레벨테스트, 타블로 카드, 메모)은 기기마다 따로 저장돼요. 코드를 복사해서 다른 기기에서 합칠 수 있어요.</p>
      <ol class="muted xsteps">
        <li>기록을 보낼 기기에서 <b>기록 코드 복사</b>를 눌러요.</li>
        <li>카카오톡 '나와의 채팅' 같은 곳에 붙여넣어 보내요.</li>
        <li>받는 기기에서 그 메시지를 복사해 아래 칸에 붙여넣고 <b>합치기</b>를 눌러요.</li>
      </ol>
      <p class="muted">합치기는 기록을 <b>더하는 것</b>이라 이 기기의 기록이 지워지지 않아요. 양쪽에서 한 번씩 하면 두 기기가 똑같아져요.</p>
      <div class="row2"><button class="btn" data-x="copy">📋 기록 코드 복사</button><button class="btn ghost" data-x="share" hidden>📤 공유하기</button></div>
      <textarea class="xout" readonly hidden aria-label="복사할 기록 코드"></textarea>
      <textarea class="xcode" rows="3" placeholder="다른 기기에서 복사한 기록 코드를 여기에 붙여넣어요" aria-label="붙여넣을 기록 코드"></textarea>
      <button class="btn" data-x="merge">⬇️ 붙여넣은 기록 합치기</button>
      <p class="muted xmsg" role="status"></p>
    </details>`;

  function mount(root) {
    if (!root) return;
    const L3 = window.L3, $ = s => root.querySelector(s), msg = t => { $(".xmsg").textContent = t; };
    let code = "", ready = encode(L3.S).then(c => { code = c; }).catch(() => {}); // 눌렀을 때 바로 복사되게 미리 만들어 둬요
    try { const m = sessionStorage.getItem(MSG); if (m) { sessionStorage.removeItem(MSG); root.open = true; msg(m); } } catch (e) {}
    if (navigator.share) $('[data-x="share"]').hidden = false;

    const showCode = () => { const o = $(".xout"); o.hidden = false; o.value = code; o.focus(); o.select(); };
    root.addEventListener("click", async e => {
      const b = e.target.closest("[data-x]"); if (!b) return;
      if (b.dataset.x === "copy" || b.dataset.x === "share") {
        if (!code) { await ready; if (!code) return msg("기록 코드를 만들지 못했어요."); }
        if (b.dataset.x === "share") {
          try { await navigator.share({ title: "하루 세 언어 기록", text: code }); msg("공유했어요. 받는 기기에서 메시지를 복사해 붙여넣고 합치기를 눌러 주세요."); }
          catch (err) { if (err && err.name !== "AbortError") { showCode(); msg("공유가 안 돼요. 아래 글자를 전체 선택해서 복사해 주세요."); } }
          return;
        }
        try { await navigator.clipboard.writeText(code); $(".xout").hidden = true; msg(`복사했어요 ✓ (${code.length}자) 메시지 칸에 붙여넣어 보내세요.`); }
        catch (err) { showCode(); msg("자동 복사가 안 돼요. 아래 글자를 길게 눌러 전체 선택한 뒤 복사해 주세요."); }
      } else if (b.dataset.x === "merge") {
        let o;
        try { o = await decode($(".xcode").value); }
        catch (err) { return msg(err.message === "none" ? "기록 코드를 찾지 못했어요. '기록 코드 복사'로 만든 글자 전체를 붙여넣어 주세요." : "코드가 올바르지 않거나 중간에 잘렸어요. 다시 복사해서 붙여넣어 주세요."); }
        if (!confirm(`${o.at}에 만든 기록이에요.\n\n${summary(o.s)}\n\n이 기기의 기록에 합칠까요?\n(이 기기의 기록은 지워지지 않아요)`)) return;
        try {
          const before = JSON.stringify(L3.S);
          try { localStorage.setItem(BACKUP, before); } catch (err) {}  // 만일을 위한 되돌림용 사본
          localStorage.setItem(KEY, JSON.stringify(merge(JSON.parse(before), o.s)));
          try { sessionStorage.setItem(MSG, `합쳤어요 ✓ (${summary(o.s)})`); } catch (err) {}
          location.reload();
        } catch (err) { msg("저장하지 못했어요. 저장 공간이 부족할 수 있어요."); }
      }
    });
  }

  const api = { html, mount, merge, encode, decode, summary };
  if (typeof window !== "undefined") window.L3transfer = api;
  if (typeof module !== "undefined") module.exports = api;
})();
