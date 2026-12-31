'use strict';

// =========================================================================
// 1.1 取样与量化
// =========================================================================
lesson('1-1', '取样与量化', {
  stars: 3,
  kind: 'observe',
  hideDisabled: true,
  shared: true,
  hint: '调节空间分辨率与量化位数',
  why: '把连续景物转为数字图像需要两步：空间坐标离散化称为取样，灰度幅值离散化称为量化。',
  principle: [
    '数字图像用二维矩阵 f(x, y) 表示，行列坐标给出像素位置，元素值给出该点灰度。图像分辨率取决于空间分辨率 M × N 与灰度级数 L = 2ᵇ。',
    '保持灰度级 L 不变而减少空间取样点数 M × N，像素方块变粗，会出现棋盘状效果（马赛克）；保持 M × N 不变而减少灰度级 L，平滑过渡区域会出现阶梯状的假轮廓。',
    '未压缩灰度图像的数据量为 M × N × b 位（即 M × N × b / 8 字节）。例如 512 × 512 的 8 位灰度图占 256 KB，同尺寸 24 位彩色图为其 3 倍。',
  ],
  guide: '先固定取样点数、只减小量化位数，观察左图渐变带是否裂成阶梯；再恢复 8 位、减少取样点数，观察右图斜边出现的方块。',
  presets: [
    { label: '64 × 64，4 位', state: { n: '64', b: 4 } },
    { label: '2 位量化（假轮廓）', state: { n: '128', b: 2 } },
    { label: '16 × 16（棋盘效果）', state: { n: '16', b: 8 } },
    { label: '128 × 128，8 位', state: { n: '128', b: 8 } },
  ],
  controls: [choice('n', '每边取样数 M=N', '128|64|32|16|8', '64'), range('b', '量化位数 b', 1, 8, 4, 1, ' bit')],
  params: [
    {
      key: 'n',
      name: '空间分辨率 M × N',
      meaning: '每行与每列采集的像素点数',
      effect: '增大后方块感减弱、细节更清晰，数据量按平方增加',
      watch: '右图物体轮廓与细部线条',
    },
    {
      key: 'b',
      name: '量化位数 b',
      meaning: '每个像素用多少位记录灰度，对应 L = 2ᵇ 个灰度级',
      effect: '每增加 1 位，可用灰度级数翻倍，平滑区域的色带阶梯变细',
      watch: '左图平滑渐变中的明暗分界',
    },
  ],
  draw: (s) => {
    let n = +s.n,
      l = 2 ** s.b;
    const sample = (a) => raster((x, y) => (round((a[idx((x * N) / n, (y * N) / n)] * (l - 1)) / 255) * 255) / (l - 1), n);
    return (
      row(
        photo(`平滑渐变 · ${n}×${n}，${l} 级`, sample(imgs['灰度渐变']), '', true),
        photo(`${source || '摄影师'} · ${n}×${n}，${l} 级`, sample(getImage()), '', true),
      ) + note(`空间分辨率 <b>${n} × ${n}</b>`, `灰度级 L = <b>${l}</b>（${s.b} bit）`, `未压缩数据量 <b>${(n * n * s.b) / 8} B</b>`)
    );
  },
  narrate: (s) => {
    const n = +s.n,
      l = 2 ** s.b;
    return `当前图像每边取 ${n} 个点（共 ${n * n} 像素），每像素用 ${s.b} 位记录 ${l} 级灰度，数据量为 ${n * n * s.b} bit（<b>${(n * n * s.b) / 8} 字节</b>）。${n <= 32 ? '空间取样较粗，像素块边界清晰可见，即棋盘状效果。' : ''}${l <= 16 ? '灰度级数较少，平滑过渡区域裂成明显条带，即假轮廓。' : ''}`;
  },
  formula: tex`L=2^b,\qquad \text{数据量}=M\times N\times b\ \text{bit}`,
  symbols: 'M、N 为图像的行数与列数，b 为每个像素的比特数，L 为灰度级数。',
  pitfalls: ['实验表明，图像本身细节越丰富，固定空间分辨率而单纯增加灰度级对观感的提升越不明显，因此细节丰富的图像只需较少的灰度级。'],
  check: [
    '天空渐变照片出现一圈圈明暗色带，应该提高空间分辨率 M×N 还是灰度级数 L？',
    '应提高灰度级数 L（量化位数 b）。色带断层是亮度档位不足造成的假轮廓，单纯增加像素点数无法补齐缺失的中间灰度。',
  ],
  related: ['6-1', '二维傅里叶变换与频谱'],
});

