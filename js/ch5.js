'use strict';

// =========================================================================
// 5.1 LBP 顺时针编码与 LTP 抗噪改进
// =========================================================================
const baseLBP = [5, 9, 1, 4, 4, 6, 7, 2, 3];
function editCell(s, x, y) {
  s.i = floor(y * 2.999) * 3 + floor(x * 2.999);
  s.val = s.a[s.i];
}

lesson('5-1', 'LBP 顺时针编码与 LTP 抗噪改进', {
  stars: 3,
  kind: 'compute',
  calcOpen: true,
  hint: '点击左侧 3×3 任意格子再调它的灰度，或点击播放逐位看顺时针 8 位编码',
  why: '直接拿像素绝对灰度做人脸识别，只要灯光稍微变暗或变亮，所有像素值全变了，模型立刻认不出来。LBP（局部二值模式）抓住了一个绝妙的直觉：灯光变化时整块皮肤一起变亮变暗，但「邻点比中心更亮还是更暗」的大小顺序几乎不变！',
  principle: [
    'LBP 只记录 3×3 邻域中 8 个邻点相对中心像素的大小关系，完整步骤如下：',
    {
      ol: [
        '<b>邻域阈值比较</b>：把中心像素灰度 g_c 当门槛，依次比较周围 8 个邻点——<b>大于或等于中心记 1，严格小于中心记 0</b>。',
        '<b>顺时针读 8 位二进制</b>：从左上角起点（最高位，权值 2⁷ = 128）开始顺时针绕一圈读完 8 位，按位权加权得到 0～255 之间的十进制 LBP 码。',
        '<b>分块统计直方图串联</b>：把整幅图像划分为 n 个局部子块，每块统计 256 维编码直方图（8 位共 2⁸ = 256 种可能），按固定空间顺序串联得 <b>n × 256 维</b>特征向量（保留了空间位置，且维数与原图灰度级无关！）。',
        '<b>两大改进</b>：① <b>旋转不变 LBP</b>：把 8 位码循环移位 8 次取最小值，物体旋转后编码不变；② <b>LTP（局部三值模式）</b>：在 [g_c − t, g_c + t] 死区内记为 0，拆成正模式（+1）和负模式（−1）两组二值码，维数 <b>2 × n × 256</b>，大幅抵抗平坦区微小噪声。',
      ],
    },
  ],
  guide:
    '<b>左图</b>是 3×3 原始像素（蓝框为当前编辑格，黄格为当前顺时针读到的位）；<b>中图</b>把 8 个邻点排成顺时针圆环，橙色「起点」即最高位 2⁷；<b>右图</b>逐位列出二进制转十进制的乘权累加（切到 LTP 时自动展示拆出的正/负模式）。',
  presets: [
    { label: '课件默认算例（LBP = 211）', state: { a: baseLBP.slice(), mode: 'LBP', t: 2, rot: 0, num: 42, j: 7, i: 3, val: 4 } },
    { label: '左邻点 4→3（看相等取 1 规则）', state: { a: [5, 9, 1, 3, 4, 6, 7, 2, 3], mode: 'LBP', t: 2, rot: 0, num: 42, j: 7, i: 3, val: 3 } },
    { label: '平坦区微噪：切 LTP 看死区抗噪', state: { a: [4, 3, 5, 3, 4, 5, 4, 5, 3], mode: 'LTP', t: 1, rot: 0, num: 42, j: 0, i: 4, val: 4 } },
    { label: '旋转起点（体验旋转不变最小码）', state: { a: baseLBP.slice(), mode: 'LBP', t: 2, rot: 2, num: 42, j: 0, i: 3, val: 4 } },
  ],
  controls: [
    range('val', '选中格灰度', 0, 15, 4),
    choice('mode', '编码模式', 'LBP|LTP'),
    range('t', 'LTP 死区半宽 t', 0, 4, 2),
    range('rot', '顺时针起点偏移', 0, 7, 0),
    range('num', '图像分块数 n', 1, 64, 42),
  ],
  init: { a: baseLBP.slice(), j: 7, i: 3 },
  disabled: (s, k) => k === 't' && s.mode !== 'LTP',
  change: (s, k) => {
    if (k === 'val') s.a[s.i] = s.val;
  },
  hit: { edit: editCell },
  play: cycle('j', 8),
  params: [
    { key: 'val', name: '选中格灰度', meaning: '修改左图蓝框所在格的灰度值（改中心会影响全部 8 位）', effect: '跨越中心值瞬间翻转对应位 0↔1，验证微噪对 LBP 的敏感性', watch: '中图对应圆点数字与右图该位权值' },
    { key: 'mode', name: 'LBP / LTP', meaning: '经典二值模式 vs 引入死区的三值抗噪模式', effect: '切到 LTP 后在中心 ±t 内的微小波动归 0，拆成上下两套二值码', watch: '中图 0/+1/−1 符号与右图正负拆分' },
    { key: 't', name: '死区半宽 t', meaning: 'LTP 认为“与中心基本相等”的容忍波动半径', effect: '增大后更多微弱起伏记为 0，抗噪更强但细纹理可能被滤除', watch: '中图归零圆点数与上下模式编码' },
    { key: 'rot', name: '起点偏移', meaning: '模拟图像旋转后顺时针起读点的循环移动', effect: '原始二进制码会变，但 8 种移位里的「旋转不变最小码」始终不变', watch: '中图橙色「起点」位置与下方最小码读数' },
    { key: 'num', name: '图像分块数 n', meaning: '全图均匀划分为 n 个子块分别统计直方图', effect: 'LBP 总维数 = n × 256，LTP 总维数 = 2 × n × 256', watch: '底部总特征维度数值' },
  ],
  draw: (s) => {
    let a = s.a,
      lt = s.mode === 'LTP',
      m = a.map((x) => (lt ? (x > a[4] + s.t ? 1 : x < a[4] - s.t ? -1 : 0) : +(x >= a[4])));
    let bits = ring.map((_, i) => m[ring[(i + s.rot) % 8]]),
      toCode = (b) => parseInt(b.join(''), 2);
    let top = bits.map((v) => +(v === 1)),
      bot = bits.map((v) => +(v === -1)),
      codes = seq(8, (i) => toCode(top.slice(i).concat(top.slice(0, i))));
    let k = ring[(s.j + s.rot) % 8],
      b = ring.indexOf(k);
    let pos = (i) => [125 + 72 * sin(((i - 1) * PI) / 4), 109 - 72 * cos(((i - 1) * PI) / 4)];
    s._lbp = { top, bot, code: codes[0], botCode: toCode(bot), minCode: min(...codes), bits, kVal: a[k], cVal: a[4], lt };
    return (
      row(
        panel(
          '① 3×3 像素（点击选格编辑）',
          matrix(a, 3, 38, 16, 56, (i) => (i === k ? lemon : i === s.i ? true : false)) +
            box(38 + (s.i % 3) * 56, 16 + floor(s.i / 3) * 56, 56, 56, 'none', blue, 2) +
            txt(125, 204, `中心灰度 = ${a[4]}（${lt ? `死区 [${a[4] - s.t}, ${a[4] + s.t}]→0` : '≥ 中心取 1'}）`, gray, 11.5) +
            zone('edit', 38, 16, 168, 168, 'pointer'),
          250,
          220,
        ),
        panel(
          '② 顺时针读取（橙色为起点最高位）',
          repeat(8, (i) => {
            let [x, y] = pos(i),
              [u, v] = pos((i + 1) % 8),
              order = (i - s.rot + 8) % 8,
              [lx, ly] = [125 + 95 * sin(((i - 1) * PI) / 4), 109 - 95 * cos(((i - 1) * PI) / 4)];
            return (
              arrow(x + (u - x) * 0.34, y + (v - y) * 0.34, x + (u - x) * 0.66, y + (v - y) * 0.66, gray) +
              dotAt(x, y, 15, i === b ? pale : white, i === b ? blue : order === 0 ? amber : grid, order === 0 || i === b ? 2 : 1.5) +
              txt(x, y, m[ring[i]], m[ring[i]] < 0 ? red : i === b ? blue : ink, 15) +
              txt(lx, ly, order === 0 ? '起点' : order + 1, order === 0 ? amber : gray, order === 0 ? 11 : 10.5, 'middle', order === 0 ? sans : mono)
            );
          }) +
            txt(125, 100, `中心 ${a[4]}`, ink, 14) +
            txt(125, 122, `第 ${s.j + 1} / 8 位`, blue, 13.5),
          250,
          220,
        ),
        panel(
          lt ? '③ 拆分为正模式(+1)与负模式(−1)' : '③ 8 位二进制转十进制（位权展开）',
          repeat(
            8,
            (i) =>
              txt(24, 20 + i * 25, `${i + 1}`, gray, 14) +
              txt(
                130,
                20 + i * 25,
                lt ? `${bits[i]}  →  (${top[i]}, ${bot[i]})` : `${top[i]} × ${2 ** (7 - i)} = ${top[i] * 2 ** (7 - i)}`,
                i === s.j ? blue : ink,
                16,
                'middle',
                mono,
              ),
          ),
          250,
          220,
        ),
      ) +
      note(
        `${lt ? '正模式 ' : 'LBP 码 '}${top.join('')} = <b>${codes[0]}</b>`,
        lt ? `负模式 ${bot.join('')} = <b>${toCode(bot)}</b>` : `旋转不变最小码 <b>${min(...codes)}</b>`,
        `总特征维数 ${s.num} × ${lt ? '2 × 256' : '256'} = <b>${s.num * (lt ? 512 : 256)} 维</b>`,
      )
    );
  },
  narrate: (s) => {
    let { top, bot, code, botCode, minCode, kVal, cVal, lt } = s._lbp;
    if (lt)
      return `在 <b>LTP 模式</b>下，容许死区为 [${cVal - s.t}, ${cVal + s.t}]：凡落在该区间内的邻点一律记为 <b>0</b>，不再因 1～2 级微小噪声在 0/1 间剧烈跳变 → 再把三值串拆成正模式 <b>${top.join('')} (${code})</b> 和负模式 <b>${bot.join('')} (${botCode})</b> 分别统计 256 维直方图，总维数翻倍为 ${s.num * 512}。`;
    return `当前第 ${s.j + 1} 位邻点灰度 <b>${kVal}</b> ${kVal >= cVal ? '≥' : '<'} 中心灰度 <b>${cVal}</b> → 记为 <b>${top[s.j]}</b>（权值 ${2 ** (7 - s.j)}）。8 位顺时针连成 <b>${top.join('')} = ${code}</b>。若把这 9 个像素同时加上任意常数（整体变亮），比较结果完全不变（<b>灰度不变性</b>）；把 8 种循环移位统一归为最小值 <b>${minCode}</b> 即可获得<b>旋转不变性</b>。`;
  },
  calcDetail: (s) => {
    let { top, code, lt, bot, botCode } = s._lbp;
    if (lt)
      return `<div class="calc">正模式（> ${s.a[4] + s.t} 取 1）：${top.join('')} = <b>${code}</b>　|　负模式（< ${s.a[4] - s.t} 取 1）：${bot.join('')} = <b>${botCode}</b></div>`;
    let terms = top.map((b, i) => `${b}×${2 ** (7 - i)}`).join(' + ');
    return `<div class="calc">位权展开：${terms} = <b>${code}</b>　（若全图分 ${s.num} 块，每块 256 维直方图，总计 ${s.num} × 256 = <b>${s.num * 256} 维</b>）</div>`;
  },
  formula: tex`\mathrm{LBP}=\sum_{j=0}^{7} s(g_j-g_c)\,2^{7-j},\qquad s(x)=\begin{cases}1,&x\ge 0\\0,&x<0\end{cases}`,
  symbols: 'g_c 为中心像素灰度，gⱼ 为左上角起顺时针第 j 个邻点（j = 0…7）；最高位权值 2⁷ = 128。',
  pitfalls: [
    '<b>灰度位数改变不影响 LBP 维数</b>：不管原图是 8 位（256 级）还是 4 位（16 级）灰度，8 个邻点比较结果仍只有 2⁸ = 256 种编码，单块直方图恒为 256 维！',
    '<b>经典 LBP 在平坦区怕微噪</b>：若中心是 4、周围全是 4，加 ±1 噪声就会随机变成 3 或 5 导致编码剧变——这正是引入 LTP 死区的原因。',
  ],
  check: [
    '把一幅 8 位灰度图压缩为 4 位灰度图后，分 36 块提取原始 LBP，特征维数会减半吗？',
    '不会。每块依然是 8 个邻点做 0/1 比较，共有 2⁸ = 256 个桶，因此 36 块总维数仍然是 36 × 256 = 9216 维。',
  ],
  related: ['5-2', 'LBP 擅长描述局部纹理，若要描述行人轮廓形状则看下一节 HOG'],
});

