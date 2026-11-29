// 긴급화면 (Figma 1:1776) · 긴급호흡_완료3 (Figma 2222:21196) 공용
// - 카운트다운 후 다음 화면으로 자동 이동
// - 즉시 실행: 바로 이동
// - 밀어서 중단: 손잡이를 끝까지 밀면 중단 화면으로 (미는 동안은 카운트다운 멈춤)
// <main data-count="초" data-next="이동할 화면" data-stop="중단 시 화면"> 으로 설정 (기본: 10초 · 긴급 호흡 · 홈)
(function () {
  const cfg = document.querySelector('main').dataset;
  const NEXT = cfg.next || 'sos-breathing.html';
  const HOME = cfg.stop || 'home.html';
  const TOTAL = Number(cfg.count) || 10;
  const DONE_RATIO = 0.85;   // 이만큼 밀면 중단

  const countEls = document.querySelectorAll('[data-sos-count]');
  const ring = document.getElementById('sos-ring');   // 남은 시간 원형 표시 (있을 때만)
  const ringLen = ring ? ring.getTotalLength() : 0;
  const ringMax = Number(cfg.ringMax) || 1;           // 시작할 때 호 길이 (원 전체 = 1)
  function render(sec) {
    countEls.forEach((el) => { el.textContent = Math.max(Math.ceil(sec), 0); });
    if (ring) ring.style.strokeDashoffset = String(ringLen * (1 - ringMax * Math.max(sec, 0) / TOTAL));
  }
  if (ring) ring.style.strokeDasharray = String(ringLen);
  render(TOTAL);
  // 처음 길이에서 시작하도록, 줄어드는 애니메이션은 첫 화면을 그린 뒤에 켬
  if (ring) requestAnimationFrame(() => requestAnimationFrame(() => ring.classList.add('is-ticking')));
  const slide = document.getElementById('sos-slide');
  const knob = document.getElementById('sos-knob');
  const text = slide.querySelector('.sos-slide__text');

  let left = TOTAL;          // 남은 시간(초)
  let last = null;
  let dragging = false;
  let leaving = false;

  function go(url) {
    if (leaving) return;
    leaving = true;
    location.href = url;
  }

  // ---------- 카운트다운 (실제 시간 기준, 미는 동안은 멈춤) ----------
  function tick() {
    if (leaving) return;
    const now = Date.now();
    if (last === null) last = now;
    const dt = (now - last) / 1000;
    last = now;
    if (!dragging) {
      left -= dt;
      render(left);
      if (left <= 0) go(NEXT);
    }
  }

  // ---------- 밀어서 중단 ----------
  let startX = 0;
  let pos = 0;

  function maxX() {
    const pad = knob.offsetLeft;   // 왼쪽 여백만큼 오른쪽에도 남김
    return slide.clientWidth - knob.offsetWidth - pad * 2;
  }

  function setPos(x, animate) {
    pos = Math.min(Math.max(x, 0), maxX());
    const ratio = maxX() ? pos / maxX() : 0;
    knob.style.transition = animate ? 'transform 0.25s ease' : 'none';
    knob.style.transform = `translateX(${pos}px)`;
    text.style.opacity = String(1 - ratio);
    knob.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
    return ratio;
  }

  function release() {
    if (!dragging) return;
    dragging = false;
    if (pos / maxX() >= DONE_RATIO) {
      setPos(maxX(), true);
      go(HOME);
    } else {
      setPos(0, true);
    }
  }

  knob.addEventListener('pointerdown', (e) => {
    if (leaving) return;
    dragging = true;
    startX = e.clientX - pos;
    knob.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  knob.addEventListener('pointermove', (e) => {
    if (dragging) setPos(e.clientX - startX, false);
  });
  knob.addEventListener('pointerup', release);
  knob.addEventListener('pointercancel', release);

  // 키보드: 오른쪽 방향키/End 로 밀기
  knob.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'End') {
      e.preventDefault();
      const r = setPos(e.key === 'End' ? maxX() : pos + maxX() / 4, true);
      if (r >= DONE_RATIO) go(HOME);
    } else if (e.key === 'ArrowLeft' || e.key === 'Home') {
      e.preventDefault();
      setPos(e.key === 'Home' ? 0 : pos - maxX() / 4, true);
    }
  });

  // 뒤로 가기로 이 화면에 다시 돌아온 경우 처음부터 다시 시작
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    leaving = false;
    left = TOTAL;
    last = null;
    render(TOTAL);
    setPos(0, false);
  });

  setInterval(tick, 100);
})();
