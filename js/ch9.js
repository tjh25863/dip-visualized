'use strict';

// =========================================================================
// 9.1 局部连接、权值共享与感受野
// =========================================================================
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
      txt(left + 80, 21, [`输入 ${nSz}×${nSz}`, '第 1 层 3×3 卷积', mid ? '第 2 层 2×2 池化' : '第 2 层 3×3 卷积', '第 3 层 3×3 卷积'][i], ink, 14.5, 'middle', sans, 'font-weight="600"') +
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
          path([[r[0], Y], [X, Y], [X, Z]], blue, 1.3, 'none', '4 3') +
          arrow(X, Z, last[0] + last[2], Z, blue, 1.3, 5);
      }
    last = r;
  });
  return (
    svg(845, 265, g + zone('hover', 667, 57, 160, 160, 'pointer'), '感受野逐层回溯') +
    note(
      `输出结点 (${x}, ${y})`,
      `逆向回溯范围：${areas.slice().reverse().map((a) => `${a[2]}×${a[2]}`).join(' → ')}`,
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
  hint: '在最右侧输出层上滑动或点击任意蓝格，向左追踪它在原图上能看到的蓝色感受野',
  why: '若把一张 224×224 的图片直接展平送进传统全连接神经网络，仅第一层每个神经元就要连 5 万个权重，参数动辄上亿且极易过拟合。卷积神经网络（CNN）用「局部连接」和「权值共享」两把剪刀把参数砍掉几个数量级，同时通过多层堆叠让深层神经元依然能看到整幅画面。',
  principle: [
    '以 5×5 输入（25 格）经 3×3 窗口输出 3×3（9 格）为例，对比三种连接方式的权重开销（不计偏置）：',
    {
      table: [
        '连接方式|每个输出连接数|权重数计算|特点',
        [
          ['全连接（MLP）', '全部 25 格', '25 × 9 = <b>225</b>', '参数随输入面积平方爆炸，破坏二维空间邻域'],
          ['局部连接（不共享）', '仅局部 3×3 = 9 格', '9 × 9 = <b>81</b>', '利用局部相关性，但每个位置学一套独立模板'],
          ['局部连接 + <b>权值共享</b>', '仅 9 格且全图共用同一套核', '<b>仅 9 个权重！</b>', '参数量与输入图像大小无关，且同一边缘模板到处可用'],
        ],
      ],
    },
    '<b>感受野（Receptive Field）</b>：某一层单个输出结点所能“看到”的原始输入区域大小。浅层感受野小（3×3），专抓边缘与纹理；层层叠加或插入步长 2 的池化后，深层感受野迅速扩大，从而综合出物体全局语义！',
  ],
  guide:
    '从最右侧输出层选一个 1×1 蓝格，顺着蓝色虚线箭头<b>从右往左回溯</b>每一层它依赖的像素区域。一键切换中间层为「2×2 步长 2 池化」，对比最终在最左侧输入图上覆盖的感受野边长跃升！',
  presets: [
    { label: '连续三层 3×3 卷积（感受野 7×7）', state: { pool: '3 × 3 卷积', a: 0.51, b: 0.51 } },
    { label: '中间插入 2×2 池化（感受野跃升至 10×10！）', state: { pool: '2 × 2 池化', a: 0.51, b: 0.51 } },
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
    { key: 'pool', name: '第 2 层类型', meaning: '对比普通步长 1 卷积与步长 2 池化对感受野增长速度的影响', effect: '插入步长 2 池化后，后续每一层步距翻倍，感受野迅速放大', watch: '最左侧输入图蓝色方框尺寸（7×7 → 10×10）' },
  ],
  draw: receptive,
  narrate: (s) => {
    let { areas, mid } = rt(s).rf,
      r0 = areas[0][2];
    return mid
      ? `<span class="ok">插入 2×2（步长 2）池化后：</span> 回溯经过池化层时覆盖边长翻倍（3×3 → 6×6 → 8×8 → <b>10×10</b>），同样是 3 层网络，原图感受野由 7×7 扩大至 <b>${r0}×${r0}</b>，且池化层不增加参数量。`
      : `连续堆叠 3 层步长 1 的 3×3 卷积：每往前回溯一层，区域四周各向外扩展 1 格（1 → 3 → 5 → <b>7×7</b>）。两层 3×3 卷积即可达到单层 5×5 的感受野，同时权重从 25C² 减少至 18C² 并增加了一层非线性激活。`;
  },
  formula: tex`r_l=r_{l-1}+(k_l-1)j_{l-1},\qquad j_l=s_l\,j_{l-1}\qquad(r_0=1,\ j_0=1)`,
  symbols: 'rₗ 为第 l 层感受野边长，kₗ、sₗ 为该层核边长与步长，jₗ 为相邻结点在原图上的跨度。',
});

