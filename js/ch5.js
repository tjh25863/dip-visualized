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
  why: '直接拿像素绝对灰度做人脸识别，只要灯光稍微变暗或变亮，所有像素值全变了，模型很难稳定匹配。LBP（局部二值模式）利用了一个稳定的局部性质：整体光照单调变化时，邻点与中心像素之间的大小次序保持不变。',
  principle: [
    'LBP 只记录 3×3 邻域中 8 个邻点相对中心像素的大小关系，完整步骤如下：',
    {
      ol: [
        '<b>邻域阈值比较</b>：把中心像素灰度 g_c 当门槛，依次比较周围 8 个邻点——<b>大于或等于中心记 1，严格小于中心记 0</b>。',
        '<b>顺时针读 8 位二进制</b>：从左上角起点（最高位，权值 2⁷ = 128）开始顺时针绕一圈读完 8 位，按位权加权得到 0～255 之间的十进制 LBP 码。',
        '<b>分块统计直方图串联</b>：把整幅图像划分为 n 个局部子块，每块统计 256 维编码直方图（8 位共 2⁸ = 256 种可能），按固定空间顺序串联得 <b>n × 256 维</b>特征向量（保留空间位置，且维数与原图灰度级无关）。',
        '<b>两种常见改进</b>：其一是<b>旋转不变 LBP</b>，将 8 位码循环移位 8 次取最小值，使编码对旋转保持不变；其二是<b>LTP（局部三值模式）</b>，在 [g_c − t, g_c + t] 死区内记为 0，拆成正模式（+1）和负模式（−1）两组二值码，维数 <b>2 × n × 256</b>，可有效抑制平坦区微小噪声。',
      ],
    },
  ],
  guide:
    '左图为 3×3 原始像素（蓝框为当前编辑格，黄格为当前顺时针读到的位）；中图将 8 个邻点排成顺时针圆环，橙色「起点」对应最高位 2⁷；右图逐位列出二进制转十进制的乘权累加（切到 LTP 时自动展示正、负模式拆分）。',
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
    rt(s).lbp = { top, bot, code: codes[0], botCode: toCode(bot), minCode: min(...codes), bits, kVal: a[k], cVal: a[4], lt };
    return (
      row(
        panel(
          '3×3 像素（点击选格编辑）',
          matrix(a, 3, 38, 16, 56, (i) => (i === k ? lemon : i === s.i ? true : false)) +
            box(38 + (s.i % 3) * 56, 16 + floor(s.i / 3) * 56, 56, 56, 'none', blue, 2) +
            txt(125, 204, `中心灰度 = ${a[4]}（${lt ? `死区 [${a[4] - s.t}, ${a[4] + s.t}]→0` : '≥ 中心取 1'}）`, gray, 11.5) +
            zone('edit', 38, 16, 168, 168, 'pointer'),
          250,
          220,
        ),
        panel(
          '顺时针读取（橙色为起点最高位）',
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
          lt ? '拆分为正模式(+1)与负模式(−1)' : '8 位二进制转十进制（位权展开）',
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
    let { top, bot, code, botCode, minCode, kVal, cVal, lt } = rt(s).lbp;
    if (lt)
      return `在 <b>LTP 模式</b>下，容许死区为 [${cVal - s.t}, ${cVal + s.t}]：凡落在该区间内的邻点一律记为 <b>0</b>，不再因 1～2 级微小噪声在 0/1 间剧烈跳变 → 再把三值串拆成正模式 <b>${top.join('')} (${code})</b> 和负模式 <b>${bot.join('')} (${botCode})</b> 分别统计 256 维直方图，总维数翻倍为 ${s.num * 512}。`;
    return `当前第 ${s.j + 1} 位邻点灰度 <b>${kVal}</b> ${kVal >= cVal ? '≥' : '<'} 中心灰度 <b>${cVal}</b> → 记为 <b>${top[s.j]}</b>（权值 ${2 ** (7 - s.j)}）。8 位顺时针连成 <b>${top.join('')} = ${code}</b>。若把这 9 个像素同时加上任意常数（整体变亮），比较结果完全不变（<b>灰度不变性</b>）；把 8 种循环移位统一归为最小值 <b>${minCode}</b> 即可获得<b>旋转不变性</b>。`;
  },
  calcDetail: (s) => {
    let { top, code, lt, bot, botCode } = rt(s).lbp;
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
// 5.2 HOG 梯度方向直方图（全流程同源数据贯通 + 图形化动态全景图 + 9 步自动微步演示）
// =========================================================================
function hogPipe(s) {
  let gx = s.bottom - 20,
    gy = s.right - 10,
    ang = hogAngles(gx, gy),
    d = +s.deg,
    n = +s.bins,
    w = d / n,
    th = d === 180 ? ang.deg180 : ang.deg360,
    bin = floor((th * n) / d) % n;

  // Stage 1: 64 pixels of Cell 1 (Pixel #0 IS the Stage 0 pixel!)
  let cellPixels = seq(64, (i) =>
    i === 0 ? [th, ang.mag] : i === 1 ? [48 % d, 30] : [(37 * i + 20) % d, 5 + (i % 13)],
  );
  let cellCur = Array(n).fill(0),
    cellFull = Array(n).fill(0),
    curBin = -1,
    curMag = 0,
    curAng = 0;
  cellPixels.forEach(([angle, v], idx) => {
    let bIdx = floor(angle / w) % n;
    if (v > 0) cellFull[bIdx] += v;
    if (idx < s.count) {
      curBin = bIdx;
      curAng = angle;
      curMag = v;
      if (v > 0) cellCur[bIdx] += v;
    }
  });

  // Stage 2: 2×2 Block combining Stage 1's actual Cell 1 + 3 deterministic neighbor Cells -> 4n-D vector
  let makeOtherCell = (seed) => seq(n, (j) => 12 + ((seed * 17 + j * 29) % 41));
  let cell2 = makeOtherCell(1),
    cell3 = makeOtherCell(2),
    cell4 = makeOtherCell(3);
  let rawBlock = [...cellFull, ...cell2, ...cell3, ...cell4],
    g = s.gain,
    scaledBlock = rawBlock.map((v) => v * g),
    normRaw = sqrt(dot(rawBlock, rawBlock) + 1e-8),
    normScaled = sqrt(dot(scaledBlock, scaledBlock) + 1e-8),
    unitBlock = scaledBlock.map((v) => v / normScaled);

  // Stage 3: dynamic window dimensions
  let hWin = parseInt(s.win),
    wWin = hWin / 2,
    stride = +s.stride,
    rows = outSize(hWin, 16, 0, stride),
    cols = outSize(wWin, 16, 0, stride),
    blocks = rows * cols,
    u = 4 * n,
    totalDim = blocks * u;

  return {
    gx,
    gy,
    ang,
    d,
    n,
    w,
    th,
    bin,
    cellPixels,
    cellCur,
    cellFull,
    curBin,
    curMag,
    curAng,
    rawBlock,
    scaledBlock,
    normRaw,
    normScaled,
    unitBlock,
    hWin,
    wWin,
    stride,
    rows,
    cols,
    blocks,
    u,
    totalDim,
  };
}

function hogOverviewSvg(s) {
  let p = hogPipe(s);
  const nodes = [
    { id: '0', tag: '阶段 1', title: '像素梯度', sub: 'Gₓ, Gᵧ → m, θ' },
    { id: '1', tag: '阶段 2', title: 'Cell 投票', sub: `8×8 → ${p.n} 维直方图` },
    { id: '2', tag: '阶段 3', title: 'Block 归一化', sub: `2×2 → ${p.u} 维 L2` },
    { id: '3', tag: '阶段 4', title: '拼接全向量', sub: `${p.blocks}×${p.u} = ${p.totalDim} 维` },
    { id: 'real', tag: '实图验证', title: '人像实图', sub: '拖动 Block 观察' },
  ];
  if (isNarrowScreen()) return mobileStepperHtml(nodes, s.stage);

  const card = (id, x, w, title, sub, graphic) => {
    let on = String(s.stage) === id;
    return `<g class="flownode${on ? ' active' : ''}" data-stage="${id}" role="button" tabindex="0" style="cursor:pointer">${box(x, 8, w, 96, on ? pale : white, on ? blue : '#b9c6d8', on ? 2 : 1.25, 4)}${graphic}${txt(x + w / 2, 76, title, on ? blue : ink, 12.5, 'middle', sans, 'font-weight="600"')}${txt(x + w / 2, 93, sub, on ? blue : gray, 10.5, 'middle', mono)}</g>`;
  };

  // Graphic 0: 3x3 pixel patch + red gradient arrow
  const g0 = (x) =>
    gridAt(x + 26, 18, 3, 3, 13) +
    box(x + 39, 31, 13, 13, lemon, blue, 1) +
    arrow(x + 86, 26, x + 114, 46, red, 2, 5) +
    txt(x + 102, 22, 'm, θ', red, 10, 'middle', mono);
  // Graphic 1: 8x8 cell micro-grid + mini 5-bar histogram
  const g1 = (x) =>
    gridAt(x + 18, 20, 4, 4, 9) +
    arrow(x + 58, 38, x + 72, 38, gray, 1.2, 4) +
    [10, 18, 34, 15, 22].map((h, i) => box(x + 78 + i * 10, 56 - h, 7, h, i === 2 ? red : blue)).join('') +
    line(x + 76, 56, x + 128, 56, gray, 1);
  // Graphic 2: 2x2 Block (Cell 1 highlighted) -> L2 norm symbol
  const g2 = (x) =>
    box(x + 22, 18, 19, 19, pale, blue, 1.4) +
    box(x + 41, 18, 19, 19, '#f1f5f9', gray, 1) +
    box(x + 22, 37, 19, 19, '#f1f5f9', gray, 1) +
    box(x + 41, 37, 19, 19, '#f1f5f9', gray, 1) +
    arrow(x + 64, 37, x + 80, 37, gray, 1.2, 4) +
    txt(x + 109, 31, 'v / ‖v‖₂', green, 11.5, 'middle', mono, 'font-weight="700"') +
    txt(x + 109, 48, `${p.u} 维`, gray, 10, 'middle', mono);
  // Graphic 3: sliding window grid + long feature bar
  const g3 = (x) =>
    gridAt(x + 22, 16, 4, 5, 8) +
    box(x + 22, 16, 16, 16, 'none', blue, 1.6) +
    arrow(x + 58, 36, x + 72, 36, gray, 1.2, 4) +
    box(x + 76, 28, 58, 16, white, blue, 1.2) +
    box(x + 76, 28, 16, 16, pale, blue, 1) +
    box(x + 81, 28, 4, 16, red) +
    txt(x + 105, 53, `${p.totalDim} 维`, blue, 10, 'middle', mono);
  // Graphic real: mini person silhouette + blue sliding Block
  const gReal = (x) =>
    box(x + 42, 15, 56, 44, '#f1f5f9', '#cbd5e1', 1, 2) +
    dotAt(x + 70, 27, 7, '#64748b') +
    box(x + 60, 36, 20, 18, '#64748b', 'none', 0, 4) +
    box(x + 58, 22, 16, 16, 'none', blue, 1.8);

  let body =
    card('0', 8, 142, '像素梯度', 'Gₓ, Gᵧ → m, θ', g0(8)) +
    arrow(150, 56, 168, 56, gray, 1.3, 5) +
    card('1', 170, 146, 'Cell 投票', `8×8 → ${p.n} 维`, g1(170)) +
    arrow(316, 56, 334, 56, gray, 1.3, 5) +
    card('2', 336, 148, 'Block 归一化', `2×2 → ${p.u} 维 L2`, g2(336)) +
    arrow(484, 56, 502, 56, gray, 1.3, 5) +
    card('3', 504, 154, '拼接全向量', `${p.blocks}×${p.u}=${p.totalDim} 维`, g3(504)) +
    arrow(658, 56, 676, 56, gray, 1.3, 5) +
    card('real', 678, 134, '实图验证', '拖 Block 观察', gReal(678));
  return svg(820, 112, body, 'HOG 图形化嵌套全景流程');
}

function hogCompassSvg(ang, d, n, mag, dim = false) {
  const th = d === 180 ? ang.deg180 : ang.deg360,
    k = floor((th * n) / d),
    cy = 96,
    R = 66,
    point = (a, r = R) => [150 + r * sin((a * PI) / 180), cy + r * cos((a * PI) / 180)];
  return panel(
    `梯度方向罗盘（${d === 180 ? '0°~180° 无符号' : '0°~360° 有符号'}）`,
    `<g${dim ? ' opacity="0.28"' : ''}>` +
      dotAt(150, cy, R, '#fafbfd', grid) +
      (mag ? path([[150, cy], ...seq(31, (i) => point(((k + i / 30) * d) / n)), [150, cy]], blue, 1.2, pale) : '') +
      repeat(n + 1, (i) => line(150, cy, ...point((i * d) / n), gray, 0.9)) +
      (mag && d === 180 ? line(150, cy, ...point(th + 180, R - 6), red, 1.2, '4 3') : '') +
      (mag ? arrow(150, cy, ...point(th, R - 6), red, 2.4) : '') +
      dotAt(150, cy, 2.5, ink) +
      txt(150, cy + R + 13, '0° (x↓)', gray, 11.5) +
      txt(150 + R + 24, cy, '90° (y→)', gray, 11.5) +
      txt(150, cy - R - 12, '180°', gray, 11.5) +
      txt(150 - R - 20, cy, d === 360 ? '270°' : '折回', gray, 11) +
      `</g>`,
    300,
    190,
  );
}

const hogDemoSteps = [
  '',
  '第 1/9 步：高亮中心像素（灰度 20）',
  '第 2/9 步：上下相邻像素求差得纵向梯度 Gₓ',
  '第 3/9 步：左右相邻像素求差得横向梯度 Gᵧ',
  '第 4/9 步：合成红色梯度箭头与幅值 m',
  '第 5/9 步：方向罗盘定位目标扇区（三层角度）',
  '第 6/9 步：Cell 1 第 1 票落入目标桶（+m）',
  '第 7/9 步：Cell 1 第 2 票（48°, m=30）继续累加',
  '第 8/9 步：将 Cell 1 并入 2×2 Block 做 L2 归一化',
  '第 9/9 步：拼接全部重叠 Block 形成最终特征向量',
];

function applyHogDemo(s, step) {
  s.demo = step;
  if (step >= 1 && step <= 5) s.stage = '0';
  else if (step === 6) {
    s.stage = '1';
    s.count = 1;
  } else if (step === 7) {
    s.stage = '1';
    s.count = 2;
  } else if (step === 8) {
    s.stage = '2';
  } else if (step === 9) {
    s.stage = '3';
    s.progress = 100;
  }
}

lesson('5-2', 'HOG 梯度方向直方图', {
  stars: 3,
  kind: 'flow',
  hideDisabled: true,
  shared: true,
  calcOpen: true,
  hint: '点击顶部全景图任意环节，或按下方「播放 / 下一步」按 9 个教学微步贯通同一份数据',
  why: '行人穿着不同颜色的衣服、处于不同光照下，但人体轮廓边缘的方向分布相对稳定。HOG（梯度方向直方图）按嵌套网格统计局部梯度方向分布，用轮廓方向特征代替像素颜色描述物体形状，是经典行人检测的核心算子。',
  principle: [
    'HOG 按<b>「检测窗口 Win → 块 Block → 单元格 Cell → 像素」</b>四级结构逐层组装特征向量（以 128 × 64 标准窗口为例）：',
    {
      ol: [
        '<b>计算像素梯度（幅值 m 与方向 θ）</b>：用一阶中心差分算出 Gₓ（下减上）与 Gᵧ（右减左），得幅值 m = √(Gₓ² + Gᵧ²) 与方向角；无符号模式把 0°～360° 折叠到 0°～180°，将相差 180° 的正反明暗边界归为同一方向。',
        '<b>在 8×8 像素 Cell 内按幅值加权投票</b>：将方向均分为 9 个区间（每区间 20°）。<b>方向决定投给哪个桶，幅值决定投多少票</b>（强边缘权重高，平坦区幅值为 0 不投票），汇总成 9 维直方图。',
        '<b>2×2 个 Cell 组成 Block 并做 L2 归一化</b>：把 4 个 Cell 的直方图拼成 36 维向量，除以自身 L2 范数，减弱局部光照与对比度成倍变化带来的幅值漂移；相邻 Block 步长 8 像素（重叠一半 Cell）。',
        '<b>滑动拼接成最终 3780 维特征向量</b>：128×64 窗口内纵向可放 (128−16)/8 + 1 = <b>15</b> 块，横向可放 (64−16)/8 + 1 = <b>7</b> 块，共 15 × 7 = <b>105</b> 块，串联得 105 × 4 × 9 = <b>3780 维</b>特征送入分类器。',
      ],
    },
  ],
  overview: hogOverviewSvg,
  onStage: (s, id) => {
    s.demo = 0;
    s.stage = id;
  },
  play: (s, d) => {
    let next = ((s.demo || 0) + d + 9) % 9;
    applyHogDemo(s, next === 0 ? 9 : next);
  },
  delay: 1650,
  playStatus: (s) => (s.demo ? hogDemoSteps[s.demo] : '点击「播放 / 下一步」可按 9 步自动演示同一像素贯穿全流程'),
  guide:
    '前 4 个阶段使用<b>完全同一份数据</b>首尾相连：阶段 1 的中心像素就是阶段 2 中 Cell 1 的第 1 票，阶段 2 算出的完整 Cell 1 直方图直接拼入阶段 3 的 2×2 Block（36 维或 48 维）做真实 L2 归一化，再拼入阶段 4 的完整特征向量——红色柱子全程追踪该像素所在方向桶的数值变化。',
  presets: [
    { label: '单像素梯度（53.13°, m=50）', state: { stage: '0', demo: 0, bottom: 50, right: 50, deg: '180', bins: '9', win: '128 × 64', stride: '8' } },
    { label: '负分量三层角度（30, −10）', state: { stage: '0', demo: 0, bottom: 50, right: 0, deg: '180', bins: '9', win: '128 × 64', stride: '8' } },
    { label: 'Cell 投票（前两票累加至 80）', state: { stage: '1', demo: 0, bottom: 50, right: 50, count: 2, deg: '180', bins: '9', win: '128 × 64', stride: '8' } },
    { label: 'Block 36 维真实 L2 归一化', state: { stage: '2', demo: 0, bottom: 50, right: 50, blockJ: 1, gain: 2, bins: '9', win: '128 × 64', stride: '8' } },
    { label: '256×128 / 12 桶（22320 维）', state: { stage: '3', demo: 0, win: '256 × 128', stride: '8', bins: '12', progress: 100 } },
    { label: '实景人像拖动 Block 投票', state: { stage: 'real', demo: 0, bins: '9', deg: '180', contrast: 1, light: 0, norm: '开启' } },
  ],
  controls: [
    range('bottom', '下方像素灰度', 0, 100, 50),
    range('right', '右侧像素灰度', 0, 100, 50),
    choice('deg', '方向范围', '180|360'),
    choice('bins', '方向桶数', '9|12'),
    range('count', 'Cell 已投票像素', 0, 64, 2),
    range('blockJ', 'Block 位置序号', 1, 105, 1),
    range('gain', '对比度倍数', 0.5, 3, 2, 0.5),
    choice('win', '检测窗高×宽', '128 × 64|256 × 128'),
    choice('stride', 'Block 步长(px)', '8|16'),
    range('progress', '拼接进度', 0, 100, 100, 1, '%'),
    range('contrast', '实图对比度', 0.2, 2, 1, 0.1),
    range('light', '实图亮度偏移', -50, 50, 0),
    choice('norm', 'Block L2 归一化', '开启|关闭'),
  ],
  init: { stage: '0', demo: 0, bx: 5, by: 3, px: 91 },
  change: (s, k) => {
    if (k !== '__preset') s.demo = 0;
  },
  disabled: (s, k) => {
    const allowed = {
      '0': ['bottom', 'right', 'deg', 'bins'],
      '1': ['count', 'bottom', 'right', 'deg', 'bins'],
      '2': ['blockJ', 'gain', 'bins', 'bottom', 'right', 'deg'],
      '3': ['win', 'stride', 'bins', 'progress'],
      real: ['deg', 'bins', 'contrast', 'light', 'norm'],
    }[s.stage];
    return !allowed.includes(k);
  },
  hit: {
    move: (s, x, y) => {
      s.demo = 0;
      s.by = round(x * 6);
      s.bx = round(y * 14);
    },
    px: (s, x, y) => {
      s.demo = 0;
      s.px = floor(y * 15.999) * 16 + floor(x * 15.999);
    },
  },
  params: [
    { key: 'bottom', name: '下方 / 右侧灰度', meaning: '决定中心像素的纵向梯度 Gₓ = 下−20 与横向梯度 Gᵧ = 右−10', effect: '同步改变阶段 1 梯度矢量、阶段 2 的 Cell 1 投票与阶段 3 的 36 维块归一化结果', watch: '阶段 1 红色箭头、阶段 2 红柱与阶段 3 红柱的联动数值' },
    { key: 'deg', name: '方向范围（180°/360°）', meaning: '180° 无符号合并相反明暗边界，360° 有符号区分明暗方向', effect: '同样 9 桶时，180° 每桶宽 20°，360° 每桶宽 40°', watch: '罗盘扇区宽度与三层角度分解表' },
    { key: 'count', name: 'Cell 已投票像素', meaning: '逐步将 8×8 Cell 里的 64 个像素投入方向直方图', effect: '可观察前两个方向相近的像素如何先后向同一方向桶累加幅值', watch: '8×8 网格红框、罗盘扇区与直方图红柱' },
    { key: 'gain', name: '对比度倍数', meaning: '将当前 Block 内所有像素梯度同步放大或缩小若干倍', effect: '归一化前所有柱高成倍变化，除以 ‖v‖₂ 后全部 36/48 维分量严格保持不变', watch: '阶段 3 中间柱图与右侧归一化柱图对比' },
    { key: 'norm', name: 'Block L2 归一化', meaning: '把 Block 内 4 个 Cell 拼成的向量除以自身 L2 范数', effect: '开启后改变实图对比度，直方图形状保持稳定', watch: '实图验证模式下直方图纵轴高度变化' },
  ],
  draw: (s) => {
    let p = hogPipe(s),
      { gx, gy, ang, d, n, w, th, bin } = p;
    rt(s).hog = p;

    if (s.stage === '0') {
      let px = 136 + gy * 0.92,
        py = 76 + gx * 0.92,
        dm = s.demo || 0;
      let cellMark = (i) => {
        if (dm === 1) return i === 4 ? lemon : false;
        if (dm === 2) return i === 1 || i === 7 ? true : i === 4 ? '#f1f5f9' : false;
        if (dm === 3) return i === 3 || i === 5 ? lemon : i === 4 ? '#f1f5f9' : false;
        return i === 1 || i === 7 ? true : i === 3 || i === 5 ? lemon : false;
      };
      let showGx = dm === 0 || dm >= 2,
        showGy = dm === 0 || dm >= 3,
        showVec = dm === 0 || dm >= 4,
        dimCompass = dm >= 1 && dm <= 4;
      return (
        row(
          panel(
            '3×3 局部像素（蓝算 Gₓ，黄算 Gᵧ）',
            matrix([10, 20, 30, 10, 20, s.right, 10, s.bottom, 60], 3, 62, 8, 56, cellMark) +
              (dm === 1 ? box(118, 64, 56, 56, 'none', red, 2) : ''),
            300,
            190,
          ),
          panel(
            '梯度合成向量（x↓ 行轴，y→ 列轴）',
            arrow(136, 8, 136, 158, gray) +
              arrow(40, 72, 272, 72, gray) +
              txt(152, 154, 'x↓', gray, 12) +
              txt(278, 60, 'y→', gray, 12) +
              (showGx ? line(136, 72, 136, py - 4, blue, 3) : '') +
              (showGy ? line(136, py - 4, px, py - 4, amber, 3) : '') +
              (showVec && ang.mag ? arrow(136, 72, px, py - 4, red, 2.5) : '') +
              dotAt(136, 72, 3.2, ink) +
              txt(150, 179, showVec ? `幅值 m = ${fix(ang.mag)}` : showGy ? `Gₓ=${gx}, Gᵧ=${gy}` : showGx ? `Gₓ = ${s.bottom} − 20 = ${gx}` : '中心像素 = 20', red, 12.5, 'middle', mono),
            300,
            190,
          ),
          hogCompassSvg(ang, d, n, ang.mag, dimCompass),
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
      let { cellPixels, cellCur, curBin, curMag, curAng } = p,
        curAObj = { raw: curAng, deg360: curAng, deg180: curAng % 180 };
      return (
        row(
          panel(
            `Cell 1（8×8 像素，已投 ${s.count}/64 票）`,
            repeat(64, (i) => {
              let x = 76 + (i % 8) * 21,
                y = 14 + floor(i / 8) * 21,
                r = (cellPixels[i][0] * PI) / 180;
              return (
                box(x - 10.5, y - 10.5, 21, 21, i < s.count ? pale : white, i === s.count - 1 ? red : grid, i === s.count - 1 ? 1.8 : 1) +
                (cellPixels[i][1]
                  ? arrow(x - 6 * sin(r), y - 6 * cos(r), x + 6 * sin(r), y + 6 * cos(r), i < s.count ? blue : grid, 1.1, 3)
                  : '')
              );
            }),
            300,
            190,
          ),
          hogCompassSvg(curAObj, d, n, curMag),
          panel(
            `Cell 1 的 ${n} 维方向直方图（红柱=当前落桶）`,
            plot([[cellCur, blue]], { bars: true, pick: curMag ? curBin : -1, h: 186, hig: max(90, ...cellCur), ticks: seq(n) }),
            300,
            190,
          ),
        ) +
        note(
          s.count ? `第 ${s.count} 像素：方向 ${fix(curAng)}° → 落入桶 <b>${curBin}</b>` : '尚未投票（拖动「Cell 已投票像素」观察累加）',
          curMag ? `桶 ${curBin}：${fix(cellCur[curBin] - curMag)} + <b>${fix(curMag)}</b> = <b>${fix(cellCur[curBin])}</b>` : '零梯度不投票',
          `完整 64 像素后 Cell 1 桶 ${bin} 合计 = <b>${fix(p.cellFull[bin])}</b>（将直接送入阶段 3）`,
        )
      );
    }

    if (s.stage === '2') {
      let i = s.blockJ - 1,
        g = s.gain,
        blockBox = (k, c) => box(104 + (k % 7) * 11, 3 + floor(k / 7) * 11, 22, 22, 'none', c, 2);
      let cellColor = (idx) => (idx === bin ? red : idx < n ? blue : idx < 2 * n ? '#64748b' : idx < 3 * n ? '#94a3b8' : '#cbd5e1');
      let unitColor = (idx) => (idx === bin ? red : idx < n ? green : idx < 2 * n ? '#64748b' : idx < 3 * n ? '#94a3b8' : '#cbd5e1');
      let maxBefore = max(120, ...p.rawBlock) * 3;
      return (
        row(
          panel(
            `Block #${s.blockJ} 位置（蓝）与 Cell 1 来源`,
            gridAt(104, 3, 8, 16, 11) + (i ? blockBox(i - 1, amber) : '') + blockBox(i, blue) + txt(150, 184, `含阶段 2 的 Cell 1 + 其余 3 个 Cell`, blue, 11),
            300,
            192,
          ),
          panel(
            `归一化前 ${p.u} 维向量（对比度 ×${g}）`,
            plot([[p.scaledBlock, blue]], {
              bars: true,
              h: 186,
              hig: maxBefore,
              barColor: cellColor,
              ticks: [[0, 'C1'], [n, 'C2'], [2 * n, 'C3'], [3 * n, 'C4']],
              vlines: [[n - 0.5, grid, '', '2 2'], [2 * n - 0.5, grid, '', '2 2'], [3 * n - 0.5, grid, '', '2 2']],
            }) + pillTxt(284, 18, `红柱=C1桶${bin}: ${fix(p.scaledBlock[bin], 1)}`, red, 10.5, 'end', mono),
            300,
            192,
          ),
          panel(
            `L2 归一化后 ${p.u} 维向量（v / ‖v‖₂ 恒定）`,
            plot([[p.unitBlock, green]], {
              bars: true,
              h: 186,
              hig: max(0.55, ...p.unitBlock) * 1.12,
              barColor: unitColor,
              ticks: [[0, 'C1'], [n, 'C2'], [2 * n, 'C3'], [3 * n, 'C4']],
              vlines: [[n - 0.5, grid, '', '2 2'], [2 * n - 0.5, grid, '', '2 2'], [3 * n - 0.5, grid, '', '2 2']],
            }) + pillTxt(284, 18, `红柱恒为 ${fix(p.unitBlock[bin], 3)}`, red, 10.5, 'end', mono),
            300,
            192,
          ),
        ) +
        note(
          `Cell 1 桶 ${bin} 原始值 <b>${fix(p.rawBlock[bin], 1)}</b> → ×${g} 后 <b>${fix(p.scaledBlock[bin], 1)}</b>`,
          `${p.u} 维 L2 范数 ‖v‖₂ = <b>${fix(p.normScaled, 1)}</b>`,
          `归一化后该分量恒为 <span style="color:${green}"><b>${fix(p.unitBlock[bin], 4)}</b></span>（与对比度倍数无关）`,
        )
      );
    }

    if (s.stage === '3') {
      let doneN = floor((p.blocks * s.progress) / 100);
      return (
        row(
          panel(
            `滑窗网格：纵向 ${p.rows} × 横向 ${p.cols} = ${p.blocks} 块`,
            repeat(p.blocks, (i) =>
              box(
                150 + (((i % p.cols) - p.cols / 2) * 156) / p.rows,
                10 + (floor(i / p.cols) * 156) / p.rows,
                156 / p.rows,
                156 / p.rows,
                i === 0 ? red : i < doneN ? blue : white,
                grid,
                0.6,
              ),
            ) + txt(150, 176, '红格 = 上阶段归一化后的第 1 块', red, 10.5),
            300,
            188,
          ),
          panel(
            '串联拼接为整幅窗口的特征向量',
            box(16, 62, 268, 28, white, grid) +
              box(16, 62, (268 * doneN) / p.blocks, 28, blue) +
              (doneN > 0 ? box(16, 62, max(6, 268 / p.blocks), 28, red) : '') +
              txt(150, 36, `已拼接 ${doneN} / ${p.blocks} 块（红段=第 1 块 ${p.u} 维）`, ink, 12.5) +
              txt(150, 118, `${doneN * p.u} / ${p.totalDim} 维`, blue, 16, 'middle', mono) +
              txt(150, 146, `${p.rows} × ${p.cols} × 4 × ${p.n} = ${p.totalDim} 维`, gray, 12, 'middle', mono) +
              txt(150, 170, `其中第 ${bin + 1} 维数值来自阶段 3：${fix(p.unitBlock[bin], 4)}`, red, 11, 'middle', mono),
            300,
            188,
          ),
        ) +
        note(
          `纵向 (${p.hWin}−16)÷${p.stride}+1 = <b>${p.rows}</b>`,
          `横向 (${p.wWin}−16)÷${p.stride}+1 = <b>${p.cols}</b>`,
          `总特征维度 = <b>${p.totalDim} 维</b>`,
          `追踪分量 v[${bin}] = <b>${fix(p.unitBlock[bin], 4)}</b>`,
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
      pxObj = cells[s.px],
      den = s.norm === '开启' ? sqrt(dot(votes, votes) + 1e-8) : 1,
      histV = votes.slice(pxObj.cell * n, pxObj.cell * n + n).map((v) => v / den);
    rt(s).hog.real = { p: pxObj, den, rawBin: votes[pxObj.cell * n + pxObj.bin], normBin: histV[pxObj.bin] };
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
          box(16 + 112 * (pxObj.cell % 2), 6 + 112 * (pxObj.cell >> 1), 112, 112, pale) +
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
          plot([[histV, blue]], { pick: pxObj.aa.mag ? pxObj.bin : -1, bars: true, h: 230, ticks: seq(n), x: 48 }),
          300,
          236,
        ),
      ) +
      note(
        `Gₓ=${fix(pxObj.gx)}，Gᵧ=${fix(pxObj.gy)}`,
        pxObj.aa.mag ? `原始 ${fix(pxObj.aa.raw)}° → ${d}° 方向 ${fix(pxObj.angle, 1)}° → 桶 <b>${pxObj.bin}</b> (+${fix(pxObj.aa.mag)})` : '零梯度，不投票',
        `15 × 7 × 4 × ${n} = <b>${420 * n} 维</b>`,
      )
    );
  },
  narrate: (s) => {
    let p = rt(s).hog,
      { gx, gy, ang, d, n, w, th, bin } = p;
    if (s.demo === 1)
      return `<b>自动演示（1/9）：</b>选定待计算像素（中心灰度 20），下一步将用它上下、左右四个直接邻居求一阶中心差分梯度。`;
    if (s.demo === 2)
      return `<b>自动演示（2/9）：</b>高亮上下两个邻居像素，计算行方向梯度 Gₓ = 下(${s.bottom}) − 上(20) = <b>${gx}</b>，中图绘出蓝色纵向分量。`;
    if (s.demo === 3)
      return `<b>自动演示（3/9）：</b>高亮左右两个邻居像素，计算列方向梯度 Gᵧ = 右(${s.right}) − 左(10) = <b>${gy}</b>，中图绘出橙色横向分量。`;
    if (s.demo === 4)
      return `<b>自动演示（4/9）：</b>由 Gₓ=${gx} 与 Gᵧ=${gy} 合成红色梯度矢量，计算梯度幅值 m = √((${gx})²+(${gy})²) = <b>${fix(ang.mag)}</b>，它将作为投票权重。`;
    if (s.demo === 5)
      return `<b>自动演示（5/9）：</b>右侧罗盘展示三层角度分解：原始 atan2=${fix(ang.raw)}° → 360° 有符号=${fix(ang.deg360)}° → 180° 无符号=${fix(ang.deg180)}°；当前落入蓝色高亮扇区 <b>桶 ${bin}</b>。`;
    if (s.stage === '0') {
      if (!ang.mag) return `当前 Gₓ = 0、Gᵧ = 0，该像素周围灰度平坦，幅值为 0，不会给任何方向桶投票。`;
      return `三层角度对应关系：原始梯度角 <b>atan2(${gy}, ${gx}) = ${fix(ang.raw)}°</b> → 转为 0°～360° 有符号角为 <b>${fix(ang.deg360)}°</b> → 对 180° 取余得无符号角 <b>${fix(ang.deg180)}°</b>。当前按 ${d}° 分 ${n} 桶（每桶宽 ${w}°），该像素方向 ${fix(th)}° 落入 <b>桶 ${bin} [${bin * w}°, ${(bin + 1) * w}°)</b>，投票权重为其幅值 <b>${fix(ang.mag)}</b>。`;
    }
    if (s.stage === '1') {
      if (!s.count) return `Cell 1 内 64 个像素尚未投票，所有柱高均为 0。拖动「Cell 已投票像素」可逐步观察各像素如何按方向落桶并累加幅值。`;
      return `<b>方向决定投给哪个桶，幅值决定增加多少高度。</b> 当前第 ${s.count} 像素方向 ${fix(p.curAng)}° 落入桶 <b>${p.curBin}</b>，向该桶累加幅值 <b>${fix(p.curMag)}</b>（该桶现为 ${fix(p.cellCur[p.curBin])}）。第 1 像素（阶段 1 算例，${fix(th)}°, m=${fix(ang.mag)}）与第 2 像素（48°, m=30）${floor(48 / w) === bin ? `方向相近，共同落入桶 ${bin}，累加至 <b>${fix(ang.mag + 30)}</b>` : '分别落入不同方向桶'}；全部 64 像素投完后 Cell 1 桶 ${bin} 合计 <b>${fix(p.cellFull[bin])}</b>，直接传入阶段 3。`;
    }
    if (s.stage === '2')
      return `<b>同源数据延续：</b>将阶段 2 得到的完整 Cell 1（${n} 维，含追踪桶 ${bin} = ${fix(p.rawBlock[bin], 1)}）与另外 3 个 Cell 拼接为 <b>${p.u} 维 Block 向量</b>。当画面对比度乘以 <b>${s.gain}×</b> 时，中图所有柱高同比例放大（红柱变为 ${fix(p.scaledBlock[bin], 1)}），向量 L2 范数同步放大为 ‖v‖₂ = ${fix(p.normScaled, 1)}；逐项相除后，右图所有 ${p.u} 个分量严格保持不变（红柱恒为 <span class="ok">${fix(p.unitBlock[bin], 4)}</span>），从而有效抑制局部对比度与线性光照缩放的影响。`;
    if (s.stage === '3')
      return `在 ${p.hWin}×${p.wWin} 检测窗口中，16×16 Block 按步长 ${p.stride} 滑动：纵向可放 (${p.hWin}−16)÷${p.stride}+1 = <b>${p.rows}</b> 次，横向可放 (${p.wWin}−16)÷${p.stride}+1 = <b>${p.cols}</b> 次，共 <b>${p.blocks}</b> 块；每块贡献 ${p.u} 维，串联得最终 <b>${p.totalDim} 维</b>特征向量（其中第 1 块的第 ${bin + 1} 维即阶段 3 追踪值 <b>${fix(p.unitBlock[bin], 4)}</b>）。顶部全景图中的维数已同步更新。`;
    let { p: pxObj, den, rawBin, normBin } = p.real;
    return `在真实人像中，当前像素梯度幅值为 <b>${fix(pxObj.aa.mag)}</b>，${pxObj.aa.mag ? `向桶 ${pxObj.bin} 投出一票（该桶原始总票 ${fix(rawBin)}${s.norm === '开启' ? ` ÷ 块 L2 范数 ${fix(den, 1)} = <b>${fix(normBin, 3)}</b>` : '，未做 L2 归一化'}）。` : '幅值为 0，不投票。'}调节「实图对比度」可对比开启与关闭 L2 归一化时直方图纵轴的稳定性。`;
  },
  calcDetail: (s) => {
    let p = rt(s).hog,
      { gx, gy, ang, d, n, w, bin } = p;
    if (s.stage === 'real' && p.real) {
      let pxObj = p.real.p;
      gx = fix(pxObj.gx);
      gy = fix(pxObj.gy);
      ang = pxObj.aa;
      bin = pxObj.bin;
    }
    if (s.stage === '2')
      return `<div class="calc">阶段 2 → 阶段 3 数据延续：Cell 1 原始 ${n} 维直方图 = [${p.cellFull.map((v) => fix(v, 1)).join(', ')}]（红柱桶 ${bin} = ${fix(p.rawBlock[bin], 1)}，含阶段 1 像素贡献 +${fix(ang.mag, 1)}）</div>
      <div class="calc">拼接其余 3 个 Cell 成 ${p.u} 维向量，乘以对比度 ${s.gain}× 后：桶 ${bin} = ${fix(p.scaledBlock[bin], 1)}，范数 ‖v‖₂ = ${fix(p.normScaled, 2)} → 归一化结果 = ${fix(p.scaledBlock[bin], 1)} ÷ ${fix(p.normScaled, 2)} = <b>${fix(p.unitBlock[bin], 4)}</b></div>
      <div class="calc" style="color:${gray};font-weight:400">二维直觉小例：向量 (3, 4) 放大 ${s.gain} 倍得 (${fix(3 * s.gain)}, ${fix(4 * s.gain)})，除以模长 ${fix(5 * s.gain)} 仍恒为 (0.6, 0.8)。</div>`;
    if (s.stage === '3')
      return `<div class="calc">全向量维度：纵向 (${p.hWin}−16)÷${p.stride}+1 = ${p.rows} 块，横向 (${p.wWin}−16)÷${p.stride}+1 = ${p.cols} 块 → 共 ${p.blocks} 块 × 4 Cell × ${p.n} 桶 = <b>${p.totalDim} 维</b>（第 1 块追踪分量 v[${bin}] = <b>${fix(p.unitBlock[bin], 4)}</b>）。</div>`;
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
    rt(s).haar = { pos, neg, diff: pos - neg };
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
    let { pos, neg, diff } = rt(s).haar;
    return `当前「${s.type}」模板落在 (${s.x}, ${s.y})：白区像素和 ${pos}、黑区像素和 ${neg}，差值为 <b>${diff > 0 ? '+' + diff : diff}</b>。${abs(diff) > 6000 ? `<span class="ok">响应显著：</span>说明该区域存在与模板形状相符的明暗反差。` : '当前区域白黑两块平均亮度接近，特征响应较弱；可将模板拖到眼睛与脸颊交界处对比。'}`;
  },
  formula: tex`R=\sum_{(x,y)\in W}f(x,y)-\sum_{(x,y)\in B}f(x,y)`,
  symbols: 'W 为模板白色矩形区域（权值 +1），B 为黑色矩形区域（权值 −1），差值 R 即 Haar 特征值。',
  pitfalls: ['<b>局限性</b>：矩形模板只对水平、垂直、对角等简单走向敏感，面对任意角度倾斜或复杂遮挡时表达能力远弱于 HOG 和 CNN。'],
});
