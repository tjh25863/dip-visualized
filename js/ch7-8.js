'use strict';

const filters = ['理想', '巴特沃思', '高斯'];

// =========================================================================
// 7.1 频域滤波的六个步骤
// =========================================================================
let pipeCache;
function cachedPipeline(d, type, n) {
  let key = [revision, d, type, n].join(',');
  if (pipeCache?.key === key) return pipeCache;
  const a = getImage('摄影师'),
    mod = (arr) => arr.map((v, i) => ((floor(i / N) + (i % N)) % 2 ? -v : v)),
    b = mod(a),
    f = fft2(b),
    h = shift(transfer((dist) => low(dist, d, type, n))),
    g = f.map((r) => r.map((v, i) => v * h[i])),
    r = inverse(g),
    out = mod(r),
    signed = (arr) => arr.map((v) => clamp(128 + v * 0.49));
  pipeCache = { key, a, b, f, h, g, r, out, signed };
  return pipeCache;
}

lesson('7-1', '频域滤波的六个步骤', {
  stars: 3,
  kind: 'flow',
  shared: true,
  hint: '点击流程框查看每一步的图像或频谱',
  why: '频率域滤波通过中心化、正变换、逐点乘传递函数、逆变换与去调制六个步骤完成。',
  principle: [
    {
      ol: [
        '将原图乘以 (−1)^(x+y)，使相邻像素交替变号，为频谱中心化做准备。',
        '对调制后的图像做二维傅里叶变换，得到零频居中的复数频谱 F(u, v)。',
        '按频点到中心的距离构造实数零相移滤波器 H(u, v)（不改变相位）。',
        '将 F(u, v) 与 H(u, v) 逐元素相乘，得到滤波后的频谱 G(u, v)。',
        '对 G(u, v) 做傅里叶逆变换并取实部；此时结果仍保留第一步引入的交替符号。',
        '再乘一次 (−1)^(x+y) 抵消交替符号，得到最终空域滤波结果。',
      ],
    },
  ],
  overview: (s) => {
    const nodes = [
      { id: '1', tag: 'STEP 1', title: '中心化调制', sub: '乘 (−1)^(x+y)' },
      { id: '2', tag: 'STEP 2', title: '二维 FFT', sub: '进入频率域' },
      { id: '3', tag: 'STEP 3', title: '构造滤波器', sub: '生成 H(u,v)' },
      { id: '4', tag: 'STEP 4', title: '逐点相乘', sub: 'G = F · H' },
      { id: '5', tag: 'STEP 5', title: '二维 IFFT', sub: '回到空间域' },
      { id: '6', tag: 'STEP 6', title: '去调制还原', sub: '再乘 (−1)^(x+y)' },
    ];
    if (isNarrowScreen()) return mobileStepperHtml(nodes, s.stage);
    const card = (id, x, w, title, sub, iconG) => {
      let on = String(s.stage) === id;
      return `<g class="flownode${on ? ' active' : ''}" data-stage="${id}" role="button" tabindex="0" style="cursor:pointer">${box(x, 8, w, 92, on ? pale : white, on ? blue : '#b9c6d8', on ? 2 : 1.25, 4)}${iconG}${txt(x + w / 2, 74, title, on ? blue : ink, 12, 'middle', sans, 'font-weight="600"')}${txt(x + w / 2, 90, sub, on ? blue : gray, 10, 'middle', mono)}</g>`;
    };
    const checkerTile = (cx) =>
      box(cx - 18, 16, 36, 36, '#e2e8f0', gray, 1) +
      repeat(16, (k) => ((floor(k / 4) + (k % 4)) % 2 ? box(cx - 18 + (k % 4) * 9, 16 + floor(k / 4) * 9, 9, 9, '#64748b') : ''));
    const specTile = (cx, masked) =>
      box(cx - 18, 16, 36, 36, '#0f172a', gray, 1) +
      (masked
        ? dotAt(cx, 34, 10, '#1e3a8a', '#60a5fa', 1.2) + dotAt(cx, 34, 3.2, white)
        : line(cx - 16, 34, cx + 16, 34, '#94a3b8', 1.1) + line(cx, 18, cx, 50, '#94a3b8', 1.1) + dotAt(cx, 34, 4, white));
    const filterTile = (cx) => box(cx - 18, 16, 36, 36, '#0f172a', gray, 1) + dotAt(cx, 34, 11, white, '#93c5fd', 1.2);
    const smoothTile = (cx) =>
      box(cx - 18, 16, 36, 36, '#e2e8f0', gray, 1) + dotAt(cx, 34, 11, '#94a3b8') + box(cx - 14, 42, 28, 7, '#64748b', 'none', 0, 2);

    const xs = [6, 143, 280, 417, 554, 691],
      w = 121;
    let g =
      card('1', xs[0], w, '中心化调制', '× (−1)^(x+y)', checkerTile(xs[0] + w / 2)) +
      arrow(xs[0] + w, 54, xs[1] - 2, 54, gray, 1.3, 5) +
      card('2', xs[1], w, '二维 FFT', '得频谱 F(u,v)', specTile(xs[1] + w / 2, false)) +
      arrow(xs[1] + w, 54, xs[2] - 2, 54, gray, 1.3, 5) +
      card('3', xs[2], w, '构造滤波器', `H(u,v) D₀=${s.d}`, filterTile(xs[2] + w / 2)) +
      arrow(xs[2] + w, 54, xs[3] - 2, 54, gray, 1.3, 5) +
      card('4', xs[3], w, '频域逐点相乘', 'G = F · H', specTile(xs[3] + w / 2, true)) +
      arrow(xs[3] + w, 54, xs[4] - 2, 54, gray, 1.3, 5) +
      card('5', xs[4], w, '二维 IFFT', '含棋盘残留', checkerTile(xs[4] + w / 2)) +
      arrow(xs[4] + w, 54, xs[5] - 2, 54, gray, 1.3, 5) +
      card('6', xs[5], w, '去调制还原', '平滑输出 g', smoothTile(xs[5] + w / 2));
    return svg(820, 108, g, '频域滤波六步流程图');
  },
  onStage: (s, id) => {
    s.stage = id;
  },
  guide: '对比第 5 步逆变换结果与第 6 步最终输出，观察第二次乘 (−1)^(x+y) 如何消除交替正负符号。',
  presets: [
    { label: '第 1 步 调制', state: { stage: '1', d: 14, type: '巴特沃思' } },
    { label: '第 4 步 相乘', state: { stage: '4', d: 14, type: '巴特沃思' } },
    { label: '第 5 步 逆变换', state: { stage: '5', d: 14, type: '巴特沃思' } },
    { label: '第 6 步 还原', state: { stage: '6', d: 14, type: '巴特沃思' } },
  ],
  controls: [range('d', '截止频率 D₀', 4, 36, 14), choice('type', '低通类型', '巴特沃思|高斯|理想')],
  init: { stage: '4' },
  play: (s, dir) => {
    let idx = (+s.stage - 1 + dir + 6) % 6;
    s.stage = String(idx + 1);
  },
  delay: 1400,
  params: [
    {
      key: 'd',
      name: '截止频率 D₀',
      meaning: '决定滤波器通带圆半径大小',
      effect: 'D₀ 越小外围高频衰减越多，最终输出越模糊',
      watch: '第 3、4 步频谱白圈与第 6 步输出',
    },
    {
      key: 'type',
      name: '低通类型',
      meaning: '决定 H(u, v) 边缘是硬截断还是平滑过渡',
      effect: '理想低通边界陡峭，巴特沃思与高斯过渡平滑',
      watch: '第 3 步滤波器与第 6 步边缘',
    },
  ],
  draw: (s) => {
    let p = cachedPipeline(s.d, s.type, 2),
      st = +s.stage;
    let panels = [
      ['输入原图 f(x,y)', p.a],
      ['调制图 f·(−1)^(x+y)（中灰=0）', p.signed(p.b)],
      ['中心化频谱 |F(u,v)|', spec(p.f, false)],
      [`滤波器 H(u,v) · ${s.type} D₀=${s.d}`, p.h.map((v) => v * 255)],
      ['滤波后频谱 |F · H|', spec(p.g, false)],
      ['逆变换结果（含正负棋盘）', p.signed(p.r)],
      ['最终输出图像 g(x,y)', p.out],
    ];
    let map = { 1: [0, 1], 2: [1, 2], 3: [2, 3], 4: [2, 3, 4], 5: [4, 5], 6: [0, 5, 6] }[st];
    return (
      row(...map.map((k) => photo(panels[k][0], panels[k][1]))) +
      note(`当前处于 <b>第 ${st} / 6 步</b>`, `截止半径 D₀ = ${s.d}`, `输出均值 ${fix(mean(p.out), 1)}（原图均值 ${fix(mean(p.a), 1)}）`)
    );
  },
  narrate: (s) => {
    const text = [
      '相邻像素交替乘以 +1 和 −1；图中以中灰表示 0，便于区分正负值。',
      '对调制后的图像做二维傅里叶变换，零频分量移至中心，越靠近外围频率越高。',
      `当前为${s.type}低通滤波器，截止频率 D₀ = ${s.d}，白色越亮表示该频率通过比例越高。`,
      '频谱复数的实部和虚部同乘该处 H(u, v)，外围高频分量明显变暗衰减。',
      '二维逆变换回到空间域，结果仍带有第一步的交替符号，表现为棋盘格。',
      '再乘一次 (−1)^(x+y) 抵消交替符号，得到平滑后的输出图像。',
    ];
    return text[Number(s.stage) - 1];
  },
  formula: tex`g(x,y)=\operatorname{Re}\!\left[\mathcal F^{-1}\!\left\{H(u,v)\,\mathcal F\!\left\{f(x,y)(-1)^{x+y}\right\}\right\}\right](-1)^{x+y}`,
  symbols: 'f(x, y) 为输入图像，H(u, v) 为中心化频域传递函数；前后各乘一次 (−1)^(x+y) 完成中心化与还原。',
  pitfalls: [
    '第 6 步不可省略，否则一半像素为负值，直接显示会被截断成棋盘黑格。',
    '相乘的对象是包含完整实部和虚部的复数频谱 F(u, v)，对数幅度谱 log(1+|F|) 仅用于屏幕显示。',
  ],
  related: ['7-2', '三种频域低通滤波器'],
});