// =========================================================================
// 9.2 卷积核、填充（Padding）与步长（Stride）（由原 9.2 拆出第 1 节）
// =========================================================================
lesson('9-2', '卷积核、填充（Padding）与步长（Stride）', {
  stars: 3,
  kind: 'compute',
  calcOpen: true,
  hint: '拖动填充 P 与步长 S，或点击右侧输出格观察窗口如何在输入上滑动、余格为何被舍弃',
  why: '设计卷积网络时，第一笔必须算清楚的账就是「这一层输出的特征图到底有多大」。很多人套公式 ⌊(W − K + 2P)/S⌋ + 1 总是忘了为什么要 +1、为什么有时要向下取整、为什么保持尺寸不变时要取 P = (K − 1)/2——把窗口画出来一格一格放，永久不再忘！',
  principle: [
    '把边长为 K 的卷积核放在宽为 W 的输入上，四周各补 P 圈零，每次向右/下跨 S 格：',
    {
      ol: [
        '<b>补零后总可用宽度</b>：左右（或上下）各加 P 格，总宽度变为 <b>W + 2P</b>。',
        '<b>减去第 1 次放置的核宽</b>：放完第一格后，右边还剩 <b>W + 2P − K</b> 格可供滑动。',
        '<b>除以步长并向下取整 ⌊·⌋</b>：每步跨 S 格，能完整再迈出 ⌊(W + 2P − K) / S⌋ 步；<b>末尾剩下不足一个步长的格放不下整枚卷积核，直接舍弃！</b>',
        '<b>最后别忘了 + 1</b>：把最初第 1 次放置本身算进去，得 <b>W_out = ⌊(W − K + 2P) / S⌋ + 1</b>。',
      ],
    },
    {
      note: '<b>保持尺寸铁律（Same Padding）</b>：当步长 S = 1 且卷积核边长 K 为奇数时，令 <b>P = (K − 1) / 2</b>（即 3×3 核补 P = 1，5×5 核补 P = 2），输出尺寸严格等于输入尺寸 W_out = W！',
    },
  ],
  guide:
    '<b>左图（一维逐次放置视图）</b>：上排灰格是补入的 0、白格是真实输入、<b>红底格是因不足一个步长而被舍弃的尾格</b>，下方每一条蓝杠代表卷积核的一次有效放置；<b>右图（二维输出网格）</b>：直接点击任意输出格或按播放键，看它在补零输入上的精准对应窗口！',
  presets: [
    { label: '保持尺寸（W=7, K=3, P=1, S=1 → 7）', state: { w: 7, k: '3', p: 1, t: 1, j: 0 } },
    { label: '步长 2 减半（W=7, K=3, P=1, S=2 → 4）', state: { w: 7, k: '3', p: 1, t: 2, j: 0 } },
    { label: '末尾不足一步 → 看红色余格被舍弃！', state: { w: 8, k: '3', p: 0, t: 2, j: 2 } },
    { label: '5×5 核保持尺寸需补 P=2（W=7 → 7）', state: { w: 7, k: '5', p: 2, t: 1, j: 0 } },
  ],
  controls: [
    range('w', '输入边长 W', 5, 9, 8),
    choice('k', '卷积核 K', '2|3|5', '3'),
    range('p', '四周补零 P', 0, 2, 0),
    range('t', '滑动步长 S', 1, 3, 2),
  ],
  init: { j: 0 },
  change: (s) => (s.j = 0),
  play: (s, d) => cycle('j', outSize(s.w, +s.k, s.p, s.t) ** 2)(s, d),
  hit: {
    pick: (s, x, y) => {
      let n = outSize(s.w, +s.k, s.p, s.t);
      s.j = min(n - 1, floor(y * n)) * n + min(n - 1, floor(x * n));
    },
  },
  params: [
    { key: 'w', name: '输入边长 W', meaning: '原输入特征图的宽/高像素数', effect: 'W 增大，输出尺寸随之增大，但不影响卷积核参数量', watch: '左图白色输入格总数与右图输出矩阵尺寸' },
    { key: 'k', name: '卷积核边长 K', meaning: '滑动窗口的宽/高', effect: '不补零时 K 越大，边界损耗越多，输出越小', watch: '左图每条蓝杠的跨度长度' },
    { key: 'p', name: '补零圈数 P', meaning: '在输入四周各填 P 圈 0（灰底格）', effect: '补偿边缘收缩，保护边界像素被读取的次数', watch: '左图两端灰色 0 格数量' },
    { key: 't', name: '滑动步长 S', meaning: '窗口每次移动跨越的像素格数', effect: 'S 增大使输出迅速缩小，末尾除不尽的余数格被舍弃', watch: '左图蓝杠间距与末尾是否出现红色被舍弃格' },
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

    // Left panel: 1D ruler showing every placement & dropped remainder cells in red
    let cw = min(28, 340 / total),
      x0 = 190 - (cw * total) / 2;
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
          txt(x0 + i * S * cw + (K * cw) / 2, 52.5 + i * 18, `第 ${i + 1} 次`, active ? white : blue, 10)
        );
      }) +
      (rem > 0
        ? txt(190, 212, `末尾剩余 ${rem} 格（红底）不足步长 S=${S}，舍弃不计`, red, 12)
        : txt(190, 212, `末尾恰好对齐，无余格被舍弃（共放下 ${n} 次）`, green, 12));

    // Right panel: 2D padded input + 2D output side by side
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
        seq(n * n, (i) => `${floor(i / n)},${i % n}`),
        n,
        214,
        14,
        e2,
        (i) => i === j,
        (v) => v,
      ) + zone('pick', 214, 14, 176, 176, 'pointer');

    return (
      row(
        panel(`一维滑动拆解（总宽 ${W}+2×${P}=${total}）`, oneD, 380, 228),
        panel(`二维同步视图：${total}×${total} → ${n}×${n}（点右格）`, in2d + arrow(194, 102, 210, 102, blue, 1.5, 5) + out2d + txt(102, 208, '补零输入（蓝框=当前窗）', gray, 11.5) + txt(302, 208, `输出 ${n}×${n}（选中 (${ox},${oy})）`, blue, 11.5), 400, 228),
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
    return `总可用边长 ${W} + 2×${P} = <b>${total}</b>，减去核宽 ${K} 得可移动距离 <b>${total - K}</b> → 每次跨 S = ${S} 格，可完整移动 <b>${n - 1}</b> 次，加上初始位置共 <b>${n}</b> 个输出。${rem ? `<span class="warn">末尾余格处理：</span>剩余 <b>${rem}</b> 格（红底）不足一次步长跨越，向下取整后被舍弃。` : W === n ? '<span class="ok">输出边长与输入完全一致（Same Padding）。</span>' : '末尾恰好对齐边界，无余格舍弃。'}`;
  },
  calcDetail: (s) => {
    let { W, K, P, S, total, n, rem } = rt(s).sz;
    return `<div class="calc">分步代入：W_out = ⌊(${W} − ${K} + 2×${P}) / ${S}⌋ + 1 = ⌊${total - K} / ${S}⌋ + 1 = ${n - 1}${rem ? `（余 ${rem} 格舍去）` : ''} + 1 = <b>${n}</b></div>`;
  },
  formula: tex`W_{\rm out}=\left\lfloor\frac{W-K+2P}{S}\right\rfloor+1,\qquad \text{保尺寸（}S=1\text{）}:\ P=\frac{K-1}{2}`,
  symbols: 'W 为输入边长，K 为卷积核边长，P 为单侧补零圈数，S 为滑动步长，⌊·⌋ 表示向下取整。',
  related: ['9-3', '算清输出尺寸后，下一节打开三维结构看懂多通道卷积与参数量！'],
});

