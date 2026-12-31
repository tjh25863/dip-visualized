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
      repeat(n + 1, (j) => (j % 2 ? '' : path([far[j], near[j]], j === n / 2 ? blue : '#65758b', j === n / 2 ? 1.6 : 0.6)));
  }
  g += path(
    seq(n + 1, (j) => pt(1, j / n)),
    ink,
    1.1,
  );
  return { g, freqGraph };
}
const freqHit = (s, x, y) => {
  s.u = round((y - 0.5) * 18);
  s.v = round((x - 0.5) * 18);
};

lesson('0-1', '一对频率点与它们生成的二维余弦条纹', {
  hint: '拖动左图蓝点，观察右侧波面与底部灰度条纹的疏密和方向变化',
  params: [
    { key: 'u', name: '行频率 u', meaning: '沿竖直方向的周期数', effect: '绝对值越大，上下方向变化越快', watch: '蓝点纵坐标与波面疏密' },
    { key: 'v', name: '列频率 v', meaning: '沿水平方向的周期数', effect: '绝对值越大，左右方向变化越快', watch: '蓝点横坐标与波面疏密' },
    {
      key: 'phase',
      name: '初相位 φ',
      meaning: '余弦波在原点的起始相位角',
      effect: '非零频率时平移条纹位置，不改变条纹间距',
      watch: '波峰与亮条纹位置',
    },
  ],
  controls: [range('u', '行频率 u', -9, 9, -2), range('v', '列频率 v', -9, 9, 3), range('phase', '初相位 φ', 0, 360, 20, 1, '°')],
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
          ? `行方向 ${abs(s.u)} 周，列方向 ${abs(s.v)} 周，条纹间距约 <b>${fix(128 / hypot(s.u, s.v), 1)} 像素</b>`
          : '两点在原点 (0, 0) 重合，为零频直流分量，全图灰度均匀',
      )
    );
  },
});

