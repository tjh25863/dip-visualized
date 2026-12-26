'use strict';

// =========================================================================
// 0.1 封面导图：一对频率点与二维余弦波面
// =========================================================================
function wave(s) {
  let { u, v, phase } = s,
    ph = (phase * PI) / 180,
    X = 161 + v * 14,
    Y = 149 + u * 14;
  const point = (x, y) => dotAt(x, y, 12, '#d8e5ff') + dotAt(x, y, 6, blue, white, 1.5);
  let freqGraph =
    repeat(
      19,
      (i) =>
        line(35 + 14 * i, 23, 35 + 14 * i, 275, i % 3 === 0 ? '#c6d2e2' : '#e1e7f0', 0.9) +
        line(35, 23 + 14 * i, 287, 23 + 14 * i, i % 3 === 0 ? '#c6d2e2' : '#e1e7f0', 0.9),
    ) +
    arrow(22, 149, 302, 149, ink, 1.25, 7) +
    arrow(161, 10, 161, 287, ink, 1.25, 7) +
    txt(312, 147, 'v', ink, 19, 'middle', serif, 'font-style="italic"') +
    txt(176, 285, 'u', ink, 19, 'middle', serif, 'font-style="italic"') +
    line(X, Y, 322 - X, 298 - Y, blue, 1.8, '5 4') +
    line(X, Y, X, 149, blue, 1, '3 3') +
    line(X, Y, 161, Y, blue, 1, '3 3') +
    dotAt(161, 149, 3, ink) +
    txt(148, 163, '0', gray, 13, 'middle', mono) +
    point(X, Y) +
    point(322 - X, 298 - Y) +
    txt(clamp(X + 33, 42, 285), Y + (Y < 41 ? 21 : -19), `(${u}, ${v})`, blue, 15, 'middle', mono) +
    zone('freq', 35, 23, 252, 252, 'grab');
  const p = (i, j, z) => [234 + 219 * (j - i), 129 + 80 * (j + i - 1) - z],
    f = (i, j) => cos(TAU * (u * i + v * j) + ph);
  let g = '';
  let plane = raster((i, j) => round(136 + 106 * f(i / 128, j / 128)));
  g += `<g transform="matrix(${219 / 128} ${80 / 128} ${-219 / 128} ${80 / 128} 234 148)">${bitmap(plane, 0, 0, 128)}</g>`;
  for (let [i, j] of [
    [0, 1],
    [1, 0],
    [1, 1],
  ])
    g += path([p(i, j, -99), p(i, j, 33 * f(i, j))], gray, 0.9, 'none', '4 4');
  let q = (i, j) => p(i, j, 33 * f(i, j)),
    n = 64,
    sw = abs(v) < abs(u),
    pt = (a, b) => (sw ? q(b, a) : q(a, b));
  for (let i = 0; i < n; i++) {
    let near = seq(n + 1, (j) => pt((i + 1) / n, j / n)),
      far = seq(n + 1, (j) => pt(i / n, j / n));
    g +=
      path(near.concat(far.slice().reverse()), 'none', 0, '#fff') +
      path(far, i === n / 2 ? blue : '#263344', i === n / 2 ? 2 : 0.82) +
      repeat(n + 1, (j) =>
        j % 2 ? '' : path([far[j], near[j]], j === n / 2 ? blue : '#65758b', j === n / 2 ? 1.6 : 0.6),
      );
  }
  g += path(seq(n + 1, (j) => pt(1, j / n)), ink, 1.1);
  return { g, freqGraph };
}
const freqHit = (s, x, y) => {
  s.u = round((y - 0.5) * 18);
  s.v = round((x - 0.5) * 18);
};

lesson('0-1', '一对频率点与它们生成的二维余弦条纹', {
  hint: '在左图拖动蓝点远离原点，观察右侧波面与底部灰度条纹怎样变密、转向',
  controls: [
    range('u', '行频率 u', -9, 9, -2),
    range('v', '列频率 v', -9, 9, 3),
    range('phase', '初相位 φ', 0, 360, 20, 1, '°'),
  ],
  hit: { freq: freqHit },
  play: (s, d) => (s.phase = (s.phase + 4 * d + 360) % 360),
  delay: 65,
  draw: (s) => {
    let { g, freqGraph } = wave(s);
    let label = (x, y, t, formula) =>
      txt(x - 29, y, t, ink, 16, 'middle', sans, 'font-weight="600"') +
      txt(x + 38, y, formula, blue, 17, 'middle', serif, 'font-style="italic"');
    return (
      `<div class="wave">${svg(324, 338, freqGraph + label(162, 319, '频率域', 'F(u, v)'), '拖动蓝色频率点')}${svg(90, 90, arrow(4, 48, 86, 48, ink, 1.3, 8) + txt(45, 32, 'IDFT', ink, 16, 'middle', serif), '傅里叶逆变换')}${svg(468, 360, g + label(234, 339, '空间域', 'f(x, y)'), '空间波形与灰度投影')}</div>` +
      note(
        s.u || s.v
          ? `行方向 ${abs(s.u)} 周，列方向 ${abs(s.v)} 周；条纹间距约 <b>${fix(128 / hypot(s.u, s.v), 1)} 像素</b>（蓝点越远，条纹越密）`
          : '两点在原点 (0,0) 重合：零频直流分量，全图亮度均匀无条纹',
      )
    );
  },
});

