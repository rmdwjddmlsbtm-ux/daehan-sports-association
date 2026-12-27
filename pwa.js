/* 대한스포츠문화교육협회 PWA: 서비스워커 등록 + "📱 앱으로 설치" 버튼·안내 시트 */
(function () {
  'use strict';

  var CONFIG = {
    siteName: '대한스포츠문화교육협회',
    theme: '#12355b',
    accent: '#0e7c86',
    accent2: '#12355b',
    markLogo: 'assets/logo.svg',
    /* 플로팅 '맨 위로'(to-top) + 카카오톡 채널 버튼 위로 띄움 (2026-12-27 카톡 버튼 추가) */
    bottom: 'calc(124px + env(safe-area-inset-bottom))',
    liftOnMobile: false
  };

  /* 1) 서비스워커 등록 (오프라인 안내 · 홈 화면 앱) */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* 미지원·file:// 환경은 조용히 무시 */ });
    });
  }

  /* 2) 이미 앱(standalone)으로 실행 중이면 설치 버튼을 띄우지 않음 */
  var mm = window.matchMedia ? window.matchMedia('(display-mode: standalone)').matches : false;
  var minimal = window.matchMedia ? window.matchMedia('(display-mode: minimal-ui)').matches : false;
  if (mm || minimal || window.navigator.standalone === true) return;

  var ua = navigator.userAgent || '';
  var isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);

  var deferredPrompt = null;
  var btn = null;
  var sheet = null;

  function injectStyles() {
    var css = ''
      + '.pwa-install-btn{position:fixed;right:18px;bottom:' + CONFIG.bottom + ';z-index:300;'
      + 'display:inline-flex;align-items:center;gap:6px;padding:11px 15px;border:1px solid rgba(255,255,255,.22);border-radius:999px;'
      + 'background:' + CONFIG.theme + ';color:#fff;font:700 13px/1.2 "Pretendard",-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;'
      + 'letter-spacing:-.01em;box-shadow:0 10px 24px -10px rgba(18,53,91,.75);cursor:pointer;-webkit-tap-highlight-color:transparent;white-space:nowrap}'
      + '.pwa-install-btn:hover{filter:brightness(1.12)}'
      + '.pwa-install-btn:active{transform:translateY(1px)}'
      + '.pwa-install-btn .pwa-ico{font-size:15px;line-height:1}'
      + '@media print{.pwa-install-btn,.pwa-sheet{display:none!important}}'
      + '.pwa-sheet{position:fixed;inset:0;z-index:400;display:none}'
      + '.pwa-sheet.is-open{display:block}'
      + '.pwa-sheet-bg{position:absolute;inset:0;background:rgba(10,20,35,.58)}'
      + '.pwa-sheet-panel{position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:min(440px,100%);max-height:86vh;overflow:auto;'
      + 'background:#fff;border-radius:20px 20px 0 0;padding:22px 20px calc(20px + env(safe-area-inset-bottom));'
      + 'box-shadow:0 -14px 44px -10px rgba(6,18,36,.45);color:#1b2533;text-align:left;'
      + 'font:400 14.5px/1.65 "Pretendard",-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;word-break:keep-all}'
      + '@media (min-width:640px){.pwa-sheet-panel{bottom:50%;transform:translate(-50%,50%);border-radius:20px;padding-bottom:22px}}'
      + '.pwa-sheet-x{position:absolute;top:10px;right:12px;width:36px;height:36px;border:0;border-radius:50%;background:#f1f5f9;color:#44546a;font-size:16px;line-height:1;cursor:pointer}'
      + '.pwa-sheet-head{display:flex;align-items:center;gap:12px;margin:0 30px 12px 0}'
      + '.pwa-sheet-mark{flex:0 0 auto;width:46px;height:46px;border-radius:12px;display:block}'
      + '.pwa-sheet-head h2{margin:0;font-size:17.5px;line-height:1.3;letter-spacing:-.02em;color:' + CONFIG.theme + '}'
      + '.pwa-sheet-head small{display:block;margin-top:2px;font-size:12px;color:#6d7a8a;font-weight:600}'
      + '.pwa-sheet-lead{margin:0 0 12px;font-size:14px;color:#44546a}'
      + '.pwa-sheet-steps{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}'
      + '.pwa-sheet-steps li{display:flex;gap:10px;align-items:flex-start;background:#f7f9fc;border:1px solid #e4eaf2;border-radius:12px;padding:10px 12px;font-size:14px}'
      + '.pwa-sheet-steps li b.pwa-num{flex:0 0 auto;display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:' + CONFIG.theme + ';color:#fff;font-size:12px;font-weight:800;margin-top:1px}'
      + '.pwa-sheet-steps strong{color:#12355b}'
      + '.pwa-sheet-tip{margin:12px 0 0;padding:10px 12px;border-radius:12px;background:#e6f5f6;border:1px solid #b9e2e5;font-size:12.5px;color:#0b5f69;line-height:1.55}'
      + '.pwa-sheet-ok{display:block;width:100%;margin-top:14px;padding:13px 16px;border:0;border-radius:12px;background:' + CONFIG.theme + ';color:#fff;font:800 15px/1.2 inherit;cursor:pointer}';
    var el = document.createElement('style');
    el.id = 'pwa-install-style';
    el.textContent = css;
    document.head.appendChild(el);
  }

  function instructions() {
    if (isIOS) {
      return {
        title: '아이폰·아이패드에 앱으로 설치',
        lead: 'Safari 브라우저에서 아래 순서대로 누르면 홈 화면에 앱 아이콘이 생깁니다.',
        steps: [
          '공유 버튼(↑, 화면 아래 가운데 또는 주소창 옆)을 누릅니다.',
          '메뉴를 내려 <strong>홈 화면에 추가</strong>를 선택합니다.',
          '오른쪽 위 <strong>추가</strong>를 누르면 설치가 끝납니다.'
        ],
        tip: '이미 다른 앱(카카오톡 등) 안에서 보고 있다면 오른쪽 위 메뉴의 “Safari로 열기”를 먼저 눌러 주세요.'
      };
    }
    if (isAndroid) {
      return {
        title: '안드로이드에 앱으로 설치',
        lead: 'Chrome 브라우저에서 아래 순서대로 누르면 홈 화면과 앱 목록에 아이콘이 생깁니다.',
        steps: [
          '오른쪽 위 <strong>⋮</strong> 메뉴를 누릅니다.',
          '<strong>앱 설치</strong>(또는 <strong>홈 화면에 추가</strong>)를 선택합니다.',
          '<strong>설치</strong>를 누르면 설치가 끝납니다.'
        ],
        tip: '삼성 인터넷 브라우저는 메뉴의 “홈 화면에 추가”를 선택하면 됩니다.'
      };
    }
    return {
      title: 'PC에도 앱으로 설치할 수 있습니다',
      lead: '브라우저 주소창 오른쪽의 설치 아이콘을 누르거나, 브라우저 메뉴에서 설치를 선택하세요.',
      steps: [
        '주소창 오른쪽의 <strong>설치</strong> 아이콘(모니터 모양)을 누릅니다.',
        '또는 브라우저 메뉴(⋮) → <strong>앱으로 설치</strong>(크롬·엣지)를 선택합니다.',
        '<strong>설치</strong>를 누르면 바탕화면과 앱 목록에 아이콘이 생깁니다.'
      ],
      tip: '“앱으로 설치” 메뉴가 없다면 브라우저가 이미 앱으로 열고 있거나, 주소창 오른쪽 설치 아이콘을 직접 누르면 됩니다.'
    };
  }

  function buildSheet() {
    var box = document.createElement('div');
    box.className = 'pwa-sheet';
    box.id = 'pwaInstallSheet';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'pwaSheetTitle');
    box.innerHTML = ''
      + '<div class="pwa-sheet-bg" data-pwa-close></div>'
      + '<div class="pwa-sheet-panel" role="document">'
      + '  <button class="pwa-sheet-x" type="button" data-pwa-close aria-label="닫기">✕</button>'
      + '  <div class="pwa-sheet-head">'
      + '    <img class="pwa-sheet-mark" src="' + CONFIG.markLogo + '" alt="">'
      + '    <div><h2 id="pwaSheetTitle"></h2><small>' + CONFIG.siteName + ' 앱 설치 안내</small></div>'
      + '  </div>'
      + '  <p class="pwa-sheet-lead"></p>'
      + '  <ol class="pwa-sheet-steps"></ol>'
      + '  <p class="pwa-sheet-tip"></p>'
      + '  <button class="pwa-sheet-ok" type="button" data-pwa-close>확인</button>'
      + '</div>';
    document.body.appendChild(box);

    box.addEventListener('click', function (e) {
      if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-pwa-close')) closeSheet();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sheet && sheet.classList.contains('is-open')) closeSheet();
    });
    return box;
  }

  function openSheet() {
    if (!sheet) sheet = buildSheet();
    var info = instructions();
    sheet.querySelector('#pwaSheetTitle').textContent = info.title;
    sheet.querySelector('.pwa-sheet-lead').textContent = info.lead;
    var ol = sheet.querySelector('.pwa-sheet-steps');
    ol.innerHTML = '';
    info.steps.forEach(function (text, i) {
      var li = document.createElement('li');
      li.innerHTML = '<b class="pwa-num" aria-hidden="true">' + (i + 1) + '</b><span>' + text + '</span>';
      ol.appendChild(li);
    });
    sheet.querySelector('.pwa-sheet-tip').textContent = info.tip;
    sheet.classList.add('is-open');
  }

  function closeSheet() {
    if (sheet) sheet.classList.remove('is-open');
  }

  function hideButton() {
    if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
    btn = null;
  }

  function buildButton() {
    if (btn) return;
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pwa-install-btn';
    btn.id = 'pwaInstallBtn';
    btn.setAttribute('aria-label', '이 사이트를 홈 화면에 앱으로 설치');
    btn.innerHTML = '<span class="pwa-ico" aria-hidden="true">📱</span><span>앱으로 설치</span>';
    btn.addEventListener('click', function () {
      if (deferredPrompt) {
        var promptEvent = deferredPrompt;
        deferredPrompt = null;
        try {
          promptEvent.prompt();
          if (promptEvent.userChoice && promptEvent.userChoice.catch) {
            promptEvent.userChoice.catch(function () {}).then(function (choice) {
              if (choice && choice.outcome === 'accepted') hideButton();
            });
          }
        } catch (err) {
          openSheet();
        }
      } else {
        openSheet();
      }
    });
    document.body.appendChild(btn);
  }

  /* 3) Chrome·Edge·삼성 인터넷: 브라우저 자체 설치 창을 잡아 두었다가 버튼에 연결 */
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    buildButton();
  });

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    hideButton();
  });

  function init() {
    injectStyles();
    buildButton();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
