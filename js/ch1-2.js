'use strict';

// =========================================================================
// 1.1 空间取样、灰度量化与采样混叠
// =========================================================================
lesson('1-1', '空间取样、灰度量化与采样混叠', {
  stars: 3,
  kind: 'observe',
  hideDisabled: true,
  shared: true,
  hint: '共享图像 · 切换场景对比假轮廓、棋盘效应与混叠',
  why: '现实世界的光强在空间坐标和亮度上都是连续变化的，但计算机只能保存有限个离散数字。把一幅连续画面变成数字图像，必须回答两个核心问题：画面在空间上要采多少个点（取样），每个点的亮度要分成多少档（量化）？',
  principle: [
    '数字图像由按行列排列的像素矩阵 f(x, y) 表示，像素是组成数字图像的最小单位，包含「位置坐标」与「灰度值」两个属性。数字化过程由两步完成：',
    {
      ol: [
        '<b>取样（采样）→ 决定空间分辨率 M × N</b>：把连续平面切分为 M 行 N 列网格。若保持灰度级 L 不变而大幅减少 M × N，每个像素被放大成粗糙色块，画面出现明显的<b>棋盘状效果</b>（马赛克感）。',
        '<b>量化 → 决定灰度分辨率 L = 2ᵇ</b>：把连续亮度归入 L 个离散档位（每像素用 b 位二进制表示）。若保持 M × N 不变而大幅减少 L，平滑渐变区会出现阶梯状断层，称为<b>假轮廓</b>。',
        '<b>内容复杂度与灰度级需求</b>：画面细节越丰富，人眼对亮度阶梯越不敏感，往往只需较少灰度级即可看起来自然；反之，平滑渐变区域对灰度级数最挑剔。',
        '<b>补充 · 采样不足与混叠</b>：依据奈奎斯特取样定理，只有采样频率 fₛ > 2f（每周期至少采 2 个点）才能无失真分辨频率为 f 的条纹；否则高频信号会折回伪装成低频波，这就是<b>混叠</b>。',
      ],
    },
  ],
  guide:
    '默认模式左图为「平滑渐变」、右图为「真实细节照片」，两图使用完全相同的 M × N 和位数 b，便于一眼对照「假轮廓」和「棋盘效应」；切换到「采样混叠对比」后，灰虚线为原高频波、蓝点为离散采样点、蓝实线为采样后重建出的波形。',
  presets: [
    { label: '默认对比（64×64, 4 bit）', state: { view: '取样与量化', n: '64', b: 4 } },
    { label: '仅降灰度级 → 看假轮廓', state: { view: '取样与量化', n: '128', b: 2 } },
    { label: '仅降采样数 → 看棋盘效应', state: { view: '取样与量化', n: '16', b: 8 } },
    { label: '对比一维采样混叠', state: { view: '采样混叠', f: 11, fs: 16, aa: '直接取样' } },
  ],
  controls: [
    choice('view', '观察模式', '取样与量化|采样混叠'),
    choice('n', '每边采样数 M=N', '128|64|32|16|8', '64'),
    range('b', '量化位数 b', 1, 8, 4, 1, ' bit'),
    range('f', '原波频率 f', 1, 24, 11),
    range('fs', '采样率 fₛ', 6, 48, 16),
    choice('aa', '采样前处理', '直接取样|先低通抗混叠'),
  ],
  disabled: (s, k) =>
    s.view === '取样与量化' ? ['f', 'fs', 'aa'].includes(k) : ['n', 'b'].includes(k),
  params: [
    { key: 'n', name: '空间分辨率 M × N', meaning: '每行、每列保留的取样点数', effect: '增大后方块颗粒消失、轮廓更细腻，但数据量按平方增长', watch: '右图人物轮廓与相机细部' },
    { key: 'b', name: '量化位数 b（L = 2ᵇ）', meaning: '每个像素用多少位记录亮度', effect: '每增加 1 位，可用灰度档数翻倍，平滑过渡台阶变细', watch: '左图平滑渐变是否裂成明显色带' },
    { key: 'f', name: '原波频率 f（混叠模式）', meaning: '单位距离内明暗重复的周期数', effect: '超过 fₛ / 2 后采样点不再够密，发生混叠折回', watch: '蓝实线是否偏离灰虚线变成慢波' },
    { key: 'fs', name: '采样率 fₛ（混叠模式）', meaning: '单位距离内的采样点数密度', effect: '增大后奈奎斯特极限 fₛ / 2 提高，能分辨更密条纹', watch: '图中蓝色采样点间距与右上角极限值' },
  ],
  draw: (s) => {
    if (s.view === '采样混叠') {
      let { f, fs } = s,
        g = f - fs * round(f / fs),
        pass = s.aa === '直接取样' || 2 * f < fs,
        a = (t) => cos(TAU * f * t),
        b = (t) => (pass ? cos(TAU * g * t) : 0);
      let curve = (fun, c, d) =>
        path(
          seq(721, (j) => [30 + (730 * j) / 720, 114 - 68 * fun(j / 720)]),
          c,
          2,
          'none',
          d,
        );
      return (
        svg(
          790,
          232,
          legend(
            [
              ['原始高频波', gray, '5 3'],
              ['采样重建波', blue, ''],
            ],
            30,
            15,
            112,
          ) +
            dotAt(268, 15, 4, blue, white, 1) +
            txt(277, 15, '采样点', ink, 11.5, 'start') +
            txt(760, 15, `奈奎斯特极限 fₛ/2 = ${fix(fs / 2, 1)}`, gray, 12, 'end', mono) +
            line(30, 114, 760, 114, grid) +
            curve(a, gray, '5 3') +
            curve(b, blue) +
            repeat(fs + 1, (j) => dotAt(30 + (730 * j) / fs, 114 - 68 * b(j / fs), 4, blue, white, 1)) +
            txt(30, 210, '0', gray) +
            txt(760, 210, '1', gray) +
            txt(395, 210, '空间位置', gray),
          '一维采样与混叠',
        ) +
        note(
          `原波 f = ${f}`,
          `采样率 fₛ = ${fs}（极限 ${fix(fs / 2, 1)}）`,
          `重建频率 <b>${pass ? abs(g) : 0}</b>`,
          pass
            ? 2 * f > fs
              ? `<span style="color:${red}"><b>发生混叠（f > fₛ/2）</b></span>`
              : 2 * f === fs
                ? `<span style="color:${amber}">处于奈奎斯特临界点</span>`
                : `<span style="color:${green}">满足 fₛ > 2f，无混叠</span>`
            : '高频已由采样前低通滤除，不产生伪低频',
        )
      );
    }
    let n = +s.n,
      l = 2 ** s.b;
    const sample = (a) =>
      raster((x, y) => (round((a[idx((x * N) / n, (y * N) / n)] * (l - 1)) / 255) * 255) / (l - 1), n);
    return (
      row(
        photo(`平滑渐变 · ${n}×${n}, ${l} 级`, sample(imgs['灰度渐变']), '', true),
        photo(`${source || '摄影师'} · ${n}×${n}, ${l} 级`, sample(getImage()), '', true),
      ) +
      note(
        `空间分辨率 <b>${n} × ${n}</b>`,
        `灰度级 L = <b>${l}</b>（${s.b} bit）`,
        `未压缩数据量 <b>${(n * n * s.b) / 8} B</b>`,
      )
    );
  },
  narrate: (s) => {
    if (s.view === '采样混叠') {
      let g = abs(s.f - s.fs * round(s.f / s.fs));
      if (s.aa !== '直接取样' && 2 * s.f >= s.fs)
        return `原频率 f = <b>${s.f}</b> 已达到或超过奈奎斯特极限 fₛ/2 = ${fix(s.fs / 2, 1)}。采样前先做<b>理想低通滤波</b>把超限高频滤掉，重建输出变为平坦零线，宁可损失高频细节也不让它折回伪装成虚假低频条纹。`;
      if (2 * s.f > s.fs)
        return `<span class="warn">发生混叠</span>：原频率 f = <b>${s.f}</b> > fₛ/2 = ${fix(s.fs / 2, 1)} → 离散采样点太稀疏，恰好同时落在一条更慢的 <b>${g} 周期</b>余弦波上 → 重建后高频条纹伪装成低频波。提高采样率 fₛ 至 > ${2 * s.f} 或采样前低通即可消除。`;
      return `<span class="ok">采样充分</span>：当前 f = <b>${s.f}</b> ${2 * s.f === s.fs ? '恰等于' : '低于'} 奈奎斯特极限 fₛ/2 = ${fix(s.fs / 2, 1)}，蓝实线与灰虚线重合，离散点唯一确定原波形。`;
    }
    let n = +s.n,
      l = 2 ** s.b;
    if (l <= 4 && n >= 64)
      return `当前空间分辨率较高（${n}×${n}），但灰度级只有 <b>L = ${l}</b> 档 → 左图平滑渐变被迫合并成 ${l} 条清晰台阶，出现典型<span class="warn">假轮廓</span>；而右图细节丰富，即便只有 ${l} 级灰度仍能大致辨认出人物轮廓。`;
    if (n <= 32 && l >= 16)
      return `当前灰度档位充足（L = ${l}），但每边仅采样 <b>${n}</b> 个点 → 像素放大后边界呈锯齿方块，出现典型<span class="warn">棋盘状效果</span>；即便把位数继续拉满到 8 bit，方块颗粒也不会消失。`;
    if (n <= 32 && l <= 4)
      return `空间取样（${n}×${n}）与灰度量化（L = ${l}）同时不足，画面同时出现方块颗粒（棋盘效应）与亮度断层（假轮廓），数据量仅 ${(n * n * s.b) / 8} 字节。`;
    return `空间分辨率 ${n} × ${n}、灰度分辨率 L = ${l} 级，未压缩数据量 M × N × b = ${(n * n * s.b) / 8} 字节。试试点上方「仅降灰度级」或「仅降采样数」，分别孤立观察两种失真。`;
  },
  formula: tex`L=2^b,\qquad \text{数据量}=M\times N\times b\ \text{bit},\qquad f_{\rm alias}=\left|f-\operatorname{round}(f/f_s)\,f_s\right|`,
  symbols: 'M、N 为图像的行数与列数（空间分辨率）；b 为每像素比特数，L = 2ᵇ 为灰度级数（灰度分辨率）；f 为信号频率，fₛ 为采样频率。',
  pitfalls: [
    '<b>假轮廓 vs 棋盘效应不要记反</b>：减灰度级 L（亮度变粗）→ <b>假轮廓</b>；减空间点数 M×N（格子变大）→ <b>棋盘状效果</b>。',
    '<b>增加采样点无法消除假轮廓</b>：若只有 2 bit（4 档灰度），把分辨率从 16×16 提高到 128×128，台阶带依然存在，必须提高量化位数 b。',
  ],
  check: [
    '如果一幅天空渐变照片出现了一圈圈明暗色带，应该提高空间分辨率 M×N 还是灰度级数 L？',
    '应该提高灰度级数 L（量化位数 b）。色带断层是亮度档位不足导致的「假轮廓」，单纯加密像素网格只会让色带边缘更锐利，无法填补中间缺失的亮度级别。',
  ],
  related: ['6-1', '把一维频率铺成二维余弦条纹，看清频谱坐标的意义'],
});