// =========================================================================
// 6.1 二维傅里叶变换与频谱核心概念（8大标杆核心）
// =========================================================================
lesson('6-1', '二维傅里叶变换与频谱核心概念', {
  stars: 3,
  kind: 'compute',
  hideDisabled: true,
  shared: true,
  hint: '共享图像 · 模式 1 拖动右侧蓝点看频点↔条纹；模式 2 拖动半径看低频→高频重建照片',
  why: '空间域里我们盯着单个像素的亮度，却很难区分“平缓的背景渐变”和“细密的周期噪声条纹”。二维傅里叶变换把整幅图像拆解成无数张不同频率、不同倾斜方向的二维余弦条纹叠加：平缓变化归到低频中心，剧烈边缘与纹理归到外围高频。',
  principle: [
    '读懂一张二维傅里叶幅度谱，只需牢记 4 条黄金规则：',
    {
      ol: [
        '<b>频点位置代表频率与方向，不代表物体位置</b>：频点 (u, v) 离原点越远，对应余弦条纹越密（频率越高）；从原点指向 (u, v) 的方向<b>垂直于</b>条纹走向。',
        '<b>共轭对称性</b>：实图像的频谱恒满足 F(u, v) = F*(−u, −v)，实部相同、虚部相反，因此幅度谱关于原点成对对称（一组实余弦条纹总是对应一对对称亮点）。',
        '<b>直流分量 F(0, 0) = 平均灰度</b>：原点零频波处处为 1，变换后的 F(0, 0)（按像素数归一后）直接等于整幅图像的平均亮度。',
        '<b>为什么要乘 (−1)^(x+y) 做中心化</b>：直接算出的 DFT 零频落在四角、高频挤在中间，极不直观；变换前先给每个像素乘以 (−1)^(x+y)（正负棋盘调制），就能把零频平移到频率矩形正中央 (M/2, N/2)。',
      ],
    },
  ],
  guide:
    '「单频条纹与中心化」：左图是二维余弦条纹，中图是整幅对数幅度谱（可切换中心化与原始排列），右图放大零频邻域供直接拖动蓝点 (u, v)。<br>「照片低频→高频重建」：中图蓝圈内为保留的低频、浅红遮罩为被截断的高频，拖动半径 D 从 0 增至 91，可观察照片由平均灰度逐步恢复粗轮廓与锐利细节。',
  presets: [
    { label: '单频斜条纹 · (3, 5) 中心化', state: { view: '单频条纹与中心化', u: 3, v: 5, phase: 0, b: 128, center: '中心化' } },
    { label: '取消中心化 → 看零频跳回四角', state: { view: '单频条纹与中心化', u: 3, v: 5, phase: 0, b: 128, center: '原始排列' } },
    { label: '纯直流 (0,0) → 全图平均灰', state: { view: '单频条纹与中心化', u: 0, v: 0, phase: 0, b: 150, center: '中心化' } },
    { label: '照片重建 · 仅留直流 D=0', state: { view: '照片低频→高频重建', d: 0 } },
    { label: '照片重建 · 只留低频 D=8（粗轮廓）', state: { view: '照片低频→高频重建', d: 8 } },
    { label: '照片重建 · 加入高频 D=36（细节还原）', state: { view: '照片低频→高频重建', d: 36 } },
  ],
  controls: [
    choice('view', '演示视图', '单频条纹与中心化|照片低频→高频重建'),
    range('u', '行频率 u', -9, 9, 3),
    range('v', '列频率 v', -9, 9, 5),
    range('phase', '初相位 φ', 0, 360, 0, 15, '°'),
    range('b', '平均亮度 B（直流）', 70, 185, 128),
    choice('center', '频谱排列', '中心化|原始排列'),
    range('d', '保留频率半径 D', 0, 91, 8),
  ],
  disabled: (s, k) =>
    s.view === '单频条纹与中心化' ? k === 'd' : ['u', 'v', 'phase', 'b', 'center'].includes(k),
  hit: { freq: freqHit },
  params: [
    { key: 'u', name: '行频率 u / 列频率 v', meaning: '沿向下(行)、向右(列)跨越整图 128 像素的周期数', effect: '绝对值越大，原点距 √(u²+v²) 越远，条纹越密', watch: '左图条纹间距与右图蓝色共轭频点距离' },
    { key: 'b', name: '平均亮度 B', meaning: '给所有像素叠加的常数亮度（直流分量）', effect: '只改变原点 F(0,0) 的幅值，不改变其他任何频率点', watch: '底部读数 F(0,0) 与左图整体明暗' },
    { key: 'center', name: '中心化 / 原始排列', meaning: '是否在 DFT 前乘 (−1)^(x+y) 把零频挪到中央', effect: '原始排列下亮点躲在四个角落，中心化后聚拢在正中', watch: '中图对数幅度谱亮点位置' },
    { key: 'd', name: '保留频率半径 D', meaning: '重建模式中只保留离中心 ≤ D 的频率成分', effect: 'D 从 0 增大：平均灰 → 模糊大轮廓 → 锐利发丝纹理', watch: '中图蓝圈大小与右图重建清晰度' },
  ],
  draw: (s) => {
    if (s.view === '照片低频→高频重建') {
      let a = getImage('摄影师'),
        f = fft2(a),
        h = transfer((d) => +(d <= s.d)),
        g = filtered(f, h),
        kept = sum(h),
        err = mse(a, g),
        sp = spec(f, true),
        rPx = (s.d * 220) / N;
      // Show red translucent veil outside radius d
      let maskOverlay =
        `<defs><mask id="m61"><rect x="20" y="3" width="220" height="220" fill="white"/><circle cx="130" cy="113" r="${rPx}" fill="black"/></mask></defs>` +
        `<rect x="20" y="3" width="220" height="220" fill="#dc2626" opacity="0.28" mask="url(#m61)"/>` +
        (rPx > 0 ? dotAt(130, 113, rPx, 'none', '#60a5fa', 1.8) : dotAt(130, 113, 3, '#60a5fa')) +
        pillTxt(130, 18, `蓝圈内保留 / 浅红区丢弃（D=${s.d}）`, '#1e3a8a', 11);
      rt(s).rec = { kept, pct: (100 * kept) / (N * N), avg: mean(g), err };
      return (
        row(
          photo('原始图像 f', a),
          photo('中心化频谱（红区被截断）', sp, maskOverlay, true),
          photo(`仅用 D ≤ ${s.d} 重建`, g),
        ) +
        note(
          `保留频点 <b>${kept}</b> / ${N * N}（${fix((100 * kept) / (N * N), 1)}%）`,
          `重建均灰 ${fix(mean(g), 1)}`,
          `均方误差 MSE = <b>${fix(err, 1)}</b>`,
        )
      );
    }
    let a = raster((x, y) => s.b + 68 * cos((TAU * (s.u * x + s.v * y)) / N + (s.phase * PI) / 180)),
      f = fft2(a),
      c = s.center === '中心化',
      q = spec(f, c),
      zoom = raster((x, y) => q[((x + (c ? 55 : 119)) % 128) * 128 + ((y + (c ? 55 : 119)) % 128)], 19);
    let pts =
      line(20, 113, 240, 113, '#475569', 0.9, '3 3') +
      line(130, 3, 130, 223, '#475569', 0.9, '3 3') +
      txt(232, 102, 'v', '#94a3b8', 13, 'end', serif, 'font-style="italic"') +
      txt(140, 215, 'u', '#94a3b8', 13, 'start', serif, 'font-style="italic"') +
      (s.u || s.v
        ? line(
            130 - (s.v * 220) / 19,
            113 - (s.u * 220) / 19,
            130 + (s.v * 220) / 19,
            113 + (s.u * 220) / 19,
            '#60a5fa',
            1.4,
            '4 3',
          )
        : '') +
      [1, -1]
        .map((k) => dotAt(130 + (k * s.v * 220) / 19, 113 + (k * s.u * 220) / 19, 6, 'none', '#60a5fa', 2))
        .join('') +
      txt(
        clamp(130 + (s.v * 220) / 19 + 24, 52, 214),
        clamp(113 + (s.u * 220) / 19 - 14, 18, 210),
        `(${s.u}, ${s.v})`,
        '#93c5fd',
        12,
        'middle',
        mono,
      );
    let jPos = ((N + s.u) % N) * N + ((N + s.v) % N),
      jNeg = ((N - s.u) % N) * N + ((N - s.v) % N);
    rt(s).ft = {
      dc: f[0][0] / (N * N),
      re: f[0][jPos] / (N * N),
      im: f[1][jPos] / (N * N),
      imNeg: f[1][jNeg] / (N * N),
      period: s.u || s.v ? N / hypot(s.u, s.v) : 0,
    };
    return (
      row(
        photo('空间域余弦条纹 · 128×128', a),
        photo(`对数幅度谱（${s.center}）`, q, '', true),
        photo('零频邻域（拖动蓝色频率点）', zoom, pts + zone('freq', 26, 9, 208, 208, 'grab'), true),
      ) +
      note(
        `共轭频点 ±(${s.u}, ${s.v})`,
        `条纹周期 <b>${s.u || s.v ? fix(N / hypot(s.u, s.v)) + ' px' : '无穷大（直流）'}</b>`,
        `原点直流 F(0,0) = <b>${fix(f[0][0] / N / N)}</b>`,
      )
    );
  },
  narrate: (s) => {
    if (s.view === '照片低频→高频重建') {
      let { kept, pct, avg, err } = rt(s).rec;
      if (s.d === 0)
        return `保留半径 D = <b>0</b>，仅剩中心 <b>1 个直流点 F(0,0)</b>，逆变换重建出均匀灰平面，每个像素均等于原图平均灰度 <b>${fix(avg, 1)}</b>。`;
      if (s.d <= 12)
        return `仅保留中心小半径（D = <b>${s.d}</b>，占全谱 <b>${fix(pct, 1)}%</b> 的 ${kept} 个低频点），人物与背景的主要轮廓已基本成型，而位于浅红丢弃区的高频边缘细节明显模糊（MSE = ${fix(err, 1)}）。`;
      return `半径增至 D = <b>${s.d}</b>（保留 ${kept} 个频点，占比 ${fix(pct, 1)}%），更多外围高频条纹参与叠加，边缘逐渐清晰，MSE 降至 <b>${fix(err, 1)}</b>。`;
    }
    let { dc, re, im, imNeg, period } = rt(s).ft;
    if (!s.u && !s.v)
      return `当前 (u, v) = <b>(0, 0)</b>，只有一个零频直流分量 → 空间域退化为灰度处处为 <b>${fix(dc)}</b> 的纯色平面，没有明暗起伏。`;
    return `频率坐标 (${s.u}, ${s.v}) 与其共轭点 (${-s.u}, ${-s.v}) 的复系数分别为 <b>${fix(re)} ${im < 0 ? '−' : '+'} ${fix(abs(im))}j</b> 与 <b>${fix(re)} ${imNeg < 0 ? '−' : '+'} ${fix(abs(imNeg))}j</b>（实部相等、虚部互为相反数，逆变换相加后虚部刚好抵消得实数灰度） → 在空间域合成出间距 <b>${fix(period)} 像素</b>、且与原点连线垂直的条纹。${s.center === '原始排列' ? '<span class="warn">注意中图：未中心化时，零频和这对低频点躲在四个角落里！</span>' : ''}`;
  },
  formula: tex`F(u,v)=\frac{1}{MN}\sum_{x=0}^{M-1}\sum_{y=0}^{N-1}f(x,y)e^{-j2\pi\left(\frac{ux}{M}+\frac{vy}{N}\right)},\qquad f(x,y)(-1)^{x+y}\iff F\!\left(u-\frac{M}{2},v-\frac{N}{2}\right)`,
  symbols: 'u、v 为行/列频率坐标；F(0,0) 为直流分量（全图平均灰度）；乘 (−1)^(x+y) 把频谱原点移至中心 (M/2, N/2)。',
  pitfalls: [
    '<b>频谱里的亮点不是画面里的星星或物体</b>：幅度谱的横纵坐标是频率 (u, v)，不是空间坐标 (x, y)——某处很亮，只说明图像里含有大量该方向、该密度的周期条纹成分。',
    '<b>只改变亮度 B 时，只有中心直流点 F(0,0) 会变</b>（前提是未发生 0/255 截断），其他频率分量保持不变。',
  ],
  check: [
    '对一幅 128×128 照片的所有像素同时加 20（且均未超过 255），中心化幅度谱上哪些点会发生变化？',
    '只有正中央的直流分量 F(0, 0) 增加 20，其余 16383 个交流频率点完全不变。因为整体加常数相当于只叠加了一个零频波。',
  ],
  related: ['7-1', '掌握了频谱含义后，看频域滤波如何用 6 步流程改造图像'],
});