// =========================================================================
// 7.2 三种频域低通滤波器
// =========================================================================
lesson('7-2', '三种频域低通滤波器', {
  stars: 3,
  kind: 'observe',
  hideDisabled: true,
  shared: true,
  hint: '拖动截止频率 D₀ 或频率探针，比较三类低通滤波特性',
  why: '频域低通滤波器保留中心低频、衰减外围高频，对应空域平滑滤波；通带越窄（D₀ 越小），等价的空域模板越宽，图像越模糊。',
  principle: [
    '传递函数 H(u, v) 表示各频率分量的保留比例。例如某频率分量原幅值为 100，若该位置 H = 0.5，滤波后幅值变为 50。',
    '在截止频率 D(u, v) = D₀ 处：<b>理想低通（ILPF）</b>由 1 突变截断为 0，振铃明显；<b>巴特沃思低通（BLPF）</b>恒取 <b>0.5</b>（与阶数 n 无关），二阶时振铃轻微且平滑度适中；<b>高斯低通（GLPF）</b>取 e^(−1/2) ≈ <b>0.607</b>，过渡最平滑且无振铃。',
  ],
  guide: '固定 D₀ 切换「三低通对比」观察右上角放大区；再在单图分析下提高巴特沃思阶数 n，观察曲线过渡带变陡且 D₀ 处仍通过 0.5。',
  presets: [
    { label: 'D₀ = 24（细节多）', state: { view: '单图分析', d: 24, n: 2, type: '巴特沃思', r: 24 } },
    { label: 'D₀ = 8（较模糊）', state: { view: '单图分析', d: 8, n: 2, type: '巴特沃思', r: 8 } },
    { label: '三低通对比', state: { view: '三低通同图对比', d: 10, n: 2, type: '巴特沃思', r: 10 } },
    { label: '6 阶巴特沃思', state: { view: '单图分析', d: 12, n: 6, type: '巴特沃思', r: 12 } },
    { label: '高斯低通', state: { view: '单图分析', d: 10, n: 2, type: '高斯', r: 10 } },
  ],
  controls: [
    choice('view', '观察模式', '单图分析|三低通同图对比'),
    range('d', '截止频率 D₀', 3, 36, 12),
    range('n', '巴特沃思阶数 n', 1, 6, 2),
    choice('type', '应用类型', '巴特沃思|高斯|理想'),
    range('r', '频率探针 D(u,v)', 0, 48, 12),
  ],
  disabled: (s, k) => s.view === '三低通同图对比' && ['type', 'r'].includes(k),
  hit: { probe: setpoint('r', 49) },
  params: [
    {
      key: 'view',
      name: '观察模式',
      meaning: '单图分析曲线与频谱，或四图并排对比三类滤波器',
      effect: '便于固定 D₀ 对比清晰度与振铃',
      watch: '主图面板与放大窗口',
    },
    {
      key: 'd',
      name: '截止频率 D₀',
      meaning: '低通滤波器的通带半径',
      effect: '增大保留更多高频使图像更清晰，减小则更模糊',
      watch: '频谱通带圆与边缘放大图',
    },
    {
      key: 'n',
      name: '巴特沃思阶数 n',
      meaning: '控制巴特沃思过渡带的陡峭程度',
      effect: 'n 越大曲线越接近理想低通，但 D₀ 处恒为 0.5',
      watch: '左图蓝虚线斜率',
    },
    {
      key: 'type',
      name: '应用类型',
      meaning: '单图模式下实际用于照片的低通类型',
      effect: '切换理想、巴特沃思与高斯结果',
      watch: '右图输出与放大区',
    },
    {
      key: 'r',
      name: '频率探针 D(u,v)',
      meaning: '某频点到中心的距离',
      effect: '移动竖直探针读取三种滤波器在该频率的保留比例',
      watch: '左图三色圆点与底部数值',
    },
  ],
  draw: (s) => {
    let colors = [red, blue, green],
      dashes = ['', '6 3', '8 3 2 3'],
      curves = filters.map((k, i) => [seq(49, (d) => low(d, s.d, k, s.n)), colors[i], dashes[i]]);
    let a = getImage('摄影师'),
      F = fft2(a);
    const makeCropOverlay = (imgArr) => {
      let crop = raster((i, j) => clamp(imgArr[(28 + i) * N + (42 + j)]), 32);
      return (
        box(20 + (42 * 220) / N, 3 + (28 * 220) / N, (32 * 220) / N, (32 * 220) / N, 'none', '#f59e0b', 1.4) +
        box(156, 7, 80, 80, white, '#f59e0b', 1.8) +
        bitmap(crop, 158, 9, 76, 76, 32, true) +
        tagPill(196, 97, '3× 边缘放大', amber, '#ffffffeb', '#fde68a', 9.5)
      );
    };

    if (s.view === '三低通同图对比') {
      let outs = filters.map((k) =>
          filtered(
            F,
            transfer((d) => low(d, s.d, k, s.n)),
          ),
        ),
        mses = outs.map((o) => mse(a, o));
      rt(s).lp = { compare: true, mses };
      return (
        row(
          photo('原始输入 f（黄框同区放大）', a, makeCropOverlay(a)),
          photo(`理想低通 ILPF（MSE=${fix(mses[0], 1)}）`, outs[0], makeCropOverlay(outs[0])),
        ) +
        row(
          photo(`巴特沃思 BLPF n=${s.n}（MSE=${fix(mses[1], 1)}）`, outs[1], makeCropOverlay(outs[1])),
          photo(`高斯低通 GLPF（MSE=${fix(mses[2], 1)}）`, outs[2], makeCropOverlay(outs[2])),
        ) +
        note(
          `相同截止频率 <b>D₀ = ${s.d}</b>`,
          `<span style="color:${red}">理想 MSE ${fix(mses[0], 1)}</span>`,
          `<span style="color:${blue}">巴特沃思(n=${s.n}) MSE ${fix(mses[1], 1)}</span>`,
          `<span style="color:${green}">高斯 MSE ${fix(mses[2], 1)}</span>`,
        )
      );
    }

    let hMask = transfer((d) => low(d, s.d, s.type, s.n)),
      out = filtered(F, hMask),
      sp = spec(F, true);
    let rPx = (s.d * 220) / N,
      specOverlay =
        `<defs><mask id="m72"><rect x="20" y="3" width="220" height="220" fill="white"/><circle cx="130" cy="113" r="${rPx}" fill="black"/></mask></defs>` +
        `<rect x="20" y="3" width="220" height="220" fill="#dc2626" opacity="0.26" mask="url(#m72)"/>` +
        dotAt(130, 113, rPx, 'none', '#60a5fa', 2) +
        tagPill(130, 17, `通带半径 D₀ = ${s.d}`, ink, '#ffffffeb', '#cbd5e1', 10.5);
    let keptPct = (100 * sum(hMask.map((v) => +(v >= 0.5)))) / (N * N);
    rt(s).lp = { compare: false, vals: curves.map((c) => c[0][s.r]), keptPct, mseV: mse(a, out) };
    // Non-overlapping horizontal line labels for 0.607 and 0.5 + clean D0 pill
    let d0X = 36 + ((300 - 51) * s.d) / 48;
    let curveLabels =
      txt(284, 80, '0.607 (高斯)', green, 10, 'end', mono) +
      txt(284, 116, '0.500 (巴特沃思)', blue, 10, 'end', mono) +
      tagPill(clamp(d0X, 62, 250), 178, `D₀=${s.d}`, ink, '#ffffffeb', '#cbd5e1', 10, 'middle', mono);
    return (
      row(
        panel(
          '三种低通曲线 H(D)（点击拖探针）',
          plot(curves, {
            h: 224,
            hig: 1.05,
            probe: s.r,
            hit: 'probe',
            ticks: [0, 16, 32, 48],
            hlines: [
              [0.607, green, '', '2 3'],
              [0.5, blue, '', '2 3'],
            ],
            vlines: [[s.d, gray, '', '3 3']],
            legendItems: filters.map((name, j) => [name, colors[j], dashes[j]]),
          }) + curveLabels,
          300,
          228,
        ),
        photo('频谱通带与衰减区（红影）', sp, specOverlay, true),
        photo(`${s.type}低通结果（含局部放大）`, out, makeCropOverlay(out)),
      ) +
      note(
        `在 D = ${s.r}（原幅值 100）：`,
        `<span style="color:${red}">理想为 ${fix(100 * curves[0][0][s.r], 1)}</span>`,
        `<span style="color:${blue}">巴特沃思(n=${s.n}) 为 <b>${fix(100 * curves[1][0][s.r], 1)}</b></span>`,
        `<span style="color:${green}">高斯为 <b>${fix(100 * curves[2][0][s.r], 1)}</b></span>`,
        `H ≥ 0.5 占比 ${fix(keptPct, 1)}%`,
      )
    );
  },
  narrate: (s) => {
    const lp = rt(s).lp;
    if (lp.compare) {
      const [a, b, c] = lp.mses;
      return `截止频率同为 D₀ = ${s.d}，理想、${s.n} 阶巴特沃思和高斯低通的均方误差分别为 ${fix(a, 1)}、${fix(b, 1)} 和 ${fix(c, 1)}。观察右上角放大区，理想低通轮廓旁可见明显波纹，高斯低通边缘最平滑。`;
    }
    const h = lp.vals[filters.indexOf(s.type)];
    return `半径 D₀ = ${s.d} 的通带包含约 ${fix(lp.keptPct, 1)}% 的频点。在 D = ${s.r} 处，${s.type}低通响应为 <b>${fix(h, 4)}</b>；若该频率原幅值为 100，滤波后剩 ${fix(100 * h, 2)}。`;
  },
  formula: tex`H_{\rm ILPF}(D)=[D\le D_0],\qquad H_{\rm BLPF}(D)=\frac{1}{1+(D/D_0)^{2n}},\qquad H_{\rm GLPF}(D)=e^{-D^2/(2D_0^2)}`,
  symbols: 'D(u, v) = √[(u − M/2)² + (v − N/2)²] 为频点到中心的距离，D₀ 为截止频率，n 为巴特沃思阶数。',
  pitfalls: [
    '无论巴特沃思阶数 n 取多大，(D₀/D₀)^(2n) 恒等于 1，因此 D = D₀ 处的响应始终为 0.5。',
    '频域通带越窄（D₀ 越小），滤除的高频越多，对应的空域卷积核越宽，图像越模糊。',
  ],
  related: ['7-3', '振铃与边缘过冲'],
});

