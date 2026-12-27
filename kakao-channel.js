/* 카카오톡 채널 추가 플로팅 버튼 (2026-12-27 추가) — 모든 페이지 공통
   - 우하단 노란색 카카오톡 스타일(#FEE500 / #191919) 버튼 1개
   - 인쇄(@media print)에는 찍히지 않음
   - 채널 주소는 이 파일 맨 위 CHANNEL_URL 한 곳만 바꾸면 됩니다. */
(function () {
  'use strict';
  var CHANNEL_URL = 'https://pf.kakao.com/_dFTkX/friend';
  if (window.__kakaoChannelFabLoaded) return;
  window.__kakaoChannelFabLoaded = true;

  var CSS = ''
    + '.kakao-channel-fab{position:fixed;right:14px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:280;'
    + 'display:inline-flex;align-items:center;gap:6px;padding:12px 16px;border-radius:999px;'
    + 'background:#FEE500;border:1px solid rgba(0,0,0,.08);color:#191919 !important;'
    + 'font-family:"Pretendard",-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;'
    + 'font-size:14px;font-weight:800;line-height:1.2;letter-spacing:-.01em;text-decoration:none !important;'
    + 'white-space:nowrap;box-shadow:0 10px 24px -10px rgba(0,0,0,.45);cursor:pointer;'
    + '-webkit-tap-highlight-color:transparent;transition:transform .15s ease,filter .15s ease}'
    + '.kakao-channel-fab:hover{filter:brightness(.95);transform:translateY(-1px);color:#191919 !important;text-decoration:none !important}'
    + '.kakao-channel-fab:active{transform:translateY(1px)}'
    + '.kakao-channel-fab:focus-visible{outline:3px solid #191919;outline-offset:2px}'
    + '.kakao-channel-fab .kcf-ico{font-size:16px;line-height:1}'
    + '@media (max-width:480px){.kakao-channel-fab{right:10px;padding:11px 14px;font-size:13.5px}}'
    + '@media print{.kakao-channel-fab{display:none !important}}';

  function mount() {
    if (document.getElementById('kakaoChannelFab')) return;
    if (!document.getElementById('kakaoChannelFabStyle')) {
      var st = document.createElement('style');
      st.id = 'kakaoChannelFabStyle';
      st.textContent = CSS;
      (document.head || document.documentElement).appendChild(st);
    }
    var a = document.createElement('a');
    a.id = 'kakaoChannelFab';
    a.className = 'kakao-channel-fab';
    a.href = CHANNEL_URL;
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', '카카오톡 채널 추가 (새 창으로 열림)');
    a.innerHTML = '<span class="kcf-ico" aria-hidden="true">💬</span><span>카톡 채널 추가</span>';
    document.body.appendChild(a);
    /* 모바일 하단 고정 메뉴(.mobile-cta)가 있는 페이지는 body에 표시해 CSS에서 위로 띄움 */
    if (document.querySelector('.mobile-cta')) document.body.classList.add('has-mobile-cta');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
