/* 2027 정미년(丁未年) 조영덕 신년인사 카드 — 상단 인사 배너 + 접이식 모달 카드
   사용법: <script src="newyear-2027.js?v=20270101" data-img="images/newyear-2027-card.jpg" data-auto="1" defer></script>
   (data-auto="1"은 메인 페이지에만 — 방문 세션 첫 1회 자동 표시, 닫으면 그 세션 동안 다시 뜨지 않음) */
(function () {
  'use strict';
  if (window.__ny27Loaded) return;
  window.__ny27Loaded = true;

  var s = document.currentScript;
  var base = s && s.src ? s.src.replace(/[^/]*$/, '') : '';
  var rawImg = (s && s.getAttribute('data-img')) || 'images/newyear-2027-card.jpg';
  var imgUrl;
  try { imgUrl = base ? new URL(rawImg, base).href : rawImg; } catch (e) { imgUrl = rawImg; }
  var smallUrl = imgUrl.replace(/\.jpg(\?.*)?$/i, '-s.jpg$1');
  var autoShow = !!(s && s.getAttribute('data-auto') === '1');
  var JJ_URL = 'https://xn--jj-xu1im7bd43bzvos7a5l04n158a8xe.com/';
  var SEEN_KEY = 'ny27_seen';

  var css = [
    '.ny27-ribbon{background:linear-gradient(90deg,#fff7e6,#fdeede 50%,#fff7e6);border-bottom:1px solid #e2c27e;color:#5a1a1a;font-family:"Noto Serif KR","Nanum Myeongjo","Batang",serif;position:relative;z-index:5}',
    '.ny27-ribbon-in{max-width:1100px;margin:0 auto;display:flex;align-items:center;justify-content:center;gap:10px 14px;padding:9px 14px;flex-wrap:wrap}',
    '.ny27-seal{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:8px;background:#8a1c1c;color:#f6d98a;font-size:11px;font-weight:700;line-height:1.15;text-align:center;flex:none;letter-spacing:0}',
    '.ny27-ribbon-txt{margin:0;font-size:13.5px;line-height:1.45;display:flex;flex-direction:column;text-align:left}',
    '.ny27-ribbon-txt strong{font-size:15px;letter-spacing:-.2px;font-weight:700}',
    '.ny27-ribbon-txt span{font-size:12.5px;color:#7a4a2a}',
    '.ny27-open{border:1px solid #8a1c1c;background:#8a1c1c;color:#fff7e6;border-radius:999px;padding:7px 15px;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit;line-height:1.2;white-space:nowrap}',
    '.ny27-open:hover,.ny27-open:focus-visible{background:#a52424;outline:2px solid #d9b45a;outline-offset:2px}',
    '@media(max-width:560px){.ny27-ribbon-txt span{display:none}.ny27-ribbon-in{gap:8px 10px;padding:8px 10px}.ny27-ribbon-txt strong{font-size:14px}.ny27-open{padding:6px 12px;font-size:12.5px}}',
    '.ny27-modal{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box}',
    '.ny27-modal[hidden]{display:none}',
    '.ny27-backdrop{position:absolute;inset:0;background:rgba(20,10,6,.78);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}',
    '.ny27-dialog{position:relative;width:min(820px,100%);max-height:94vh;overflow:visible;box-sizing:border-box}',
    '.ny27-card{display:block;border-radius:14px;overflow:hidden;border:2px solid #d9b45a;background:#fff8ec;box-shadow:0 18px 50px rgba(0,0,0,.55);text-decoration:none}',
    '.ny27-card img{display:block;width:100%;height:auto;max-height:calc(94vh - 70px);object-fit:contain;background:#fff8ec}',
    '.ny27-x{position:absolute;top:-14px;right:-14px;width:42px;height:42px;border-radius:50%;border:2px solid #fff7e6;background:#8a1c1c;color:#fff7e6;font-size:19px;line-height:1;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:0;font-family:Arial,sans-serif}',
    '.ny27-x:hover,.ny27-x:focus-visible{background:#a52424;outline:2px solid #d9b45a;outline-offset:2px}',
    '.ny27-foot{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:12px;flex-wrap:wrap}',
    '.ny27-close-txt{border:1px solid #f6d98a;background:rgba(255,247,230,.96);color:#5a1a1a;border-radius:999px;padding:8px 22px;font-size:13.5px;font-weight:700;cursor:pointer;font-family:inherit}',
    '.ny27-close-txt:hover,.ny27-close-txt:focus-visible{background:#fff;outline:2px solid #d9b45a;outline-offset:2px}',
    '.ny27-jjlink{color:#f6d98a;font-size:12.5px;text-decoration:none;border-bottom:1px solid rgba(246,217,138,.6)}',
    '@media(max-width:560px){.ny27-x{top:-10px;right:-6px;width:38px;height:38px;font-size:17px}.ny27-modal{padding:14px}}',
    '.ny27-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'
  ].join('\n');

  function build() {
    var style = document.createElement('style');
    style.id = 'ny27-style';
    style.textContent = css;
    document.head.appendChild(style);

    /* 상단 인사 배너 */
    var ribbon = document.createElement('aside');
    ribbon.className = 'ny27-ribbon';
    ribbon.setAttribute('role', 'region');
    ribbon.setAttribute('aria-label', '2027 정미년 새해 인사');
    ribbon.innerHTML =
      '<div class="ny27-ribbon-in">' +
        '<span class="ny27-seal" aria-hidden="true">2027<br>丁未</span>' +
        '<p class="ny27-ribbon-txt"><strong>조영덕의 2027 정미년 새해 인사</strong>' +
        '<span>지난 한 해 감사했습니다. 새해에도 건강과 기쁨이 가득하시길 바랍니다.</span></p>' +
        '<button type="button" class="ny27-open">🎊 인사 카드 보기</button>' +
      '</div>';

    /* 모달 카드 */
    var modal = document.createElement('div');
    modal.className = 'ny27-modal';
    modal.id = 'ny27-modal';
    modal.hidden = true;
    modal.innerHTML =
      '<div class="ny27-backdrop" data-ny27-close></div>' +
      '<div class="ny27-dialog" role="dialog" aria-modal="true" aria-labelledby="ny27-title">' +
        '<h2 id="ny27-title" class="ny27-sr">조영덕의 2027 정미년(丁未年) 새해 인사</h2>' +
        '<a class="ny27-card" href="' + JJ_URL + '" target="_blank" rel="noopener noreferrer" title="한국JJ인재개발진흥원 홈페이지 바로가기">' +
          '<img src="' + imgUrl + '" srcset="' + smallUrl + ' 640w, ' + imgUrl + ' 1344w" sizes="(max-width: 860px) 94vw, 820px" width="1344" height="756" loading="lazy" decoding="async" ' +
          'alt="조영덕의 2027 정미년 신년인사 — 사진을 클릭하시면 한국JJ인재개발진흥원 홈페이지로 연결됩니다">' +
        '</a>' +
        '<button type="button" class="ny27-x" data-ny27-close aria-label="신년인사 카드 닫기" title="닫기">✕</button>' +
        '<div class="ny27-foot">' +
          '<button type="button" class="ny27-close-txt" data-ny27-close>닫기</button>' +
          '<a class="ny27-jjlink" href="' + JJ_URL + '" target="_blank" rel="noopener noreferrer">한국JJ인재개발진흥원 홈페이지 →</a>' +
        '</div>' +
      '</div>';

    var main = document.getElementById('main') || document.querySelector('main');
    var bar = document.getElementById('jj-family-bar');
    if (main && main.parentNode) main.parentNode.insertBefore(ribbon, main);
    else if (bar && bar.parentNode) bar.parentNode.insertBefore(ribbon, bar.nextSibling);
    else document.body.insertBefore(ribbon, document.body.firstChild);
    document.body.appendChild(modal);

    var lastFocus = null;
    function open() {
      lastFocus = document.activeElement;
      modal.hidden = false;
      var x = modal.querySelector('.ny27-x');
      if (x) try { x.focus(); } catch (e) {}
    }
    function close() {
      modal.hidden = true;
      try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) {}
      if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {}
    }
    ribbon.querySelector('.ny27-open').addEventListener('click', open);
    modal.addEventListener('click', function (ev) {
      var t = ev.target;
      while (t && t !== modal) {
        if (t.getAttribute && t.getAttribute('data-ny27-close') !== null) { close(); return; }
        t = t.parentNode;
      }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !modal.hidden) close();
    });

    if (autoShow) {
      var path = location.pathname;
      var isHome = (path === '/' || path === '' || /\/index\.html$/.test(path));
      var seen = false;
      try { seen = sessionStorage.getItem(SEEN_KEY) === '1'; } catch (e) {}
      if (isHome && !seen) setTimeout(open, 900);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
