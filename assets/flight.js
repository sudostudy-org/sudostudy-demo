// Render only the plane between two static, identically cropped pixel-art layers.
function startFlight() {
  const bg = document.querySelector(".sky"),
    layer = document.querySelector("#flight"),
    g = layer.getContext("2d"),
    motion = matchMedia("(prefers-reduced-motion: reduce)");
  if (!g) return;
  let paused = false;
  const flag = document.createElement("canvas"),
    f = flag.getContext("2d");
  flag.width = 480;
  flag.height = 120;
  f.fillStyle = "#efa56c";
  f.fillRect(0, 0, 480, 120);
  f.fillStyle = "#a1373b";
  f.fillRect(0, 5, 480, 110);
  f.font = "bold 79px Consolas, monospace";
  f.textAlign = "center";
  f.fillStyle = "#ffebb3";
  f.fillText("SudoStudy", 240, 86, 434);
  let frame,
    last = -100,
    visible = true,
    W,
    H,
    small,
    elapsed = window.innerWidth <= 720 ? 4.9 : 11.2;
  function size() {
    W = bg.clientWidth;
    H = bg.clientHeight;
    small = W <= 720;
    const d = Math.min(2, devicePixelRatio || 1);
    layer.width = W * d;
    layer.height = H * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    draw(elapsed);
  }
  function draw(t) {
    g.clearRect(0, 0, W, H);
    const { sin, cos, PI } = Math,
      k = small ? 0.59 : Math.min(0.86, Math.max(0.62, W / 1640));
    const duration = small ? 13 : 21,
      x = motion.matches ? W * 0.88 : ((t % duration) / duration) * (W + 310 * k) - 68 * k;
    const p = x / W,
      ease = (v) => Math.min(1, Math.max(0, v)),
      smooth = (v) => v * v * (3 - 2 * v);
    const scale = Math.max(W / 720, H / 340),
      offset = (H - 340 * scale) * 0.56;
    const center = ((W - 720 * scale) * (small ? 0.84 : W <= 1000 ? 0.6 : 0.5) + 534 * scale) / W;
    const turn = center - (small ? 0.32 : 0.17);
    const r = smooth(ease((p - turn + 0.09) / 0.18)),
      roll = r * PI * 2;
    function altitude(v) {
      return offset + scale * (166 + 4 * sin((v - center) * 6) - 13 * Math.exp(-(((v - turn) / 0.095) ** 2)));
    }
    const y = altitude(p),
      slope = Math.atan((altitude(p + 0.005) - altitude(p - 0.005)) / (W * 0.01));
    g.save();
    g.globalAlpha = small ? 0.96 : 0.18 + 0.78 * smooth(ease((p - 0.36) / 0.21));
    g.translate(x, y);
    g.scale(k, k);
    function line(a, b, c, d, color, w = 1) {
      g.strokeStyle = color;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(a, b);
      g.lineTo(c, d);
      g.stroke();
    }
    function wave(j) {
      return (altitude(p - ((192 - j) * k) / W) - y) / k + 4 + (1 - j / 155) * 3 * sin(j * 0.076 - t * 5);
    }
    let tip = -34 * cos(slope),
      ty = -34 * sin(slope);
    for (let m of [-1, 1]) line(tip, ty, -72, wave(120) + m * 14, "#ffbb78", 1.2);
    for (let j = 0; j < 120; j++) {
      let cut = Math.max(0, 10 - j) * 1.5;
      g.drawImage(flag, j * 4, cut * 4, 4, 120 - cut * 8, j - 192, wave(j) - 15 + cut, 1.35, 30 - cut * 2);
    }
    g.rotate(slope);
    const red = "#842e3e",
      shade = "#421c33",
      cream = "#ffbb78",
      black = "#171934",
      c = cos(roll),
      s = sin(roll);
    function box(a, b, w, h, col) {
      g.fillStyle = col;
      g.fillRect(Math.round(a), Math.round(b), w, h);
    }
    function wing(side) {
      for (let j = 0; j < 32; j++) {
        let yy = side * j * (0.27 * c + s * 0.93),
          xx = 3 - j * 0.31 - side * j * 0.13;
        box(
          xx - 6,
          yy - 1,
          17 - (j > 28 ? 4 : 0),
          3,
          j > 26 ? red : j > 23 ? black : side * c > 0 ? cream : "#573045",
        );
      }
    }
    wing(c > 0 ? -1 : 1);
    for (let j = 0; j < 15; j++) box(-34 - j * 0.25, -j * c - 1, 14 - j * 0.46, 3, j > 10 ? cream : red);
    for (let j = 0; j < 14; j++)
      box(-3 + j, -c * (7 + Math.min(j, 13 - j, 4)) - 2, 2, 5, j > 7 ? "#ffdc9a" : "#422341");
    for (let j = -35; j <= 30; j++) {
      let a = Math.round(Math.min(8, 2 + (j + 35) * 0.13, 5 + (30 - j) * 0.6));
      box(j, -a, 1, a * 2 + 1, j > 24 ? shade : red);
      box(j, -a, 1, 1, "#ef9055");
      box(j, a - 1, 1, 2, shade);
      if (j < 24) box(j, -1, 1, 3, cream);
    }
    wing(c > 0 ? 1 : -1);
    box(24, -7, 4, 15, cream);
    box(30, -3, 6, 7, black);
    let blade = sin(t * 24) * 15;
    line(34, -blade, 34, blade, "#693346", 3);
    box(33, -2, 5, 5, cream);
    g.restore();
  }
  function tick(now) {
    if (now - last >= 25) {
      if (last >= 0) elapsed += Math.min(0.1, (now - last) / 1000);
      draw(elapsed);
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }
  const pause = document.getElementById("pauseSky");
  pause.onclick = () => {
    paused = !paused;
    refresh();
  };
  function refresh() {
    cancelAnimationFrame(frame);
    last = -1;
    pause.hidden = motion.matches;
    pause.textContent = paused ? "▶" : "Ⅱ";
    pause.setAttribute("aria-label", paused ? "Resume animation" : "Pause animation");
    if (motion.matches) draw(0);
    else if (!paused && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    refresh();
  });
  size();
  refresh();
  io.observe(bg);
  window.addEventListener("resize", size);
  motion.addEventListener("change", refresh);
  document.addEventListener("visibilitychange", refresh);
}
startFlight();