// =========================================================================
// 1.2 像素坐标、邻接与距离（按课件：4/对角/8 邻域，4/8 邻接，三种距离）
// =========================================================================
lesson('1-2', '像素坐标、邻接与距离', {
  stars: 3,
  kind: 'observe',
  hint: '拖动红点 Q 或点选右侧网格起点',
  why: '图像矩阵以左上角为原点，像素之间的连接和距离都围绕这一坐标约定定义。',
  principle: [
    '课件采用矩阵坐标系：<b>x 轴竖直向下表示行号，y 轴水平向右表示列号</b>。像素 p(x, y) 上下左右 4 点构成 4 邻域 N₄(p)，四个斜角点构成对角邻域 N_D(p)，合起来构成 8 邻域 N₈(p)。',
    '两个像素构成邻接必须同时满足两个条件：位置相邻，且两者的灰度值都满足相似性准则 V。仅有位置相邻不构成邻接；满足 4 邻接的像素必满足 8 邻接，反之不一定成立。',
    '两点间常用欧氏距离 Dₑ、城市街区距离 D₄ 和棋盘距离 D₈。三者恒满足 D₈ ≤ Dₑ ≤ D₄；在图像运算中用 D₄ 或 D₈ 代替 Dₑ 可避免开方，减少计算量。',
  ],
  guide: '拖动左图红点 Q，观察三条等距轮廓的嵌套关系。再点选右图格子并切换 4 邻接与 8 邻接，看斜角相接的区域能否连成一片。',
  presets: [
    { label: '斜向距离对比', state: { r: 4, adj: '4 邻接', v: 3, x: 3, y: 8, seed: 0 } },
    { label: '8 邻接连通', state: { r: 4, adj: '8 邻接', v: 3, x: 3, y: 8, seed: 0 } },
    { label: '放宽准则 V=[0, 5]', state: { r: 4, adj: '4 邻接', v: 5, x: 3, y: 8, seed: 0 } },
  ],
  controls: [range('r', '等距轮廓半径', 1, 5, 4), choice('adj', '邻接方式', '4 邻接|8 邻接'), range('v', '灰度准则上限 V', 1, 8, 3)],
  init: { x: 3, y: 8, seed: 0 },
  hit: {
    pos: (s, x, y) => {
      s.x = floor(y * 10.999);
      s.y = floor(x * 10.999);
    },
    seed: (s, x, y) => (s.seed = floor(y * 6.999) * 7 + floor(x * 6.999)),
  },
  params: [
    {
      key: 'r',
      name: '等距轮廓半径 r',
      meaning: '到中心点 P 距离等于 r 的像素集合',
      effect: '增大后正方形（D₈）、圆形（Dₑ）与菱形（D₄）同步扩张，包含顺序不变',
      watch: '左图三条等距轮廓',
    },
    {
      key: 'adj',
      name: '邻接方式',
      meaning: '选择仅允许上下左右连通（4 邻接）还是包含对角连通（8 邻接）',
      effect: '切为 8 邻接后，仅在角点相接且灰度属于 V 的像素也会连通',
      watch: '右图蓝色连通区域面积',
    },
    {
      key: 'v',
      name: '灰度准则上限 V',
      meaning: '相似性集合 V = [0, 上限]，像素灰度落入 V 才允许参与邻接',
      effect: '增大后更多像素满足灰度条件，原先被隔开的区域连成一体',
      watch: '右图浅灰格子并入蓝区的情况',
    },
  ],
  draw: (s) => {
    let x = s.x - 5,
      y = s.y - 5,
      r = s.r * 22,
      qx = 161 + y * 22,
      qy = 151 + x * 22;
    let left =
      gridAt(40, 30, 11, 11, 22) +
      arrow(29, 19, 294, 19) +
      arrow(29, 19, 29, 284) +
      txt(303, 19, 'y(列)', ink, 12.5, 'middle', sans) +
      txt(16, 286, 'x(行)', ink, 12.5, 'middle', sans) +
      [0, 5, 10]
        .map((k) => txt(51 + k * 22, 10, k, gray, 10.5, 'middle', mono) + txt(19, 41 + k * 22, k, gray, 10.5, 'middle', mono))
        .join('') +
      box(161 - r, 151 - r, 2 * r, 2 * r, 'none', amber, 2) +
      dotAt(161, 151, r, 'none', green, 2) +
      path(
        [
          [161 - r, 151],
          [161, 151 - r],
          [161 + r, 151],
          [161, 151 + r],
          [161 - r, 151],
        ],
        blue,
        2,
      ) +
      pillTxt(161 + r - 10, 151 - r + 10, 'D₈', amber, 12, 'end', mono) +
      pillTxt(161 - r * 0.72, 151 - r * 0.72, 'Dₑ', green, 12, 'middle', mono) +
      pillTxt(161, 151 + r - 10, 'D₄', blue, 12, 'middle', mono) +
      (x || y
        ? path(
            [
              [161, 151],
              [qx, 151],
              [qx, qy],
            ],
            gray,
            1.1,
            'none',
            '3 3',
          )
        : '') +
      dotAt(161, 151) +
      dotAt(qx, qy, 6, red) +
      pillTxt(161, 136, 'P', blue, 14, 'middle', serif, 'font-style="italic" font-weight="700"') +
      pillTxt(qx, qy + (qy < 54 ? 16 : -15), 'Q', red, 14, 'middle', serif, 'font-style="italic" font-weight="700"') +
      zone('pos', 40, 30, 242, 242);

    const a = [
      2, 1, 7, 8, 5, 6, 7, 2, 3, 6, 7, 2, 1, 4, 5, 6, 2, 5, 3, 2, 8, 6, 8, 4, 1, 6, 6, 5, 4, 6, 2, 2, 3, 6, 7, 2, 3, 6, 5, 5, 2, 1, 1, 2, 6, 7,
      8, 2, 3,
    ];
    let seen = new Set([s.seed]),
      diagUsed = 0;
    if (a[s.seed] > s.v) seen.clear();
    for (let i of seen) {
      let ix = floor(i / 7),
        iy = i % 7;
      for (let j = 0; j < 49; j++) {
        if (a[j] > s.v || i === j || seen.has(j)) continue;
        let jx = floor(j / 7),
          jy = j % 7,
          dx = abs(ix - jx),
          dy = abs(iy - jy);
        let ok = s.adj[0] === '4' ? dx + dy === 1 : max(dx, dy) === 1;
        if (ok) {
          if (dx === 1 && dy === 1) diagUsed++;
          seen.add(j);
        }
      }
    }
    rt(s).info = {
      dx: abs(x),
      dy: abs(y),
      d8: max(abs(x), abs(y)),
      de: hypot(x, y),
      d4: abs(x) + abs(y),
      cnt: seen.size,
      val: a[s.seed],
      diagUsed,
    };
    const info = rt(s).info;
    return (
      row(
        panel('等距轮廓 · 中心 P(5, 5)（拖红点 Q）', left, 320, 294),
        panel(
          '连通区域 · 蓝可达 / 灰满足 V 但不连通',
          matrix(a, 7, 34, 18, 36, (i) => (seen.has(i) ? true : a[i] <= s.v ? '#eef0f4' : false)) +
            box(34 + (s.seed % 7) * 36, 18 + floor(s.seed / 7) * 36, 36, 36, 'none', blue, 2) +
            txt(160, 283, `起点 (${floor(s.seed / 7)}, ${s.seed % 7})，灰度 ${a[s.seed]}${a[s.seed] <= s.v ? ' ∈ V' : ' ∉ V'}`, gray, 12.5) +
            zone('seed', 34, 18, 252, 252),
          320,
          294,
        ),
      ) +
      note(
        `Q(${s.x}, ${s.y})`,
        `<span style="color:${amber}">棋盘 D₈ = ${info.d8}</span>`,
        `<span style="color:${green}">欧氏 Dₑ = ${fix(info.de)}</span>`,
        `<span style="color:${blue}"><b>街区 D₄ = ${info.d4}</b></span>`,
        `V = [0, ${s.v}] · 连通 <b>${seen.size}</b> 格`,
      )
    );
  },
  narrate: (s) => {
    let { dx, dy, d8, de, d4, cnt, val, diagUsed } = rt(s).info;
    let distMsg = `P(5, 5) 到 Q(${s.x}, ${s.y}) 的行差 Δx = ${dx}、列差 Δy = ${dy}，算得 D₈ = ${d8}、Dₑ = ${fix(de)}、D₄ = ${d4}${dx && dy ? '，斜向走一步同时消去 1 行和 1 列，所以 D₈ 最小。' : '，沿坐标轴方向三者相等。'}`;
    let connMsg =
      val > s.v
        ? `右图起点灰度为 ${val}，不在相似性准则 V = [0, ${s.v}] 内，因此连通格数为 0。`
        : s.adj === '4 邻接'
          ? `右图按 4 邻接只沿上下左右扩展，连通 <b>${cnt}</b> 格；斜角相邻的浅灰格虽满足灰度 ≤ ${s.v}，但无法跨角连接。`
          : `右图按 8 邻接允许斜角连接（共经过 ${diagUsed} 处对角邻接），连通区域扩大到 <b>${cnt}</b> 格。`;
    return distMsg + '<br>' + connMsg;
  },
  formula: tex`D_8=\max(|\Delta x|,|\Delta y|)\le D_e=\sqrt{\Delta x^2+\Delta y^2}\le D_4=|\Delta x|+|\Delta y|`,
  symbols: 'Δx = |x − s| 为行坐标差，Δy = |y − t| 为列坐标差；V 为灰度相似性准则集合。',
  pitfalls: ['注意区分矩阵坐标与解析几何坐标：本课程与后续的边缘算子、HOG 梯度方向均以 x 向下为行号、y 向右为列号。'],
  check: [
    '两个像素上下紧紧相邻，它们一定构成 4 邻接吗？',
    '不一定。邻接要求同时满足位置相邻和灰度值同属相似性准则 V；只要有一个像素的灰度不在 V 中，两者就不邻接。',
  ],
  related: ['3-2', '滑动模板、互相关与卷积'],
});

// =========================================================================
// 1.3 图像表示与基本代数运算
// =========================================================================
function rgbScene(x, y) {
  let r = 38 + round(140 * (y / 127)),
    g = 38 + round(140 * (x / 127)),
    b = 58;
  if (hypot(x - 42, y - 44) < 28) r = 238;
  if (hypot(x - 42, y - 82) < 28) g = 228;
  if (hypot(x - 76, y - 63) < 28) b = 242;
  if (x > 106) {
    let v = round((255 * y) / 127);
    return [v, v, v];
  }
  return [clamp(r), clamp(g), clamp(b)];
}