// =========================================================================
// 6.1 二维傅里叶变换与频谱
// =========================================================================
lesson('6-1', '二维傅里叶变换与频谱', {
  stars: 3,
  kind: 'compute',
  hideDisabled: true,
  shared: true,
  hint: '拖动右图频率点，或切到照片重建调节保留半径',
  why: '一幅照片能拆成许多组明暗条纹。傅里叶变换告诉我们，每组条纹有多密、朝哪个方向、强度有多大，以及从哪里开始。先只看一组条纹和它在频谱上的一对亮点。',
  principle: [
    '实图像的傅里叶变换满足共轭对称性 F(u, v) = F*(−u, −v)，幅度谱关于原点对称，因此单频余弦条纹在频谱上表现为一对对称亮点。',
    '变换前将图像乘以 (−1)^(x+y) 可把零频原点平移到频谱中心 (M/2, N/2)。中心附近代表变化缓慢的低频，远离中心代表边缘与细节等高频；频点连线方向垂直于空间条纹走向。',
    '二维 DFT 具有可分离性与周期性：可先逐行做一维变换、再逐列做一维变换，且频谱分别以 M 和 N 为周期重复。',
  ],
  guide:
    '依次选水平和竖直条纹，比较蓝点连线与条纹的方向。把蓝点拖得离中心更远，再看相邻亮条纹的间距。最后比较照片重建半径 0、8、36，看看哪些细节最晚出现。',
  presets: [
    { label: '斜条纹中心化', state: { view: '单频条纹与中心化', u: 3, v: 5, phase: 0, b: 128, center: '中心化' } },
    { label: '水平条纹 (4, 0)', state: { view: '单频条纹与中心化', u: 4, v: 0, phase: 0, b: 128, center: '中心化' } },
    { label: '竖直条纹 (0, 4)', state: { view: '单频条纹与中心化', u: 0, v: 4, phase: 0, b: 128, center: '中心化' } },
    { label: '未中心化（四角）', state: { view: '单频条纹与中心化', u: 3, v: 5, phase: 0, b: 128, center: '原始排列' } },
    { label: '纯直流 (0, 0)', state: { view: '单频条纹与中心化', u: 0, v: 0, phase: 0, b: 150, center: '中心化' } },
    { label: '照片重建 D=0', state: { view: '照片低频→高频重建', d: 0 } },
    { label: '照片重建 D=8', state: { view: '照片低频→高频重建', d: 8 } },
    { label: '照片重建 D=36', state: { view: '照片低频→高频重建', d: 36 } },
  ],
  controls: [
    choice('view', '演示视图', '单频条纹与中心化|照片低频→高频重建'),
    range('u', '行频率 u', -9, 9, 3),
    range('v', '列频率 v', -9, 9, 5),
    range('phase', '初相位 φ', 0, 360, 0, 15, '°'),
    range('b', '亮度偏置 B', 70, 185, 128),
    choice('center', '频谱排列', '中心化|原始排列'),
    range('d', '保留频率半径 D', 0, 91, 8),
  ],
  disabled: (s, k) => (s.view === '单频条纹与中心化' ? k === 'd' : ['u', 'v', 'phase', 'b', 'center'].includes(k)),
  hit: { freq: freqHit },
  params: [
    {
      key: 'view',
      name: '演示视图',
      meaning: '选择单频余弦条纹或真实照片的频域重建',
      effect: '分别观察单频共轭点与多频合成效果',
      watch: '三幅并排图示',
    },
    {
      key: 'u',
      name: '行频率 u',
      meaning: '由上到下跨越 128 行的有符号周期数',
      effect: '绝对值越大，条纹越密',
      watch: '左图条纹与右图频点纵坐标',
    },
    {
      key: 'v',
      name: '列频率 v',
      meaning: '由左到右跨越 128 列的有符号周期数',
      effect: '绝对值越大，条纹越密',
      watch: '左图条纹与右图频点横坐标',
    },
    { key: 'phase', name: '初相位 φ', meaning: '余弦波起始相位角', effect: '平移条纹而不改变幅度谱亮点位置', watch: '左图亮条纹位置' },
    {
      key: 'b',
      name: '亮度偏置 B',
      meaning: '加到所有像素上的常数。条纹频率非零时等于平均灰度',
      effect: '仅改变中心直流点 F(0, 0)，不影响交流分量',
      watch: '底部 F(0, 0) 读数与左图亮度',
    },
    {
      key: 'center',
      name: '频谱排列',
      meaning: '是否乘 (−1)^(x+y) 把零频移至中心',
      effect: '原始排列下低频位于四角，中心化后聚拢于中央',
      watch: '中图幅度谱亮点位置',
    },
    {
      key: 'd',
      name: '保留半径 D',
      meaning: '重建模式中保留离中心距离 ≤ D 的频点',
      effect: '半径增大依次恢复平均灰度、大轮廓与清晰细节',
      watch: '中图蓝圈与右图清晰度',
    },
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
      let maskOverlay =
        `<defs><mask id="m61"><rect x="20" y="3" width="220" height="220" fill="white"/><circle cx="130" cy="113" r="${rPx}" fill="black"/></mask></defs>` +
        `<rect x="20" y="3" width="220" height="220" fill="#dc2626" opacity="0.26" mask="url(#m61)"/>` +
        (rPx > 0 ? dotAt(130, 113, rPx, 'none', '#60a5fa', 1.8) : dotAt(130, 113, 3, '#60a5fa')) +
        tagPill(130, 17, `蓝圈内保留 D ≤ ${s.d}`, ink, '#ffffffeb', '#cbd5e1', 10.5);
      rt(s).rec = { kept, pct: (100 * kept) / (N * N), avg: mean(g), err };
      return (
        row(photo('原始图像 f', a), photo('中心化频谱（红区截断）', sp, maskOverlay, true), photo(`仅用 D ≤ ${s.d} 重建`, g)) +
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
        ? line(130 - (s.v * 220) / 19, 113 - (s.u * 220) / 19, 130 + (s.v * 220) / 19, 113 + (s.u * 220) / 19, '#60a5fa', 1.4, '4 3')
        : '') +
      [1, -1].map((k) => dotAt(130 + (k * s.v * 220) / 19, 113 + (k * s.u * 220) / 19, 6, 'none', '#60a5fa', 2)).join('') +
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
        photo('零频邻域（拖动蓝色频点）', zoom, pts + zone('freq', 26, 9, 208, 208, 'grab'), true),
      ) +
      note(
        s.u || s.v ? `共轭频点 ±(${s.u}, ${s.v})` : '零频点 (0, 0)',
        `条纹周期 <b>${s.u || s.v ? fix(N / hypot(s.u, s.v)) + ' px' : '无穷大（直流）'}</b>`,
        `原点直流 F(0, 0) = <b>${fix(f[0][0] / N / N)}</b>`,
      )
    );
  },
  narrate: (s) => {
    if (s.view === '照片低频→高频重建') {
      let { kept, pct, avg, err } = rt(s).rec;
      if (s.d === 0) return `保留半径 D = 0，只剩中心 1 个直流分量 F(0, 0)，逆变换得到灰度处处为原图均值 <b>${fix(avg, 1)}</b> 的均匀平面。`;
      if (s.d <= 12)
        return `保留半径 D = <b>${s.d}</b>（仅占全谱 ${fix(pct, 1)}% 的 ${kept} 个低频点），主体大致轮廓已经出现，而被遮蔽的外围高频决定了锐利边缘，目前 MSE = ${fix(err, 1)}。`;
      return `半径增大到 D = <b>${s.d}</b>（保留 ${kept} 个频点，占比 ${fix(pct, 1)}%），更多高频细节加入叠加，MSE 降至 <b>${fix(err, 1)}</b>。`;
    }
    let { dc, period } = rt(s).ft;
    if (!s.u && !s.v) return `当前 (u, v) = (0, 0)，全图仅含零频直流分量，空间域为灰度恒等于 <b>${fix(dc)}</b> 的均匀平面。`;
    const orientation = !s.v
      ? '蓝点连线沿竖直方向，灰度从上到下起伏，亮条纹是水平的。'
      : !s.u
        ? '蓝点连线沿水平方向，灰度从左到右起伏，亮条纹是竖直的。'
        : '沿蓝点连线的方向，灰度变化最快。条纹与这条连线垂直。';
    return (
      orientation +
      `频率半径 √(${s.u ** 2} + ${s.v ** 2}) ≈ ${fix(hypot(s.u, s.v))}，所以两条亮纹的垂直间距约为 <b>${fix(period)} 像素</b>。${s.center === '原始排列' ? '原始排列的零频在左上角，低频分布在四角附近。' : ''}`
    );
  },
  calcDetail: (s) => {
    if (s.view === '照片低频→高频重建') {
      const { avg, kept, pct } = rt(s).rec;
      return `保留 ${kept} / ${N * N} 个系数（${fix(pct, 2)}%），其余置零后做逆变换。原点一直保留，所以重建图的平均灰度仍为 ${fix(avg, 2)}。`;
    }
    const { dc, re, im, imNeg } = rt(s).ft;
    if (!s.u && !s.v) return `两个频点重合在原点。每个像素的灰度都是 ${s.b} + 68 × cos(${s.phase}°) = ${fix(dc)}。`;
    return `频点 (${s.u}, ${s.v}) 与共轭点 (${-s.u}, ${-s.v}) 的复系数分别为 <b>${fix(re)} ${fix(im) < 0 ? '−' : '+'} ${fix(abs(im))}j</b> 与 <b>${fix(re)} ${fix(imNeg) < 0 ? '−' : '+'} ${fix(abs(imNeg))}j</b>，实部相等、虚部相反，两者合成振幅为 68 的余弦条纹，再加上平均灰度 ${fix(dc)} 就得到左图。`;
  },
  formula: tex`F(u,v)=\frac{1}{MN}\sum_{x=0}^{M-1}\sum_{y=0}^{N-1}f(x,y)e^{-j2\pi\left(\frac{ux}{M}+\frac{vy}{N}\right)},\qquad f(x,y)(-1)^{x+y}\iff F\!\left(u-\frac{M}{2},v-\frac{N}{2}\right)`,
  symbols: 'u、v 为行、列频率坐标；F(0, 0) 为直流分量（全图平均灰度）；空域乘 (−1)^(x+y) 将频谱原点移至中心 (M/2, N/2)。',
  pitfalls: [
    '幅度谱的坐标表示空间频率 (u, v) 而非像素位置 (x, y)：某点很亮只说明图像中含有该方向和密度的周期成分，不对应画面的该位置。',
    '给所有像素同时加减常数（未截断时），只有原点直流分量 F(0, 0) 发生变化，其余频率点不受影响。',
  ],
  check: [
    '把一幅 128 × 128 照片所有像素的灰度同时加 20（均未超过 255），中心化幅度谱中哪些点会变化？',
    '只有正中央的直流分量 F(0, 0) 增加 20，其余交流频点不变。',
  ],
  related: ['7-1', '频域滤波的六个步骤'],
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
    return (mode === '仅幅度' ? 0 : Math.atan2(g[1][i], g[0][i])) + phaseError * PI * (j === i ? 0 : i < j ? jitter[i] : -jitter[j]);
  });
  return inverse([p.map((v, i) => m[i] * cos(v)), p.map((v, i) => m[i] * sin(v))]);
}

