/* icons.js : ไอคอนเส้นแบบมินิมอล (ใช้แทนอีโมจิทั้งแอป) · ICON('play') คืน SVG · ใส่ data-i="ชื่อ" ที่ปุ่มเพื่อเติมไอคอนให้อัตโนมัติ */
(function () {
  'use strict';
  const P = {
    cursor: '<path d="M5.5 3.5l12.5 7-5.6 1.6-2.4 5.4z"/>',
    hand: '<path d="M8.5 12.5V5.8a1.5 1.5 0 013 0v5.7M11.5 11V4.3a1.5 1.5 0 013 0V11M14.5 11V5.8a1.5 1.5 0 013 0v7.7c0 4-2.6 7-6.3 7-2.4 0-3.9-1-5.2-2.9l-2.6-3.9a1.5 1.5 0 012.4-1.8l1.2 1.5"/>',
    download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
    send: '<path d="M4 11.5l16-7.5-6 16-2.7-6.3z"/><path d="M11.3 13.7L20 4"/>',
    expand: '<path d="M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15"/>',
    meter: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><rect x="8" y="5.5" width="8" height="4" rx="1"/><circle cx="12" cy="15.5" r="3"/><path d="M12 15.5l1.9-1.9"/>',
    trash: '<path d="M4 7h16M10 7V4.5h4V7M6.5 7l1 13h9l1-13M10.5 11v5.5M13.5 11v5.5"/>',
    undo: '<path d="M9 13.5L4.5 9 9 4.5"/><path d="M4.5 9H14a5.5 5.5 0 010 11h-3"/>',
    sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9.2a4 4 0 010 5.6M18 6.8a7.5 7.5 0 010 10.4"/>',
    mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
    play: '<path d="M7.5 5v14l11-7z"/>',
    stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/>',
    pause: '<path d="M8.5 5.5v13M15.5 5.5v13"/>',
    prev: '<path d="M17.5 6v12l-8.5-6zM6.5 6v12"/>',
    next: '<path d="M6.5 6v12l8.5-6zM17.5 6v12"/>',
    ccw: '<path d="M4.5 4.5v5h5"/><path d="M5.2 13.5a7 7 0 101.9-6.3L4.5 9.5"/>',
    cw: '<path d="M19.5 4.5v5h-5"/><path d="M18.8 13.5a7 7 0 11-1.9-6.3l2.6 2.3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    bulb: '<path d="M9.5 18h5M10.5 21h3"/><path d="M8.6 14.6a6 6 0 116.8 0c-.8.7-1.4 1.6-1.4 3.4h-4c0-1.8-.6-2.7-1.4-3.4z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.9l-5.3 2.8 1.1-5.9-4.3-4.1 5.9-.8z"/>',
    bolt: '<path d="M13 2.5L5.5 13.5H11l-1 8 7.5-11H12z"/>',
    battery: '<rect x="2.5" y="7.5" width="16.5" height="9" rx="2"/><path d="M21.5 10.5v3M6 10.5v3M9 10.5v3"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    reset: '<path d="M19.5 12a7.5 7.5 0 11-2.2-5.3"/><path d="M19.5 4.5v4.5H15"/>',
    home: '<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5M10 20v-5h4v5"/>',
    left: '<path d="M19 12H5.5M11 6l-6 6 6 6"/>',
    right: '<path d="M5 12h13.5M13 6l6 6-6 6"/>',
    chev: '<path d="M9.5 6l6 6-6 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/>',
    warn: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.3v.1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.3 2"/>',
    cc: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M10.5 10.2a2 2 0 100 3.6M17 10.2a2 2 0 100 3.6"/>',
    voice: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0115 0"/>',
    users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0"/><path d="M15.5 5.2a3.5 3.5 0 010 6.6M17.5 14a6.5 6.5 0 014 6"/>',
    chat: '<path d="M4 5.5h16v10.5H10l-4.5 3.5V16H4z"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
    book: '<path d="M12 6.5c-2-1.6-5-2-8-1.5v13.5c3-.5 6-.1 8 1.5 2-1.6 5-2 8-1.5V5c-3-.5-6-.1-8 1.5zM12 6.5V20"/>',
    film: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M10 9.2v5.6l4.8-2.8z"/>',
    chip: '<rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/><path d="M9.5 3v3.5M14.5 3v3.5M9.5 17.5V21M14.5 17.5V21M3 9.5h3.5M3 14.5h3.5M17.5 9.5H21M17.5 14.5H21"/>',
    board: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 12h18M7 8.5h.1M10 8.5h.1M13 8.5h.1M16 8.5h.1M7 15.5h.1M10 15.5h.1M13 15.5h.1M16 15.5h.1"/>',
    flag: '<path d="M5.5 21V4M5.5 4.5h11l-2.2 4 2.2 4h-11"/>',
    timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5M9.5 3h5"/>',
    probe: '<path d="M14.5 3.5l6 6-9.5 9.5-6-6zM5 13l-1.5 7.5L11 19M8 16l-4.5 4.5"/>',
    pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0113 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    award: '<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5"/>',
    pencil: '<path d="M4 20l1-4.5L15.5 5a2 2 0 012.9 2.9L8 18.5zM14 6.5l3 3"/>',
    question: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 114 2.2c-1 .7-1.6 1.2-1.6 2.5M12 17.2v.1"/>',
    copy: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2"/><path d="M15.5 8.5V5.5a1.5 1.5 0 00-1.5-1.5H5.5A1.5 1.5 0 004 5.5V14a1.5 1.5 0 001.5 1.5h3"/>',
    wrench: '<path d="M14.6 4.2a4.5 4.5 0 015.2 5.6l-2.6-.7-1.6-1.6-.7-2.6zM15.6 9.6L6.5 18.7a1.9 1.9 0 01-2.7-2.7l9.1-9.1"/>',
    plug: '<path d="M9 3v5M15 3v5M6.5 8h11v3a5.5 5.5 0 01-11 0zM12 16.5V21"/>',
    cube: '<path d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z"/><path d="M4 7.4l8 4.6 8-4.6M12 12v9.2"/>',
    keys: '<rect x="2.5" y="6" width="19" height="12" rx="2.2"/><path d="M6.5 10h.01M9.5 10h.01M12.5 10h.01M15.5 10h.01M18 10h.01M6.5 13.5h.01M18 13.5h.01M9 14.2h6"/>',
  };
  window.ICON = (n, cls) => `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${P[n] || ''}</svg>`;
  window.ICON.has = (n) => !!P[n];
  const hydrate = (root) => (root || document).querySelectorAll('[data-i]').forEach((el) => {
    if (el.querySelector(':scope > svg.i')) return;
    el.insertAdjacentHTML('afterbegin', window.ICON(el.dataset.i));
  });
  window.ICON.hydrate = hydrate;
  hydrate();
})();