lesson('1-3', '图像表示与代数运算', {
  stars: 2,
  kind: 'observe',
  shared: true,
  hint: '点选像素或移动掩膜区域',
  why: '按像素值的表达方式，数字图像分为二值、灰度和彩色三类；两幅同尺寸图像还可以逐点做减法与乘法。',
  principle: [
    '二值图像每个像素只取 0（黑）或 1（白）；8 位灰度图像取值范围为 0～255；RGB 彩色图像由红、绿、蓝三张同尺寸分量图像叠加构成，纯黑为 (0, 0, 0)，纯白为 (255, 255, 255)。',
    '图像减法常用于检测两幅对齐图像之间的变化（静止背景相减归零，变化处留存正负差值），也用于近似计算边缘梯度。结果可能出现负值，显示时通常加偏移标定或取绝对值。',
    '图像乘法常用于局部显示：构造感兴趣区域（ROI）为 1、其余为 0 的二值掩膜模板，与原图逐点相乘即可只保留目标区域。',
  ],
  guide: '在彩色图上点选不同色块，对比三个单通道图的明暗。切换到减法和乘法后，移动圆心观察输出变化。',
  presets: [
    { label: 'RGB 三通道拆解', state: { mode: 'RGB 三通道拆解', x: 42, y: 44 } },
    { label: '图像减法（变化检测）', state: { mode: '图像减法（变化检测）', r: 30, x: 56, y: 64 } },
    { label: '图像乘法（ROI 掩膜）', state: { mode: '图像乘法（ROI 掩膜）', r: 32, x: 56, y: 64 } },
  ],
  controls: [
    choice('mode', '实验内容', 'RGB 三通道拆解|图像减法（变化检测）|图像乘法（ROI 掩膜）'),
    range('r', '区域半径', 10, 52, 30),
    range('x', '中心行 x', 16, 112, 42),
    range('y', '中心列 y', 16, 112, 44),
  ],
  disabled: (s, k) => s.mode === 'RGB 三通道拆解' && k === 'r',
  hit: {
    pixel: (s, x, y) => {
      s.x = clamp(round(y * N), 16, 112);
      s.y = clamp(round(x * N), 16, 112);
    },
  },
  params: [
    {
      key: 'mode',
      name: '实验内容',
      meaning: '切换 RGB 分量拆解、两图相减或掩膜相乘',
      effect: '改变画布展示的运算类型',
      watch: '各通道图或运算结果图',
    },
    { key: 'r', name: '区域半径', meaning: '变化目标或圆形 ROI 掩膜的半径', effect: '增大后覆盖面积按平方扩大', watch: '中图变化区或白色掩膜' },
    { key: 'x', name: '中心行 x', meaning: '取样点或掩膜中心的纵向位置', effect: '增大向下移动', watch: '图中定位框' },
    { key: 'y', name: '中心列 y', meaning: '取样点或掩膜中心的横向位置', effect: '增大向右移动', watch: '图中定位框' },
  ],
  draw: (s) => {
    if (s.mode === 'RGB 三通道拆解') {
      let R = raster((i, j) => rgbScene(i, j)[0]),
        G = raster((i, j) => rgbScene(i, j)[1]),
        B = raster((i, j) => rgbScene(i, j)[2]),
        [rv, gv, bv] = rgbScene(s.x, s.y),
        grayVal = round(0.299 * rv + 0.587 * gv + 0.114 * bv);
      let cursor =
        box(20 + ((s.y - 2) * 220) / N, 3 + ((s.x - 2) * 220) / N, (5 * 220) / N, (5 * 220) / N, 'none', white, 2) +
        box(20 + ((s.y - 2) * 220) / N, 3 + ((s.x - 2) * 220) / N, (5 * 220) / N, (5 * 220) / N, 'none', ink, 0.9) +
        zone('pixel', 20, 3, 220, 220);
      return (
        row(
          panel('RGB 彩色合成图（点击取样）', rgbBitmap(rgbScene, 20, 3, 220) + cursor, 260, 228),
          photo('R 通道（红分量）', R, markPixel(s, 5)),
          photo('G 通道（绿分量）', G, markPixel(s, 5)),
        ) +
        row(
          photo('B 通道（蓝分量）', B, markPixel(s, 5)),
          photo(
            '加权灰度图',
            raster((i, j) => round(0.299 * R[i * N + j] + 0.587 * G[i * N + j] + 0.114 * B[i * N + j])),
            markPixel(s, 5),
          ),
          panel(
            '当前像素颜色与通道数值',
            box(52, 16, 156, 86, `rgb(${rv},${gv},${bv})`, ink, 1.2) +
              txt(130, 126, `RGB = (${rv}, ${gv}, ${bv})`, ink, 15, 'middle', mono) +
              txt(130, 152, `加权灰度 = ${grayVal}`, blue, 14, 'middle', mono) +
              txt(130, 180, '黑 (0,0,0) · 白 (255,255,255)', gray, 12),
            260,
            228,
          ),
        ) +
        note(
          `位置 (${s.x}, ${s.y})`,
          `<span style="color:${red}">R=${rv}</span>`,
          `<span style="color:${green}">G=${gv}</span>`,
          `<span style="color:${blue}">B=${bv}</span>`,
          `加权灰度 <b>${grayVal}</b>`,
        )
      );
    }
    let a = getImage('摄影师');
    if (s.mode === '图像减法（变化检测）') {
      let b = raster((i, j, k) => {
        let d = hypot(i - s.x, j - s.y);
        return clamp(a[k] + (d < s.r * 0.55 ? 72 : d < s.r * 0.85 && j > s.y ? -58 : 0));
      });
      let diff = b.map((v, i) => v - a[i]);
      let changed = diff.filter((v) => v !== 0).length;
      rt(s).diff = { changed, hi: max(...diff), lo: min(...diff) };
      return (
        row(
          photo('原图 f₁', a, markPixel(s, 5)),
          photo('变化图 f₂（拖动变化区）', b, markPixel(s, 5)),
          photo(
            '差值图 f₂ − f₁（中灰 = 0）',
            diff.map((v) => clamp(128 + v)),
          ),
        ) + note(`变化像素 <b>${changed}</b> 格`, `最大正差 +${rt(s).diff.hi}`, `最小负差 ${rt(s).diff.lo}`)
      );
    }
    let mask = raster((i, j) => +(hypot(i - s.x, j - s.y) <= s.r)),
      out = a.map((v, i) => v * mask[i]),
      kept = sum(mask);
    rt(s).kept = kept;
    return (
      row(
        photo('原图 f', a, markPixel(s, 5)),
        photo(
          '二值掩膜 M（0 黑 / 1 白）',
          mask.map((v) => v * 255),
          zone('pixel', 20, 3, 220, 220),
        ),
        photo('乘积 f · M（ROI 局部显示）', out),
      ) + note(`ROI 圆心 (${s.x}, ${s.y})，半径 ${s.r}`, `保留 <b>${kept}</b> / ${N * N} 像素（${fix((100 * kept) / (N * N), 1)}%）`)
    );
  },
  narrate: (s) => {
    if (s.mode === 'RGB 三通道拆解') {
      let [rv, gv, bv] = rgbScene(s.x, s.y),
        g = round(0.299 * rv + 0.587 * gv + 0.114 * bv);
      return `像素 (${s.x}, ${s.y}) 的三通道值为 (${rv}, ${gv}, ${bv})，加权灰度 0.299×${rv} + 0.587×${gv} + 0.114×${bv} ≈ <b>${g}</b>。某颜色圆只在对应的基色通道图中呈现高亮。`;
    }
    if (s.mode === '图像减法（变化检测）')
      return `静止背景逐点相减归零（右图以中灰 128 表示 0），共检出 <b>${rt(s).diff.changed}</b> 个变化像素：变亮处偏白（+${rt(s).diff.hi}），变暗处偏黑（${rt(s).diff.lo}）。`;
    return `二值掩膜在圆形 ROI 内取 1、圆外取 0，与原图逐点相乘后，圆内 <b>${rt(s).kept}</b> 个像素原样保留，圆外全部置零。`;
  },
  formula: tex`\mathrm{Gray}=0.299R+0.587G+0.114B,\qquad g_{\rm sub}=f_2-f_1,\qquad g_{\rm mul}=f\cdot M`,
  symbols: 'R、G、B 为红绿蓝三通道灰度（0～255）；M(x, y) ∈ {0, 1} 为二值掩膜模板（0 黑 1 白）。',
  pitfalls: ['图像减法会产生负灰度，若直接截断为 0，变暗区域的变化信息就会丢失；通常需加上偏移量（如 128）标定或取绝对值后再显示。'],
});

// =========================================================================
// 1.4 视觉特性与颜色模型（《第02讲》重点：马赫带与侧抑制、同时对比、RGB/HSI/CMY/YUV）
// =========================================================================
function machProfile(steps, strength) {
  const len = 120,
    bandW = len / steps;
  const phys = seq(len, (i) => {
    const b = min(steps - 1, floor(i / bandW));
    return round(28 + (200 * b) / (steps - 1));
  });
  // Center-excitation minus surround-inhibition (Gaussian surround) models lateral inhibition
  const sigma = 3.2;
  const perc = seq(len, (i) => {
    let acc = 0,
      wsum = 0;
    for (let k = -12; k <= 12; k++) {
      let j = clamp(i + k, 0, len - 1),
        w = exp(-(k * k) / (2 * sigma * sigma));
      acc += w * phys[j];
      wsum += w;
    }
    const surround = acc / wsum;
    return clamp(phys[i] + strength * (phys[i] - surround), 0, 255);
  });
  return { phys, perc, bandW };
}