lesson('6-2', '幅度谱、相位谱与平移性质', {
  stars: 2,
  kind: 'observe',
  shared: true,
  hint: '切换重建方式，或拖动循环右移滑块',
  why: '复数频谱可写成幅度谱与相位谱的极坐标形式：幅度决定各频率波的强弱，相位决定它们在空间中的对齐位置。',
  principle: [
    '图像发生空间循环平移时，频谱仅乘以模长为 1 的复指数因子，因此<b>空域平移只改变相位谱，不改变幅度谱</b>。',
    '交换两幅图的相位谱再做逆变换，重建出的物体轮廓总是跟随相位谱的来源图，说明空间几何结构主要由相位信息承载。',
  ],
  guide: '先选「交换相位」比较下排两幅重建图的轮廓归属，再拖动循环右移滑块核对图 A 幅度谱的最大变化量。',
  presets: [
    { label: '交换相位', state: { b: '建筑', mode: '交换相位', noise: 0, offset: 0 } },
    { label: '仅相位重建', state: { b: '建筑', mode: '仅相位', noise: 0, offset: 0 } },
    { label: '仅幅度重建', state: { b: '建筑', mode: '仅幅度', noise: 0, offset: 0 } },
    { label: '循环右移 40px', state: { b: '建筑', mode: '原样', noise: 0, offset: 40 } },
  ],
  controls: [
    choice('b', '对比图 B', pics.join('|'), '建筑'),
    choice('mode', '重建方式', '交换相位|原样|仅相位|仅幅度'),
    range('noise', '随机相位扰动', 0, 100, 0, 1, '%'),
    range('offset', '图 A 循环右移', 0, 127, 0, 1, ' px'),
  ],
  params: [
    { key: 'b', name: '对比图 B', meaning: '提供第二组幅度谱与相位谱的图像', effect: '改变幅相交换后的重建内容', watch: '下排两幅重建图' },
    {
      key: 'mode',
      name: '重建方式',
      meaning: '决定逆变换时组合幅度谱与相位谱的方式',
      effect: '对比幅度与相位对图像结构的贡献',
      watch: '下排重建图主体轮廓',
    },
    {
      key: 'noise',
      name: '随机相位扰动',
      meaning: '保持幅度不变，对相位角施加随机偏移',
      effect: '相位错乱导致各余弦波峰错位、轮廓模糊',
      watch: '下排重建图清晰度',
    },
    {
      key: 'offset',
      name: '图 A 循环右移',
      meaning: '对图 A 做水平循环平移的像素数',
      effect: '空间画面平移，而幅度谱保持不变',
      watch: '底部幅度谱最大变化量',
    },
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
      return `图 A 向右循环平移 ${s.offset} 像素后，幅度谱最大变化仅 <b>${ampDiff.toExponential(2)}</b>（理论为 0），验证了空域循环平移只改变相位、不改变幅度谱。`;
    if (s.mode === '交换相位')
      return `下中图组合了「${nameA}」的幅度谱与「${s.b}」的相位谱，重建轮廓与<b>「${s.b}」</b>一致；下右图组合了「${s.b}」的幅度与「${nameA}」的相位，呈现「${nameA}」的轮廓，说明空间结构主要由相位决定。`;
    if (s.mode === '仅相位') return `将所有频率幅度统一置 1、仅保留相位谱后，尽管明暗对比失真，物体的主要轮廓仍然可辨认。`;
    if (s.mode === '仅幅度') return `将所有相位清零、仅保留幅度谱后，各余弦波在原点同相叠加，只能看到对称光斑，原图结构难以分辨。`;
    return s.noise > 0
      ? `幅度谱不变、仅对相位施加 ${s.noise}% 随机扰动时，边缘处原本对齐的波峰发生错位，画面结构逐渐混乱。`
      : `当前为原样完整重建，可选择上方「交换相位」或「仅相位 / 仅幅度」对比两者作用。`;
  },
  formula: tex`F(u,v)=|F(u,v)|e^{j\phi(u,v)},\qquad f(x-x_0,y-y_0)\iff F(u,v)\,e^{-j2\pi\left(\frac{ux_0}{M}+\frac{vy_0}{N}\right)}`,
  symbols: '|F(u, v)| 为幅度谱，φ(u, v) 为相位谱；平移因子模长为 1，仅改变相位角。',
  pitfalls: ['平移不变的前提是循环平移；若右移后在左侧补黑边，图像内容已发生变化，新增的垂直边会改变幅度谱。'],
});