// =========================================================================
// 5.2 HOG 梯度方向直方图（8大标杆核心：全景 SVG 联动 + 4 阶段同源演算 + 实图投票 + 修正三层角度）
// =========================================================================
function hogCompassSvg(ang, d, n, mag) {
  const th = d === 180 ? ang.deg180 : ang.deg360,
    k = floor((th * n) / d),
    cy = 96,
    R = 66,
    point = (a, r = R) => [150 + r * sin((a * PI) / 180), cy + r * cos((a * PI) / 180)];
  return panel(
    `梯度方向罗盘（${d === 180 ? '0°~180° 无符号' : '0°~360° 有符号'}）`,
    dotAt(150, cy, R, '#fafbfd', grid) +
      (mag ? path([[150, cy], ...seq(31, (i) => point(((k + i / 30) * d) / n)), [150, cy]], blue, 1.2, pale) : '') +
      repeat(n + 1, (i) => line(150, cy, ...point((i * d) / n), gray, 0.9)) +
      (mag && d === 180 ? line(150, cy, ...point(th + 180, R - 6), red, 1.2, '4 3') : '') +
      (mag ? arrow(150, cy, ...point(th, R - 6), red, 2.4) : '') +
      dotAt(150, cy, 2.5, ink) +
      txt(150, cy + R + 13, '0° (x↓)', gray, 11.5) +
      txt(150 + R + 24, cy, '90° (y→)', gray, 11.5) +
      txt(150, cy - R - 12, '180°', gray, 11.5) +
      txt(150 - R - 20, cy, d === 360 ? '270°' : '折回', gray, 11),
    300,
    190,
  );
}