// =========================================================================
// 6.2 幅度谱、相位谱与平移性质
// =========================================================================
function hybrid(f, g, mode, phaseError = 0) {
  let a = amp(f),
    r = rng(),
    jitter = seq(a.length, () => r() * 2 - 1),
    m = a.map((v) => (mode === '仅相位' ? +(v > 1e-7) : v));
  let p = raster((x, y, i) => {
    let j = ((N - x) % N) * N + ((N - y) % N);
    return (
      (mode === '仅幅度' ? 0 : Math.atan2(g[1][i], g[0][i])) +
      phaseError * PI * (j === i ? 0 : i < j ? jitter[i] : -jitter[j])
    );
  });
  return inverse([p.map((v, i) => m[i] * cos(v)), p.map((v, i) => m[i] * sin(v))]);
}

lesson('6-2', '幅度谱、相位谱与平移性质', {
  stars: 2,
  kind: 'observe',
  shared: true,
  hint: '共享图像 · 一键交换两幅图的相位谱，看看重建出的轮廓究竟跟着谁走',
  why: '二维傅里叶变换算出的是复数 F(u, v)，写成极坐标有「幅度谱 |F|」和「相位谱 φ」两半。平时教材上画得最多的总是幅度谱，很多人误以为图像内容都在幅度谱里——做一次「幅相交换」实验，这个误解立刻不攻自破。',
  principle: [
    {
      ul: [
        '<b>幅度谱 |F(u, v)| 管“能量强弱”</b>：记录每个频率余弦波的振幅有多大，但不知道这些波在空间里谁先谁后、在哪里对齐。',
        '<b>相位谱 φ(u, v) 管“位置与轮廓”</b>：决定无数条余弦波在空间什么位置波峰对齐形成尖锐边缘——因此<b>物体的主要轮廓和几何结构几乎全藏在相位谱里</b>！',
        '<b>平移性质</b>：把图像在空域做循环平移 (x₀, y₀)，每个余弦波的振幅不变、只需整体移相，因此<b>幅度谱完全不变，只有相位谱线性旋转</b>。',
      ],
    },
  ],
  guide:
    '上排是图 A 及其幅度谱、相位谱；下排是图 B 与两张重组结果——<b>下中图 = 图 A 的幅度 + 图 B 的相位</b>，<b>下右图 = 图 B 的幅度 + 图 A 的相位</b>。一眼看清轮廓到底认幅度还是认相位！',
  presets: [
    { label: '交换相位（看轮廓彻底跟相位走）', state: { b: '建筑', mode: '交换相位', noise: 0, offset: 0 } },
    { label: '仅相位重建（丢掉幅度仍见轮廓）', state: { b: '建筑', mode: '仅相位', noise: 0, offset: 0 } },
    { label: '仅幅度重建（丢掉相位只剩光斑）', state: { b: '建筑', mode: '仅幅度', noise: 0, offset: 0 } },
    { label: '循环右移 A 40px（幅度谱不变）', state: { b: '建筑', mode: '原样', noise: 0, offset: 40 } },
  ],
  controls: [
    choice('b', '对比图 B', pics.join('|'), '建筑'),
    choice('mode', '重建方式', '交换相位|原样|仅相位|仅幅度'),
    range('noise', '随机相位扰动', 0, 100, 0, 1, '%'),
    range('offset', '图 A 循环右移', 0, 127, 0, 1, ' px'),
  ],
  params: [
    { key: 'mode', name: '重建方式', meaning: '决定逆变换时怎样组合 A、B 的幅度谱与相位谱', effect: '交换相位后下中图长出 B 的轮廓、下右图长出 A 的轮廓', watch: '下排中间与右侧两幅重建图像的主体轮廓' },
    { key: 'noise', name: '相位扰动', meaning: '保持幅度谱 100% 不动，仅随机打乱相位角', effect: '扰动增大后波峰错位，清晰轮廓迅速化作雪花噪点', watch: '下排重建图的轮廓崩解程度' },
    { key: 'offset', name: '循环右移', meaning: '把图 A 向右循环平移指定像素', effect: '空域画面明显移动，但上中图 A 的幅度谱纹丝不动', watch: '底部读数「A 幅度谱最大变化 ≈ 0」' },
  ],
  draw: (s) => {
    let original = getImage(),
      a = raster((x, y) => original[x * N + ((y - s.offset + N) % N)]),
      b = imgs[s.b],
      f = fft2(a),
      g = fft2(b),
      swap = s.mode === '交换相位',
      da = amp(fft2(original)),
      db = amp(f),
      ampDiff = max(...da.map((x, i) => abs(x - db[i]))) / (N * N);
    rt(s).ap = { ampDiff, nameA: source || '摄影师' };
    const reconstruct = (u, v) => norm(hybrid(u, swap ? v : u, s.mode, s.noise / 100));
    const phaseImg = (u) => shift(u[0].map((v, i) => 127.5 + (127.5 * Math.atan2(u[1][i], v)) / PI));
    return (
      row(photo('图 A · ' + rt(s).ap.nameA, a), photo('A · 对数幅度谱 |F(u,v)|', spec(f)), photo('A · 相位谱 φ(u,v)', phaseImg(f))) +
      row(
        photo('图 B · ' + s.b, b),
        photo(swap ? '幅度 A + 相位 B' : `重建 A（${s.mode}）`, reconstruct(f, g)),
        photo(swap ? '幅度 B + 相位 A' : `重建 B（${s.mode}）`, reconstruct(g, f)),
      ) +
      note(`图 A 循环右移 ${s.offset} px`, `A 幅度谱最大变化 = <b>${ampDiff.toExponential(2)}</b>（浮点误差内为 0）`)
    );
  },
  narrate: (s) => {
    let { ampDiff, nameA } = rt(s).ap;
    if (s.offset > 0)
      return `图 A 向右循环平移了 <b>${s.offset} 像素</b>，但幅度谱变化仅为 <b>${ampDiff.toExponential(2)}</b>（理论值为 0），符合<b>二维傅里叶平移性质</b>：空域循环平移只改变相位谱，不改变幅度谱。`;
    if (s.mode === '交换相位')
      return `<span class="ok">幅相交换现象：</span>下中图使用「${nameA}」的幅度谱与「${s.b}」的相位谱，重建结果呈现出<b>「${s.b}」的主要轮廓</b>；下右图则呈现「${nameA}」的轮廓。这说明图像的空间轮廓与边缘位置主要由相位谱承载。`;
    if (s.mode === '仅相位')
      return `将所有频率幅度统一设为 1、仅保留真实相位谱后，尽管灰度反差失真，物体的主要边缘轮廓依然可以辨认。`;
    if (s.mode === '仅幅度')
      return `<span class="warn">将所有相位清零、仅保留幅度谱</span>：各余弦波在原点处同相叠加，画面变为对称光斑，原始物体的轮廓结构完全丢失。`;
    return s.noise > 0
      ? `保持幅度谱不变、仅对相位施加 <b>${s.noise}%</b> 随机扰动后，原本在边缘处同相叠加的波峰相互错位，图像结构逐渐瓦解。`
      : `当前为原样完整重建。可点击上方「交换相位」或「仅相位 / 仅幅度」预设，对比幅度谱与相位谱的不同作用。`;
  },
  formula: tex`F(u,v)=|F(u,v)|e^{j\phi(u,v)},\qquad f(x-x_0,y-y_0)\iff F(u,v)\,e^{-j2\pi\left(\frac{ux_0}{M}+\frac{vy_0}{N}\right)}`,
  symbols: '|F(u,v)| 为幅度谱，φ(u,v) 为相位谱；平移只给 F 乘以模长为 1 的复指数相移因子，故幅度谱不变。',
  pitfalls: ['<b>平移不变的严格前提是“循环平移”</b>：如果把照片右移后在左侧补上一条黑边，图像内容发生了改变，黑边会引入新的垂直边缘频率，幅度谱就会变化。'],
});