// =========================================================================
// 7.3 振铃与边缘过冲
// =========================================================================
lesson('7-3', '振铃与边缘过冲', {
  stars: 3,
  kind: 'observe',
  shared: true,
  hint: '固定截止频率，切换滤波器类型或阶数',
  why: '频域截止边界越陡峭，对应的空域冲激响应负旁瓣越深，在明暗交界处激发出交替亮暗的振铃波纹。',
  principle: [
    '一维频域矩形截断（理想低通）的反变换是带有正负交替旁瓣的 sinc 函数；二维圆形截断的冲激响应同样呈同心振荡环。',
    '当含负权重的核滑过黑白阶跃边界时，输出在亮侧高于原亮值（过冲）、在暗侧低于原暗值（下冲），形成附加的明暗条纹。高斯函数的傅里叶逆变换仍为处处非负的高斯函数，因此连续高斯低通无振铃。',
  ],
  guide: '横向对照三幅曲线：左图过渡越陡、中图浅红负旁瓣越深、右图阶跃过冲越高，下排实图边缘旁的条纹也越明显。',
  presets: [
    { label: '理想低通', state: { d: 8, n: 2, type: '理想' } },
    { label: '2 阶巴特沃思', state: { d: 8, n: 2, type: '巴特沃思' } },
    { label: '6 阶巴特沃思', state: { d: 8, n: 6, type: '巴特沃思' } },
    { label: '高斯低通', state: { d: 8, n: 2, type: '高斯' } },
  ],
  controls: [choice('type', '观察滤波器', '理想|巴特沃思|高斯'), range('d', '截止频率 D₀', 3, 28, 8), range('n', '巴特沃思阶数 n', 1, 6, 2)],
  disabled: (s, k) => k === 'n' && s.type !== '巴特沃思',
  params: [
    {
      key: 'type',
      name: '观察滤波器',
      meaning: '选择突出显示负旁瓣并应用到下排实图的低通类型',
      effect: '对比有负旁瓣与无负旁瓣的边缘形态',
      watch: '中图红影面积与下右图边缘条纹',
    },
    {
      key: 'd',
      name: '截止频率 D₀',
      meaning: '频域通带半径',
      effect: 'D₀ 越小，空域主峰与振铃条纹间距越宽',
      watch: '中图主峰宽窄与下右图波纹间距',
    },
    {
      key: 'n',
      name: '巴特沃思阶数 n',
      meaning: '控制巴特沃思过渡带陡峭度',
      effect: '阶数升高使负旁瓣加深，振铃逼近理想低通',
      watch: '蓝虚线负旁瓣与过冲百分比',
    },
  ],
  draw: (s) => {
    let colors = [red, blue, green],
      dashes = ['', '6 3', '8 3 2 3'],
      signal = seq(N, (i) => +(i >= 64)),
      step = signal.slice(),
      im = step.map(() => 0);
    fft(step, im);
    let curves = filters.map((name) => {
      let f = (d) => low(abs(d), s.d, name, s.n),
        h = seq(N, (j) => f(freq(j))),
        r = h.map((v, j) => v * step[j]),
        b = h.map((v, j) => v * im[j]);
      fft(r, b, true);
      fft(
        h,
        h.map(() => 0),
        true,
      );
      let hSlice = h.slice(96).concat(h.slice(0, 33)),
        peakH = max(...hSlice) || 1;
      return [seq(65, f), hSlice.map((v) => v / peakH), r.slice(32, 97)];
    });
    let selIdx = filters.indexOf(s.type),
      overshoots = curves.map((c) => max(0, max(...c[2]) - 1) * 100),
      minLobes = curves.map((c) => min(...c[1]));
    rt(s).rg = { selIdx, overshoots, minLobes };

    let F = fft2(getImage('阶跃边缘')),
      mask = transfer((d) => low(d, s.d, s.type, s.n)),
      outImg = filtered(F, mask);

    let hSeries = [
      [curves[selIdx][1], colors[selIdx], dashes[selIdx]],
      ...filters.map((_, j) => (j === selIdx ? null : [curves[j][1], colors[j], dashes[j]])).filter(Boolean),
    ];
    let lobeTag =
      minLobes[selIdx] < -0.01
        ? tagPill(284, 24, '含负旁瓣 (< 0)', red, '#ffffffeb', '#fecaca', 10, 'end')
        : minLobes[selIdx] < -1e-4
          ? tagPill(284, 24, '有限网格微小截断误差', amber, '#ffffffeb', '#fde68a', 10, 'end')
          : tagPill(284, 24, '无负旁瓣', green, '#ffffffeb', '#bbf7d0', 10, 'end');

    return (
      row(
        panel(
          '频域传递函数 H(D)',
          plot(
            curves.map((c, j) => [c[0], colors[j], dashes[j]]),
            {
              probe: s.d,
              ticks: [0, 32, 64],
              x: 41,
              legendItems: filters.map((name, j) => [name, colors[j], dashes[j]]),
            },
          ),
          300,
          202,
        ),
        panel(
          `空域冲激响应 h(x)（红影为 ${s.type} 负旁瓣）`,
          plot(hSeries, {
            probe: 32,
            l: -0.28,
            hig: 1.05,
            fillNeg: true,
            ticks: [
              [0, -32],
              [32, 0],
              [64, 32],
            ],
            x: 41,
          }) + lobeTag,
          300,
          202,
        ),
        panel(
          '单位阶跃输出（超出 1.0 即过冲）',
          plot([...curves.map((c, j) => [c[2], colors[j], dashes[j]]), [signal.slice(32, 97), '#94a3b8', '2 2']], {
            probe: 32,
            l: -0.15,
            hig: 1.18,
            ticks: [
              [0, -32],
              [32, 0],
              [64, 32],
            ],
            x: 41,
            hlines: [[1, gray, '目标 1.0', '2 3']],
          }) +
            (overshoots[selIdx] > 0.5
              ? tagPill(50, 24, `过冲 +${fix(overshoots[selIdx], 1)}%`, red, '#ffffffeb', '#fecaca', 10.5, 'start', mono)
              : ''),
          300,
          202,
        ),
      ) +
      note(
        ...filters.map(
          (k, i) => `<span style="color:${colors[i]}">${k}：最低旁瓣 ${fix(minLobes[i], 3)}，过冲 <b>${fix(overshoots[i], 1)}%</b></span>`,
        ),
      ) +
      row(
        photo('输入 · ' + (source || '阶跃边缘'), getImage('阶跃边缘')),
        photo(
          `${s.type}低通 2D 传递函数`,
          shift(mask).map((v) => v * 255),
        ),
        photo(`${s.type}低通 2D 输出（观察边缘两侧）`, outImg),
      )
    );
  },
  narrate: (s) => {
    const { selIdx, overshoots, minLobes } = rt(s).rg;
    const model =
      s.type === '高斯'
        ? '连续高斯低通的空域冲激响应处处非负，理论上无振铃；在有限离散网格高频截断处可能存在极小数值偏差。'
        : s.type === '理想'
          ? '理想低通在截止频率处突然截断，空域冲激响应出现较深的正负旁瓣，引发明显振铃。'
          : `当前为 ${s.n} 阶巴特沃思低通；阶数升高会使过渡变陡、负旁瓣加深。`;
    return model + `本次测得最低旁瓣为 <b>${fix(minLobes[selIdx], 5)}</b>，阶跃过冲为 <b>${fix(overshoots[selIdx], 3)}%</b>。`;
  },
  formula: tex`h_{\rm ideal}(x)\propto\operatorname{sinc}(2D_0 x),\qquad h_{\rm G}(x)\propto e^{-2\pi^2 D_0^2 x^2}`,
  symbols: '比较连续一维模型：D₀ 为截止频率，h(x) 为空域冲激响应，sinc(t) = sin(πt)/(πt)。',
  pitfalls: ['模糊指边缘过渡变宽，振铃指边缘旁出现额外的交替明暗条纹，两者可以同时存在。'],
  check: [
    '把巴特沃思低通的阶数从 n = 1 提高到 n = 6，边缘为什么更容易出现波纹？',
    '阶数越高，频域传递函数在 D₀ 附近的下降越接近理想低通的硬截断，空域冲激响应的负旁瓣随之加深，从而在阶跃边缘产生过冲与振铃。',
  ],
  related: ['7-4', '频域高通、高频提升与高频加强'],
});

