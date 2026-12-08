// LeakBase 프로토타입: 공통 UI + 화면별 동작 (즐겨찾기만 localStorage, 나머지 개인 저장은 Firebase Firestore: js/cloud.js)
const APP_SRC = document.currentScript ? document.currentScript.src : location.href;
document.addEventListener("DOMContentLoaded", async () => {
  const body = document.body, base = body.dataset.base || "", v = document.getElementById("view");
  let ACCIDENTS = [];
  const KEY = "leakbase-ai", ITEMS = ["계정정보", "금융정보", "연락처", "신원정보", "위치·이용기록"];
  const DEF = () => ({ favs: [], recent: [], services: [], checks: {}, cmp: [] });
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // 잠깐 보였다 사라지는 안내 문구(공유 결과 등)
  const notify = (msg, ms) => { let t = document.getElementById("toast"); if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); } t.textContent = msg; t.classList.add("show"); clearTimeout(notify.t); notify.t = setTimeout(() => t.classList.remove("show"), ms || 2200); };
  // 저장값 점검: 배열·객체가 아닌 값(abc, null 등)은 기본값으로 복구한다. 읽기·저장 모두 같은 점검을 거친다.
  const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
  const clean = (o) => {
    const r = isObj(o) ? o : {}, d = DEF();
    ["favs", "recent", "services", "cmp"].forEach((k) => { d[k] = Array.isArray(r[k]) ? r[k] : []; });
    if (isObj(r.checks)) Object.keys(r.checks).forEach((id) => { if (Array.isArray(r.checks[id])) d.checks[id] = r.checks[id]; });
    return d;
  };
  const CLOUD_KEYS = ["recent", "cmp", "services", "checks"]; // DB에 저장하는 4개 항목(즐겨찾기는 localStorage)
  const db = DEF();
  try { db.favs = clean(JSON.parse(localStorage.getItem(KEY) || "{}")).favs; } catch (e) {}
  let cloud = null, cloudOn = true, timer = 0, lastSent = "", warnedLs = false, warnedCloud = false;
  const snap = () => JSON.stringify(CLOUD_KEYS.map((k) => db[k]));
  const cloudFail = () => { if (warnedCloud) return; warnedCloud = true; try { if (sessionStorage.getItem("lb-cloud-warned")) return; sessionStorage.setItem("lb-cloud-warned", "1"); } catch (e) {} notify("저장 서버에 연결하지 못했어요. 이번 접속의 최근·비교·내 서비스·체크리스트는 저장되지 않을 수 있어요"); };
  // 즐겨찾기를 localStorage에 저장한다. 막힌 환경이면 한 번만 안내하고 false를 돌려준다(성공 알림을 띄우지 않기 위해).
  const saveLs = () => { try { localStorage.setItem(KEY, JSON.stringify({ favs: db.favs })); return true; } catch (e) { if (!warnedLs) { warnedLs = true; notify("이 브라우저에서는 저장할 수 없어요. 새로고침하면 사라질 수 있어요"); } return false; } };
  // 바뀐 값이 있으면 DB에 쓴다. DB에 연결되지 않은 접속에서는 쓰지 않고 메모리에만 둔다.
  const flush = () => {
    clearTimeout(timer); timer = 0;
    if (!cloud) return Promise.resolve();
    const s = snap(); if (s === lastSent) return Promise.resolve();
    lastSent = s;
    return cloud.save({ recent: db.recent, cmp: db.cmp, services: db.services, checks: db.checks }).catch((e) => { console.error(e); lastSent = ""; cloudFail(); });
  };
  const save = () => { const ok = saveLs(); if (cloud) { clearTimeout(timer); timer = setTimeout(flush, 300); } return ok; };
  // 페이지를 떠나기 직전에 남은 값이 있으면 바로 저장을 시도한다(이동 직후 값이 끊기는 것을 줄이기 위함)
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });
  const P = (f) => base + "pages/" + f, find = (id) => ACCIDENTS.find((a) => a.id == id);
  const byDate = (a, b) => (b.refDate || "").localeCompare(a.refDate || "");
  const empty = (msg, btn) => `<div class="panel empty"><p>${msg}</p>${btn || ""}</div>`;
  const I = (d) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const ICON = { back: I('<path d="M15 5l-7 7 7 7"/>'), next: I('<path d="M9 5l7 7-7 7"/>'), home: I('<path d="M3 11l9-8 9 8M5 10v10h14V10"/>'), my: I('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>'), list: I('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'), phone: I('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'), grid: I('<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>'), share: I('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/>'), pause: I('<path d="M8 5v14M16 5v14"/>'), play: I('<path d="M7 4l13 8-13 8z"/>'), star: I('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),
    compare: I('<rect x="1.5" y="4" width="6" height="16" rx="1.5"/><rect x="16.5" y="4" width="6" height="16" rx="1.5"/><path d="M9.2 9.5h5.6M12.8 7.5l2 2-2 2M14.8 14.5H9.2M11.2 12.5l-2 2 2 2"/>'), shield: I('<path d="M12 3l8 3v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6z"/><path d="M12 8v5M12 16.2v.01"/>'), close: I('<path d="M6 6l12 12M18 6L6 18"/>') };

  // ── 공통 헤더·하단 탭 ──
  const header = $("app-header");
  // 헤더는 모든 페이지에서 같은 모양(로고 + 부제)으로 고정. 화면 제목·뒤로가기는 헤더 아래 줄에 둠
  header.innerHTML = `<a class="brand" href="${base}index.html"><strong>LeakBase</strong><span>개인정보·보안 유출 사고 아카이브</span></a>`;
  if (body.dataset.title) {
    const showBack = body.dataset.back !== "0";
    const isDetail = body.dataset.page === "detail"; // 상세는 직접 주소로 들어와도 목록으로 돌아가게 함
    const bar = document.createElement("div");
    bar.className = "page-head"; bar.id = "page-head";
    bar.innerHTML = (showBack ? `<a class="icon-btn" id="back" href="${base}${isDetail ? "pages/list.html" : "index.html"}" aria-label="${isDetail ? "목록으로 돌아가기" : "이전 화면으로 돌아가기"}">${ICON.back}</a>` : "") + `<strong class="page-title">${body.dataset.title}</strong>`;
    header.after(bar);
    // 같은 사이트에서 들어왔을 때만 브라우저 뒤로가기(목록 조건·스크롤 유지), 아니면 위 주소로 이동
    if (showBack) $("back").addEventListener("click", (e) => { if (history.length > 1 && document.referrer.startsWith(location.origin)) { e.preventDefault(); history.back(); } });
  }
  const tabs = [["home", "index.html", "홈", ICON.home], ["list", "pages/list.html", "사고 목록", ICON.shield], ["help", "pages/help.html", "신고·상담처", ICON.phone], ["my", "pages/my.html", "내 정보", ICON.my]];
  $("app-nav").innerHTML = tabs.map(([k, h, l, ic]) => `<a href="${base}${h}"${body.dataset.nav === k ? ' aria-current="page"' : ""}>${ic}<span>${l}</span></a>`).join("");

  // ── 카드 ──
  const card = (a, mode) => {
    const href = P("detail.html") + "?id=" + a.id;
    if (mode === "mini") return `<a class="mini-card" href="${href}"><span>${srcChip(a)} <span class="chip tag">${a.category}</span></span><strong>${a.title}</strong><span class="muted">${a.dateText} · ${a.countShort}</span></a>`;
    return `<article class="accident-card has-thumb${db.cmp.includes(a.id) ? " in-cmp" : ""}"><a class="card-thumb" href="${href}" tabindex="-1">${thumb(a)}</a><div class="card-body"><div class="row between"><span class="chip tag">${a.category}</span>${mode === "list" ? cmpBtn(a.id, "small") : ""}</div><a class="card-title" href="${href}">${a.title}</a><div class="card-meta"><span>${esc(a.company)}</span><span>${a.dateText}</span><span>${a.countShort}</span><span>${a.leakedCategories.join("·") || "유출 항목 정보 없음"}</span>${newsOf(a.id).length ? `<span class="news-n">뉴스 ${newsOf(a.id).length}건</span>` : ""}</div></div></article>`;
  };
  const addService = (s) => { s = s.trim(); if (s && !db.services.includes(s)) { db.services.push(s); save(); } };
  // 비교함: 목록 카드·상세의 아이콘 버튼과 하단 바가 같은 db.cmp를 본다(최대 3건, 중복 없음)
  const cmpBtn = (id, extra = "") => { const on = db.cmp.includes(id), t = on ? "비교 담김, 누르면 비교함에서 빼요" : "비교 담기"; return `<button type="button" class="act-btn cmp-btn ${extra}" data-cmp="${id}" aria-pressed="${on}" aria-label="${t}" title="${t}">${ICON.compare}<span class="act-label">비교</span></button>`; };
  // 1건 이상 담으면 하단 탭 바로 위에 비교함 바를 보여 준다(목록·상세). 2건 이상이면 "비교하기"가 켜진다.
  const cmpBar = () => {
    if (body.dataset.page !== "list" && body.dataset.page !== "detail") return;
    let bar = $("cmpbar"); const n = db.cmp.length;
    if (!n) { if (bar) bar.hidden = true; body.classList.remove("has-cmpbar"); return; }
    if (!bar) { bar = document.createElement("div"); bar.id = "cmpbar"; bar.className = "cmp-bar"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "비교함"); document.body.appendChild(bar); }
    const nav = document.querySelector(".bottom-nav"), ready = n >= 2;
    bar.hidden = false; body.classList.add("has-cmpbar"); bar.style.bottom = (nav ? nav.offsetHeight : 60) + "px"; document.documentElement.style.setProperty("--navh", (nav ? nav.offsetHeight : 60) + "px");
    bar.innerHTML = `<span class="cmp-count">${ICON.compare}<b>비교함 ${n}/3</b>${ready ? "" : "<small>1건 더 담으면 비교할 수 있어요</small>"}</span><button type="button" class="icon-toggle small" id="cmpclear" aria-label="비교함 비우기" title="비교함 비우기">${ICON.close}</button><a class="button primary small-button" id="cmpgo" href="${P("compare.html")}?ids=${db.cmp.map(encodeURIComponent).join(",")}" ${ready ? "" : 'aria-disabled="true"'}>비교하기 ${ICON.next}</a>`;
  };
  const syncCmp = () => {
    document.querySelectorAll("[data-cmp]").forEach((b) => { const on = db.cmp.includes(b.dataset.cmp), t = on ? "비교 담김, 누르면 비교함에서 빼요" : "비교 담기"; b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", t); b.title = t; const c = b.closest(".accident-card"); if (c) c.classList.toggle("in-cmp", on); });
    cmpBar();
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cmp]");
    if (b) {
      const id = b.dataset.cmp, on = !db.cmp.includes(id);
      if (on && db.cmp.length >= 3) { notify("비교는 최대 3건까지 담을 수 있어요"); return; }
      db.cmp = on ? [...db.cmp, id] : db.cmp.filter((x) => x !== id);
      const ok = save(); syncCmp(); if (on) { b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); b.addEventListener("animationend", () => b.classList.remove("pop"), { once: true }); } if (ok) notify(on ? `비교함에 담았어요 (${db.cmp.length}/3)` : "비교함에서 뺐어요");
      return;
    }
    if (e.target.closest("#cmpclear")) { db.cmp = []; save(); syncCmp(); notify("비교함을 비웠어요"); return; }
    if (e.target.closest("#cmpgo") && db.cmp.length < 2) e.preventDefault();
  });
  const toggleCheck = (id, i, on) => { const c = new Set(db.checks[id] || []); on ? c.add(i) : c.delete(i); db.checks[id] = [...c]; save(); };
  const prog = (a) => (db.checks[a.id] || []).filter((i) => i < a.actions.length).length;
  // 처리 완료 도장: 저장하지 않고 체크 수로 계산한다
  const isDone = (a) => prog(a) === a.actions.length;
  const stamp = (a) => `<p class="stamp"${isDone(a) ? "" : " hidden"}>처리 완료</p>`;
  const checkList = (a) => `<div class="checklist">${a.actions.map((t, i) => `<label><input type="checkbox" data-id="${a.id}" data-i="${i}" ${(db.checks[a.id] || []).includes(i) ? "checked" : ""}> ${t}</label>`).join("")}</div>`;

  // ── 데이터 불러오기·점검 (7주차) ──
  const DATA_URL = base + "data/accidents.json";
  // v22: 사고별 관련 뉴스(수기로 모은 기사 링크). 못 불러와도 목록·상세는 그대로 동작하고 뉴스 표시만 숨긴다.
  const NEWS_URL = base + "data/news.json?v=24";
  let NEWS = {};
  const newsOf = (id) => (Array.isArray(NEWS[id]) ? NEWS[id].filter((n) => n && n.title && /^https?:\/\//i.test(n.url)) : []);
  const newsPanel = (a) => {
    const L = newsOf(a.id); if (!L.length) return "";
    const li = L.map((n, i) => `<li class="${i === 0 ? "first" : ""}${i >= 2 ? " news-extra" : ""}"${i >= 2 ? " hidden" : ""}><a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer"><span class="kind${n.kind === "초기" ? " init" : ""}">${esc(n.kind || "후속")}</span><span class="t">${esc(n.title)}</span><span class="m">${esc(n.press || "")}${n.date ? " · " + esc(n.date) : ""} ↗</span></a></li>`).join("");
    return `<section class="panel news-panel"><h2>관련 뉴스 <span class="news-count">${L.length}</span></h2><p class="small muted">출처는 이 기록의 근거이고, 관련 뉴스는 사고 이후의 후속 보도예요.</p><ul class="tl">${li}</ul>${L.length > 2 ? `<button type="button" class="more-btn" id="newsmore">기사 ${L.length - 2}건 더 보기</button>` : ""}<p class="small muted news-hint">링크가 열리지 않으면 제목으로 검색해 보세요.</p></section>`;
  };
  const CATEGORY = ["통신", "금융", "쇼핑·유통", "여행·숙박", "플랫폼·커뮤니티", "게임·레저", "공공", "교육·콘텐츠", "기타"];
  const REQUIRED = ["id", "title", "company", "category", "incidentType", "summary"];
  const ALLOWED = { category: CATEGORY, incidentType: ["해킹", "업무 과실", "시스템 오류", "내부자 유출", "기타"] };
  const TYPES = { id: "string", title: "string", company: "string", category: "string", incidentType: "string", summary: "string", incidentDate: "string", disclosedDate: "string", affectedCount: "number", affectedUnit: "string", thumbnail: "string" };
  const blank = (v) => v === null || v === undefined || v === "";
  function checkData(data, source) {
    console.group("[데이터 점검]", source);
    console.log("배열인가?", Array.isArray(data));
    if (!Array.isArray(data)) { console.groupEnd(); return []; }
    console.log("데이터 건수:", data.length);
    console.log(`첫 번째 객체의 필드(${Object.keys(data[0] || {}).length}개):`, Object.keys(data[0] || {}));
    console.log("첫 번째 id와 자료형:", data[0]?.id, typeof data[0]?.id);
    const warn = [], ids = new Set(), nulls = {}, src = {};
    data.forEach((p) => {
      if (ids.has(p.id)) warn.push(`id 중복: ${p.id}`); ids.add(p.id);
      const so = p.meta?.source || "없음"; src[so] = (src[so] || 0) + 1;
      if (so === "없음") warn.push(`meta.source 없음: id ${p.id}`);
      Object.entries(TYPES).forEach(([k, t]) => {
        const v = p[k]; if (blank(v)) { nulls[k] = (nulls[k] || 0) + 1; return; }
        if (typeof v !== t) warn.push(`자료형: id ${p.id} ${k} = ${JSON.stringify(v)} (${t} 이어야 함)`);
        else if (ALLOWED[k] && !ALLOWED[k].includes(v)) warn.push(`허용값 밖: id ${p.id} ${k} = "${v}"`);
      });
      (p.leakedCategories || []).forEach((c) => { if (!ITEMS.includes(c)) warn.push(`허용값 밖: id ${p.id} leakedCategories = "${c}"`); });
      if ((p.affectedCount == null) !== (p.affectedUnit == null)) warn.push(`규모와 단위가 짝이 아님: id ${p.id}`);
      if (p.thumbnail && !/^asset\/.+\.(webp|png|jpe?g)$/i.test(p.thumbnail)) warn.push(`이미지 경로 형식: id ${p.id} thumbnail = "${p.thumbnail}"`);
    });
    const valid = data.filter((p) => {
      const miss = REQUIRED.filter((k) => blank(p[k]));
      ["leakedData", "leakedCategories", "sources"].forEach((k) => { if (!Array.isArray(p[k])) miss.push(k); });
      if (miss.length) warn.push(`필수 필드 누락: id ${p.id} ${miss.join("·")} → 화면에서 제외`);
      return !miss.length;
    });
    console.log("빈 값(null) 수:", nulls); console.log("항목 출처:", src);
    const kinds = {}; data.forEach((p) => { const k = p.meta?.kind || "없음"; kinds[k] = (kinds[k] || 0) + 1; }); console.log("항목 구분(meta.kind):", kinds);
    if (warn.length) warn.forEach((w) => console.warn(w)); else console.log("경고: 없음");
    console.log("화면에 표시할 건수:", valid.length); console.groupEnd();
    return valid;
  }
  // 화면용 값 만들기: 원본 필드는 그대로 두고 표시용 값만 덧붙임
  const fmtCount = (a) => {
    if (a.affectedCount == null) return "규모 정보 없음";
    const n = a.affectedCount, t = n >= 1e8 ? (n / 1e8).toFixed(1).replace(/\.0$/, "") + "억" : n >= 1e4 ? Math.round(n / 1e4).toLocaleString() + "만" : n.toLocaleString();
    return `${t} ${a.affectedUnit}`;
  };
  const BASE_ACTIONS = ["공식 공지·안내 확인", "다른 서비스와 같은 비밀번호 사용 여부 확인"];
  const ACTION_BY = { 계정정보: "비밀번호 변경과 2단계 인증 설정", 금융정보: "결제·카드 이용 내역 확인", 연락처: "스팸·피싱 문자·전화 주의", 신원정보: "명의도용 여부 확인(본인 인증 수단 점검)", "위치·이용기록": "이용 내역에서 낯선 기록 확인" };
  const adapt = (a) => ({ ...a, refDate: a.incidentDate || a.disclosedDate || null, dateText: a.incidentDate || (a.disclosedDate ? a.disclosedDate + " 공개" : "날짜 정보 없음"), countText: fmtCount(a), countShort: fmtCount(a).replace(/ 명$/, ""), actions: [...BASE_ACTIONS, ...a.leakedCategories.map((c) => ACTION_BY[c]).filter(Boolean)] });
  const isDummy = (a) => a.meta?.kind === "dummy" || /^DM-/.test(a.id);
  const FLASK = I('<path d="M9 3h6M10 3v6l-5.5 9.2A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.8L14 9V3M7.5 15h9"/>');
  const srcChip = (a) => isDummy(a) ? `<span class="chip src dummy" role="img" aria-label="가상(더미) 데이터" title="가상(더미) 데이터">${FLASK}</span>` : `<span class="chip src">${a.meta?.source === "api" ? "API" : "JSON"}</span>`;
  // AI에게 물어보기: 외부 AI에 붙여 넣을 질문을 만든다(실제 사고만, 개인 저장값은 넣지 않음)
  const aiPrompt = (a) => {
    const none = "정보 없음";
    const date = a.incidentDate ? "발생일: " + a.incidentDate : a.disclosedDate ? "공개일(발생일 정보 없음): " + a.disclosedDate : "발생일: " + none;
    const items = a.leakedData.join(", ") || a.leakedCategories.join(", ") || none;
    const urls = a.sources.map((x) => x.url).filter(Boolean).join("\n") || none;
    return `너는 개인정보 유출 사고를 쉬운 말로 설명하는 정보보안 안내자야. 아래 공개된 사고 정보만 근거로 답하고, 모르는 내용은 추측하지 말고 모른다고 말해줘.
[사고 정보]
사고명: ${a.title || none}
기업·기관: ${a.company || none}
${date}
유출 항목: ${items}
출처 URL:
${urls}
질문 1) 어떤 일인지 3문장으로 요약해줘. 2) 이용자가 지금 해야 할 일 3가지를 알려줘. 3) 공식 출처에서 직접 확인할 내용을 알려줘.`;
  };
  const aiPanel = (a) => isDummy(a) ? "" : `<section class="panel"><h2>AI에게 물어보기</h2><p class="small muted">질문을 복사한 뒤 외부 AI에 붙여 넣어 주세요.</p><pre class="ai-preview" id="aiq" tabindex="0">${esc(aiPrompt(a))}</pre><div class="row"><button type="button" class="button small-button" id="aicopy">질문 복사</button><a class="button small-button" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">외부 AI 열기</a></div><p class="notice">AI 답변은 참고용이에요. 정확한 내용은 공식 출처를 확인하세요.</p></section>`;
  const overview = (a) => {
    const fmt = a.affectedCount == null ? null : a.affectedCount.toLocaleString() + a.affectedUnit;
    const rows = [["기업·기관", a.company, "company"], ["발생일", a.incidentDate, "incidentDate"], ["공개일", a.disclosedDate, "disclosedDate"], ["피해 규모", fmt, "affectedCount"], ["유출 항목", a.leakedCategories.join(", ") || null, "leakedCategories"], ["유출 상세", a.leakedData.join(", ") || null, "leakedData"], ["유형", a.incidentType, "incidentType"], ["원인", a.cause, "cause"], ["제재", a.penalty, "penalty"]];
    return `<section class="panel"><h2>개요</h2><p class="small source-line">출처 ${srcChip(a)}</p><div class="key-value">${rows.map(([k, v]) => `<span>${k}</span><span>${v ? esc(v) : "정보 없음"}</span>`).join("")}</div></section>`;
  };
  // 홈 가로 넘김 카드 (회색 이미지 자리)
  // 썸네일: a.thumbnail(이미지 경로)이 있으면 이미지, 없거나 불러오지 못하면 회색 칸+기본 아이콘. 칩은 썸네일 왼쪽 위
  const DEFAULT_THUMB = I('<path d="M12 3l8 3v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6z"/>');
  const thumb = (a) => {
    const alt = isDummy(a) ? `${a.company} 가상 로고 (AI 생성 실습용)` : `${a.company} 로고`;
    const img = a.thumbnail ? `<img class="logo" src="${esc(base + a.thumbnail)}" alt="${esc(alt)}" loading="lazy" onerror="this.remove()">` : "";
    return `<div class="thumb"><span class="thumb-ph" aria-hidden="true">${DEFAULT_THUMB}</span>${img}<span class="thumb-src">${srcChip(a)}</span></div>`;
  };
  const railCtrl = `<div class="rail-ctrl" role="group" aria-label="최신 사고 이동"><button type="button" class="rc-btn" data-rc="prev" aria-label="이전 사고">${ICON.back}</button><button type="button" class="rc-btn" data-rc="toggle" aria-label="자동 이동 일시정지">${ICON.pause}</button><button type="button" class="rc-btn" data-rc="next" aria-label="다음 사고">${ICON.next}</button></div>`;
  const rail = (t, list, auto) => `<section class="rail"><div class="section-heading"><h2>${t}</h2></div><div class="hscroll${auto ? " auto" : ""}" tabindex="0" aria-label="${t}">${list.length ? list.map((a) => `<div class="h-card" data-id="${a.id}"><a class="h-link" href="${P("detail.html")}?id=${a.id}" aria-label="${esc(a.title)} 상세 보기">${thumb(a)}</a><span><a class="chip chip-link tag" href="${P("list.html")}?cat=${encodeURIComponent(a.category)}" aria-label="${esc(a.category)} 사고 목록 보기">${a.category}</a></span><a class="h-link h-text" href="${P("detail.html")}?id=${a.id}"><strong>${esc(a.title)}</strong><span class="sub">${esc(a.company)} · ${a.dateText}</span><span class="sub">${a.countShort}</span></a></div>`).join("") : '<p class="muted">표시할 사고가 없습니다.</p>'}</div>${auto && list.length > 1 ? railCtrl : ""}</section>`;
  const wireRails = () => {
    v.addEventListener("keydown", (e) => { if (e.target.classList.contains("hscroll") && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); e.target.scrollBy({ left: e.target.clientWidth * 0.8 * (e.key === "ArrowRight" ? 1 : -1), behavior: "smooth" }); } });
    // 홈 "최신 사고": 4초마다 자동 이동(마지막 뒤 처음으로), 수동 조작 후 8초 쉼, 올림·초점·화면 밖·다른 탭에서는 멈춤
    const sc = v.querySelector(".hscroll.auto"); if (!sc) return;
    const sec = sc.closest(".rail"), tog = sec.querySelector('[data-rc="toggle"]');
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; // 동작 줄이기면 자동 이동을 끈 채로 시작
    const behavior = reduce ? "auto" : "smooth";
    let playing = !reduce, hover = false, focus = false, visible = true, quietUntil = 0;
    const step = () => (sc.children.length > 1 ? sc.children[1].offsetLeft - sc.children[0].offsetLeft : sc.clientWidth * 0.8);
    const go = (dir) => {
      const max = sc.scrollWidth - sc.clientWidth;
      if (dir > 0) sc.scrollTo({ left: sc.scrollLeft >= max - 4 ? 0 : sc.scrollLeft + step(), behavior });
      else sc.scrollTo({ left: sc.scrollLeft <= 4 ? max : sc.scrollLeft - step(), behavior });
    };
    const paint = () => { tog.innerHTML = playing ? ICON.pause : ICON.play; tog.setAttribute("aria-label", playing ? "자동 이동 일시정지" : "자동 이동 시작"); };
    const quiet = () => { quietUntil = Date.now() + 8000; };
    ["pointerdown", "touchstart", "wheel", "keydown"].forEach((ev) => sc.addEventListener(ev, quiet, { passive: true }));
    sec.addEventListener("mouseenter", () => { hover = true; }); sec.addEventListener("mouseleave", () => { hover = false; });
    sec.addEventListener("focusin", (e) => { focus = e.target.matches(":focus-visible"); }); sec.addEventListener("focusout", () => { focus = false; });
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(sec);
    sec.querySelector(".rail-ctrl").addEventListener("click", (e) => { const b = e.target.closest("[data-rc]"); if (!b) return; quiet(); if (b.dataset.rc === "toggle") { playing = !playing; paint(); } else go(b.dataset.rc === "next" ? 1 : -1); });
    setInterval(() => { if (playing && !hover && !focus && visible && !document.hidden && Date.now() >= quietUntil) go(1); }, 4000);
    // 마우스 드래그로 넘기기(카드 클릭과 구분: 5px 넘게 움직이면 클릭으로 보지 않음)
    let drag = null, moved = false;
    sc.addEventListener("dragstart", (e) => e.preventDefault());
    sc.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || e.button !== 0) return; drag = { x: e.clientX, left: sc.scrollLeft }; moved = false; });
    window.addEventListener("pointermove", (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 5) { moved = true; sc.classList.add("dragging"); } if (moved) sc.scrollLeft = drag.left - dx; });
    window.addEventListener("pointerup", () => { if (!drag) return; drag = null; sc.classList.remove("dragging"); });
    sc.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    paint();
  };
  // 홈 히어로: 이미지 3장 자동 전환(5초). 점·일시정지 버튼·스와이프로 조작하고, 조작 후 8초 쉼. 마우스 올림·키보드 초점·화면 밖·다른 탭에서는 정지, 동작 줄이기 설정에서는 정지 상태로 시작
  const wireHero = () => {
    const box = $("hero"), pp = $("hero-pp");
    if (!box || !pp) return;
    const slides = [...box.querySelectorAll(".hero-slide")], dots = [...box.querySelectorAll(".hero-dot")];
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cur = 0, playing = !reduce, hover = false, focus = false, visible = true, quietUntil = 0;
    const show = (i) => {
      cur = (i + slides.length) % slides.length;
      slides.forEach((s, k) => { s.classList.toggle("on", k === cur); s.setAttribute("aria-hidden", k === cur ? "false" : "true"); });
      dots.forEach((d, k) => d.setAttribute("aria-current", k === cur ? "true" : "false"));
    };
    const paint = () => { pp.innerHTML = playing ? ICON.pause : ICON.play; pp.setAttribute("aria-label", playing ? "이미지 자동 전환 일시정지" : "이미지 자동 전환 시작"); box.classList.toggle("paused", !playing); };
    const quiet = () => { quietUntil = Date.now() + 8000; };
    dots.forEach((d) => d.addEventListener("click", () => { quiet(); show(+d.dataset.i); }));
    pp.addEventListener("click", () => { quiet(); playing = !playing; paint(); });
    let x0 = null;
    box.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; quiet(); }, { passive: true });
    box.addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1)); }, { passive: true });
    box.addEventListener("mouseenter", () => { hover = true; }); box.addEventListener("mouseleave", () => { hover = false; });
    box.addEventListener("focusin", (e) => { focus = e.target.matches(":focus-visible"); }); box.addEventListener("focusout", () => { focus = false; });
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(box);
    setInterval(() => { if (playing && !hover && !focus && visible && !document.hidden && Date.now() >= quietUntil) show(cur + 1); }, 5000);
    paint();
  };
  // 저장 서버(Firebase) 읽기: 4초 안에 안 오면 포기하고 사고 JSON만으로 동작한다. 실패해도 오류를 던지지 않고 null을 돌려준다.
  const loadCloud = async () => {
    try { const m = await import(new URL("cloud.js?v=24", APP_SRC).href); const d = await m.load(); if (!cloudOn) return null; cloud = m; return d || {}; }
    catch (e) { console.error(e); return null; }
  };
  const withTimeout = (p, ms) => new Promise((res) => { const t = setTimeout(() => { cloudOn = false; res(null); }, ms); p.then((d) => { clearTimeout(t); res(d); }); });
  let cloudP;
  const boot = async () => {
    v.innerHTML = '<p class="muted">불러오는 중…</p>';
    const cp = cloudP || (cloudP = withTimeout(loadCloud(), 4000)); // 사고 JSON과 DB를 동시에 읽는다
    const np = fetch(NEWS_URL).then((r) => (r.ok ? r.json() : null)).catch(() => null); // 관련 뉴스는 실패해도 조용히 건너뛴다
    try { const res = await fetch(DATA_URL); if (!res.ok) throw new Error("HTTP " + res.status); ACCIDENTS = checkData(await res.json(), DATA_URL).map(adapt); }
    catch (err) { console.error(err); v.innerHTML = empty("사고 정보를 불러오지 못했습니다.", '<button class="button small-button" id="retry">다시 시도</button>'); $("retry").onclick = boot; return; }
    const nj = await np; if (nj && typeof nj === "object" && !Array.isArray(nj)) NEWS = nj;
    const data = await cp;
    if (data) { const c = clean(data); CLOUD_KEYS.forEach((k) => { db[k] = c[k]; }); lastSent = snap(); }
    else cloudFail();
    const ok = new Set(ACCIDENTS.map((a) => a.id)); ["favs", "recent", "cmp"].forEach((k) => { db[k] = db[k].filter((i) => ok.has(i)); }); save();
    (pages[body.dataset.page] || (() => {}))();
  };

  const pages = {
    home() {
      const realOnly = ACCIDENTS.filter((a) => !isDummy(a));
      const pop = realOnly.filter((a) => a.affectedUnit === "명" && a.affectedCount != null).sort((x, y) => y.affectedCount - x.affectedCount).slice(0, 8); // 홈 추천 영역은 실제 사고만
      const neu = [...realOnly].sort(byDate).slice(0, 8);
      const dummy = ACCIDENTS.filter(isDummy).length, real = ACCIDENTS.length - dummy;
      const dataNote = dummy ? `실제 사고 ${real}건 + 더미(예시) ${dummy}건 · 저장된 JSON 데이터` : `실제 사고 ${real}건 기반 · 저장된 JSON 데이터`;
      const relOf = (s) => ACCIDENTS.filter((a) => a.company.includes(s) || s.includes(a.company));
      const relAll = [...new Set(db.services.flatMap(relOf))];
      const mySummary = db.services.length ? `<p class="my-sum"><strong>등록한 서비스 ${db.services.length}개 · 관련 사고 ${relAll.length}건</strong></p><a class="button small-button" href="${P("my.html")}">관련 사고 확인하기 →</a>` : "";
      const HERO = [["asset/hero/hero-01.webp", "모든 유출 사고를 한곳에 — LeakBase"], ["asset/hero/hero-02.webp", "LeakBase — 국내 개인정보 유출 사고 아카이브"], ["asset/hero/hero-03.webp", "유출은 멈추지 않습니다 — LeakBase"]];
      v.innerHTML = `<h1 class="sr-only">LeakBase 홈</h1><section class="hero-card" aria-label="LeakBase 소개와 내 서비스 등록"><div class="hero-slides" id="hero" role="group" aria-roledescription="이미지 슬라이드" aria-label="LeakBase 소개 이미지">${HERO.map((h, i) => `<div class="hero-slide${i ? "" : " on"}" aria-hidden="${i ? "true" : "false"}"><img src="${base + h[0]}" alt="${h[1]}"${i ? ' loading="lazy"' : ""}></div>`).join("")}<div class="hero-ctrl"><button type="button" class="hero-pp" id="hero-pp"></button>${HERO.map((h, i) => `<button type="button" class="hero-dot" data-i="${i}" aria-label="${i + 1}번째 이미지 보기" aria-current="${i ? "false" : "true"}"></button>`).join("")}</div></div>
<div class="panel soft my-entry" id="rf-wrap"><h2>내 서비스도 해당될까?</h2>${mySummary}<form class="reg-form-inline" id="rf"><div class="input-wrap"><input type="text" name="s" aria-label="등록할 서비스명" placeholder="내 서비스 이름 (예: 쿠팡)"><button class="button primary cta">등록</button></div></form></div></section>
<p class="small muted data-note">${dataNote}</p>
${rail("최신 사고", neu, true)}${rail("피해 규모가 큰 사고", pop)}`;
      $("rf").onsubmit = (e) => { e.preventDefault(); addService(e.target.s.value); Promise.race([flush(), new Promise((r) => setTimeout(r, 1500))]).then(() => { location.href = P("my.html"); }); };
      wireRails();
      wireHero();
    },

    list() {
      const p = new URLSearchParams(location.search);
      const CATS = ["통신", "금융", "쇼핑·유통", "여행·숙박", "플랫폼·커뮤니티", "게임·레저", "공공", "교육·콘텐츠", "기타"];
      const TYPES = ["해킹", "업무 과실", "시스템 오류", "내부자 유출", "기타"];
      // 탐색 상태는 이 객체 하나만 둔다(결과 배열도 apply()가 매번 하나만 만든다)
      const fromUrl = (k, allowed) => (p.get(k) || "").split(",").filter((x) => allowed.includes(x));
      const S = { search: p.get("q") || "", categories: fromUrl("cat", CATS), types: fromUrl("type", TYPES), leaked: fromUrl("leak", ITEMS), mine: p.get("mine") === "1" && db.services.length > 0, sort: p.get("sort") === "size" ? "size" : "latest" };
      const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, "");
      const isMine = (a) => db.services.some((s) => a.company.includes(s) || s.includes(a.company));
      // skip: 지정한 조건을 빼고 계산(결과 없음 화면의 "해제 제안"에 사용)
      const apply = (skip) => {
        const k = norm(S.search);
        const r = ACCIDENTS.filter((a) =>
          (skip === "search" || !k || norm(a.title + a.company + a.category + a.summary).includes(k)) &&
          (skip === "categories" || !S.categories.length || S.categories.includes(a.category)) &&
          (skip === "types" || !S.types.length || S.types.includes(a.incidentType)) &&
          (skip === "leaked" || !S.leaked.length || a.leakedCategories.some((c) => S.leaked.includes(c))) &&
          (skip === "mine" || !S.mine || isMine(a)));
        // 정렬은 filter가 만든 새 배열에만 적용해서 원본(ACCIDENTS)을 바꾸지 않는다
        if (S.sort === "size") {
          const sized = (a) => a.affectedUnit === "명" && a.affectedCount != null;
          return r.sort((x, y) => (sized(y) - sized(x)) || (sized(x) ? y.affectedCount - x.affectedCount : byDate(x, y)));
        }
        return r.sort(byDate);
      };
      const chipRow = (id, list, key) => `<div class="chips" id="${id}">${list.map((c) => `<button type="button" class="chip" data-k="${key}" data-c="${c}" aria-pressed="false">${c}</button>`).join("")}</div>`;
      v.innerHTML = `<form class="panel" id="lf"><div class="input-wrap"><input type="search" id="q" value="${esc(S.search)}" placeholder="서비스명 또는 사고명" aria-label="서비스명 또는 사고명"><button class="button primary cta">검색</button></div>
<div class="filter-group row sortbar" role="group" aria-label="정렬"><span class="filter-label">정렬</span><button type="button" class="chip" data-sort="latest" aria-pressed="false">최신순</button><button type="button" class="chip" data-sort="size" aria-pressed="false">피해 규모순</button></div>
<details class="filter-group filters" id="filters"><summary id="fsum">필터 (분야 · 유출 항목 · 유형)</summary>
<div class="filter-group"><span class="filter-label">분야</span><div class="chips" id="cats"><button type="button" class="chip" data-k="categories" data-c="" aria-pressed="false">전체</button>${CATS.map((c) => `<button type="button" class="chip" data-k="categories" data-c="${c}" aria-pressed="false">${c}</button>`).join("")}</div></div>
<div class="filter-group"><span class="filter-label">유출 항목</span>${chipRow("leak", ITEMS, "leaked")}</div>
<div class="filter-group"><span class="filter-label">유형</span>${chipRow("types", TYPES, "types")}</div>
<div class="filter-group"><button type="button" class="chip" id="mine" aria-pressed="false">내 서비스만</button></div>
<p class="small muted" id="minehint" hidden>내 서비스를 먼저 등록해 주세요. <a href="${P("my.html")}">내 정보로 이동</a></p></details></form><p class="small muted cmp-guide">'비교' 버튼으로 2~3건을 고르면 나란히 볼 수 있어요</p><div id="res"></div>`;
      const conds = () => [
        ...(S.search.trim() ? [["search", `검색어 "${S.search.trim()}"`]] : []),
        ...(S.categories.length ? [["categories", "분야 " + S.categories.join("·")]] : []),
        ...(S.leaked.length ? [["leaked", "유출 항목 " + S.leaked.join("·")]] : []),
        ...(S.types.length ? [["types", "유형 " + S.types.join("·")]] : []),
        ...(S.mine ? [["mine", "내 서비스만"]] : [])];
      const count = () => (S.search.trim() ? 1 : 0) + S.categories.length + S.leaked.length + S.types.length + (S.mine ? 1 : 0);
      const draw = () => {
        document.querySelectorAll("#lf [data-k]").forEach((b) => { const on = b.dataset.c ? S[b.dataset.k].includes(b.dataset.c) : !S.categories.length; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on); });
        $("mine").classList.toggle("active", S.mine); $("mine").setAttribute("aria-pressed", S.mine);
        $("mine").setAttribute("aria-disabled", !db.services.length); $("minehint").hidden = db.services.length > 0 || !S.mine;
        document.querySelectorAll("#lf [data-sort]").forEach((b) => { const on = b.dataset.sort === S.sort; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on); });
        const fn = S.categories.length + S.leaked.length + S.types.length + (S.mine ? 1 : 0);
        $("fsum").textContent = "필터 (분야 · 유출 항목 · 유형)" + (fn ? ` · ${fn}개 적용` : "");
        const r = apply(), n = count();
        let none = "";
        if (!r.length) {
          // 조건 하나를 풀었을 때 결과가 가장 많이 나오는 조건을 제안
          const best = conds().map(([k, l]) => [k, l, apply(k).length]).filter((x) => x[2] > 0).sort((a, b) => b[2] - a[2])[0];
          none = empty("조건에 맞는 사고가 없습니다.", `<div class="row" style="justify-content:center">${best ? `<button class="button small-button" id="relax" data-k="${best[0]}">${esc(best[1])} 해제 (${best[2]}건)</button>` : ""}<button class="button small-button" id="reset">전체 초기화</button></div>`);
        }
        $("res").innerHTML = `<div class="row between" style="margin:14px 0 4px"><strong>사고 ${r.length}건${n ? ` · 조건 ${n}개 적용` : ""}</strong><span class="muted">${S.sort === "size" ? "피해 규모순(명 단위만)" : "최신순"}</span></div>` + (r.some(isDummy) ? `<p class="notice" style="margin:0 0 10px">결과에 가상(더미) 데이터가 포함돼 있어요. 플라스크 아이콘이 붙은 사고는 실제 사건이 아닌 실습용 데이터예요.</p>` : "") + (r.length ? r.map((a) => card(a, "list")).join("") : none);
        const u = new URLSearchParams(); if (S.search) u.set("q", S.search); if (S.categories.length) u.set("cat", S.categories.join(",")); if (S.types.length) u.set("type", S.types.join(",")); if (S.leaked.length) u.set("leak", S.leaked.join(",")); if (S.mine) u.set("mine", "1"); if (S.sort === "size") u.set("sort", "size");
        history.replaceState(null, "", location.pathname + (u.toString() ? "?" + u : ""));
      };
      const clear = (k) => { if (k === "search") { S.search = ""; $("q").value = ""; } else if (k === "mine") S.mine = false; else S[k] = []; };
      $("lf").onsubmit = (e) => { e.preventDefault(); S.search = $("q").value; draw(); };
      $("lf").onclick = (e) => {
        const sb = e.target.closest("[data-sort]"); if (sb) { S.sort = sb.dataset.sort; draw(); return; }
        const b = e.target.closest("[data-k]"); if (!b) return;
        const k = b.dataset.k, c = b.dataset.c;
        S[k] = !c ? [] : S[k].includes(c) ? S[k].filter((x) => x !== c) : [...S[k], c]; draw();
      };
      $("mine").onclick = () => { if (!db.services.length) { $("minehint").hidden = false; return; } S.mine = !S.mine; draw(); };
      $("res").onclick = (e) => {
        if (e.target.closest("a.card-title, a.card-thumb")) { try { sessionStorage.setItem("lb-list-scroll", JSON.stringify({ q: location.search, y: window.scrollY })); } catch (err) {} } // 상세에서 돌아올 때 스크롤 위치 복원용
        if (e.target.id === "relax") { clear(e.target.dataset.k); draw(); }
        if (e.target.id === "reset") { ["search", "categories", "types", "leaked", "mine"].forEach(clear); S.sort = "latest"; draw(); }
      };
      $("filters").open = S.categories.length + S.leaked.length + S.types.length > 0 || S.mine; // 조건이 걸린 채 들어오면 필터를 펼쳐 보여 줌
      draw(); cmpBar();
      try { const sv = JSON.parse(sessionStorage.getItem("lb-list-scroll") || "null"); sessionStorage.removeItem("lb-list-scroll"); if (sv && sv.q === location.search) window.scrollTo(0, sv.y); } catch (err) {}
    },

    detail() {
      const a = find(new URLSearchParams(location.search).get("id"));
      if (!a) { v.innerHTML = empty("사고를 찾을 수 없습니다.", `<a class="button small-button" href="${P("list.html")}">사고 목록으로</a>`); return; }
      db.recent = [a.id, ...db.recent.filter((i) => i !== a.id)].slice(0, 10); save();
      const fav = () => db.favs.includes(a.id);
      // 비슷한 사고: 같은 분야 중 유형·유출 항목이 겹치는 순. 실제 사고에는 실제만, 더미에는 더미만 추천
      const sim = ACCIDENTS.filter((x) => x.id !== a.id && isDummy(x) === isDummy(a) && x.category === a.category)
        .map((x) => [x, (x.incidentType === a.incidentType ? 2 : 0) + x.leakedCategories.filter((c) => a.leakedCategories.includes(c)).length])
        .sort((m, n) => n[1] - m[1] || byDate(m[0], n[0])).slice(0, 3).map((x) => x[0]);
      v.innerHTML = `${a.thumbnail ? `<div class="detail-thumb">${thumb(a)}</div>` : ""}<div class="title-row"><h1>${a.title}</h1><button type="button" class="share-btn" id="shareb" aria-label="이 사고 주소 공유하기">${ICON.share}</button></div><div class="row"><span class="chip tag">${a.category}</span>${srcChip(a)}</div>
<div class="row detail-actions"><button type="button" class="act-btn fav-btn" id="favb">${ICON.star}<span class="act-label">관심</span></button>${cmpBtn(a.id).replace("<button ", '<button id="cmpb" ')}</div>
${overview(a)}
<section class="panel"><h2>사고 내용</h2><p>${esc(a.summary)}</p></section>
<section class="panel"><h2>출처</h2>${isDummy(a) ? '<p class="small">이 사고는 실습용 가상(더미) 데이터로, 실제 사건이 아니라서 출처가 없어요.</p>' : ""}${a.sources.map((x) => `<p class="small"><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.org)}</a> · ${esc(x.type)}${x.checkedAt ? " · 열람 " + x.checkedAt : ""}</p>`).join("")}<p class="notice">분야·유출 항목 분류와 요약은 팀 검토 전 초안입니다.</p></section>
${newsPanel(a)}
<section class="panel"><h2>대응 체크리스트</h2>${stamp(a)}<p class="small muted">이 사고의 피해를 줄이기 위해 할 일이에요. 체크한 내용은 저장돼요. 관심을 눌러 저장하면 조치 현황에서 모아볼 수 있어요.</p>${checkList(a)}<div class="row"><a class="button small-button" href="${P("checklist.html")}">조치 현황 보기</a></div><p class="small help-link">피해가 의심되면 <a href="${P("help.html")}">신고·상담처</a>를 확인해 보세요.</p></section>
${aiPanel(a)}
${sim.length ? `<section class="panel"><h2>비슷한 사고</h2><p class="small muted">같은 분야에서 유형·유출 항목이 비슷한 사고예요.</p><div class="similar">${sim.map((x) => card(x, "mini")).join("")}</div></section>` : ""}
`;
      const label = () => { const on = fav(), t = on ? "저장됨, 누르면 관심 저장을 해제해요" : "관심 저장"; const f = $("favb"); f.setAttribute("aria-pressed", on); f.setAttribute("aria-label", t); f.title = t; }; label();
      $("favb").onclick = () => { const on = !fav(); db.favs = on ? [a.id, ...db.favs] : db.favs.filter((i) => i !== a.id); const ok = save(); label(); if (ok) notify(on ? "관심 사고에 저장했어요" : "관심 저장을 해제했어요"); };
      const nm = $("newsmore"); if (nm) nm.onclick = () => { v.querySelectorAll(".news-extra").forEach((e) => { e.hidden = false; }); nm.remove(); };
      const ac = $("aicopy"); if (ac) ac.onclick = async () => {
        try { await navigator.clipboard.writeText(aiPrompt(a)); notify("질문을 복사했어요"); }
        catch (err) { getSelection().selectAllChildren($("aiq")); notify("복사하지 못했어요. 선택된 질문을 직접 복사해 주세요", 4000); }
      };
      cmpBar(); // 비교함 담기는 위의 공통 클릭 처리와 하단 바가 맡는다
      // 공유: id만 담은 주소를 보냄(휴대폰은 공유 창, 아니면 주소 복사). 출발 화면 같은 탐색 맥락은 빼고 공유
      $("shareb").onclick = async () => {
        const url = new URL(P("detail.html") + "?id=" + encodeURIComponent(a.id), location.href).href;
        try {
          if (navigator.share) await navigator.share({ title: a.title, text: a.company + " 개인정보 유출 사고", url });
          else { await navigator.clipboard.writeText(url); notify("사고 주소를 복사했어요"); }
        } catch (err) { if (err.name !== "AbortError") notify("공유하지 못했어요. 주소창의 주소를 복사해 주세요"); }
      };
      v.onchange = (e) => { if (e.target.dataset.i) { toggleCheck(a.id, +e.target.dataset.i, e.target.checked); v.querySelector(".stamp").hidden = !isDone(a); } };
    },

    compare() {
      const ids = (new URLSearchParams(location.search).get("ids") || db.cmp.join(",")).split(",").filter(Boolean);
      const L = ids.map(find).filter(Boolean).slice(0, 3);
      if (L.length < 2) { v.innerHTML = empty("비교할 사고를 2건 이상 선택해 주세요.", `<a class="button small-button" href="${P("list.html")}">사고 목록으로</a>`); return; }
      const rows = [["분야", (a) => a.category], ["발생일", (a) => a.dateText], ["규모", (a) => a.countText], ["유출 항목", (a) => a.leakedCategories.join("·") || "정보 없음"], ["유형", (a) => a.incidentType], ["원인", (a) => a.cause || "정보 없음"], ["제재", (a) => a.penalty || "확인되지 않음"]];
      v.innerHTML = `<section class="panel"><div class="compare-grid" style="grid-template-columns:64px repeat(${L.length},1fr)"><span></span>${L.map((a) => `<span class="col-title">${a.company}</span>`).join("")}${rows.map(([k, f]) => `<span class="k">${k}</span>` + L.map((a) => `<span>${f(a)}</span>`).join("")).join("")}</div></section><div class="row">${L.map((a) => `<a class="button small-button" href="${P("detail.html")}?id=${a.id}">${a.company} 상세</a>`).join("")}</div>`;
    },

    my() {
      const rel = (s) => ACCIDENTS.filter((a) => a.company.includes(s) || s.includes(a.company));
      // 내 정보 = 내 서비스 / 관심 사고 / 최근 본 사고를 칩으로 전환 (이전의 관심·최근 화면을 합침)
      let tab = location.hash === "#favorites" ? "favorites" : location.hash === "#recent" ? "recent" : "services";
      const TABS = [["services", "내 사고 목록"], ["favorites", "관심 사고"], ["recent", "최근 본 사고"]];
      const listOf = (ids, label) => `<section><div class="section-heading"><h2>${label}</h2></div>${ids.length ? ids.map(find).filter(Boolean).map((a) => card(a, "plain")).join("") : empty(`${label}가 없습니다.`, `<a class="button small-button" href="${P("list.html")}">사고 둘러보기</a>`)}</section>`;
      const panes = {
        services: () => {
          const tl = [...new Set(db.services.flatMap(rel))].sort((a, b) => (a.refDate || "9999").localeCompare(b.refDate || "9999"));
          return `<form class="panel" id="af"><div class="input-wrap"><input type="text" name="s" placeholder="서비스명 입력" aria-label="서비스명 입력"><button class="button primary">추가</button></div></form>
${db.services.length ? db.services.map((s, i) => `<article class="service-card"><div class="panel-title"><strong>${esc(s)}</strong></div><p class="small">관련 사고 ${rel(s).length}건</p><div class="row"><a class="button small-button" href="${P("list.html")}?q=${encodeURIComponent(s)}">사고 보기</a><button class="button small-button" data-del="${i}">삭제</button></div></article>`).join("") : empty("등록한 서비스가 없습니다.")}
<section class="panel"><h2>사고 연표</h2>${tl.length ? `<div class="timeline">${tl.map((a) => `<div class="timeline-item"><div class="muted">${a.dateText}</div><a href="${P("detail.html")}?id=${a.id}">${a.title}</a></div>`).join("")}</div>` : '<p class="muted">등록한 서비스와 관련된 사고가 없습니다.</p>'}</section>
<p class="notice">관련 사고가 없다고 해서 안전하다는 뜻은 아닙니다.</p>`;
        },
        favorites: () => listOf(db.favs, "관심 사고") + `<a class="button primary full" href="${P("checklist.html")}">조치 현황 보기</a>`,
        recent: () => listOf(db.recent, "최근 본 사고")
      };
      // 계정 카드: 익명이면 구글 로그인, 로그인 상태면 로그아웃. 로그인 계정이 바뀌면 새로고침해서 그 계정의 기록을 다시 읽는다.
      let acct = cloud ? null : { off: true };
      const acctHtml = () => {
        if (!acct) return '<section class="panel account" id="acct"><p class="small muted">계정 확인 중…</p></section>';
        if (acct.off) return '<section class="panel account" id="acct"><div><strong>로그인할 수 없어요</strong><p class="small muted">저장 서버에 연결하지 못했어요. 잠시 뒤 새로고침해 주세요.</p></div></section>';
        if (acct.anon) return '<section class="panel account" id="acct"><div><strong>임시 계정으로 사용 중</strong><p class="small muted">구글로 로그인하면 지금 담은 기록이 이어지고 다른 기기에서도 볼 수 있어요. 즐겨찾기는 이 기기에만 저장돼요.</p></div><button type="button" class="button small-button" id="glogin">구글로 로그인</button></section>';
        return `<section class="panel account" id="acct"><div><strong>${esc(acct.email || "구글 계정")}</strong><p class="small muted">구글 계정으로 로그인 중이에요. 즐겨찾기는 이 기기에만 저장돼요.</p></div><button type="button" class="button small-button" id="glogout">로그아웃</button></section>`;
      };
      const msgAfterReload = (m) => { try { sessionStorage.setItem("lb-auth-msg", m); } catch (e) {} };
      // 화면 안 확인 박스. 브라우저 기본 confirm()은 구글 로그인 창이 닫힌 직후 막혀 "취소"로 처리되는 경우가 있어 쓰지 않는다.
      const ask = (title, body, okLabel) => new Promise((res) => {
        const o = document.createElement("div"); o.className = "dlg"; o.setAttribute("role", "alertdialog"); o.setAttribute("aria-modal", "true");
        o.innerHTML = `<div class="dlg-box"><strong>${title}</strong><p class="small">${body}</p><div class="dlg-actions"><button type="button" class="button small-button" data-r="0">취소</button><button type="button" class="button small-button primary" data-r="1">${okLabel}</button></div></div>`;
        const done = (v) => { document.removeEventListener("keydown", kd); o.remove(); res(v); };
        const kd = (e) => { if (e.key === "Escape") done(false); };
        o.onclick = (e) => { const b = e.target.closest("[data-r]"); if (b) done(b.dataset.r === "1"); else if (e.target === o) done(false); };
        document.addEventListener("keydown", kd); document.body.appendChild(o); o.querySelector('[data-r="1"]').focus();
      });
      const login = async () => {
        const btn = $("glogin"); if (!btn || !cloud) return; btn.disabled = true;
        try {
          // 팝업이 클릭 직후에 열리도록 이 앞에서 await 하지 않는다(브라우저가 클릭과 떨어진 팝업을 막을 수 있다)
          const r = await cloud.loginGoogle(() => ask("이 구글 계정에 이미 저장된 기록이 있어요", "불러오면 이 기기에서 임시로 담은 기록은 사라져요.<br>계속할까요?", "불러오기"));
          if (r === "cancelled") { btn.disabled = false; notify("불러오기를 취소했어요. 로그인하지 않았어요"); return; }
          if (r === "closed") { btn.disabled = false; notify("로그인 창이 닫혔어요. 다시 눌러 주세요", 4000); return; }
          if (r === "linked") await flush(); // 같은 ID에 연결됐으므로 담아 둔 기록을 새로고침 전에 저장
          cloud = null; clearTimeout(timer); // 계정이 바뀌므로 이 화면의 옛 값은 더 쓰지 않는다
          msgAfterReload(r === "linked" ? "구글 계정으로 로그인했어요. 담아 둔 기록이 그대로 이어져요" : "구글 계정에 저장된 기록을 불러왔어요");
          location.reload();
        } catch (e) {
          console.error(e); btn.disabled = false;
          const code = (e && e.code) || (e && e.name) || "unknown";
          notify(e && e.code === "auth/popup-blocked" ? "팝업이 막혔어요. 팝업을 허용한 뒤 다시 눌러 주세요 (auth/popup-blocked)" : `로그인하지 못했어요 (${code}). 이 코드를 알려 주세요`, 7000);
        }
      };
      const logout = async () => {
        if (!cloud) return;
        if (!(await ask("로그아웃할까요?", "즐겨찾기도 이 기기에서 함께 지워져요.<br>다시 로그인해도 즐겨찾기는 돌아오지 않아요.", "로그아웃"))) return;
        try {
          await flush(); await cloud.logout();
          cloud = null; clearTimeout(timer);
          try { localStorage.removeItem(KEY); } catch (e) {}
          msgAfterReload("로그아웃했어요. 즐겨찾기도 함께 지웠어요");
          location.reload();
        } catch (e) { console.error(e); notify(`로그아웃하지 못했어요 (${(e && e.code) || "unknown"}). 잠시 뒤 다시 시도해 주세요`, 5000); }
      };
      // 저장 기록 초기화: 이 서비스가 저장한 것(즐겨찾기=localStorage의 leakbase 키, 나머지 4개=DB 문서)만 지운다. localStorage.clear()는 쓰지 않는다.
      const resetAll = async () => {
        if (!(await ask("저장 기록을 초기화할까요?", "즐겨찾기·최근 본 사고·비교함·내 서비스·체크리스트를 모두 지워요.<br>구글 계정으로 로그인 중이면 다른 기기의 같은 기록도 지워지고, 되돌릴 수 없어요.", "초기화"))) return;
        clearTimeout(timer);
        db.favs = []; db.recent = []; db.cmp = []; db.services = []; db.checks = {};
        try { localStorage.removeItem(KEY); } catch (e) {}
        let saved = true;
        if (cloud) { try { lastSent = ""; await cloud.save({ recent: [], cmp: [], services: [], checks: {} }); lastSent = snap(); } catch (e) { console.error(e); saved = false; } }
        draw();
        notify(saved ? "저장 기록을 모두 지웠어요" : "이 화면의 기록은 지웠지만 저장 서버에서는 지우지 못했어요. 잠시 뒤 다시 시도해 주세요", saved ? 2600 : 6000);
      };
      const draw = () => {
        v.innerHTML = `${acctHtml()}<div class="chips tabs" role="group" aria-label="내 정보 보기 선택">${TABS.map(([k, l]) => `<button type="button" class="chip${k === tab ? " active" : ""}" data-tab="${k}" aria-pressed="${k === tab}">${l}</button>`).join("")}</div>${panes[tab]()}<section class="reset-zone"><button type="button" class="button small-button quiet" id="resetall">저장 기록 초기화</button><p class="small muted">즐겨찾기·최근 본 사고·비교함·내 서비스·체크리스트를 모두 지워요.</p></section>`;
        if (tab === "services") $("af").onsubmit = (e) => { e.preventDefault(); addService(e.target.s.value); draw(); };
      };
      v.onclick = (e) => {
        if (e.target.closest("#glogin")) { login(); return; }
        if (e.target.closest("#glogout")) { logout(); return; }
        if (e.target.closest("#resetall")) { resetAll(); return; }
        const t = e.target.closest("[data-tab]");
        if (t) { if (t.dataset.tab !== tab) { tab = t.dataset.tab; history.replaceState(null, "", location.pathname + location.search + (tab === "services" ? "" : "#" + tab)); draw(); } return; }
        if (e.target.dataset.del !== undefined) { db.services.splice(+e.target.dataset.del, 1); save(); draw(); }
      };
      draw();
      try { const m = sessionStorage.getItem("lb-auth-msg"); if (m) { sessionStorage.removeItem("lb-auth-msg"); notify(m); } } catch (e) {}
      if (cloud) cloud.who().then((w) => { acct = w; draw(); }).catch(() => { acct = { off: true }; draw(); });
    },

    help() {
      // 연락처는 공식 기관 안내(KISA·개인정보보호위원회 등) 기준. 바뀔 수 있으므로 화면에도 확인 안내를 둠
      const C = [
        ["개인정보침해 신고센터", "118", "118", "https://privacy.kisa.or.kr", "개인정보 침해 신고·상담 (한국인터넷진흥원)"],
        ["경찰청 사이버범죄 신고", "182", "182", "https://ecrm.police.go.kr", "해킹·피싱 등 범죄 피해 신고"],
        ["금융감독원", "1332", "1332", "https://www.fss.or.kr/s1332", "금융회사·신용정보회사의 개인신용정보 침해 문의"],
        ["개인정보 분쟁조정위원회", "1833-6972", "1833-6972", "https://www.kopico.go.kr", "피해 구제를 위한 분쟁조정 신청"]
      ];
      const TODO = ["해당 기업의 공식 공지·안내 확인", "같은 비밀번호를 쓰는 서비스까지 비밀번호 변경", "결제·카드 이용 내역 확인, 이상 시 카드사 문의", "출처가 불분명한 문자·전화·링크 주의"];
      v.innerHTML = `<h1>유출이 의심될 때</h1><p class="lead">피해가 의심되면 아래 기관에 신고하거나 상담할 수 있어요.</p>
${C.map(([n, d, tel, url, desc]) => `<article class="panel contact"><div class="panel-title"><strong>${n}</strong></div><p class="small">${desc}</p><div class="row"><a class="button small-button primary" href="tel:${tel}">${ICON.phone}전화 ${d}</a><a class="button small-button" href="${url}" target="_blank" rel="noopener">누리집 열기</a></div></article>`).join("")}
<section class="panel"><h2>먼저 해볼 일</h2><ul class="todo">${TODO.map((t) => `<li>${t}</li>`).join("")}</ul><a class="button small-button" href="${P("list.html")}">사고 목록 보기</a></section>
<p class="notice">연락처는 공식 기관 안내를 기준으로 정리했습니다. 변경될 수 있으니 신고 전 각 기관 누리집에서 확인해 주세요.</p>`;
    },

    checklist() {
      const L = db.favs.map(find).filter(Boolean);
      if (!L.length) { v.innerHTML = empty("관심 사고를 저장하면 조치 현황을 모아볼 수 있어요.", `<a class="button small-button" href="${P("list.html")}">사고 둘러보기</a>`); return; }
      const done = L.filter((a) => prog(a) === a.actions.length).length;
      v.innerHTML = `<p class="small muted">관심 저장한 사고의 할 일을 모아 보는 곳이에요.</p><section class="panel soft"><h2>전체 진행</h2><strong>${L.length}건 중 ${done}건 완료</strong></section>${L.map((a) => `<section class="panel"><div class="panel-title"><strong>${a.title}</strong><span class="chip">${prog(a)}/${a.actions.length}</span></div>${stamp(a)}${checkList(a)}<a class="button small-button" href="${P("detail.html")}?id=${a.id}">상세 보기</a></section>`).join("")}<p class="notice">모든 항목을 완료해도 안전하다는 뜻은 아닙니다.</p>`;
      v.onchange = (e) => { if (e.target.dataset.i) { toggleCheck(e.target.dataset.id, +e.target.dataset.i, e.target.checked); pages.checklist(); } };
    }
  };
  // 예전 관심·최근 주소(saved.html)는 내 정보 화면으로 보냄
  if (body.dataset.page === "saved") { location.replace(base + "pages/my.html" + (location.hash === "#recent" ? "#recent" : "#favorites")); return; }
  await boot();
});
