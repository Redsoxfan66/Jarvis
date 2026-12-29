// Rasterised from Natural Earth 1:110m land via world-atlas, 288 x 144, LSB first.
window.mountJarvisGlobe = function (canvas, activate) {
  const mask = atob(
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPcBAOD/HwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACA//+P//f/LwgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4/v/4/////wcAAAAEAPABAAAAfAAAAAAAAAAAAAAAAAAAAADg9w/4/////wEAAP4AAAAAAAAA+AAAAAAAAAAAAAAAAAAAAIAG+Of//////wAAAHwGAAAAAAAAAAMAAAAAAAAAAAAAAACABwAc/4P//////wAAADAAAAAAQAAAAD4AAAAAAAAAAAAAAAAAfMbDcQAA/v///wAAAAAAAADABwAA//8HAMAPAAAAAAAAAABgAAAAAAAA/P///wAAAAAAAABwAADg//8AAAAAAAAAAAAAAADwG457dwcA8P//HwAAAAAAAAAYAAD///9/eAAAAAAAAAAAAAD4/g0H/w8A8P//PwAAAAAAAAAOgOv/////fwD/AAAAAAA/AAAA/B84/v8A8P//LwAAAAD4AAAA4PP//////////wAAAOD///H/+D/3cPgDoP//DwAAAID/BwAAx/v/////////P4AA/P///////////////////////w8AAOcBAAgAAAAAAAAAAAAAgP///////////////////////wcAACYAAAQAAAAAAAAAAAAAgf///////////////////////wMM8AAAAAAAAAAAAAAAAAAAIID/////////e+wPwH8AgA8AAP/5z/////////////////8/ANH///////9/AIALgD8AAAAAwH/+//////////////////9/APj///////8fADwAAD8AAAAA8D/+//////////////////sPAPC/+f////8fAPwAADgAAAAA8D/+////////////////D/wBAMCfAP////8PAPwYAAAAAAAA8H/4//////////////9/DgcAAAAcAOD///8/APw/AAAAAAAQAB7w//////////////8BgAMAAAACAMD/////Afh/AAAAAAA4gBz+/////////////38A4AMAAMAAAMD/////B/z/AAAAAABwwAb+/////////////x8A8AEAAAAAAAD/////P///AwAAAADmgOH//////////////z8A4AAAAAAAAAD+////P/7/BwAAAAD28P////////////////8D4AAAAAAAAAD8////f/7/BwAAAADz+f////////////////8HIAAAAAAAAAD6////////BAAAAABw/v////////////////8EAAAAAAAAAADo//////8jHgAAAACA//////////////////8MAAAAAAAAAADQ//////8OPgAAAADw//////////////////8AAAAAAAAAAADg//////+PIAAAAADA////v////////////38EAAAAAAAAAADg////////AAAAAACA//v/zD/8/////////z8AAAAAAAAAAADg//////8bAAAAAACA//N/gD///////////x8GAAAAAAAAAADw//////8AAAAAAAD+B8c/AD/+/////////wcPAAAAAAAAAADg//////8AAAAAAAD+gx4/DH74/////////wABAAAAAAAAAADg/////x8AAAAAAAD+gbCn///8////////fQABAAAAAAAAAADg/////w8AAAAAAAD/gCDn///4//////9/MgADAAAAAAAAAADA/////w8AAAAAAAD+AADm/3/4//////8/cIABAAAAAAAAAADA/////wcAAAAAAAA44AHC///5////////4+ABAAAAAAAAAACA/////wcAAAAAAACI/wEA4P//////////4OgAAAAAAAAAAAAA/////wMAAAAAAAD4/wAA4P//////////ADYAAAAAAAAAAAAA/P///wEAAAAAAAD+/wEA8P//////////AQcAAAAAAAAAAAAA+P//fwAAAAAAAAD//w8P8P//////////AQEAAAAAAAAAAAAAyP//fwAAAAAAAAD//3//////////////AQAAAAAAAAAAAAAA0P+PYQAAAAAAAAD//////z//////////AwAAAAAAAAAAAAAAoP8HwAAAAAAAAMD/////83/+////////AQAAAAAAAAAAAAAAIP8DwAAAAAAAAOD/////5//I////////AAAAAAAAAAAAAAAAQP4DgAAAAAAAAPD/////z/+A////////AAAAAAAAAAAAAAAAAPwDAAIAAAAAAPD/////z/8ZwP////9/AQAAAAAAAAAAAAAAAPgDQAAAAAAAAPj/////j/9/gP////8fAQAAAAAAAAAAAAAAAPADEAMAAAAAAPz/////v///AP9//P8DAAAAAAAAAAAAAAAAAPADAwwAAAAAAPj/////P/9/APw//B8AAAAAAAAAAAAIAAAAAPCHA8AAAAAAAPj/////P/4/APwP+J8BAAAAAAAAAAAAAAAAAMD/A0YEAAAAAPj/////f/4fAPwH+B8AAwAAAAAAAAAAAAAAAAD/AQAAAAAAAPj/////f/wHAPgD8D8AAwAAAAAAAAAAAAAAAADgHwAAAAAAAPj///////wDAPgAwH8AAQAAAAAAAAAAAAAAAADAHwAAAAAAAPz//////30AAPAAwH8AAAAAAAAAAAAAAAAAAAAAHAAAAAAAAPj//////wsAAPAAgH4AAQAAAAAAAAAAAAAAAAAAGEAAAAAAAPj//////wMBAPAAgHwAAAAAAAAAAAAAAAAAAAAAGPAhAAAAAPD///////cBAOAAgDiABAAAAAAAAAAAAAAAAAAAIPl/AAAAAOD///////8AAGABABBAFAAAAAAAAAAAAAAAAAAAgP7/AQAAAMD///////8AAAABgAAAHAAAAAAAAAAAAAAAAAAAAPz/AQAAAID///////8AAAABAAEgCAAAAAAAAAAAAAAAAAAAAPz/HwAAAAD/8P///38AAAAAAANgAAAAAAAAAAAAAAAAAAAAAPz/fwAAAAAAoP///z8AAAAAYAd4AAAAAAAAAAAAAAAAAAAAAPz/fwAAAAAAAP///x8AAAAAwAY8AAAAAAAAAAAAAAAAAAAAAP7//wAAAAAAAP///w8AAAAAgAc+AAAAAAAAAAAAAAAAAAAAAP///wAAAAAAAP///wcAAAAAgIM/TwAAAAAAAAAAAAAAAAAAAP///wEAAAAAgP///wMAAAAAAIc/QAQAAAAAAAAAAAAAAAAAgP///w8AAAAAgP///wEAAAAAAA6fAUQAAAAAAAAAAAAAAAAAAP////8AAAAAAP///wAAAAAAAB6ewuwDAgAAAAAAAAAAAAAAgP////8DAAAAAP7//wAAAAAAABwAAvAPAgAAAAAAAAAAAAAAgP////8PAAAAAPz/fwAAAAAAABAAAMCfAQAAAAAAAAAAAAAAAP////8PAAAAAPz//wAAAAAAAOADAIA/MAAAAAAAAAAAAAAAAP7///8PAAAAAPz/fwAAAAAAAAAPAMBngAAAAAAAAAAAAAAAAP7///8PAAAAAPz//wAAAAAAAAAACABAAAAAAAAAAAAAAAAAAPz///8HAAAAAPj//wAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAPz///8DAAAAAPj//wAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAPj///8BAAAAAPz//4AAAAAAAAAAAB8GAAAAAAAAAAAAAAAAAPj///8BAAAAAPz//8EAAAAAAAAAIB8OAAAAAAAAAAAAAAAAAPD///8BAAAAAP7//+AAAAAAAAAA+B8OACAAAAAAAAAAAAAAAMD///8BAAAAAP7/f/gAAAAAAAAA/H8eAAAAAAAAAAAAAAAAAID///8AAAAAAP7/H/gAAAAAAAAA/P8fAABAAAAAAAAAAAAAAAD///8AAAAAAPz/D3AAAAAAAAAA/v8/AAAAAAAAAAAAAAAAAAD///8AAAAAAPj/D3gAAAAAAADA//9/AAgAAAAAAAAAAAAAAAD//38AAAAAAPj/DzgAAAAAAADw////AAAAAAAAAAAAAAAAAAD//x8AAAAAAPD/DzgAAAAAAAD4////AQAAAAAAAAAAAAAAAAD//wMAAAAAAPD/DzgAAAAAAAD4////AwAAAAAAAAAAAAAAAID//wEAAAAAAPD/AwAAAAAAAAD4////AwAAAAAAAAAAAAAAAID//wEAAAAAAPD/AwAAAAAAAAD4////BwAAAAAAAAAAAAAAAID//wEAAAAAAOD/AwAAAAAAAAD4////BwAAAAAAAAAAAAAAAID//wAAAAAAAOD/AQAAAAAAAADw////BwAAAAAAAAAAAAAAAID//wAAAAAAAMD/AAAAAAAAAADw////AwAAAAAAAAAAAAAAAID/fwAAAAAAAIB/AAAAAAAAAADgf/z/AwAAAAAAAAAAAAAAAID/PwAAAAAAAIA/AAAAAAAAAADgB/D/AQAAAAAAAAAAAAAAAMD/HQAAAAAAAIABAAAAAAAAAADwAND/AQAAAAAAAAAAAAAAAMD/AwAAAAAAAAAAAAAAAAAAAAAAAID/AAAIAAAAAAAAAAAAAMD/BwAAAAAAAAAAAAAAAAAAAAAAAAD/AAAQAAAAAAAAAAAAAOD/AwAAAAAAAAAAAAAAAAAAAAAAAAA+AABwAAAAAAAAAAAAAOA/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AAAAAAAAAAAAAOA/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAOAPAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAGAAAAAAAAAAAAAMAPAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAADAAAAAAAAAAAAAPAPAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMABAAAAAAAAAAAAAPADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOABAAAAAAAAAAAAAPAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPADAAAAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAPABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPCBAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAcAAAAAAAAAAAAAAA+AABAAJ8//j8PAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAAAAPD/fwD///////8/AAAAAAAAAAAAAAAAAIA+AAAAAAAAAAAAPP///8D/////////HwAAAAAAAAAAAAAAAIA9AAAAAAAA8Pz/////P/j//////////wMAAAAAAAAAAMAAAPB9AAAAAID/////////P/7///////////8BAAAAAAAAAOABAwB/AAAAAPD///////////////////////8AAAAAAFACPoD///9/AAAAAPD//////////////////////x8AAAAA+P////////8HAAAAAP///////////////////////wcAAAAA/v///////wMAAAAA/v///////////////////////wcAAAD8/////////w8AAA7w/////////////////////////w8AAMAB/////////wMAgB84/////////////////////////wEAAAAA/P///////3/w4AcA/////////////////////////wAAAADg//////////8/gM///////////////////////////wMAAADg/////////////f///////////////////////////z8A7wMA/v////////////////////////////////////////8/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  );
  const c = canvas.getContext('2d'),
    pi = Math.PI,
    tau = 2 * pi,
    deg = pi / 180;
  let angle = 1.36,
    tilt = 0.34,
    drag = null,
    prior = 0,
    frame = 0,
    time = 0,
    hover = false,
    energy = 0;
  const dots = [],
    hubs = [
      [-87.63, 41.88],
      [-0.1, 51.5],
      [12.5, 41.9],
      [-78.5, -0.2],
      [-118.24, 34],
      [-43, -23],
      [103.8, 1.3],
      [139.7, 35.7],
      [151.2, -33.9],
      [18.42, -33.92],
      [55.3, 25.2],
      [77, 28.6],
    ];
  function vector(lon, lat) {
    const k = Math.cos(lat * deg);
    return [k * Math.sin(lon * deg), Math.sin(lat * deg), k * Math.cos(lon * deg)];
  }
  for (let y = 0; y < 144; y++) {
    const lat = 89.375 - 1.25 * y,
      step = 1 / Math.cos(deg * lat);
    for (let x = 0; x < 288; x += step) {
      if (mask.charCodeAt(y * 36 + (x >> 3)) & (1 << (Math.floor(x) % 8)))
        dots.push(vector(x * 1.25 - 179.375, lat));
    }
  }
  const routes = [
    [0, 1],
    [0, 3],
    [0, 4],
    [0, 7],
    [0, 5],
    [1, 2],
    [1, 9],
    [2, 10],
    [7, 6],
    [6, 8],
    [6, 11],
    [11, 10],
    [5, 9],
  ].map(([a, b]) => {
    const p = vector(...hubs[a]),
      q = vector(...hubs[b]);
    return Array.from({ length: 61 }, (_, i) => {
      const f = i / 60,
        v = p.map((n, j) => n + f * (q[j] - n));
      return v.map((n) => (n * (1 + 0.22 * Math.sin(pi * f))) / Math.hypot(...v));
    });
  });
  function ring(r, l, w, col, start = 0, end = tau, spin = 0) {
    c.beginPath();
    c.ellipse(0, 0, r, l, spin, start, end);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  function glow(x, y, r, col) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,175,255,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function point(x, y, r, col) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  function paint(ms) {
    frame = 0;
    if (!canvas.offsetWidth || document.hidden) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dt = Math.min(80, ms - prior);
    if (dt < 32 && !drag) {
      frame = requestAnimationFrame(paint);
      return;
    }
    prior = ms;
    if (!reduced) {
      time += dt / 1000;
      if (!drag && !hover) angle += dt * 0.000067;
    }
    const dimension = Math.min(1450, Math.round(canvas.offsetWidth * Math.min(2, devicePixelRatio || 1)));
    if (canvas.width !== dimension) canvas.width = canvas.height = dimension;
    c.setTransform(dimension / 600, 0, 0, dimension / 600, dimension / 2, dimension * 0.46);
    c.clearRect(-300, -300, 600, 650);
    energy += (Math.min(1, meterLevel * 1.3) - energy) * 0.24;
    const ca = Math.cos(angle),
      sa = Math.sin(angle),
      ct = Math.cos(tilt),
      st = Math.sin(tilt),
      R = 169 + energy * 6;
    const project = ([x, y, z]) => {
      const d = z * ca - x * sa;
      return [R * (x * ca + z * sa), R * (st * d - ct * y), d * ct + y * st];
    };
    glow(0, 0, 287, 'rgba(0,184,255,.32)');
    // Segmented focus rings, heading scales and illuminated index marks.
    c.save();
    ring(238, 238, 0.8, '#60eaff42');
    ring(229, 229, 0.7, '#61faff44');
    for (let i = 0; i < 180; i++) {
      const long = i % 15 === 0;
      c.fillStyle = long ? '#affbff' : i % 5 === 0 ? '#55defeae' : '#84e9ff70';
      c.fillRect(-0.65, -239, long ? 2 : 1, long ? 12 : i % 5 === 0 ? 7 : 3);
      c.rotate(tau / 180);
    }
    for (let a = 0; a < 4; a++) {
      c.rotate(pi / 2);
      ring(247, 247, 1.5, '#4aeaff9a', -0.15, 0.15);
      c.fillStyle = '#8ffbff';
      c.beginPath();
      c.moveTo(-5, -256);
      c.lineTo(0, -248);
      c.lineTo(5, -256);
      c.fill();
      ring(213, 213, 2.4, '#37ccf471', 0.3, 0.77, time * 0.065);
      ring(215, 215, 1, '#7bffff', 0.33, 0.52, time * 0.065);
      ring(223, 223, 3.5, '#46e6ffaf', 0.55, 0.69, -time * 0.085);
      ring(223, 223, 1, '#7efcff88', 0.69, 1.28, -time * 0.085);
      ring(244, 244, 0.85, '#c2faff75', 0.6, 1.23, time * 0.045);
    }
    c.setLineDash([1.3, 5]);
    ring(201, 201, 1.7, '#76f4ff9a');
    c.setLineDash([]);
    c.rotate(-time * 0.08);
    for (let i = 0; i < 7; i++) {
      c.rotate(tau / 7);
      c.fillStyle = i % 3 ? '#8efbff' : '#ffc781';
      c.fillRect(-1, -225, 2, 7);
      if (i % 3 === 0) glow(0, -221, 8, '#ffab346b');
    }
    c.restore();
    for (let i = 0; i < 120; i++) {
      let a = i * 4.375 + time * 0.027,
        r = 179 + ((i * 127.24) % 115);
      point(r * Math.cos(a), r * Math.sin(a), (i % 6) * 0.16 + 0.3, '#8ffbff85');
    }
    // Light well and transparent spherical shell.
    const g = c.createRadialGradient(-30, -31, 0, 0, 0, R);
    g.addColorStop(0, '#034461d9');
    g.addColorStop(0.6, '#022440dd');
    g.addColorStop(0.88, '#034466de');
    g.addColorStop(0.985, '#087ba0e0');
    g.addColorStop(1, '#75faff');
    point(0, 0, R, g);
    c.save();
    c.beginPath();
    c.arc(0, 0, R, 0, tau);
    c.clip();
    c.strokeStyle = '#66cfe73d';
    c.lineWidth = 0.7;
    for (let i = -8; i <= 8; i++) {
      c.beginPath();
      for (let j = -90; j <= 90; j += 3) {
        const [x, y, z] = project(vector(j - angle / deg, i * 10));
        if (z >= 0) c.lineTo(x, y);
        else c.moveTo(x, y);
      }
      c.stroke();
    }
    for (let i = -180; i < 180; i += 15) {
      c.beginPath();
      let front = false;
      for (let j = -90; j <= 90; j += 3) {
        const [x, y, z] = project(vector(i, j));
        if (z > 0) {
          if (front) c.lineTo(x, y);
          else c.moveTo(x, y);
        }
        front = z > 0;
      }
      c.stroke();
    }
    // Project each geographic sample without per-frame object allocation.
    const colors = ['#0e86ad55', '#23ccec99', '#49ecffbd', '#65f4ffec', '#bafcff'];
    for (let i = 0; i < dots.length; i++) {
      const p = dots[i],
        d = p[2] * ca - p[0] * sa,
        z = d * ct + p[1] * st;
      if (z < -0.02) continue;
      const size = 1.2 + z * 1.04;
      c.fillStyle = colors[Math.min(4, 1 + Math.floor(z * 2.7 + (i % 13) / 11))];
      c.fillRect(R * (p[0] * ca + p[2] * sa) - size / 2, R * (st * d - ct * p[1]) - size / 2, size, size);
    }
    c.restore();
    c.globalCompositeOperation = 'lighter';
    ring(R + 1, R + 1, 1.25, '#66faffd5');
    ring(R + 6, R + 6, 1, '#45e4ffc0');
    ring(R + 4, R + 4, 5, '#14aabb50');
    for (let i = 0; i < routes.length; i++) {
      const line = routes[i],
        pulse = Math.floor(((time * 0.25 + i * 0.37) % 1) * 60);
      c.beginPath();
      let front = false;
      for (let j = 0; j < line.length; j++) {
        const [x, y, z] = project(line[j]);
        if (z > 0 || x * x + y * y > R * R) {
          if (front) c.lineTo(x, y);
          else c.moveTo(x, y);
          front = true;
          if (j === pulse) glow(x, y, 6, '#cefaff');
        } else front = false;
      }
      c.strokeStyle = i < 5 ? '#70e2ffb8' : '#64e2ff80';
      c.lineWidth = 1;
      c.stroke();
    }
    hubs.forEach((p, i) => {
      const [x, y, z] = project(vector(...p));
      if (z <= 0) return;
      const pulse = 9 + ((time * 9 + i * 5) % 14);
      point(x, y, 2.4, '#fff9da');
      glow(x, y, 10, '#ffa33d');
      c.save();
      c.translate(x, y);
      ring(5, 5, 1, '#ffa949');
      ring(pulse, pulse, 0.95, '#faaf4c88');
      c.restore();
    });
    ring(267, 76, 1.1, '#59ebff9c', 0, pi, -0.32);
    ring(260, 71, 0.9, '#50eaff60', 0, pi, -0.32);
    const a = (time * 0.54) % pi;
    glow(
      267 * Math.cos(a) * 0.949 + 76 * Math.sin(a) * 0.315,
      -267 * Math.cos(a) * 0.315 + 76 * Math.sin(a) * 0.949,
      9,
      '#96faff',
    );
    c.save();
    c.translate(0, 276);
    c.scale(1, 0.137);
    glow(0, 0, 200, '#0ebdefa8');
    for (let i = 0; i < 6; i++) {
      const r = 80 + i * 26;
      ring(r, r, i === 3 ? 5 : 1.8, i === 3 ? '#70fcffdc' : '#26deff9a');
      for (let j = 0; j < 3; j++)
        ring(
          r + 5,
          r + 5,
          3,
          '#66edffaa',
          (j * tau) / 3,
          (j * tau) / 3 + 0.72,
          time * (i % 2 ? 1 : -1) * 0.45,
        );
    }
    c.restore();
    c.save();
    c.translate(0, 270);
    c.scale(1, 0.1);
    glow(0, 0, 145, '#9cffff');
    c.restore();
    const beam = c.createLinearGradient(0, 163, 0, 274);
    beam.addColorStop(0, '#1cf5ff00');
    beam.addColorStop(1, '#1cdcff32');
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(-153, 163);
    c.lineTo(-50, 272);
    c.lineTo(50, 272);
    c.lineTo(153, 163);
    c.fill();
    for (let i = -36; i <= 36; i++) {
      const h = 2 + Math.cos(i * 0.3 + time * 2) ** 2 * (3 + energy * 58) * (1 - Math.abs(i / 38));
      c.fillStyle = '#64edffbb';
      c.fillRect(i * 3, 268 - h, 1.4, h);
    }
    c.globalCompositeOperation = 'source-over';
    if (!reduced || energy > 0.01 || document.getElementById('core').classList.contains('active'))
      frame = requestAnimationFrame(paint);
  }
  function wake() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, angle, tilt];
  };
  canvas.onpointerenter = () => (hover = true);
  canvas.onpointerleave = () => (hover = false);
  canvas.onpointermove = (e) => {
    if (!drag) return;
    angle = drag[2] + (e.clientX - drag[0]) * 0.008;
    tilt = Math.max(-1.2, Math.min(1.2, drag[3] + (e.clientY - drag[1]) * 0.008));
    wake();
  };
  canvas.onpointercancel = () => (drag = null);
  canvas.onpointerup = (e) => {
    if (drag && Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 5) activate();
    drag = null;
  };
  canvas.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activate();
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      angle += e.key === 'ArrowLeft' ? -0.2 : 0.2;
      wake();
    }
  };
  new ResizeObserver(wake).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  new MutationObserver(wake).observe(document.getElementById('core'), {
    attributes: true,
    attributeFilter: ['class'],
  });
  wake();
};