// =========================================================================
// 7.4 频域高通、高频提升与高频加强
// =========================================================================
lesson('7-4', '频域高通、高频提升与高频加强', {
  stars: 2,
  kind: 'observe',
  shared: true,
  hint: '切换增强模式，观察传递函数纵截距与右图背景明暗的关系',
  why: '频域高通滤波器由 H_hp = 1 − H_lp 构造，用于锐化边缘；加上直流偏移系数可避免纯高通导致背景变黑。',
  principle: [
    '理想高通振铃明显，巴特沃思高通过渡较平滑，高斯高通结果最平滑且无振铃。由于三者在零频处均满足 H_hp(0, 0) = 0，纯高通滤波会滤除整幅图的直流平均灰度，使物体内部和平坦背景发黑。',
    '<b>高频提升滤波</b> H_hb = (A − 1) + H_hp 把一部分原图加回高通结果；<b>高频加强滤波</b> H_hfe = a + b · H_hp（a ≥ 0, b > a）先加常数 a 保留零频背景，再令 b > 1 进一步加强高频边缘。',
  ],
  guide: '先固定 b = 1 把 a 从 0 调到 1，观察下方曲线左端（D = 0）抬升与右图背景亮度的恢复；再调大 b 比较边缘锐度。',
  presets: [
    { label: '纯高通 (a=0, b=1)', state: { type: '高斯', mode: '纯高通', d: 9, a: 0, b: 1 } },
    { label: '高频提升 (a=1, b=1)', state: { type: '高斯', mode: '高频提升', d: 9, a: 1, b: 1 } },
    { label: '高频加强 (a=1, b=2)', state: { type: '高斯', mode: '高频加强', d: 9, a: 1, b: 2 } },
  ],
  controls: [
    choice('type', '高通类型', '高斯|巴特沃思|理想'),
    choice('mode', '增强模式', '纯高通|高频提升|高频加强|自定义', '高频加强'),
    range('d', '截止频率 D₀', 2, 36, 9),
    range('a', '背景保留系数 a', 0, 1.5, 1, 0.1),
    range('b', '高频加强系数 b', 0, 3, 2, 0.1),
  ],
  change: (s, k) => {
    if (k === 'mode' && s.mode !== '自定义') {
      s.a = s.mode === '纯高通' ? 0 : 1;
      s.b = s.mode === '高频加强' ? 2 : 1;
    } else if (k === 'a' || k === 'b') {
      s.mode = s.a === 0 && s.b === 1 ? '纯高通' : s.b === 1 ? '高频提升' : s.a > 0 && s.b > 1 ? '高频加强' : '自定义';
    }
  },
  params: [
    {
      key: 'type',
      name: '高通类型',
      meaning: '由对应低通取 1 − H_lp 得到（理想、巴特沃思或高斯）',
      effect: '改变截止处过渡平滑度与是否产生振铃',
      watch: '下方传递函数曲线与右图边缘',
    },
    {
      key: 'mode',
      name: '增强模式',
      meaning: '快速设定常用的 (a, b) 组合',
      effect: '在纯高通、高频提升与高频加强之间切换',
      watch: '右图背景与边缘对比度',
    },
    {
      key: 'd',
      name: '截止频率 D₀',
      meaning: '高通阻带半径',
      effect: '增大时更多低中频受到抑制，仅保留最细边缘',
      watch: '中图高通残差与下方曲线',
    },
    {
      key: 'a',
      name: '背景系数 a',
      meaning: '零频 F(0, 0) 处的增益 H(0, 0) = a',
      effect: 'a = 0 时背景归黑；a = 1 时保留原图平均亮度',
      watch: '曲线左端高度与右图背景明暗',
    },
    {
      key: 'b',
      name: '高频系数 b',
      meaning: '高频细节分量的放大倍数',
      effect: 'b > 1 加强边缘反差，过大易使亮暗边缘截断',
      watch: '曲线右端高度与底部截断比例',
    },
  ],
  draw: (s) => {
    let a = getImage(),
      f = fft2(a),
      res = filtered(
        f,
        transfer((d) => 1 - low(d, s.d, s.type, 2)),
      ),
      out = a.map((v, i) => s.a * v + s.b * res[i]),
      clipPct = (100 * out.filter((x) => x < -1e-5 || x > 255.00001).length) / out.length;
    rt(s).hp = { avg: mean(out), clipPct };
    let colors = [red, blue, green],
      dashes = ['', '6 3', '8 3 2 3'],
      hpCurves = filters.map((k, i) => [seq(49, (d) => s.a + s.b * (1 - low(d, s.d, k, 2))), colors[i], dashes[i]]),
      small = isNarrowScreen(),
      hiMax = max(1.4, (s.a + s.b) * 1.28);
    return (
      row(
        photo('原图 f', a),
        photo(
          '高通细节残差（中灰 = 0）',
          res.map((v) => clamp(128 + v)),
        ),
        photo(
          `输出 · ${s.mode}（a=${s.a}, b=${s.b}）`,
          out.map((v) => clamp(v)),
        ),
      ) +
      svg(
        small ? 312 : 780,
        small ? 210 : 148,
        plot(hpCurves, {
          w: small ? 312 : 780,
          h: small ? 210 : 148,
          x: 46,
          l: 0,
          hig: hiMax,
          ticks: [0, 12, 24, 36, 48],
          vlines: [[s.d, gray, `D₀=${s.d}`, '3 3', 'bottom']],
          hlines: small
            ? []
            : [[s.a, amber, `直流增益 a=${s.a}`, '3 3'], ...(s.b > 0 ? [[s.a + s.b, blue, `高频渐近 a+b=${fix(s.a + s.b, 1)}`, '2 3']] : [])],
          legendItems: filters.map((name, j) => [small ? name : name + '型', colors[j], dashes[j]]),
          legendAlign: 'left',
        }),
        '三种高通加强传递函数对比',
      ) +
      note(
        `零频增益 H(0, 0) = <b>${s.a}</b>`,
        `高频极限 a + b = <b>${fix(s.a + s.b)}</b>`,
        `截断前均值 ${fix(mean(out), 1)}`,
        `超出 [0, 255] 截断像素 <b>${fix(clipPct, 1)}%</b>`,
      )
    );
  },
  narrate: (s) => {
    const { avg, clipPct } = rt(s).hp;
    return `输出由 ${s.a} 倍原图与 ${s.b} 倍${s.type}高通残差叠加而成。${!s.b ? '此时未叠加高频细节。' : s.a === 0 ? '零频增益为 0，原图平均亮度被滤除，背景发黑。' : s.a === 1 ? '零频增益为 1，截断前平均亮度与原图一致。' : '平均亮度按系数 a 缩放。'}截断前均值为 <b>${fix(avg, 1)}</b>，有 ${fix(clipPct, 1)}% 像素超出显示范围 [0, 255]。`;
  },
  formula: tex`H_{\rm hp}=1-H_{\rm lp},\qquad H_{\rm hfe}(u,v)=a+b\,H_{\rm hp}(u,v)`,
  symbols: 'H_hp 为高通传递函数；a 保留零频背景，b > 1 加强高频边缘；取 b = 1、a = A − 1 即为高频提升。',
});