// =========================================================================
// 6.3 卷积定理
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

lesson('6-3', '卷积定理', {
  stars: 2,
  kind: 'compute',
  shared: true,
  hint: '切换空域模板，或点击中图矩阵修改单个系数',
  why: '卷积定理将空间域滤波与频率域滤波联系起来：空域卷积等价于频域逐点相乘，空域相乘等价于频域卷积。',
  principle: [
    '对相同尺寸的图像与模板做二维 DFT，将两者频谱逐点相乘再做逆变换，结果与空域循环卷积相等（误差仅在浮点舍入量级）。',
    '模板所有系数之和等于其传递函数在原点的值 H(0, 0)。平滑模板系数和为 1（保留中心低频），差分模板系数和为 0（抑制零频直流、突出外围高频）。',
  ],
  guide: '对比上排空域卷积输出与下排频域相乘输出；切换高斯、拉普拉斯与 Sobel，观察下排中图 |H(u, v)| 的亮区分布在中心还是外围。',
  presets: [
    { label: '高斯低通', state: { kernel: '高斯', k: kernels['高斯'].slice(), coef: 0.25, i: 4, view: '直接截断' } },
    { label: '拉普拉斯高通', state: { kernel: '拉普拉斯', k: kernels['拉普拉斯'].slice(), coef: -4, i: 4, view: '零值为灰' } },
    { label: 'Sobel 定向', state: { kernel: 'Sobel', k: kernels['Sobel'].slice(), coef: 0, i: 4, view: '零值为灰' } },
    { label: '空域锐化', state: { kernel: '锐化', k: kernels['锐化'].slice(), coef: 5, i: 4, view: '直接截断' } },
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
    {
      key: 'kernel',
      name: '空域预设核 h',
      meaning: '选择第 3 章学过的经典 3×3 模板',
      effect: '同时计算空域卷积与该核的频域传递函数 |H(u, v)|',
      watch: '下排中图 |H(u, v)| 亮区位置',
    },
    {
      key: 'coef',
      name: '模板系数',
      meaning: '修改中图选中格的权值',
      effect: '同步改变模板系数和（直流增益）与频率响应',
      watch: '底部 H(0, 0) 与两排输出',
    },
    {
      key: 'view',
      name: '输出显示标定',
      meaning: '如何显示差分模板产生的负响应',
      effect: '「零值为灰」将 0 置中灰 128 便于查看正负边',
      watch: '右上与右下输出图',
    },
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
          matrix(
            s.k,
            3,
            19,
            5,
            74,
            (i) => i === s.i,
            (v) => fix(v, 3),
          ) + zone('coef', 19, 5, 222, 222, 'pointer'),
          260,
          228,
        ),
        photo('空域路径：f ∗ h', disp(out), markPixel(s)),
      ) +
      row(photo('图像频谱 |F(u,v)|', spec(f)), photo('核的传递函数 |H(u,v)|', spec(h)), photo('频域路径：ℱ⁻¹{F · H}', disp(b), markPixel(s))) +
      note(
        `位置 (${s.x}, ${s.y})：空域 ${fix(out[j], 4)} vs 频域 ${fix(b[j], 4)}`,
        `全图最大绝对差 <b>${diff.toExponential(2)}</b>`,
        `模板系数和 = H(0, 0) = <b>${fix(sum(s.k), 3)}</b>`,
      )
    );
  },
  narrate: (s) => {
    const { v1, v2, diff, hSum } = rt(s).ct;
    return `在坐标 (${s.x}, ${s.y})，空域结果为 ${fix(v1, 4)}，频域结果为 ${fix(v2, 4)}，全图最大绝对差 <b>${diff.toExponential(2)}</b>。当前模板系数和 H(0, 0) = ${fix(hSum, 3)}，${abs(hSum) < 1e-8 ? '常量区域内部响应为零。' : abs(hSum - 1) < 1e-8 ? '滤波前后图像平均灰度不变。' : '平均灰度按该倍数缩放。'}`;
  },
  formula: tex`f(x,y)*h(x,y)\iff F(u,v)\cdot H(u,v),\qquad f(x,y)\cdot h(x,y)\iff \tfrac{1}{MN} F(u,v)*H(u,v)`,
  symbols: '∗ 表示循环卷积，H(0, 0) 等于空域模板所有系数之和（本节采用正变换不缩放、逆变换除以 MN 的约定）。',
  pitfalls: ['离散频域相乘天然对应空域循环卷积；若希望得到线性卷积且避免图像边缘环绕串扰，需先对图像补零扩大尺寸后再做 FFT。'],
  related: ['7-1', '频域滤波的六个步骤'],
});

