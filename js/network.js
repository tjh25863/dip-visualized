'use strict';
function receptive(s) {
  let mid = s.pool === '2 × 2 池化',
    sizes = mid ? [14, 12, 6, 4] : [11, 9, 7, 5],
    n = sizes[3],
    x = floor(s.a * n),
    y = floor(s.b * n),
    areas = [[x, y, 1]];
  for (let j = 2; j >= 0; j--) {
    let [u, v, w] = areas[0],
      shrink = mid && j === 1;
    areas.unshift(shrink ? [u * 2, v * 2, w * 2] : [u, v, w + 2]);
  }
  if (matchMedia('(max-width:680px)').matches) {
    let list = sizes.map((size, i) => {
      let [u, v, w] = areas[i],
        b = 128 / size;
      return panel(
        ['输入', '卷积', '卷积', '卷积'].map((n, j) => (j === 2 && mid ? '池化' : n))[i] +
          ' · ' +
          w +
          ' × ' +
          w,
        box(14 + v * b, 5 + u * b, w * b, w * b, pale) +
          gridAt(14, 5, size, size, b) +
          box(14 + v * b, 5 + u * b, w * b, w * b, 'none', blue, 2) +
          (i === 3 ? zone('hover', 14, 5, 128, 128) : ''),
        156,
        142,
      );
    });
    return (
      row(...list.slice(0, 2)) +
      row(...list.slice(2)) +
      note('按行阅读，拖动右下输出', `输入感受野 <b>${areas[0][2]} × ${areas[0][2]}</b>`)
    );
  }
  let g = '',
    last;
  sizes.forEach((n, i) => {
    let [u, v, w] = areas[i],
      b = 160 / n,
      left = 16 + i * 217,
      top = 57,
      r = [left + v * b, top + u * b, w * b];
    g +=
      txt(
        left + 80,
        21,
        [`输入 ${n} × ${n}`, '卷积 3 × 3', mid ? '池化 2 × 2' : '卷积 3 × 3', '卷积 3 × 3'][i],
        ink,
        16,
      ) +
      box(r[0], r[1], r[2], r[2], pale) +
      gridAt(left, top, n, n, b) +
      box(...r, r[2], 'none', blue, 2) +
      txt(left + 80, 242, `${w} × ${w}`, blue, 17, 'middle', mono);
    if (last)
      for (let k = 0; k < 2; k++) {
        let Y = r[1] + k * r[2],
          Z = last[1] + k * last[2],
          X = left - 32 + k * 8;
        g +=
          path(
            [
              [r[0], Y],
              [X, Y],
              [X, Z],
            ],
            blue,
            1.3,
            'none',
            '4 3',
          ) + arrow(X, Z, last[0] + last[2], Z, blue, 1.3, 5);
      }
    last = r;
  });
  return (
    svg(845, 265, g + zone('hover', 667, 57, 160, 160), '感受野回溯') +
    note(
      `输出位置 (${x}, ${y})`,
      `逐层回溯：${areas
        .slice()
        .reverse()
        .map((a) => `${a[2]}×${a[2]}`)
        .join(' → ')}`,
      `输入感受野 <b>${areas[0][2]} × ${areas[0][2]}</b>`,
    )
  );
}
const moveRF = (s, x, y) => {
  s.a = min(0.9999, y);
  s.b = min(0.9999, x);
};
lesson(
  '9-1',
  '逐层回溯感受野',
  '一个输出神经元能接收到哪些输入像素的信息？从输出层选一个神经元，依次沿依赖关系向左追踪。使用有效卷积，令 r 表示感受野边长，j 表示相邻神经元在输入上跨过的距离。',
  tex`r_l=r_{l-1}+(k_l-1)j_{l-1},\qquad j_l=s_lj_{l-1}`,
  [choice('pool', '中间层', '3 × 3 卷积|2 × 2 池化')],
  receptive,
  'CNN 的某一层结点只与上一层的局部图像块相连，浅层感受野小、注重局部边缘，深层感受野大、注重全局语义。两层步长 1 的 3 × 3 卷积就能获得与单层 5 × 5 相同的感受野，但权重数从 25C² 降到 18C²，且多经过一次非线性激活；中间加入步长 2 的池化更能快速增大感受野。',
  {
    init: { a: 0.51, b: 0.51 },
    hint: '拖动输出位置，追踪蓝色区域',
    hit: { hover: moveRF },
    hover: moveRF,
    play: (s, d) => {
      let n = s.pool[0] === '2' ? 4 : 5,
        j = (floor(s.a * n) * n + floor(s.b * n) + d + n * n) % (n * n);
      s.a = (floor(j / n) + 0.5) / n;
      s.b = ((j % n) + 0.5) / n;
    },
  },
);
function cnnSize(s) {
  let w = 7,
    p = s.pad,
    t = s.stride,
    k = +s.k,
    n = outSize(w, k, p, t),
    j = s.j % (n * n),
    x = floor(j / n),
    y = j % n,
    conv = s.kind === '卷积',
    cin = s.cin,
    cout = conv ? s.cout : cin;
  let at = (i, b, c = 0) =>
    i < p || b < p || i >= w + p || b >= w + p ? 0 : (((i - p) * 7 + b - p + 3 * c) % 9) + 1;
  let kernel = (i, c) => ((i + c) % 3) - 1,
    layer = min(s.layer, cin) - 1;
  const contributions = (u, v) =>
    seq(cin, (c) => sum(raster((i, b, z) => at(u * t + i, v * t + b, c) * kernel(z, c), k)));
  function compute(u, v) {
    let vals = raster((i, b) => at(u * t + i, v * t + b, layer), k);
    return conv
      ? sum(contributions(u, v)) + (s.bias === '计入' ? 1 : 0)
      : s.kind === '最大池化'
        ? max(...vals)
        : fix(mean(vals), 2);
  }
  let b = 210 / (w + 2 * p),
    e = 210 / n,
    params = conv ? (k * k * cin + +(s.bias === '计入')) * cout : 0;
  return (
    row(
      panel(
        `输入 7 × 7 × ${cin} · 通道 ${layer + 1}`,
        matrix(raster(at2, w + 2 * p), w + 2 * p, 20, 4, b, (i) => {
          let r = floor(i / (w + 2 * p)),
            c = i % (w + 2 * p);
          return !at(r, c) ? '#edf0f5' : r >= x * t && r < x * t + k && c >= y * t && c < y * t + k;
        }) + box(20 + y * t * b, 4 + x * t * b, k * b, k * b, 'none', blue, 2),
        250,
        224,
      ),
      panel(
        conv ? `卷积核 ${k} × ${k} × ${cin}` : '池化窗口',
        matrix(
          raster((i, b, z) => (conv ? kernel(z, layer) : at(x * t + i, y * t + b, layer)), k),
          k,
          45,
          24,
          160 / k,
        ) + txt(125, 209, conv ? `第 1 个核的第 ${layer + 1} 个切片` : s.kind, gray, 13),
        250,
        224,
      ),
      panel(
        `输出 ${n} × ${n} × ${cout} · 通道 ${conv ? 1 : layer + 1}`,
        matrix(
          raster((i, j) => compute(i, j), n),
          n,
          20,
          4,
          e,
          (i) => i === j,
        ) + zone('pick', 20, 4, 210, 210),
        250,
        224,
      ),
    ) +
    note(
      `⌊(7 − ${k} + 2×${p}) / ${t}⌋ + 1 = <b>${n}</b>`,
      `输出 (${x}, ${y}) = ${compute(x, y)}`,
      `参数量 ${params}`,
      conv ? `${cout} 个核，每个深度 ${cin}` : '各通道独立处理',
    ) +
    (conv
      ? note(
          '各输入通道贡献',
          contributions(x, y)
            .map((v, i) => (i === layer ? `<b>(${v})</b>` : `(${v})`))
            .join(' + ') +
            (s.bias === '计入' ? ' + 1' : '') +
            ' = ' +
            compute(x, y),
        )
      : '')
  );
  function at2(i, j) {
    return at(i, j, layer);
  }
}
lesson(
  '9-2',
  '填充、步长与多通道卷积',
  '灰底是补入的零。将步长调成 2，观察窗口怎样跳过一列，末尾放不下的部分会舍去。普通卷积对每个输入通道分别乘加，再把通道贡献相加，生成一个输出通道。',
  tex`W_{\rm out}=\left\lfloor\frac{W-K+2P}{S}\right\rfloor+1,\qquad N_{\rm weight}=K^2 C_{\rm in}C_{\rm out}`,
  [
    choice('kind', '操作', '卷积|最大池化|平均池化'),
    choice('k', '边长', '3|2|5'),
    range('pad', '填充', 0, 2, 1),
    range('stride', '步长', 1, 3, 1),
    range('cin', '输入通道', 1, 4, 3),
    range('layer', '查看切片', 1, 4, 1),
    range('cout', '卷积核数', 1, 16, 8),
    choice('bias', '偏置', '忽略|计入'),
  ],
  cnnSize,
  '牢记课件三条铁律：① 单个卷积核尺寸为 K × K × C_in（深度必须等于输入通道数），共 C_out 个核，参数量 K² C_in C_out（课程默认不计偏置）；② 奇数核步长 1 保持尺寸不变时，补零圈数 P = (K − 1) / 2；③ 最大池化增大感受野、缩小尺寸并保留显著特征，且池化层没有可学习参数（参数量为 0）。',
  {
    init: { j: 8 },
    hint: '点击右侧输出，或逐步滑动窗口',
    change: (s, k) => {
      s.layer = min(s.layer, s.cin);
      if (k !== 'layer') s.j = 0;
    },
    play: (s, d) => cycle('j', outSize(7, +s.k, s.pad, s.stride) ** 2)(s, d),
    hit: {
      pick: (s, x, y) => {
        let n = outSize(7, +s.k, s.pad, s.stride);
        s.j = min(n - 1, floor(y * n)) * n + min(n - 1, floor(x * n));
      },
    },
  },
);
const acts = [
  ['Sigmoid', blue, (x) => 1 / (1 + exp(-x)), (v) => v * (1 - v), ''],
  ['Tanh', green, Math.tanh, (v) => 1 - v * v, '6 3'],
  ['ReLU', amber, (x) => max(0, x), (v) => +(v > 0), '8 3 2 3'],
];
lesson(
  '9-3',
  '激活函数与梯度饱和',
  '激活函数（激发函数）负责向网络引入非线性，使多层网络具备拟合复杂边界的表达能力。左侧是函数值，右侧是一阶导数（局部斜率）。把输入 z 移向两端红底饱和区，观察反向传播链式求导时梯度连乘的迅速衰减。',
  tex`\sigma'(z)=\sigma(z)(1-\sigma(z)),\qquad \tanh'(z)=1-\tanh^2(z)`,
  [range('z', '输入 z', -6, 6, 1, 0.1), range('n', '连乘层数', 1, 20, 6)],
  (s) => {
    let baseOpts = {
      w: 380,
      h: 235,
      probe: round((s.z + 6) * 10),
      ticks: [
        [0, -6],
        [30, -3],
        [60, 0],
        [90, 3],
        [120, 6],
      ],
      hit: 'z',
    };
    return (
      row(
        ...[0, 1].map((i) =>
          panel(
            i ? '一阶导数（反向传播局部斜率）' : '激活函数输出值',
            plot(
              acts.map(([, c, f, g, d]) => [seq(121, (j) => (i ? g(f(j / 10 - 6)) : f(j / 10 - 6))), c, d]),
              {
                ...baseOpts,
                bands: i
                  ? [
                      [0, 30, '#fef2f2', '饱和区'],
                      [90, 120, '#fef2f2', '饱和区'],
                    ]
                  : [],
                hlines: i ? [[0.25, blue, 'Sigmoid 最大 0.25', '2 3']] : [],
                legendItems: !i ? acts.map(([name, c, , , d]) => [name, c, d]) : [],
                legendAlign: 'left',
              },
            ),
            380,
            235,
          ),
        ),
      ) +
      note(
        ...acts.map(
          ([name, c, f, g]) =>
            `<span style="color:${c}">${name}　斜率 ${fix(g(f(s.z)), 4)}　${s.n} 层连乘 ${(g(f(s.z)) ** s.n).toExponential(1)}</span>`,
        ),
      )
    );
  },
  '反向传播通过链式求导逐层相乘：Sigmoid 的最大导数仅为 0.25，进入两端红底饱和区后导数更趋近 0，多层连乘很快导致梯度消失；Tanh 同样在两端饱和；ReLU 在正半轴斜率恒为 1，有效缓解梯度消失并加快收敛。',
  {
    hint: '拖动探针，比较导数连乘的数量级',
    hit: { z: (s, x) => (s.z = fix(12 * x - 6, 1)) },
    example: { z: 5, n: 12 },
  },
);
lesson(
  '9-4',
  '残差连接与瓶颈结构',
  '让输入输出保持同样的空间尺寸与通道数。比较直接做一次 3 × 3 卷积，以及先用 1 × 1 降维、处理后再升维的 Bottleneck。沿蓝线观察输入怎样绕过变换分支。',
  tex`y=F(x)+x,\qquad \frac{\partial y}{\partial x}=J_F(x)+I`,
  [
    range('c', '输入输出通道 C', 64, 512, 256, 64),
    range('b', '中间通道 B', 16, 256, 64, 16),
    choice('side', '特征图边长', '28|56|112', '56'),
  ],
  (s) => {
    let c = s.c,
      b = s.b,
      full = 9 * c * c,
      bottle = 2 * c * b + 9 * b * b;
    let block = (x, y, k, u, v) => {
      let h = 25 + (42 * v) / 512;
      return (
        box(x - 66, y - h / 2, 132, h, white, ink, 1.4) +
        txt(x, y, k, ink, 16, 'middle', mono) +
        txt(x, y + 49, `${u} → ${v}`, gray, 15, 'middle', mono)
      );
    };
    let g =
      txt(18, 22, '方案 A · 直接卷积', gray, 14.5, 'start', sans, 'font-weight="600"') +
      txt(18, 122, '方案 B · ResNet 残差瓶颈（Bottleneck）', gray, 14.5, 'start', sans, 'font-weight="600"');
    for (let y of [56, 204])
      g +=
        txt(39, y, 'x', ink, 20, 'middle', serif, 'font-style="italic"') +
        txt(755, y, 'y', ink, 20, 'middle', serif, 'font-style="italic"');
    let barMax = max(full, bottle);
    g +=
      arrow(57, 56, 314, 56) +
      block(380, 56, '3 × 3', c, c) +
      arrow(446, 56, 737, 56) +
      arrow(57, 204, 124, 204) +
      path(
        [
          [124, 158],
          [124, 150],
          [636, 150],
          [636, 158],
        ],
        gray,
        1.1,
      ) +
      pillTxt(380, 150, '残差分支 F(x)：1×1 降维 → 3×3 卷积 → 1×1 升维', gray, 12) +
      block(190, 204, '1 × 1', c, b) +
      arrow(256, 204, 314, 204) +
      block(380, 204, '3 × 3', b, b) +
      arrow(446, 204, 504, 204) +
      block(570, 204, '1 × 1', b, c) +
      arrow(636, 204, 681, 204) +
      dotAt(696, 204, 15, white, ink, 1.5) +
      txt(696, 204, '+', ink, 22) +
      arrow(711, 204, 737, 204) +
      dotAt(88, 204, 3.5, blue) +
      path(
        [
          [88, 204],
          [88, 294],
          [696, 294],
        ],
        blue,
        1.8,
      ) +
      arrow(696, 294, 696, 219, blue, 1.8) +
      txt(390, 281, '恒等映射（跳跃连接 + x）', blue, 13.5) +
      txt(18, 329, '参数量对比', gray, 13, 'start') +
      box(108, 320, (500 * full) / barMax, 11, '#cbd5e1', ink, 0.8) +
      txt(618, 325, `直接 ${full.toLocaleString()}`, ink, 12, 'start', mono) +
      box(108, 336, (500 * bottle) / barMax, 11, pale, blue, 1.1) +
      txt(618, 341, `瓶颈 ${bottle.toLocaleString()} (${fix((100 * bottle) / full, 1)}%)`, blue, 12, 'start', mono);
    if (matchMedia('(max-width:680px)').matches) {
      const block = (x, y, k, m, n) =>
        box(x - 51, y, 102, 49, white, ink) +
        txt(x, y + 13, k, ink, 14) +
        txt(x, y + 33, m + ' → ' + n, gray, 12, 'middle', mono);
      g =
        txt(66, 14, '直接卷积') +
        txt(218, 14, '残差瓶颈') +
        arrow(66, 34, 66, 133) +
        block(66, 133, '3 × 3', c, c) +
        arrow(66, 182, 66, 284) +
        arrow(205, 34, 205, 60) +
        block(205, 60, '1 × 1', c, b) +
        arrow(205, 109, 205, 133) +
        block(205, 133, '3 × 3', b, b) +
        arrow(205, 182, 205, 206) +
        block(205, 206, '1 × 1', b, c) +
        arrow(205, 255, 205, 274) +
        dotAt(205, 287, 13, white, ink) +
        txt(205, 287, '+') +
        arrow(205, 300, 205, 313) +
        path(
          [
            [205, 42],
            [278, 42],
            [278, 287],
          ],
          blue,
          2,
        ) +
        arrow(278, 287, 218, 287, blue, 2) +
        dotAt(205, 42, 3, blue);
    }
    return (
      svg(...(matchMedia('(max-width:680px)').matches ? [300, 320] : [790, 360]), g, '卷积与残差瓶颈结构') +
      note(
        `直接 3×3 参数量 ${full.toLocaleString()}`,
        `Bottleneck 参数量 ${bottle.toLocaleString()}`,
        `压缩比 <b>${fix(full / bottle)}×</b>`,
        `乘加计算量 ${fix((full * s.side * s.side) / 1e6, 1)} → ${fix((bottle * s.side * s.side) / 1e6, 1)} M`,
      )
    );
  },
  'ResNet 的两大核心优势分工明确：① 残差连接（跳跃连接 + x）使求导恒含单位项 +I，有效防止深层梯度消失，同时赋予网络恒等映射能力（深层至少不劣于浅层，解决网络退化）；② Bottleneck 瓶颈结构先用 1 × 1 降维、在低维通道上做 3 × 3 卷积、再用 1 × 1 升维，在保持输入输出尺寸与通道不变的前提下大幅减少参数量和计算量。',
  { hint: '保持输出尺寸不变，调整通道数', example: { c: 128, b: 128 } },
);