// =========================================================================
// 8.1 图像退化与周期噪声复原
// =========================================================================
lesson('8-1', '图像退化与周期噪声复原', {
  stars: 3,
  kind: 'flow',
  ovHint: '根据退化模型求原图的客观估计',
  shared: true,
  hint: '切换噪声类型看残差直方图，或点击观测频谱选中周期噪声峰',
  why: '图像增强与图像复原目的都是改善图像质量，但增强偏重主观视觉效果，复原则依据退化模型客观恢复原图估计。',
  principle: [
    '在线性位置不变退化模型下，观测图像 g(x, y) = h(x, y) ∗ f(x, y) + η(x, y)。常见加性噪声的概率密度分布各不相同：<b>高斯噪声</b>呈钟形对称分布，<b>均匀噪声</b>在区间内平坦分布，<b>椒盐噪声</b>在 0 和 255 处形成双脉冲。',
    '<b>周期噪声</b>在频谱上集中表现为关于原点对称的孤立亮点。用<b>频域陷波滤波器</b>只阻断这两处对称小邻域即可去除斜条纹；<b>带阻滤波器</b>会同时阻断同一半径圆环上的全部方向分量，易损失正常纹理。',
  ],
  overview: (s) => {
    const nodes = [
      { title: '原始图像 f(x,y)', sub: '理想清晰图', click: false },
      { title: '退化函数 H', sub: '空域卷积 h ∗ f', click: false },
      { title: '加性噪声 + η(x,y)', sub: `当前：${s.type}噪声`, tint: rose, stroke: red, click: false },
      { title: '复原滤波器', sub: `当前：${s.mode}复原`, tint: pale, stroke: blue, click: false },
      { title: '复原估值 f̂(x,y)', sub: '尽量逼近原始 f', tint: mint, stroke: green, click: false },
    ];
    if (isNarrowScreen()) return mobileStepperHtml(nodes, '');
    const blk = (x, y, w, h, title, sub, fill = white, stroke = '#94a3b8', col = ink) =>
      box(x, y, w, h, fill, stroke, 1.35, 4) +
      txt(x + w / 2, y + 20, title, col, 12.5, 'middle', sans, 'font-weight="600"') +
      txt(x + w / 2, y + 39, sub, gray, 10.5, 'middle', mono);
    let g =
      blk(12, 48, 122, 54, '原始图像 f', '输入信号') +
      arrow(134, 75, 174, 75, ink, 1.4, 6) +
      blk(176, 48, 134, 54, '退化系统 H', '卷积 h ∗ f') +
      arrow(310, 75, 356, 75, ink, 1.4, 6) +
      box(322, 4, 106, 26, rose, red, 1.2, 4) +
      txt(375, 17, `噪声 η (${s.type})`, red, 11, 'middle', sans, 'font-weight="600"') +
      arrow(375, 30, 375, 57, red, 1.4, 5) +
      dotAt(375, 75, 17, white, red, 1.5) +
      txt(375, 75, '+', red, 20) +
      arrow(392, 75, 444, 75, ink, 1.4, 6) +
      txt(418, 62, 'g(x,y)', ink, 11, 'middle', mono) +
      blk(446, 48, 168, 54, '客观复原滤波器', `当前：${s.mode}复原`, pale, blue, blue) +
      arrow(614, 75, 658, 75, blue, 1.4, 6) +
      blk(660, 48, 148, 54, '最优估值 f̂(x,y)', '最小化 MSE', mint, green, green);
    return svg(820, 112, g, '图像退化与复原框图');
  },
  guide: '观察周期噪声在左下频谱中的对称亮点，比较陷波与带阻的 MSE；再切换高斯噪声和均匀噪声，观察右下残差直方图的形状区别。',
  presets: [
    { label: '周期 · 陷波去噪', state: { type: '周期', p: 42, mode: '陷波', r: 1, u: 5, v: 11 } },
    { label: '周期 · 带阻对照', state: { type: '周期', p: 42, mode: '带阻', r: 8, u: 5, v: 11 } },
    { label: '高斯噪声分布', state: { type: '高斯', p: 25, mode: '均值', r: 2, u: 5, v: 11 } },
    { label: '均匀噪声分布', state: { type: '均匀', p: 25, mode: '均值', r: 2, u: 5, v: 11 } },
  ],
  controls: [
    choice('type', '退化噪声类型', '周期|高斯|均匀|椒盐'),
    range('p', '噪声强度', 0, 75, 42),
    choice('mode', '复原滤波器', '陷波|带阻|中值|均值'),
    range('r', '频域阻带半径', 0, 9, 1),
  ],
  init: { u: 5, v: 11 },
  disabled: (s, k) => k === 'r' && ['中值', '均值'].includes(s.mode),
  hit: {
    pick: (s, x, y) => {
      s.u = clamp(round(y * N) - 64, -63, 63);
      s.v = clamp(round(x * N) - 64, -63, 63);
    },
  },
  params: [
    {
      key: 'type',
      name: '噪声类型',
      meaning: '选择周期、高斯、均匀或椒盐噪声',
      effect: '改变空间表现、噪声频谱与残差直方图形态',
      watch: '下中噪声频谱与下右直方图',
    },
    {
      key: 'p',
      name: '噪声强度',
      meaning: '周期噪声振幅、高斯/均匀标准差或椒盐比例',
      effect: '增大后图像退化程度加重',
      watch: '退化图与均方误差',
    },
    {
      key: 'mode',
      name: '复原滤波器',
      meaning: '选择频域陷波、带阻或空域中值、均值滤波',
      effect: '针对周期噪声时陷波滤波误差远小于其余方法',
      watch: '上右复原图与均方误差',
    },
    {
      key: 'r',
      name: '频域阻带半径',
      meaning: '频域红圈或红环阻断的频率格半径',
      effect: '半径过大会误删正常纹理频点',
      watch: '下左红圈范围与 MSE',
    },
  ],
  draw: (s) => {
    let a = getImage(),
      b = noise(a, s.type, s.p),
      dif = b.map((v, i) => v - a[i]),
      f = fft2(b),
      h = transfer(
        (d, x, y) => +(s.mode === '带阻' ? abs(d - hypot(s.u, s.v)) > s.r : min(hypot(x - s.u, y - s.v), hypot(x + s.u, y + s.v)) > s.r),
      ),
      spatial = ['中值', '均值'].includes(s.mode),
      out = (spatial ? blur(b, 3, s.mode) : filtered(f, h)).map((v) => clamp(v)),
      mBefore = mse(a, b),
      mAfter = mse(a, out);
    rt(s).res = { mBefore, mAfter, onTarget: abs(s.u) === 5 && s.v === Math.sign(s.u) * 11 };

    let r0 = hypot(s.u, s.v),
      rIn = (max(0, r0 - s.r) * 220) / N,
      rOut = ((r0 + s.r) * 220) / N,
      cross = line(20, 114, 240, 114, '#64748b', 0.8, '3 3') + line(131, 3, 131, 223, '#64748b', 0.8, '3 3'),
      overlay =
        cross +
        (spatial
          ? ''
          : s.mode === '带阻'
            ? dotAt(131, 114, (rIn + rOut) / 2, 'none', '#ef444455', max(2, rOut - rIn)) +
              dotAt(131, 114, rOut, 'none', red, 1.3) +
              (rIn > 1 ? dotAt(131, 114, rIn, 'none', red, 1.3) : '')
            : [1, -1]
                .map((k) => dotAt(131 + (220 * k * s.v) / N, 114 + (220 * k * s.u) / N, max(4, ((s.r + 0.5) * 220) / N), '#ef444433', red, 1.6))
                .join('')) +
        zone('pick', 20, 3, 220, 220);
    return (
      row(photo('原始图 f', a), photo(`退化观测 g（${s.type}噪声）`, b), photo(`${s.mode}复原估值 f̂`, out)) +
      row(
        photo('观测频谱（点击选中干扰峰）', spec(f), overlay, true),
        photo('纯噪声频谱', spec(fft2(dif)), '', true),
        panel(
          '噪声残差分布直方图',
          plot(
            [
              [
                hist(
                  dif.map((v) => clamp(round((v + 255) / 2))),
                  64,
                ),
                blue,
              ],
            ],
            {
              bars: true,
              ticks: [
                [0, -255],
                [32, 0],
                [63, 255],
              ],
              x: 45,
              h: 224,
            },
          ),
          300,
          228,
        ),
      ) +
      note(`频域中心 ±(${s.u}, ${s.v})`, `退化 MSE ${fix(mBefore, 1)} → 复原 MSE <b>${fix(mAfter, 1)}</b>`)
    );
  },
  narrate: (s) => {
    const { mBefore, mAfter } = rt(s).res;
    const diff = s.mode === '带阻' ? abs(hypot(s.u, s.v) - hypot(5, 11)) : min(hypot(s.u - 5, s.v - 11), hypot(s.u + 5, s.v + 11));
    const why =
      s.type === '高斯'
        ? '高斯噪声残差直方图呈钟形对称分布，频谱分散在整个频率平面，适合用空间均值类滤波抑制。'
        : s.type === '均匀'
          ? '均匀噪声残差直方图在上下界之间呈近似矩形平坦分布，频谱同样分散在整个频率平面。'
          : s.type === '椒盐'
            ? '椒盐噪声表现为随机极黑与极白脉冲，空间中值类滤波比线性均值更有效。'
            : ['陷波', '带阻'].includes(s.mode)
              ? `当前阻带${diff <= s.r ? '覆盖' : '未覆盖'}周期干扰频点 ±(5, 11)。${s.mode === '带阻' ? '带阻环同时截断了同半径其他方向的正常频点。' : '陷波只阻断一对对称小圆，较好保留了图像细节。'}`
              : '空域滤波无法精准分离单一周期频率，可切回陷波滤波对比复原误差。';
    return why + `均方误差由 ${fix(mBefore, 1)} 变为 <b>${fix(mAfter, 1)}</b>。`;
  },
  formula: tex`g(x,y)=h(x,y)*f(x,y)+\eta(x,y),\qquad \widehat F(u,v)=H_{\rm notch}(u,v)\,G(u,v)`,
  symbols: 'f 为原图，h 为退化函数，η 为加性噪声，g 为观测图；因频谱共轭对称，陷波阻带必须关于原点成对出现。',
  pitfalls: ['频域陷波点必须成对对称阻断 (+u₀, +v₀) 与 (−u₀, −v₀)，否则会破坏共轭对称性，逆变换出现虚部。'],
});