// =========================================================================
// 9.3 多通道卷积、池化与参数量计算（8大标杆核心：三维分层可展开图 + 五大规律验证）
// =========================================================================
lesson('9-3', '多通道卷积、池化与参数量计算', {
  stars: 3,
  kind: 'compute',
  calcOpen: true,
  hint: '切换输入通道 C_in、核个数 C_out 与卷积/池化，观察各通道切片怎样求和得到一个输出像素',
  why: '面对彩色 RGB（3 通道）或中间层（如 64 通道）输入时，初学者最容易搞混两个问题：「单个卷积核为什么深度必须等于输入通道数 C_in？」「为什么输入图宽高翻倍，卷积层权重参数量却一分不涨？」把三维多通道拆平展开，一眼彻底看透！',
  principle: [
    '牢记多通道卷积与池化的<b>三条铁律</b>：',
    {
      ol: [
        '<b>单个卷积核是一块三维长方体：K × K × C_in</b> — 它的每个切片分别与对应输入通道做乘加，然后把全部 C_in 个通道的乘积和<b>加在一起</b>，只算出<b>1 张输出特征图上的 1 个像素</b>！',
        '<b>核个数 C_out 决定输出通道数</b> — 想提取 C_out 种不同特征（例如 16 种边缘/纹理），就需要准备 <b>C_out 个独立的三维核</b>，因此权重总数（课件默认不计偏置）为 <b>K² · C_in · C_out</b>（与输入图宽高 W、步长 S、填充 P 均无关！）。',
        '<b>池化层（最大/平均池化）各通道独立下采样，参数量为 0</b> — 只在每个通道内部取局部最大或平均值，缩小尺寸、增大感受野，没有任何需要训练的权重。',
      ],
    },
    {
      table: [
        '改变的参数|对输出尺寸 (H_out × W_out × C_out) 的影响|对权重参数量的影响',
        [
          ['增大输入宽高 W', '输出宽高增大', '<b>完全不变</b>（权值共享）'],
          ['增大步长 S', '输出宽高减小', '<b>完全不变</b>（只减少滑动次数）'],
          ['增大卷积核边长 K', '不补零时输出减小', '按 <b>K²</b> 平方增长'],
          ['增加输入通道 C_in', '空间尺寸不变', '线性增长（单核变厚）'],
          ['增加卷积核个数 C_out', '输出通道数变为 C_out', '线性增长（多学几枚核）'],
        ],
      ],
    },
  ],
  guide:
    '<b>上图</b>直接把三维多通道结构横向展开：左侧是当前窗口的 <b>C_in 个输入通道切片</b> → 中间是第 1 枚卷积核对应的 <b>C_in 张权重切片</b> → 右侧蓝线汇聚到 <b>「＋ 跨通道求和」</b> 得到输出通道 1 的单个像素 → 最右侧展示 <b>C_out 枚核共同堆出的输出特征图立体块</b>！切到「最大池化」立刻对比各通道独立处理且权重为 0。',
  presets: [
    { label: 'RGB 三通道卷积（3×3×3 × 16 核 = 432 权重）', state: { kind: '卷积', k: '3', cin: 3, cout: 16, winW: 32, stride: 1, bias: '忽略' } },
    { label: '步长改 2（尺寸减半，权重仍是 432！）', state: { kind: '卷积', k: '3', cin: 3, cout: 16, winW: 32, stride: 2, bias: '忽略' } },
    { label: '输入翻倍 64×64（权重依然 432！）', state: { kind: '卷积', k: '3', cin: 3, cout: 16, winW: 64, stride: 1, bias: '忽略' } },
    { label: '最大池化（各通道独立，0 参数！）', state: { kind: '最大池化', k: '2', cin: 3, cout: 16, winW: 32, stride: 2, bias: '忽略' } },
  ],
  controls: [
    choice('kind', '层类型', '卷积|最大池化|平均池化'),
    choice('k', '核边长 K', '3|2|5'),
    range('cin', '输入通道 C_in', 1, 3, 3),
    range('cout', '卷积核个数 C_out', 1, 32, 16),
    range('winW', '假设输入边长 W', 16, 64, 32, 16),
    range('stride', '步长 S', 1, 2, 1),
    choice('bias', '偏置参数', '忽略|计入'),
  ],
  disabled: (s, k) => s.kind !== '卷积' && ['cout', 'bias'].includes(k),
  params: [
    { key: 'cin', name: '输入通道 C_in', meaning: '输入的特征平面张数（如 RGB 为 3）', effect: '每多 1 个输入通道，单枚卷积核深度必须同步 +1，总权重按比例增加', watch: '左侧展开通道行数与单核参数量' },
    { key: 'cout', name: '核个数 C_out', meaning: '本层准备的独立三维卷积核数量', effect: '直接决定输出特征图通道数，并使总参数量成倍增加', watch: '最右侧立体堆叠的输出通道数与总权重数' },
    { key: 'winW', name: '输入边长 W', meaning: '整张输入特征图的宽/高（设保尺寸补零）', effect: '改变输出特征图元素总数，但卷积权重数纹丝不动！', watch: '底部读数「输出形状」变而「可学习权重」不变' },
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

    // Tiny concrete 3x3 patches for channels R, G, B (or 1..cin)
    const chNames = ['R / 通道 1', 'G / 通道 2', 'B / 通道 3'],
      chCols = [red, green, blue],
      patches = [
        [2, 3, 4, 5, 6, 0, 1, 2, 3],
        [2, 4, 6, 1, 3, 5, 0, 2, 4],
        [2, 5, 1, 4, 0, 3, 6, 2, 5],
      ],
      kSlices = [kernels.Prewitt, transpose(kernels.Prewitt), kernels['拉普拉斯']];
    const chSums = seq(cin, (c) => (conv ? dot(patches[c], kSlices[c]) : s.kind === '最大池化' ? max(...patches[c]) : fix(mean(patches[c]), 1)));
    const finalSum = conv ? sum(chSums) + biasAdd : chSums[0];
    rt(s).mc = { conv, K, cin, cout, outW, perKernel, params, chSums, finalSum, biasAdd };

    // Build textbook layered 3D-unfolded architecture SVG (820 x 260)
    let rowH = 74,
      topY = cin === 1 ? 94 : cin === 2 ? 56 : 18,
      midY = topY + ((cin - 1) * rowH) / 2 + 28,
      g = '';
    for (let c = 0; c < cin; c++) {
      let y = topY + c * rowH,
        col = chCols[c];
      // Input slice card
      g +=
        box(16, y, 162, 56, white, col, 1.5, 4) +
        txt(97, y + 18, `输入 ${chNames[c]}`, col, 12.5, 'middle', sans, 'font-weight="600"') +
        txt(97, y + 39, `3×3 窗 [${patches[c].slice(0, 3).join(',')}, …]`, gray, 10.5, 'middle', mono) +
        arrow(178, y + 28, 224, y + 28, col, 1.4);
      // Kernel / pool box
      g +=
        box(224, y, 178, 56, conv ? pale : '#f8fafc', conv ? blue : gray, 1.3, 4) +
        txt(313, y + 18, conv ? `核切片 #${c + 1}（${K}×${K}）` : `${s.kind}窗（${K}×${K}）`, conv ? blue : ink, 12.5, 'middle', sans, 'font-weight="600"') +
        txt(313, y + 39, conv ? `点积贡献 = ${chSums[c]}` : `本通道结果 = ${chSums[c]}`, ink, 11.5, 'middle', mono);
      if (conv) {
        // Orthogonal route into single '+' junction
        g += path([[402, y + 28], [452, y + 28], [452, midY]], blue, 1.4);
      } else {
        // Parallel independent output per channel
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
        // Stacked output feature maps
        repeat(min(5, cout), (i) => {
          let off = (min(5, cout) - 1 - i) * 7;
          return box(558 + off, midY - 46 - off, 212, 92, i === min(5, cout) - 1 ? pale : white, blue, i === min(5, cout) - 1 ? 1.8 : 1, 4);
        }) +
        txt(664, midY - 20, `输出特征图（共 ${cout} 通道）`, blue, 13.5, 'middle', sans, 'font-weight="700"') +
        txt(664, midY + 4, `尺寸 ${outW} × ${outW} × ${cout}`, ink, 12.5, 'middle', mono) +
        txt(664, midY + 26, `第 1 通道单点值 = ${finalSum}`, gray, 11.5, 'middle', mono) +
        txt(313, 248, `以上 ${cin} 张切片属于同一枚核（深度 = ${cin}）`, gray, 12) +
        txt(664, 248, `重复使用 ${cout} 枚独立核 → 产出 ${cout} 张特征图`, blue, 12);
    }

    return (
      svg(820, 264, g, '多通道卷积与池化结构展开图') +
      note(
        `输入 ${s.winW}×${s.winW}×${cin}`,
        `输出 <b>${outW} × ${outW} × ${cout}</b>`,
        conv ? `单核 ${K}×${K}×${cin} = <b>${perKernel}</b>` : '池化无权重',
        `本层可学习参数 = <b>${params.toLocaleString()}</b>`,
      )
    );
  },
  narrate: (s) => {
    let { conv, K, cin, cout, outW, perKernel, params, chSums, finalSum, biasAdd } = rt(s).mc;
    if (!conv)
      return `<b>${s.kind}</b>在 ${cin} 个通道上<b>各自独立操作、不跨通道相加</b>，因此输入 ${cin} 通道、输出仍为 ${cin} 通道（尺寸 ${outW}×${outW}×${cin}），且可学习参数量为 <b>0</b>。`;
    return `单枚卷积核包含 <b>${cin} 张 ${K}×${K} 权重切片</b>（共 ${perKernel} 个权重），分别与 ${cin} 个输入通道乘加得 (${chSums.join(') + (')})${biasAdd ? ' + 偏置 1' : ''} = <b>${finalSum}</b>，合成输出通道 1 的 1 个像素；配置 <b>${cout} 枚核</b>则产出 ${cout} 张特征图，总参数量 = (${perKernel}${biasAdd ? '+1' : ''}) × ${cout} = <b>${params.toLocaleString()}</b>。调节「输入边长 W」或「步长 S」可验证：输出尺寸随之改变，但参数量保持不变。`;
  },
  calcDetail: (s) => {
    let { conv, K, cin, cout, params, biasAdd } = rt(s).mc;
    return conv
      ? `<div class="calc">参数量拆解：单核权重 = ${K} × ${K} × ${cin} = ${K * K * cin}${biasAdd ? '（+1 偏置 = ' + (K * K * cin + 1) + '）' : ''} → 共 ${cout} 枚核 → 总计 <b>${params.toLocaleString()}</b> 个可学习参数（与输入宽高 ${s.winW}×${s.winW} 完全无关！）</div>`
      : `<div class="calc">${s.kind}层没有任何可学习权重，参数量恒为 <b>0</b>。</div>`;
  },
  formula: tex`N_{\rm weight}=K^2\cdot C_{\rm in}\cdot C_{\rm out}\quad(\text{若计偏置则为 }(K^2 C_{\rm in}+1)C_{\rm out}),\qquad N_{\rm pool}=0`,
  symbols: 'K 为核边长，C_in 为输入通道数（等于单核深度），C_out 为核个数（等于输出通道数）。',
  pitfalls: ['<b>千万别把输出图尺寸乘进卷积参数量里</b>：由于权值共享，一张 32×32 的图和一张 512×512 的图经过同一层 3×3 卷积，权重个数完全相同！'],
  related: ['9-4', '把卷积、ReLU、池化、展平、全连接串成一条小网络跑一遍前向传播！'],
});

// =========================================================================
// 9.4 一个完整的小型 CNN 前向传播（由原 9.2 拆出第 3 节）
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
    { id: 'vgg', tag: '工程尺度', title: '大网络参数账', sub: 'FC 参数占比分析' },
  ];
  if (isNarrowScreen()) return mobileStepperHtml(nodes, s.stage);

  // Proportional layered feature-map overview diagram (5x5 -> 4x4 -> 4x4 -> 2x2 -> 4D -> Scores)
  const card = (id, x, w, title, sub, graphic) => {
    let on = String(s.stage) === id;
    return `<g class="flownode${on ? ' active' : ''}" data-stage="${id}" role="button" tabindex="0" style="cursor:pointer">${box(x, 8, w, 98, on ? pale : white, on ? blue : '#b9c6d8', on ? 2 : 1.25, 4)}${graphic}${txt(x + w / 2, 78, title, on ? blue : ink, 12, 'middle', sans, 'font-weight="600"')}${txt(x + w / 2, 95, sub, on ? blue : gray, 10, 'middle', mono)}</g>`;
  };
  const miniGrid = (gx, gy, n, cell, hiFn) =>
    repeat(n * n, (i) => {
      let c = hiFn?.(i);
      return box(gx + (i % n) * cell, gy + floor(i / n) * cell, cell, cell, c || white, '#94a3b8', 0.8);
    });

  // 1: 5x5 Input -> 4x4 Conv
  const gConv = (x) =>
    miniGrid(x + 14, 18, 5, 9, (i) => (i === 12 ? lemon : false)) +
    arrow(x + 63, 40, x + 78, 40, blue, 1.3, 4) +
    miniGrid(x + 82, 22, 4, 9, (i) => (net.z[i] < 0 ? rose : pale));
  // 2: 4x4 ReLU
  const gRelu = (x) =>
    miniGrid(x + 48, 20, 4, 10, (i) => (net.z[i] < 0 ? '#eef2f7' : pale)) +
    txt(x + 68, 66, 'max(0, z)', gray, 9.5, 'middle', mono);
  // 3: 4x4 -> 2x2 Pool
  const gPool = (x) =>
    miniGrid(x + 18, 22, 4, 9, (i) => ((floor(i / 8) + floor((i % 4) / 2)) % 2 ? '#f1f5f9' : pale)) +
    arrow(x + 58, 40, x + 74, 40, blue, 1.3, 4) +
    miniGrid(x + 80, 26, 2, 14, () => pale);
  // 4: 4D flatten -> Class scores
  const gFc = (x) =>
    repeat(4, (i) => box(x + 16 + i * 11, 32, 11, 16, pale, blue, 1) + txt(x + 21.5 + i * 11, 40, net.c[i], blue, 8.5, 'middle', mono)) +
    arrow(x + 62, 40, x + 78, 40, blue, 1.3, 4) +
    box(x + 82, 20, 56, 17, net.scores[0] >= net.scores[1] ? pale : white, net.scores[0] >= net.scores[1] ? blue : gray, 1, 3) +
    txt(x + 110, 28.5, `甲 ${net.scores[0]}`, net.scores[0] >= net.scores[1] ? blue : ink, 10, 'middle', mono) +
    box(x + 82, 42, 56, 17, net.scores[1] > net.scores[0] ? pale : white, net.scores[1] > net.scores[0] ? blue : gray, 1, 3) +
    txt(x + 110, 50.5, `乙 ${net.scores[1]}`, net.scores[1] > net.scores[0] ? blue : ink, 10, 'middle', mono);
  // 5: VGG FC bar comparison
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
    card('vgg', 652, 158, '大网络参数账', '边长翻倍 → 权重 ×4', gVgg(652));
  return svg(820, 114, body, '小型 CNN 比例化分层全景图');
}