// =========================================================================
// 6.4 旋转性质与尺度变换
// =========================================================================
lesson('6-4', '旋转性质与尺度变换', {
  stars: 2,
  kind: 'observe',
  hint: '改变矩形宽度或旋转角度，观察频谱主瓣宽窄与朝向',
  why: '二维傅里叶变换具有尺度反比与同步旋转两条重要性质：空域越宽则频域越窄，空域旋转多少度频谱也转多少度。',
  principle: [
    '<b>尺度缩放性质</b>：空间域沿某方向放大为原来的 a 倍，频率域沿对应方向压缩为 1/a。对轴对齐的宽 a 像素实心矩形，水平中心线性幅度谱的主瓣第一零点间距为 2N / a（N = 128）。',
    '<b>旋转性质</b>：空域图像绕中心旋转角度 θ₀，中心化幅度谱绕原点同步旋转相同角度 θ₀；细长物体的频谱主亮带始终与物体长轴垂直。',
  ],
  guide: '保持角度为 0°，依次将矩形宽度设为 8、16、32 像素，观察右图浅蓝主瓣区间按反比收缩；再把角度调到 35° 查看虚轴同步旋转。',
  presets: [
    { label: '矩形宽 8 px', state: { shape: '实心矩形', angle: 0, w: 8, h: 40 } },
    { label: '矩形宽 16 px', state: { shape: '实心矩形', angle: 0, w: 16, h: 40 } },
    { label: '矩形宽 32 px', state: { shape: '实心矩形', angle: 0, w: 32, h: 40 } },
    { label: '旋转 35°', state: { shape: '实心矩形', angle: 35, w: 10, h: 44 } },
  ],
  controls: [
    choice('shape', '空域形状', '实心矩形|双条纹|十字架'),
    range('angle', '旋转角度 θ₀', 0, 180, 0, 5, '°'),
    range('w', '横向宽度 a (px)', 6, 48, 8, 2),
    range('h', '纵向高度 b (px)', 6, 48, 40, 2),
  ],
  params: [
    {
      key: 'shape',
      name: '空域形状',
      meaning: '选择单一实心矩形或双条纹、十字架组合图形',
      effect: '改变空域几何结构与频谱干涉形态',
      watch: '中图频谱与右图线性剖面',
    },
    {
      key: 'angle',
      name: '旋转角度 θ₀',
      meaning: '绕中心顺时针旋转的角度',
      effect: '频谱随空域图形同步旋转相同角度',
      watch: '左中两图虚线参考轴',
    },
    {
      key: 'w',
      name: '横向宽度 a',
      meaning: '空域图形的水平宽度参数',
      effect: '对轴对齐实心矩形，a 翻倍时水平主瓣宽度缩为一半',
      watch: '右图蓝色主瓣宽度',
    },
    { key: 'h', name: '纵向高度 b', meaning: '空域图形的竖直高度参数', effect: '控制频谱沿竖直方向的扩展宽度', watch: '中图竖直亮带粗细' },
  ],
  draw: (s) => {
    let img = rotShape(s.shape, s.angle, s.w, s.h),
      f = fft2(img),
      sp = spec(f),
      linCentered = shift(amp(f)),
      dc = linCentered[64 * N + 64] || 1;
    let linSlice = seq(65, (i) => linCentered[64 * N + 32 + i] / dc),
      lobe = measureMainLobe(linSlice, 32),
      isRectAligned = s.shape === '实心矩形' && s.angle % 180 === 0,
      theo = (2 * N) / s.w;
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
        photo(`空域 · ${s.shape}（θ=${s.angle}°，${isRectAligned ? `宽 ${actualW}` : `a=${s.w}`} px）`, img, axisLine),
        photo(`中心化对数幅度谱（同步转 ${s.angle}°）`, sp, axisLine, true),
        panel(
          '水平线性幅度谱 |F(0,v)|（蓝带=主瓣）',
          plot([[linSlice, blue]], {
            h: 224,
            hig: 1,
            ticks: [
              [0, -32],
              [32, 0],
              [64, 32],
            ],
            bands: s.angle === 0 ? [[32 - lobe.half, 32 + lobe.half, '#dbeafe', '', blue]] : [],
            vlines:
              s.angle === 0
                ? [
                    [32 - lobe.half, red, '', '3 3'],
                    [32 + lobe.half, red, '', '3 3'],
                  ]
                : [],
          }) + (s.angle === 0 ? tagPill(282, 24, `主瓣宽 ${lobe.width} 格`, blue, '#ffffffeb', '#bfdbfe', 11, 'end', mono) : ''),
          300,
          228,
        ),
      ) +
      note(
        isRectAligned ? `矩形宽 <b>${actualW} px</b> × 高 ${s.h} px` : `${s.shape} 参数 a = <b>${s.w} px</b>，b = ${s.h} px`,
        `旋转角 <b>${s.angle}°</b>`,
        s.angle === 0
          ? isRectAligned
            ? `主瓣实测宽 <b>${lobe.width} 格</b>（矩形理论值 2N/a = ${fix(theo, 1)} 格）`
            : `主瓣实测宽 <b>${lobe.width} 格</b>（组合图形不套用 2N/a 公式）`
          : '将角度调回 0° 可测量水平中心主瓣宽',
      )
    );
  },
  narrate: (s) => {
    let { lobeW, theo, actualW, isRectAligned } = rt(s).sc;
    if (s.angle !== 0)
      return `空域图形绕中心旋转 ${s.angle}°，中图幅度谱随之同步旋转 <b>${s.angle}°</b>；细长矩形的频谱主亮带始终垂直于其长轴方向。`;
    if (isRectAligned)
      return `实心矩形宽 a = <b>${actualW} px</b>，水平线性幅度谱第一零点间距实测为 <b>${lobeW} 格</b>，与理论公式 2N/a = 2×128/${actualW} = ${fix(theo, 1)} 格一致。宽度依次取 8、16、32 时，主瓣按反比由 32 缩窄为 16 和 8。`;
    if (s.shape === '双条纹')
      return `双条纹（参数跨度 a = ${s.w} px）的水平主瓣实测宽 <b>${lobeW} 格</b>。频谱相当于单条 sinc 包络乘以双缝余弦干涉因子，第一零点更靠近中心，不能套用单矩形的 2N/a 公式。`;
    return `十字架（参数 a = ${s.w} px）的水平主瓣实测宽 <b>${lobeW} 格</b>，它是横条与竖条频谱的线性叠加，主瓣宽度不同于单一实心矩形。`;
  },
  formula: tex`f(ax,by)\iff\frac{1}{|ab|}F\!\left(\frac{u}{a},\frac{v}{b}\right),\qquad f(r,\theta+\theta_0)\iff F(\omega,\varphi+\theta_0)`,
  symbols: 'a、b 为空间尺度因子（空域拉宽对应频域变窄），θ₀ 为旋转角。',
  pitfalls: ['傅里叶变换的旋转性质指“空域转多少度、频谱同步转多少度”，不同于 LBP 取循环最小码所得到的旋转不变数值特征。'],
  related: ['7-2', '三种频域低通滤波器'],
});