// =========================================================================
// 8.2 自适应中值滤波
// =========================================================================
let adaptiveCache;
function adaptiveImages(a, p, maxW) {
  let key = [revision, p, maxW].join(',');
  if (adaptiveCache?.key === key) return adaptiveCache;
  let noisy = noise(a, '椒盐', p),
    out = [],
    map = [];
  for (let i = 0; i < a.length; i++) {
    let r = adapt(noisy, floor(i / N), i % N, maxW).at(-1);
    out.push(r.out);
    map.push({ 3: 55, 5: 150, 7: 240 }[r.w]);
  }
  adaptiveCache = { key, noisy, out, map, fixed: blur(noisy, maxW, '中值') };
  return adaptiveCache;
}
function adaptiveStep(s, d) {
  let { noisy } = adaptiveImages(getImage('电路板'), s.p, +s.w),
    t = adapt(noisy, s.x, s.y, +s.w);
  s.j = (s.j + d + t.length + 1) % (t.length + 1);
}

function adaptiveFlowSvg(r, done, maxW) {
  let aPass = r.ok,
    bPass = done && r.ok && r.keep,
    bFail = done && r.ok && !r.keep,
    aGrow = !aPass && r.w < maxW,
    aLimit = !aPass && r.w >= maxW;

  const nd = (x, y, w, h, title, sub, active, accent = blue, fill = pale) =>
    box(x, y, w, h, active ? fill : white, active ? accent : '#b9c6d8', active ? 2 : 1.2, 4) +
    txt(x + w / 2, y + (sub ? h * 0.36 : h * 0.5), title, active ? accent : ink, 12, 'middle', sans, 'font-weight="600"') +
    (sub ? txt(x + w / 2, y + h * 0.72, sub, active ? accent : gray, 10.5, 'middle', mono) : '');

  const diamond = (cx, cy, rx, ry, title, sub, active, accent = blue, fill = pale) =>
    `<polygon points="${cx},${cy - ry} ${cx + rx},${cy} ${cx},${cy + ry} ${cx - rx},${cy}" fill="${active ? fill : white}" stroke="${active ? accent : '#b9c6d8'}" stroke-width="${active ? 2 : 1.25}"/>` +
    txt(cx, cy - 8, title, active ? accent : ink, 11.5, 'middle', sans, 'font-weight="600"') +
    txt(cx, cy + 10, sub, active ? accent : gray, 10, 'middle', mono);

  if (isNarrowScreen()) {
    let m =
      nd(18, 10, 206, 46, `取 ${r.w}×${r.w} 窗口排序`, `lo=${r.lo} m=${r.m} hi=${r.hi}`, true, blue, pale) +
      arrow(121, 56, 121, 74, blue, 1.5, 5) +
      diamond(
        121,
        114,
        104,
        38,
        'A 层：中值非脉冲？',
        `${r.lo} < ${r.m} < ${r.hi} (${aPass ? '是' : '否'})`,
        true,
        aPass ? green : amber,
        aPass ? mint : lemon,
      ) +
      arrow(225, 114, 244, 114, !aPass ? amber : '#cbd5e1', !aPass ? 1.8 : 1.1, 5) +
      pillTxt(234, 101, '否', !aPass ? amber : gray, 10.5) +
      nd(
        246,
        86,
        86,
        56,
        aLimit ? `达上限 ${maxW}` : `扩至 ${r.w + 2}×${r.w + 2}`,
        aLimit ? `输出 ${r.m}` : '回退重试',
        !aPass,
        aLimit ? red : amber,
        aLimit ? rose : lemon,
      ) +
      path(
        [
          [289, 86],
          [289, 33],
          [228, 33],
        ],
        aGrow ? amber : '#cbd5e1',
        aGrow ? 1.8 : 1.1,
        'none',
        aGrow ? '' : '4 3',
      ) +
      arrow(234, 33, 224, 33, aGrow ? amber : '#cbd5e1', aGrow ? 1.8 : 1.1, 5) +
      path(
        [
          [121, 152],
          [121, 168],
          [170, 168],
          [170, 180],
        ],
        aPass ? green : '#cbd5e1',
        aPass ? 1.8 : 1.1,
      ) +
      arrow(170, 176, 170, 184, aPass ? green : '#cbd5e1', aPass ? 1.8 : 1.1, 5) +
      pillTxt(106, 162, '是', aPass ? green : gray, 11) +
      diamond(
        170,
        224,
        116,
        38,
        'B 层：中心非脉冲？',
        `${r.lo} < ${r.v} < ${r.hi} (${!aPass ? '待定' : r.keep ? '是' : '否'})`,
        aPass && done,
        bPass ? green : bFail ? blue : gray,
        bPass ? mint : bFail ? pale : white,
      ) +
      path(
        [
          [110, 262],
          [84, 262],
          [84, 294],
        ],
        bPass ? green : '#cbd5e1',
        bPass ? 1.8 : 1.1,
      ) +
      arrow(84, 288, 84, 298, bPass ? green : '#cbd5e1', bPass ? 1.8 : 1.1, 5) +
      pillTxt(72, 278, '是', bPass ? green : gray, 11) +
      path(
        [
          [230, 262],
          [256, 262],
          [256, 294],
        ],
        bFail || aLimit ? blue : '#cbd5e1',
        bFail || aLimit ? 1.8 : 1.1,
      ) +
      arrow(256, 288, 256, 298, bFail || aLimit ? blue : '#cbd5e1', bFail || aLimit ? 1.8 : 1.1, 5) +
      pillTxt(268, 278, '否', bFail ? blue : gray, 11) +
      nd(12, 300, 146, 52, '保留原中心像素', `输出 ${r.v}`, bPass, green, mint) +
      nd(182, 300, 146, 52, '改用窗口中值', `输出 ${r.m}`, bFail || aLimit, blue, pale);
    return svg(340, 362, m, '自适应中值滤波 A/B 层竖版决策流程图');
  }

  let s =
    nd(10, 36, 134, 54, `取 ${r.w}×${r.w} 窗排序`, `lo=${r.lo} m=${r.m} hi=${r.hi}`, true, blue, pale) +
    arrow(144, 63, 174, 63, blue, 1.6, 5) +
    diamond(
      266,
      63,
      92,
      44,
      'A 层：中值非脉冲？',
      `${r.lo} < ${r.m} < ${r.hi} (${aPass ? '是' : '否'})`,
      true,
      aPass ? green : amber,
      aPass ? mint : lemon,
    ) +
    arrow(358, 63, 404, 63, aPass ? green : gray, aPass ? 2 : 1.2, 5) +
    pillTxt(381, 49, '是', aPass ? green : gray, 11.5) +
    diamond(
      496,
      63,
      92,
      44,
      'B 层：中心非脉冲？',
      `${r.lo} < ${r.v} < ${r.hi} (${!aPass ? '跳过' : r.keep ? '是' : '否'})`,
      aPass && done,
      bPass ? green : bFail ? blue : gray,
      bPass ? mint : bFail ? pale : white,
    ) +
    path(
      [
        [588, 63],
        [614, 63],
        [614, 38],
      ],
      bPass ? green : gray,
      bPass ? 2 : 1.2,
    ) +
    arrow(614, 38, 656, 38, bPass ? green : gray, bPass ? 2 : 1.2, 5) +
    pillTxt(634, 26, '是', bPass ? green : gray, 11) +
    nd(658, 15, 150, 46, '保留原中心像素', `输出 ${r.v}`, bPass, green, mint) +
    path(
      [
        [588, 63],
        [614, 63],
        [614, 90],
      ],
      bFail || aLimit ? blue : gray,
      bFail ? 2 : 1.2,
    ) +
    arrow(614, 90, 656, 90, bFail || aLimit ? blue : gray, bFail ? 2 : 1.2, 5) +
    pillTxt(634, 79, '否', bFail ? blue : gray, 11) +
    nd(658, 68, 150, 46, '改用窗口中值', `输出 ${r.m}`, bFail || aLimit, blue, pale) +
    path(
      [
        [266, 107],
        [266, 148],
        [344, 148],
      ],
      !aPass ? amber : gray,
      !aPass ? 2 : 1.2,
    ) +
    arrow(340, 148, 356, 148, !aPass ? amber : gray, !aPass ? 2 : 1.2, 5) +
    pillTxt(282, 128, '否', !aPass ? amber : gray, 11.5) +
    nd(
      358,
      123,
      224,
      48,
      aLimit ? `已达上限 ${maxW}×${maxW}` : `扩大窗口至 ${r.w + 2}×${r.w + 2}`,
      aLimit ? '强制输出当前中值' : '返回重新排序检查 A 层',
      !aPass,
      aLimit ? red : amber,
      aLimit ? rose : lemon,
    ) +
    path(
      [
        [358, 160],
        [77, 160],
        [77, 94],
      ],
      aGrow ? amber : '#cbd5e1',
      aGrow ? 1.8 : 1.1,
      'none',
      aGrow ? '' : '4 3',
    ) +
    arrow(77, 98, 77, 90, aGrow ? amber : '#cbd5e1', aGrow ? 1.8 : 1.1, 5) +
    path(
      [
        [582, 147],
        [733, 147],
        [733, 119],
      ],
      aLimit ? red : '#cbd5e1',
      aLimit ? 1.8 : 1.1,
      'none',
      aLimit ? '' : '4 3',
    ) +
    arrow(733, 123, 733, 114, aLimit ? red : '#cbd5e1', aLimit ? 1.8 : 1.1, 5);
  return svg(820, 182, s, '自适应中值滤波 A/B 层决策流程图');
}