lesson('5-2', 'HOG 梯度方向直方图', {
  stars: 3,
  kind: 'flow',
  hideDisabled: true,
  shared: true,
  calcOpen: true,
  hint: '点击顶部全景图任意环节切换视图；前 4 个环节共用同一份同源像素算例',
  why: '行人穿着不同颜色的衣服、站在不同光照下，但人体「头—肩—躯干—双腿」的边缘轮廓走向高度稳定。HOG（梯度方向直方图）把图像拆成层层嵌套的小块，用边缘的「方向分布」而非颜色去刻画物体形状，成为经典行人检测的核心算子。',
  principle: [
    'HOG 按<b>「检测窗口 Win → 块 Block → 单元格 Cell → 像素」</b>四级结构逐层组装特征向量（以经典 128 × 64 行人窗口为例）：',
    {
      ol: [
        '<b>① 计算每个像素的梯度（幅值 m 与方向 θ）</b>：用一阶中心差分算出 Gₓ（下减上）与 Gᵧ（右减左），得幅值 m = √(Gₓ² + Gᵧ²) 与方向角；无符号模式把 0°～360° 折叠到 0°～180°（相差 180° 的正反明暗边缘归为同一方向）。',
        '<b>② 在 8×8 像素 Cell 内按幅值加权投票</b>：把方向均分为 9 个区间（每区间 20°）。<b>方向决定投给哪个桶，幅值决定投多少票</b>（强边缘一票顶 50，平坦区幅值 0 不投票），汇总成 9 维直方图。',
        '<b>③ 2×2 个 Cell 组成 Block 并做 L2 归一化</b>：把 4 个 Cell 拼成 36 维向量，除以自身 L2 范数，抵消局部光照和对比度成倍缩放带来的幅值漂移；相邻 Block 步长 8 像素（重叠一半 Cell），让边界纹理在多组邻居下共同归一化。',
        '<b>④ 滑动拼接成最终 3780 维特征向量</b>：128×64 窗口内纵向可放 (128−16)/8 + 1 = <b>15</b> 块，横向可放 (64−16)/8 + 1 = <b>7</b> 块，共 15 × 7 = <b>105</b> 块，串联得 105 × 4 × 9 = <b>3780 维</b>特征送入分类器（如 SVM）。',
      ],
    },
  ],
  overview: (s) =>
    pipelineSvg(
      [
        { id: '0', tag: '阶段 1', title: '像素梯度', sub: '算 Gₓ,Gᵧ → m,θ' },
        { id: '1', tag: '阶段 2', title: 'Cell 投票', sub: '8×8 → 9 维直方图' },
        { id: '2', tag: '阶段 3', title: 'Block 归一化', sub: '2×2 → 36 维 L2' },
        { id: '3', tag: '阶段 4', title: '拼接全向量', sub: '105×36 = 3780 维' },
        { id: 'real', tag: '实景联动', title: '人像实图验证', sub: '拖 Block 看投票' },
      ],
      s.stage,
      'HOG 算法全景流程',
    ),
  onStage: (s, id) => {
    s.stage = id;
  },
  guide:
    '<b>先点顶部全景图从左往右走完 4 个阶段</b>（全部使用同一像素算例 Gₓ=30, Gᵧ=40, m=50, θ=53.13° 贯通到底！），再点最右侧「人像实图验证」，亲手在真实人像上拖动蓝色 Block 框、点选任意像素并开关对比度与 L2 归一化。',
  presets: [
    { label: '① 单像素算梯度（53.13°, m=50）', state: { stage: '0', bottom: 50, right: 50, deg: '180', bins: '9' } },
    { label: '① 测试负分量（看三层角度转换）', state: { stage: '0', bottom: 50, right: 0, deg: '180', bins: '9' } },
    { label: '② Cell 前 2 票同落桶 2（50→80）', state: { stage: '1', bottom: 50, right: 50, count: 2, deg: '180', bins: '9' } },
    { label: '③ Block 重叠与 L2 抗对比度变化', state: { stage: '2', blockJ: 2, gain: 2, bins: '9' } },
    { label: '④ 拼接 3780 维全向量', state: { stage: '3', win: '128 × 64', stride: '8', bins: '9', progress: 100 } },
    { label: '★ 实景人像拖动 Block 投票', state: { stage: 'real', bins: '9', deg: '180', contrast: 1, light: 0, norm: '开启' } },
  ],
  controls: [
    range('bottom', '下方像素灰度', 0, 100, 50),
    range('right', '右侧像素灰度', 0, 100, 50),
    choice('deg', '方向范围', '180|360'),
    choice('bins', '方向桶数', '9|12'),
    range('count', 'Cell 已投票像素', 0, 64, 2),
    range('blockJ', 'Block 位置序号', 1, 105, 2),
    range('gain', '对比度倍数', 0.5, 3, 2, 0.5),
    choice('win', '检测窗高×宽', '128 × 64|256 × 128'),
    choice('stride', 'Block 步长(px)', '8|16'),
    range('progress', '拼接进度', 0, 100, 100, 1, '%'),
    range('contrast', '实图对比度', 0.2, 2, 1, 0.1),
    range('light', '实图亮度偏移', -50, 50, 0),
    choice('norm', 'Block L2 归一化', '开启|关闭'),
  ],
  init: { stage: '0', bx: 5, by: 3, px: 91 },
  disabled: (s, k) => {
    const allowed = {
      '0': ['bottom', 'right', 'deg', 'bins'],
      '1': ['count', 'bottom', 'right', 'deg', 'bins'],
      '2': ['blockJ', 'gain', 'bins'],
      '3': ['win', 'stride', 'bins', 'progress'],
      real: ['deg', 'bins', 'contrast', 'light', 'norm'],
    }[s.stage];
    return !allowed.includes(k);
  },
  hit: {
    move: (s, x, y) => {
      s.by = round(x * 6);
      s.bx = round(y * 14);
    },
    px: (s, x, y) => (s.px = floor(y * 15.999) * 16 + floor(x * 15.999)),
  },
  params: [
    { key: 'bottom', name: '下方 / 右侧灰度', meaning: '决定中心像素的纵向梯度 Gₓ = 下−20 与横向梯度 Gᵧ = 右−10', effect: '改变梯度箭头朝向与长度，从而改变落入的方向桶与投票权重', watch: '阶段 1 红色梯度箭头与阶段 2 对应直方图柱高' },
    { key: 'deg', name: '方向范围（180°/360°）', meaning: '180° 无符号把相反明暗边缘合并，360° 有符号区分由暗到亮与由亮到暗', effect: '同样 9 桶时，180° 每桶宽 20°，360° 每桶宽 40°', watch: '罗盘扇区宽度与「三层角度转换」读数' },
    { key: 'count', name: 'Cell 已投票像素', meaning: '逐步将 8×8 Cell 里的 64 个像素逐一投入方向直方图', effect: '前两票均落入桶 2（50 + 30 = 80），直观看懂幅值加权累加', watch: '8×8 网格红框、罗盘蓝扇区与右侧红柱三方同步变化' },
    { key: 'norm', name: 'Block L2 归一化', meaning: '把 Block 内 4 个 Cell 拼成的向量除以自身 L2 长度', effect: '开启后调动对比度滑块，直方图形状几乎保持纹丝不动', watch: '实景图直方图纵轴高度随对比度变化是否稳定' },
  ],
  draw: (s) => {
    let gx = s.bottom - 20,
      gy = s.right - 10,
      ang = hogAngles(gx, gy),
      d = +s.deg,
      n = +s.bins,
      w = d / n,
      th = d === 180 ? ang.deg180 : ang.deg360,
      bin = floor((th * n) / d) % n;
    s._hog = { gx, gy, ang, d, n, w, th, bin };

    if (s.stage === '0') {
      let px = 136 + gy * 0.92,
        py = 76 + gx * 0.92;
      return (
        row(
          panel(
            '3×3 局部像素（蓝算上下 Gₓ，黄算左右 Gᵧ）',
            matrix([10, 20, 30, 10, 20, s.right, 10, s.bottom, 60], 3, 62, 8, 56, (i) =>
              i === 1 || i === 7 ? true : i === 3 || i === 5 ? lemon : false,
            ),
            300,
            190,
          ),
          panel(
            '梯度合成向量（x↓ 行轴，y→ 列轴）',
            arrow(136, 8, 136, 158, gray) +
              arrow(40, 72, 272, 72, gray) +
              txt(152, 154, 'x↓', gray, 12) +
              txt(278, 60, 'y→', gray, 12) +
              line(136, 72, 136, py - 4, blue, 3) +
              line(136, py - 4, px, py - 4, amber, 3) +
              (ang.mag ? arrow(136, 72, px, py - 4, red, 2.5) : '') +
              dotAt(136, 72, 3.2, ink) +
              txt(150, 179, `幅值 m = ${fix(ang.mag)}`, red, 12.5, 'middle', mono),
            300,
            190,
          ),
          hogCompassSvg(ang, d, n, ang.mag),
        ) +
        note(
          `Gₓ=${gx}，Gᵧ=${gy}`,
          `幅值 m=<b>${fix(ang.mag)}</b>`,
          `原始 atan2=${fix(ang.raw)}°`,
          `360° 有符号=${fix(ang.deg360)}°`,
          `180° 无符号=${fix(ang.deg180)}° → <b>桶 ${ang.mag ? bin : '—'}</b>`,
        )
      );
    }

    if (s.stage === '1') {
      let a = seq(64, (i) =>
        i === 0 ? [th, ang.mag] : i === 1 ? [48 % d, 30] : [(37 * i + 20) % d, 5 + (i % 13)],
      );
      let h = Array(n).fill(0),
        curBin = -1,
        curMag = 0,
        curAng = 0;
      for (let [angle, v] of a.slice(0, s.count)) {
        curBin = floor(angle / w) % n;
        curAng = angle;
        curMag = v;
        if (v > 0) h[curBin] += v;
      }
      let curAObj = { raw: curAng, deg360: curAng, deg180: curAng % 180 };
      s._hog.cell = { h, curBin, curMag, curAng, a };
      return (
        row(
          panel(
            `8×8 Cell 像素梯度阵（已投 ${s.count}/64 票）`,
            repeat(64, (i) => {
              let x = 76 + (i % 8) * 21,
                y = 14 + floor(i / 8) * 21,
                r = (a[i][0] * PI) / 180;
              return (
                box(x - 10.5, y - 10.5, 21, 21, i < s.count ? pale : white, i === s.count - 1 ? red : grid, i === s.count - 1 ? 1.8 : 1) +
                (a[i][1]
                  ? arrow(x - 6 * sin(r), y - 6 * cos(r), x + 6 * sin(r), y + 6 * cos(r), i < s.count ? blue : grid, 1.1, 3)
                  : '')
              );
            }),
            300,
            190,
          ),
          hogCompassSvg(curAObj, d, n, curMag),
          panel(
            `Cell ${n} 维方向直方图（红柱为当前落桶）`,
            plot([[h, blue]], { bars: true, pick: curMag ? curBin : -1, h: 186, hig: max(90, ...h), ticks: seq(n) }),
            300,
            190,
          ),
        ) +
        note(
          s.count ? `第 ${s.count} 像素：方向 ${fix(curAng)}° → 落入桶 <b>${curBin}</b>` : '尚未投票（拖动「Cell 已投票像素」看逐票累加）',
          curMag ? `桶 ${curBin}：${fix(h[curBin] - curMag)} + <b>${fix(curMag)}</b> = <b>${fix(h[curBin])}</b>` : '零梯度不投票',
          `前两票合计：${s.count >= 2 && floor(48 / w) === bin ? `同落桶 ${bin} → ${fix(ang.mag + 30)}` : `第 1 票 m=${fix(ang.mag)}，第 2 票 m=30`}`,
        )
      );
    }

    if (s.stage === '2') {
      let i = s.blockJ - 1,
        g = s.gain,
        blockBox = (k, c) => box(104 + (k % 7) * 11, 3 + floor(k / 7) * 11, 22, 22, 'none', c, 2);
      return (
        row(
          panel(
            '128×64 窗 · 橙框上一块 / 蓝框当前块',
            gridAt(104, 3, 8, 16, 11) + (i ? blockBox(i - 1, amber) : '') + blockBox(i, blue),
            300,
            190,
          ),
          panel(
            '当前 Block 内 4 个 Cell（黄=重叠复用）',
            matrix(
              [0, 1, 8, 9].map((k) => k + floor(i / 7) * 8 + (i % 7)),
              2,
              86,
              24,
              64,
              (k) => (i % 7 && k % 2 === 0 ? lemon : true),
            ) + txt(150, 174, `4 Cell × ${n} 维 = ${4 * n} 维/块`, blue, 13),
            300,
            190,
          ),
          panel(
            `对比度 ×${g}：归一化前(蓝) vs 归一化后(绿)`,
            plot([[ [3 * g, 4 * g], blue ]], { bars: true, w: 145, h: 170, hig: 12, ticks: [[0, '桶A'], [1, '桶B']] }) +
              `<g transform="translate(150,0)">${plot([[[0.6, 0.8], green]], { bars: true, w: 145, h: 170, hig: 1, ticks: [[0, '桶A'], [1, '桶B']] })}</g>`,
            300,
            190,
          ),
        ) +
        note(
          `第 ${s.blockJ} / 105 块（每块 4 × ${n} = <b>${4 * n} 维</b>）`,
          `原向量 (${fix(3 * g)}, ${fix(4 * g)})，长度 ‖v‖ = ${fix(5 * g)}`,
          `L2 归一化后恒为 <b>(0.6, 0.8)</b>`,
        )
      );
    }

    if (s.stage === '3') {
      let hWin = parseInt(s.win),
        p = +s.stride,
        r = outSize(hWin, 16, 0, p),
        c = outSize(hWin / 2, 16, 0, p),
        z = r * c,
        doneN = floor((z * s.progress) / 100),
        u = 4 * n;
      s._hog.vec = { hWin, p, r, c, z, doneN, u };
      return (
        row(
          panel(
            `滑窗放置网格：纵向 ${r} × 横向 ${c} = ${z} 块`,
            repeat(z, (i) =>
              box(
                150 + (((i % c) - c / 2) * 156) / r,
                10 + (floor(i / c) * 156) / r,
                156 / r,
                156 / r,
                i < doneN ? blue : white,
                grid,
                0.6,
              ),
            ),
            300,
            184,
          ),
          panel(
            '串联拼接为整幅窗口的特征向量',
            box(16, 68, 268, 28, white, grid) +
              box(16, 68, (268 * doneN) / z, 28, blue) +
              txt(150, 40, `已拼接 ${doneN} / ${z} 块`, ink, 14) +
              txt(150, 126, `${doneN * u} / ${z * u} 维`, blue, 16, 'middle', mono) +
              txt(150, 154, `${r} × ${c} × 4 × ${n} = ${z * u} 维`, gray, 12.5, 'middle', mono),
            300,
            184,
          ),
        ) +
        note(
          `纵向 (${hWin}−16)÷${p}+1 = <b>${r}</b>`,
          `横向 (${hWin / 2}−16)÷${p}+1 = <b>${c}</b>`,
          `总特征维度 = <b>${z * u} 维</b>`,
        )
      );
    }

    // stage === 'real'
    let a = getImage('人像').map((v) => clamp((v - 128) * s.contrast + 128 + s.light)),
      votes = Array(4 * n).fill(0);
    let cells = raster((i, j) => {
        let x = s.bx * 8 + i,
          y = 32 + s.by * 8 + j;
        let gxR = a[idx(x + 1, y)] - a[idx(x - 1, y)],
          gyR = a[idx(x, y + 1)] - a[idx(x, y - 1)],
          aa = hogAngles(gxR, gyR),
          angle = d === 180 ? aa.deg180 : aa.deg360,
          bIdx = floor((angle * n) / d) % n,
          cell = (i >> 3) * 2 + (j >> 3);
        votes[cell * n + bIdx] += aa.mag;
        return { gx: gxR, gy: gyR, aa, angle, bin: bIdx, cell };
      }, 16),
      p = cells[s.px],
      den = s.norm === '开启' ? sqrt(dot(votes, votes) + 1e-8) : 1,
      histV = votes.slice(p.cell * n, p.cell * n + n).map((v) => v / den);
    s._hog.real = { p, den, rawBin: votes[p.cell * n + p.bin], normBin: histV[p.bin] };
    return (
      row(
        panel(
          '128×64 检测窗（拖动蓝框 Block）',
          bitmap(a, 24, 6, 224) +
            box(80, 6, 112, 224, 'none', white, 1.5) +
            gridAt(80, 6, 8, 16, 14) +
            box(80 + s.by * 14, 6 + s.bx * 14, 28, 28, 'none', blue, 3) +
            zone('move', 80, 6, 112, 224, 'grab'),
          272,
          236,
        ),
        panel(
          '放大 Block（点选任意像素看投票）',
          box(16 + 112 * (p.cell % 2), 6 + 112 * (p.cell >> 1), 112, 112, pale) +
            gridAt(16, 6, 2, 2, 112) +
            cells
              .map(({ gx: gxR, gy: gyR, aa }, i) => {
                let x = 23 + (i % 16) * 14,
                  y = 13 + floor(i / 16) * 14,
                  r = 5 / (aa.mag || 1);
                return (
                  (aa.mag
                    ? arrow(x - gyR * r, y - gxR * r, x + gyR * r, y + gxR * r, i === s.px ? red : ink, 1, 3)
                    : dotAt(x, y, 1, grid)) + (i === s.px ? box(x - 7, y - 7, 14, 14, 'none', red, 1.8) : '')
                );
              })
              .join('') +
            zone('px', 16, 6, 224, 224, 'pointer'),
          256,
          236,
        ),
        panel(
          `所属 Cell 的 ${n} 维方向直方图`,
          plot([[histV, blue]], { pick: p.aa.mag ? p.bin : -1, bars: true, h: 230, ticks: seq(n), x: 48 }),
          300,
          236,
        ),
      ) +
      note(
        `Gₓ=${fix(p.gx)}，Gᵧ=${fix(p.gy)}`,
        p.aa.mag ? `原始 ${fix(p.aa.raw)}° → ${d}° 方向 ${fix(p.angle, 1)}° → 桶 <b>${p.bin}</b> (+${fix(p.aa.mag)})` : '零梯度，不投票',
        `15 × 7 × 4 × ${n} = <b>${420 * n} 维</b>`,
      )
    );
  },
  narrate: (s) => {
    let { gx, gy, ang, d, n, w, th, bin } = s._hog;
    if (s.stage === '0') {
      if (!ang.mag) return `当前 Gₓ = 0、Gᵧ = 0 → 该像素周围完全平坦，幅值为 0，不会给任何方向桶投票。调大下方或右侧灰度试试！`;
      return `三层角度务必分清：原始梯度角 <b>atan2(${gy}, ${gx}) = ${fix(ang.raw)}°</b> → 转为 0°～360° 有符号角为 <b>${fix(ang.deg360)}°</b> → 再对 180° 取余得无符号角 <b>${fix(ang.deg180)}°</b>。当前按 ${d}° 分 ${n} 桶（每桶宽 ${w}°），该像素方向 ${fix(th)}° 落入 <b>桶 ${bin} [${bin * w}°, ${(bin + 1) * w}°)</b>，投票权重为其幅值 <b>${fix(ang.mag)}</b>。`;
    }
    if (s.stage === '1') {
      let { h, curBin, curMag, curAng } = s._hog.cell;
      if (!s.count) return `Cell 内 64 个像素尚未投票，所有柱高为 0。把「Cell 已投票像素」从 0 拖到 1、再到 2，观察前两个像素如何累加！`;
      return `<b>方向决定投给谁，幅值决定投多少！</b> 当前第 ${s.count} 像素方向 ${fix(curAng)}° 落入桶 <b>${curBin}</b>，向该桶累加幅值 <b>${fix(curMag)}</b>（该桶现为 ${fix(h[curBin])}）。第 1 像素（${fix(th)}°, m=${fix(ang.mag)}）与第 2 像素（48°, m=30）${floor(48 / w) === bin ? `方向相近，都落入桶 ${bin}，把柱高共同抬升到 <b>${fix(ang.mag + 30)}</b>！` : '落在不同桶中分别累加。'}`;
    }
    if (s.stage === '2')
      return `每个 Block 由 2×2 个 Cell 组成（共 4×${n}=${4 * n} 维），每次只向右滑 1 个 Cell，因此与上一块共享黄色 2 个 Cell。看右侧对比：即使画面对比度放大 <b>${s.gain}×</b> 使原始票重成倍暴涨（${fix(3 * s.gain)}, ${fix(4 * s.gain)}），除以 L2 范数 ${fix(5 * s.gain)} 后结果始终锁定为 <span class="ok">(0.6, 0.8)</span>，这就是 Block 归一化抗光照变化的秘密！`;
    if (s.stage === '3') {
      let { hWin, p, r, c, z, u } = s._hog.vec;
      return `在 ${hWin}×${hWin / 2} 窗口中，16×16 的 Block 按步长 ${p} 滑动：纵向可放 (${hWin}−16)÷${p}+1 = <b>${r}</b> 次，横向可放 (${hWin / 2}−16)÷${p}+1 = <b>${c}</b> 次，共 <b>${z}</b> 块 → 每块贡献 ${u} 维 → 串联得最终 <b>${z * u} 维</b> HOG 特征向量！`;
    }
    let { p, den, rawBin, normBin } = s._hog.real;
    return `在真实人像中，当前选中像素梯度幅值 <b>${fix(p.aa.mag)}</b>，${p.aa.mag ? `向桶 ${p.bin} 投出一票（该桶原始总票 ${fix(rawBin)}${s.norm === '开启' ? ` ÷ 块 L2 范数 ${fix(den, 1)} = <b>${fix(normBin, 3)}</b>` : '，未做 L2 归一化'}）。` : '幅值为 0 不投票。'}试试把「实图对比度」从 1 拉到 2：开启 L2 归一化时直方图几乎不变，关闭时直方图立刻翻倍！`;
  },
  calcDetail: (s) => {
    let { gx, gy, ang, d, n, w, bin } = s._hog;
    if (s.stage === 'real' && s._hog.real) {
      let p = s._hog.real.p;
      gx = fix(p.gx);
      gy = fix(p.gy);
      ang = p.aa;
      bin = p.bin;
    }
    if (s.stage === '2')
      return `<div class="calc">Block L2 归一化验证：对比度 ×${s.gain} → 原始两桶 (${fix(3 * s.gain)}, ${fix(4 * s.gain)})，模长 ‖v‖ = √(${fix(3 * s.gain)}² + ${fix(4 * s.gain)}²) = ${fix(5 * s.gain)} → 归一化结果恒为 <b>(0.6, 0.8)</b>。</div>`;
    if (s.stage === '3' && s._hog.vec) {
      let { hWin, p, r, c, z, u } = s._hog.vec;
      return `<div class="calc">全向量维度拆解：纵向 (${hWin}−16)÷${p}+1 = ${r} 块，横向 (${hWin / 2}−16)÷${p}+1 = ${c} 块 → 共 ${z} 块 × 4 Cell × ${n} 桶 = <b>${z * u} 维</b>。</div>`;
    }
    return tabHtml(
      '角度层级|数值|说明',
      [
        ['原始梯度角 atan2(G_y, G_x)', `${fix(ang.raw)}°`, '范围 (−180°, +180°]，直接反映梯度矢量所在象限'],
        ['360° 有符号方向', `${fix(ang.deg360)}°`, '负角加 360°，区分“左暗右亮”与“左亮右暗”'],
        ['180° 无符号方向', `${fix(ang.deg180)}°`, '对 180° 取余，相反明暗边界合并为同一方向'],
        [`当前落桶（${d}° / ${n} 桶）`, ang.mag ? `<b>桶 ${bin} [${bin * w}°, ${(bin + 1) * w}°)</b>` : '零梯度跳过', `投票权重 = 梯度幅值 m = √((${gx})²+(${gy})²) = ${fix(ang.mag)}`],
      ],
      d === 180 ? 2 : 1,
    );
  },
  formula: tex`m=\sqrt{G_x^2+G_y^2},\quad \theta=\operatorname{atan2}(G_y,G_x),\quad \hat v=\frac{v}{\sqrt{\|v\|^2+\varepsilon^2}},\quad \text{维数}=15\times 7\times 4\times 9=3780`,
  symbols: 'Gₓ、Gᵧ 为行/列中心差分梯度；m 为幅值（投票权重）；v 为 Block 内 4 个 Cell 拼成的向量，‖v‖ 为 L2 范数。',
  pitfalls: [
    '<b>HOG 投票累加的是「幅值 m」，不是简单计数 +1</b>：这样强轮廓边缘主导直方图，平坦背景的弱噪声梯度几乎不影响结果。',
    '<b>180° 无符号 vs 360° 有符号</b>：53° 与 233° 相差 180°，在 180° 无符号模式下折回同一桶（行人衣服无论深浅穿在浅/深背景前都归为同一轮廓方向），在 360° 有符号模式下则分入不同桶。',
  ],
  check: [
    '如果检测窗口改为 256 × 128、Block 仍为 16 × 16、步长仍为 8、方向改为 12 桶，HOG 特征总维数是多少？',
    '纵向 (256−16)/8 + 1 = 31 块，横向 (128−16)/8 + 1 = 15 块，总块数 31 × 15 = 465 块；每块 4 × 12 = 48 维；最终维数 = 465 × 48 = 22,320 维（可直接在阶段 4 切换参数验证）。',
  ],
  related: ['5-1', '对比 LBP（局部纹理微结构）与 HOG（宏观边缘轮廓方向）'],
});

