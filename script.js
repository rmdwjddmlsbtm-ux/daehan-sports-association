/* 대한스포츠문화교육협회 공식 홈페이지 — 인터랙션 스크립트
 * · 헤더 스크롤 / 모바일 메뉴
 * · 등록 민간자격 검색·분류 필터
 * · 명상·힐링·교육 영상관 탭 / 4-4-4 호흡 가이드
 * · 큰 화면 방송·영상 교육관(시어터 플레이어): YouTube URL 재생 · 전체화면 · 큰 화면 호흡 가이드 · 교육 카드
 * · 외부 모니터·TV 듀얼 스크린 송출: window.open 전용 송출 뷰 + BroadcastChannel 실시간 동기화
 * · 자료실 내장 자료 4종 모달 열람·인쇄/PDF · 외부 모니터 연결 방법 안내 모달
 * · i18n.js(6개 언어)와 연동: 언어 변경("dse:langchange") 시 동적 문구 갱신
 */
(function () {
  "use strict";

  var I18N = window.DSE_I18N || null;

  function T(key, fallback) {
    if (I18N && typeof I18N.t === "function") {
      var v = I18N.t(key);
      if (v !== null && v !== undefined && v !== "") return v;
    }
    return fallback !== undefined ? fallback : "";
  }
  function speechLang() {
    return (I18N && typeof I18N.speechLang === "function") ? I18N.speechLang() : "ko-KR";
  }
  function qsa(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function onLangChange(fn) {
    document.addEventListener("dse:langchange", fn);
  }

  /* 외부 모니터 송출창(별도 창)에 document.write로 넣는 전용 송출 뷰.
     메뉴 없이 큰 화면 전용이며, BroadcastChannel("dse-broadcast")로 본 화면과 실시간 동기화된다. */
  var BROADCAST_HTML = (function () {
    var css = [
      "html,body{margin:0;height:100%;background:#081c31;color:#fff;overflow:hidden;font-family:'Pretendard','Noto Sans KR','Malgun Gothic','Noto Sans Thai','Noto Sans SC','Hiragino Sans','Yu Gothic',system-ui,sans-serif}",
      "#stage{position:fixed;inset:0}",
      ".idle,.breath,.card{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}",
      ".idle{gap:16px;padding:5vw;background:radial-gradient(120% 120% at 18% 8%,#1a4f7c 0%,#0c2a48 52%,#081c31 100%)}",
      ".kicker{font-size:clamp(.8rem,1.2vw,1.15rem);font-weight:800;letter-spacing:.1em;color:#8fd3da;border:1px solid rgba(143,211,218,.45);padding:6px 16px;border-radius:999px}",
      "h1{font-size:clamp(1.6rem,4vw,3.6rem);margin:0;line-height:1.25;font-weight:800}",
      "p{font-size:clamp(.9rem,1.6vw,1.45rem);color:#cfe0f2;max-width:72vw;margin:0;line-height:1.6}",
      "iframe{position:absolute;inset:0;width:100%;height:100%;border:0}",
      ".breath{gap:4vh;background:radial-gradient(120% 120% at 50% 20%,#125074 0%,#0d3350 55%,#0a2238 100%)}",
      ".circle{width:min(46vh,46vw);aspect-ratio:1;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:2vh;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.32),rgba(127,211,217,.16) 60%,rgba(255,255,255,.04));border:3px solid rgba(255,255,255,.4);box-shadow:0 0 0 20px rgba(255,255,255,.05);transform:scale(.78);transition:transform 4s linear,box-shadow 4s linear}",
      ".circle.is-inhale{transform:scale(1.08);box-shadow:0 0 0 36px rgba(127,211,217,.12)}",
      ".circle.is-hold{transform:scale(1.08);box-shadow:0 0 0 36px rgba(242,184,75,.14)}",
      ".circle.is-exhale{transform:scale(.78);box-shadow:0 0 0 8px rgba(255,255,255,.04)}",
      ".phase{font-size:clamp(1.8rem,4.6vw,4.2rem);font-weight:800}",
      ".sub{font-size:clamp(.9rem,1.8vw,1.6rem);color:#cfe0f2;margin-top:.4vh}",
      ".meta{font-size:clamp(.9rem,1.6vw,1.4rem);color:#cfe0f2}",
      ".meta strong{color:#fff;font-size:clamp(1.3rem,2.6vw,2.2rem);margin-right:6px}",
      ".card{gap:18px;padding:5vw;background:linear-gradient(160deg,#0f3350 0%,#123b5b 50%,#0d4a52 100%)}",
      ".card h1{font-size:clamp(1.4rem,3.4vw,3rem)}",
      ".bar{position:fixed;right:16px;top:16px;display:flex;align-items:center;gap:10px;z-index:9;opacity:.4;transition:opacity .2s}",
      ".bar:hover{opacity:1}",
      ".badge{display:inline-flex;align-items:center;gap:7px;padding:6px 14px;border-radius:999px;background:rgba(4,16,30,.7);border:1px solid rgba(255,255,255,.25);font-size:clamp(.7rem,1vw,1rem);font-weight:800}",
      ".badge i{width:9px;height:9px;border-radius:50%;background:#93a9bf;display:inline-block}",
      ".badge[data-state='live'] i{background:#ff5a5a;box-shadow:0 0 0 4px rgba(255,90,90,.25);animation:pl 1.4s infinite}",
      ".badge[data-state='breath'] i{background:#7fd3d9}",
      "@keyframes pl{0%,100%{opacity:1}50%{opacity:.35}}",
      "#fs{border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.12);color:#fff;padding:8px 16px;border-radius:999px;font-size:clamp(.75rem,1vw,1rem);font-weight:700;cursor:pointer}",
      "[hidden]{display:none !important}"
    ].join("");
    var js = [
      "(function(){",
      "var $=function(id){return document.getElementById(id);};",
      "var idle=$('idle'),frame=$('frame'),breath=$('breath'),card=$('card'),circle=$('circle'),phase=$('phase'),sub=$('sub'),cycles=$('cycles'),cyclesLabel=$('cyclesLabel');",
      "var idleKicker=$('idleKicker'),idleTitle=$('idleTitle'),idleSub=$('idleSub'),cardKicker=$('cardKicker'),cardTitle=$('cardTitle'),cardText=$('cardText'),badge=$('badge'),fs=$('fs');",
      "var labels={},fsIn='',fsOut='',ch=null;",
      "function show(el){[idle,frame,breath,card].forEach(function(x){x.hidden=(x!==el);});}",
      "function setBadge(st,txt){badge.setAttribute('data-state',st);badge.innerHTML='<i></i>'+(txt||'');}",
      "function applyBreath(idx,cyc){var ks=['inhale','hold','exhale'];var k=ks[idx]||'inhale';circle.classList.remove('is-inhale','is-hold','is-exhale');void circle.offsetWidth;circle.classList.add('is-'+k);phase.textContent=labels['phase_'+k]||'';sub.textContent=labels['sub_'+k]||'';cycles.textContent=String(cyc||0);}",
      "function render(m){labels=m.labels||{};fsIn=labels.fullscreen||'Fullscreen';fsOut=labels.fullscreenExit||'Exit fullscreen';fs.textContent=document.fullscreenElement?fsOut:fsIn;",
      "idleKicker.textContent=labels.kicker||'';idleTitle.textContent=labels.idleTitle||'';idleSub.textContent=labels.idleDesc||'';cardKicker.textContent=labels.cardBadge||'';cyclesLabel.textContent=labels.cyclesLabel||'';",
      "if(m.mode==='url'&&m.embedUrl){if(frame.getAttribute('src')!==m.embedUrl)frame.setAttribute('src',m.embedUrl);show(frame);setBadge('live',labels.badgeLive);}",
      "else if(m.mode==='breath'){frame.removeAttribute('src');show(breath);setBadge('breath',labels.badgeBreath);applyBreath(m.breathIdx||0,m.cycles||0);}",
      "else if(m.mode==='card'){frame.removeAttribute('src');cardTitle.textContent=m.cardTitle||'';cardText.textContent=m.cardText||'';show(card);setBadge('card',labels.badgeCard);}",
      "else{frame.removeAttribute('src');show(idle);setBadge('idle',labels.badgeIdle);}",
      "if(m.docTitle)document.title=m.docTitle;}",
      "try{ch=new BroadcastChannel('dse-broadcast');ch.onmessage=function(e){var m=e.data||{};if(m.type==='state'){render(m);}else if(m.type==='breath'){applyBreath(m.idx||0,m.cycles||0);}};ch.postMessage({type:'hello'});}catch(err){}",
      "fs.addEventListener('click',function(){try{if(!document.fullscreenElement){var p=document.documentElement.requestFullscreen();if(p&&p.catch)p.catch(function(){});}else{document.exitFullscreen();}}catch(err){}});",
      "document.addEventListener('fullscreenchange',function(){fs.textContent=document.fullscreenElement?fsOut:fsIn;});",
      "document.getElementById('stage').addEventListener('dblclick',function(){fs.click();});",
      "})();"
    ].join("");
    return '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Broadcast Output</title><style>' + css + '</style></head><body>' +
      '<div id="stage">' +
      '<div id="idle" class="idle"><span class="kicker" id="idleKicker"></span><h1 id="idleTitle"></h1><p id="idleSub"></p></div>' +
      '<iframe id="frame" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen hidden></iframe>' +
      '<div id="breath" class="breath" hidden><div class="circle" id="circle"><div class="phase" id="phase"></div><div class="sub" id="sub"></div></div><div class="meta"><strong id="cycles">0</strong><span id="cyclesLabel"></span></div></div>' +
      '<div id="card" class="card" hidden><span class="kicker" id="cardKicker"></span><h1 id="cardTitle"></h1><p id="cardText"></p></div>' +
      '<div class="bar"><span class="badge" id="badge" data-state="idle"><i></i></span><button id="fs" type="button">Fullscreen</button></div>' +
      '</div><script>' + js + '<\/script></body></html>';
  })();

  function init() {
    setupHeader();
    setupMobileNav();
    setupQualFilter();
    setupMediaTabs();
    setupBreathGuide();
    setupTheater();
    setupResources();
    setupConnectGuide();
    setupSupportCopy();
    setupCertModal();
    setupToTop();
  }

  /* ── 헤더 스크롤 그림자 + 현재 섹션 표시 ── */
  function setupHeader() {
    var header = document.getElementById("siteHeader");
    var links = qsa(".site-nav a[href^='#']");
    var sections = links
      .map(function (a) { return document.querySelector(a.getAttribute("href")); })
      .filter(Boolean);

    function onScroll() {
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
      var pos = window.scrollY + 120;
      var current = null;
      sections.forEach(function (sec) {
        if (sec.offsetTop <= pos) current = sec;
      });
      links.forEach(function (a) {
        var active = current && a.getAttribute("href") === "#" + current.id;
        a.classList.toggle("is-active", !!active);
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ── 모바일 메뉴 ── */
  function setupMobileNav() {
    var toggle = document.getElementById("navToggle");
    var nav = document.getElementById("siteNav");
    if (!toggle || !nav) return;
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ── 등록 민간자격 검색·분류 필터 ── */
  function setupQualFilter() {
    var input = document.getElementById("qualSearch");
    var chips = qsa("#qualChips .chip");
    var cards = qsa(".qual-card");
    var countEl = document.getElementById("qualCount");
    var emptyEl = document.getElementById("qualEmpty");
    if (!cards.length) return;
    var activeCat = "all";

    function norm(s) { return (s || "").toLowerCase().replace(/\s+/g, ""); }

    function apply() {
      var q = norm(input ? input.value : "");
      var shown = 0;
      cards.forEach(function (card) {
        var catOk = activeCat === "all" || card.dataset.cat === activeCat;
        var text = norm(card.textContent);
        var qOk = !q || text.indexOf(q) !== -1;
        var show = catOk && qOk;
        card.style.display = show ? "" : "none";
        if (show) shown += 1;
      });
      if (countEl) countEl.textContent = String(shown);
      if (emptyEl) emptyEl.classList.toggle("is-visible", shown === 0);
    }

    if (input) input.addEventListener("input", apply);
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        chips.forEach(function (c) { c.classList.remove("is-active"); c.setAttribute("aria-pressed", "false"); });
        chip.classList.add("is-active");
        chip.setAttribute("aria-pressed", "true");
        activeCat = chip.dataset.cat || "all";
        apply();
      });
    });
    onLangChange(apply);
    apply();
  }

  /* ── 명상·힐링·교육 영상관: 카테고리 탭 ── */
  function setupMediaTabs() {
    var tabs = qsa("#mediaTabs .chip");
    var cards = qsa(".guide-card");
    if (!tabs.length) return;
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var cat = tab.dataset.cat || "all";
        tabs.forEach(function (t) { t.classList.remove("is-active"); t.setAttribute("aria-pressed", "false"); });
        tab.classList.add("is-active");
        tab.setAttribute("aria-pressed", "true");
        cards.forEach(function (card) {
          var show = cat === "all" || card.dataset.cat === cat;
          card.classList.toggle("is-hidden", !show);
        });
      });
    });
  }

  /* ── 4-4-4 호흡 명상 가이드 (작은 패널) ── */
  function setupBreathGuide() {
    var circle = document.getElementById("breathCircle");
    var phaseEl = document.getElementById("breathPhase");
    var cycleEl = document.getElementById("breathCycles");
    var secEl = document.getElementById("breathSeconds");
    var startBtn = document.getElementById("breathStart");
    var resetBtn = document.getElementById("breathReset");
    var voiceBox = document.getElementById("breathVoice");
    if (!circle || !startBtn) return;

    var PHASES = [
      { key: "inhale", label: "breath.inhale.label", sub: "breath.inhale.sub", say: "breath.inhale.say" },
      { key: "hold", label: "breath.hold.label", sub: "breath.hold.sub", say: "breath.hold.say" },
      { key: "exhale", label: "breath.exhale.label", sub: "breath.exhale.sub", say: "breath.exhale.say" }
    ];
    var timer = null;
    var phaseTimer = null;
    var running = false;
    var phaseIdx = 0;
    var cycles = 0;
    var elapsed = 0;

    function say(text) {
      if (!voiceBox || !voiceBox.checked) return;
      try {
        if (!("speechSynthesis" in window)) return;
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = speechLang();
        u.rate = 0.85;
        u.volume = 0.9;
        window.speechSynthesis.speak(u);
      } catch (e) { /* 음성 안내 미지원 브라우저는 조용히 무시 */ }
    }

    function renderPhase(idx) {
      var p = PHASES[idx];
      circle.classList.remove("is-inhale", "is-hold", "is-exhale");
      void circle.offsetWidth; // 강제 리플로우로 transition 재시작
      circle.classList.add("is-" + p.key);
      if (phaseEl) phaseEl.innerHTML = T(p.label, "들이마세요") + "<small>" + T(p.sub, "") + "</small>";
    }

    function setPhase(idx) {
      renderPhase(idx);
      say(T(PHASES[idx].say, ""));
    }

    function tick() {
      elapsed += 1;
      if (secEl) secEl.textContent = String(elapsed);
    }

    function nextPhase() {
      phaseIdx = (phaseIdx + 1) % PHASES.length;
      if (phaseIdx === 0) {
        cycles += 1;
        if (cycleEl) cycleEl.textContent = String(cycles);
      }
      setPhase(phaseIdx);
    }

    function start() {
      if (running) return;
      running = true;
      startBtn.textContent = T("bp.pause", "일시정지");
      startBtn.classList.remove("is-primary");
      setPhase(phaseIdx);
      timer = window.setInterval(tick, 1000);
      phaseTimer = window.setInterval(nextPhase, 4000);
    }

    function pause() {
      running = false;
      startBtn.textContent = T("bp.start", "시작");
      startBtn.classList.add("is-primary");
      window.clearInterval(timer);
      window.clearInterval(phaseTimer);
      timer = null; phaseTimer = null;
      if ("speechSynthesis" in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    }

    function reset() {
      pause();
      phaseIdx = 0; cycles = 0; elapsed = 0;
      if (cycleEl) cycleEl.textContent = "0";
      if (secEl) secEl.textContent = "0";
      circle.classList.remove("is-inhale", "is-hold", "is-exhale");
      if (phaseEl) phaseEl.innerHTML = T("bp.ready", "준비됐어요") + "<small>" + T("bp.ready.sub", "") + "</small>";
    }

    startBtn.addEventListener("click", function () { running ? pause() : start(); });
    if (resetBtn) resetBtn.addEventListener("click", reset);

    onLangChange(function () {
      if (running) {
        renderPhase(phaseIdx);
        startBtn.textContent = T("bp.pause", "일시정지");
      } else {
        startBtn.textContent = T("bp.start", "시작");
        if (resetBtn) resetBtn.textContent = T("bp.reset", "처음부터");
        if (phaseEl) phaseEl.innerHTML = T("bp.ready", "준비됐어요") + "<small>" + T("bp.ready.sub", "") + "</small>";
      }
    });

    reset();
  }

  /* ── 큰 화면 방송·영상 교육관 (시어터 플레이어 + 외부 모니터 송출) ── */
  function setupTheater() {
    var screen = document.getElementById("theaterScreen");
    if (!screen) return;
    var placeholder = document.getElementById("theaterPlaceholder");
    var frame = document.getElementById("theaterFrame");
    var breathBox = document.getElementById("theaterBreath");
    var badge = document.getElementById("theaterBadge");
    var badgeText = document.getElementById("theaterBadgeText");
    var modeBtns = qsa(".theater-mode [data-mode]");
    var listBtns = qsa("#theaterList [data-mode]");
    var fsBtn = document.getElementById("theaterFs");
    var form = document.getElementById("theaterUrlForm");
    var input = document.getElementById("theaterUrl");
    var clearBtn = document.getElementById("theaterClear");
    var errEl = document.getElementById("theaterErr");
    var tbCircle = document.getElementById("tbCircle");
    var tbPhase = document.getElementById("tbPhase");
    var tbSub = document.getElementById("tbSub");
    var tbCycles = document.getElementById("tbCycles");
    var tbToggle = document.getElementById("tbToggle");
    var tbReset = document.getElementById("tbReset");
    var cardBox = document.getElementById("theaterCard");
    var cardTitle = document.getElementById("theaterCardTitle");
    var cardText = document.getElementById("theaterCardText");
    var cardBack = document.getElementById("theaterCardBack");
    var extBtn = document.getElementById("theaterExt");
    var extStatus = document.getElementById("theaterExtStatus");

    var state = "idle";
    var embedUrl = "";
    var showErr = false;
    var cardEl = null;
    var cardData = null;
    var bcWin = null;
    var popupBlocked = false;
    var channel = null;
    try { if ("BroadcastChannel" in window) channel = new BroadcastChannel("dse-broadcast"); } catch (e) { channel = null; }

    var PH = [
      { key: "inhale", label: "breath.inhale.label", sub: "breath.inhale.sub" },
      { key: "hold", label: "breath.hold.label", sub: "breath.hold.sub" },
      { key: "exhale", label: "breath.exhale.label", sub: "breath.exhale.sub" }
    ];
    var breath = { running: false, idx: 0, cycles: 0, timer: null };

    function setBadge(s) {
      if (!badge || !badgeText) return;
      badge.setAttribute("data-state", s);
      if (s === "live") badgeText.textContent = T("th.badgeLive", "LIVE · 영상 재생");
      else if (s === "breath") badgeText.textContent = T("th.badgeBreath", "명상 진행 중");
      else if (s === "card") badgeText.textContent = T("th.badgeCard", "교육 카드");
      else badgeText.textContent = T("th.badgeIdle", "대기");
    }

    function buildLabels() {
      return {
        fullscreen: T("bc.fullscreen", "⛶ 전체화면"),
        fullscreenExit: T("bc.fullscreenExit", "⛶ 전체화면 종료"),
        badgeIdle: T("th.badgeIdle", "대기"),
        badgeLive: T("th.badgeLive", "LIVE · 영상 재생"),
        badgeBreath: T("th.badgeBreath", "명상 진행 중"),
        badgeCard: T("th.badgeCard", "교육 카드"),
        kicker: T("th.kicker", "교육 · 방송 시어터"),
        idleTitle: T("th.idleTitle", "큰 화면 방송·영상 교육관"),
        idleDesc: T("th.idleDesc", ""),
        cardBadge: T("bc.cardBadge", "교육 카드"),
        cyclesLabel: T("bp.cycles", "호흡 횟수"),
        phase_inhale: T("breath.inhale.label", "들이마세요"),
        sub_inhale: T("breath.inhale.sub", ""),
        phase_hold: T("breath.hold.label", "멈추세요"),
        sub_hold: T("breath.hold.sub", ""),
        phase_exhale: T("breath.exhale.label", "내쉬세요"),
        sub_exhale: T("breath.exhale.sub", "")
      };
    }

    function postState() {
      if (!channel) return;
      try {
        channel.postMessage({
          type: "state",
          mode: state,
          embedUrl: state === "url" ? embedUrl : "",
          cardTitle: cardData ? cardData.title : "",
          cardText: cardData ? cardData.text : "",
          breathIdx: breath.idx,
          cycles: breath.cycles,
          labels: buildLabels(),
          docTitle: T("bc.broadcastTitle", "대한스포츠문화교육협회 — 외부 모니터 송출")
        });
      } catch (e) {}
    }
    function postBreath() {
      if (!channel) return;
      try { channel.postMessage({ type: "breath", idx: breath.idx, cycles: breath.cycles }); } catch (e) {}
    }

    if (channel) {
      channel.onmessage = function (e) {
        var m = e.data || {};
        if (m.type === "hello") { postState(); postBreath(); }
      };
    }

    function updateExtStatus() {
      if (!extStatus) return;
      if (popupBlocked) {
        extStatus.textContent = T("bc.popupBlocked", "팝업이 차단되어 송출창을 열지 못했습니다.");
        extStatus.classList.add("is-error");
        return;
      }
      extStatus.classList.remove("is-error");
      extStatus.textContent = (bcWin && !bcWin.closed) ? T("bc.statusOpen", "외부 모니터 송출창: 연결됨") : T("bc.statusClosed", "외부 모니터 송출창: 닫힘");
    }

    function openBroadcast() {
      popupBlocked = false;
      try {
        if (!bcWin || bcWin.closed) {
          bcWin = window.open("", "dseBroadcast", "width=1280,height=800,menubar=no,toolbar=no,location=no,status=no");
          if (bcWin && !bcWin.__dseBroadcast) {
            bcWin.document.open();
            bcWin.document.write(BROADCAST_HTML);
            bcWin.document.close();
            bcWin.__dseBroadcast = true;
          }
        }
        if (bcWin) { try { bcWin.focus(); } catch (e) {} }
      } catch (e) { bcWin = null; }
      if (!bcWin) {
        popupBlocked = true;
        updateExtStatus();
        return;
      }
      window.setTimeout(function () { postState(); postBreath(); }, 250);
      window.setTimeout(function () { postState(); postBreath(); }, 900);
      updateExtStatus();
    }

    function readCard(el) {
      if (!el) return { title: "", text: "" };
      var h = el.querySelector(".guide-head h3") || el.querySelector("h3");
      var p = el.querySelector("p");
      return { title: h ? h.textContent.trim() : "", text: p ? p.textContent.trim() : "" };
    }

    function paintPhase() {
      var p = PH[breath.idx];
      tbCircle.classList.remove("is-inhale", "is-hold", "is-exhale");
      void tbCircle.offsetWidth;
      tbCircle.classList.add("is-" + p.key);
      tbPhase.textContent = T(p.label, "들이마세요");
      tbSub.textContent = T(p.sub, "");
      postBreath();
    }

    function stopBreath() {
      breath.running = false;
      if (breath.timer) { window.clearInterval(breath.timer); breath.timer = null; }
      if (tbToggle) {
        tbToggle.textContent = T("bp.start", "시작");
        tbToggle.classList.add("is-primary");
      }
    }

    function startBreath() {
      if (breath.running) return;
      breath.running = true;
      tbToggle.textContent = T("bp.pause", "일시정지");
      tbToggle.classList.remove("is-primary");
      paintPhase();
      breath.timer = window.setInterval(function () {
        breath.idx = (breath.idx + 1) % PH.length;
        if (breath.idx === 0) {
          breath.cycles += 1;
          if (tbCycles) tbCycles.textContent = String(breath.cycles);
        }
        paintPhase();
      }, 4000);
    }

    function resetBreath() {
      stopBreath();
      breath.idx = 0; breath.cycles = 0;
      if (tbCycles) tbCycles.textContent = "0";
      if (tbCircle) tbCircle.classList.remove("is-inhale", "is-hold", "is-exhale");
      if (tbPhase) tbPhase.textContent = T("bp.ready", "준비됐어요");
      if (tbSub) tbSub.textContent = T("bp.ready.sub", "");
      postBreath();
    }

    function clearErr() {
      showErr = false;
      if (errEl) { errEl.hidden = true; errEl.textContent = ""; }
    }

    function setMode(mode, opts) {
      opts = opts || {};
      state = mode;
      if (screen) screen.setAttribute("data-state", mode);
      modeBtns.forEach(function (b) { b.classList.toggle("is-active", b.dataset.mode === mode); });
      listBtns.forEach(function (b) { b.classList.toggle("is-active", b.dataset.mode === mode && (mode !== "breath" || opts.autoStart)); });

      if (mode === "idle") {
        stopBreath();
        frame.hidden = true; frame.removeAttribute("src");
        breathBox.hidden = true;
        if (cardBox) cardBox.hidden = true;
        placeholder.hidden = false;
        setBadge("idle");
      } else if (mode === "url") {
        stopBreath();
        breathBox.hidden = true;
        if (cardBox) cardBox.hidden = true;
        if (embedUrl) {
          placeholder.hidden = true;
          frame.hidden = false;
          if (frame.getAttribute("src") !== embedUrl) frame.setAttribute("src", embedUrl);
          setBadge("live");
        } else {
          placeholder.hidden = false;
          frame.hidden = true;
          setBadge("idle");
        }
      } else if (mode === "breath") {
        frame.hidden = true; frame.removeAttribute("src");
        placeholder.hidden = true;
        if (cardBox) cardBox.hidden = true;
        breathBox.hidden = false;
        setBadge("breath");
        resetBreath();
        if (opts.autoStart) startBreath();
      } else if (mode === "card") {
        stopBreath();
        frame.hidden = true; frame.removeAttribute("src");
        breathBox.hidden = true;
        placeholder.hidden = true;
        cardData = readCard(cardEl);
        if (cardTitle) cardTitle.textContent = cardData.title;
        if (cardText) cardText.textContent = cardData.text;
        if (cardBox) cardBox.hidden = false;
        setBadge("card");
      }
      postState();
    }

    /* 유튜브 URL → 임베드 URL. 지원: watch?v=, youtu.be/, /live/ID, /shorts/ID, /embed/ID, /embed/live_stream?channel=UC… */
    function parseYouTube(raw) {
      var v = String(raw || "").trim();
      if (!v) return null;
      if (!/^https?:\/\//i.test(v)) v = "https://" + v;
      var u;
      try { u = new URL(v); } catch (e) { return null; }
      var host = u.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
      var path = u.pathname || "/";
      var id = "";
      if (host === "youtu.be") {
        id = path.split("/")[1] || "";
      } else if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
        if (path === "/embed/live_stream" || path === "/embed/live_stream/") {
          var ch = u.searchParams.get("channel") || "";
          if (/^UC[A-Za-z0-9_-]{20,}$/.test(ch)) {
            return "https://www.youtube.com/embed/live_stream?channel=" + ch + "&autoplay=1";
          }
          return null;
        }
        if (path === "/watch") id = u.searchParams.get("v") || "";
        else if (path.indexOf("/live/") === 0) id = path.split("/")[2] || "";
        else if (path.indexOf("/shorts/") === 0) id = path.split("/")[2] || "";
        else if (path.indexOf("/embed/") === 0) id = path.split("/")[2] || "";
        else if (path.charAt(0) === "/" && path.length > 1 && path.indexOf("/", 1) === -1) id = path.slice(1);
      }
      if (!/^[A-Za-z0-9_-]{6,20}$/.test(id)) return null;
      return "https://www.youtube.com/embed/" + id + "?rel=0&autoplay=1&playsinline=1";
    }

    modeBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        var m = b.dataset.mode;
        setMode(m);
        if (m === "url" && !embedUrl && input) input.focus();
      });
    });

    listBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        var m = b.dataset.mode;
        if (m === "breath") { setMode("breath", { autoStart: true }); }
        else if (m === "url") { setMode("url"); if (input) { input.focus(); if (input.select) input.select(); } }
        else setMode("idle");
        try { screen.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {}
      });
    });

    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var emb = parseYouTube(input ? input.value : "");
        if (!emb) {
          showErr = true;
          if (errEl) { errEl.textContent = T("th.urlError", ""); errEl.hidden = false; }
          return;
        }
        clearErr();
        embedUrl = emb;
        setMode("url");
        try { screen.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (err) {}
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        if (input) input.value = "";
        embedUrl = "";
        clearErr();
        setMode("idle");
      });
    }

    if (tbToggle) tbToggle.addEventListener("click", function () { breath.running ? stopBreath() : startBreath(); });
    if (tbReset) tbReset.addEventListener("click", function () { resetBreath(); });
    if (cardBack) cardBack.addEventListener("click", function () { setMode("idle"); });

    /* 교육 카드 → 큰 화면/외부 모니터로 보내기 */
    qsa(".guide-cast").forEach(function (btn) {
      btn.addEventListener("click", function () {
        cardEl = btn.closest(".guide-card");
        setMode("card");
        openBroadcast();
        try { screen.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {}
      });
    });

    if (extBtn) extBtn.addEventListener("click", function () { openBroadcast(); });

    /* 전체화면 (TV·프로젝터·강의실 대형 모니터 대응) */
    function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
    function updateFsLabel() {
      if (!fsBtn) return;
      fsBtn.textContent = fsEl() ? T("th.fullscreenExit", "⛶ 전체화면 종료") : T("th.fullscreen", "⛶ 전체화면 보기");
    }
    if (fsBtn) {
      fsBtn.addEventListener("click", function () {
        try {
          if (!fsEl()) {
            var req = screen.requestFullscreen || screen.webkitRequestFullscreen;
            if (req) { var p = req.call(screen); if (p && p.catch) p.catch(function () {}); }
          } else {
            var exit = document.exitFullscreen || document.webkitExitFullscreen;
            if (exit) { var p2 = exit.call(document); if (p2 && p2.catch) p2.catch(function () {}); }
          }
        } catch (e) { /* 전체화면 미지원 브라우저는 무시 */ }
      });
      document.addEventListener("fullscreenchange", updateFsLabel);
      document.addEventListener("webkitfullscreenchange", updateFsLabel);
      updateFsLabel();
    }

    onLangChange(function () {
      setBadge(state);
      updateFsLabel();
      if (state === "breath") {
        if (breath.running) {
          paintPhase();
          tbToggle.textContent = T("bp.pause", "일시정지");
          tbToggle.classList.remove("is-primary");
        } else {
          resetBreath();
        }
      }
      if (state === "card" && cardEl) {
        cardData = readCard(cardEl);
        if (cardTitle) cardTitle.textContent = cardData.title;
        if (cardText) cardText.textContent = cardData.text;
      }
      if (showErr && errEl) errEl.textContent = T("th.urlError", "");
      postState();
      updateExtStatus();
    });

    window.setInterval(updateExtStatus, 2500);
    setMode("idle");
  }

  /* ── 자료실: 내장 자료 4종 모달 열람 + 인쇄/PDF 저장 ── */
  function setupResources() {
    var modal = document.getElementById("resourceModal");
    if (!modal) return;
    var titleEl = document.getElementById("resModalTitle");
    var bodyEl = document.getElementById("resModalBody");
    var printBtn = document.getElementById("resPrint");
    var lastKey = null;
    var lastFocus = null;

    function render(key) {
      if (titleEl) titleEl.textContent = T(key + ".t", "자료실");
      if (bodyEl) bodyEl.innerHTML = T(key + ".body", "");
    }

    function open(key, trigger) {
      lastKey = key;
      lastFocus = trigger || null;
      render(key);
      modal.hidden = false;
      document.body.classList.add("res-modal-open");
      document.addEventListener("keydown", onKey);
      var x = modal.querySelector(".res-modal-x");
      if (x) x.focus();
    }

    function close() {
      modal.hidden = true;
      document.body.classList.remove("res-modal-open");
      document.removeEventListener("keydown", onKey);
      lastKey = null;
      if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
    }

    function onKey(e) {
      if (e.key === "Escape") close();
      if (e.key === "Tab") {
        var f = qsa('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal)
          .filter(function (el) { return !el.disabled && el.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }

    qsa(".res-open").forEach(function (btn) {
      btn.addEventListener("click", function () { open(btn.getAttribute("data-resource"), btn); });
    });
    qsa("[data-res-close]", modal).forEach(function (el) {
      el.addEventListener("click", close);
    });

    if (printBtn) {
      printBtn.addEventListener("click", function () {
        document.body.classList.add("printing-res");
        var cleanup = function () { document.body.classList.remove("printing-res"); };
        window.addEventListener("afterprint", cleanup, { once: true });
        window.setTimeout(cleanup, 60000);
        try { window.print(); } catch (e) { cleanup(); }
      });
    }

    onLangChange(function () {
      if (!modal.hidden && lastKey) render(lastKey);
    });
  }

  /* ── 외부 모니터·TV 연결 방법 안내 모달 ── */
  function setupConnectGuide() {
    var modal = document.getElementById("connectModal");
    var openBtn = document.getElementById("theaterConnectGuide");
    if (!modal || !openBtn) return;

    function close() {
      modal.hidden = true;
      document.body.classList.remove("res-modal-open");
      document.removeEventListener("keydown", onKey);
    }
    function onKey(e) { if (e.key === "Escape") close(); }

    openBtn.addEventListener("click", function () {
      modal.hidden = false;
      document.body.classList.add("res-modal-open");
      document.addEventListener("keydown", onKey);
      var x = modal.querySelector(".res-modal-x");
      if (x) x.focus();
    });
    qsa("[data-connect-close]", modal).forEach(function (el) {
      el.addEventListener("click", close);
    });
  }

  /* ── 후원 계좌 복사 버튼 ── */
  function setupSupportCopy() {
    var btn = document.getElementById("supCopyBtn");
    if (!btn) return;
    var num = btn.getAttribute("data-copy") || "";
    var timer = null;

    function done() {
      btn.classList.add("is-done");
      btn.textContent = T("sup.c1.copied", "복사됨 ✓");
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        btn.classList.remove("is-done");
        btn.textContent = T("sup.c1.copy", "복사");
      }, 1800);
    }
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = num;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        return ok;
      } catch (e) { return false; }
    }
    btn.addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(num).then(done, function () { if (fallback()) done(); });
      } else if (fallback()) {
        done();
      }
    });
    onLangChange(function () {
      if (!btn.classList.contains("is-done")) btn.textContent = T("sup.c1.copy", "복사");
    });
  }

  /* ── 고유번호증 보기 모달 (공개용 이미지) ── */
  function setupCertModal() {
    var modal = document.getElementById("certModal");
    if (!modal) return;
    var lastFocus = null;

    function close() {
      modal.hidden = true;
      document.body.classList.remove("res-modal-open");
      document.removeEventListener("keydown", onKey);
      if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
    }
    function onKey(e) { if (e.key === "Escape") close(); }

    qsa("[data-cert-open]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        lastFocus = btn;
        modal.hidden = false;
        document.body.classList.add("res-modal-open");
        document.addEventListener("keydown", onKey);
        var x = modal.querySelector(".res-modal-x");
        if (x) x.focus();
      });
    });
    qsa("[data-cert-close]", modal).forEach(function (el) {
      el.addEventListener("click", close);
    });
  }

  /* ── 맨 위로 버튼 ── */
  function setupToTop() {
    var btn = document.getElementById("toTop");
    if (!btn) return;
    function onScroll() {
      btn.classList.toggle("is-visible", window.scrollY > 500);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    onScroll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