lesson('8-2', '自适应中值滤波', {
  stars: 2,
  kind: 'flow',
  ovHint: '随当前像素的 A、B 两层判断同步更新',
  shared: true,
  hint: '点选像素并用下一步跟踪 A、B 两层判断',
  why: '如果 3 × 3 的窗口里有一半以上的像素都变成了白点，中值也会是白点。自适应中值滤波先判断中值是否可靠，再决定要不要扩大窗口、替换中心像素。',
  principle: [
    '从 3 × 3 窗口开始，记窗口最小值、中值、最大值为 z_min、z_med、z_max，中心原灰度为 z_xy，最大允许尺寸为 S_max。',
    '<b>A 层（检验中值）</b>：若 z_min < z_med < z_max，说明当前中值不是脉冲，转入 B 层；否则将窗口边长加 2 并重复 A 层，若已达 S_max 则直接输出 z_med。',
    '<b>B 层（检验中心）</b>：若 z_min < z_xy < z_max，说明中心像素未被脉冲污染，保留原值 z_xy 以保护细线和边缘；否则用 z_med 替换。',
  ],
  overview: (s) => {
    let { noisy } = adaptiveImages(getImage('电路板'), s.p, +s.w),
      t = adapt(noisy, s.x, s.y, +s.w),
      r = t[min(s.j, t.length - 1)],
      done = s.j >= t.length;
    return adaptiveFlowSvg(r, done, +s.w);
  },
  guide: '分别点选一个白噪点和一处正常电路走线，按「下一步」查看是否扩窗及是否保留原值；对照下排左右两幅电路细线放大图。',
  presets: [
    { label: '50% 椒盐 · 噪点扩窗', state: { p: 50, w: '7', x: 65, y: 33, j: 2 } },
    { label: '正常像素原样保留', state: { p: 50, w: '7', x: 64, y: 64, j: 2 } },
    { label: '上限 3×3 对照', state: { p: 50, w: '3', x: 65, y: 33, j: 1 } },
  ],
  controls: [
    range('p', '椒盐总密度', 10, 80, 50, 5, '%'),
    choice('w', '最大允许窗口 S_max', '3|5|7', '7'),
    range('x', '观察行 x', 0, 127, 65),
    range('y', '观察列 y', 0, 127, 33),
  ],
  init: { j: 2 },
  change: (s) => (s.j = 0),
  hit: {
    pixel: (s, x, y) => {
      pixHit(s, x, y);
      s.j = 0;
    },
  },
  play: adaptiveStep,
  delay: 1100,
  params: [
    {
      key: 'p',
      name: '椒盐总密度',
      meaning: '随机置 0 或 255 的像素百分比',
      effect: '密度越高，越多像素需要扩窗至 5×5 或 7×7',
      watch: '上右窗口尺寸图变亮区域',
    },
    {
      key: 'w',
      name: '最大窗口 S_max',
      meaning: '允许动态扩窗的最大边长',
      effect: '上限过小时高密度脉冲难以滤净',
      watch: '下排固定中值与自适应输出对照',
    },
    { key: 'x', name: '观察行 x', meaning: '当前分析像素的行坐标', effect: '纵向移动观察窗口', watch: '中图邻域矩阵与顶部流程图' },
    { key: 'y', name: '观察列 y', meaning: '当前分析像素的列坐标', effect: '横向移动观察窗口', watch: '中图邻域矩阵与顶部流程图' },
  ],
  draw: (s) => {
    let orig = getImage('电路板'),
      { noisy, out, fixed, map } = adaptiveImages(orig, s.p, +s.w),
      t = adapt(noisy, s.x, s.y, +s.w),
      r = t[min(s.j, t.length - 1)],
      done = s.j >= t.length,
      mOut = mse(orig, out),
      mFixed = mse(orig, fixed);
    rt(s).ad = { r, done, mOut, mFixed };
    let traces = t
      .slice(0, s.j + 1)
      .map((x) => x.w + '×' + x.w)
      .join(' → ');
    const zoomTrace = (imgArr) => {
      let crop = raster((i, j) => clamp(imgArr[(46 + i) * N + (18 + j)]), 32);
      return (
        box(20 + (18 * 220) / N, 3 + (46 * 220) / N, (32 * 220) / N, (32 * 220) / N, 'none', '#f59e0b', 1.4) +
        box(156, 7, 80, 80, white, '#f59e0b', 1.8) +
        bitmap(crop, 158, 9, 76, 76, 32, true) +
        tagPill(196, 97, '3× 细线放大', amber, '#ffffffeb', '#fde68a', 9.5)
      );
    };
    return (
      row(
        photo(`含噪输入（${s.p}% 椒盐，点击选点）`, noisy, markPixel(s, r.w), true),
        panel(
          `当前 ${r.w}×${r.w} 窗（蓝中心/红噪点）`,
          matrix(windowAt(noisy, s.x, s.y, r.w), r.w, 20, 3, 220 / r.w, (i) =>
            i === (r.w * r.w) >> 1 ? true : windowAt(noisy, s.x, s.y, r.w)[i] === 0 || windowAt(noisy, s.x, s.y, r.w)[i] === 255 ? rose : false,
          ),
          260,
          228,
        ),
        photo('实际使用窗口尺寸（越亮越大）', map, markPixel(s, r.w), true),
      ) +
      note(`扩窗轨迹：<b>${traces}</b>`, `z_min=${r.lo}　z_med=${r.m}　z_max=${r.hi}　z_xy=${r.v}`, `输出：<b>${r.v} → ${r.out}</b>`) +
      row(
        photo(`固定 ${s.w}×${s.w} 普通中值（MSE=${fix(mFixed, 1)}）`, fixed, zoomTrace(fixed)),
        photo(`自适应中值输出（MSE=${fix(mOut, 1)}）`, out, zoomTrace(out)),
      )
    );
  },
  narrate: (s) => {
    let { r, done, mOut, mFixed } = rt(s).ad;
    let stepDesc = !r.ok
      ? r.w < +s.w
        ? `A 层未通过：中值 ${r.m} 等于极值 ${r.lo} 或 ${r.hi}，仍可能是脉冲，窗口扩大到 ${r.w + 2}×${r.w + 2}（点「下一步」查看）。`
        : `A 层未通过且已达上限 ${s.w}×${s.w}，无法继续扩窗，输出当前中值 <b>${r.m}</b>。`
      : done
        ? r.keep
          ? `A、B 两层均通过：原中心 z_xy = <b>${r.v}</b> 严格介于 ${r.lo} 与 ${r.hi} 之间，判定为正常像素并原样保留，保护了细线细节。`
          : `A 层通过、B 层未通过：原中心 z_xy = <b>${r.v}</b> 处于极值端，用窗口中值 <b>${r.m}</b> 替换。`
        : `在 ${r.w}×${r.w} 窗口下 A 层通过（${r.lo} < ${r.m} < ${r.hi}），点「下一步」进入 B 层检验原中心 z_xy = ${r.v}。`;
    return `${stepDesc}<br>全图对照（${s.p}% 椒盐）：自适应中值 MSE 为 <b>${fix(mOut, 1)}</b>，固定 ${s.w}×${s.w} 中值 MSE 为 ${fix(mFixed, 1)}。`;
  },
  formula: tex`\mathrm{A}:\ z_{\min}<z_{\rm med}<z_{\max},\qquad \mathrm{B}:\ z_{\min}<z_{xy}<z_{\max}`,
  symbols: 'z_min、z_med、z_max 为当前窗口最小、中值、最大灰度；z_xy 为中心像素原灰度。',
  pitfalls: [
    '在灰度完全相同的纯色区域中，严格不等式 z_min < z_med < z_max 不成立，窗口会扩至 S_max 后输出中值（即该纯色本身），画面不受影响。',
  ],
  related: ['8-3', '修正后的阿尔法均值滤波'],
});

// =========================================================================
// 8.3 修正后的阿尔法均值滤波（课件第 9 章 p.400/403 & 考纲第 23 条）
// =========================================================================
let alphaCache;
function cachedAlpha(gp, sp, w) {
  const key = [revision, gp, sp, w].join(',');
  if (alphaCache?.key === key) return alphaCache;
  const orig = getImage('电路板');
  const gNoisy = gp > 0 ? noise(orig, '高斯', gp) : orig;
  const mixed = sp > 0 ? noise(gNoisy, '椒盐', sp) : gNoisy;
  // Each pair of discarded values gives the next d on the same noisy image.
  const outputs = seq((w * w + 1) / 2, () => new Array(orig.length));
  for (let i = 0; i < orig.length; i++) {
    const a = windowAt(mixed, floor(i / N), i % N, w).sort((a, b) => a - b);
    let remaining = sum(a);
    for (let k = 0; k < outputs.length; k++) {
      outputs[k][i] = remaining / (a.length - 2 * k);
      remaining -= a[k] + a[a.length - 1 - k];
    }
  }
  const errors = outputs.map((o) => mse(orig, o));
  const best = errors.flatMap((err, i) => (abs(err - min(...errors)) < 1e-9 ? [i * 2] : []));
  alphaCache = { key, orig, mixed, outputs, errors, best };
  return alphaCache;
}