// =========================================================================
// 5.3 Haar 矩形特征
// =========================================================================
lesson('5-3', 'Haar 矩形特征', {
  stars: 1,
  kind: 'observe',
  shared: true,
  hint: '共享图像 · 在人像的眼睛、鼻梁、脸颊之间拖动蓝框模板',
  why: '早期实时人脸检测（Viola-Jones）需要在一秒钟内扫描成千上万个候选窗口，既要抓住人脸最稳定的局部明暗对比（如“眼睛比脸颊暗”“鼻梁比两侧眼窝亮”），又必须算得极快——Haar 黑白矩形特征正为此而生。',
  principle: [
    'Haar 特征由<b>边缘、线性、中心、对角线</b>四类黑白矩形模板组成，计算方式极其直白：<b>特征值 R = 白色矩形内所有像素灰度和 − 黑色矩形内所有像素灰度和</b>。',
    '只要正负区域面积相等，给整幅图同加一个亮度常数会正负抵消，因此对整体亮度平移不敏感；工程中结合「积分图」只需 4 次加减就能瞬间算出任意大小矩形的像素和。',
  ],
  guide:
    '<b>左图</b>可直接拖动黑白模板（例如把「边缘」模板放在眼眶下沿，让黑区盖住暗眼睛、白区盖住亮脸颊）；<b>右图</b>放大模板权重（白 +1、黑 −1）并用两条柱子实时对比白区和与黑区和的差距。',
  presets: [
    { label: '边缘特征：眼睛比脸颊暗', state: { type: '边缘', w: 24, x: 58, y: 48 } },
    { label: '线性特征：鼻梁比两侧亮', state: { type: '线性', w: 30, x: 64, y: 64 } },
    { label: '中心特征：局部暗/亮点', state: { type: '中心', w: 24, x: 55, y: 47 } },
    { label: '对角线特征', state: { type: '对角线', w: 24, x: 58, y: 58 } },
  ],
  controls: [
    choice('type', '模板类别', '边缘|线性|中心|对角线'),
    range('w', '模板边长', 12, 48, 24, 6),
    range('x', '中心行 x', 24, 104, 58),
    range('y', '中心列 y', 24, 104, 48),
  ],
  hit: {
    pixel: (s, x, y) => {
      s.x = clamp(round(y * N), 24, 104);
      s.y = clamp(round(x * N), 24, 104);
    },
  },
  params: [
    { key: 'type', name: '模板类别', meaning: '选择边缘、线性、中心或对角线四类经典矩形划分', effect: '匹配不同几何形态的局部明暗对比', watch: '右图 +1/−1 模板与白黑总和差值' },
    { key: 'w', name: '模板边长', meaning: '矩形覆盖的像素尺寸', effect: '边长越大匹配越粗大的面部结构', watch: '左图蓝框大小与响应绝对值' },
  ],
  draw: (s) => {
    let w = s.w,
      pos = 0,
      neg = 0;
    let sign = (i, j, n) => {
      let u = floor((i * 3) / n) === 1,
        v = floor((j * 3) / n) === 1;
      return { 边缘: i >= n / 2, 线性: v, 中心: u && v, 对角线: i >= n / 2 === j >= n / 2 }[s.type];
    };
    let a = getImage('人像');
    for (let i = 0; i < w; i++)
      for (let j = 0; j < w; j++) {
        let v = a[idx(s.x - w / 2 + i, s.y - w / 2 + j)];
        if (sign(i, j, w)) pos += v;
        else neg += v;
      }
    s._haar = { pos, neg, diff: pos - neg };
    let mask = (x, y, b, annotated = false) => {
      const r =
        s.type === '边缘'
          ? box(x, y, b, b / 2, ink) +
            box(x, y + b / 2, b, b / 2, white) +
            (annotated ? txt(x + b / 2, y + b / 4, '−1', white, 20, 'middle', mono) + txt(x + b / 2, y + (3 * b) / 4, '+1', ink, 20, 'middle', mono) : '')
          : s.type === '线性'
            ? box(x, y, b / 3, b, ink) +
              box(x + b / 3, y, b / 3, b, white) +
              box(x + (2 * b) / 3, y, b / 3, b, ink) +
              (annotated
                ? txt(x + b / 6, y + b / 2, '−1', white, 18, 'middle', mono) +
                  txt(x + b / 2, y + b / 2, '+1', ink, 18, 'middle', mono) +
                  txt(x + (5 * b) / 6, y + b / 2, '−1', white, 18, 'middle', mono)
                : '')
            : s.type === '中心'
              ? box(x, y, b, b, ink) +
                box(x + b / 3, y + b / 3, b / 3, b / 3, white) +
                (annotated ? txt(x + b / 2, y + b / 6, '−1', white, 18, 'middle', mono) + txt(x + b / 2, y + b / 2, '+1', ink, 18, 'middle', mono) : '')
              : box(x, y, b / 2, b / 2, white) +
                box(x + b / 2, y, b / 2, b / 2, ink) +
                box(x, y + b / 2, b / 2, b / 2, ink) +
                box(x + b / 2, y + b / 2, b / 2, b / 2, white) +
                (annotated
                  ? txt(x + b / 4, y + b / 4, '+1', ink, 18, 'middle', mono) +
                    txt(x + (3 * b) / 4, y + b / 4, '−1', white, 18, 'middle', mono) +
                    txt(x + b / 4, y + (3 * b) / 4, '−1', white, 18, 'middle', mono) +
                    txt(x + (3 * b) / 4, y + (3 * b) / 4, '+1', ink, 18, 'middle', mono)
                  : '');
      return r + box(x, y, b, b, 'none', blue, 2);
    };
    let barMax = max(1, pos, neg);
    return (
      row(
        photo(
          '图像与模板位置（拖动蓝框）',
          a,
          `<g opacity=".82">${mask(20 + ((s.y - w / 2) * 220) / N, 3 + ((s.x - w / 2) * 220) / N, (w * 220) / N)}</g>` +
            zone('pixel', 20, 3, 220, 220, 'grab'),
        ),
        panel(
          `${s.type}特征模板（白区 +1，黑区 −1）`,
          mask(54, 10, 152, true) +
            txt(18, 184, '白区和', gray, 12, 'start') +
            box(60, 178, (135 * pos) / barMax, 12, pale, blue, 1) +
            txt(248, 184, pos, blue, 12, 'end', mono) +
            txt(18, 206, '黑区和', gray, 12, 'start') +
            box(60, 200, (135 * neg) / barMax, 12, '#cbd5e1', ink, 1) +
            txt(248, 206, neg, ink, 12, 'end', mono),
          260,
          228,
        ),
      ) + note(`白区灰度和 ${pos}`, `黑区灰度和 ${neg}`, `Haar 特征值 = 白 − 黑 = <b>${pos - neg}</b>`)
    );
  },
  narrate: (s) => {
    let { pos, neg, diff } = s._haar;
    return `当前「${s.type}」模板落在 (${s.x}, ${s.y})：白区像素和 ${pos}、黑区像素和 ${neg} → 差值 <b>${diff > 0 ? '+' + diff : diff}</b>。${abs(diff) > 6000 ? `<span class="ok">响应很强！</span>说明该处恰好存在与模板一致的明暗结构反差。` : '当前区域白黑两块平均亮度接近，特征响应较弱；试着把模板拖到眼睛与脸颊交界处对比。'}`;
  },
  formula: tex`R=\sum_{(x,y)\in W}f(x,y)-\sum_{(x,y)\in B}f(x,y)`,
  symbols: 'W 为模板白色矩形区域（权值 +1），B 为黑色矩形区域（权值 −1），差值 R 即 Haar 特征值。',
  pitfalls: ['<b>局限性</b>：矩形模板只对水平、垂直、对角等简单走向敏感，面对任意角度倾斜或复杂遮挡时表达能力远弱于 HOG 和 CNN。'],
});
