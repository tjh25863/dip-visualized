'use strict';

// =========================================================================
// 9.1 局部连接、权值共享与感受野
// =========================================================================
function receptive(s) {
  let mid = s.pool === '2 × 2 池化',
    sizes = mid ? [14, 12, 6, 4] : [11, 9, 7, 5],
    n = sizes[3],
    x = min(n - 1, floor(s.a * n)),
    y = min(n - 1, floor(s.b * n)),
    areas = [[x, y, 1]];
  for (let j = 2; j >= 0; j--) {
    let [u, v, w] = areas[0],
      shrink = mid && j === 1;
    areas.unshift(shrink ? [u * 2, v * 2, w * 2] : [u, v, w + 2]);
  }
  rt(s).rf = { x, y, areas, mid };
  if (matchMedia('(max-width:680px)').matches) {
    let list = sizes.map((size, i) => {
      let [u, v, w] = areas[i],
        b = 128 / size;
      return panel(
        ['输入', '卷积', '卷积', '卷积'].map((name, j) => (j === 2 && mid ? '池化' : name))[i] + ` · ${w}×${w}`,
        box(14 + v * b, 5 + u * b, w * b, w * b, pale) +
          gridAt(14, 5, size, size, b) +
          box(14 + v * b, 5 + u * b, w * b, w * b, 'none', blue, 2) +
          (i === 3 ? zone('hover', 14, 5, 128, 128) : ''),
        156,
        142,
      );
    });
    return row(...list.slice(0, 2)) + row(...list.slice(2)) + note(`输入感受野 <b>${areas[0][2]} × ${areas[0][2]}</b>`);
  }
  let g = '',
    last;
  sizes.forEach((nSz, i) => {
    let [u, v, w] = areas[i],
      b = 160 / nSz,
      left = 16 + i * 217,
      top = 57,
      r = [left + v * b, top + u * b, w * b];
    g +=
      txt(
        left + 80,
        21,
        [`输入 ${nSz}×${nSz}`, '第 1 层 3×3 卷积', mid ? '第 2 层 2×2 池化' : '第 2 层 3×3 卷积', '第 3 层 3×3 卷积'][i],
        ink,
        14.5,
        'middle',
        sans,
        'font-weight="600"',
      ) +
      box(r[0], r[1], r[2], r[2], pale) +
      gridAt(left, top, nSz, nSz, b) +
      box(...r, r[2], 'none', blue, 2) +
      txt(left + 80, 242, `覆盖 ${w} × ${w}`, blue, 15.5, 'middle', mono);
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
    svg(845, 265, g + zone('hover', 667, 57, 160, 160, 'pointer'), '感受野逐层回溯') +
    note(
      `输出结点 (${x}, ${y})`,
      `逐层回溯范围：${areas
        .slice()
        .reverse()
        .map((a) => `${a[2]}×${a[2]}`)
        .join(' → ')}`,
      `原图感受野 <b>${areas[0][2]} × ${areas[0][2]}</b>`,
    )
  );
}
const moveRF = (s, x, y) => {
  s.a = min(0.9999, y);
  s.b = min(0.9999, x);
};

lesson('9-1', '局部连接、权值共享与感受野', {
  stars: 2,
  kind: 'observe',
  hint: '在最右输出图移动或点选格子，追溯原图感受野',
  why: '全连接神经网络把图像展平后参数量极大且易过拟合；卷积神经网络通过局部连接与权值共享减少参数，并逐层扩大感受野。',
  principle: [
    '把 5 × 5 输入映射到 3 × 3 输出：全连接层需 25 × 9 = 225 个权重；若每个输出只连局部 3 × 3 邻域（局部连接），权重减至 81；若所有空间位置共用同一枚 3 × 3 卷积核（<b>权值共享</b>），仅需 9 个权重。',
    '<b>感受野</b>指某一层特征图上的单个结点在原图上所能看到的区域大小。浅层感受野小、关注局部边缘纹理，经过多层卷积或池化后感受野逐层增大，能够汇聚全局语义。',
  ],
  guide: '在最右层移动选框观察蓝色覆盖区域如何逐层展开；把第 2 层切换为 2×2 池化，对比最终感受野边长的变化。',
  presets: [
    { label: '三层 3×3 卷积（7×7）', state: { pool: '3 × 3 卷积', a: 0.51, b: 0.51 } },
    { label: '插入 2×2 池化（8×8）', state: { pool: '2 × 2 池化', a: 0.51, b: 0.51 } },
  ],
  controls: [choice('pool', '第 2 层类型', '3 × 3 卷积|2 × 2 池化')],
  init: { a: 0.51, b: 0.51 },
  hit: { hover: moveRF },
  hover: moveRF,
  play: (s, d) => {
    let n = s.pool[0] === '2' ? 4 : 5,
      j = (floor(s.a * n) * n + floor(s.b * n) + d + n * n) % (n * n);
    s.a = (floor(j / n) + 0.5) / n;
    s.b = ((j % n) + 0.5) / n;
  },
  params: [
    {
      key: 'pool',
      name: '第 2 层类型',
      meaning: '对比步长 1 的卷积与步长 2 的池化对感受野的影响',
      effect: '插入步长 2 池化后，后续层在原图上的跨度翻倍',
      watch: '最左输入图的蓝色覆盖尺寸',
    },
  ],
  draw: receptive,
  narrate: (s) => {
    const { areas, mid } = rt(s).rf;
    return `从输出结点回溯到输入层，各层覆盖边长依次为 <b>${areas
      .slice()
      .reverse()
      .map((a) => a[2])
      .join(
        '、',
      )}</b>。${mid ? '步长为 2 的池化将 3×3 映射为 6×6，再经首层 3×3 卷积后感受野达到 8×8。' : '每经过一层 3×3 卷积，感受野边长增加 2，三层合计 7×7。'}`;
  },
  formula: tex`r_l=r_{l-1}+(k_l-1)j_{l-1},\qquad j_l=s_l\,j_{l-1}\qquad(r_0=1,\ j_0=1)`,
  symbols: 'rₗ 为第 l 层感受野边长，kₗ、sₗ 为该层核边长与步长，jₗ 为相邻结点在原图上的跨度。',
});

// =========================================================================
// 9.2 卷积输出尺寸、填充与步长
// =========================================================================
lesson('9-2', '卷积输出尺寸、填充与步长', {
  stars: 3,
  kind: 'compute',
  calcOpen: true,
  hint: '调节输入边长、核大小、填充 P 与步长 S，或点选输出格',
  why: '卷积核沿一行能放下多少次？这取决于输入边长、核的大小、边界补了几圈零，以及每次移动的距离。移动距离称为步长（Stride），边界补零的宽度称为填充量（Padding）。',
  principle: [
    '输入边长 W 两侧各补 P 圈 0 后总宽变为 W + 2P。放入宽度 K 的卷积核后，还能向右移动 W + 2P − K 格；每步跨越 S 格，完整步数为 ⌊(W + 2P − K)/S⌋，再加上起始位置本身，即得输出边长公式中的「+ 1」。',
    '当步长 S = 1 且卷积核边长 K 为奇数时，取 <b>P = (K − 1) / 2</b> 可使输出尺寸与输入相同（如 3×3 核取 P = 1，5×5 核取 P = 2，11×11 核取 P = 5）。',
  ],
  guide: '先看左图一维滑尺数出能放下多少次卷积核；切到「末尾余格舍弃」查看除不尽的红底格为何不产生输出。',
  presets: [
    { label: '保尺寸 (K=3, P=1)', state: { w: 7, k: '3', p: 1, t: 1, j: 0 } },
    { label: '步长 2 (W=7 → 4)', state: { w: 7, k: '3', p: 1, t: 2, j: 0 } },
    { label: '末尾余格舍弃', state: { w: 8, k: '3', p: 0, t: 2, j: 2 } },
    { label: '5×5 核保尺寸 (P=2)', state: { w: 7, k: '5', p: 2, t: 1, j: 0 } },
  ],
  controls: [
    range('w', '输入边长 W', 5, 9, 8),
    choice('k', '卷积核 K', '2|3|5', '3'),
    range('p', '四周补零 P', 0, 2, 0),
    range('t', '滑动步长 S', 1, 3, 2),
  ],
  init: { j: 0 },
  change: (s, key) => {
    if (key !== '__preset') s.j = 0;
  },
  play: (s, d) => cycle('j', outSize(s.w, +s.k, s.p, s.t) ** 2)(s, d),
  hit: {
    pick: (s, x, y) => {
      let n = outSize(s.w, +s.k, s.p, s.t);
      s.j = min(n - 1, floor(y * n)) * n + min(n - 1, floor(x * n));
    },
  },
  params: [
    {
      key: 'w',
      name: '输入边长 W',
      meaning: '原始输入特征图的宽与高',
      effect: 'W 增大使输出尺寸增大，不改变卷积核参数量',
      watch: '左图白色格总数与右图输出尺寸',
    },
    { key: 'k', name: '卷积核 K', meaning: '卷积窗口的边长', effect: '不补零时 K 越大输出收缩越多', watch: '左图蓝杠宽度' },
    {
      key: 'p',
      name: '补零圈数 P',
      meaning: '在输入四周各填 P 圈 0（灰底格）',
      effect: '补偿边缘收缩，保持尺寸并保留边界信息',
      watch: '左图两端灰色 0 格数量',
    },
    {
      key: 't',
      name: '滑动步长 S',
      meaning: '每次滑动跨越的格数',
      effect: 'S 增大使输出缩小，末尾不足一步的余格被舍弃',
      watch: '左图蓝杠间距与末尾红格',
    },
  ],
  draw: (s) => {
    let W = s.w,
      K = +s.k,
      P = s.p,
      S = s.t,
      total = W + 2 * P,
      n = outSize(W, K, P, S),
      rem = (total - K) % S,
      lastEnd = (n - 1) * S + K;
    let j = s.j % (n * n),
      ox = floor(j / n),
      oy = j % n;
    rt(s).sz = { W, K, P, S, total, n, rem, ox, oy };

    const small = isNarrowScreen(),
      rulerWidth = small ? 310 : 380,
      bottom = max(212, 58 + n * 18);
    let cw = min(28, (rulerWidth - 32) / total),
      x0 = (rulerWidth - cw * total) / 2;
    let oneD =
      repeat(total, (i) => {
        let isPad = i < P || i >= W + P,
          isDrop = i >= lastEnd;
        return (
          box(x0 + i * cw, 10, cw, 26, isDrop ? rose : isPad ? '#edf0f5' : white, isDrop ? red : gray, isDrop ? 1.4 : 1) +
          txt(x0 + i * cw + cw / 2, 23, isPad ? '0' : i + 1 - P, isDrop ? red : isPad ? gray : ink, 12.5, 'middle', mono)
        );
      }) +
      repeat(n, (i) => {
        let active = i === oy;
        return (
          box(x0 + i * S * cw, 46 + i * 18, K * cw, 13, active ? blue : pale, blue, active ? 1.6 : 1) +
          txt(x0 + i * S * cw + (K * cw) / 2, 52.5 + i * 18, i + 1, active ? white : blue, 12)
        );
      }) +
      (rem > 0
        ? txt(rulerWidth / 2, bottom, `余下 ${rem} 格不足一步（S=${S}），舍弃红格`, red, 12)
        : txt(rulerWidth / 2, bottom, `末尾对齐，无余格舍弃（共放下 ${n} 次）`, green, 12));

    let b2 = 176 / total,
      e2 = 176 / n;
    let in2d =
      matrix(
        raster((r, c) => (r < P || c < P || r >= W + P || c >= W + P ? 0 : '·'), total),
        total,
        14,
        14,
        b2,
        (i) => {
          let r = floor(i / total),
            c = i % total;
          if (r >= ox * S && r < ox * S + K && c >= oy * S && c < oy * S + K) return true;
          if (r >= lastEnd || c >= lastEnd) return rose;
          return r < P || c < P || r >= W + P || c >= W + P ? '#edf0f5' : false;
        },
        (v) => v,
      ) + box(14 + oy * S * b2, 14 + ox * S * b2, K * b2, K * b2, 'none', blue, 2);

    let out2d =
      matrix(
        seq(n * n, (i) => (n > 7 ? (i === j ? '●' : '') : `${floor(i / n)},${i % n}`)),
        n,
        214,
        14,
        e2,
        (i) => i === j,
        (v) => v,
      ) + zone('pick', 214, 14, 176, 176, 'pointer');

    return (
      row(
        panel(`一维滑动（总宽 ${W}+2×${P}=${total}）`, oneD, rulerWidth, bottom + 16),
        ...(small
          ? [
              panel(`补零后 ${total}×${total}，蓝框是当前窗口`, in2d, 204, 198),
              panel(`输出 ${n}×${n}，选中 (${ox},${oy})`, `<g transform="translate(-200,0)">${out2d}</g>`, 204, 198),
            ]
          : [
              panel(
                `二维视图：${total}×${total} → ${n}×${n}（点右格）`,
                in2d +
                  arrow(194, 102, 210, 102, blue, 1.5, 5) +
                  out2d +
                  txt(102, 208, '补零输入（蓝框=当前窗）', gray, 11.5) +
                  txt(302, 208, `输出 ${n}×${n}（选中 (${ox},${oy})）`, blue, 11.5),
                400,
                228,
              ),
            ]),
      ) +
      note(
        `⌊(${W} − ${K} + 2×${P}) ÷ ${S}⌋ + 1 = ⌊${total - K} ÷ ${S}⌋ + 1 = <b>${n}</b>`,
        `二维输出形状 <b>${n} × ${n}</b>`,
        rem ? `<span style="color:${red}">末尾舍弃 ${rem} 列/行</span>` : `<span style="color:${green}">刚好整除，无余格</span>`,
      )
    );
  },
  narrate: (s) => {
    let { W, K, P, S, total, n, rem } = rt(s).sz;
    return `补零后边长为 ${W} + 2×${P} = <b>${total}</b>，减去核宽 ${K} 余 ${total - K} 格；按步长 S = ${S} 可完整移动 ${n - 1} 次，连同初始位置共输出 <b>${n}</b> 格。${rem ? `末尾余下 ${rem} 格不足一步，向下取整后舍弃。` : W === n ? '输出与输入边长相等（保尺寸填充）。' : '末尾恰好对齐边界。'}`;
  },
  calcDetail: (s) => {
    let { W, K, P, S, total, n, rem } = rt(s).sz;
    return `<div class="calc">W_out = ⌊(${W} − ${K} + 2×${P}) / ${S}⌋ + 1 = ⌊${total - K} / ${S}⌋ + 1 = ${n - 1}${rem ? `（余 ${rem} 格舍弃）` : ''} + 1 = <b>${n}</b></div>`;
  },
  formula: tex`W_{\rm out}=\left\lfloor\frac{W-K+2P}{S}\right\rfloor+1,\qquad \text{保尺寸（}S=1\text{）}:\ P=\frac{K-1}{2}`,
  symbols: 'W 为输入边长，K 为核边长，P 为单侧补零圈数，S 为步长，⌊·⌋ 表示向下取整。',
  related: ['9-3', '多通道卷积与池化'],
});

// =========================================================================
// 9.3 多通道卷积与池化
// =========================================================================
lesson('9-3', '多通道卷积与池化', {
  stars: 3,
  kind: 'compute',
  calcOpen: true,
  hint: '调整通道数、卷积核个数与输入边长，比较输出尺寸和权重数',
  why: '一张 RGB 图像有红、绿、蓝三个通道。用一枚卷积核处理它，为什么只得到一张特征图？用同样大小的窗口做池化，为什么还能保留三张？',
  principle: [
    '这里用一组小矩阵演示一处窗口的计算。改变 K 时，输入窗口和权重切片一起改变。',
    '对 C_in 个通道的输入做 K × K 卷积时，一枚三维卷积核包含 C_in 张 K × K 权重切片（共 K² · C_in 个权重），分别与各输入通道乘加后再跨通道求和，得到 1 张输出特征图上的一个像素。',
    '配置 C_out 枚独立卷积核就会得到 C_out 张输出特征图，按课件习惯（不计偏置）本层总参数量为 <b>K² · C_in · C_out</b>，与输入特征图的宽高 W 无关。',
    '<b>最大池化</b>在各通道内独立取局部窗口最大值，可增大感受野、缩小尺寸以减少后续层参数量，并增强对微小平移的鲁棒性；池化层参数量恒为 0。',
  ],
  guide: '先只改变输入边长 W（32 改 64），核对输出形状变化而权重数不变；再分别改输入通道 C_in 和卷积核个数 C_out，观察总参数量变化。',
  presets: [
    { label: 'RGB · 16 核', state: { kind: '卷积', k: '3', cin: 3, cout: 16, winW: 32, stride: 1, bias: '忽略' } },
    { label: '步长改为 2', state: { kind: '卷积', k: '3', cin: 3, cout: 16, winW: 32, stride: 2, bias: '忽略' } },
    { label: '输入 64 × 64', state: { kind: '卷积', k: '3', cin: 3, cout: 16, winW: 64, stride: 1, bias: '忽略' } },
    { label: '2×2 最大池化', state: { kind: '最大池化', k: '2', cin: 3, cout: 16, winW: 32, stride: 2, bias: '忽略' } },
  ],
  controls: [
    choice('kind', '层类型', '卷积|最大池化|平均池化'),
    choice('k', '核边长 K', '3|2|5'),
    range('cin', '输入通道 C_in', 1, 3, 3),
    range('cout', '卷积核个数 C_out', 1, 32, 16),
    range('winW', '输入边长 W', 16, 64, 32, 16),
    range('stride', '步长 S', 1, 2, 1),
    choice('bias', '偏置参数', '忽略|计入'),
  ],
  disabled: (s, k) => s.kind !== '卷积' && ['cout', 'bias'].includes(k),
  params: [
    {
      key: 'kind',
      name: '层类型',
      meaning: '卷积跨通道加权求和，池化逐通道独立下采样',
      effect: '决定输出通道数与参数量是否为 0',
      watch: '展开图连线与总参数量',
    },
    { key: 'k', name: '核边长 K', meaning: '每个切片的窗口边长', effect: '单通道权重数为 K²', watch: '中间切片尺寸与总参数量' },
    {
      key: 'cin',
      name: '输入通道 C_in',
      meaning: '输入的通道张数（如 RGB 为 3）',
      effect: '每增加 1 个输入通道，单枚核需多 1 张切片',
      watch: '左侧输入行数与单核参数',
    },
    {
      key: 'cout',
      name: '卷积核个数 C_out',
      meaning: '本层独立三维卷积核的数量',
      effect: '直接决定输出通道数并使总参数量成倍增加',
      watch: '右侧堆叠通道数与总参数量',
    },
    {
      key: 'winW',
      name: '输入边长 W',
      meaning: '输入特征图的宽和高。卷积每侧补 ⌊(K−1)/2⌋ 个零，池化不补零',
      effect: '改变输出特征图宽高，但不改变卷积层权重数',
      watch: '底部输出形状与可学习参数',
    },
    { key: 'stride', name: '步长 S', meaning: '滑动跨度', effect: '步长翻倍时输出边长约减半，卷积参数量不变', watch: '底部输出形状' },
    {
      key: 'bias',
      name: '偏置参数',
      meaning: '是否计入每枚卷积核的 1 个偏置（课件默认忽略）',
      effect: '计入时每输出通道增加 1 个参数',
      watch: '底部总参数量',
    },
  ],
  draw: (s) => {
    let conv = s.kind === '卷积',
      K = +s.k,
      cin = s.cin,
      cout = conv ? s.cout : cin,
      pad = conv ? (K - 1) >> 1 : 0,
      outW = outSize(s.winW, K, pad, s.stride),
      perKernel = K * K * cin,
      biasAdd = s.bias === '计入' ? 1 : 0,
      params = conv ? (perKernel + biasAdd) * cout : 0;

    const chNames = ['R / 通道 1', 'G / 通道 2', 'B / 通道 3'],
      chCols = [red, green, blue],
      samples = [
        [2, 3, 4, 5, 6, 0, 1, 2, 3],
        [2, 4, 6, 1, 3, 5, 0, 2, 4],
        [2, 5, 1, 4, 0, 3, 6, 2, 5],
      ],
      // The 2×2 patch is the upper left of the 3×3 sample. Extend the
      // surrounding image deterministically for the larger 5×5 example.
      patches = samples.map((a, c) =>
        raster((x, y) => {
          const i = x - (K === 5 ? 1 : 0),
            j = y - (K === 5 ? 1 : 0);
          return i >= 0 && j >= 0 && i < 3 && j < 3 ? a[i * 3 + j] : (3 * x + 2 * y + c) % 7;
        }, K),
      ),
      kSlices =
        K === 3
          ? [kernels.Prewitt, transpose(kernels.Prewitt), kernels['拉普拉斯']]
          : [
              raster((x) => Math.sign(2 * x + 1 - K), K),
              raster((x, y) => Math.sign(2 * y + 1 - K), K),
              raster((x, y) => (x === y ? 1 : -1), K),
            ];
    const chSums = seq(cin, (c) => (conv ? dot(patches[c], kSlices[c]) : s.kind === '最大池化' ? max(...patches[c]) : mean(patches[c])));
    const finalSum = conv ? sum(chSums) + biasAdd : chSums[0];
    rt(s).mc = { conv, K, cin, cout, outW, perKernel, params, chSums, finalSum, biasAdd, patches, kSlices, pad };

    let rowH = 74,
      topY = cin === 1 ? 94 : cin === 2 ? 56 : 18,
      midY = topY + ((cin - 1) * rowH) / 2 + 28,
      g = '';
    for (let c = 0; c < cin; c++) {
      let y = topY + c * rowH,
        col = chCols[c];
      g +=
        box(16, y, 162, 56, white, col, 1.5, 4) +
        txt(97, y + 18, `输入 ${chNames[c]}`, col, 12.5, 'middle', sans, 'font-weight="600"') +
        txt(97, y + 39, `${K}×${K} 窗 [${patches[c].slice(0, K).join(',')}, …]`, gray, 10.5, 'middle', mono) +
        arrow(178, y + 28, 224, y + 28, col, 1.4);
      g +=
        box(224, y, 178, 56, conv ? pale : '#f8fafc', conv ? blue : gray, 1.3, 4) +
        txt(
          313,
          y + 18,
          conv ? `核切片 #${c + 1}（${K}×${K}）` : `${s.kind}窗（${K}×${K}）`,
          conv ? blue : ink,
          12.5,
          'middle',
          sans,
          'font-weight="600"',
        ) +
        txt(313, y + 39, conv ? `点积贡献 = ${chSums[c]}` : `本通道结果 = ${fix(chSums[c],3)}`, ink, 11.5, 'middle', mono);
      if (conv) {
        g += path(
          [
            [402, y + 28],
            [452, y + 28],
            [452, midY],
          ],
          blue,
          1.4,
        );
      } else {
        g +=
          arrow(402, y + 28, 534, y + 28, col, 1.4) +
          box(534, y + 4, 260, 48, white, col, 1.4, 4) +
          txt(664, y + 28, `输出通道 ${c + 1}：独立下采样（0 权重）`, col, 12.5, 'middle', sans);
      }
    }
    if (conv) {
      g +=
        dotAt(452, midY, 3.5, blue) +
        arrow(452, midY, 484, midY, blue, 1.6) +
        dotAt(502, midY, 18, pale, blue, 1.8) +
        txt(502, midY, '+', blue, 22) +
        arrow(520, midY, 558, midY, blue, 1.6) +
        repeat(min(5, cout), (i) => {
          let off = (min(5, cout) - 1 - i) * 7;
          return box(558 + off, midY - 46 - off, 212, 92, i === min(5, cout) - 1 ? pale : white, blue, i === min(5, cout) - 1 ? 1.8 : 1, 4);
        }) +
        txt(664, midY - 20, `输出特征图（共 ${cout} 通道）`, blue, 13.5, 'middle', sans, 'font-weight="700"') +
        txt(664, midY + 4, `尺寸 ${outW} × ${outW} × ${cout}`, ink, 12.5, 'middle', mono) +
        txt(664, midY + 26, `第 1 通道单点值 = ${finalSum}`, gray, 11.5, 'middle', mono) +
        txt(313, 248, `以上 ${cin} 张切片属于同一枚核（深度 = ${cin}）`, gray, 12) +
        txt(664, 248, `使用 ${cout} 枚独立核得到 ${cout} 张特征图`, blue, 12);
    }

    return (
      (isNarrowScreen()
        ? svg(
            316,
            cin * 78 + 82,
            repeat(cin, (c) => {
              const y = 6 + c * 78;
              return (
                box(5, y, 306, 60, white, chCols[c], 1.3, 4) +
                txt(16, y + 16, `${chNames[c]} · ${K}×${K} 窗`, chCols[c], 14, 'start') +
                txt(16, y + 41, conv ? `与切片 ${c + 1} 逐项相乘再相加` : s.kind, ink, 13, 'start') +
                arrow(174, y + 41, 205, y + 41, chCols[c]) +
                txt(255, y + 41, conv ? `贡献 ${chSums[c]}` : `输出 ${fix(chSums[c])}`, chCols[c], 14)
              );
            }) +
              box(5, cin * 78 + 5, 306, 68, pale, blue, 1, 4) +
              txt(
                158,
                cin * 78 + 24,
                conv ? `${chSums.map((v) => '(' + v + ')').join(' + ')}${biasAdd ? ' + 1' : ''} = ${finalSum}` : '各通道独立计算，保留通道数',
                blue,
                14,
              ) +
              txt(158, cin * 78 + 51, conv ? `${cout} 枚卷积核 → ${cout} 张特征图` : `输出 ${outW} × ${outW} × ${cout}`, ink, 14),
            '各通道的计算与输出',
          )
        : svg(820, 264, g, '多通道卷积与池化结构展开图')) +
      note(
        `输入 ${s.winW}×${s.winW}×${cin}`,
        `每侧补零 P = ${pad}，步长 S = ${s.stride}`,
        `输出 <b>${outW} × ${outW} × ${cout}</b>`,
        conv ? `单核 ${K}×${K}×${cin} = <b>${perKernel}</b>` : '池化无权重',
        `本层可学习参数 = <b>${params.toLocaleString()}</b>`,
      )
    );
  },
  narrate: (s) => {
    let { conv, K, cin, cout, outW, perKernel, params, chSums, finalSum, biasAdd } = rt(s).mc;
    if (!conv)
      return `${s.kind}在 ${cin} 个通道上各自独立运算、不跨通道相加，输出仍为 ${cin} 通道（${outW}×${outW}×${cin}），可学习参数量为 <b>0</b>。`;
    return `单枚卷积核由 ${cin} 张 ${K}×${K} 权重切片组成（共 ${perKernel} 个权重），各通道乘加之和为 (${chSums.join(') + (')})${biasAdd ? ' + 偏置 1' : ''} = <b>${finalSum}</b>。配置 ${cout} 枚核共产生 ${cout} 张特征图，总参数量 = (${perKernel}${biasAdd ? '+1' : ''}) × ${cout} = <b>${params.toLocaleString()}</b>，不随输入宽高改变。`;
  },
  calcDetail: (s) => {
    let { conv, K, cin, cout, params, biasAdd, patches, kSlices, chSums, pad, outW } = rt(s).mc;
    const mat = (a) => seq(K, (i) => a.slice(i * K, (i + 1) * K).join('　')).join('<br>');
    const rows = seq(cin, (c) =>
      conv
        ? [c + 1, mat(patches[c]), mat(kSlices[c]), mat(patches[c].map((v, i) => v * kSlices[c][i])), chSums[c]]
        : [c + 1, mat(patches[c]), s.kind === '最大池化' ? '取最大值' : `${sum(patches[c])} ÷ ${K * K}`, chSums[c]],
    );
    const detail = tabHtml(conv ? '输入通道|局部窗口|第一枚核的切片|逐项乘积|小计' : '通道|局部窗口|计算方式|独立输出', rows);
    return (
      detail +
      `<div class="calc">输出边长 = ⌊(${s.winW} + 2×${pad} − ${K}) ÷ ${s.stride}⌋ + 1 = ${outW}</div>` +
      (conv
        ? `<div class="calc">单核权重 = ${K} × ${K} × ${cin} = ${K * K * cin}${biasAdd ? '（加 1 偏置为 ' + (K * K * cin + 1) + '）' : ''}，乘以 ${cout} 枚核得总参数量 <b>${params.toLocaleString()}</b>（与输入宽高 ${s.winW}×${s.winW} 无关）。</div>`
        : `<div class="calc">${s.kind}层不含可学习权重，参数量恒为 <b>0</b>。</div>`)
    );
  },
  formula: tex`N_{\rm weight}=K^2\cdot C_{\rm in}\cdot C_{\rm out}\quad(\text{若计偏置则为 }(K^2 C_{\rm in}+1)C_{\rm out}),\qquad N_{\rm pool}=0`,
  symbols: 'K 为核边长，C_in 为输入通道数（单核深度），C_out 为核个数（输出通道数）。',
  pitfalls: ['增大输入边长 W 会增加乘加计算次数和特征图显存占用，但因权值共享，卷积层的可学习权重数保持不变。'],
  related: ['9-4', '卷积神经网络的前向计算'],
});

// =========================================================================
// 9.4 卷积神经网络的前向计算
// =========================================================================
function tinyCNN(v) {
  const a = [1, 2, 3, 1, 0, 1, 3, 4, 1, 2, 1, 2, v, 2, 0, 3, 2, 1, 3, 1, 1, 1, 0, 1, 1],
    k = [-1, 1, -1, 1],
    tile = (arr, n, x, y) => [arr[x * n + y], arr[x * n + y + 1], arr[(x + 1) * n + y], arr[(x + 1) * n + y + 1]];
  let z = raster((i, j) => dot(tile(a, 5, i, j), k), 4),
    b = z.map((x) => max(0, x)),
    c = raster((i, j) => max(...tile(b, 4, i * 2, j * 2)), 2),
    wFc = [
      [1, 0, 1, -1],
      [0, 2, -1, 1],
    ],
    scores = wFc.map((w) => dot(w, c));
  return { a, k, z, b, c, wFc, scores, tile };
}

function cnnOverviewSvg(s) {
  let net = tinyCNN(s.v);
  const nodes = [
    { id: 'conv', tag: 'LAYER 1', title: '2×2 卷积', sub: `5×5 → 4×4 (v=${s.v})` },
    { id: 'relu', tag: 'LAYER 2', title: 'ReLU 激活', sub: '4×4 负值归零 (0权)' },
    { id: 'pool', tag: 'LAYER 3', title: '最大池化', sub: '4×4 → 2×2 (0权)' },
    { id: 'fc', tag: 'LAYER 4', title: '展平与分类', sub: `甲=${net.scores[0]} / 乙=${net.scores[1]}` },
    { id: 'vgg', tag: '大网络', title: 'VGG 参数量', sub: '全连接参数占比' },
  ];
  if (isNarrowScreen()) return mobileStepperHtml(nodes, s.stage);

  const card = (id, x, w, title, sub, graphic) => {
    let on = String(s.stage) === id;
    return `<g class="flownode${on ? ' active' : ''}" data-stage="${id}" role="button" tabindex="0" style="cursor:pointer">${box(x, 8, w, 98, on ? pale : white, on ? blue : '#b9c6d8', on ? 2 : 1.25, 4)}${graphic}${txt(x + w / 2, 78, title, on ? blue : ink, 12, 'middle', sans, 'font-weight="600"')}${txt(x + w / 2, 95, sub, on ? blue : gray, 10, 'middle', mono)}</g>`;
  };
  const miniGrid = (gx, gy, n, cell, hiFn) =>
    repeat(n * n, (i) => {
      let c = hiFn?.(i);
      return box(gx + (i % n) * cell, gy + floor(i / n) * cell, cell, cell, c || white, '#94a3b8', 0.8);
    });

  const gConv = (x) =>
    miniGrid(x + 14, 18, 5, 9, (i) => (i === 12 ? lemon : false)) +
    arrow(x + 63, 40, x + 78, 40, blue, 1.3, 4) +
    miniGrid(x + 82, 22, 4, 9, (i) => (net.z[i] < 0 ? rose : pale));
  const gRelu = (x) =>
    miniGrid(x + 48, 20, 4, 10, (i) => (net.z[i] < 0 ? '#eef2f7' : pale)) + txt(x + 68, 66, 'max(0, z)', gray, 9.5, 'middle', mono);
  const gPool = (x) =>
    miniGrid(x + 18, 22, 4, 9, (i) => ((floor(i / 8) + floor((i % 4) / 2)) % 2 ? '#f1f5f9' : pale)) +
    arrow(x + 58, 40, x + 74, 40, blue, 1.3, 4) +
    miniGrid(x + 80, 26, 2, 14, () => pale);
  const gFc = (x) =>
    repeat(4, (i) => box(x + 16 + i * 11, 32, 11, 16, pale, blue, 1) + txt(x + 21.5 + i * 11, 40, net.c[i], blue, 8.5, 'middle', mono)) +
    arrow(x + 62, 40, x + 78, 40, blue, 1.3, 4) +
    box(x + 82, 20, 56, 17, net.scores[0] >= net.scores[1] ? pale : white, net.scores[0] >= net.scores[1] ? blue : gray, 1, 3) +
    txt(x + 110, 28.5, `甲 ${net.scores[0]}`, net.scores[0] >= net.scores[1] ? blue : ink, 10, 'middle', mono) +
    box(x + 82, 42, 56, 17, net.scores[1] > net.scores[0] ? pale : white, net.scores[1] > net.scores[0] ? blue : gray, 1, 3) +
    txt(x + 110, 50.5, `乙 ${net.scores[1]}`, net.scores[1] > net.scores[0] ? blue : ink, 10, 'middle', mono);
  const gVgg = (x) =>
    box(x + 18, 24, 18, 12, '#94a3b8') +
    txt(x + 42, 30, 'Conv', gray, 9.5, 'start', mono) +
    box(x + 18, 42, 86, 12, rose, red, 1) +
    txt(x + 61, 48, 'FC 占大头', red, 9.5, 'middle', sans);

  let body =
    card('conv', 8, 134, '2×2 卷积', `5×5 → 4×4 (v=${s.v})`, gConv(8)) +
    arrow(142, 57, 160, 57, gray, 1.3, 5) +
    card('relu', 162, 136, 'ReLU 激活', '4×4 负值置零', gRelu(162)) +
    arrow(298, 57, 316, 57, gray, 1.3, 5) +
    card('pool', 318, 134, '最大池化', '4×4 → 2×2', gPool(318)) +
    arrow(452, 57, 470, 57, gray, 1.3, 5) +
    card('fc', 472, 154, '展平与分类', `4 维 → 甲/乙`, gFc(472)) +
    line(638, 18, 638, 96, grid, 1.1, '3 3') +
    card('vgg', 652, 158, 'VGG 参数量', '边长翻倍 → 权重 ×4', gVgg(652));
  return svg(820, 114, body, '小型 CNN 分层前向计算流程图');
}

const poolIndex = (j) => floor(j / 8) * 2 + floor((j % 4) / 2);
const cnnPlayOrder = ['conv', 'relu', 'pool', 'fc'];

lesson('9-4', '卷积神经网络的前向计算', {
  stars: 3,
  kind: 'flow',
  hideDisabled: true,
  calcOpen: true,
  hint: '修改中心像素 v 或逐层切换，观察数值传递到分类得分的过程',
  why: '把输入图像正中的一个像素由 5 改为 0，为什么最后的分类结果会改变？下面沿着这个像素参与的四个窗口，逐层查看它对分类得分的影响。',
  principle: [
    '下面用一个 5 × 5 输入矩阵演示完整前向传播：2 × 2 卷积提取水平明暗差得到 4 × 4 特征图，ReLU 将负值置 0，2 × 2 最大池化压缩为 2 × 2，展平为 4 维向量后与两类全连接权重做内积得出分类得分。',
    '在 VGG 等实际网络中，全连接层等效于核尺寸等于整张末端特征图（如 7 × 7 × 512）的卷积，参数量占整个网络的大多数，因此在展平前需要用池化缩小空间尺寸。',
  ],
  overview: cnnOverviewSvg,
  onStage: (s, id) => {
    s.stage = id;
    if (id === 'pool') s.q = poolIndex(s.j - 1) + 1;
  },
  change: (s, k) => {
    if (k === 'j' || (k === '__preset' && s.stage === 'conv')) s.q = poolIndex(s.j - 1) + 1;
  },
  play: (s, d) => {
    let idx = cnnPlayOrder.indexOf(s.stage);
    s.stage = cnnPlayOrder[(idx < 0 ? 0 : idx + d + cnnPlayOrder.length) % cnnPlayOrder.length];
    if (s.stage === 'pool' && d > 0) s.q = poolIndex(s.j - 1) + 1;
  },
  delay: 1600,
  playStatus: (s) => {
    let idx = cnnPlayOrder.indexOf(s.stage);
    return idx >= 0 ? `前向计算第 ${idx + 1} / 4 层（v = ${s.v}）` : 'VGG 网络参数分布';
  },
  guide:
    '将中心像素 v 从 5 改为 0，先看卷积层有哪 4 个格子受影响，再一路切到分类层观察预测类别由甲变为乙；最后点开「VGG 参数量」比较全连接层权重规模。',
  presets: [
    { label: 'v = 5（卷积）', state: { stage: 'conv', v: 5, j: 6 } },
    { label: 'v = 0（分类）', state: { stage: 'fc', v: 0, j: 6 } },
    { label: 'v = 9（分类）', state: { stage: 'fc', v: 9, j: 6 } },
    { label: 'ReLU 激活层', state: { stage: 'relu', v: 5 } },
    { label: '最大池化层', state: { stage: 'pool', v: 5, q: 1 } },
    { label: 'VGG 参数量', state: { stage: 'vgg', bigSide: '14' } },
  ],
  controls: [
    range('v', '输入中心像素 v', 0, 9, 5),
    range('j', '卷积窗口序号', 1, 16, 6),
    range('q', '池化块序号', 1, 4, 1),
    choice('bigSide', 'VGG 末端边长', '7|14|28', '7'),
  ],
  init: { stage: 'conv' },
  disabled: (s, k) =>
    (k === 'j' && s.stage !== 'conv') ||
    (k === 'q' && s.stage !== 'pool') ||
    (k === 'bigSide' && s.stage !== 'vgg') ||
    (k === 'v' && s.stage === 'vgg'),
  params: [
    {
      key: 'v',
      name: '中心像素 v',
      meaning: '5×5 输入矩阵正中 (2, 2) 处的灰度值',
      effect: '同时参与 4 个卷积窗的计算并传递至最终分类得分',
      watch: '顶部得分与各层高亮格',
    },
    {
      key: 'j',
      name: '卷积窗口序号',
      meaning: '4×4 卷积输出的按行编号',
      effect: '切换查看不同输出格的 2×2 乘加过程',
      watch: '左图蓝框与右图蓝格',
    },
    { key: 'q', name: '池化块序号', meaning: '4 个不重叠 2×2 池化块的编号', effect: '切换查看每块取最大值的过程', watch: '左右两图高亮块' },
    {
      key: 'bigSide',
      name: 'VGG 末端边长',
      meaning: '展平前 512 通道特征图的边长',
      effect: '边长翻倍时展平维数与全连接权重增至 4 倍',
      watch: '表格末行全连接权重数',
    },
  ],
  draw: (s) => {
    let net = tinyCNN(s.v);
    rt(s).net = net;
    if (s.stage === 'conv') {
      let j = s.j - 1,
        x = floor(j / 4),
        y = j % 4,
        patch = net.tile(net.a, 5, x, y);
      rt(s).net.cur = { x, y, patch, out: net.z[j] };
      return (
        row(
          panel(
            '5×5 输入（中心 v 可调，蓝框=当前窗）',
            matrix(net.a, 5, 25, 8, 42, (i) => (i === 12 ? lemon : [x, x + 1].includes(floor(i / 5)) && [y, y + 1].includes(i % 5))) +
              box(25 + y * 42, 8 + x * 42, 84, 84, 'none', blue, 2),
            260,
            224,
          ),
          panel(
            '2×2 共享核（右列减左列）',
            matrix(net.k, 2, 65, 42, 65, (i) => (net.k[i] > 0 ? true : lemon)),
            260,
            224,
          ),
          panel(
            '卷积输出（蓝框选中，黄底受 v 影响）',
            matrix(net.z, 4, 34, 16, 48, (i) => ([5, 6, 9, 10].includes(i) ? lemon : false)) +
              box(34 + 48 * y, 16 + 48 * x, 48, 48, 'none', blue, 2.5),
            260,
            224,
          ),
        ) +
        note(
          `窗口 (${x}, ${y})：(${patch[1]}+${patch[3]}) − (${patch[0]}+${patch[2]}) = <b>${net.z[j]}</b>`,
          `最终分类得分：甲 <b>${net.scores[0]}</b>，乙 <b>${net.scores[1]}</b>`,
        )
      );
    }
    if (s.stage === 'relu') {
      return (
        row(
          panel(
            '卷积原始输出（红格为负）',
            matrix(net.z, 4, 34, 16, 48, (i) => (net.z[i] < 0 ? rose : false)),
            260,
            224,
          ),
          panel(
            'ReLU 输出 max(0, z)（负值置 0）',
            matrix(net.b, 4, 34, 16, 48, (i) => net.z[i] < 0),
            260,
            224,
          ),
        ) +
        note(
          `窗口 ${s.j} 的响应 ${net.z[s.j - 1]} → <b>${net.b[s.j - 1]}</b>`,
          `共 <b>${net.z.filter((x) => x < 0).length}</b> 个负响应被置零`,
          `形状保持 4×4，参数量 <b>0</b>`,
        )
      );
    }
    if (s.stage === 'pool') {
      let j = s.q - 1,
        x = floor(j / 2),
        y = j % 2,
        blk = net.tile(net.b, 4, 2 * x, 2 * y);
      rt(s).net.blk = blk;
      return (
        row(
          panel(
            '4×4 ReLU 激活图（当前 2×2 块）',
            matrix(net.b, 4, 34, 16, 48, (i) => floor(i / 8) === x && floor((i % 4) / 2) === y),
            260,
            224,
          ),
          panel(
            '2×2 最大池化结果（步长 2）',
            matrix(net.c, 2, 65, 42, 65, (i) => i === j),
            260,
            224,
          ),
        ) + note(`第 ${s.q} 块 max(${blk.join(', ')}) = <b>${net.c[j]}</b>`, `尺寸减半 4×4 → 2×2，参数量 <b>0</b>`)
      );
    }
    if (s.stage === 'fc') {
      let win = net.scores[0] === net.scores[1] ? '两类平手' : net.scores[0] > net.scores[1] ? '类别甲胜出' : '类别乙胜出';
      return (
        row(
          panel(
            '2×2 池化输出 → 展平 [c₀,c₁,c₂,c₃]',
            matrix(net.c, 2, 65, 42, 65, () => true),
            260,
            224,
          ),
          panel(
            '全连接分类得分（4 输入 × 2 类 = 8 权）',
            txt(130, 34, `展平向量：[${net.c.join(', ')}]`, ink, 13.5, 'middle', mono) +
              box(22, 62, 216, 56, net.scores[0] >= net.scores[1] ? pale : white, net.scores[0] >= net.scores[1] ? blue : grid, 1.5, 4) +
              txt(
                130,
                82,
                `类别甲得分 = ${net.scores[0]}`,
                net.scores[0] >= net.scores[1] ? blue : ink,
                15,
                'middle',
                sans,
                'font-weight="700"',
              ) +
              txt(130, 104, `权重 [1, 0, 1, −1]`, gray, 11.5, 'middle', mono) +
              box(22, 132, 216, 56, net.scores[1] > net.scores[0] ? pale : white, net.scores[1] > net.scores[0] ? blue : grid, 1.5, 4) +
              txt(
                130,
                152,
                `类别乙得分 = ${net.scores[1]}`,
                net.scores[1] > net.scores[0] ? blue : ink,
                15,
                'middle',
                sans,
                'font-weight="700"',
              ) +
              txt(130, 174, `权重 [0, 2, −1, 1]`, gray, 11.5, 'middle', mono),
            260,
            224,
          ),
        ) + note(`展平 [${net.c.join(', ')}]`, `甲 = <b>${net.scores[0]}</b>`, `乙 = <b>${net.scores[1]}</b>`, `判定：<b>${win}</b>`)
      );
    }
    let side = +s.bigSide,
      flatN = side * side * 512,
      fcW = flatN * 4096;
    return (
      tabHtml(
        'VGG 网络层级|输出形状|可学习权重数',
        [
          ['输入图像', '224 × 224 × 3', '0'],
          ['CONV3-64（3×3，P=1）', '224 × 224 × 64', '3×3×3×64 = 1,728'],
          ['CONV3-64（3×3，P=1）', '224 × 224 × 64', '3×3×64×64 = 36,864'],
          ['POOL2（2×2，S=2）', '112 × 112 × 64', '0'],
          [`末端展平（${side}×${side}×512）`, flatN.toLocaleString(), '0'],
          ['全连接 FC-4096', '4,096', `<b style="color:${red}">${fcW.toLocaleString()}</b>`],
        ],
        5,
      ) + note(`展平维数 <b>${flatN.toLocaleString()}</b>`, `单层全连接权重 <b>${(fcW / 1e6).toFixed(1)} M</b>`)
    );
  },
  narrate: (s) => {
    let net = rt(s).net;
    if (s.stage === 'vgg') {
      let side = +s.bigSide,
        fcW = side * side * 512 * 4096;
      return `末端特征图边长为 ${side} 时，展平长度 ${side}×${side}×512，接 4096 个神经元的全连接层需要 <b>${(fcW / 1e6).toFixed(1)} M</b> 权重。边长翻倍时全连接参数量变为 4 倍，远超过前面各卷积层权重之和。`;
    }
    const j = s.j - 1,
      q = poolIndex(j);
    if (s.stage === 'conv')
      return `蓝框选中第 ${s.j} 个窗口。${[5, 6, 9, 10].includes(j) ? '这个窗口包含中心像素 v。改变 v 时，黄色的四格都会变化。' : '窗口没有覆盖 v，改变 v 不会影响这一格。'}右列之和减去左列之和得到 <b>${net.z[j]}</b>。`;
    if (s.stage === 'relu')
      return `第 ${s.j} 格的响应为 ${net.z[j]}，ReLU ${net.z[j] < 0 ? '把它置为 0' : '保留原值'}。下一层会拿它和第 ${q + 1} 块里的另外三个数比较。`;
    if (s.stage === 'pool')
      return `第 ${s.q} 块的四个数是 ${net.blk.join('、')}，取最大值 <b>${net.c[s.q - 1]}</b>。展平后，它是向量中的第 ${s.q} 个数。${q === s.q - 1 ? (net.b[j] === net.c[q] ? '选中的卷积响应经过 ReLU 后达到了本块最大值。' : '选中的卷积响应经过 ReLU 后小于最大值，这一格没有决定池化输出。') : ''}`;
    return `输入中心像素 v = <b>${s.v}</b> 经卷积、ReLU 与 2×2 最大池化后得到展平向量 <b>[${net.c.join(', ')}]</b>，全连接分类得甲 ${net.scores[0]}、乙 ${net.scores[1]}（${net.scores[0] === net.scores[1] ? '两类平手' : net.scores[0] > net.scores[1] ? '类别甲胜出' : '类别乙胜出'}）。`;
  },
  calcDetail: (s) => {
    let net = rt(s).net;
    if (s.stage === 'vgg')
      return `<div class="calc">${s.bigSide} × ${s.bigSide} × 512 × 4096 = ${(Number(s.bigSide) ** 2 * 512 * 4096).toLocaleString()} 个权重，不含偏置。</div>`;
    const trace = tabHtml(
      '覆盖 v 的窗口|卷积响应|ReLU 后|所在池化块|块内最大值|是否达到最大值',
      [5, 6, 9, 10].map((j) => {
        const q = poolIndex(j);
        return [j + 1, net.z[j], net.b[j], q + 1, net.c[q], net.b[j] === net.c[q] ? '是' : '否'];
      }),
      s.stage === 'pool' ? s.q - 1 : [5, 6, 9, 10].indexOf(s.j - 1),
    );
    return (
      trace +
      `<div class="calc">v = ${s.v} 时展平向量 c = [${net.c.join(', ')}]：甲 = ${net.c.map((x, i) => `${x}×(${net.wFc[0][i]})`).join(' + ')} = <b>${net.scores[0]}</b>，乙 = ${net.c.map((x, i) => `${x}×(${net.wFc[1][i]})`).join(' + ')} = <b>${net.scores[1]}</b>（整网共 4 + 8 = 12 个权重）。</div>`
    );
  },
  formula: tex`\text{Input}\xrightarrow{\text{Conv}}\xrightarrow{\text{ReLU}}\xrightarrow{\text{MaxPool}}\xrightarrow{\text{Flatten}}\xrightarrow{\text{FC}}\text{Scores}`,
  symbols: '卷积提取局部特征，ReLU 引入非线性，最大池化下采样降维，全连接汇总特征输出类别得分。',
});

// =========================================================================
// 9.5 激活函数与梯度传播
// =========================================================================
const acts = [
  ['Sigmoid', blue, (x) => 1 / (1 + exp(-x)), (v) => v * (1 - v), ''],
  ['Tanh', green, Math.tanh, (v) => 1 - v * v, '6 3'],
  ['ReLU', amber, (x) => max(0, x), (v) => +(v > 0), '8 3 2 3'],
];

lesson('9-5', '激活函数与梯度传播', {
  stars: 3,
  kind: 'observe',
  hint: '拖动激活前输入 z 与传播层数 n，比较三种激活函数的导数衰减',
  why: '激活函数（激发函数）向神经网络引入非线性；反向传播按链式求导逐层连乘激活导数，决定深层梯度是否容易消失。',
  principle: [
    '常用损失函数包括平方误差（MSE）与交叉熵（Cross-Entropy）。批标准化（BN）通常加在卷积或全连接层与激活函数之间，规范化小批量数据分布以加快收敛。',
    '<b>Sigmoid</b> 值域 (0, 1)，最大导数仅为 0.25；<b>Tanh</b> 值域 (−1, 1)，原点导数为 1；两者在 |z| 较大时都进入饱和区、导数趋近 0。<b>ReLU(x) = max(0, x)</b> 在正半轴导数恒为 1，可缓解深层梯度消失。',
  ],
  guide: '先选 z = 0 观察 Sigmoid 导数上限 0.25 连乘 8 层后的数量级，再切到 z = 5 饱和区对比三者。',
  presets: [
    { label: 'z = 0（中心点）', state: { z: 0, n: 8 } },
    { label: 'z = 5（饱和区）', state: { z: 5, n: 12 } },
    { label: 'z = 1.5（ReLU 正半轴）', state: { z: 1.5, n: 10 } },
    { label: 'z = −2（ReLU 负半轴）', state: { z: -2, n: 6 } },
  ],
  controls: [range('z', '激活前输入 z', -6, 6, 1, 0.1), range('n', '连乘层数 n', 1, 20, 8)],
  hit: { z: (s, x) => (s.z = fix(12 * x - 6, 1)) },
  params: [
    {
      key: 'z',
      name: '输入 z',
      meaning: '线性加权和送入激活函数前的输入',
      effect: '|z| > 3 时 Sigmoid 和 Tanh 趋平饱和，导数接近 0',
      watch: '右图三条导数曲线纵坐标',
    },
    {
      key: 'n',
      name: '连乘层数 n',
      meaning: '误差反向传播穿过的隐藏层数（仅统计激活导数连乘）',
      effect: '斜率小于 1 时连乘呈指数衰减，ReLU 正半轴保持 1',
      watch: '底部连乘结果数量级',
    },
  ],
  draw: (s) => {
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
    let ds = acts.map(([, , f, g]) => g(f(s.z)));
    rt(s).act = { ds };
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
                      [0, 30, '#fef2f2', '负饱和区', red],
                      [90, 120, '#fef2f2', '正饱和区', red],
                    ]
                  : [],
                hlines: i ? [[0.25, blue, 'Sigmoid 上限 0.25', '2 3']] : [],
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
          ([name, c], i) =>
            `<span style="color:${c}">${name}：斜率 ${fix(ds[i], 4)}，${s.n} 层连乘 <b>${(ds[i] ** s.n).toExponential(1)}</b></span>`,
        ),
      )
    );
  },
  narrate: (s) => {
    const [dSig, dTanh, dRelu] = rt(s).act.ds;
    return `在 z = ${s.z} 处，Sigmoid 导数为 ${fix(dSig, 4)}，Tanh 导数为 ${fix(dTanh, 4)}。连续 ${s.n} 层连乘仅激活导数一项，Sigmoid 衰减至 <b>${(dSig ** s.n).toExponential(2)}</b>。${s.z === 0 ? 'ReLU 在零点不可导，图中按常见约定取 0。' : '此处 ReLU 导数为 ' + dRelu + '。'}`;
  },
  formula: tex`\sigma'(z)=\sigma(z)(1-\sigma(z))\le 0.25,\qquad \tanh'(z)=1-\tanh^2(z),\qquad \mathrm{ReLU}'(z)=[z>0]`,
  symbols: 'z 为激活前加权和，撇号表示一阶导数；实际梯度传播还受各层权重矩阵影响。',
});

