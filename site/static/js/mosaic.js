// The SocialCall mosaic: about 480 tesserae fly in and set themselves in rings,
// as Roman floors were laid, forming the wheel in stone and terracotta. A wave
// then turns each tile over into the icon's green and white, the grout closes,
// and the crisp logo takes over and keeps turning slowly. Same design as the
// app's splash screen. Click the wheel to play it again.
(function () {
  const box = document.getElementById('mosaic');
  if (!box || !box.animate) return;
  const final = box.querySelector('.logo-final');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const STEP = 1.95;
  const GROUND = ['#ECE0C8', '#E4D5B9', '#F1E7D3', '#DCCBAB', '#E8DABF'];
  const PETAL = ['#B5573A', '#A84B31', '#C3693F', '#9C452F', '#B9603C'];
  const HUB = ['#5B3A29', '#6B4530', '#4E3224'];
  const BAND = ['#7A5A3C', '#6C4F34', '#87663F', '#5F4630'];
  const DOT = ['#C9973F', '#D3A44B'];
  const GREEN = '#2F6B4E';

  const rnd = (a, b, k) => {
    const x = Math.sin(a * 127.1 + b * 311.7 + (k || 0) * 74.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const pick = (list, a, b) => list[Math.floor(rnd(a, b, 9) * list.length)];

  function region(x, y) {
    const r = Math.hypot(x, y);
    if (r <= 2) return 'dot';
    if (r <= 4.3) return 'hub';
    if (r >= 20.6) return 'band';
    for (let i = 0; i < 6; i++) {
      const a = ((-90 + 60 * i) * Math.PI) / 180;
      const u = x * Math.cos(a) + y * Math.sin(a);
      const v = -x * Math.sin(a) + y * Math.cos(a);
      if (((u - 12.2) / 6.8) ** 2 + (v / 2.9) ** 2 <= 1) return 'petal';
    }
    return 'ground';
  }

  function play() {
    box.querySelectorAll('.tiles').forEach((n) => n.remove());
    final.classList.remove('turning');
    final.getAnimations().forEach((a) => a.cancel());
    final.style.opacity = '0';

    const size = box.clientWidth;
    const unit = size / 48;
    const layer = document.createElement('div');
    layer.className = 'tiles';
    box.insertBefore(layer, final);

    const GATHER = 1900, PAUSE = 450, TURN = 1200, SETTLE = 500;
    const reach = Math.max(innerWidth, innerHeight) * 0.6;
    const rings = Math.floor(22.6 / STEP);
    let last = 0;

    for (let k = 0; k <= rings; k++) {
      const r = k === 0 ? 0 : k * STEP;
      const n = k === 0 ? 1 : Math.max(6, Math.round((2 * Math.PI * r) / STEP));
      const offset = rnd(k, 0, 5) * Math.PI;
      for (let m = 0; m < n; m++) {
        const th = offset + (2 * Math.PI * m) / n;
        const x = r * Math.cos(th), y = r * Math.sin(th);
        const part = region(x, y);
        const from = { dot: DOT, hub: HUB, petal: PETAL, band: BAND, ground: GROUND }[part];
        const c0 = pick(from, k, m);
        const c1 = part === 'hub' || part === 'petal' ? '#FFFFFF' : GREEN;
        const s = STEP * (0.84 + rnd(k, m, 1) * 0.1) * unit;
        const angle = (th * 180) / Math.PI + (rnd(k, m, 2) - 0.5) * 14;
        const ring = k / rings;

        const t = document.createElement('i');
        t.style.cssText = `left:${size / 2 + x * unit - s / 2}px;top:${size / 2 + y * unit - s / 2}px;width:${s}px;height:${s}px;background:${c0}`;
        layer.appendChild(t);

        const dir = rnd(k, m, 4) * Math.PI * 2;
        const dist = reach * (0.55 + rnd(k, m, 6) * 0.45);
        const spinIn = angle + (rnd(k, m, 8) - 0.5) * 540;
        const flyAt = GATHER * Math.min(0.72, ring * 0.62 + (m / n) * 0.08 + rnd(k, m, 3) * 0.04);
        const flyFor = GATHER * 0.28;
        t.animate(
          [
            { transform: `translate(${Math.cos(dir) * dist}px, ${Math.sin(dir) * dist}px) rotate(${spinIn}deg) scale(1.8)`, opacity: 0 },
            { opacity: 1, offset: 0.15 },
            { transform: `rotate(${angle}deg) scale(1)`, opacity: 1 },
          ],
          { duration: flyFor, delay: flyAt, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1.15)', fill: 'both' },
        );

        const flipAt = GATHER + PAUSE + TURN * Math.min(0.78, ring * 0.66 + rnd(k, m, 7) * 0.08);
        const flipFor = TURN * 0.22;
        t.animate(
          [
            { transform: `rotate(${angle}deg) scaleX(1)`, background: c0 },
            { transform: `rotate(${angle}deg) scaleX(0.05)`, background: c0, offset: 0.5 },
            { transform: `rotate(${angle}deg) scaleX(0.05)`, background: c1, offset: 0.501 },
            { transform: `rotate(${angle}deg) scaleX(1)`, background: c1 },
          ],
          { duration: flipFor, delay: flipAt, fill: 'forwards' },
        );
        t.animate([{ transform: `rotate(${angle}deg) scale(1)` }, { transform: `rotate(${angle}deg) scale(1.22)` }], {
          duration: SETTLE,
          delay: GATHER + PAUSE + TURN + 150,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          fill: 'forwards',
        });
        last = Math.max(last, flipAt + flipFor);
      }
    }

    const settleAt = GATHER + PAUSE + TURN + 150;
    layer.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: SETTLE, delay: settleAt, fill: 'forwards' });
    const show = final.animate([{ opacity: 0 }, { opacity: 1 }], { duration: SETTLE, delay: settleAt, fill: 'forwards' });
    show.onfinish = () => {
      final.style.opacity = '1';
      final.getAnimations().forEach((a) => a.cancel());
      final
        .animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 1000, easing: 'cubic-bezier(0.6, 0, 0.3, 1)' })
        .onfinish = () => {
          layer.remove();
          final.classList.add('turning');
        };
    };
  }

  // Play when the hero is on screen, and again on click.
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      io.disconnect();
      play();
    }
  });
  io.observe(box);
  box.addEventListener('click', play);
})();