// =========================================================================
// 6.3 卷积定理：空域与频域的桥梁（保留并加强！）
// =========================================================================
let convCache;
function cachedConv(a, k) {
  let key = revision + ':' + k.join(',');
  if (convCache?.key === key) return convCache;
  let f = fft2(a),
    h = fft2(kernelImage(k)),
    out = convolve(a, k),
    prod = mul(f, h),
    b = inverse(prod),
    diff = max(...out.map((v, i) => abs(v - b[i])));
  convCache = { key, f, h, out, b, diff };
  return convCache;
}

lesson('6-3', '卷积定理：连通空域与频域的桥梁', {
  stars: 2,
  kind: 'compute',
  shared: true,
  hint: '共享图像 · 切换平滑/锐化/微分模板，看空域核如何对应频域低通或高通传递函数',
  why: '第 3 章我们在空域用 3×3 小模板滑来滑去，第 7 章我们要在频域用圆盘乘以频谱——这两种截然不同的操作凭什么能互相对应（平滑 ↔ 低通、锐化 ↔ 高通）？桥梁正是「卷积定理」。不懂卷积定理，后面的频域滤波就只能死记硬背。',
  principle: [
    '<b>卷积定理</b>指出：<b>空间域的卷积（f ∗ h）严格等价于频率域的逐点相乘（F · H）</b>，反之亦然。',
    {
      ol: [
        '<b>上排（空域路径）</b>：直接拿 3×3 卷积核 h 在原图 f 上做二维滑动卷积，得结果 g₁ = f ∗ h。',
        '<b>下排（频域路径）</b>：把图像 f 和补零到同尺寸的核 h 各自做 FFT 得 F(u,v) 与传递函数 H(u,v)，在频域逐点复数相乘 F·H，再做逆变换得 g₂ = ℱ⁻¹{F·H}。',
        '<b>观察 |H(u,v)| 的频率特性</b>：均值、高斯核变换到频域后<b>中间亮、四周暗（低通特性）</b>；拉普拉斯核变换到频域后<b>中间黑、四周亮（高通特性）</b>——这就是「频域低通对应空域平滑、频域高通对应空域锐化」的数学依据。',
      ],
    },
  ],
  guide:
    '<b>上排</b>走空域卷积，<b>下排</b>走频域相乘再逆变换；重点盯着<b>下排中图「传递函数 |H(u,v)|」</b>（中心是低频、外围是高频）以及右上与右下两张输出图的绝对差（始终约 10⁻¹³，证明两条路完全等价！）。点击上中图任意核元素还能亲自改系数。',
  presets: [
    { label: '高斯核 → 频域中心亮（天然低通）', state: { kernel: '高斯', k: kernels['高斯'].slice(), coef: 0.25, i: 4, view: '直接截断' } },
    { label: '拉普拉斯核 → 频域四周亮（天然高通）', state: { kernel: '拉普拉斯', k: kernels['拉普拉斯'].slice(), coef: -4, i: 4, view: '零值为灰' } },
    { label: 'Sobel 核 → 定向带通滤波', state: { kernel: 'Sobel', k: kernels['Sobel'].slice(), coef: 0, i: 4, view: '零值为灰' } },
    { label: '锐化核 → 保留中心且抬高外围', state: { kernel: '锐化', k: kernels['锐化'].slice(), coef: 5, i: 4, view: '直接截断' } },
  ],
  controls: [
    choice('kernel', '空域预设核 h', '高斯|均值|拉普拉斯|Sobel|锐化'),
    range('coef', '修改选中核系数', -4, 5, 0.25, 0.0625),
    choice('view', '输出显示标定', '直接截断|零值为灰|取绝对值'),
  ],
  init: { k: kernels['高斯'].slice(), i: 4, x: 64, y: 64 },
  change: (s, key) => {
    if (key === 'kernel') {
      s.k = kernels[s.kernel].slice();
      s.coef = s.k[s.i];
      s.view = ['拉普拉斯', 'Sobel'].includes(s.kernel) ? '零值为灰' : '直接截断';
    } else if (key === 'coef') s.k[s.i] = s.coef;
  },
  hit: {
    pixel: pixHit,
    coef: (s, x, y) => {
      s.i = floor(y * 2.999) * 3 + floor(x * 2.999);
      s.coef = s.k[s.i];
    },
  },
  params: [
    { key: 'kernel', name: '预设空域核 h', meaning: '选择第 3 章学过的经典 3×3 空间模板', effect: '同时计算空域卷积与该核对应的频域传递函数 |H(u,v)|', watch: '下排中图 |H(u,v)| 是中心亮（低通）还是外围亮（高通）' },
    { key: 'view', name: '显示标定', meaning: '处理拉普拉斯、Sobel 产生的负数值以便肉眼观察', effect: '「零值为灰」把 0 放中灰 128，清晰呈现正负双侧边缘', watch: '右上与右下两幅输出图' },
  ],
  draw: (s) => {
    let a = getImage(),
      { f, h, out, b, diff } = cachedConv(a, s.k),
      j = s.x * N + s.y,
      peak = max(1, ...out.map(abs));
    rt(s).ct = { v1: out[j], v2: b[j], diff, hSum: sum(s.k), dcH: amp(h)[0] };
    let disp = (arr) =>
      s.view === '零值为灰'
        ? arr.map((v) => clamp(128 + (127 * v) / peak))
        : s.view === '取绝对值'
          ? arr.map((v) => clamp((255 * abs(v)) / peak))
          : arr.map((v) => clamp(v));
    return (
      row(
        photo('空域输入 f', a, markPixel(s)),
        panel(
          '空域卷积核 h（点击改系数）',
          matrix(s.k, 3, 19, 5, 74, (i) => i === s.i, (v) => fix(v, 3)) + zone('coef', 19, 5, 222, 222, 'pointer'),
          260,
          228,
        ),
        photo('空域路径：f ∗ h', disp(out), markPixel(s)),
      ) +
      row(
        photo('图像频谱 |F(u,v)|', spec(f)),
        photo('核的传递函数 |H(u,v)|', spec(h)),
        photo('频域路径：ℱ⁻¹{F · H}', disp(b), markPixel(s)),
      ) +
      note(
        `位置 (${s.x},${s.y})：空域 ${fix(out[j], 4)} vs 频域 ${fix(b[j], 4)}`,
        `全图最大绝对误差 <b>${diff.toExponential(2)}</b>`,
        `核系数和 = H(0,0) = <b>${fix(sum(s.k), 3)}</b>`,
      )
    );
  },
  narrate: (s) => {
    let { diff, hSum } = rt(s).ct;
    let role =
      s.kernel === '高斯' || s.kernel === '均值'
        ? `看下中图 |H(u,v)|：<b>正中央低频区最亮、外围高频区变暗</b> → 说明这个空域平滑核在频域就是一个<b>低通滤波器</b>！`
        : s.kernel === '拉普拉斯'
          ? `看下中图 |H(u,v)|：<b>正中央零频处是纯黑（H(0,0)=0）、越往外围高频越亮</b> → 说明拉普拉斯核在频域是一个典型的<b>高通滤波器</b>！`
          : s.kernel === '锐化'
            ? `看下中图 |H(u,v)|：中心直流为 1（保留背景）而外围高频亮度更高 → 这正是第 7.4 节「高频加强滤波」在空域的对应物！`
            : `看下中图 |H(u,v)|：上下方向出现两片亮瓣，横向中轴变暗 → Sobel 核沿垂直方向突出高频边缘、沿水平方向顺带平滑。`;
    return `${role}<br>上排空域卷积与下排频域逐点相乘逆变换，全图 16,384 个像素的最大误差仅 <b>${diff.toExponential(2)}</b>（浮点舍入误差），且模板系数和 <b>${fix(hSum, 3)}</b> 恰好等于频域直流增益 H(0,0)。`;
  },
  formula: tex`f(x,y)*h(x,y)\iff F(u,v)\cdot H(u,v),\qquad f(x,y)\cdot h(x,y)\iff F(u,v)*H(u,v)`,
  symbols: '∗ 表示二维周期卷积，· 表示频域同坐标逐点复数相乘；H(0,0) 等于空域模板所有系数之和。',
  pitfalls: [
    '<b>边界条件要统一</b>：频域相乘天然对应「周期卷积（越界绕回对侧）」，若空域直接用补零卷积，图像最外圈 1 像素结果会与频域相乘略有出入；工程中频域滤波常先对图像补零扩大尺寸避免环绕干扰。',
  ],
  related: ['7-1', '有了卷积定理这座桥，下一章正式进入频率域图像增强'],
});