// =========================================================================
// 9.6 ResNet 残差连接与瓶颈结构
// =========================================================================
lesson('9-6', 'ResNet 残差连接与瓶颈结构', {
  stars: 3,
  kind: 'flow',
  hint: '调节输入通道 C 与瓶颈通道 B，对比直接 3×3 与 Bottleneck 权重数',
  why: '深层传统网络容易出现梯度消失和网络退化；ResNet 用跨层残差连接解决退化，用 1×1 瓶颈结构压缩参数量。',
  principle: [
    '<b>残差连接</b>将输入 x 直接加到卷积分支输出上构成 y = F(x) + x（通道不同时用 1×1 卷积调整维度）。它既能让梯度沿恒等分支直传以防止梯度消失，又具备恒等映射能力（当 F(x) = 0 时至少保持浅层精度），从而克服网络退化。',
    '<b>Bottleneck（瓶颈）结构</b>先用 1×1 卷积把 C 通道降维到 B（常取 C/4），在 B 通道上做 3×3 卷积，再用 1×1 卷积升维回 C，总权重 2CB + 9B² 远小于直接 3×3 卷积的 9C²。',
  ],
  guide: '保持 C = 256，比较 B = 64 与 B = 256 时的三层权重之和与直接 3×3 卷积的参数柱条长度。',
  presets: [
    { label: 'C=256, B=64（经典）', state: { c: 256, b: 64, side: '56' } },
    { label: 'C=256, B=256（不降维）', state: { c: 256, b: 256, side: '56' } },
    { label: 'C=512, B=128', state: { c: 512, b: 128, side: '28' } },
  ],
  controls: [
    range('c', '输入输出通道 C', 64, 512, 256, 64),
    range('b', '瓶颈中间通道 B', 16, 256, 64, 16),
    choice('side', '特征图边长', '28|56|112', '56'),
  ],
  params: [
    {
      key: 'c',
      name: '输入输出通道 C',
      meaning: '模块入口与出口的特征通道数',
      effect: '直接 3×3 卷积权重按 9C² 增长',
      watch: '方案 A 灰色柱与底部参数量',
    },
    {
      key: 'b',
      name: '中间通道 B',
      meaning: '1×1 卷积压缩后的低维通道数',
      effect: 'B 远小于 C 时可大幅减少参数；B = C 时反而增加参数',
      watch: '方案 B 蓝色柱与压缩比',
    },
    { key: 'side', name: '特征图边长', meaning: '特征图空间宽高', effect: '边长翻倍时权重不变，乘加计算量增至 4 倍', watch: '底部计算量数值' },
  ],
  draw: (s) => {
    let c = s.c,
      b = s.b,
      full = 9 * c * c,
      p1 = c * b,
      p2 = 9 * b * b,
      bottle = 2 * p1 + p2,
      barMax = max(full, bottle);
    rt(s).rn = { c, b, full, p1, p2, bottle, ratio: full / bottle };

    let block = (x, y, k, u, v) => {
      let h = 25 + (42 * v) / 512;
      return (
        box(x - 66, y - h / 2, 132, h, white, ink, 1.4, 3) +
        txt(x, y, k, ink, 16, 'middle', mono) +
        txt(x, y + 49, `${u} → ${v}`, gray, 14.5, 'middle', mono)
      );
    };
    let g =
      txt(18, 22, '方案 A · 直接 3×3 卷积', gray, 14, 'start', sans, 'font-weight="600"') +
      txt(18, 122, '方案 B · ResNet 残差瓶颈（Bottleneck）', blue, 14, 'start', sans, 'font-weight="600"');
    for (let y of [56, 204])
      g += txt(39, y, 'x', ink, 20, 'middle', serif, 'font-style="italic"') + txt(755, y, 'y', ink, 20, 'middle', serif, 'font-style="italic"');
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
        1.9,
      ) +
      arrow(696, 294, 696, 219, blue, 1.9) +
      txt(390, 281, '恒等分支 · 加回输入 x', blue, 13.5, 'middle', sans, 'font-weight="600"') +
      txt(18, 329, '参数量对比', gray, 13, 'start') +
      box(108, 320, (480 * full) / barMax, 11, '#cbd5e1', ink, 0.8) +
      txt(598, 325, `直接 ${full.toLocaleString()}`, ink, 12, 'start', mono) +
      box(108, 336, (480 * bottle) / barMax, 11, bottle <= full ? pale : rose, bottle <= full ? blue : red, 1.1) +
      txt(598, 341, `瓶颈 ${bottle.toLocaleString()} (${fix((100 * bottle) / full, 1)}%)`, bottle <= full ? blue : red, 12, 'start', mono);

    if (matchMedia('(max-width:680px)').matches) {
      const mb = (x, y, k, m, n) =>
        box(x - 51, y, 102, 49, white, ink) + txt(x, y + 13, k, ink, 14) + txt(x, y + 33, `${m} → ${n}`, gray, 12, 'middle', mono);
      g =
        txt(66, 14, '直接卷积') +
        txt(218, 14, '残差瓶颈') +
        arrow(66, 34, 66, 133) +
        mb(66, 133, '3 × 3', c, c) +
        arrow(66, 182, 66, 284) +
        arrow(205, 34, 205, 60) +
        mb(205, 60, '1 × 1', c, b) +
        arrow(205, 109, 205, 133) +
        mb(205, 133, '3 × 3', b, b) +
        arrow(205, 182, 205, 206) +
        mb(205, 206, '1 × 1', b, c) +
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
      svg(...(matchMedia('(max-width:680px)').matches ? [300, 320] : [790, 360]), g, '直接卷积与残差瓶颈对比') +
      note(
        `直接 3×3：<b>${full.toLocaleString()}</b>`,
        `Bottleneck：${p1.toLocaleString()} + ${p2.toLocaleString()} + ${p1.toLocaleString()} = <b>${bottle.toLocaleString()}</b>`,
        `压缩比 <b>${fix(full / bottle)}×</b>`,
        `计算量 ${fix((full * s.side * s.side) / 1e6, 1)} → <b>${fix((bottle * s.side * s.side) / 1e6, 1)} M</b>`,
      )
    );
  },
  narrate: (s) => {
    const { c, b, full, p1, p2, bottle } = rt(s).rn;
    return `输入输出同为 ${c} 通道时，直接 3×3 卷积需 ${full.toLocaleString()} 权重；取瓶颈中间通道 B = ${b}，三层合计 ${p1} + ${p2} + ${p1} = <b>${bottle.toLocaleString()}</b> 权重，仅占直接卷积的 ${fix((100 * bottle) / full, 1)}%。${bottle >= full ? '不降维时两次 1×1 卷积反而增加了总参数量。' : '压缩比主要来自中间 3×3 卷积在低维通道上运算。'}`;
  },
  formula: tex`y=F(x)+x,\qquad \frac{\partial y}{\partial x}=J_F(x)+I,\qquad N_{\rm bottle}=2CB+9B^2\ll 9C^2`,
  symbols: 'x 为输入，F(x) 为残差分支，I 为恒等分支贡献的单位矩阵；C 为输入输出通道数，B 为中间通道数。',
  pitfalls: ['1×1 卷积在同一像素位置跨通道线性组合，用于灵活降维或升维，不改变特征图空间尺寸。'],
  check: [
    '把 Bottleneck 的中间通道 B 设成与输入通道 C 相等（如均为 256），它还能减少参数吗？',
    '不能。直接 3×3 需要 9C² 参数，而此时 Bottleneck 需要 C² + 9C² + C² = 11C² 参数；必须取 B 明显小于 C（如 B = C/4）才能节省参数。',
  ],
});