// =========================================================================
// 1.2 像素坐标、距离与连通性
// =========================================================================
lesson('1-2', '像素坐标、距离与连通性', {
  stars: 3,
  kind: 'observe',
  hint: '左图拖动红点 Q 查看三种距离；右图点选网格起点并切换邻接方式',
  why: '写图像处理算法时，必须先统一“怎么用坐标找到一个像素”“怎么衡量两像素有多远”以及“哪些像素算连成同一块区域”。如果连通规则没定义清楚，同一张二值图甚至可能出现自相矛盾的物体边界。',
  principle: [
    '课件统一采用<b>矩阵坐标系（先行后列）</b>：原点 (0, 0) 在左上角，<b>x 轴向下表示行号</b>，<b>y 轴向右表示列号</b>。',
    {
      ul: [
        '<b>三种像素距离</b>：设两像素行差 Δx = |x − s|、列差 Δy = |y − t|。欧氏距离 Dₑ = √(Δx²+Δy²) 量直线（等距轮廓为圆）；城市街区距离 D₄ = Δx+Δy 只能横竖走（菱形，无开方最快）；棋盘距离 D₈ = max(Δx, Δy) 允许斜走（正方形）。三者恒满足 <b>D₈ ≤ Dₑ ≤ D₄</b>。',
        '<b>邻接必须同时满足两个条件</b>：① 空间位置相邻（4 邻域或 8 邻域）；② 两像素的灰度值均满足指定的<b>相似性准则 V</b>。仅位置相邻但灰度不在 V 内，不构成邻接！',
        '<b>三种邻接关系</b>：4 邻接只走上下左右；8 邻接额外允许斜对角直连（因此 4 邻接必为 8 邻接）；<b>混合邻接（m 邻接）</b>规定仅当两个对角像素<b>没有共同的可通行 4 邻点</b>时才允许斜连，用来消除 8 邻接的多路径二义性。',
      ],
    },
  ],
  guide:
    '左图以中心 P(5, 5) 为起点，用橙框（D₈）、绿圆（Dₑ）、蓝菱形（D₄）直观展示同一半径下的包含关系，拖动红点 Q 可实时读出三种距离；右图是 7×7 灰度矩阵，<b>蓝格</b>表示从当前起点出发按所选邻接可达的连通区，<b>浅灰格</b>表示灰度虽满足 V 但无法连通的孤立区域。',
  presets: [
    { label: '看三种距离嵌套（Q 在斜方向）', state: { r: 4, adj: '4 邻接', v: 3, x: 3, y: 8, seed: 0 } },
    { label: '8 邻接 vs 4 邻接对角打通', state: { r: 4, adj: '8 邻接', v: 3, x: 3, y: 8, seed: 0 } },
    { label: 'm 邻接（有共同 4 邻点不斜连）', state: { r: 4, adj: '混合邻接', v: 3, x: 3, y: 8, seed: 0 } },
    { label: '放宽灰度准则 V=[0, 5]', state: { r: 4, adj: '4 邻接', v: 5, x: 3, y: 8, seed: 0 } },
  ],
  controls: [
    range('r', '等距轮廓半径', 1, 5, 4),
    choice('adj', '邻接方式', '4 邻接|8 邻接|混合邻接'),
    range('v', '灰度相似上限 V', 1, 8, 3),
  ],
  init: { x: 3, y: 8, seed: 0 },
  hit: {
    pos: (s, x, y) => {
      s.x = floor(y * 10.999);
      s.y = floor(x * 10.999);
    },
    seed: (s, x, y) => (s.seed = floor(y * 6.999) * 7 + floor(x * 6.999)),
  },
  params: [
    { key: 'r', name: '等距轮廓半径 r', meaning: '到中心 P 距离恰好等于 r 的像素轨迹', effect: '增大后橙框、绿圆、蓝菱形同步扩张，嵌套关系始终不变', watch: '左图三条彩色轮廓的包含顺序' },
    { key: 'adj', name: '邻接方式', meaning: '允许像素横竖走（4）、斜走（8）还是无中转才斜走（m）', effect: '从 4 切到 8 会打通仅靠角点相接的蓝色区域', watch: '右图蓝色连通区域面积与新增格数' },
    { key: 'v', name: '灰度相似上限 V', meaning: '定义相似性集合 V = [0, 上限]，落入该范围才允许通行', effect: '增大后更多格满足条件，原本阻断的桥梁被打通', watch: '右图浅灰孤岛如何并入蓝色连通区' },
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
        .map(
          (k) =>
            txt(51 + k * 22, 10, k, gray, 10.5, 'middle', mono) +
            txt(19, 41 + k * 22, k, gray, 10.5, 'middle', mono),
        )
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
      (x || y ? path([[161, 151], [qx, 151], [qx, qy]], gray, 1.1, 'none', '3 3') : '') +
      dotAt(161, 151) +
      dotAt(qx, qy, 6, red) +
      pillTxt(161, 136, 'P', blue, 14, 'middle', serif, 'font-style="italic" font-weight="700"') +
      pillTxt(qx, qy + (qy < 54 ? 16 : -15), 'Q', red, 14, 'middle', serif, 'font-style="italic" font-weight="700"') +
      zone('pos', 40, 30, 242, 242);

    const a = [
      2, 1, 7, 8, 5, 6, 7, 2, 3, 6, 7, 2, 1, 4, 5, 6, 2, 5, 3, 2, 8, 6, 8, 4, 1, 6, 6, 5, 4, 6, 2, 2, 3, 6, 7,
      2, 3, 6, 5, 5, 2, 1, 1, 2, 6, 7, 8, 2, 3,
    ];
    let seen = new Set([s.seed]),
      diagUsed = 0,
      mBlocked = 0;
    if (a[s.seed] > s.v) seen.clear();
    for (let i of seen) {
      let ix = floor(i / 7),
        iy = i % 7;
      for (let j = 0; j < 49; j++) {
        if (a[j] > s.v || i === j) continue;
        let jx = floor(j / 7),
          jy = j % 7,
          dx = abs(ix - jx),
          dy = abs(iy - jy);
        let shared4 = a[ix * 7 + jy] <= s.v || a[jx * 7 + iy] <= s.v;
        if (dx === 1 && dy === 1 && shared4) mBlocked++;
        if (seen.has(j)) continue;
        let ok =
          s.adj[0] === '4'
            ? dx + dy === 1
            : s.adj[0] === '8'
              ? max(dx, dy) === 1
              : dx + dy === 1 || (dx === 1 && dy === 1 && !shared4);
        if (ok) {
          if (dx === 1 && dy === 1) diagUsed++;
          seen.add(j);
        }
      }
    }
    rt(s).info = { dx: abs(x), dy: abs(y), d8: max(abs(x), abs(y)), de: hypot(x, y), d4: abs(x) + abs(y), cnt: seen.size, val: a[s.seed], diagUsed, mBlocked: mBlocked >> 1 };
    const info = rt(s).info;
    return (
      row(
        panel('等距轮廓 · 中心 P(5, 5)（拖红点 Q）', left, 320, 294),
        panel(
          '连通区域 · 蓝可达 / 灰满足 V 但孤立',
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
    let distMsg = `从 P(5,5) 到 Q(${s.x},${s.y})：行差 Δx=${dx}、列差 Δy=${dy} → 棋盘 D₈=${d8} ≤ 欧氏 Dₑ=${fix(de)} ≤ 街区 D₄=${d4}${dx && dy ? '（因为斜走一步可同时消去 1 行 1 列，所以 D₈ 最小）' : '（沿坐标轴方向三者相等）'}。`;
    let connMsg =
      val > s.v
        ? `<span class="warn">右图起点灰度 ${val} 超出准则 V = [0, ${s.v}]</span>，自身都不满足条件，因此连通格数为 0。`
        : s.adj === '4 邻接'
          ? `右图采用 <b>4 邻接</b>，只能横竖移动，连通 <b>${cnt}</b> 格；斜角相邻的浅灰格虽满足灰度 ≤ ${s.v}，但无法跨角到达。`
          : s.adj === '8 邻接'
            ? `右图采用 <b>8 邻接</b>，允许斜对角直连（本区穿过 ${diagUsed} 次对角桥），连通扩大到 <b>${cnt}</b> 格。`
            : `右图采用 <b>混合邻接（m 邻接）</b>：仍连通 <b>${cnt}</b> 格，但凡是两对角格存在共同可通行 4 邻点时，禁止直接斜连而改经 4 邻点绕行，从而消除多条最短路径的二义性。`;
    return distMsg + '<br>' + connMsg;
  },
  formula: tex`D_8=\max(|\Delta x|,|\Delta y|)\le D_e=\sqrt{\Delta x^2+\Delta y^2}\le D_4=|\Delta x|+|\Delta y|`,
  symbols: 'Δx = |x − s| 为行坐标差，Δy = |y − t| 为列坐标差；V 为灰度相似性集合。',
  pitfalls: [
    '<b>别和笛卡尔坐标系搞混</b>：图像里 x 向下是行号、y 向右是列号，后面学 Sobel 水平/垂直梯度和 HOG 方向角都沿用这一坐标系。',
    '<b>m 邻接不会破坏连通性</b>：把 8 邻接改为 m 邻接后，连通像素集合与 8 邻接完全一致，它只是剪掉了多余的对角冗余边以消除路径歧义。',
  ],
  check: [
    '两个像素位置紧紧相邻（上下挨着），它们一定满足 4 邻接吗？',
    '不一定。邻接必须同时满足「位置相邻」和「灰度值同时落在相似性准则 V 内」两个条件；如果其中一个像素灰度不在 V 中，就不邻接。',
  ],
  related: ['3-2', '同样的行列坐标决定了 Sobel 两个方向模板的符号'],
});

// =========================================================================
// 1.3 三类图像与基本代数运算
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

lesson('1-3', '三类图像与基本代数运算', {
  stars: 2,
  kind: 'observe',
  shared: true,
  hint: '共享图像 · 切换三种模式，点击图像可移动取样点或 ROI 圆心',
  why: '除了单通道灰度图，实际工程经常在彩色图、灰度图、二值图之间转换，并用最简单的像素级减法（找画面差异）和乘法（抠出感兴趣区域）完成前期预处理。',
  principle: [
    {
      ul: [
        '<b>三类基本图像</b>：<b>二值图像</b>仅取 0（黑）与 1（白）；<b>灰度图像</b>为单通道亮度矩阵（0～255）；<b>RGB 彩色图像</b>由红 R、绿 G、蓝 B 三个等大通道叠加而成，纯黑 (0,0,0)、纯白 (255,255,255)，转灰度按人眼敏感度加权 0.299R + 0.587G + 0.114B（对绿光最敏感）。',
        '<b>图像减法 g = f₂ − f₁（变化检测）</b>：两幅图相同的背景相减抵消为 0，只留下发生变化的区域；因为可能出现负值，显示时常把 0 映射到中灰 128 或取绝对值。',
        '<b>图像乘法 g = f · M（ROI 局部显示）</b>：构造只含 0 和 1 的二值掩膜 M，与原图逐点相乘——掩膜为 1 的区域原样保留，为 0 的区域全部屏蔽成黑。',
      ],
    },
  ],
  guide:
    '先点上方三个典型场景按钮分别观察：① RGB 彩图怎样拆出 R、G、B 三张单色灰度图（红圆只在 R 通道最亮）；② 减法怎样把静止背景消成一片中灰、凸显亮暗变化；③ 乘以二值白圆掩膜怎样只显示局部 ROI。',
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
    { key: 'mode', name: '实验内容', meaning: '选择通道拆解、像素相减还是二值掩膜相乘', effect: '切换下方三组实图与对应代数运算', watch: '整个画布布局与结果面板' },
    { key: 'r', name: '区域半径', meaning: '变化目标或圆形 ROI 掩膜的像素半径', effect: '增大后保留或变化的像素面积按平方扩大', watch: '中图变化区 / 白圆掩膜与右图结果' },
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
        note(`位置 (${s.x}, ${s.y})`, `<span style="color:${red}">R=${rv}</span>`, `<span style="color:${green}">G=${gv}</span>`, `<span style="color:${blue}">B=${bv}</span>`, `加权灰度 <b>${grayVal}</b>`)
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
        ) +
        note(`变化像素 <b>${changed}</b> 格`, `最大正差 +${rt(s).diff.hi}`, `最小负差 ${rt(s).diff.lo}`)
      );
    }
    let mask = raster((i, j) => +(hypot(i - s.x, j - s.y) <= s.r)),
      out = a.map((v, i) => v * mask[i]),
      kept = sum(mask);
    rt(s).kept = kept;
    return (
      row(
        photo('原图 f', a, markPixel(s, 5)),
        photo('二值掩膜 M（0 黑 / 1 白）', mask.map((v) => v * 255), zone('pixel', 20, 3, 220, 220)),
        photo('乘积 f · M（ROI 局部显示）', out),
      ) + note(`ROI 圆心 (${s.x}, ${s.y})，半径 ${s.r}`, `保留 <b>${kept}</b> / ${N * N} 像素（${fix((100 * kept) / (N * N), 1)}%）`)
    );
  },
  narrate: (s) => {
    if (s.mode === 'RGB 三通道拆解') {
      let [rv, gv, bv] = rgbScene(s.x, s.y),
        g = round(0.299 * rv + 0.587 * gv + 0.114 * bv);
      return `当前点 (${s.x}, ${s.y}) 的三通道为 (${rv}, ${gv}, ${bv}) → 按人眼对绿光最敏感的加权公式 0.299×${rv} + 0.587×${gv} + 0.114×${bv} ≈ <b>${g}</b>。对比三个单色通道图：哪一色圆在对应通道里最亮，在其他通道则变暗。`;
    }
    if (s.mode === '图像减法（变化检测）')
      return `静止背景的像素逐点相减全部归零（右图显示为平坦中灰 128），只有发生改变的 <b>${rt(s).diff.changed}</b> 个像素显现出来：变亮处呈白色（+${rt(s).diff.hi}），变暗处呈黑色（${rt(s).diff.lo}）。`;
    return `二值掩膜把圆内置为 1、圆外置为 0，与原图逐点相乘后，圆内 <b>${rt(s).kept}</b> 个像素原样保留，圆外全部乘 0 归黑——这就是课件所说的「乘法用于图像的局部显示」。`;
  },
  formula: tex`\mathrm{Gray}=0.299R+0.587G+0.114B,\qquad g_{\rm sub}=f_2-f_1,\qquad g_{\rm mul}=f\cdot M`,
  symbols: 'R、G、B 为红绿蓝三通道灰度（0～255）；M(x, y) ∈ {0, 1} 为二值掩膜模板（0 黑 1 白）。',
  pitfalls: ['<b>减法结果出现负值不能直接截成 0</b>：若直接截断，所有变暗的差异都会丢失，工程中常加上 128 偏移标定或取绝对值 |f₂ − f₁| 显示。'],
});

