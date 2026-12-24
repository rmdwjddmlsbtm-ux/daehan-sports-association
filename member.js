/* 대한스포츠문화교육협회 후원 — 회원가입 · 로그인 · 마이페이지 · 5단계 회원등급 (미리보기 프로토타입)
 * · 저장 위치: localStorage("dse.members" / "dse.session") — 실서버 DB · 본인인증 · 소셜 로그인 연동 전 임시 저장
 * · 비밀번호는 평문 저장하지 않고 SHA-256(소금값) 해시로만 보관하며, 화면에는 휴대폰·이메일을 마스킹해 표시합니다.
 * · i18n.js의 6개 언어 사전(mem.* 키)과 연동: 언어 변경("dse:langchange") 시 열려 있는 화면도 다시 그립니다.
 */
(function () {
  "use strict";

  var I18N = window.DSE_I18N || null;
  function T(k, fb) {
    var v = I18N && typeof I18N.t === "function" ? I18N.t(k) : "";
    return (v !== null && v !== undefined && v !== "") ? v : (fb !== undefined ? fb : "");
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var K_MEMBERS = "dse.members", K_SESSION = "dse.session", K_ADMIN = "dse.adminDemo";

  /* 5단계 회원등급 — 데이터로 정의 (배지 색상 클래스 grade-g1 ~ grade-g5) */
  var GRADES = [
    { key: "general",    level: 1, cls: "grade-g1", ko: "일반회원",            nameKey: "mem.g1" },
    { key: "associate",  level: 2, cls: "grade-g2", ko: "준회원",              nameKey: "mem.g2" },
    { key: "regular",    level: 3, cls: "grade-g3", ko: "정회원",              nameKey: "mem.g3" },
    { key: "instructor", level: 4, cls: "grade-g4", ko: "강사·지도자",         nameKey: "mem.g4" },
    { key: "branch",     level: 5, cls: "grade-g5", ko: "지부·임원(관리자)",   nameKey: "mem.g5" }
  ];
  /* 가입 희망 유형 4종 — 유형에 따라 시작 등급과 승인 요청 등급이 정해집니다. */
  var TYPES = [
    { key: "general",    ko: "일반회원",     nameKey: "mem.type.general",    descKey: "mem.type.general.d",    toGrade: "general",   request: "" },
    { key: "course",     ko: "수강·자격회원", nameKey: "mem.type.course",     descKey: "mem.type.course.d",     toGrade: "associate", request: "" },
    { key: "instructor", ko: "강사·지도자",   nameKey: "mem.type.instructor", descKey: "mem.type.instructor.d", toGrade: "associate", request: "instructor" },
    { key: "branch",     ko: "지부·단체",     nameKey: "mem.type.branch",     descKey: "mem.type.branch.d",     toGrade: "associate", request: "branch" }
  ];
  /* 소속 권역 — 국내 6권역 / 해외 5권역 */
  var REGIONS = {
    domestic: [
      { code: "sudo",       ko: "수도권",  key: "mem.reg.sudo" },
      { code: "gangwon",    ko: "강원",    key: "mem.reg.gangwon" },
      { code: "chungcheong",ko: "충청",    key: "mem.reg.chungcheong" },
      { code: "honam",      ko: "호남",    key: "mem.reg.honam" },
      { code: "yeongnam",   ko: "영남",    key: "mem.reg.yeongnam" },
      { code: "jeju",       ko: "제주",    key: "mem.reg.jeju" }
    ],
    overseas: [
      { code: "sea",    ko: "동남아",      key: "mem.reg.sea" },
      { code: "easia",  ko: "동아시아",    key: "mem.reg.easia" },
      { code: "america",ko: "미주",        key: "mem.reg.america" },
      { code: "europe", ko: "유럽",        key: "mem.reg.europe" },
      { code: "global", ko: "글로벌 협력", key: "mem.reg.global" }
    ]
  };

  function gradeByKey(k) { for (var i = 0; i < GRADES.length; i++) if (GRADES[i].key === k) return GRADES[i]; return null; }
  function gradeLabel(g) { return g ? T(g.nameKey, g.ko) : ""; }
  function typeByKey(k) { for (var i = 0; i < TYPES.length; i++) if (TYPES[i].key === k) return TYPES[i]; return TYPES[0]; }
  function typeLabel(k) { var t = typeByKey(k); return T(t.nameKey, t.ko); }
  function regionLabel(scope, code) {
    var list = REGIONS[scope === "overseas" ? "overseas" : "domestic"];
    for (var i = 0; i < list.length; i++) if (list[i].code === code) return T(list[i].key, list[i].ko);
    return "";
  }
  function nextGrade(g) { var i = GRADES.indexOf(g); return i >= 0 && i < GRADES.length - 1 ? GRADES[i + 1] : null; }

  /* ---------- 저장소 ---------- */
  function loadMembers() { try { var v = JSON.parse(localStorage.getItem(K_MEMBERS) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function saveMembers(list) { try { localStorage.setItem(K_MEMBERS, JSON.stringify(list)); } catch (e) {} }
  function sessionId() { try { return JSON.parse(localStorage.getItem(K_SESSION) || "null"); } catch (e) { return null; } }
  function setSession(id) { try { if (id) localStorage.setItem(K_SESSION, JSON.stringify(id)); else localStorage.removeItem(K_SESSION); } catch (e) {} }
  function me() { var id = sessionId(); if (!id) return null; var list = loadMembers(); for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function byId(id) { var list = loadMembers(); for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function updateMe(fn) { var list = loadMembers(); for (var i = 0; i < list.length; i++) { if (list[i].id === sessionId()) { fn(list[i]); saveMembers(list); return list[i]; } } return null; }

  function adminDemo() { try { return sessionStorage.getItem(K_ADMIN) === "1"; } catch (e) { return false; } }

  /* ---------- 해시 / 마스킹 ---------- */
  function hashPw(pw, salt) {
    var data = salt + "|" + pw;
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      try {
        return window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(data)).then(function (buf) {
          return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
        }).catch(function () { return fbHash(data); });
      } catch (e) {}
    }
    return Promise.resolve(fbHash(data));
  }
  function fbHash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return "fb" + h.toString(16); }
  function maskPhone(p) { var d = String(p || "").replace(/[^0-9]/g, ""); if (d.length < 8) return esc(p || ""); return d.slice(0, 3) + "-****-" + d.slice(-4); }
  function maskEmail(e) { var s = String(e || ""); var i = s.indexOf("@"); if (i < 1) return esc(s); var id = s.slice(0, i), dom = s.slice(i + 1); var keep = id.slice(0, Math.min(2, id.length)); return keep + "***@" + dom.replace(/^(.)/, "$1***"); }
  function uid() { return "DM-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase(); }
  function nowISO() { return new Date().toISOString(); }
  function fmtDate(iso) { var d = new Date(iso); if (isNaN(d)) return "-"; return d.getFullYear() + "." + ("0" + (d.getMonth() + 1)).slice(-2) + "." + ("0" + d.getDate()).slice(-2); }

  /* ---------- 헤더(데스크톱 + 모바일 메뉴) ---------- */
  function badgeHtml(g) { return '<span class="grade-badge ' + g.cls + '">' + esc(gradeLabel(g)) + "</span>"; }

  function renderAuthAreas() {
    var u = me();
    var box = $("#headerAuth");
    var li = $("#navAuthLi");
    if (box) {
      if (u) {
        var g = gradeByKey(u.grade) || GRADES[0];
        box.innerHTML = '<span class="auth-chip" title="' + esc(typeLabel(u.type)) + ' · ' + esc(g.ko) + '"><span class="auth-name">' + esc(u.name) + "</span>" + badgeHtml(g) + "</span>" +
          '<button type="button" class="auth-link" data-mem-open="mypage">' + esc(T("mem.mypage", "마이페이지")) + "</button>" +
          '<button type="button" class="auth-out" data-mem-logout aria-label="' + esc(T("mem.logout", "로그아웃")) + '" title="' + esc(T("mem.logout", "로그아웃")) + '">✕</button>';
      } else {
        box.innerHTML = '<button type="button" class="auth-link" data-mem-open="login">' + esc(T("mem.login", "로그인")) + "</button>" +
          '<button type="button" class="auth-join" data-mem-open="signup">' + esc(T("mem.join", "회원가입")) + "</button>";
      }
    }
    if (li) {
      if (u) {
        var g2 = gradeByKey(u.grade) || GRADES[0];
        li.innerHTML = '<div class="nav-auth-chip"><span class="auth-name">' + esc(u.name) + "</span>" + badgeHtml(g2) + "</div>" +
          '<button type="button" class="btn btn-outline btn-sm" data-mem-open="mypage">' + esc(T("mem.mypage", "마이페이지")) + "</button>" +
          '<button type="button" class="btn btn-ghost btn-sm" data-mem-logout>' + esc(T("mem.logout", "로그아웃")) + "</button>";
      } else {
        li.innerHTML = '<button type="button" class="btn btn-primary btn-sm" data-mem-open="signup">' + esc(T("mem.join", "회원가입")) + "</button>" +
          '<button type="button" class="btn btn-outline btn-sm" data-mem-open="login">' + esc(T("mem.login", "로그인")) + "</button>";
      }
    }
  }

  /* ---------- 모달 ---------- */
  var modalState = { view: null, tab: "login", adminFilter: { q: "", grade: "", scope: "", type: "" }, adminNotice: "" };

  function openModal(view, tab) {
    modalState.view = view;
    if (tab) modalState.tab = tab;
    if (view === "auth") modalState.view = "auth";
    var m = $("#memModal");
    if (!m) return;
    m.hidden = false;
    document.body.classList.add("mem-modal-open");
    renderModal();
  }
  function closeModal() {
    var m = $("#memModal");
    if (m) m.hidden = true;
    document.body.classList.remove("mem-modal-open");
    modalState.view = null;
    modalState.adminNotice = "";
  }
  function renderModal() {
    var m = $("#memModal"); if (!m || m.hidden) return;
    var title = $("#memModalTitle"), body = $("#memModalBody"), foot = $("#memModalFoot");
    if (modalState.view === "mypage") return renderMypage(title, body, foot);
    if (modalState.view === "admin") return renderAdmin(title, body, foot);
    return renderAuth(title, body, foot);
  }

  function renderAuth(title, body, foot) {
    var tab = modalState.tab === "signup" ? "signup" : "login";
    title.textContent = T("mem.auth.title", "회원가입 · 로그인");
    foot.innerHTML = "";
    var tabs = '<div class="mem-tabs" role="tablist">' +
      '<button type="button" role="tab" class="' + (tab === "login" ? "is-active" : "") + '" data-mem-tab="login" aria-selected="' + (tab === "login") + '">' + esc(T("mem.login", "로그인")) + "</button>" +
      '<button type="button" role="tab" class="' + (tab === "signup" ? "is-active" : "") + '" data-mem-tab="signup" aria-selected="' + (tab === "signup") + '">' + esc(T("mem.join", "회원가입")) + "</button></div>";
    if (tab === "login") {
      body.innerHTML = tabs +
        '<form class="mem-form" id="memLoginForm" novalidate>' +
        '<div class="mem-field"><label for="memLiEmail">' + esc(T("mem.f.email", "이메일(아이디)")) + " <em>*</em></label><input id=\"memLiEmail\" type=\"email\" autocomplete=\"username\" required></div>" +
        '<div class="mem-field"><label for="memLiPw">' + esc(T("mem.f.pw", "비밀번호")) + " <em>*</em></label><input id=\"memLiPw\" type=\"password\" autocomplete=\"current-password\" required></div>" +
        '<p class="mem-err" id="memLiErr" role="alert"></p>' +
        '<button type="submit" class="btn btn-primary mem-submit">' + esc(T("mem.btn.login", "로그인")) + "</button>" +
        '<p class="mem-hint">' + esc(T("mem.login.hint", "아직 회원이 아니세요? 회원가입 탭에서 무료로 가입할 수 있습니다.")) + "</p>" +
        "</form>";
      $("#memLoginForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var email = $("#memLiEmail").value.trim().toLowerCase(), pw = $("#memLiPw").value, err = $("#memLiErr");
        err.textContent = "";
        if (!email || !pw) { err.textContent = T("mem.err.need", "이메일과 비밀번호를 입력해 주세요."); return; }
        var list = loadMembers(), u = null;
        for (var i = 0; i < list.length; i++) if (String(list[i].email).toLowerCase() === email) u = list[i];
        if (!u) { err.textContent = T("mem.err.login", "가입된 이메일이 없거나 비밀번호가 다릅니다."); return; }
        hashPw(pw, u.salt).then(function (h) {
          if (h !== u.pwHash) { err.textContent = T("mem.err.login", "가입된 이메일이 없거나 비밀번호가 다릅니다."); return; }
          setSession(u.id); renderAuthAreas();
          var g = gradeByKey(u.grade) || GRADES[0];
          showWelcome(T("mem.welcome.back", "다시 오신 것을 환영합니다!"), u, g);
        });
      });
      return;
    }
    /* ---- 회원가입 ---- */
    var typeCards = TYPES.map(function (t, i) {
      return '<label class="mem-type-card type-' + t.key + '">' +
        '<input type="radio" name="memType" value="' + t.key + '"' + (i === 0 ? " checked" : "") + ">" +
        '<span class="mem-type-ico">' + (t.key === "general" ? "🌱" : t.key === "course" ? "📘" : t.key === "instructor" ? "🎓" : "🏛") + "</span>" +
        '<span class="mem-type-name">' + esc(T(t.nameKey, t.ko)) + "</span>" +
        '<span class="mem-type-desc">' + esc(T(t.descKey, "")) + "</span></label>";
    }).join("");
    body.innerHTML = tabs +
      '<form class="mem-form" id="memSignupForm" novalidate>' +
      '<div class="mem-field mem-field--wide"><label>' + esc(T("mem.f.type", "가입 희망 유형")) + " <em>*</em></label>" +
      '<div class="mem-type-grid" role="radiogroup">' + typeCards + "</div></div>" +
      '<div class="mem-row">' +
      '<div class="mem-field"><label for="memSuName">' + esc(T("mem.f.name", "성명")) + " <em>*</em></label><input id=\"memSuName\" type=\"text\" autocomplete=\"name\" required></div>" +
      '<div class="mem-field"><label for="memSuPhone">' + esc(T("mem.f.phone", "휴대폰")) + " <em>*</em></label><input id=\"memSuPhone\" type=\"tel\" placeholder=\"010-0000-0000\" required></div>" +
      "</div>" +
      '<div class="mem-field"><label for="memSuEmail">' + esc(T("mem.f.email", "이메일(아이디)")) + " <em>*</em></label><input id=\"memSuEmail\" type=\"email\" autocomplete=\"username\" required></div>" +
      '<div class="mem-row">' +
      '<div class="mem-field"><label for="memSuPw">' + esc(T("mem.f.pw", "비밀번호")) + " (8" + esc(T("mem.f.pw.min", "자 이상")) + ") <em>*</em></label><input id=\"memSuPw\" type=\"password\" autocomplete=\"new-password\" required></div>" +
      '<div class="mem-field"><label for="memSuPw2">' + esc(T("mem.f.pw2", "비밀번호 확인")) + " <em>*</em></label><input id=\"memSuPw2\" type=\"password\" autocomplete=\"new-password\" required></div>" +
      "</div>" +
      '<div class="mem-row">' +
      '<div class="mem-field"><label for="memSuScope">' + esc(T("mem.f.scope", "소속 구분")) + "</label><select id=\"memSuScope\"><option value=\"domestic\">" + esc(T("mem.f.scope.domestic", "국내 (6권역)")) + "</option><option value=\"overseas\">" + esc(T("mem.f.scope.overseas", "해외 (5권역)")) + "</option></select></div>" +
      '<div class="mem-field"><label for="memSuRegion">' + esc(T("mem.f.region", "소속 권역 · 지부")) + "</label><select id=\"memSuRegion\"></select></div>" +
      "</div>" +
      '<div class="mem-field"><label for="memSuBranch">' + esc(T("mem.f.branch", "세부 지부 · 소속 (선택)")) + "</label><input id=\"memSuBranch\" type=\"text\" placeholder=\"" + esc(T("mem.f.branch.ph", "예: 구미지부 / OO대학")) + "\"></div>" +
      '<label class="mem-check"><input type="checkbox" id="memSuTos" required> <span>' + esc(T("mem.f.tos", "이용약관 동의 (필수)")) + "</span></label>" +
      '<label class="mem-check"><input type="checkbox" id="memSuPrivacy" required> <span>' + esc(T("mem.f.privacy", "개인정보 수집·이용 동의 (필수)")) + "</span></label>" +
      '<label class="mem-check"><input type="checkbox" id="memSuMarketing"> <span>' + esc(T("mem.f.marketing", "소식·교육 안내 수신 동의 (선택)")) + "</span></label>" +
      '<p class="mem-hint">' + esc(T("mem.signup.hint", "※ 현재는 미리보기(프로토타입)로, 회원 정보는 이 브라우저에만 저장됩니다. 비밀번호는 해시로만 보관합니다.")) + "</p>" +
      '<p class="mem-err" id="memSuErr" role="alert"></p>' +
      '<button type="submit" class="btn btn-primary mem-submit">' + esc(T("mem.btn.signup", "회원가입 완료")) + "</button>" +
      "</form>";

    var scopeSel = $("#memSuScope"), regSel = $("#memSuRegion");
    function fillRegions() {
      var list = REGIONS[scopeSel.value === "overseas" ? "overseas" : "domestic"];
      regSel.innerHTML = list.map(function (r) { return '<option value="' + r.code + '">' + esc(T(r.key, r.ko)) + "</option>"; }).join("");
    }
    scopeSel.addEventListener("change", fillRegions); fillRegions();

    $("#memSignupForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var err = $("#memSuErr"); err.textContent = "";
      var type = (document.querySelector('input[name="memType"]:checked') || {}).value || "general";
      var name = $("#memSuName").value.trim(), phone = $("#memSuPhone").value.trim(), email = $("#memSuEmail").value.trim().toLowerCase();
      var pw = $("#memSuPw").value, pw2 = $("#memSuPw2").value;
      if (!name) { err.textContent = T("mem.err.name", "성명을 입력해 주세요."); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = T("mem.err.email", "이메일 형식을 확인해 주세요."); return; }
      if (pw.length < 8) { err.textContent = T("mem.err.pw", "비밀번호는 8자 이상이어야 합니다."); return; }
      if (pw !== pw2) { err.textContent = T("mem.err.pw2", "비밀번호가 서로 다릅니다."); return; }
      if (String(phone).replace(/[^0-9]/g, "").length < 9) { err.textContent = T("mem.err.phone", "휴대폰 번호를 확인해 주세요."); return; }
      if (!$("#memSuTos").checked || !$("#memSuPrivacy").checked) { err.textContent = T("mem.err.terms", "필수 약관에 동의해 주세요."); return; }
      var list = loadMembers();
      for (var i = 0; i < list.length; i++) if (String(list[i].email).toLowerCase() === email) { err.textContent = T("mem.err.exists", "이미 가입된 이메일입니다."); return; }
      var tdef = typeByKey(type), salt = "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      hashPw(pw, salt).then(function (hashed) {
        var u = {
          id: uid(), name: name, email: email, phone: phone, salt: salt, pwHash: hashed,
          type: type, scope: scopeSel.value === "overseas" ? "overseas" : "domestic", region: regSel.value, branch: $("#memSuBranch").value.trim(),
          grade: tdef.toGrade, requestedGrade: tdef.request || "",
          gradeLog: [{ ts: nowISO(), from: "", to: tdef.toGrade, by: "가입 즉시", note: type }],
          terms: { tos: true, privacy: true, marketing: $("#memSuMarketing").checked },
          createdAt: nowISO()
        };
        list.push(u); saveMembers(list); setSession(u.id); renderAuthAreas();
        showWelcome(T("mem.welcome.new", "회원가입이 완료되었습니다!"), u, gradeByKey(u.grade));
      });
    });
  }

  function showWelcome(titleTxt, u, g) {
    var title = $("#memModalTitle"), body = $("#memModalBody"), foot = $("#memModalFoot");
    title.textContent = T("mem.welcome.title", "환영합니다");
    body.innerHTML = '<div class="mem-welcome">' +
      '<div class="mem-welcome-ico" aria-hidden="true">✓</div>' +
      "<h3>" + esc(titleTxt) + "</h3>" +
      '<p class="mem-welcome-name">' + esc(u.name) + " · " + esc(typeLabel(u.type)) + " " + badgeHtml(g) + "</p>" +
      (u.requestedGrade ? '<p class="mem-note">' + esc(T("mem.welcome.requested", "선택하신 상위 등급은 관리자 승인 후 반영됩니다.")) + " (" + esc(gradeLabel(gradeByKey(u.requestedGrade))) + ")</p>" : "") +
      '<p class="mem-hint">' + esc(T("mem.welcome.hint", "마이페이지에서 내 등급·혜택과 상위 등급 신청 현황을 확인할 수 있습니다.")) + "</p>" +
      '<div class="mem-welcome-actions"><button type="button" class="btn btn-primary" data-mem-open="mypage">' + esc(T("mem.mypage", "마이페이지")) + '</button><button type="button" class="btn btn-outline" data-mem-close>' + esc(T("mem.close", "닫기")) + "</button></div></div>";
    foot.innerHTML = "";
  }

  /* ---------- 마이페이지 ---------- */
  function renderMypage(title, body, foot) {
    var u = me();
    title.textContent = T("mem.mypage", "마이페이지");
    foot.innerHTML = "";
    if (!u) { body.innerHTML = '<p class="mem-hint">' + esc(T("mem.login.hint", "로그인 후 이용할 수 있습니다.")) + '</p><div class="mem-welcome-actions"><button type="button" class="btn btn-primary" data-mem-open="login">' + esc(T("mem.login", "로그인")) + "</button></div>"; return; }
    var g = gradeByKey(u.grade) || GRADES[0], ng = nextGrade(g);
    var req = u.requestedGrade ? gradeByKey(u.requestedGrade) : null;
    var higher = GRADES.filter(function (x) { return x.level > g.level && x.key !== "branch"; });
    var logs = (u.gradeLog || []).slice().reverse().map(function (l) {
      return "<li><span>" + esc(l.from ? gradeLabel(gradeByKey(l.from)) + " → " + gradeLabel(gradeByKey(l.to)) : gradeLabel(gradeByKey(l.to))) + "</span><small>" + esc(fmtDate(l.ts)) + " · " + esc(l.by) + (l.note ? " · " + esc(l.note) : "") + "</small></li>";
    }).join("");
    body.innerHTML = '<div class="mem-my">' +
      '<div class="mem-my-head"><div><strong class="mem-my-name">' + esc(u.name) + '</strong><span class="mem-my-type">' + esc(typeLabel(u.type)) + '</span></div>' + badgeHtml(g) + "</div>" +
      '<dl class="mem-info">' +
      "<dt>" + esc(T("mem.f.email", "이메일")) + "</dt><dd>" + esc(u.email) + "</dd>" +
      "<dt>" + esc(T("mem.f.phone", "휴대폰")) + "</dt><dd>" + esc(maskPhone(u.phone)) + "</dd>" +
      "<dt>" + esc(T("mem.f.region", "소속 권역")) + "</dt><dd>" + esc((u.scope === "overseas" ? T("mem.f.scope.overseas", "해외 (5권역)") : T("mem.f.scope.domestic", "국내 (6권역)")) + " · " + regionLabel(u.scope, u.region)) + (u.branch ? " · " + esc(u.branch) : "") + "</dd>" +
      "<dt>" + esc(T("mem.f.joined", "가입일 · 회원번호")) + "</dt><dd>" + esc(fmtDate(u.createdAt)) + " · " + esc(u.id) + "</dd>" +
      "</dl>" +
      '<div class="mem-grade-card ' + g.cls + '">' +
      '<div class="mem-grade-card-head"><span class="grade-badge ' + g.cls + '">' + esc(gradeLabel(g)) + "</span><small>" + esc(T("mem.my.current", "현재 등급")) + " · Level " + g.level + "</small></div>" +
      '<p class="mem-benefits"><strong>' + esc(T("mem.my.benefit", "등급 혜택")) + ":</strong> " + esc(T("mem.g" + g.level + ".b", "")) + "</p>" +
      (ng ? '<p class="mem-next"><strong>' + esc(T("mem.my.next", "다음 등급")) + ":</strong> " + esc(gradeLabel(ng)) + " — " + esc(T("mem.g" + ng.level + ".c", "")) + "</p>" : '<p class="mem-next">' + esc(T("mem.my.top", "최고 등급입니다.")) + "</p>") +
      "</div>" +
      (req ? '<p class="mem-note">' + esc(T("mem.my.requested", "요청한 등급")) + ": <strong>" + esc(gradeLabel(req)) + "</strong> — " + esc(T("mem.my.requested.wait", "관리자 승인 대기 중")) + "</p>" : "") +
      (higher.length ? '<div class="mem-request"><label for="memReqGrade">' + esc(T("mem.my.request", "상위 등급 신청")) + '</label><select id="memReqGrade">' + higher.map(function (x) { return '<option value="' + x.key + '">' + esc(gradeLabel(x)) + "</option>"; }).join("") + '</select><button type="button" class="btn btn-outline btn-sm" id="memReqBtn">' + esc(T("mem.my.request.btn", "등급 심사 요청")) + "</button></div>" : "") +
      '<h4 class="mem-h4">' + esc(T("mem.my.log", "등급 변경 이력")) + '</h4><ul class="mem-log">' + (logs || '<li><span>-</span></li>') + "</ul>" +
      '<div class="mem-welcome-actions"><button type="button" class="btn btn-outline" data-mem-logout>' + esc(T("mem.logout", "로그아웃")) + '</button><button type="button" class="btn btn-primary" data-mem-close>' + esc(T("mem.close", "닫기")) + "</button></div>" +
      "</div>";
    var rb = $("#memReqBtn");
    if (rb) rb.addEventListener("click", function () {
      var v = $("#memReqGrade").value;
      updateMe(function (m) { m.requestedGrade = v; m.gradeLog = m.gradeLog || []; m.gradeLog.push({ ts: nowISO(), from: m.grade, to: v, by: "본인 신청", note: "관리자 승인 대기" }); });
      modalState.adminNotice = T("mem.my.requested.done", "등급 심사 요청이 접수되었습니다 — 관리자 승인 후 등급이 변경됩니다.");
      renderModal();
    });
  }

  /* ---------- 관리자 (데모) 회원관리 ---------- */
  function renderAdmin(title, body, foot) {
    title.textContent = T("mem.ad.title", "관리자(데모) 회원관리");
    foot.innerHTML = "";
    if (!adminDemo()) {
      body.innerHTML = '<div class="mem-welcome"><div class="mem-welcome-ico" aria-hidden="true">🔐</div>' +
        "<h3>" + esc(T("mem.ad.demo.t", "데모 관리자 모드")) + "</h3>" +
        '<p class="mem-hint">' + esc(T("mem.ad.demo.p", "현재는 정적 미리보기라 서버 인증이 없습니다. 실제 비밀번호 대신 데모 관리자 모드로 회원 목록과 등급 변경 화면을 열어 봅니다. 실서버 배포 시 서버 인증·권한 관리가 필요합니다.")) + "</p>" +
        '<div class="mem-welcome-actions"><button type="button" class="btn btn-primary" id="memAdminEnter">' + esc(T("mem.ad.demo.btn", "데모 관리자 모드로 열기")) + "</button></div></div>";
      var eb = $("#memAdminEnter");
      if (eb) eb.addEventListener("click", function () { try { sessionStorage.setItem(K_ADMIN, "1"); } catch (e) {} renderModal(); });
      return;
    }
    var list = loadMembers();
    var counts = {}; GRADES.forEach(function (g) { counts[g.key] = 0; }); list.forEach(function (u) { if (counts[u.grade] != null) counts[u.grade]++; });
    var pending = list.filter(function (u) { return u.requestedGrade && u.requestedGrade !== u.grade; });
    body.innerHTML = '<div class="mem-ad">' +
      '<div class="mem-ad-stats">' + GRADES.map(function (g) { return '<div class="mem-ad-stat"><span class="grade-badge ' + g.cls + '">' + esc(gradeLabel(g)) + "</span><b>" + counts[g.key] + "</b><small>" + esc(T("mem.ad.count", "명")) + "</small></div>"; }).join("") + "</div>" +
      (modalState.adminNotice ? '<p class="mem-ok" role="status">' + esc(modalState.adminNotice) + "</p>" : "") +
      (pending.length ? '<div class="mem-ad-req"><h4 class="mem-h4">' + esc(T("mem.ad.pending", "등급 승인 요청")) + " (" + pending.length + ")</h4>" +
        pending.map(function (u) {
          var want = gradeByKey(u.requestedGrade);
          return '<div class="mem-ad-req-row"><span><strong>' + esc(u.name) + '</strong> <span class="muted">' + esc(maskEmail(u.email)) + "</span></span>" +
            '<span class="mem-ad-req-acts"><span class="grade-badge ' + want.cls + '">' + esc(gradeLabel(want)) + '</span>' +
            '<button type="button" class="btn btn-primary btn-xs" data-mem-approve="' + u.id + '">' + esc(T("mem.ad.approve", "승인")) + "</button>" +
            '<button type="button" class="btn btn-ghost btn-xs" data-mem-reject="' + u.id + '">' + esc(T("mem.ad.reject", "반려")) + "</button></span></div>";
        }).join("") + "</div>" : "") +
      '<div class="mem-ad-filters">' +
      '<input type="search" id="memAdQ" placeholder="' + esc(T("mem.ad.search", "이름·이메일 검색")) + '" value="' + esc(modalState.adminFilter.q) + '">' +
      '<select id="memAdGrade"><option value="">' + esc(T("mem.ad.allGrades", "전체 등급")) + "</option>" + GRADES.map(function (g) { return '<option value="' + g.key + '"' + (modalState.adminFilter.grade === g.key ? " selected" : "") + ">" + esc(gradeLabel(g)) + "</option>"; }).join("") + "</select>" +
      '<select id="memAdScope"><option value="">' + esc(T("mem.ad.allRegions", "전체 권역")) + '</option><option value="domestic"' + (modalState.adminFilter.scope === "domestic" ? " selected" : "") + ">" + esc(T("mem.f.scope.domestic", "국내 (6권역)")) + '</option><option value="overseas"' + (modalState.adminFilter.scope === "overseas" ? " selected" : "") + ">" + esc(T("mem.f.scope.overseas", "해외 (5권역)")) + "</option></select>" +
      '<select id="memAdType"><option value="">' + esc(T("mem.ad.allTypes", "전체 유형")) + "</option>" + TYPES.map(function (t) { return '<option value="' + t.key + '"' + (modalState.adminFilter.type === t.key ? " selected" : "") + ">" + esc(T(t.nameKey, t.ko)) + "</option>"; }).join("") + "</select>" +
      "</div>" +
      '<div class="mem-ad-list" id="memAdList"></div>' +
      '<div class="mem-welcome-actions"><button type="button" class="btn btn-outline" id="memAdLms">' + esc(T("mem.ad.lms", "🎓 강의·영상 관리")) + '</button><button type="button" class="btn btn-outline" data-mem-logout-admin id="memAdExit">' + esc(T("mem.ad.exit", "데모 관리자 모드 닫기")) + '</button><button type="button" class="btn btn-primary" data-mem-close>' + esc(T("mem.close", "닫기")) + "</button></div>" +
      "</div>";
    paintAdminList();

    ["memAdQ", "memAdGrade", "memAdScope", "memAdType"].forEach(function (id) {
      var el = $("#" + id); if (!el) return;
      var ev = id === "memAdQ" ? "input" : "change";
      el.addEventListener(ev, function () {
        modalState.adminFilter.q = $("#memAdQ").value.trim().toLowerCase();
        modalState.adminFilter.grade = $("#memAdGrade").value;
        modalState.adminFilter.scope = $("#memAdScope").value;
        modalState.adminFilter.type = $("#memAdType").value;
        paintAdminList();
      });
    });
    var exit = $("#memAdExit");
    if (exit) exit.addEventListener("click", function () { try { sessionStorage.removeItem(K_ADMIN); } catch (e) {} renderModal(); });
    var lmsBtn = $("#memAdLms");
    if (lmsBtn) lmsBtn.addEventListener("click", function () { closeModal(); if (window.DSE_LMS) window.DSE_LMS.openAdmin(); });
  }

  function paintAdminList() {
    var box = $("#memAdList"); if (!box) return;
    var f = modalState.adminFilter;
    var list = loadMembers().filter(function (u) {
      if (f.grade && u.grade !== f.grade) return false;
      if (f.scope && u.scope !== f.scope) return false;
      if (f.type && u.type !== f.type) return false;
      if (f.q && (String(u.name) + " " + String(u.email) + " " + String(u.phone)).toLowerCase().indexOf(f.q) < 0) return false;
      return true;
    });
    if (!list.length) { box.innerHTML = '<p class="mem-hint">' + esc(T("mem.ad.empty", "조건에 맞는 회원이 없습니다.")) + "</p>"; return; }
    box.innerHTML = '<div class="mem-ad-table-wrap"><table class="mem-ad-table"><thead><tr>' +
      "<th>" + esc(T("mem.f.name", "성명")) + "</th><th>" + esc(T("mem.f.email", "이메일")) + "</th><th>" + esc(T("mem.f.type", "유형")) + "</th><th>" + esc(T("mem.f.region", "권역")) + '</th><th>' + esc(T("mem.th.grade", "등급")) + "</th><th>" + esc(T("mem.ad.action", "등급 변경")) + "</th></tr></thead><tbody>" +
      list.map(function (u) {
        var g = gradeByKey(u.grade) || GRADES[0];
        return "<tr><td><strong>" + esc(u.name) + "</strong><br><small>" + esc(maskPhone(u.phone)) + "</small></td>" +
          "<td>" + esc(maskEmail(u.email)) + "</td><td>" + esc(typeLabel(u.type)) + "</td>" +
          "<td>" + esc(regionLabel(u.scope, u.region)) + "</td><td>" + badgeHtml(g) + (u.requestedGrade ? '<br><small class="mem-req-mark">요청: ' + esc(gradeLabel(gradeByKey(u.requestedGrade))) + "</small>" : "") + "</td>" +
          '<td><select data-mem-grade="' + u.id + '" aria-label="' + esc(T("mem.ad.action", "등급 변경")) + '">' + GRADES.map(function (x) { return '<option value="' + x.key + '"' + (x.key === u.grade ? " selected" : "") + ">" + esc(gradeLabel(x)) + "</option>"; }).join("") + "</select> " +
          '<button type="button" class="btn btn-primary btn-xs" data-mem-save="' + u.id + '">' + esc(T("mem.ad.save", "저장")) + "</button></td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  /* 등급 변경(저장·승인·반려) */
  function setGrade(id, gradeKey, by, note) {
    var list = loadMembers(), changed = false, target = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id !== id) continue;
      var u = list[i], from = u.grade;
      if (from === gradeKey) { u.requestedGrade = ""; break; }
      u.grade = gradeKey; u.requestedGrade = "";
      u.gradeLog = u.gradeLog || []; u.gradeLog.push({ ts: nowISO(), from: from, to: gradeKey, by: by || "관리자", note: note || "" });
      target = u; changed = true; break;
    }
    if (changed) saveMembers(list);
    renderAuthAreas();
    return target;
  }

  /* ---------- 클릭 위임 ---------- */
  document.addEventListener("click", function (e) {
    var op = e.target.closest ? e.target.closest("[data-mem-open]") : null;
    if (op) {
      var v = op.getAttribute("data-mem-open");
      var nav = $("#siteNav"); if (nav) nav.classList.remove("is-open");
      var tg = $("#navToggle"); if (tg) tg.setAttribute("aria-expanded", "false");
      if (v === "signup") openModal("auth", "signup");
      else if (v === "login") openModal("auth", "login");
      else if (v === "mypage") openModal("mypage");
      else if (v === "admin") openModal("admin");
      return;
    }
    if (e.target.closest && e.target.closest("[data-mem-close]")) { closeModal(); return; }
    if (e.target.closest && e.target.closest(".res-modal-backdrop#memModalBackdrop")) { closeModal(); return; }
    var tab = e.target.closest ? e.target.closest("[data-mem-tab]") : null;
    if (tab) { modalState.tab = tab.getAttribute("data-mem-tab"); renderModal(); return; }
    var lo = e.target.closest ? e.target.closest("[data-mem-logout]") : null;
    if (lo) { setSession(null); renderAuthAreas(); closeModal(); return; }
    var sv = e.target.closest ? e.target.closest("[data-mem-save]") : null;
    if (sv) {
      var id = sv.getAttribute("data-mem-save"), sel = document.querySelector('[data-mem-grade="' + id + '"]');
      if (sel) {
        var t = setGrade(id, sel.value, "관리자(데모)", "관리자 등급 변경");
        modalState.adminNotice = t ? (t.name + " → " + gradeLabel(gradeByKey(t.grade))) : T("mem.ad.saved", "저장되었습니다.");
        renderModal();
      }
      return;
    }
    var ap = e.target.closest ? e.target.closest("[data-mem-approve]") : null;
    if (ap) {
      var id2 = ap.getAttribute("data-mem-approve"), u2 = byId(id2);
      if (u2 && u2.requestedGrade) { var t2 = setGrade(id2, u2.requestedGrade, "관리자(데모)", "등급 승인"); modalState.adminNotice = t2 ? (t2.name + " → " + gradeLabel(gradeByKey(t2.grade)) + " 승인") : ""; renderModal(); }
      return;
    }
    var rj = e.target.closest ? e.target.closest("[data-mem-reject]") : null;
    if (rj) {
      var id3 = rj.getAttribute("data-mem-reject");
      updateMe || null;
      var list = loadMembers();
      for (var i = 0; i < list.length; i++) if (list[i].id === id3) { list[i].requestedGrade = ""; }
      saveMembers(list); modalState.adminNotice = T("mem.ad.rejected", "요청을 반려했습니다."); renderModal(); return;
    }
    var ex = e.target.closest ? e.target.closest("#memAdminBtn") : null;
    if (ex) { openModal("admin"); return; }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { var m = $("#memModal"); if (m && !m.hidden) closeModal(); } });

  /* ---------- 초기화 ---------- */
  function init() {
    renderAuthAreas();
    var j = $("#memJoinBtn"), l = $("#memLoginBtn"), a = $("#memAdminBtn");
    if (j) j.addEventListener("click", function () { openModal("auth", "signup"); });
    if (l) l.addEventListener("click", function () { openModal("auth", "login"); });
    if (a) a.addEventListener("click", function () { openModal("admin"); });
    document.addEventListener("dse:langchange", function () { renderAuthAreas(); renderModal(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  window.DSE_MEMBERS = { grades: GRADES, types: TYPES, regions: REGIONS, me: me, list: loadMembers, open: openModal, close: closeModal };
})();
