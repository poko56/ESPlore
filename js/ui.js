/* ui.js : เมนูป๊อปอัปของแถบด้านบน (สีสาย บัญชีและการตั้งค่า) และจุดสีบนปุ่มสีสาย
   เมนูวางแบบ fixed นอกแถบด้านบน เพื่อไม่ให้ถูกตัดตอนแถบเลื่อนซ้าย–ขวาบนจอแคบ */
(function () {
  'use strict';
  let cur = null;   // [ปุ่ม, เมนู]
  function place(btn, m) {
    const r = btn.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
    let x = btn.dataset.align === 'right' ? r.right - w : r.left;
    x = Math.max(8, Math.min(x, innerWidth - w - 8));
    let y = r.bottom + 6; if (y + h > innerHeight - 8) y = Math.max(8, r.top - h - 6);
    m.style.left = x + 'px'; m.style.top = y + 'px';
  }
  function close(focusBack) {
    if (!cur) return;
    const [btn, m] = cur; cur = null;
    m.hidden = true; btn.setAttribute('aria-expanded', 'false');
    if (focusBack) btn.focus();
  }
  function open(btn) {
    const m = document.getElementById(btn.dataset.pop); if (!m) return;
    close(); m.hidden = false; place(btn, m);
    btn.setAttribute('aria-expanded', 'true'); cur = [btn, m];
    const f = m.querySelector('[aria-pressed="true"].sw, select, input, button, a'); if (f) f.focus({ preventScroll: true });
  }
  document.querySelectorAll('[data-pop]').forEach((btn) => btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (cur && cur[0] === btn) close(); else open(btn);
  }));
  document.addEventListener('pointerdown', (e) => { if (cur && !cur[1].contains(e.target) && !cur[0].contains(e.target)) close(); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cur) { e.stopPropagation(); close(true); } }, true);
  addEventListener('resize', () => close());
  const top = document.querySelector('.top'); if (top) top.addEventListener('scroll', () => close(), { passive: true });

  /* ปุ่มสีสาย: แสดงสีที่เลือกอยู่ เลือกแล้วปิดเมนูให้เลย */
  const sw = document.getElementById('swatches'), dot = document.getElementById('wiredot');
  if (sw && dot) {
    const sync = () => { const on = sw.querySelector('.sw[aria-pressed="true"]'); if (on) dot.style.background = getComputedStyle(on).getPropertyValue('--c') || on.style.getPropertyValue('--c'); };
    new MutationObserver(sync).observe(sw, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed'] });
    sw.addEventListener('click', (e) => { if (e.target.closest('.sw')) setTimeout(() => close(true), 120); });
    sync();
  }
})();