// =========================================================================
// 2.1 灰度直方图与常用灰度变换
// =========================================================================
lesson('2-1', '灰度直方图与常用灰度变换', {
  stars: 2,
  kind: 'observe',
  hideDisabled: true,
  shared: true,
  hint: '共享图像 · 切换反色/对数/伽马变换，或验证直方图为何不含空间信息',
  why: '一张照片过暗、过亮或反差偏弱时，最快的空域增强是「点运算」——只看像素自身灰度，不看周围邻居，通过映射曲线重新分配亮度。而灰度直方图则能一眼诊断画面灰度挤在哪一段。',
  principle: [
    '<b>灰度直方图</b>统计图像中每个灰度级 rₖ 出现的频数 nₖ 或概率 p(rₖ) = nₖ/(MN)，所有概率之和恒为 1。',
    {
      ul: [
        '<b>图像反色（s = 255 − r）</b>：黑白互换，常用于增强暗背景中的白色细节（如医学 X 光片）。',
        '<b>对数变换（s = c·ln(1 + r)）</b>：把狭窄的低灰度暗区拉宽、把宽广的高灰度亮区压缩，非常适合显示动态范围极大的傅里叶幅度谱。',
        '<b>幂律（伽马）变换（s = 255·(r/255)^γ）</b>：γ < 1 时曲线上凸，拉亮暗部细节；γ > 1 时曲线下凹，压暗画面并增强亮部对比度。',
        '<b>直方图的本质局限</b>：它只统计“每种灰度有多少个像素”，<b>完全不包含像素的空间位置信息</b>。',
      ],
    },
  ],
  guide:
    '灰度变换模式下，左图为原图，中图为「输入 r → 输出 s」映射曲线（灰虚线为 y=x 不变线，蓝实线为当前映射，红线标出探针灰度），右图为查表后的输出图，下排对比变换前后的直方图；切换到「打乱像素检验」时，三幅视觉完全不同的图下方直方图一模一样。',
  presets: [
    { label: '伽马 γ=0.45（提亮暗部）', state: { mode: '幂律（伽马）', gamma: 0.45, v: 64 } },
    { label: '伽马 γ=2.2（压暗拉对比）', state: { mode: '幂律（伽马）', gamma: 2.2, v: 180 } },
    { label: '对数变换（展开极暗区）', state: { mode: '对数变换', v: 40 } },
    { label: '图像反色（黑白互换）', state: { mode: '图像反色', v: 64 } },
    { label: '打乱像素 → 直方图不含位置', state: { mode: '打乱位置检验', p: 80 } },
  ],
  controls: [
    choice('mode', '操作模式', '幂律（伽马）|对数变换|图像反色|打乱位置检验'),
    range('gamma', '幂指数 γ', 0.2, 3.0, 0.5, 0.05),
    range('v', '探针灰度 r', 0, 255, 64),
    range('p', '打乱比例', 0, 100, 80, 1, '%'),
  ],
  disabled: (s, k) =>
    s.mode === '打乱位置检验'
      ? ['gamma', 'v'].includes(k)
      : k === 'p' || (k === 'gamma' && s.mode !== '幂律（伽马）'),
  params: [
    { key: 'mode', name: '变换模式', meaning: '选择具体的点运算曲线，或切换为打乱像素验证直方图特性', effect: '改变中图映射曲线形状与右图明暗层次', watch: '中图蓝线相对灰虚线的弯曲方向' },
    { key: 'gamma', name: '幂指数 γ', meaning: '控制幂律曲线的弯曲程度', effect: 'γ < 1 向上弯曲提亮暗部；γ > 1 向下弯曲压暗画面', watch: '输出图阴影细节与下方直方图重心移动方向' },
    { key: 'v', name: '探针灰度 r', meaning: '追踪某一输入灰度的具体映射结果', effect: '移动中图垂直探针线，直读 r → s 数值', watch: '中图红点与读数条中的映射数值' },
  ],
  draw: (s) => {
    let a = getImage();
    if (s.mode === '打乱位置检验') {
      let b = a.slice(),
        r = rng(),
        idxs = seq(a.length);
      for (let j = a.length - 1; j > 0; j--) {
        let k = floor(r() * (j + 1));
        [idxs[j], idxs[k]] = [idxs[k], idxs[j]];
      }
      for (let j = floor((a.length * s.p) / 100) - 1; j > 0; j--) {
        let u = idxs[j],
          v = idxs[floor(r() * (j + 1))];
        [b[u], b[v]] = [b[v], b[u]];
      }
      let c = a.slice().sort((x, y) => x - y),
        ha = hist(a, 64),
        hb = hist(b, 64),
        hc = hist(c, 64);
      rt(s).diffMax = max(...ha.map((x, i) => abs(x - hb[i])));
      return (
        row(photo('原图', a), photo(`打乱 ${s.p}% 像素位置`, b), photo('按灰度从小到大排列', c)) +
        row(
          ...[ha, hb, hc].map((v, i) =>
            panel(['原图直方图', '打乱后直方图', '排序后直方图'][i], plot([[v, blue]], { bars: true, w: 260, h: 112, ticks: [[0, 0], [32, 128], [63, 255]] }), 260, 114),
          ),
        ) +
        note(`三幅视觉完全不同的图像，直方图最大计数差 = <b>${rt(s).diffMax}</b>`)
      );
    }
    let lut = seq(256, (i) =>
      round(
        s.mode === '幂律（伽马）'
          ? 255 * (i / 255) ** s.gamma
          : s.mode === '对数变换'
            ? (255 * Math.log(1 + i)) / Math.log(256)
            : 255 - i,
      ),
    );
    let out = a.map((v) => lut[v]),
      ha = hist(a, 64),
      ho = hist(out, 64),
      ymax = max(...ha, ...ho);
    rt(s).outV = lut[s.v];
    return (
      row(
        photo('原始输入 f', a),
        panel(
          '灰度映射曲线（蓝）vs 不变线（灰虚）',
          plot(
            [
              [lut, blue],
              [seq(256), gray, '4 3'],
            ],
            {
              w: 260,
              h: 224,
              hig: 255,
              probe: s.v,
              ticks: [0, 128, 255],
              hlines: [[lut[s.v], red, `s=${lut[s.v]}`, '3 3']],
            },
          ),
          260,
          228,
        ),
        photo(`查表输出 · ${s.mode}`, out),
      ) +
      row(
        panel('输入灰度直方图', plot([[ha, gray]], { bars: true, w: 380, h: 120, hig: ymax, ticks: [[0, 0], [32, 128], [63, 255]] }), 380, 122),
        panel('变换后灰度直方图', plot([[ho, blue]], { bars: true, w: 380, h: 120, hig: ymax, ticks: [[0, 0], [32, 128], [63, 255]] }), 380, 122),
      ) +
      note(`原灰度 r = ${s.v} → 输出 s = <b>${lut[s.v]}</b>`, `原图均灰 ${fix(mean(a), 1)} → 输出均灰 <b>${fix(mean(out), 1)}</b>`)
    );
  },
  narrate: (s) => {
    if (s.mode === '打乱位置检验')
      return `即使把 <b>${s.p}%</b> 的像素彻底打乱（甚至像右图一样全部排序），物体轮廓已经完全破坏，但三张图的直方图完全一致（计数差为 <b>0</b>）。这说明<b>直方图只统计灰度的频数，不包含像素的空间位置信息</b>——第 4 章中仅依赖直方图的全局阈值法同样受此限制。`;
    const outV = rt(s).outV;
    if (s.mode === '幂律（伽马）') {
      if (s.gamma < 0.95)
        return `当前 γ = <b>${s.gamma} < 1</b> → 映射曲线向上凸起，原灰度 ${s.v} 被抬升到 <b>${outV}</b> → 暗部狭小灰度区间被拉宽，暗区层次更易分辨，下方输出直方图重心向右移动。`;
      if (s.gamma > 1.05)
        return `当前 γ = <b>${s.gamma} > 1</b> → 映射曲线向下凹陷，原灰度 ${s.v} 被压低到 <b>${outV}</b> → 暗部被压缩，高亮度区间被拉开，适用于偏亮发灰的图像。`;
      return `当前 γ ≈ 1，映射曲线几乎与不变线 y = x 重合，画面基本保持原样。可将 γ 调至 0.45 或 2.2 观察两种方向的调整效果。`;
    }
    if (s.mode === '对数变换')
      return `对数曲线在接近 0 的低灰度区斜率最陡，将暗灰度 ${s.v} 映射至 <b>${outV}</b>，同时压缩高灰度区间。第 6 章显示傅里叶频谱正是借助 log(1+|F|) 来展示动态范围极大的幅度值。`;
    return `反色变换将每个像素映射为 255 − r（当前 ${s.v} → <b>${outV}</b>），直方图左右镜像翻转，暗背景中的亮细节与亮背景中的暗细节互换。`;
  },
  formula: tex`p(r_k)=\frac{n_k}{MN},\qquad s=c\ln(1+r),\qquad s=255\left(\frac{r}{255}\right)^\gamma`,
  symbols: 'nₖ 为灰度 rₖ 的像素个数，MN 为总像素数；r 为输入灰度，s 为输出灰度，γ 为幂律指数。',
  pitfalls: ['<b>同一张直方图可以对应无数幅完全不同的图像</b>：因为直方图丢弃了坐标 (x, y)，所以仅靠直方图无法复原图像内容。'],
  related: ['4-2', '看看只靠直方图选阈值的 Otsu 在光照不均时为何失效'],
});