function hsiWheelSvg(r, g, b) {
  const cx = 105,
    cy = 100,
    R = 72;
  const iVal = (r + g + b) / 3,
    sat = iVal > 0 ? 1 - min(r, g, b) / iVal : 0,
    hueRad = sat > 1e-6 ? (Math.atan2(sqrt(3) * (g - b), 2 * r - g - b) + TAU) % TAU : 0,
    hueDeg = (hueRad * 180) / PI;
  // Draw 36 colored sectors around the perimeter ring
  let ringSectors = '';
  for (let k = 0; k < 36; k++) {
    let a1 = (k * 10 * PI) / 180,
      a2 = ((k + 1) * 10 * PI) / 180;
    let x1 = cx + R * cos(a1),
      y1 = cy - R * sin(a1),
      x2 = cx + R * cos(a2),
      y2 = cy - R * sin(a2);
    let x3 = cx + (R - 12) * cos(a2),
      y3 = cy - (R - 12) * sin(a2),
      x4 = cx + (R - 12) * cos(a1),
      y4 = cy - (R - 12) * sin(a1);
    ringSectors += `<path d="M${fix(x1, 1)},${fix(y1, 1)}L${fix(x2, 1)},${fix(y2, 1)}L${fix(x3, 1)},${fix(y3, 1)}L${fix(x4, 1)},${fix(y4, 1)}Z" fill="hsl(${k * 10 + 5},82%,52%)" stroke="none"/>`;
  }
  const px = cx + sat * (R - 14) * cos(hueRad),
    py = cy - sat * (R - 14) * sin(hueRad);
  const wheel =
    dotAt(cx, cy, R - 12, '#f8fafc', grid, 1) +
    ringSectors +
    dotAt(cx, cy, R, 'none', '#94a3b8', 0.8) +
    dotAt(cx, cy, R - 12, 'none', '#cbd5e1', 0.8) +
    line(cx - (R - 14), cy, cx + (R - 14), cy, grid, 0.8, '3 3') +
    line(cx, cy - (R - 14), cx, cy + (R - 14), grid, 0.8, '3 3') +
    (sat > 1e-6 ? line(cx, cy, px, py, ink, 1.5) : '') +
    dotAt(cx, cy, 2.5, gray) +
    dotAt(px, py, 6, `rgb(${r},${g},${b})`, ink, 1.6) +
    txt(cx + R + 12, cy, '红 0°', red, 10.5, 'start') +
    txt(cx - R - 10, cy, '青', '#0284c7', 10.5, 'end') +
    txt(cx, cy - R - 10, '绿 / 黄', green, 10.5) +
    txt(cx, cy + R + 11, '蓝 / 品红', blue, 10.5);

  // Vertical intensity bar I + color swatch
  const barX = 242,
    barTop = 26,
    barH = 148,
    iy = barTop + barH * (1 - iVal / 255);
  const iBar =
    `<defs><linearGradient id="igrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs>` +
    box(barX, barTop, 20, barH, 'url(#igrad)', '#94a3b8', 1) +
    line(barX - 4, iy, barX + 24, iy, blue, 2.2) +
    txt(barX + 10, 14, '亮度 I', ink, 11.5) +
    txt(barX + 10, 188, fix(iVal, 0), blue, 12, 'middle', mono);

  return { wheel: wheel + iBar, iVal, sat, hueDeg };
}