function alphaCurve(errors, best, k) {
  const w = isNarrowScreen() ? 320 : 630;
  const x = 56,
    axisW = w - x - 15,
    top = 18,
    height = 120;
  const high = max(1, ...errors) * 1.08;
  const X = (i) => x + (axisW * i) / (errors.length - 1);
  const Y = (i) => top + height * (1 - errors[i] / high);
  return svg(
    w,
    201,
    txt(w / 2, 11, '全图均方误差 MSE（越低越好）', ink, 14) +
      '<g transform="translate(0,24)">' +
      plot([[errors, blue]], { w, h: height + top + 30, x, y: top, hig: high, l: 0, ticks: seq(errors.length, (i) => [i, 2 * i]) }) +
      errors.map((err, i) => dotAt(X(i), Y(i), best.includes(i * 2) ? 5 : 3.5, best.includes(i * 2) ? green : blue, white, 1)).join('') +
      dotAt(X(k), Y(k), 8, 'none', ink, 1.8) +
      zone('trim', x, top, axisW, height + 18) +
      '</g>' +
      txt(w / 2, 193, '裁剪总数 d', gray, 13),
    '裁剪总数与均方误差，点击曲线选择 d',
  );
}

lesson('8-3', '修正后的阿尔法均值滤波', {
  stars: 2,
  kind: 'compute',
  shared: true,
  hint: '调节裁剪像素总数 d，观察从算术均值到中值滤波的连续过渡',
  why: '窗口里混入一个灰度为 255 的白点，平均值就可能被拉高。如果先删掉两端的一些数，再用剩下的数求平均，结果会怎样？',
  principle: [
    '在 m × n 邻域窗口内，先将所有像素按灰度排序，去掉最低的 d/2 个值与最高的 d/2 个值，再对剩余的 mn − d 个像素求算术平均（d 为偶数，0 ≤ d ≤ mn − 1）。',
    '当 <b>d = 0</b> 时，不删除任何像素，退化为<b>算术均值滤波器</b>；当 <b>d = mn − 1</b> 时，两端各删去 (mn − 1)/2 个值仅留正中一项，退化为<b>中值滤波器</b>；取中间值时，少量极端值对结果的影响减小，但仍保留多个像素参与平均。',
  ],
  guide: '先看中图。红柱对应删去的灰度，蓝柱参与求平均。点击下方曲线的最低点，再改变椒盐密度，看看最低点会不会移动。',
  presets: [
    { label: 'd = 0（算术均值）', state: { w: '3', d: 0, gp: 18, sp: 12, x: 48, y: 48 } },
    { label: 'd = 4（两端各删 2 项）', state: { w: '3', d: 4, gp: 18, sp: 12, x: 48, y: 48 } },
    { label: 'd = 8（中值滤波）', state: { w: '3', d: 8, gp: 18, sp: 12, x: 48, y: 48 } },
    { label: '5×5 混合滤波（d=10）', state: { w: '5', d: 10, gp: 20, sp: 14, x: 48, y: 48 } },
  ],
  controls: [
    choice('w', '窗口边长', '3|5'),
    range('d', '裁剪总数 d（偶数）', 0, 24, 4, 2),
    range('gp', '高斯噪声 σ', 0, 35, 18),
    range('sp', '椒盐密度', 0, 30, 12, 2, '%'),
  ],
  init: { x: 48, y: 48 },
  change: (s) => {
    const maxD = +s.w * +s.w - 1;
    if (s.d > maxD) s.d = maxD;
  },
  hit: {
    pixel: pixHit,
    trim: (s, x) => {
      s.d = 2 * round((x * (s.w * s.w - 1)) / 2);
    },
  },
  params: [
    {
      key: 'w',
      name: '窗口边长',
      meaning: '邻域大小（3×3 共 9 格，5×5 共 25 格）',
      effect: '决定窗口总像素数 mn 与 d 的最大上限 mn − 1',
      watch: '中图排序柱子总数',
    },
    {
      key: 'd',
      name: '裁剪总数 d',
      meaning: '两端合计删去的极值个数（最低与最高各删 d/2 个）',
      effect: 'd=0 为均值，d=mn−1 为中值，中间值兼顾高斯与椒盐',
      watch: '中图红柱删去区与蓝柱求均值区',
    },
    {
      key: 'gp',
      name: '高斯噪声 σ',
      meaning: '叠加的高斯随机噪声标准差',
      effect: '增大后纯中值残留颗粒增多，保留一定数量像素求均值更有优势',
      watch: '右图平坦区平滑度与 MSE',
    },
    {
      key: 'sp',
      name: '椒盐密度',
      meaning: '叠加的 0/255 脉冲噪声比例',
      effect: '增大后 d=0 算术均值受极值拉偏严重',
      watch: '中图两端极值与 MSE 对比',
    },
  ],
  draw: (s) => {
    let w = +s.w,
      mn = w * w,
      d = 2 * round(clamp(s.d, 0, mn - 1) / 2);
    s.d = d;
    let { mixed, outputs, errors, best } = cachedAlpha(s.gp, s.sp, w),
      out = outputs[d / 2],
      vals = windowAt(mixed, s.x, s.y, w),
      sorted = vals.slice().sort((a, b) => a - b),
      k = d >> 1,
      kept = sorted.slice(k, mn - k),
      resVal = mean(kept),
      mCur = errors[k];
    rt(s).at = { w, mn, d, k, sorted, kept, resVal, mCur, errors, best };
    const modeName = d === 0 ? '退化为算术均值' : d === mn - 1 ? '退化为中值滤波' : `删两端各 ${k} 项，留 ${mn - d} 项平均`;
    return (
      row(
        photo(`混合含噪（σ=${s.gp} + ${s.sp}% 椒盐）`, mixed, markPixel(s, w)),
        panel(
          `窗内 ${mn} 像素排序（红删 / 蓝留）`,
          plot([[sorted, blue]], {
            bars: true,
            h: 224,
            hig: 268,
            x: 36,
            ticks: [
              [0, '最小'],
              [mn >> 1, '中位'],
              [mn - 1, '最大'],
            ],
            barColor: (i) => (i < k || i >= mn - k ? '#fca5a5' : blue),
            hlines: [[resVal, green, `输出=${fix(resVal, 1)}`, '4 3']],
          }) + tagPill(158, 17, modeName, d === 0 || d === mn - 1 ? amber : blue, '#ffffffeb', '#cbd5e1', 10),
          300,
          228,
        ),
        photo(`阿尔法输出（d=${d}, MSE ${fix(mCur, 1)}）`, out, markPixel(s, w)),
      ) +
      note(`窗口 ${w}×${w}（mn=${mn}），d = <b>${d}</b>`, `当前输出 <b>${fix(resVal, 1)}</b>`, `参与平均 <b>${mn - d}</b> 项`) +
      alphaCurve(errors, best, k) +
      note(
        `黑圈为当前 d = ${d}`,
        `当前 MSE <b style="color:${blue}">${fix(mCur, 1)}</b>`,
        `<span style="color:${green}">绿点为最低误差 ${fix(min(...errors), 2)}（d = ${best.join('、')}）</span>`,
      )
    );
  },
  narrate: (s) => {
    const { mn, d, k, kept, resVal, mCur, errors, best } = rt(s).at;
    const local =
      d === 0
        ? '窗口内的数全部参与平均'
        : d === mn - 1
          ? '两端各删去 ' + k + ' 项，只剩中值'
          : `两端各删去 ${k} 项，对中间 ${kept.length} 项求平均`;
    const gap = mCur - min(...errors);
    return `${local}，当前像素输出 <b>${fix(resVal, 2)}</b>。误差曲线比较的是整张滤波图与原图的差异。${best.includes(d) ? '当前 d 使均方误差达到本组最低值。' : `当前误差比本组最低值高 ${fix(gap, 2)}。`}换一张图、改变噪声或窗口大小，最低点都可能改变。`;
  },
  calcDetail: (s) => {
    let { sorted, k, mn, kept, resVal } = rt(s).at;
    let chips = sorted
      .map((v, i) => (i < k || i >= mn - k ? `<s style="color:${red}">${v}</s>` : `<b style="color:${blue}">${v}</b>`))
      .join(' , ');
    return `<div class="calc">排序与截尾：[ ${chips} ]</div>
    <div class="calc">剩余 ${kept.length} 项求平均：${sum(kept)} ÷ ${kept.length} = <b>${fix(resVal, 2)}</b></div>`;
  },
  formula: tex`\hat f(x,y)=\frac{1}{mn-d}\sum_{(s,t)\in S_{xy}} g_r(s,t)`,
  symbols: 'S_xy 为 m × n 邻域，删去最低 d/2 个与最高 d/2 个灰度后的剩余 mn − d 个像素记为 g_r(s, t)。',
  pitfalls: [
    '注意 d 的取值范围为 0 到 mn − 1 的偶数：d = 0 为算术均值，d = mn − 1 为中值，即使两种噪声同时存在，也要根据图像和噪声强度选择 d。演示中有原图作参照，实际复原时往往没有。',
  ],
});