const cnnPlayOrder = ['conv', 'relu', 'pool', 'fc'];

lesson('9-4', '一个完整的小型 CNN 前向传播', {
  stars: 3,
  kind: 'flow',
  hideDisabled: true,
  calcOpen: true,
  hint: '修改「输入中心像素 v」并点击「播放 / 下一步」，逐层追踪该数字如何影响最终分类结果',
  why: '分别理解卷积、ReLU、池化、展平与全连接后，把它们首尾串联成一个小型完整网络：修改输入矩阵中心的一个像素，观察这一变化如何逐层传递至最终类别得分，能把各层之间的衔接关系完全打通。',
  principle: [
    '下面是一座完整的 6 层微型 CNN（总计 12 个可学习权重）：',
    {
      ol: [
        '<b>5×5 输入图像</b> — 正中央格 (2, 2) 的灰度值 v 可随时修改。',
        '<b>2×2 卷积层（4 个权重 [−1, 1; −1, 1]）</b> — 检测「右亮左暗」竖直边界，不补零输出 4×4 特征图。',
        '<b>ReLU 激活层（0 权重）</b> — 将所有负响应截断为 0，引入非线性。',
        '<b>2×2 步长 2 最大池化（0 权重）</b> — 每 2×2 小块保留最大激活值，4×4 压缩为 2×2。',
        '<b>展平（Flatten）</b> — 将 2×2 矩阵按行排成 4 维向量，只改排列不改数值。',
        '<b>全连接分类层（4×2 = 8 个权重）</b> — 分别算出「类别甲」与「类别乙」的得分，得分高者胜出。',
      ],
    },
  ],
  overview: cnnOverviewSvg,
  onStage: (s, id) => {
    s.stage = id;
  },
  play: (s, d) => {
    let idx = cnnPlayOrder.indexOf(s.stage);
    s.stage = cnnPlayOrder[(idx < 0 ? 0 : idx + d + cnnPlayOrder.length) % cnnPlayOrder.length];
  },
  delay: 1600,
  playStatus: (s) => {
    let idx = cnnPlayOrder.indexOf(s.stage);
    return idx >= 0 ? `前向传播第 ${idx + 1} / 4 阶段（v = ${s.v}）` : '工程尺度参数分析';
  },
  guide:
    '点击顶部比例化特征图流程（或按「播放」）逐层查看前向传播，再将「输入中心像素 v」由 5 改为 0 或 9，观察单个像素的改动如何穿过 4 个卷积窗口、ReLU、池化与全连接，最终改变类别甲与类别乙的胜负。',
  presets: [
    { label: 'v=5 · 卷积层（默认：甲 3 vs 乙 1）', state: { stage: 'conv', v: 5, j: 6 } },
    { label: 'v=0 · 分类层（乙 4 超过甲 −1）', state: { stage: 'fc', v: 0, j: 6 } },
    { label: 'v=9 · 分类层（甲 11 领先乙 −3）', state: { stage: 'fc', v: 9, j: 6 } },
    { label: 'ReLU 截断负响应', state: { stage: 'relu', v: 5 } },
    { label: '2×2 最大池化下采样', state: { stage: 'pool', v: 5, q: 1 } },
    { label: '大网络末端边长 7→14（参数×4）', state: { stage: 'vgg', bigSide: '14' } },
  ],
  controls: [
    range('v', '输入中心像素 v', 0, 9, 5),
    range('j', '卷积窗口序号', 1, 16, 6),
    range('q', '池化块序号', 1, 4, 1),
    choice('bigSide', '大网络末端边长', '7|14|28', '7'),
  ],
  init: { stage: 'conv' },
  disabled: (s, k) =>
    (k === 'j' && s.stage !== 'conv') ||
    (k === 'q' && s.stage !== 'pool') ||
    (k === 'bigSide' && s.stage !== 'vgg') ||
    (k === 'v' && s.stage === 'vgg'),
  params: [
    { key: 'v', name: '输入中心像素 v', meaning: '5×5 输入矩阵正中央 (2,2) 的像素值', effect: '同时影响 4 个相邻 2×2 卷积窗，逐层传递至最终分类得分', watch: '顶部特征图实时得分与下方各层高亮格数值' },
    { key: 'bigSide', name: '大网络末端边长', meaning: '展平前 512 通道特征图的边长（7、14 或 28）', effect: '特征图边长增加一倍，展平长度与后续全连接参数量增加至原来的四倍', watch: '「大网络参数账」表中末端全连接权重数' },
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
          panel('2×2 共享核（检右亮左暗）', matrix(net.k, 2, 65, 42, 65, (i) => (net.k[i] > 0 ? true : lemon)), 260, 224),
          panel('4×4 卷积输出（当前蓝格）', matrix(net.z, 4, 34, 16, 48, (i) => i === j), 260, 224),
        ) +
        note(`窗口 (${x},${y})：(${patch[1]}+${patch[3]}) − (${patch[0]}+${patch[2]}) = <b>${net.z[j]}</b>`, `最终分类预览：甲 <b>${net.scores[0]}</b> vs 乙 <b>${net.scores[1]}</b>`)
      );
    }
    if (s.stage === 'relu') {
      return (
        row(
          panel('卷积原始输出（红格为负）', matrix(net.z, 4, 34, 16, 48, (i) => (net.z[i] < 0 ? rose : false)), 260, 224),
          panel('ReLU 输出 max(0, z)（负值归零）', matrix(net.b, 4, 34, 16, 48, (i) => net.z[i] < 0), 260, 224),
        ) +
        note(`共 <b>${net.z.filter((x) => x < 0).length}</b> 个负响应被置零`, `形状保持 4×4，参数量 <b>0</b>`)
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
          panel('4×4 ReLU 激活图（当前 2×2 池化块）', matrix(net.b, 4, 34, 16, 48, (i) => floor(i / 8) === x && floor((i % 4) / 2) === y), 260, 224),
          panel('2×2 最大池化结果（步长 2）', matrix(net.c, 2, 65, 42, 65, (i) => i === j), 260, 224),
        ) +
        note(`第 ${s.q} 块 max(${blk.join(', ')}) = <b>${net.c[j]}</b>`, `尺寸减半 4×4 → 2×2，参数量 <b>0</b>`)
      );
    }
    if (s.stage === 'fc') {
      let win = net.scores[0] === net.scores[1] ? '两类平手' : net.scores[0] > net.scores[1] ? '类别甲胜出' : '类别乙胜出';
      return (
        row(
          panel('2×2 池化输出 → 展平 [c₀,c₁,c₂,c₃]', matrix(net.c, 2, 65, 42, 65, () => true), 260, 224),
          panel(
            '全连接分类得分（4 输入 × 2 类 = 8 权）',
            txt(130, 34, `展平向量：[${net.c.join(', ')}]`, ink, 13.5, 'middle', mono) +
              box(22, 62, 216, 56, net.scores[0] >= net.scores[1] ? pale : white, net.scores[0] >= net.scores[1] ? blue : grid, 1.5, 4) +
              txt(130, 82, `类别甲得分 = ${net.scores[0]}`, net.scores[0] >= net.scores[1] ? blue : ink, 15, 'middle', sans, 'font-weight="700"') +
              txt(130, 104, `权重 [1, 0, 1, −1]`, gray, 11.5, 'middle', mono) +
              box(22, 132, 216, 56, net.scores[1] > net.scores[0] ? pale : white, net.scores[1] > net.scores[0] ? blue : grid, 1.5, 4) +
              txt(130, 152, `类别乙得分 = ${net.scores[1]}`, net.scores[1] > net.scores[0] ? blue : ink, 15, 'middle', sans, 'font-weight="700"') +
              txt(130, 174, `权重 [0, 2, −1, 1]`, gray, 11.5, 'middle', mono),
            260,
            224,
          ),
        ) +
        note(`展平 [${net.c.join(', ')}]`, `甲 = <b>${net.scores[0]}</b>`, `乙 = <b>${net.scores[1]}</b>`, `判定：<b>${win}</b>`)
      );
    }
    // stage === 'vgg'
    let side = +s.bigSide,
      flatN = side * side * 512,
      fcW = flatN * 4096;
    return (
      tabHtml(
        '网络层级（典型 VGG 片段）|输出形状|可学习权重数',
        [
          ['输入图像', '224 × 224 × 3', '0'],
          ['第 1 层 3×3 卷积（64 核）', '224 × 224 × 64', '3×3×3×64 = 1,728'],
          ['第 2 层 3×3 卷积（64 核）', '224 × 224 × 64', '3×3×64×64 = 36,864'],
          ['2×2 最大池化', '112 × 112 × 64', '0'],
          [`末端展平（${side}×${side}×512）`, flatN.toLocaleString(), '0'],
          ['全连接层（输出 4096）', '4,096', `<b style="color:${red}">${fcW.toLocaleString()}</b>`],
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
      return `<span class="warn">为何展平前需先用池化压缩特征图尺寸：</span> 当末端边长为 <b>${side}</b> 时，单层全连接权重达到 <b>${(fcW / 1e6).toFixed(1)} M</b>——特征图边长增加一倍（如 7→14），空间面积变为四倍，全连接层参数量随之增加至原来的四倍，远大于前面全部卷积层之和。`;
    }
    return `当前输入中心像素 <b>v = ${s.v}</b> 经完整 6 层前向传播：5×5 输入 → 4×4 卷积 → ReLU 负值归零 → 2×2 最大池化得 <b>[${net.c.join(', ')}]</b> → 全连接分类得 <b>甲=${net.scores[0]}、乙=${net.scores[1]}</b>（${net.scores[0] === net.scores[1] ? '两类平手' : net.scores[0] > net.scores[1] ? '类别甲胜出' : '类别乙胜出'}）。调整 v 可观察单个像素改动如何逐层传递至最终得分。`;
  },
  calcDetail: (s) => {
    let net = rt(s).net;
    return `<div class="calc">全链条快照（v=${s.v}）：展平向量 c = [${net.c.join(', ')}] → 甲 = ${net.c.map((x, i) => `${x}×(${net.wFc[0][i]})`).join(' + ')} = <b>${net.scores[0]}</b>；乙 = ${net.c.map((x, i) => `${x}×(${net.wFc[1][i]})`).join(' + ')} = <b>${net.scores[1]}</b>（整座小网络权重 = 卷积 4 + 全连接 8 = <b>12</b>）。</div>`;
  },
  formula: tex`\text{Input}\xrightarrow{\text{Conv}}\xrightarrow{\text{ReLU}}\xrightarrow{\text{MaxPool}}\xrightarrow{\text{Flatten}}\xrightarrow{\text{FC}}\text{Scores}`,
  symbols: '卷积提取局部特征，ReLU 引入非线性，最大池化压缩尺寸，全连接汇总全局特征完成分类。',
});