// =========================================================================
// 2.2 直方图均衡化（B 类：主图 + 同源完整计算展开）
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
  hint: '共享图像 · 可在左图直接拖动任意柱子高度，或点选灰度 k 追踪映射',
  why: '如果一幅照片绝大多数像素挤在很窄的一段灰度里（比如灰蒙蒙的雾天或欠曝暗图），画面整体反差会非常差。直方图均衡化不需要人工反复试参数，能自动把拥挤的灰度段拉开，充分利用整个 0～L−1 的动态范围。',
  principle: [
    '直方图均衡化的核心思想是：用<b>单值单增的累积直方图（CDF）</b>作为灰度映射函数，把输入分布拉向近似均匀分布。像素越密集的灰度段，累积分布曲线爬升得越陡峭，映射后就被分配到越宽的输出跨度。',
    {
      ol: [
        '<b>统计概率</b>：对每个原灰度级 k（0 ≤ k ≤ L−1），计算概率 p(rₖ) = nₖ / N。',
        '<b>累加得累积直方图（CDF）</b>：从暗到亮逐级累加 sₖ = Σ_{j=0}^{k} p(rⱼ)，反映“灰度不超过 k 的像素累计占全图多大比例”，末项恒为 1。',
        '<b>取整扩展到输出灰度级</b>：将比例 sₖ 乘以最大灰度编号 (L−1) 并四舍五入：zₖ = ⌊(L−1)·sₖ + 0.5⌋。',
        '<b>按表整体替换</b>：把图中所有原灰度为 k 的像素统一替换为新灰度 zₖ；若两个原灰度取整后撞到同一个 zₖ，它们的像素数就合并到该输出桶中。',
      ],
    },
    {
      note: '<b>直觉小例子</b>：假设原灰度 0 占 40% 像素，原灰度 1 占 26% 像素，那么 s₀ = 0.40、s₁ = 0.66。乘以最大级 7 后分别得 2.8 → <b>3</b> 与 4.62 → <b>5</b>——拥挤在一起的 0 和 1 被一下拉开到 3 和 5，中间留出了反差空间；而稀少的 5、6、7 累积值都接近 1，全部被合并到 7。',
    },
  ],
  guide:
    '三幅图从左到右构成完整因果链：<b>① 左图</b>是输入直方图（红柱为当前跟踪灰度 k，鼠标上下拖动柱子可改高度）；<b>② 中图</b>是累积直方图曲线 sₖ，红虚线直观展示如何按 sₖ 的高度投影出新灰度 zₖ；<b>③ 右图</b>是均衡后直方图，红柱标出原灰度 k 最终落进的桶。下方同步展开全部 8 级的完整手算表！',
  presets: [
    { label: '偏暗低对比（推荐）', state: { preset: '偏暗低对比', l: 8, k: 1 } },
    { label: '灰雾居中（看两端拉开）', state: { preset: '灰雾居中', l: 8, k: 3 } },
    { label: '输出级数减到 4（看灰度合并）', state: { preset: '偏暗低对比', l: 4, k: 2 } },
    { label: '真实照片前后对照', state: { preset: '共享图像', l: 8, k: 2 } },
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
    { key: 'preset', name: '输入分布', meaning: '切换典型偏暗/灰雾/双峰分布，或接入真实共享照片', effect: '改变像素最初的拥挤区间，进而重塑 CDF 曲线陡峭位置', watch: '左图柱高分布与中图 CDF 斜率最陡处' },
    { key: 'l', name: '输出灰度级数 L', meaning: '输出允许使用的灰度档数（编号 0 到 L−1）', effect: '级数越少，多个原灰度取整后越容易合并到同一输出桶', watch: '右图空桶数量与下方手算表的「合并说明」' },
    { key: 'k', name: '跟踪原灰度 k', meaning: '选定一个原灰度级全程追踪其计算与落点', effect: '同步高亮左图红柱、中图投影线、右图落点桶与手算表对应行', watch: '三幅图红色高亮与下方手算表蓝底行' },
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
        panel('原始直方图（点击或拖柱高）', bar(a, s.k, linked ? max(...a) : 60, 'bar'), 300, 200),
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
        `(L−1)·s${s.k} = ${fix((s.l - 1) * c[s.k], 2)} → 取整 <b>${z[s.k]}</b>`,
        `输出桶 ${z[s.k]} 接收原灰度 <b>${mergedFrom.join('、')}</b>`,
      ) +
      (linked
        ? row(
            photo('输入 · 8 级量化原图', input.map((v) => (floor(v / 32) * 255) / 7)),
            photo('直方图均衡化后结果', input.map((v) => (z[floor(v / 32)] * 255) / (s.l - 1))),
          )
        : '')
    );
  },
  narrate: (s) => {
    let { a, total, c, z, b, mergedFrom } = rt(s).eq,
      k = s.k,
      used = b.filter((v) => v > 0).length;
    return `追踪原灰度 <b>${k}</b>：它有 ${a[k]} 个像素（占 ${fix((100 * a[k]) / total, 1)}%），连同前面更暗的灰度累计占 <b>${fix((100 * c[k]) / 1, 1)}%</b>（s${k} = ${fix(c[k], 3)}） → 乘以最大编号 ${s.l - 1} 得 ${fix((s.l - 1) * c[k], 2)} → 四舍五入映射到新灰度 <b>${z[k]}</b>。${mergedFrom.length > 1 ? `因为原灰度 <b>${mergedFrom.join('、')}</b> 取整后落入同一个输出桶 ${z[k]}，它们被合并在一起（共 ${b[z[k]]} 像素）。` : `输出桶 ${z[k]} 只接收原灰度 ${k}，与相邻灰度拉开了间隔。`}总体来看，原本 8 个灰度级经离散均衡后实际占用了 <b>${used}</b> / ${s.l} 个桶——即通过合并部分灰度级来扩大对比度。`;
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
        group.length > 1 ? `与灰度 ${group.filter((j) => j !== i).join('、')} 合并` : '独立占桶',
      ];
    });
    return (
      `<div class="calc">当前高亮行：z_${s.k} = round(${s.l - 1} × ${fix(c[s.k], 3)}) = round(${fix(c[s.k] * (s.l - 1), 2)}) = ${z[s.k]}</div>` +
      tabHtml('原灰度 k|像素数 n_k|概率 p(r_k)|累积 s_k|(L−1)·s_k|新灰度 z_k|离散合并情况', rows, s.k)
    );
  },
  formula: tex`s_k=\sum_{j=0}^k p(r_j),\qquad z_k=\left\lfloor (L-1)s_k+0.5\right\rfloor`,
  symbols: 'p(rⱼ) 为原灰度 j 的概率；sₖ 为累积直方图（CDF）；L 为输出灰度级数；zₖ 为四舍五入后的新灰度编号。',
  pitfalls: [
    '<b>离散均衡化后的直方图几乎不可能完全“一样平”</b>：同一原灰度的像素必须整体映射到同一个新灰度，不能拆成两半去填补别的空桶。',
    '<b>实质是牺牲灰度级数换取对比度</b>：连续理论上输出严格均匀；离散取整常把稀疏的相邻灰度合并，使实际灰度级数变少，但主要区域的动态范围显著扩大。',
    '<b>全局均衡化无法单独提亮局部暗区</b>：它会同时拉伸整幅图的亮度，若只想看清阴影里的局部纹理（如暗部钨丝），需要第 3 章末的局部统计增强。',
  ],
  check: [
    '如果一幅 16 像素的小图中，原灰度 1 独占了 7 个像素，均衡化到 4 级（每桶理想 4 像素）时，能把这 7 个像素拆开平均分进两个桶吗？',
    '不能。灰度映射表只按原灰度值查找，原灰度为 1 的 7 个像素只能整体映射到同一个新灰度，因此该输出桶至少会有 7 个像素，必然存在高矮不平与空桶。',
  ],
  related: ['2-3', '不想自动拉平，而想精准塑形为指定直方图？看直方图规定化'],
});

