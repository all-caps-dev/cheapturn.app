// JavaScript, no libraries. The page is complete without it; this adds the player, copy and share.
(() => {
  const $ = id => document.getElementById(id);
  const stage = $('stage'), picture = $('picture'), play = $('play');
  const items = [...$('text').children], bars = [...picture.querySelectorAll('.bar')], img = picture.querySelector('img');
  const STEP = 440, MOVE = 640;                          // milliseconds: a new line starts every STEP
  const END = STEP * (items.length - 1) + MOVE;          // 2.84 s in all, under the 5 s limit in WCAG 2.2.2
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let anims = [], flyers = [], now = END, raf = 0;

  // Build one set of paused animations, then move them all by setting their time. Only transform,
  // opacity and clip-path change, so nothing on the page shifts while it plays.
  // The finished state is the plain page, so there is nothing to build then.
  function clear() { anims.forEach(a => a.cancel()); flyers.forEach(f => f.remove()); anims = []; flyers = []; }
  function build() {
    clear(); if (now >= END) return;
    const s = stage.getBoundingClientRect(), p = img.getBoundingClientRect();
    const wide = getComputedStyle(stage).display === 'grid';   // side by side, or stacked
    const add = (el, frames, delay, duration, easing = 'cubic-bezier(.5,0,.2,1)') => {
      const a = el.animate(frames, { delay, duration, easing, fill: 'both' }); a.pause(); anims.push(a);
    };
    let b = 0;
    items.forEach((li, i) => {
      const t0 = i * STEP, hid = li.classList.contains('hid');
      const el = hid ? li.firstElementChild : li, to = el.getBoundingClientRect();
      if (hid) {
        const bar = bars[b++], r = bar.getBoundingClientRect();   // measure before it is animated
        add(bar, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], t0, wide ? MOVE * .7 : MOVE * .45, wide ? 'cubic-bezier(.6,0,.8,1)' : undefined);
        if (wide) { add(el, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], t0 + MOVE * .7, MOVE * .3, 'ease-out'); return; }
        const f = fly(r.width, r.height); f.style.background = '#000';
        const from = `translate(${r.left - s.left}px,${r.top - s.top}px)`;
        const on = `translate(${to.left - s.left}px,${to.top - s.top}px) scale(${to.width / r.width},${to.height / r.height})`;
        add(f, [{ opacity: 0, transform: from }, { opacity: 1, transform: from, offset: .01 }, { opacity: 1, transform: on, offset: .99 }, { opacity: 0, transform: on }], t0 + MOVE * .4, MOVE * .6);
        add(el, [{ opacity: 0 }, { opacity: 0, offset: .97 }, { opacity: 1 }], t0, MOVE, 'linear');
        return;
      }
      // A line with nothing to hide: lift its pixels out of the picture and set them down as type.
      const g = n => parseFloat(li.style.getPropertyValue(n)), pad = 4;
      const x = g('--x') * p.width - pad, y = g('--y') * p.height - pad, w = g('--w') * p.width + pad * 2, h = g('--h') * p.height + pad * 2;
      const f = fly(w, h);
      f.style.background = `url("${img.currentSrc || img.src}") ${-x}px ${-y}px / ${p.width}px ${p.height}px`;
      const k = Math.min(1.3, to.height / h), cy = (to.height - h * k) / 2;
      const from = `translate(${p.left - s.left + x}px,${p.top - s.top + y}px)`;
      const on = `translate(${to.left - s.left - pad * k}px,${to.top - s.top + cy}px) scale(${k})`;
      add(f, [{ opacity: 0, transform: from }, { opacity: 1, transform: from, offset: .01 }, { opacity: 1, transform: on, offset: .8 }, { opacity: 0, transform: on }], t0, MOVE);
      add(el, [{ opacity: 0 }, { opacity: 0, offset: .78 }, { opacity: 1 }], t0, MOVE, 'linear');
    });
    show(now);
  }
  function fly(w, h) {
    const f = document.createElement('i'); f.className = 'fly'; f.setAttribute('aria-hidden', 'true');
    f.style.width = w + 'px'; f.style.height = h + 'px'; stage.append(f); flyers.push(f); return f;
  }
  function show(t) { now = Math.min(END, t); if (now >= END) clear(); else anims.forEach(a => { a.currentTime = now; }); }
  function stop() { cancelAnimationFrame(raf); raf = 0; play.textContent = now >= END ? 'Play again' : 'Play'; }
  function run() {
    if (now >= END) { now = 0; build(); }
    play.textContent = 'Pause';
    let last = performance.now();
    raf = requestAnimationFrame(function tick(ts) {
      show(now + Math.min(100, Math.max(0, ts - last))); last = ts;   // capped, so time in a hidden tab does not count
      if (now >= END) stop(); else raf = requestAnimationFrame(tick);
    });
  }

  play.hidden = false;
  play.addEventListener('click', () => raf ? stop() : run());
  if (!calm.matches) now = 0;                            // reduced motion: the finished state shows at once
  build(); stop();
  Promise.all([document.fonts.ready, img.decode().catch(() => {})]).then(() => {
    build();
    new ResizeObserver(build).observe(stage);
    if (!calm.matches) setTimeout(() => { if (!raf && now === 0) run(); }, 900);   // a beat to see the picture first
  });

  // Copy. Emptying the status first makes a second click speak again.
  const say = (id, m) => { const s = $(id); s.textContent = ''; setTimeout(() => { s.textContent = m; }, 30); };
  const cmd = $('cmd').textContent.trim(), copy = $('copy');
  if (navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', () => navigator.clipboard.writeText(cmd).then(
      () => say('said', 'Copied. Paste it into Terminal and follow setup to the end.'),
      () => say('said', 'Copying was blocked. Select the line and copy it.')));
  }

  // Send the page to a Mac: the share sheet, or copy the link where there is none.
  const url = location.href.split('#')[0] + '#setup';
  const copyLink = () => (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(
    () => say('sent', 'Link copied. Send it to yourself and open it on your Mac.'),
    () => say('sent', 'Copying was blocked. Open cheapturn.app on your Mac.'));
  $('send').hidden = false;
  $('share').addEventListener('click', () => navigator.share
    ? navigator.share({ title: 'Set up cheapturn on your Mac', url }).catch(e => { if (e.name !== 'AbortError') copyLink(); })
    : copyLink());
})();
