// Burlingate — hero visual: strands flowing through the four business areas.
// Scrolling moves the ring to the center, turns it, and lights one area at a time.
(function () {
  var hero = document.querySelector('.hero');
  var box = document.querySelector('.flow');
  if (!hero || !box) return;
  var canvas = box.querySelector('canvas');
  var ctx = canvas.getContext && canvas.getContext('2d');
  if (!ctx) return;

  var stage = hero.querySelector('.hero-stage'), copy = hero.querySelector('.hero-copy');
  var bg = hero.querySelector('.hero-bg'), hint = hero.querySelector('.hero-hint');
  var logo = box.querySelector('img'), links = [].slice.call(box.querySelectorAll('a'));
  var captions = [].slice.call(box.querySelectorAll('.flow-caption span'));

  // Starting angle matches the static node positions in site.css
  var START = Math.atan2(-0.34, -0.20), RADIUS = Math.hypot(0.34, 0.20);
  var QUARTER = Math.PI / 2, STRANDS = 26, STEPS = 44, INTRO = 0.2;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var size = 0, dx = 0, dy = 0, grow = 1, travel = 1, half = [];
  var hover = -1, glow = [0, 0, 0, 0], clock = 6, last = 0, frame = 0, visible = true;
  var progress = 0, intro = 0, turn = 0, pointer = { x: 0, y: 0, on: 0, target: 0 };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(v) { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }

  function point(strand, u, t) { // u: 0..4 around the ring, whole numbers are areas
    var k = strand / (STRANDS - 1);
    var open = Math.pow(Math.sin(u * Math.PI), 2); // 0 at each area, so every strand meets there
    var inner = -0.72 + 0.46 * intro, outer = 0.16 + 0.04 * intro; // petals open into a ring
    var spread = (inner + k * (outer - inner)) * (0.86 + 0.14 * Math.sin(t * 0.5 + Math.floor(u) * 1.7));
    var ripple = 0.045 * Math.sin(t * 0.8 + k * 5 + u * 3.1);
    var r = RADIUS * size * (1 + open * (spread + ripple));
    var a = START + turn + u * QUARTER + open * 0.16 * Math.sin(t * 0.35 + k * 3);
    var x = size / 2 + r * Math.cos(a), y = size / 2 + r * Math.sin(a);
    if (pointer.on > 0.01) { // strands bend away from the pointer
      var px = x - pointer.x, py = y - pointer.y, reach = size * 0.17;
      var push = 0.3 * pointer.on * open * Math.exp(-(px * px + py * py) / (reach * reach));
      x += px * push * 2; y += py * push * 2;
    }
    return [x, y];
  }

  function draw(t) {
    ctx.clearRect(0, 0, size, size);
    ctx.lineWidth = 1;
    for (var q = 0; q < 4; q++) {
      var lit = Math.max(glow[q], glow[(q + 1) % 4]);
      for (var s = 0; s < STRANDS; s++) {
        var k = s / (STRANDS - 1);
        ctx.beginPath();
        for (var i = 0; i <= STEPS; i++) {
          var p = point(s, q + i / STEPS, t);
          if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
        }
        ctx.strokeStyle = 'rgba(' + Math.round(150 - 90 * k) + ',' + Math.round(180 - 65 * k) + ',255,' + (0.2 + 0.18 * k + 0.4 * lit) + ')';
        ctx.stroke();
      }
    }
    for (var n = 0; n < 12; n++) { // light moving from area to area
      var strand = (n * 7) % STRANDS, head = (n / 3 + t * (0.1 + (n % 3) * 0.025)) % 4;
      for (var j = 0; j < 30; j++) {
        var d = point(strand, (head - j * 0.004 + 4) % 4, t);
        ctx.beginPath();
        ctx.arc(d[0], d[1], 1.8 - j * 0.045, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.8 * (1 - j / 30)) + ')';
        ctx.fill();
      }
    }
  }

  // Turn scroll progress into the scene: intro, then one held step per area
  function pose() {
    intro = ease(progress / INTRO);
    var s = clamp((progress - INTRO) / (1 - INTRO) * 4, 0, 3.999);
    var step = Math.min(3, Math.floor(s) + ease((s % 1 - 0.6) / 0.4));
    turn = intro * (-QUARTER - START) - step * QUARTER;
    var current = intro > 0.7 ? Math.round(step) : -1;

    links.forEach(function (a, i) {
      var angle = START + turn + i * QUARTER;
      var x = clamp(size / 2 + RADIUS * size * Math.cos(angle), half[i], size - half[i]);
      a.style.left = x + 'px';
      a.style.top = size / 2 + RADIUS * size * Math.sin(angle) + 'px';
      a.classList.toggle('on', i === current);
    });
    captions.forEach(function (c, i) { c.classList.toggle('on', i === current); });
    logo.style.opacity = 1 - ease(intro * 2);
    box.style.transform = 'translate(' + dx * intro + 'px,' + dy * intro + 'px) scale(' + (1 + (grow - 1) * intro) + ')';
    bg.style.transform = 'translateX(' + dx * intro + 'px)';
    var fade = clamp(1 - intro * 1.8, 0, 1);
    copy.style.opacity = fade;
    copy.style.transform = 'translateY(' + -50 * intro + 'px)';
    copy.style.visibility = fade ? '' : 'hidden';
    hint.style.opacity = fade;
    return current;
  }

  function target() { return clamp(-hero.getBoundingClientRect().top / travel, 0, 1); }

  function tick(now) {
    frame = 0;
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock += dt;
    progress += (target() - progress) * Math.min(1, dt * 9);
    pointer.on += (pointer.target - pointer.on) * Math.min(1, dt * 5);
    var current = pose(), lit = hover > -1 ? hover : current;
    for (var i = 0; i < 4; i++) glow[i] += ((i === lit ? 1 : 0) - glow[i]) * Math.min(1, dt * 7);
    draw(clock);
    run();
  }
  function run() { if (!frame && visible && !still.matches) frame = requestAnimationFrame(tick); }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = box.clientWidth;
    canvas.width = canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    half = links.map(function (a) { return a.offsetWidth / 2; });
    travel = Math.max(1, hero.offsetHeight - stage.offsetHeight);
    dx = stage.clientWidth / 2 - (box.offsetLeft + size / 2);
    dy = stage.clientHeight / 2 + 30 - (box.offsetTop + size / 2);
    grow = clamp(Math.min(stage.clientWidth - 40, stage.clientHeight - 130) / size, 0.8, 1.2);
    if (still.matches) draw(clock);
  }

  function setMode() { // reduced motion keeps a single still screen
    document.documentElement.classList.toggle('motion', !still.matches);
    if (still.matches) {
      if (frame) { cancelAnimationFrame(frame); frame = 0; }
      progress = 0;
      resize();
      pose();
      draw(clock);
    } else { resize(); progress = target(); pose(); run(); }
  }

  function setHover(i) {
    hover = i;
    if (still.matches) { for (var n = 0; n < 4; n++) glow[n] = n === i ? 1 : 0; draw(clock); }
  }
  links.forEach(function (a, i) {
    a.addEventListener('mouseenter', function () { setHover(i); });
    a.addEventListener('mouseleave', function () { setHover(-1); });
    a.addEventListener('focus', function () { setHover(i); });
    a.addEventListener('blur', function () { setHover(-1); });
  });
  stage.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var r = box.getBoundingClientRect(), scale = r.width / size;
    pointer.x = (e.clientX - r.left) / scale;
    pointer.y = (e.clientY - r.top) / scale;
    pointer.target = 1;
  });
  stage.addEventListener('pointerleave', function () { pointer.target = 0; });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) {
      visible = e[e.length - 1].isIntersecting;
      if (visible) run(); else if (frame) { cancelAnimationFrame(frame); frame = 0; }
    }).observe(stage);
  }
  if (still.addEventListener) still.addEventListener('change', setMode);
  window.addEventListener('resize', resize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  setMode();

  // Arriving from another page at a section link: open there directly instead of scrolling through the scene
  window.addEventListener('load', function () {
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    var section = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (section && nav && nav.type === 'navigate') section.scrollIntoView({ behavior: 'instant' });
  });
})();