lesson('1-4', '视觉特性与颜色模型', {
  stars: 2,
  kind: 'observe',
  hint: '切换视觉现象或调整颜色分量',
  why: '一条灰度均匀的色带，靠近两侧边缘的部分为什么看起来深浅不同？判断亮度时，人眼也会受到周围亮度的影响。',
  principle: [
    '视网膜上约有 600～700 万个锥状体（负责明视觉与辨色）和 7500 万～1.5 亿个杆状体（负责暗视觉、对亮度敏感但不辨色）。感光细胞之间存在侧抑制：某点响应会受到周围亮度的削弱，数学上类似“中心兴奋 − 周边抑制”的差分运算。',
    '<b>马赫带效应</b>可以用侧抑制模型来解释：在亮度阶梯交界处，亮侧看起来多出一条更亮的带，暗侧多出一条更暗的带。这说明人眼本身具有边缘增强特性。<b>同时对比</b>则表现为同一块灰色在暗背景上显亮、在亮背景上显暗。',
    {
      table: [
        '模型|分量|适用场合|主要特点',
        [
          ['RGB', '红、绿、蓝', '显示器、摄像头、存储', '三基色相加，面向设备，三分量高度相关'],
          ['HSI', '色调 H、饱和度 S、亮度 I', '彩色图像增强、分割', '亮度与色度分离，仅增强 I 可避免偏色'],
          ['CMY / CMYK', '青、品红、黄（+黑）', '彩色打印、印刷', '颜料减色模型，与 RGB 互为补色'],
          ['YUV / YCbCr', '亮度 Y 与两个色差', '电视传输、JPEG / 视频压缩', '分离亮度与色度，便于对色度降采样'],
        ],
      ],
    },
  ],
  guide: '先观察马赫带灰度阶梯的交界处，拖动探针对比物理阶梯与侧抑制感知曲线；再切换到颜色模型，把 R、G、B 调成相等观察饱和度变化。',
  presets: [
    { label: '马赫带与侧抑制', state: { view: '马赫带与侧抑制', steps: 6, inh: 0.7, pos: 40 } },
    { label: '同时对比', state: { view: '同时对比', gap: 90 } },
    { label: '彩色 HSI 解耦', state: { view: '颜色模型', r: 220, g: 140, b: 40 } },
    { label: '中性灰（S = 0）', state: { view: '颜色模型', r: 128, g: 128, b: 128 } },
  ],
  controls: [
    choice('view', '观察内容', '马赫带与侧抑制|同时对比|颜色模型'),
    range('steps', '阶梯段数', 4, 8, 6),
    range('inh', '侧抑制强度', 0, 1.2, 0.7, 0.1),
    range('pos', '观察位置', 0, 119, 40),
    range('gap', '背景偏差', 0, 127, 90),
    range('r', '红 R', 0, 255, 220),
    range('g', '绿 G', 0, 255, 140),
    range('b', '蓝 B', 0, 255, 40),
  ],
  hideDisabled: true,
  disabled: (s, k) => {
    if (k === 'view') return false;
    if (s.view === '马赫带与侧抑制') return !['steps', 'inh', 'pos'].includes(k);
    if (s.view === '同时对比') return k !== 'gap';
    return !['r', 'g', 'b'].includes(k);
  },
  hit: { probe: setpoint('pos', 120) },
  params: [
    { key: 'view', name: '观察内容', meaning: '切换马赫带效应、同时对比或颜色模型转换', effect: '更新主图示与控件', watch: '整个画布' },
    {
      key: 'steps',
      name: '阶梯段数',
      meaning: '灰度条被等分为多少块均匀灰度区',
      effect: '阶梯越多，相邻两级的灰度差越小',
      watch: '上方阶梯条的相邻边界',
    },
    {
      key: 'inh',
      name: '侧抑制强度',
      meaning: '邻域亮度对当前点响应的抑制系数',
      effect: '增大时交界处的亮侧过冲与暗侧下冲更明显',
      watch: '下方蓝色感知曲线在阶跃处的尖峰',
    },
    {
      key: 'pos',
      name: '观察位置',
      meaning: '沿灰度条读取物理值与感知值的横坐标',
      effect: '拖动查看台阶中部与交界两侧的数值差异',
      watch: '竖直虚线探针',
    },
    {
      key: 'gap',
      name: '背景偏差',
      meaning: '两侧背景相对灰度 128 的偏移量',
      effect: '两侧背景亮度差等于偏差的两倍',
      watch: '两块数值相同的中央灰块',
    },
    ...['r', 'g', 'b'].map((key, i) => ({
      key,
      name: ['红 R', '绿 G', '蓝 B'][i],
      meaning: '该基色通道的 8 位强度（0～255）',
      effect: '改变混合色及 HSI、CMY、YUV 各分量值',
      watch: '混合色块、HSI 色环指针与换算表',
    })),
  ],
  draw(s) {
    if (s.view === '马赫带与侧抑制') {
      const { phys, perc, bandW } = machProfile(s.steps, s.inh);
      rt(s).mach = { phys: phys[s.pos], perc: perc[s.pos] };
      const small = isNarrowScreen(),
        width = small ? 310 : 660;
      const x0 = small ? 32 : 44,
        wPlot = width - x0 - 15,
        strip = seq(s.steps, (b) => {
          const v = round(28 + (200 * b) / (s.steps - 1)),
            bx = x0 + (wPlot * b) / s.steps,
            bw = wPlot / s.steps;
          return box(bx, 6, bw, 68, `rgb(${v},${v},${v})`, 'none') + txt(bx + bw / 2, 86, v, gray, small ? 13 : 11.5, 'middle', mono);
        }).join('');
      const px = x0 + (wPlot * s.pos) / 119;
      return (
        svg(
          width,
          292,
          txt(
            width / 2,
            14,
            small ? '灰度阶梯（拖动虚线读数）' : '均匀灰度阶梯（每块内部灰度恒定，观察相邻交界线）',
            ink,
            13,
            'middle',
            sans,
            'font-weight="600"',
          ) +
            `<g transform="translate(0,26)">` +
            strip +
            box(x0, 6, wPlot, 68, 'none', '#94a3b8', 1) +
            line(px, 4, px, 76, blue, 1.4, '4 3') +
            zone('probe', x0, 6, wPlot, 68) +
            `</g>` +
            `<g transform="translate(0,126)">` +
            plot(
              [
                [phys, '#64748b', '5 3'],
                [perc, blue],
              ],
              {
                w: width,
                h: 162,
                x: x0,
                l: 0,
                hig: 265,
                probe: s.pos,
                hit: 'probe',
                ticks: [
                  [0, '暗端'],
                  [60, '中部'],
                  [119, '亮端'],
                ],
                legendItems: [
                  [small ? '物理灰度' : '物理灰度（实际平坦）', '#64748b', '5 3'],
                  [small ? '模拟响应' : '模拟侧抑制响应（边界过冲）', blue],
                ],
                legendAlign: 'left',
              },
            ) +
            `</g>`,
          '马赫带效应与侧抑制感知曲线',
        ) +
        note(
          `观察位置 ${s.pos}`,
          `物理灰度 <b>${phys[s.pos]}</b>`,
          `模拟响应 <b>${fix(perc[s.pos], 1)}</b>`,
          `偏差 ${fix(perc[s.pos] - phys[s.pos], 1)}`,
        )
      );
    }
    if (s.view === '同时对比')
      return row(
        ...[-1, 1].map((d) => {
          const v = 128 + d * s.gap;
          return panel(
            '背景灰度 ' + v,
            box(12, 0, 256, 168, `rgb(${v},${v},${v})`) + box(100, 44, 80, 80, '#808080') + txt(140, 189, '中心灰度 128', ink, 15),
            280,
            208,
          );
        }),
      );
    const { r, g, b } = s,
      { wheel, iVal, sat, hueDeg } = hsiWheelSvg(r, g, b),
      hStr = sat > 1e-6 ? fix(hueDeg, 1) + '°' : '无定义',
      y = 0.299 * r + 0.587 * g + 0.114 * b;
    return (
      row(
        panel(
          'RGB 三路色光与混合色',
          [r, g, b]
            .map(
              (v, k) =>
                txt(18, 22 + k * 34, 'RGB'[k], ink, 14) +
                box(38, 12 + k * 34, 206, 20, '#edf1f7') +
                box(38, 12 + k * 34, (206 * v) / 255, 20, ['#c53527', '#14804b', blue][k]) +
                txt(272, 22 + k * 34, v, ink, 13.5, 'middle', mono),
            )
            .join('') +
            box(38, 118, 206, 66, `rgb(${r},${g},${b})`, '#94a3b8', 1) +
            txt(141, 196, `RGB (${r}, ${g}, ${b})`, gray, 12, 'middle', mono),
          300,
          208,
        ),
        panel('HSI 色环（角度 H · 半径 S · 右柱 I）', wheel, 300, 208),
      ) +
      tabHtml('模型|分量一|分量二|分量三', [
        ['RGB', 'R = ' + r, 'G = ' + g, 'B = ' + b],
        ['HSI', 'H = ' + hStr, 'S = ' + fix(sat * 100, 1) + '%', 'I = ' + fix(iVal, 1)],
        ['CMY', 'C = ' + (255 - r), 'M = ' + (255 - g), 'Y = ' + (255 - b)],
        ['YUV', 'Y = ' + fix(y, 1), 'U = ' + fix(0.492 * (b - y), 1), 'V = ' + fix(0.877 * (r - y), 1)],
      ])
    );
  },
  narrate(s) {
    if (s.view === '马赫带与侧抑制') {
      const { phys, perc } = rt(s).mach,
        diff = perc - phys;
      return `在位置 ${s.pos} 处，物理灰度为 ${phys}，计入侧抑制后的感知响应为 <b>${fix(perc, 1)}</b>（偏差 ${diff >= 0 ? '+' : ''}${fix(diff, 1)}）。${!s.inh ? '侧抑制强度为 0，两条曲线重合。逐渐调高强度，比较交界两侧的变化。' : abs(diff) < 0.05 ? '此处两条曲线几乎重合。将探针移到交界线两侧，对比偏差的正负。' : diff > 0 ? '邻域里有较暗的像素，周围的抑制较弱，亮侧显得更亮。' : '邻域里有较亮的像素，周围的抑制较强，暗侧显得更暗。'} 蓝线是模型示意，不能直接当作人眼的实测读数。`;
    }
    if (s.view === '同时对比')
      return s.gap
        ? `两块中心灰的物理值均为 128。左块比背景高 ${s.gap} 级，右块比背景低 ${s.gap} 级，因此左块在视觉上显得更亮。`
        : '两侧背景与中心方块灰度均为 128，方块边界完全消失。';
    return s.r === s.g && s.g === s.b
      ? '三通道数值相等时为无彩色（灰/黑/白），饱和度 S = 0、色差 U = V = 0，色调 H 无定义。'
      : 'HSI 将亮度 I 与色调 H、饱和度 S 解耦，因此彩色图像做直方图均衡化或增强时，常转到 HSI 只处理 I 分量再转回 RGB，以免分别改 R、G、B 引起偏色。';
  },
  formula: tex`I=\frac{R+G+B}{3},\qquad S=1-\frac{3\min(R,G,B)}{R+G+B},\qquad Y=0.299R+0.587G+0.114B`,
  symbols: '按 8 位 RGB（0～255）计算；H 为色环角度（红 0°、绿 120°、蓝 240°），CMY 与 RGB 互补，U、V 为色差分量。',
  pitfalls: [
    '不要直接对彩色图的 R、G、B 三个通道各自做直方图均衡化，各通道比例改变会导致色彩偏移；正确做法是转到 HSI 空间，仅对亮度分量 I 做增强再转回 RGB。',
  ],
});