// =========================================================================
// 2.3 直方图规定化 · SML 与 GML（8大标杆核心）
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

lesson('2-3', '直方图规定化（SML 与 GML）', {
  stars: 3,
  kind: 'compute',
  calcOpen: true,
  hint: '点选原灰度 k，同时比较 SML（向下找近）与 GML（向上划界）的两条路径',
  why: '直方图均衡化虽然全自动，但只能把直方图往“均匀”方向拉，有时会把不需要强调的背景也拉得过亮。如果我们希望<b>有选择地增强特定灰度段的对比度</b>，就要人为给定一条目标直方图，把原图直方图塑形成目标形状——这就是直方图规定化（直方图匹配）。',
  principle: [
    '直方图规定化利用<b>累积分布函数作为桥梁</b>：分别把原始直方图和规定（目标）直方图累加，得到原始累积表 sₖ 和目标累积表 vₗ（只保留概率非零的规定灰度 zₗ），再把两者对齐。离散情况下有两种截然不同的对齐规则：',
    {
      table: [
        '对比维度|SML 单映射规则|GML 组映射规则',
        [
          ['出发方向', '从<b>原始累积 sₖ</b> 出发，向下找最接近的 vₗ', '从<b>目标累积 vₗ</b> 出发，向上找最接近的原始分界 I(l)'],
          ['决策方式', '逐个原灰度独立决定去向（最小化 |sₖ − vₗ|）', '为每个目标划定连续一段原灰度范围 [I(l−1)+1, I(l)]'],
          ['课件例题中灰度 1 的去向', 's₁=0.44 离 0.20 (差 0.24) 比离 0.80 (差 0.36) 近 → 去 <b>3</b>', '目标 3 的 v=0.20 离 s₀=0.19 最近 → 第一组止于 0，灰度 1 归入 <b>5</b>'],
          ['最终映射误差 E', '0.48（误差大，第一组塞进 44%）', '<b>0.04</b>（误差极小，三组为 19% / 62% / 19%）'],
        ],
      ],
    },
  ],
  guide:
    '先看上方原始数据带（概率与累积概率），再对照左右两图：色块宽度表示概率、右端点表示累积概率。默认开启「单灰度聚焦」淡化其余箭头，突出显示所选灰度 k 的概率、累积值、SML 与 GML 的不同去向及对误差条的影响；也可切回「显示全部映射」查看整体对应关系。',
  presets: [
    { label: '单灰度聚焦 · 追踪原灰度 1', state: { data: '课件经典例题', k: 1, trace: '单灰度聚焦' } },
    { label: '全部映射 · 原灰度 1 对比', state: { data: '课件经典例题', k: 1, trace: '显示全部映射' } },
    { label: '追踪原灰度 0（两组均去 3）', state: { data: '课件经典例题', k: 0, trace: '单灰度聚焦' } },
    { label: '第二组数据 · 比较误差', state: { data: '第二组测试数据', k: 2, trace: '单灰度聚焦' } },
  ],
  controls: [
    choice('data', '算例数据', '课件经典例题|第二组测试数据'),
    range('k', '追踪原灰度 k', 0, 7, 1),
    choice('trace', '显示模式', '单灰度聚焦|显示全部映射'),
  ],
  play: cycle('k', 8),
  playStatus: (s) => `当前追踪：原灰度 ${s.k} / 7`,
  params: [
    { key: 'data', name: '算例数据', meaning: '切换课件标准例题与第二组对比数据', effect: '更新原始/目标概率分布与全部 SML/GML 映射结果', watch: '顶部原始分布表与底部总误差 E 对比' },
    { key: 'k', name: '追踪原灰度 k', meaning: '选定一个原始灰度级，同时高亮它在 SML 和 GML 下的归属', effect: '高亮色带对应块、决策箭头、目标桶增量与下方距离演算', watch: '左右两图高亮箭头与底部目标概率对比条' },
    { key: 'trace', name: '显示模式', meaning: '选择仅突出当前灰度 k 的路径，或同时显示全部 8 级箭头', effect: '单灰度聚焦会淡化其他路径，并标出当前灰度的概率与误差贡献', watch: '左右两图的箭头清晰度与目标条右侧标注' },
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
              dim = single && !isAct ? ' opacity="0.42"' : '';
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
        line(X(0), 79, X(1), 79, grid, 1) +
        [0, 0.2, 0.4, 0.6, 0.8, 1]
          .map((t) => line(X(t), 75, X(t), 83, gray, 0.9) + txt(X(t), 91, fix(t, 1), gray, 10, 'middle', mono))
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
          return `<g${op}>` + (group ? arrow(to, 116, from, 44, color, isCur ? 2.3 : 1.1) : arrow(from, 44, to, 116, color, isCur ? 2.3 : 1.1)) + `</g>`;
        })
        .join('');
      let traceBadge = '';
      if (single) {
        let sk = m.s[s.k],
          vl = m.v[selected],
          midX = (X(sk) + X(vl)) / 2,
          bx = midX < 200 ? 286 : 114,
          badgeCol = S.map[s.k] !== G.map[s.k] ? (group ? green : red) : blue;
        let msg = group
          ? `v=${fix(vl)} 划界含灰度 ${s.k}（p=${fix(a[s.k] / 100)}）`
          : `s${s.k}=${fix(sk)} 距 v${selected}=${fix(vl)} 差 ${fix(abs(sk - vl))}`;
        traceBadge = pillTxt(bx, 62, msg, badgeCol, 10.5, 'middle', mono);
      }
      return panel(
        group ? 'GML 组映射（从目标向上找原始分界）' : 'SML 单映射（从原灰度向下找最近目标）',
        txt(18, 6, `原始累积 sₖ（当前 k=${s.k}，p=${fix(a[s.k] / 100)}，s=${fix(m.s[s.k])}）`, gray, 10.5, 'start') +
          band(m.s, 16, s.k, true) +
          ruler +
          txt(18, 108, '规定累积 vₗ', gray, 11, 'start') +
          band(m.v, 118, selected) +
          arrows +
          traceBadge +
          zone(group ? 'pickG' : 'pickS', 18, 16, 364, 28, 'pointer') +
          txt(
            200,
            165,
            `原灰度 ${s.k} → 目标 ${selected}　　总误差 E = ${fix(m.err)}`,
            S.map[s.k] !== G.map[s.k] ? (group ? green : red) : blue,
            14.5,
            'middle',
            sans,
            'font-weight="700"',
          ) +
          repeat(m.non.length, (i) => {
            let j = m.non[i],
              h = 194 + i * 25,
              tgtP = b[j] / 100,
              actP = m.out[j],
              isDest = j === selected,
              kShare = isDest ? a[s.k] / 100 : 0,
              otherP = max(0, actP - kShare),
              errColor = abs(actP - tgtP) > 0.12 ? red : blue,
              rowOp = single && !isDest ? ' opacity="0.38"' : '';
            return (
              `<g${rowOp}>` +
              txt(18, h, `z=${j}`, isDest ? blue : gray, 12.5, 'start', mono, isDest ? 'font-weight="700"' : '') +
              box(52, h - 7, 225 * tgtP, 14, 'none', ink, 1.2) +
              box(52, h - 4, 225 * otherP, 8, errColor, 'none', 0) +
              (isDest ? box(52 + 225 * otherP, h - 4, 225 * kShare, 8, S.map[s.k] !== G.map[s.k] ? (group ? green : amber) : blue) : '') +
              txt(
                386,
                h,
                isDest && single ? `${fix(actP)}（含本级 +${fix(kShare)}）/ 目标 ${fix(tgtP)}` : `${fix(actP)} / 目标 ${fix(tgtP)}`,
                errColor,
                11,
                'end',
                mono,
              ) +
              `</g>`
            );
          }),
        400,
        268,
      );
    }

    const topStrip = tabHtml(
      '原始灰度 k|0|1|2|3|4|5|6|7',
      [
        ['原始概率 p(r_k)', ...a.map((v, i) => (i === s.k ? `<b>${fix(v / 100)}</b>` : fix(v / 100)))],
        ['累积概率 s_k', ...S.s.map((v, i) => (i === s.k ? `<b>${fix(v)}</b>` : fix(v)))],
        ['SML → 目标', ...S.map.map((v, i) => (i === s.k ? `<b style="color:${S.map[i] !== G.map[i] ? red : blue}">${v}</b>` : v))],
        ['GML → 目标', ...G.map.map((v, i) => (i === s.k ? `<b style="color:${S.map[i] !== G.map[i] ? green : blue}">${v}</b>` : v))],
      ],
    );

    return (
      topStrip +
      row(renderDiagram(false), renderDiagram(true)) +
      note(
        `原灰度 <b>${s.k}</b>（p=${fix(a[s.k] / 100)}，s${s.k}=${fix(S.s[s.k])}）`,
        `SML → <b>${S.map[s.k]}</b>（总误差 <span style="color:${red}">${fix(S.err)}</span>）`,
        `GML → <b>${G.map[s.k]}</b>（总误差 <span style="color:${green}">${fix(G.err)}</span>）`,
        '黑框 = 规定概率，高亮段 = 当前灰度贡献',
      )
    );
  },
  hit: {
    pickS: (s, x) => {
      let c = matching(matches[+(s.data !== '课件经典例题')][0], matches[+(s.data !== '课件经典例题')][1], false).s;
      s.k = max(0, c.findIndex((u) => x <= u));
    },
    pickG: (s, x) => {
      let c = matching(matches[+(s.data !== '课件经典例题')][0], matches[+(s.data !== '课件经典例题')][1], true).s;
      s.k = max(0, c.findIndex((u) => x <= u));
    },
  },
  narrate: (s) => {
    let { a, b, S, G } = rt(s).m,
      k = s.k,
      sk = S.s[k],
      sm = S.map[k],
      gm = G.map[k],
      pk = a[k] / 100;
    let smlComp = S.non.map((j) => `|${fix(sk)}−${fix(S.v[j])}|=${fix(abs(sk - S.v[j]))} (z=${j})`).join('，');
    let gmlIdx = G.non.indexOf(gm),
      startK = gmlIdx ? G.bounds[gmlIdx - 1] + 1 : 0,
      endK = G.bounds[gmlIdx];
    if (sm !== gm)
      return `<span class="warn">关键分歧点：原灰度 ${k}（概率 ${fix(pk)}，累积 s${k}=${fix(sk)}）在两种规则下进入不同目标。</span><br>• <b>SML</b> 从 s${k}=${fix(sk)} 向下比较：${smlComp} → 离目标 <b>${sm}</b> 更近，把这 ${a[k]}% 的像素并入目标 ${sm}（使目标 ${sm} 实际概率升至 ${fix(S.out[sm])}，超出规定值 ${fix(b[sm] / 100)}）。<br>• <b>GML</b> 先为前面目标寻找最近的原始分界，将原灰度 <b>${startK}～${endK}</b> 划入目标 <b>${gm}</b> 组，使这 ${a[k]}% 的像素补充到目标 ${gm} → 总误差由 <span class="warn">${fix(S.err)}</span> 降至 <span class="ok">${fix(G.err)}</span>。`;
    return `对于原灰度 <b>${k}</b>（概率 ${fix(pk)}，累积 s${k}=${fix(sk)}），SML 与 GML 均将其映射到目标 <b>${sm}</b>（SML 距离比较：${smlComp}；GML 将原灰度 ${startK}～${endK} 划入目标 ${gm} 组）。选择原灰度 1 可观察两种规则产生分歧的典型情形。`;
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
        `${fix(S.out[j])}（原 ${seq(8).filter((i) => S.map[i] === j).join('、') || '无'}）`,
        `<span style="color:${se > 0.12 ? red : ink}">${fix(se)}</span>`,
        `${fix(G.out[j])}（原 ${seq(8).filter((i) => G.map[i] === j).join('、') || '无'}）`,
        `<span style="color:${ge > 0.12 ? red : green}">${fix(ge)}</span>`,
      ];
    });
    rows.push(['<b>总误差 E</b>', '—', '—', '—', `<b style="color:${red}">${fix(S.err)}</b>`, '—', `<b style="color:${green}">${fix(G.err)}</b>`]);
    return tabHtml('目标灰度 z_l|规定概率|规定累积 v_l|SML 实际概率（来源）|SML 单项差|GML 实际概率（来源）|GML 单项差', rows);
  },
  formula: tex`E=\sum_{l}\left|p_{\rm out}(z_l)-p_{\rm target}(z_l)\right|`,
  symbols: 'zₗ 为概率非零的规定目标灰度级；p_out(zₗ) 为映射后实际落入该级的概率，p_target(zₗ) 为规定概率；E 越小说明匹配越精准。',
  pitfalls: [
    '<b>映射误差 E 比较的是「单级概率」，不是累积概率</b>：一定要先把映射去向汇总出每个目标桶的实际概率 p_out，再与规定概率相减取绝对值求和。',
    '<b>等距处理约定</b>：若某一累积值离两个候选目标距离完全相等，课件惯例取较小的灰度编号。',
  ],
  check: [
    '在课件经典例题中，为什么原灰度 1（累积 0.44）在 SML 下去了目标 3，在 GML 下却去了目标 5？',
    'SML 站在原灰度 1 的角度比较 |0.44−0.20|=0.24 与 |0.44−0.80|=0.36，选了更近的 0.20（目标 3）；GML 站在目标 3（v=0.20）的角度往原表找分界，发现 s₀=0.19 比 s₁=0.44 近得多，于是第一组在灰度 0 处截断，灰度 1 自然进入下一组（目标 5）。',
  ],
  related: ['2-2', '回看直方图均衡化：目标分布为均匀分布时的特例'],
});