// =========================================================================
// 9.5 激活函数与深层梯度消失
// =========================================================================
const acts = [
  ['Sigmoid', blue, (x) => 1 / (1 + exp(-x)), (v) => v * (1 - v), ''],
  ['Tanh', green, Math.tanh, (v) => 1 - v * v, '6 3'],
  ['ReLU', amber, (x) => max(0, x), (v) => +(v > 0), '8 3 2 3'],
];

lesson('9-5', '激活函数与深层梯度消失', {
  stars: 3,
  kind: 'observe',
  hint: '拖动左右两图的蓝色探针 z 移入红底饱和区，观察反向传播 n 层连乘后梯度怎样归零',
  why: '如果不加激活函数，把 100 层线性矩阵乘在一起，数学上仍然等价于 1 层线性变换，永远分不开弯曲的复杂边界。但加了激活函数（如 Sigmoid）后，深层网络反向传播却经常“学不动”——原因就藏在一阶导数的红底饱和区里！',
  principle: [
    '训练神经网络靠<b>反向传播（链式求导）</b>把误差从输出层一路传回浅层，每经过一层都要乘上该层激活函数的局部斜率（一阶导数）：',
    {
      table: [
        '激活函数|公式|导数最大值|深层训练表现',
        [
          ['Sigmoid σ(z)', '1 / (1 + e^(−z))', '仅 <b>0.25</b>（在 z=0 处）', '每层至少缩水到 1/4，进两端饱和区更趋近 0 → <b>极易梯度消失</b>'],
          ['Tanh(z)', '(e^z − e^(−z))/(e^z + e^(−z))', '1.0（在 z=0 处）', '零均值优于 Sigmoid，但两端饱和区导数仍归 0'],
          ['ReLU', 'max(0, z)', '正半轴恒为 <b>1.0</b>', '正半轴永不饱和、<b>有效缓解梯度消失</b>且计算极快（负半轴置 0）'],
        ],
      ],
    },
  ],
  guide:
    '<b>左图</b>是三条激活函数输出曲线；<b>右图</b>是对应的一阶导数（反向传播局部斜率），其中<b>两侧红底区域为饱和区</b>，蓝虚线标出 Sigmoid 导数的天花板 0.25。拖动探针 z 到 5 观察 12 层连乘结果的数量级崩塌！',
  presets: [
    { label: 'z = 0（Sigmoid 导数最高也仅 0.25）', state: { z: 0, n: 8 } },
    { label: 'z = 5 饱和区（12 层连乘彻底归零！）', state: { z: 5, n: 12 } },
    { label: 'z = 1.5 正半轴（ReLU 斜率恒为 1）', state: { z: 1.5, n: 10 } },
    { label: 'z = −2 负半轴（ReLU 死亡区导数为 0）', state: { z: -2, n: 6 } },
  ],
  controls: [
    range('z', '激活前输入 z', -6, 6, 1, 0.1),
    range('n', '反向传播连乘层数 n', 1, 20, 8),
  ],
  hit: { z: (s, x) => (s.z = fix(12 * x - 6, 1)) },
  params: [
    { key: 'z', name: '输入 z', meaning: '神经元线性加权和送入激活函数之前的数值', effect: '绝对值大于 3 时 Sigmoid/Tanh 跌入红底饱和区，导数几乎为 0', watch: '右图三条导数曲线的纵坐标高度' },
    { key: 'n', name: '连乘层数 n', meaning: '误差反向传播穿过多少个相同斜率的隐藏层', effect: '斜率 < 1 时呈指数衰减（0.25^n 瞬间归零），ReLU 正区 1^n 始终为 1', watch: '底部三种激活函数 n 层连乘的数量级差距' },
  ],
  draw: (s) => {
    let baseOpts = {
      w: 380,
      h: 235,
      probe: round((s.z + 6) * 10),
      ticks: [[0, -6], [30, -3], [60, 0], [90, 3], [120, 6]],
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
                bands: i ? [[0, 30, '#fef2f2', '负饱和区', red], [90, 120, '#fef2f2', '正饱和区', red]] : [],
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
            `<span style="color:${c}">${name}：斜率 ${fix(ds[i], 4)} → ${s.n} 层连乘 <b>${(ds[i] ** s.n).toExponential(1)}</b></span>`,
        ),
      )
    );
  },
  narrate: (s) => {
    let [dSig, dTanh, dRelu] = rt(s).act.ds;
    if (abs(s.z) >= 3)
      return `<span class="warn">已进入红底饱和区（z = ${s.z}）！</span> Sigmoid 局部斜率仅 <b>${fix(dSig, 4)}</b>，Tanh 仅 <b>${fix(dTanh, 4)}</b> → 反向连乘 ${s.n} 层后梯度衰减到 <b>${(dSig ** s.n).toExponential(1)}</b>，浅层权重彻底收不到更新信号（<b>梯度消失</b>）！${s.z > 0 ? `而 ReLU 在正半轴斜率恒为 <b>1</b>，${s.n} 层连乘依然是 <span class="ok">1.0</span>！` : '注意负半轴 ReLU 输出和导数均为 0（神经元失活）。'}`;
    return `在 z = ${s.z} 处：即便在 Sigmoid 斜率最大的中心区附近（${fix(dSig, 4)} ≤ 0.25），连乘 ${s.n} 层后梯度也缩水到 <b>${(dSig ** s.n).toExponential(1)}</b>；${dRelu ? `而 ReLU 正半轴导数恒为 <b>1</b>，梯度无损直达浅层。` : '而在负半轴 ReLU 截断为 0。'}`;
  },
  formula: tex`\sigma'(z)=\sigma(z)(1-\sigma(z))\le 0.25,\qquad \tanh'(z)=1-\tanh^2(z),\qquad \mathrm{ReLU}'(z)=[z>0]`,
  symbols: 'z 为激活前加权和，撇号表示一阶导数；反向传播总梯度与各层局部导数的连乘积成正比。',
});