// =========================================================================
// 6.4 二维频谱的旋转性质与尺度变换（修正 Bug #2 线性主瓣测宽 + Bug #4 旋转性质命名）
// =========================================================================
lesson('6-4', '二维频谱的旋转性质与尺度变换', {
  stars: 2,
  kind: 'observe',
  hint: '先旋转角度观察同步转向；再只调横向宽度 a，看右侧线性主瓣宽度如何严格反比收缩',
  why: '面对一张布满斜向纹理或细长物体的图像，它的频谱亮带为什么总是朝某个特定方向伸展？为什么细线条的频谱特别宽、粗色块的频谱反而挤在中间？掌握「旋转性质」和「尺度变换（空宽频窄）」，就能一眼从频谱反推空间几何形态。',
  principle: [
    {
      ul: [
        '<b>旋转性质（同步旋转）</b>：空域图像绕中心旋转角度 θ₀，其中心化幅度谱绕原点<b>同步旋转完全相同的角度 θ₀</b>。（注意称「旋转性质」而非「旋转不变性」，频谱本身跟着转，不同于 LBP 旋转不变特征值不变。）',
        '<b>主亮带垂直于物体长轴</b>：一块竖直细长矩形，沿纵向（长边）灰度变化很慢、频谱极窄；沿横向（短边）灰度骤变剧烈、包含大量高频、频谱极宽——因此频谱中最亮的主带总是<b>垂直于细长物体的长轴</b>！',
        '<b>尺度变换（空宽频窄）</b>：空域沿横向拉宽至 a 像素，频谱沿横向的主瓣（中心到两侧第一零点的宽度 2N/a）成反比收缩为 1/a。这正是第 7 章低通滤波器「频域越窄 ↔ 空域冲激响应越宽」的数学同源！',
      ],
    },
  ],
  guide:
    '<b>左图</b>是空域图形（橙虚线为纵轴，蓝虚线为横轴），<b>中图</b>是中心化对数幅度谱（两条辅助轴同步旋转 θ₀），<b>右图</b>画出<b>水平中心线（u=0）的线性归一化幅度谱</b>（未取对数，消除旁瓣干扰），并用浅蓝阴影精确标出中心主瓣两侧<b>第一极小值（第一零点）之间的实测主瓣宽度</b>！',
  presets: [
    { label: '细窄矩形（宽 8px → 主瓣极宽 32 格）', state: { shape: '实心矩形', angle: 0, w: 8, h: 40 } },
    { label: '中等矩形（宽 16px → 主瓣缩半至 16 格）', state: { shape: '实心矩形', angle: 0, w: 16, h: 40 } },
    { label: '宽大矩形（宽 32px → 主瓣极窄 8 格）', state: { shape: '实心矩形', angle: 0, w: 32, h: 40 } },
    { label: '旋转 35°（看频谱主带同步旋转 35°）', state: { shape: '实心矩形', angle: 35, w: 10, h: 44 } },
  ],
  controls: [
    choice('shape', '空域形状', '实心矩形|双条纹|十字架'),
    range('angle', '旋转角度 θ₀', 0, 180, 0, 5, '°'),
    range('w', '横向宽度 a (px)', 6, 48, 8, 2),
    range('h', '纵向高度 b (px)', 6, 48, 40, 2),
  ],
  params: [
    { key: 'angle', name: '旋转角度 θ₀', meaning: '绕图像中心顺时针旋转空域物体', effect: '频谱主亮带随之同步旋转严格相同的 θ₀ 度', watch: '左图与中图两条彩色虚轴的一致偏转' },
    { key: 'w', name: '横向宽度 a', meaning: '空域矩形沿水平方向的精确像素宽度', effect: 'a 翻倍时，右图线性频谱主瓣宽度精确缩为一半（2N / a）', watch: '右图浅蓝阴影「主瓣第一零点间距」的收缩' },
    { key: 'h', name: '纵向高度 b', meaning: '空域矩形沿垂直方向的精确像素高度', effect: '改变中图频谱沿垂直方向的宽窄（b 越大纵向频谱越窄）', watch: '中图竖直亮带的粗细变化' },
  ],
  draw: (s) => {
    let img = rotShape(s.shape, s.angle, s.w, s.h),
      f = fft2(img),
      sp = spec(f),
      linCentered = shift(amp(f)),
      dc = linCentered[64 * N + 64] || 1;
    // Extract exact central horizontal linear amplitude slice (v = -32..+32)
    let linSlice = seq(65, (i) => linCentered[64 * N + 32 + i] / dc),
      lobe = measureMainLobe(linSlice, 32),
      isRectAligned = s.shape === '实心矩形' && s.angle % 180 === 0,
      theo = (2 * N) / s.w;
    // Exact foreground pixel count at center row applies cleanly to aligned solid rectangle
    let actualW = isRectAligned ? seq(N, (j) => +(img[64 * N + j] > 100)).reduce((a, b) => a + b, 0) : s.w;
    rt(s).sc = { lobeW: lobe.width, half: lobe.half, theo, actualW, isRectAligned };

    let th = (s.angle * PI) / 180,
      lx = 92 * sin(th),
      ly = 92 * cos(th),
      axisLine =
        line(130 - lx, 113 - ly, 130 + lx, 113 + ly, '#f59e0b', 1.2, '3 3') +
        line(130 - ly, 113 + lx, 130 + ly, 113 - lx, '#60a5fa', 1.3, '4 3');
    return (
      row(
        photo(`空域 · ${s.shape}（θ=${s.angle}°，${isRectAligned ? `宽 ${actualW}` : `参数 a=${s.w}`} px）`, img, axisLine),
        photo(`中心化对数幅度谱（同步转 ${s.angle}°）`, sp, axisLine, true),
        panel(
          '水平线性幅度谱 |F(0,v)|（蓝带=中心主瓣）',
          plot([[linSlice, blue]], {
            h: 224,
            hig: 1,
            ticks: [
              [0, -32],
              [32, 0],
              [64, 32],
            ],
            bands: s.angle === 0 ? [[32 - lobe.half, 32 + lobe.half, '#dbeafe', '', blue]] : [],
            vlines: s.angle === 0 ? [[32 - lobe.half, red, '', '3 3'], [32 + lobe.half, red, '', '3 3']] : [],
          }) + (s.angle === 0 ? pillTxt(282, 24, `主瓣宽 ${lobe.width} 格`, blue, 11.5, 'end', mono) : ''),
          300,
          228,
        ),
      ) +
      note(
        isRectAligned ? `矩形实测宽 <b>${actualW} px</b> × 高 ${s.h} px` : `${s.shape} 参数 a = <b>${s.w} px</b>，b = ${s.h} px`,
        `旋转角 <b>${s.angle}°</b>（频谱同步旋转）`,
        s.angle === 0
          ? isRectAligned
            ? `线性主瓣实测宽 <b>${lobe.width} 格</b>（矩形理论第一零点间距 2N/a = ${fix(theo, 1)} 格）`
            : `线性主瓣实测宽 <b>${lobe.width} 格</b>（非单矩形，不套用矩形 2N/a 公式）`
          : '将 θ₀ 调回 0° 可测量水平中心线主瓣宽度',
      )
    );
  },
  narrate: (s) => {
    let { lobeW, theo, actualW, isRectAligned } = rt(s).sc;
    if (s.angle !== 0)
      return `空域图形绕中心旋转了 <b>${s.angle}°</b>，中图中心化频谱严格同步旋转 <b>${s.angle}°</b>（细长物体的频谱主亮带始终垂直于物体长轴），这体现了二维傅里叶变换的<b>旋转性质</b>。`;
    if (isRectAligned)
      return `<b>观察空间尺度与频谱宽度的反比关系：</b>当前实心矩形的精确像素宽度为 <b>a = ${actualW} px</b>，右图水平线性幅度谱中心主瓣两侧第一零点实测间距为 <b>${lobeW} 频率格</b>，与实心矩形的理论公式 2N/a = 2×128/${actualW} = ${fix(theo, 1)} 格一致。将宽度 a 依次设为 8、16、32，主瓣宽度按反比由 <b>32 → 16 → 8 格</b>收窄。`;
    if (s.shape === '双条纹')
      return `当前图形为<b>双条纹</b>（参数跨度 a = ${s.w} px），水平线性主瓣实测宽 <b>${lobeW} 格</b>。双条纹由两个间隔平行的窄条构成，在频域相当于单条 sinc 包络再乘以双缝余弦干涉因子，因此第一零点出现得更早、主瓣比同跨度实心矩形更窄，不能直接套用单矩形的 2N/a 公式。`;
    return `当前图形为<b>十字架</b>（参数 a = ${s.w} px），水平线性主瓣实测宽 <b>${lobeW} 格</b>。十字架是横条与竖条的几何叠加，水平中心频谱叠加了横条的窄 sinc 与竖条的宽 sinc 基底，因此中心主瓣形态和第一极小值位置与单一实心矩形不同，不能直接套用 2N/a 公式。`;
  },
  formula: tex`f(ax,by)\iff\frac{1}{|ab|}F\!\left(\frac{u}{a},\frac{v}{b}\right),\qquad f(r,\theta+\theta_0)\iff F(\omega,\varphi+\theta_0)`,
  symbols: 'a、b 为空间尺度因子（空域放大 a 倍对应频域压窄 1/a 倍）；θ₀ 为旋转角。',
  pitfalls: [
    '<b>区分「旋转性质」与「旋转不变性」</b>：傅里叶变换满足的是旋转等变（空域转多少、频谱同步转多少）；只有对频谱做进一步极坐标积分或像 LBP 那样取最小移位码，才得到旋转不变特征。',
    '<b>为什么测主瓣不能用对数谱</b>：对数 log(1+|F|) 会把微弱的旁瓣大幅抬高，掩盖真实的第一零点位置；必须在线性幅度谱上直接找主瓣两侧的第一极小值。',
  ],
  related: ['7-2', '把「空宽频窄」反过来用：频域低通滤波器越窄，空域越宽越模糊！'],
});
