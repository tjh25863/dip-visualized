'use strict';
// Projection of a sinusoid. Back-to-front strips provide hidden-line removal.
function wave(s) {
  let { u, v, phase } = s,
    ph = (phase * PI) / 180;
  let X = 161 + v * 14,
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
  // Orthographic image plane below the mesh.
  let plane = raster((i, j) => round(136 + 106 * f(i / 128, j / 128)));
  g += `<g transform="matrix(${219 / 128} ${80 / 128} ${-219 / 128} ${80 / 128} 234 148)">${bitmap(plane, 0, 0, 128)}</g>`;
  for (let [i, j] of [
    [0, 1],
    [1, 0],
    [1, 1],
  ])
    g += path([p(i, j, -99), p(i, j, 33 * f(i, j))], gray, 0.9, 'none', '4 4');
  let q = (i, j) => p(i, j, 33 * f(i, j)),
    n = 64;
  // Traverse strips along the direction nearer to the crests for a clean silhouette.
  let sw = abs(v) < abs(u),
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
lesson(
  '0-1',
  '一对频率点与它们生成的余弦条纹',
  '',
  '',
  [
    range('u', '行频率 u', -9, 9, -2),
    range('v', '列频率 v', -9, 9, 3),
    range('phase', '相位 φ', 0, 360, 20, 1, '°'),
  ],
  (s) => {
    let { g, freqGraph } = wave(s);
    let label = (x, y, t, formula) =>
      txt(x - 29, y, t, ink, 16, 'middle', sans, 'font-weight="600"') +
      txt(x + 38, y, formula, blue, 17, 'middle', serif, 'font-style="italic"');
    return (
      `<div class="wave">${svg(324, 338, freqGraph + label(162, 319, '频率域', 'F(u, v)'), '拖动蓝色频率点')}${svg(90, 90, arrow(4, 48, 86, 48, ink, 1.3, 8) + txt(45, 32, 'IDFT', ink, 16, 'middle', serif), '傅里叶逆变换')}${svg(468, 360, g + label(234, 339, '空间域', 'f(x, y)'), '空间波形与灰度投影')}</div>` +
      note(
        s.u || s.v
          ? `向下 ${abs(s.u)} 周，向右 ${abs(s.v)} 周。沿两点连线的方向，每约 <b>${fix(128 / hypot(s.u, s.v), 1)} 像素</b>重复一次明暗变化。`
          : '两个点在原点重合。全图亮度相同，条纹消失。',
      )
    );
  },
  '',
  {
    hint: '把蓝点向外拖，观察右侧亮条纹的间距。曲面越高，对应像素越亮。',
    hit: { freq: freqHit },
    play: (s, d) => (s.phase = (s.phase + 4 * d + 360) % 360),
    delay: 65,
  },
);
lesson(
  '6-1',
  '二维频率与共轭对称',
  '把导图上的曲面从正上方看，就是一幅余弦条纹。每个频率坐标表示沿行和列方向跨越整幅图的周期数。频率向量垂直于条纹，向量越长，条纹越密。',
  tex`f(x,y)=B+A\cos\!\left[2\pi\left(\frac{ux}{M}+\frac{vy}{N}\right)+\phi\right]`,
  [
    range('u', '行频率 u', -9, 9, 3),
    range('v', '列频率 v', -9, 9, 5),
    range('phase', '相位', 0, 360, 0, 1, '°'),
    range('b', '亮度 B', 70, 185, 128),
    choice('center', '显示', '中心化|原始排列'),
  ],
  (s) => {
    let a = raster((x, y) => s.b + 68 * cos((TAU * (s.u * x + s.v * y)) / N + (s.phase * PI) / 180)),
      f = fft2(a),
      c = s.center === '中心化',
      q = spec(f, c);
    let zoom = raster((x, y) => q[((x + (c ? 55 : 119)) % 128) * 128 + ((y + (c ? 55 : 119)) % 128)], 19);
    let m = 128;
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
    return (
      row(
        photo('空间域条纹 · 128 × 128', a),
        photo('对数幅度谱 · 全图', q, '', true),
        photo('零频邻域 · 拖动频率点', zoom, pts + zone('freq', 26, 9, 208, 208, 'grab'), true),
      ) +
      note(
        `共轭频点 ±(${s.u}, ${s.v})`,
        `条纹周期 ${s.u || s.v ? fix(m / hypot(s.u, s.v)) + ' 像素' : '直流常量'}`,
        `原点直流 F(0,0) = <b>${fix(f[0][0] / N / N)}</b>`,
      )
    );
  },
  '实图像的二维傅里叶变换满足共轭对称性 F(u,v) = F*(−u,−v)，因此幅度谱关于原点对称；图像旋转时，频谱同步旋转相同角度。变换前对图像乘以 (−1)ˣ⁺ʸ，可将频谱原点平移到频率矩形中心 (M/2, N/2)；原点值 F(0,0) 即整幅图像的平均灰度（直流分量）。',
  { hint: '中图切换象限，右图始终以零频为中心', hit: { freq: freqHit } },
);

function hybrid(f, g, mode, phaseError = 0) {
  let a = amp(f),
    b = amp(g),
    r = rng(),
    jitter = seq(a.length, () => r() * 2 - 1),
    m = a.map((v, i) => (mode === '仅相位' ? +(v > 1e-7) : v));
  let p = raster((x, y, i) => {
    let j = ((N - x) % N) * N + ((N - y) % N);
    return (
      (mode === '仅幅度' ? 0 : Math.atan2(g[1][i], g[0][i])) +
      phaseError * PI * (j === i ? 0 : i < j ? jitter[i] : -jitter[j])
    );
  });
  return inverse([p.map((v, i) => m[i] * cos(v)), p.map((v, i) => m[i] * sin(v))]);
}
lesson(
  '6-2',
  '交换幅度谱与相位谱',
  '傅里叶系数可以拆成幅度与相位。幅度决定一个波贡献多少，相位决定它在什么位置达到峰值。取两幅图，将其中一幅的幅度与另一幅的相位重新组合，再进行逆变换。',
  tex`F=|F|e^{j\phi},\qquad g=\mathcal F^{-1}\!\left\{|F_A|\,e^{j\phi_B}\right\}`,
  [
    choice('b', '图 B', pics.join('|'), '建筑'),
    choice('mode', '重建', '交换相位|原样|仅相位|仅幅度'),
    range('noise', '相位扰动', 0, 100, 0, 1, '%'),
    range('offset', 'A 循环右移', 0, 127, 0),
  ],
  (s) => {
    let original = getImage(),
      a = raster((x, y) => original[x * N + ((y - s.offset + N) % N)]),
      b = imgs[s.b],
      f = fft2(a),
      g = fft2(b),
      swap = s.mode === '交换相位',
      da = amp(fft2(original)),
      db = amp(f);
    function reconstruct(f, g) {
      return norm(hybrid(f, swap ? g : f, s.mode, s.noise / 100));
    }
    const phase = (f) => shift(f[0].map((v, i) => 127.5 + (127.5 * Math.atan2(f[1][i], v)) / PI));
    return (
      row(
        photo('A · ' + (source || '摄影师'), a),
        photo('A · 对数幅度谱', spec(f)),
        photo('A · 相位谱', phase(f)),
      ) +
      row(
        photo('B · ' + s.b, b),
        photo(swap ? '幅度 A + 相位 B' : '重建 A', reconstruct(f, g)),
        photo(swap ? '幅度 B + 相位 A' : '重建 B', reconstruct(g, f)),
      ) +
      note(
        `右移 ${s.offset} px`,
        `A 幅度谱最大变化 ${(max(...da.map((x, i) => abs(x - db[i]))) / N / N).toExponential(2)}`,
      )
    );
  },
  '幅度谱记录了各个频率成分的能量强弱，相位谱决定了这些波在空间中的峰谷对齐位置——因此图像的主要轮廓与物体位置几乎都由相位谱决定。依据平移性质，空域循环平移只改变相位谱，幅度谱保持不变（差值在浮点误差内）。',
  { shared: true, hint: '共享图像 · 右移 A，留意幅度谱' },
);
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
lesson(
  '6-3',
  '卷积定理的两条计算路径',
  '卷积定理是连接空间域滤波与频率域滤波的纽带：空域卷积等价于频域相乘。上排直接在空域做周期卷积；下排将卷积核与图像分别做傅里叶变换，频谱逐点相乘后再做逆变换。点击模板元素可自定义系数，对比两条路径的数值结果。',
  tex`g=f*h=\mathcal F^{-1}\{F\cdot H\}`,
  [
    choice('kernel', '预设模板', '高斯|均值|拉普拉斯|Sobel|锐化'),
    range('coef', '选中系数', -4, 5, 0.25, 0.0625),
    choice('view', '结果显示', '直接截断|零值为灰|取绝对值'),
  ],
  (s) => {
    let a = getImage(),
      { f, h, out, b, diff } = cachedConv(a, s.k),
      j = s.x * N + s.y;
    let peak = max(1, ...out.map(abs));
    let disp = (arr) =>
      s.view === '零值为灰'
        ? arr.map((v) => clamp(128 + (127 * v) / peak))
        : s.view === '取绝对值'
          ? arr.map((v) => clamp((255 * abs(v)) / peak))
          : arr.map((v) => clamp(v));
    return (
      row(
        photo('① 空域输入 f', a, markPixel(s)),
        panel(
          '卷积核 h · 点击修改系数',
          matrix(
            s.k,
            3,
            19,
            5,
            74,
            (i) => i === s.i,
            (v) => fix(v, 4),
          ) + zone('coef', 19, 5, 222, 222),
          260,
          228,
        ),
        photo('空域卷积 f ∗ h', disp(out), markPixel(s)),
      ) +
      row(
        photo('② 频谱 |F(u, v)|', spec(f)),
        photo('传递函数 |H(u, v)|', spec(h)),
        photo('频域相乘逆变换 ℱ⁻¹{F·H}', disp(b), markPixel(s)),
      ) +
      note(
        `位置 (${s.x}, ${s.y})　空域 ${fix(out[j], 5)}　频域 ${fix(b[j], 5)}`,
        `全图最大绝对误差 <b>${diff.toExponential(2)}</b>`,
      )
    );
  },
  '两条计算路径均按周期边界计算，数值差仅来自浮点舍入（约 10⁻¹²）。显示高通或梯度类模板（如 Sobel、拉普拉斯）时可切换「零值为灰」或「取绝对值」，避免负响应被截断为纯黑。',
  {
    init: { k: kernels['高斯'], i: 4, x: 64, y: 64 },
    hint: '共享图像 · 点击核系数或拖动像素探针',
    shared: true,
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
  },
);
function rotShape(shape, angleDeg, w, h) {
  let th = (angleDeg * PI) / 180,
    c = cos(th),
    s = sin(th),
    eps = 1e-9;
  return raster((x, y) => {
    let dx = x - 64,
      dy = y - 64,
      rx = c * dx + s * dy,
      ry = -s * dx + c * dy;
    if (shape === '双条纹') return abs(rx) <= h / 2 + eps && abs(abs(ry) - w * 0.45) <= max(2, w * 0.18) + eps ? 240 : 12;
    if (shape === '十字架')
      return (abs(rx) <= max(2, h * 0.25) + eps && abs(ry) <= w / 2 + eps) ||
        (abs(ry) <= max(2, w * 0.25) + eps && abs(rx) <= h / 2 + eps)
        ? 240
        : 12;
    return abs(rx) <= h / 2 + eps && abs(ry) <= w / 2 + eps ? 240 : 12;
  });
}
lesson(
  '6-4',
  '二维频谱的旋转性与尺度变换',
  '二维傅里叶变换具有两条直观的几何性质：旋转图像 θ₀ 度，其中心化幅度谱同步旋转完全相同的 θ₀ 度；拉宽空域物体的尺寸，其频谱沿对应方向反而收窄（空宽频窄）。调节角度与长宽，同步观察频谱主瓣的转向与宽窄变化。',
  tex`f(ax,by)\iff\frac{1}{|ab|}F\!\left(\frac{u}{a},\frac{v}{b}\right),\qquad f(r,\theta+\theta_0)\iff F(\omega,\varphi+\theta_0)`,
  [
    choice('shape', '空域形状', '实心矩形|双条纹|十字架'),
    range('angle', '旋转角度 θ', 0, 180, 0, 5, '°'),
    range('w', '横向宽度 a', 6, 48, 12, 2),
    range('h', '纵向高度 b', 6, 48, 36, 2),
  ],
  (s) => {
    let img = rotShape(s.shape, s.angle, s.w, s.h),
      sp = spec(fft2(img)),
      th = (s.angle * PI) / 180,
      lx = 92 * sin(th),
      ly = 92 * cos(th),
      axisLine =
        line(130 - lx, 113 - ly, 130 + lx, 113 + ly, '#f59e0b', 1.2, '3 3') +
        line(130 - ly, 113 + lx, 130 + ly, 113 - lx, '#60a5fa', 1.3, '4 3');
    let rowSlice = seq(65, (i) => sp[64 * N + 32 + i]),
      colSlice = seq(65, (i) => sp[(32 + i) * N + 64]);
    return (
      row(
        photo(`空域 · ${s.shape}（θ = ${s.angle}°）`, img, axisLine),
        photo('中心化对数幅度谱 |F(u, v)|', sp, axisLine, true),
        panel(
          '中心频谱剖面（θ = 0° 时对照宽窄）',
          plot(
            [
              [rowSlice, blue],
              [colSlice, amber, '5 3'],
            ],
            {
              h: 224,
              hig: 255,
              ticks: [
                [0, -32],
                [32, 0],
                [64, 32],
              ],
              legendItems: [
                ['横向 v', blue],
                ['纵向 u', amber, '5 3'],
              ],
            },
          ),
          300,
          228,
        ),
      ) +
      note(
        `空域尺寸 宽 ${s.w} × 高 ${s.h} px`,
        `旋转角 <b>${s.angle}°</b>（频谱同步旋转 ${s.angle}°）`,
        s.w < s.h ? '空域竖长（高 > 宽）→ 频谱横宽（横向主瓣更宽）' : s.w > s.h ? '空域横宽（宽 > 高）→ 频谱竖长（纵向主瓣更宽）' : '空域宽高相等 → 频谱正交主瓣等宽',
      )
    );
  },
  '空域沿某方向拉宽（变化更缓慢、低频占比升高），频域沿对应方向便收窄；反之空域越细窄，频谱扩散得越宽。旋转不变性说明只需看频谱亮带的倾斜角度，就能直接读出空域纹理的主要走向。',
  { hint: '先旋转角度观察同步转向，再只调横向宽度观察“空宽频窄”' },
);
const filters = ['理想', '巴特沃思', '高斯'];
lesson(
  '7-1',
  '截止频率、冲激响应与振铃',
  '在频谱里突然切掉高频，空域里的阶跃就会出现起伏。把三种低通的传递函数、冲激响应和阶跃输出放在同一组坐标轴上，跟踪理想低通的负旁瓣与过冲。',
  tex`H_{\rm B}(D)=\frac{1}{1+(D/D_0)^{2n}},\quad H_{\rm G}(D)=e^{-D^2/(2D_0^2)}`,
  [
    range('d', '截止 D₀', 2, 32, 10),
    range('n', '巴特沃思阶数', 1, 6, 2),
    choice('type', '显示图像', filters.join('|')),
  ],
  (s) => {
    let colors = [red, blue, green],
      dashes = ['', '6 3', '8 3 2 3'],
      signal = seq(N, (i) => +(i >= 64)),
      step = signal.slice(),
      im = step.map(() => 0);
    fft(step, im);
    let curves = filters.map((name, i) => {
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
      return [seq(65, f), h.slice(96).concat(h.slice(0, 33)), r.slice(32, 97)];
    });
    let F = fft2(getImage('阶跃边缘')),
      mask = transfer((d) => low(d, s.d, s.type, s.n));
    return (
      row(
        ...['传递函数 H(D)', '空域冲激响应 h(x)', '单位阶跃输出（看振铃）'].map((t, i) =>
          panel(
            t,
            plot(
              curves.map((c, j) => [c[i], colors[j], dashes[j]]),
              {
                probe: i ? 32 : s.d,
                ticks: i
                  ? [
                      [0, -32],
                      [32, 0],
                      [64, 32],
                    ]
                  : [0, 32, 64],
                x: 41,
                hlines:
                  i === 0
                    ? [
                        [0.607, green, '0.607', '2 3'],
                        [0.5, blue, '0.5', '2 3'],
                      ]
                    : [],
                legendItems:
                  i === 0
                    ? filters.map((name, j) => [name, colors[j], dashes[j]])
                    : [],
              },
            ) +
              (i === 1 ? pillTxt(224, 152, '负旁瓣 (< 0)', red, 10.5, 'start') : '') +
              (i === 2 ? pillTxt(224, 30, '振铃过冲', red, 10.5, 'start') : ''),
            300,
            200,
          ),
        ),
      ) +
      note(
        ...filters.map(
          (k, i) =>
            `<span style="color:${colors[i]}">${k}低通 · 过冲 ${fix(max(0, max(...curves[i][2]) - 1) * 100, 1)}%</span>`,
        ),
      ) +
      row(
        photo('输入图像', getImage('阶跃边缘')),
        photo(
          s.type + '低通 H(u, v)',
          shift(mask).map((v) => v * 255),
        ),
        photo(s.type + '低通滤波结果', filtered(F, mask)),
      )
    );
  },
  '频域低通滤波器对应空域平滑滤波器，遵守「频窄空宽」规律：截止半径 D₀ 越小（频域通带越窄），对应空域冲激响应越宽、图像越模糊。在 D = D₀ 处，巴特沃思响应恒为 0.5（与阶数 n 无关），高斯约为 0.607。理想低通因频域陡峭截断导致空域冲激响应出现负旁瓣，振铃非常明显；二阶巴特沃思振铃轻微且平滑较好；高斯低通的空域冲激响应仍为处处为正的高斯函数，完全没有振铃。',
  { shared: true, hint: '共享图像 · 上排共用同一截止频率', example: { n: 6, d: 8, type: '理想' } },
);
lesson(
  '7-2',
  '从高通到高频加强',
  '低通结果保留缓慢变化的背景。用原图减去它，就能看到细节残差。纯高通丢弃了直流分量，通过常数 a 可以调节原图的保留比例，b 决定细节的贡献。',
  tex`H_{\rm hp}=1-H_{\rm lp},\qquad H_{\rm out}=a+bH_{\rm hp}`,
  [
    choice('type', '滤波器', filters.join('|'), '高斯'),
    choice('mode', '模式', '高通|高频提升|高频加强'),
    range('d', '截止 D₀', 1, 40, 9),
    range('a', '背景 a', 0, 1.5, 0, 0.1),
    range('b', '细节 b', 0, 3, 1, 0.1),
  ],
  (s) => {
    let a = getImage(),
      f = fft2(a),
      res = filtered(
        f,
        transfer((d) => 1 - low(d, s.d, s.type, 2)),
      ),
      out = a.map((v, i) => s.a * v + s.b * res[i]);
    return (
      row(
        photo('输入', a),
        photo(
          '有符号残差 · 零值为灰',
          res.map((v) => 128 + v),
        ),
        photo(`输出 · ${s.mode}`, out),
      ) +
      note(
        `H(0) = ${s.a}`,
        `输出均值 ${fix(mean(out))}`,
        `显示截断 ${fix((out.filter((x) => x < -0.00001 || x > 255.00001).length / out.length) * 100, 1)}%`,
      )
    );
  },
  '频域高通滤波器对应空域锐化滤波器（H_hp = 1 − H_lp）。纯高通把原点直流分量 F(0,0) 滤除，导致结果背景几乎变黑；高频提升滤波 H_hb = (A−1) + H_hp 通过把原图加回结果保留背景；高频加强滤波 H_hfe = a + bH_hp 加常数 a 使零频率不被滤除，并令 b > 1 进一步加强高频边缘。',
  {
    shared: true,
    hint: '共享图像 · 切换模式后微调权重',
    change: (s, k) => {
      if (k === 'mode') {
        s.a = s.mode === '高通' ? 0 : 1;
        s.b = s.mode === '高频加强' ? 1.8 : 1;
      } else if (k === 'a' || k === 'b') s.mode = s.b !== 1 ? '高频加强' : s.a === 0 ? '高通' : '高频提升';
    },
  },
);