// =========================================================================
// 9.6 ResNet 残差连接与 Bottleneck 瓶颈结构
// =========================================================================
lesson('9-6', 'ResNet 残差连接与 Bottleneck 瓶颈结构', {
  stars: 3,
  kind: 'flow',
  hint: '调节输入输出通道 C 与瓶颈中间通道 B，比较直接 3×3 与残差瓶颈的参数压缩比',
  why: '普通卷积网络堆叠到较深层数后，往往连训练误差也反而升高（网络退化），同时当通道数升至 256 以上时，直接做 3×3 卷积的参数开销非常可观。ResNet 结合「跳跃连接 +x」与「1×1 瓶颈降维」解决了这两类核心问题。',
  principle: [
    'ResNet 的两项核心设计分工明确：',
    {
      ol: [
        '<b>跳跃连接 y = F(x) + x（缓解梯度消失与网络退化）</b>：反向求导得 <b>∂y/∂x = J_F(x) + I</b>，恒等项 <b>+I</b> 使误差梯度能够绕过残差分支直接回传浅层；当深层冗余时，网络只需学习 F(x) = 0 即可退化为恒等映射 y = x，避免深层精度劣于浅层。',
        '<b>Bottleneck 瓶颈结构（1×1 降维 → 3×3 卷积 → 1×1 升维）</b>：3×3 空间卷积参数量按 <b>9C²</b> 增长；先用 1×1 卷积将 256 通道压缩至 64 通道（参数 256×64），再在 64 通道上做 3×3 卷积（9×64²），最后用 1×1 卷积恢复至 256 通道（64×256），总参数由 <b>589,824</b> 降至 <b>69,632（减少约 88%）</b>，同时保持输入输出通道数一致以便相加。',
      ],
    },
  ],
  guide:
    '上排方案 A 为直接 3×3 卷积（9C² 权重）；下排方案 B 为 ResNet Bottleneck（灰色括号内为残差分支 F(x)，下方蓝线为恒等映射跳跃连接 +x）；底部两条水平柱实时对比两者的参数量与压缩比。',
  presets: [
    { label: '经典 ResNet-50 瓶颈（C=256, B=64）', state: { c: 256, b: 64, side: '56' } },
    { label: '反例：不降维（C=256, B=256 更耗参数）', state: { c: 256, b: 256, side: '56' } },
    { label: '深层高维通道（C=512, B=128）', state: { c: 512, b: 128, side: '28' } },
  ],
  controls: [
    range('c', '输入输出通道 C', 64, 512, 256, 64),
    range('b', '瓶颈中间通道 B', 16, 256, 64, 16),
    choice('side', '特征图边长', '28|56|112', '56'),
  ],
  params: [
    { key: 'c', name: '输入输出通道 C', meaning: '模块入口与出口的特征图通道数（一致才能做 y = F(x)+x）', effect: '直接 3×3 参数量按 9C² 随通道数平方增长', watch: '方案 A 灰色柱长度与底部总参数量' },
    { key: 'b', name: '中间瓶颈通道 B', meaning: '先用 1×1 卷积压缩到的低维通道数（常取 C/4）', effect: 'B 越小，中间 3×3 卷积的 9B² 开销越低；若 B = C 则无压缩收益', watch: '方案 B 蓝色柱长度与压缩比倍数' },
    { key: 'side', name: '特征图边长', meaning: '输入输出的空间宽高', effect: '边长翻倍时参数量不变，乘加计算量（MACs）增至 4 倍', watch: '底部「计算量」数值变化' },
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
      g +=
        txt(39, y, 'x', ink, 20, 'middle', serif, 'font-style="italic"') +
        txt(755, y, 'y', ink, 20, 'middle', serif, 'font-style="italic"');
    g +=
      arrow(57, 56, 314, 56) +
      block(380, 56, '3 × 3', c, c) +
      arrow(446, 56, 737, 56) +
      arrow(57, 204, 124, 204) +
      path([[124, 158], [124, 150], [636, 150], [636, 158]], gray, 1.1) +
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
      path([[88, 204], [88, 294], [696, 294]], blue, 1.9) +
      arrow(696, 294, 696, 219, blue, 1.9) +
      txt(390, 281, '恒等映射跳跃连接（+ x，梯度高速公路）', blue, 13.5, 'middle', sans, 'font-weight="600"') +
      txt(18, 329, '参数量对比', gray, 13, 'start') +
      box(108, 320, (480 * full) / barMax, 11, '#cbd5e1', ink, 0.8) +
      txt(598, 325, `直接 ${full.toLocaleString()}`, ink, 12, 'start', mono) +
      box(108, 336, (480 * bottle) / barMax, 11, bottle <= full ? pale : rose, bottle <= full ? blue : red, 1.1) +
      txt(598, 341, `瓶颈 ${bottle.toLocaleString()} (${fix((100 * bottle) / full, 1)}%)`, bottle <= full ? blue : red, 12, 'start', mono);

    if (matchMedia('(max-width:680px)').matches) {
      const mb = (x, y, k, m, n) =>
        box(x - 51, y, 102, 49, white, ink) +
        txt(x, y + 13, k, ink, 14) +
        txt(x, y + 33, `${m} → ${n}`, gray, 12, 'middle', mono);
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
        path([[205, 42], [278, 42], [278, 287]], blue, 2) +
        arrow(278, 287, 218, 287, blue, 2) +
        dotAt(205, 42, 3, blue);
    }
    return (
      svg(...(matchMedia('(max-width:680px)').matches ? [300, 320] : [790, 360]), g, '直接卷积与残差瓶颈架构对比') +
      note(
        `直接 3×3：<b>${full.toLocaleString()}</b>`,
        `Bottleneck：${p1.toLocaleString()} + ${p2.toLocaleString()} + ${p1.toLocaleString()} = <b>${bottle.toLocaleString()}</b>`,
        `压缩比 <b>${fix(full / bottle)}×</b>`,
        `计算量 ${fix((full * s.side * s.side) / 1e6, 1)} → <b>${fix((bottle * s.side * s.side) / 1e6, 1)} M</b>`,
      )
    );
  },
  narrate: (s) => {
    let { c, b, full, p1, p2, bottle, ratio } = rt(s).rn;
    if (b >= c)
      return `<span class="warn">不降维时参数量反而增加：</span> 当中间通道 B = ${b} ≥ 输入通道 C = ${c} 时，中间 3×3 卷积未缩减，还额外增加两次 1×1 卷积，总参数 ${bottle.toLocaleString()} 超过直接卷积的 ${full.toLocaleString()}（${fix((100 * bottle) / full, 1)}%）。将 B 设为 C/4 = ${max(16, c >> 2)} 可观察瓶颈压缩效果。`;
    return `<span class="ok">参数量压缩至原来的 1/${fix(ratio)}（占比 ${fix((100 * bottle) / full, 1)}%）：</span> 先将 ${c} 通道经 1×1 降为 ${b} 通道（${p1.toLocaleString()} 权），再做 3×3 卷积（<b>${p2.toLocaleString()}</b> 权）并升回 ${c} 通道（${p1.toLocaleString()} 权），配合蓝色跳跃连接保证 ∂y/∂x = J_F + I，兼顾深层训练稳定性与计算效率。`;
  },
  formula: tex`y=F(x)+x,\qquad \frac{\partial y}{\partial x}=J_F(x)+I,\qquad N_{\rm bottle}=2CB+9B^2\ll 9C^2`,
  symbols: 'x 为输入，F(x) 为残差分支，I 为恒等映射贡献的单位矩阵；C 为输入输出通道数，B 为瓶颈压缩通道数。',
  pitfalls: ['<b>1×1 卷积不是摆设</b>：它虽不看空间邻域，但跨越全部输入通道做线性组合，正是它以极低代价实现了通道降维、升维与跨通道信息融合！'],
  check: [
    '把 Bottleneck 的中间通道 B 设成和输入通道 C 一样大（例如都是 256），它还能省参数吗？',
    '不能，反而更贵！此时直接 3×3 需要 9C² 参数，而三层 Bottleneck 需要 C² + 9C² + C² = 11C² 参数。省参数的本质来自把 B 压小（如 B = C/4）。',
  ],
});