// =========================================================================
// 2.1 直方图与灰度分布
// =========================================================================
lesson('2-1', '直方图与灰度分布', {
  stars: 2,
  kind: 'observe',
  shared: true,
  why: '灰度直方图统计每个灰度级出现的像素数或概率，L 级灰度图像的直方图维数为 L。',
  principle: [
    '设灰度级 k 出现 nₖ 次，总像素数为 MN，则归一化直方图 p(rₖ) = nₖ / (MN)，各灰度概率之和恒为 1。',
    '偏暗图像的直方图集中在低灰度一端，偏亮图像集中在高灰度一端；低对比度图像的分布很窄，高对比度图像则铺满较宽的灰度范围。',
    '直方图只记录灰度的数量分布，不保存像素的空间位置。不同内容的图像只要各灰度像素数相同，就具有相同的直方图。',
  ],
  guide: '切换偏暗、偏亮与低/高对比度观察柱群位置和宽度；保持 a、b 不变，拖动打乱比例，核对直方图柱高是否改变。',
  hint: '选择典型分布，或打乱像素空间位置',
  presets: [
    ['偏暗', 0.6, -50],
    ['偏亮', 0.6, 50],
    ['低对比度', 0.25, 0],
    ['高对比度', 1.6, 0],
    ['打乱位置', 1, 0, 100],
  ].map(([label, gain, bias, p = 0]) => ({ label, state: { gain, bias, p } })),
  controls: [
    range('gain', '对比度 a', 0.1, 2, 0.6, 0.05),
    range('bias', '亮度偏移 b', -100, 100, -50),
    range('p', '打乱比例', 0, 100, 0, 1, '%'),
  ],
  params: [
    {
      key: 'gain',
      name: '对比度 a',
      meaning: '灰度相对中灰 128 的拉伸倍数',
      effect: '增大后直方图横向展宽，明暗反差加大',
      watch: '输出直方图的横向跨度',
    },
    {
      key: 'bias',
      name: '亮度偏移 b',
      meaning: '所有像素统一加减的灰度偏移量',
      effect: '增大时直方图整体向右移动，超界部分堆积在 0 或 255',
      watch: '直方图重心与两端堆积',
    },
    {
      key: 'p',
      name: '打乱比例',
      meaning: '随机交换空间位置的像素比例',
      effect: '破坏图像空间结构，但各灰度的像素总数不变',
      watch: '输出图像与下方直方图柱高',
    },
  ],
  draw(s) {
    const a = getImage(),
      b = a.map((v) => clamp(round((v - 128) * s.gain + 128 + s.bias)));
    const random = rng(),
      ids = seq(a.length);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = floor(random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    for (let i = floor((ids.length * s.p) / 100) - 1; i > 0; i--) {
      const j = ids[floor(random() * (i + 1))],
        k = ids[i];
      [b[j], b[k]] = [b[k], b[j]];
    }
    const h = [hist(a, 64), hist(b, 64)],
      high = max(...h.flat());
    rt(s).dist = [stats(a), stats(b)];
    const panelFor = (v, i) =>
      panel(
        i ? '输出图像' : '输入图像',
        bitmap(v, 90, 0, 200) +
          txt(190, 218, '灰度分布 · 每柱合并 4 级', gray, 14) +
          `<g transform="translate(0,232)">` +
          plot([[h[i], i ? blue : gray]], {
            bars: true,
            w: 380,
            h: 116,
            hig: high,
            ticks: [
              [0, 0],
              [32, 128],
              [63, 255],
            ],
          }) +
          '</g>',
        380,
        353,
      );
    return (
      row(panelFor(a, 0), panelFor(b, 1)) +
      note(...rt(s).dist.map(([m, d], i) => `${i ? '输出' : '输入'}均值 ${fix(m, 1)}，标准差 ${fix(d, 1)}`))
    );
  },
  narrate(s) {
    const [[m, d], [m1, d1]] = rt(s).dist;
    return `平均灰度由 ${fix(m, 1)} 变为 <b>${fix(m1, 1)}</b>，标准差由 ${fix(d, 1)} 变为 <b>${fix(d1, 1)}</b>。${s.p ? '打乱了像素的空间位置，但每个灰度级的像素数没有改变，因此直方图与打乱前相同。' : '保持 a、b 不变并拖动打乱比例，可验证直方图不包含空间位置信息。'}`;
  },
  formula: tex`p(r_k)=\frac{n_k}{MN},\qquad \sum_{k=0}^{L-1}p(r_k)=1`,
  symbols: 'L 为灰度级数，nₖ 为灰度 rₖ 的像素个数，MN 为总像素数。',
  related: ['2-2', '直方图均衡化'],
});

// =========================================================================
// 2.2 直方图均衡化
// =========================================================================
const eqPresets = {
  偏暗低对比: [40, 26, 19, 7, 4, 2, 1, 1],
  灰雾居中: [1, 2, 4, 42, 37, 10, 3, 1],
  偏亮发白: [1, 1, 2, 4, 7, 19, 26, 40],
  双峰分布: [4, 35, 9, 2, 3, 11, 32, 4],
};

lesson('2-2', '直方图均衡化', {
  stars: 3,
  kind: 'compute',
  shared: true,
  calcOpen: true,
  hint: '点选灰度，拖动左图柱顶可修改像素数',
  why: '直方图均衡化按累积概率重新分配灰度，自动拉开像素拥挤区间的对比度。',
  principle: [
    '均衡化的实质是合并较稀疏的灰度级、扩大像素密集区域的灰度间隔，从而拓宽整幅图像的动态范围。离散计算按以下四步进行：',
    {
      ol: [
        '统计各灰度级像素数 nₖ 并除以总像素数，得到原始直方图概率 p(rₖ)。',
        '从灰度 0 累加到 k，求出累积直方图 sₖ，它表示灰度不超过 k 的像素占比。',
        '取整扩展：计算 zₖ = int[(L − 1) · sₖ + 0.5]，得到原灰度 k 对应的新灰度。',
        '按映射关系合并概率：映射到同一新灰度级的原灰度像素数相加。',
      ],
    },
  ],
  guide: '选中左图一根柱子，沿中图累积曲线红线追踪到右图的新灰度；再将输出级数降为 4，观察相邻原灰度如何合并。',
  presets: [
    { label: '偏暗低对比', state: { preset: '偏暗低对比', l: 8, k: 1 } },
    { label: '灰雾居中', state: { preset: '灰雾居中', l: 8, k: 3 } },
    { label: '量化为 4 级', state: { preset: '偏暗低对比', l: 4, k: 2 } },
    { label: '真实照片对照', state: { preset: '共享图像', l: 8, k: 2 } },
  ],
  controls: [
    choice('preset', '输入分布', '偏暗低对比|灰雾居中|偏亮发白|双峰分布|共享图像'),
    range('l', '输出灰度级数 L', 2, 16, 8),
    range('k', '跟踪原灰度 k', 0, 7, 1),
  ],
  init: { a: eqPresets['偏暗低对比'].slice() },
  change: (s, k) => {
    if ((k === 'preset' || k === '__preset') && eqPresets[s.preset]) s.a = eqPresets[s.preset].slice();
  },
  hit: {
    bar: (s, x, y) => {
      s.k = min(7, floor(x * 8));
      if (s.preset === '共享图像') return;
      s.a[s.k] = round(60 * (1 - y));
      if (!sum(s.a)) s.a[s.k] = 1;
    },
  },
  play: cycle('k', 8),
  params: [
    {
      key: 'preset',
      name: '输入分布',
      meaning: '选择典型灰度分布或接入真实示例照片',
      effect: '改变像素拥挤区间及累积曲线最陡峭的位置',
      watch: '左图柱高与中图 CDF 斜率',
    },
    {
      key: 'l',
      name: '输出灰度级数 L',
      meaning: '均衡化后允许使用的目标灰度级数（编号 0 到 L−1）',
      effect: '级数越少，取整后越容易有多个原灰度合并到同一输出级',
      watch: '右图空桶数与计算表的合并列',
    },
    {
      key: 'k',
      name: '跟踪原灰度 k',
      meaning: '选定一个原灰度级查看完整计算过程',
      effect: '在三幅图及下方表格中同步标记该灰度的计算路径',
      watch: '三图红色标记与表格蓝底行',
    },
  ],
  draw: (s) => {
    let linked = s.preset === '共享图像',
      input = getImage(),
      a = linked ? hist(input, 8) : s.a,
      total = sum(a),
      c = cdf(a),
      z = c.map((v) => round(v * (s.l - 1))),
      b = Array(s.l).fill(0);
    z.forEach((v, i) => (b[v] += a[i]));
    let mergedFrom = seq(8).filter((i) => z[i] === z[s.k]);
    rt(s).eq = { a, total, c, z, b, mergedFrom };
    let bar = (v, k, h, hit) =>
      plot([[v, blue]], {
        bars: true,
        hig: h,
        pick: k,
        ticks: seq(v.length).filter((i) => v.length < 11 || i % 2 === 0),
        hit,
      });
    return (
      row(
        panel(linked ? '输入直方图（点选灰度）' : '输入直方图（拖动柱顶）', bar(a, s.k, linked ? max(...a) : 60, 'bar'), 300, 200),
        panel(
          '累积直方图 CDF（红线投影映射）',
          plot([[c, blue]], {
            hig: 1,
            probe: s.k,
            ticks: seq(8),
            hlines: [[c[s.k], red, `s${s.k}=${fix(c[s.k], 2)} → z=${z[s.k]}`, '4 3']],
          }) + dotAt(36 + ((300 - 51) * s.k) / 7, 12 + 158 * (1 - c[s.k]), 5, red, white, 1.5),
          300,
          200,
        ),
        panel('均衡化后直方图', bar(b, z[s.k], max(linked ? max(...b) : 60, ...b)), 300, 200),
      ) +
      note(
        `原灰度 ${s.k}：p = ${fix(a[s.k] / total, 3)}`,
        `累积 s${s.k} = ${fix(c[s.k], 3)}`,
        `(L−1)·s${s.k} = ${fix((s.l - 1) * c[s.k], 2)}，取整得 <b>${z[s.k]}</b>`,
        `输出级 ${z[s.k]} 接收原灰度 <b>${mergedFrom.join('、')}</b>`,
      ) +
      (linked
        ? row(
            photo(
              '输入 · 8 级量化原图',
              input.map((v) => (floor(v / 32) * 255) / 7),
            ),
            photo(
              '直方图均衡化后结果',
              input.map((v) => (z[floor(v / 32)] * 255) / (s.l - 1)),
            ),
          )
        : '')
    );
  },
  narrate: (s) => {
    const { a, total, c, z, b, mergedFrom } = rt(s).eq,
      k = s.k;
    return `原灰度 ${k} 有 ${a[k]} 个像素（共 ${total} 像素），累积概率 s_${k} = <b>${fix(c[k], 3)}</b>。乘以 ${s.l - 1} 得 ${fix((s.l - 1) * c[k], 3)}，四舍五入后映射到 <b>${z[k]}</b>。${mergedFrom.length > 1 ? '原灰度 ' + mergedFrom.join('、') + ' 一同合并到该输出级，' : ''}该级共有 ${b[z[k]]} 个像素。全部 ${s.l} 个输出级中有 ${b.filter((v) => v > 0).length} 个非空。`;
  },
  calcDetail: (s) => {
    let { a, total, c, z } = rt(s).eq;
    let rows = a.map((cnt, i) => {
      let group = seq(8).filter((j) => z[j] === z[i]);
      return [
        i,
        cnt,
        fix(cnt / total, 3),
        fix(c[i], 3),
        fix(c[i] * (s.l - 1), 2),
        `<b>${z[i]}</b>`,
        group.length > 1 ? `与灰度 ${group.filter((j) => j !== i).join('、')} 合并` : '独立占级',
      ];
    });
    return (
      `<div class="calc">灰度 0 到 ${s.k} 累计 ${sum(a.slice(0, s.k + 1))} 像素，(${s.l - 1}) × ${sum(a.slice(0, s.k + 1))} ÷ ${total} 四舍五入得 z_${s.k} = ${z[s.k]}。</div>` +
      tabHtml('原灰度 k|像素数 n_k|概率 p(r_k)|累积 s_k|(L−1)·s_k|新灰度 z_k|离散合并情况', rows, s.k)
    );
  },
  formula: tex`s_k=\sum_{j=0}^k p(r_j),\qquad z_k=\left\lfloor (L-1)s_k+0.5\right\rfloor`,
  symbols: 'p(rⱼ) 为原灰度 j 的概率；sₖ 为累积直方图；L 为输出灰度级数；zₖ 为四舍五入后的新灰度编号。',
  pitfalls: [
    '均衡化只能自动做全局增强，效果不易定向控制；并且同一输入灰度的所有像素只能整体映射到同一个输出级，离散取整常减少实际使用的灰度级数，因此输出直方图只是近似均匀。',
  ],
  check: [
    '若一幅 16 像素的小图中原灰度 1 独占 7 个像素，均衡化到 4 级（每级理想 4 像素）时，能否把这 7 个像素拆进两个输出级？',
    '不能。灰度映射是单值函数，原灰度为 1 的 7 个像素只能整体映射到同一新灰度，因此该输出级至少包含 7 个像素。',
  ],
  related: ['2-3', '直方图规定化'],
});

// =========================================================================
// 2.3 直方图规定化（SML 单映射 vs GML 组映射）
// =========================================================================
const matches = [
  [
    [19, 25, 21, 16, 8, 6, 3, 2],
    [0, 0, 0, 20, 0, 60, 0, 20],
  ],
  [
    [5, 10, 22, 31, 21, 6, 3, 2],
    [0, 0, 20, 0, 50, 0, 0, 30],
  ],
];

lesson('2-3', '直方图规定化', {
  stars: 3,
  kind: 'compute',
  calcOpen: true,
  hint: '点选原灰度 k，比较 SML 与 GML 的映射差异',
  why: '如果希望输出图像里有 20% 的像素落在灰度 3，该把原图的哪些灰度分给它？直方图规定化就是为各个原灰度寻找去向，让输出分布尽量接近给定的目标。',
  principle: [
    '先从暗到亮逐级累加概率。sₖ 表示原图中灰度不超过 k 的像素比例，vₗ 表示目标分布中灰度不超过 l 的比例。两边的累积概率往往对不上，下面比较两种找近似值的方法。',
    '<b>SML 单映射</b>从每个原始累积值 sₖ 出发，在规定累积值中找距离最近的 vₗ。在课件例题中 s₁ = 0.44，距 v₃ = 0.20（差 0.24）比距 v₅ = 0.80（差 0.36）更近，因此原灰度 1 映射到 3。',
    '<b>GML 组映射</b>反过来从每个非零目标的 vₗ 出发，在原始累积值中找最接近的 sₖ 作为该组的右分界。v₃ = 0.20 最接近 s₀ = 0.19，于是第一组只包含原灰度 0，原灰度 1 自动划入下一组并映射到 5，总映射误差通常更小。',
  ],
  guide: '先聚焦原灰度 1 对比两条路径，再切到全部映射；重点观察底部目标级 3、5 的实际概率与黑框规定概率之间的差值。',
  presets: [
    { label: '聚焦灰度 1', state: { data: '课件经典例题', k: 1, trace: '单灰度聚焦' } },
    { label: '全部映射', state: { data: '课件经典例题', k: 1, trace: '显示全部映射' } },
    { label: '聚焦灰度 0', state: { data: '课件经典例题', k: 0, trace: '单灰度聚焦' } },
    { label: '第二组分布', state: { data: '第二组测试数据', k: 2, trace: '单灰度聚焦' } },
  ],
  controls: [
    choice('data', '算例数据', '课件经典例题|第二组测试数据'),
    range('k', '追踪原灰度 k', 0, 7, 1),
    choice('trace', '显示模式', '单灰度聚焦|显示全部映射'),
  ],
  play: cycle('k', 8),
  playStatus: (s) => `当前追踪：原灰度 ${s.k} / 7`,
  params: [
    {
      key: 'data',
      name: '算例数据',
      meaning: '切换课件标准例题与另一组测试分布',
      effect: '更新原始概率、规定概率及全部映射结果',
      watch: '顶部原始表与底部总误差 E',
    },
    {
      key: 'k',
      name: '追踪原灰度 k',
      meaning: '选定一个原灰度级比较其在 SML 与 GML 下的归属',
      effect: '同步标出对应色块、箭头和目标概率条中的占比',
      watch: '左右映射图与下方误差表',
    },
    {
      key: 'trace',
      name: '显示模式',
      meaning: '单灰度聚焦淡化其余箭头，全部映射同时显示 8 级去向',
      effect: '便于逐级追踪或总览分组边界',
      watch: '左右映射图的箭头路径',
    },
  ],
  draw: (s) => {
    let [a, b] = matches[+(s.data !== '课件经典例题')],
      S = matching(a, b, false),
      G = matching(a, b, true),
      single = s.trace === '单灰度聚焦';
    rt(s).m = { a, b, S, G };

    function renderDiagram(group) {
      let m = group ? G : S,
        selected = m.map[s.k],
        X = (t) => 18 + t * 364;
      function band(list, y, activeK, showCallout = false) {
        return list
          .map((u, i) => {
            let p = list[i - 1] || 0;
            if (p === u) return '';
            let cx = X((u + p) / 2),
              isAct = i === activeK,
              dim = single && !isAct ? ' opacity="0.75"' : '';
            return (
              `<g${dim}>` +
              box(X(p), y, X(u) - X(p), 26, isAct ? pale : i % 2 ? '#f1f4f8' : white, isAct ? blue : gray, isAct ? 1.8 : 1) +
              (u - p > 0.045
                ? txt(cx, y + 13, i, isAct ? blue : ink, 13, 'middle', mono)
                : showCallout && isAct
                  ? pillTxt(cx, y - 9, i, blue, 11.5, 'middle', mono)
                  : '') +
              `</g>`
            );
          })
          .join('');
      }
      const ruler =
        line(X(0), 86, X(1), 86, grid, 1) +
        [0, 0.2, 0.4, 0.6, 0.8, 1]
          .map((t) => line(X(t), 82, X(t), 90, gray, 0.9) + txt(X(t), 98, fix(t, 1), gray, 10, 'middle', mono))
          .join('');
      let arrows = m.map
        .map((tgt, i) => {
          if (group && m.map[i + 1] === tgt) return '';
          let from = X(m.s[i]),
            to = X(m.v[tgt]),
            isCur = group ? selected === tgt : i === s.k,
            diffChoice = S.map[s.k] !== G.map[s.k] && isCur,
            color = diffChoice ? (group ? green : red) : isCur ? blue : '#cbd5e1',
            op = single && !isCur ? ' opacity="0.14"' : '';
          return (
            `<g${op}>` +
            (group ? arrow(to, 122, from, 50, color, isCur ? 2.3 : 1.1) : arrow(from, 50, to, 122, color, isCur ? 2.3 : 1.1)) +
            `</g>`
          );
        })
        .join('');
      let traceBadge = '';
      if (single) {
        let sk = m.s[s.k],
          vl = m.v[selected],
          midX = (X(sk) + X(vl)) / 2,
          bx = midX < 210 ? 290 : 112,
          badgeCol = S.map[s.k] !== G.map[s.k] ? (group ? green : red) : blue;
        let msg = group ? `v${selected}=${fix(vl)} 划界含灰度 ${s.k}` : `|s${s.k}−v${selected}| = ${fix(abs(sk - vl))}`;
        traceBadge = tagPill(bx, 68, msg, badgeCol, '#fffffff0', badgeCol, 11, 'middle', mono);
      }
      return panel(
        group ? 'GML 组映射（从目标向上找原分界）' : 'SML 单映射（从原灰度向下找最近目标）',
        txt(18, 12, `原始累积 sₖ（k=${s.k}，p=${fix(a[s.k] / 100)}，s=${fix(m.s[s.k])}）`, gray, 12, 'start') +
          band(m.s, 23, s.k, true) +
          ruler +
          txt(18, 114, '规定累积 vₗ', gray, 11, 'start') +
          band(m.v, 124, selected) +
          arrows +
          traceBadge +
          zone(group ? 'pickG' : 'pickS', 18, 23, 364, 28, 'pointer') +
          txt(
            200,
            171,
            `原灰度 ${s.k} → 目标 ${selected}　　总误差 E = ${fix(m.err)}`,
            S.map[s.k] !== G.map[s.k] ? (group ? green : red) : blue,
            14,
            'middle',
            sans,
            'font-weight="700"',
          ) +
          repeat(m.non.length, (i) => {
            let j = m.non[i],
              h = 200 + i * 25,
              tgtP = b[j] / 100,
              actP = m.out[j],
              isDest = j === selected,
              kShare = isDest ? a[s.k] / 100 : 0,
              otherP = max(0, actP - kShare),
              errColor = abs(actP - tgtP) > 0.12 ? red : blue,
              rowOp = single && !isDest ? ' opacity="0.78"' : '';
            return (
              `<g${rowOp}>` +
              txt(18, h, `z=${j}`, isDest ? blue : gray, 12.5, 'start', mono, isDest ? 'font-weight="700"' : '') +
              box(52, h - 7, 220 * tgtP, 14, 'none', ink, 1.2) +
              box(52, h - 4, 220 * otherP, 8, errColor, 'none', 0) +
              (isDest ? box(52 + 220 * otherP, h - 4, 220 * kShare, 8, S.map[s.k] !== G.map[s.k] ? (group ? green : amber) : blue) : '') +
              txt(386, h, `${fix(actP)} / 目标 ${fix(tgtP)}`, errColor, 12.5, 'end', mono) +
              `</g>`
            );
          }),
        400,
        274,
      );
    }

    const topStrip = tabHtml('原始灰度 k|0|1|2|3|4|5|6|7', [
      ['原始概率 p(r_k)', ...a.map((v, i) => (i === s.k ? `<b>${fix(v / 100)}</b>` : fix(v / 100)))],
      ['累积概率 s_k', ...S.s.map((v, i) => (i === s.k ? `<b>${fix(v)}</b>` : fix(v)))],
      ['SML 映射目标', ...S.map.map((v, i) => (i === s.k ? `<b style="color:${S.map[i] !== G.map[i] ? red : blue}">${v}</b>` : v))],
      ['GML 映射目标', ...G.map.map((v, i) => (i === s.k ? `<b style="color:${S.map[i] !== G.map[i] ? green : blue}">${v}</b>` : v))],
    ]);

    return (
      topStrip +
      row(renderDiagram(false), renderDiagram(true)) +
      note(
        `原灰度 <b>${s.k}</b>（p=${fix(a[s.k] / 100)}，s${s.k}=${fix(S.s[s.k])}）`,
        `SML 映射到 <b>${S.map[s.k]}</b>（总误差 <span style="color:${red}">${fix(S.err)}</span>）`,
        `GML 映射到 <b>${G.map[s.k]}</b>（总误差 <span style="color:${green}">${fix(G.err)}</span>）`,
        '黑框为规定概率，高亮段为当前灰度贡献',
      )
    );
  },
  hit: {
    pickS: (s, x) => {
      let c = matching(matches[+(s.data !== '课件经典例题')][0], matches[+(s.data !== '课件经典例题')][1], false).s;
      s.k = max(
        0,
        c.findIndex((u) => x <= u),
      );
    },
    pickG: (s, x) => {
      let c = matching(matches[+(s.data !== '课件经典例题')][0], matches[+(s.data !== '课件经典例题')][1], true).s;
      s.k = max(
        0,
        c.findIndex((u) => x <= u),
      );
    },
  },
  narrate: (s) => {
    const { a, S, G } = rt(s).m,
      k = s.k,
      sm = S.map[k],
      gm = G.map[k],
      i = G.non.indexOf(gm);
    const start = i ? G.bounds[i - 1] + 1 : 0,
      end = G.bounds[i];
    const diffs = S.non.map((j) => `到灰度 ${j} 差 ${fix(abs(S.s[k] - S.v[j]))}`);
    const cut = i
      ? `上一个目标灰度 ${G.non[i - 1]} 的累积概率为 ${fix(G.v[G.non[i - 1]])}，最接近原灰度 ${start - 1} 的 ${fix(G.s[start - 1])}，所以这一组从 ${start} 开始。`
      : '这是第一组，从原灰度 0 开始。';
    return `<b>SML 先选原灰度。</b>灰度 ${k} 的累积概率为 ${fix(S.s[k])}。和目标累积概率相比，${diffs.join('，')}，取最接近的灰度 <b>${sm}</b>。<br><b>GML 先定分界。</b>${cut}目标灰度 ${gm} 的累积概率 ${fix(G.v[gm])} 最接近 s${end} = ${fix(G.s[end])}，这一组到 ${end} 截止。因此原灰度 ${k} 归到 <b>${gm}</b>。`;
  },
  calcDetail: (s) => {
    let { b, S, G } = rt(s).m;
    let rows = S.non.map((j) => {
      let tp = b[j] / 100,
        se = abs(S.out[j] - tp),
        ge = abs(G.out[j] - tp);
      return [
        `<b>${j}</b>`,
        fix(tp),
        fix(S.v[j]),
        `${fix(S.out[j])}（原 ${
          seq(8)
            .filter((i) => S.map[i] === j)
            .join('、') || '无'
        }）`,
        `<span style="color:${se > 0.12 ? red : ink}">${fix(se)}</span>`,
        `${fix(G.out[j])}（原 ${
          seq(8)
            .filter((i) => G.map[i] === j)
            .join('、') || '无'
        }）`,
        `<span style="color:${ge > 0.12 ? red : green}">${fix(ge)}</span>`,
      ];
    });
    rows.push([
      '<b>总误差 E</b>',
      '—',
      '—',
      '—',
      `<b style="color:${red}">${fix(S.err)}</b>`,
      '—',
      `<b style="color:${green}">${fix(G.err)}</b>`,
    ]);
    return tabHtml('目标灰度 z_l|规定概率|规定累积 v_l|SML 实际概率（来源）|SML 单项差|GML 实际概率（来源）|GML 单项差', rows);
  },
  formula: tex`E=\sum_{l}\left|p_{\rm out}(z_l)-p_{\rm target}(z_l)\right|`,
  symbols: 'zₗ 为概率非零的规定目标灰度级，p_out(zₗ) 为变换后实际落入该级的概率，p_target(zₗ) 为规定概率。',
  pitfalls: [
    '映射误差 E 比较的是变换后各目标级的单级概率与规定概率之差，而不是累积概率之差；若某一累积值距两个候选目标相等，课件按惯例取较小的灰度编号。',
  ],
  check: [
    '在课件经典例题中，为什么原灰度 1（累积 0.44）在 SML 下映射到 3，在 GML 下映射到 5？',
    'SML 从原灰度 1 出发比较 |0.44−0.20|=0.24 与 |0.44−0.80|=0.36，故取较近的 0.20（目标 3）；GML 从目标 3（v=0.20）出发寻找原始分界，因 s₀=0.19 最接近 0.20，第一组在灰度 0 处截断，灰度 1 随之归入下一组（目标 5）。',
  ],
  related: ['2-2', '直方图均衡化'],
});
