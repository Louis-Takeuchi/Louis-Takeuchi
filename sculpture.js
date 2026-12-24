(() => {
  const canvas = document.querySelector('.model canvas');
  const ctx = canvas.getContext('2d');
  const { sin, cos, PI, hypot } = Math;
  const tau = PI * 2;

  // Sweep a varying circular cross section along the trefoil's tangent.
  function knot(t, v, r) {
    const x = sin(t) + 2 * sin(2*t);
    const y = cos(t) - 2 * cos(2*t);
    const z = -sin(3*t);
    const a = cos(t) + 4 * cos(2*t);
    const b = -sin(t) + 4 * sin(2*t);
    const c = -3 * cos(3*t);
    const h = hypot(a, b);
    const len = hypot(a, b, c);
    const u = v + .5*t;
    const s = r * (.76 + .24 * sin(3*t + .8));
    const p = s * cos(u);
    const q = s * sin(u);
    return [x + (b*p + a*c*q/len)/h, y + (b*c*q/len - a*p)/h, z - h*q/len];
  }

  function ribbon(t, v, r) {
    const width = 1.24 * cos(v) * r;
    const radius = 2.55 + width * cos(1.5*t);
    return [radius * cos(t), radius * sin(t), width * sin(1.5*t) + .68*sin(3*t)];
  }

  function shell(t, v, r) {
    const latitude = (v - PI) / 2;
    const radius = 2.85 + .44 * sin(6*t + 5*latitude) * cos(latitude) + .5*(r-1);
    return [radius*cos(t)*cos(latitude), radius*sin(t)*cos(latitude), radius*sin(latitude)];
  }

  function build(fn) {
    const points = new Float32Array(65 * 860 * 4);
    let offset = 0;
    for (let i = 0; i < 65; i++) {
      const v = i / 65 * tau;
      for (let j = 0; j < 860; j++) {
        const t = (j + Math.random()*1.1) / 860 * tau;
        const fuzzy = Math.random() ** 9;
        const r = 1 + (Math.random() - .5) * (.012 + 1.9*fuzzy);
        const [x,y,z] = fn(t, v + Math.random()*.005, r);
        points[offset++] = x;
        points[offset++] = y;
        points[offset++] = z;
        points[offset++] = (1-fuzzy*.75) * (.68+Math.random()*.33);
      }
    }
    return points;
  }

  const shapes = [
    { name: 'Trefoil Knot', fn: knot, tilt: .35 },
    { name: 'Twisted Band', fn: ribbon, tilt: .8 },
    { name: 'Ripple Shell', fn: shell, tilt: 1.1 }
  ];
  const pause = document.querySelector('.pause');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let points = build(knot);
  let angle = .31;
  let pitch = shapes[0].tilt;
  let drag = null;
  let playing = !motion.matches;
  let visible = false;
  let frame;
  let interactionFrame;
  let lastTime;

  function requestDraw() {
    if (interactionFrame) return;
    interactionFrame = requestAnimationFrame(() => {
      interactionFrame = null;
      draw();
    });
  }

  function draw() {
    const w = canvas.width, h = canvas.height;
    const scale = h / 8.5;
    const a = sin(angle), b = cos(angle), c = sin(pitch), d = cos(pitch);
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle = 'rgba(18,66,255,.83)';
    for (let i = 0; i < points.length; i+=4) {
      const x = points[i], y = points[i+1], z = points[i+2];
      const Y = y*d - z*c;
      const Z = y*c + z*d;
      const size = points[i+3] * (1.8 + Z*.36) * h/620;
      ctx.fillRect(w/2 + (x*b-Y*a) * scale, h/2 + (x*a+Y*b) * scale,size,size);
    }
  }

  function animate(time) {
    // Limit the redraw rate and avoid a jump after switching tabs.
    if (time - lastTime >= 1000/30 - 1) {
      angle += Math.min(time - lastTime, 80) * .000105;
      lastTime = time;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }

  function syncPlayback() {
    cancelAnimationFrame(frame);
    if (playing && visible && !drag && !document.hidden) {
      lastTime = performance.now();
      frame = requestAnimationFrame(animate);
    }
    pause.classList.toggle('paused', !playing);
    pause.setAttribute('aria-label', playing ? '回転を停止' : '回転を再生');
  }

  function select(offset) {
    index = (index + offset + shapes.length) % shapes.length;
    const shape = shapes[index];
    points = build(shape.fn);
    angle = .31;
    pitch = shape.tilt;
    document.querySelector('.controls b').textContent = 'Fig. 0' + (index+1);
    document.querySelector('.shape-name').textContent = shape.name;
    draw();
  }

  document.querySelector('.next').addEventListener('click', () => select(1));
  document.querySelector('.prev').addEventListener('click', () => select(-1));
  pause.addEventListener('click', () => {
    playing = !playing;
    syncPlayback();
  });
  motion.addEventListener('change', () => {
    playing = !motion.matches;
    syncPlayback();
  });
  document.addEventListener('visibilitychange', syncPlayback);
  canvas.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    switch (event.key) {
      case 'ArrowLeft': angle -= .12; break;
      case 'ArrowRight': angle += .12; break;
      case 'ArrowUp': pitch -= .12; break;
      case 'ArrowDown': pitch += .12; break;
      default: return;
    }
    event.preventDefault();
    requestDraw();
  });
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, y: event.clientY, angle, pitch };
    syncPlayback();
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag || !event.isPrimary) return;
    angle = drag.angle + (event.clientX - drag.x) * .009;
    pitch = drag.pitch + (event.clientY - drag.y) * .009;
    requestDraw();
  });
  canvas.addEventListener('lostpointercapture', () => {
    drag = null;
    syncPlayback();
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  }).observe(canvas);
  new ResizeObserver(() => {
    const dpr = Math.max(1.6, Math.min(2.5, devicePixelRatio));
    canvas.width = canvas.clientWidth * dpr;
    canvas.height = canvas.clientHeight * dpr;
    draw();
  }).observe(canvas);
})();
