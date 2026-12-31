'use strict';

// =========================================================================
// 5.1 局部二值模式 LBP 与 LTP
// =========================================================================
const baseLBP = [5, 9, 1, 4, 4, 6, 7, 2, 3];
function editCell(s, x, y) {
  s.i = floor(y * 2.999) * 3 + floor(x * 2.999);
  s.val = s.a[s.i];
}

lesson('5-1', '局部二值模式 LBP 与 LTP', {
  stars: 3,
  kind: 'compute',
  calcOpen: true,
  hint: '点选左图任意像素并修改灰度，观察顺时针编码变化',
  why: 'LBP 用邻点与中心像素的相对大小刻画局部纹理，对整体单调光照变化保持不变。',
  principle: [
    'LBP 常用于人脸与纹理识别。提取过程把图像均匀分成 n 个局部块，在每个块内对各像素做 3 × 3 邻域编码并统计 256 维直方图，最后将各块直方图串联成 256n 维特征向量。',
    {
      ol: [
        '以中心像素灰度为阈值，周围 8 个邻点大于或等于中心记 1，小于中心记 0。',
        '从左上角起按顺时针读取 8 位二进制数，高位权值 128、低位权值 1，转为十进制数（0～255）。',
        '将 8 位编码循环移位并取最小十进制数可获得旋转不变性；LTP 引入容差半宽 t，把中心 ±t 内的微小起伏记为 0，再拆成正、负两套二值码以增强抗噪性，维数变为 2 × n × 256。',
      ],
    },
  ],
  guide: '将与中心相等的左邻点从 4 调成 3，观察对应位由 1 翻为 0；再切到 LTP 观察容差区间对微弱起伏的抑制作用。',
  presets: [
    { label: '课件例题（211）', state: { a: baseLBP.slice(), mode: 'LBP', t: 2, rot: 0, num: 42, j: 7, i: 3, val: 4 } },
    { label: '左邻点 4 改 3', state: { a: [5, 9, 1, 3, 4, 6, 7, 2, 3], mode: 'LBP', t: 2, rot: 0, num: 42, j: 7, i: 3, val: 3 } },
    { label: 'LTP 容差抗噪', state: { a: [4, 3, 5, 3, 4, 5, 4, 5, 3], mode: 'LTP', t: 1, rot: 0, num: 42, j: 0, i: 4, val: 4 } },
    { label: '旋转起点偏移', state: { a: baseLBP.slice(), mode: 'LBP', t: 2, rot: 2, num: 42, j: 0, i: 3, val: 4 } },
  ],
  controls: [
    range('val', '选中格灰度', 0, 15, 4),
    choice('mode', '编码模式', 'LBP|LTP'),
    range('t', 'LTP 容差半宽 t', 0, 4, 2),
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
    {
      key: 'val',
      name: '选中格灰度',
      meaning: '修改左图蓝框格的灰度（改中心会影响全部 8 位）',
      effect: '数值跨过中心灰度时翻转对应比特位',
      watch: '中图圆点数值与右图位权展开',
    },
    {
      key: 'mode',
      name: '编码模式',
      meaning: '选择经典二值 LBP 或带容差区间的三值 LTP',
      effect: 'LTP 将接近中心的差值记为 0，并拆分为正负两套二值码',
      watch: '中图符号与右图正负模式',
    },
    {
      key: 't',
      name: '容差半宽 t',
      meaning: 'LTP 判定“与中心相近”的波动范围',
      effect: '增大后更多微小起伏归 0，抗噪增强但细节减弱',
      watch: '中图归零圆点数',
    },
    {
      key: 'rot',
      name: '起点偏移',
      meaning: '模拟图像旋转后顺时针起始读点的移动',
      effect: '原始编码随起点改变，但 8 种移位的最小码不变',
      watch: '中图橙色起点与底部最小码',
    },
    {
      key: 'num',
      name: '图像分块数 n',
      meaning: '将整幅图切分出的局部子块数量',
      effect: 'LBP 总维数为 256n，LTP 为 512n',
      watch: '底部总特征维数',
    },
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
            txt(125, 204, `中心灰度 = ${a[4]}（${lt ? `容差 [${a[4] - s.t}, ${a[4] + s.t}] 记 0` : '≥ 中心记 1'}）`, gray, 11.5) +
            zone('edit', 38, 16, 168, 168, 'pointer'),
          250,
          220,
        ),
        panel(
          '顺时针读取（橙色为起点高位）',
          repeat(8, (i) => {
            let [x, y] = pos(i),
              [u, v] = pos((i + 1) % 8),
              order = (i - s.rot + 8) % 8,
              [lx, ly] = [125 + 95 * sin(((i - 1) * PI) / 4), 109 - 95 * cos(((i - 1) * PI) / 4)];
            return (
              arrow(x + (u - x) * 0.34, y + (v - y) * 0.34, x + (u - x) * 0.66, y + (v - y) * 0.66, gray) +
              dotAt(x, y, 15, i === b ? pale : white, i === b ? blue : order === 0 ? amber : grid, order === 0 || i === b ? 2 : 1.5) +
              txt(x, y, m[ring[i]], m[ring[i]] < 0 ? red : i === b ? blue : ink, 15) +
              txt(
                lx,
                ly,
                order === 0 ? '起点' : order + 1,
                order === 0 ? amber : gray,
                order === 0 ? 11 : 10.5,
                'middle',
                order === 0 ? sans : mono,
              )
            );
          }) +
            txt(125, 100, `中心 ${a[4]}`, ink, 14) +
            txt(125, 122, `第 ${s.j + 1} / 8 位`, blue, 13.5),
          250,
          220,
        ),
        panel(
          lt ? '拆分为正模式(+1)与负模式(−1)' : '8 位二进制转十进制',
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
      return `在 LTP 模式下，容差区间为 [${cVal - s.t}, ${cVal + s.t}]，区间内的邻点记为 0，不受微小起伏影响。拆成正模式 <b>${top.join('')}（${code}）</b>和负模式 <b>${bot.join('')}（${botCode}）</b>分别统计 256 维直方图，总维数为 ${s.num * 512}。`;
    return `第 ${s.j + 1} 位邻点灰度 ${kVal} ${kVal >= cVal ? '大于或等于' : '小于'}中心灰度 ${cVal}，记为 <b>${top[s.j]}</b>（位权 ${2 ** (7 - s.j)}）。8 位顺时针连成 <b>${top.join('')} = ${code}</b>。若 9 个像素同时加上同一常数，大小次序不变（灰度不变性）；8 种循环移位的最小编码为 <b>${minCode}</b>。`;
  },
  calcDetail: (s) => {
    let { top, code, lt, bot, botCode } = rt(s).lbp;
    if (lt)
      return `<div class="calc">正模式（> ${s.a[4] + s.t} 记 1）：${top.join('')} = <b>${code}</b>；负模式（< ${s.a[4] - s.t} 记 1）：${bot.join('')} = <b>${botCode}</b></div>`;
    let terms = top.map((b, i) => `${b}×${2 ** (7 - i)}`).join(' + ');
    return `<div class="calc">位权展开：${terms} = <b>${code}</b>（分 ${s.num} 块时总维数 = ${s.num} × 256 = <b>${s.num * 256}</b>）</div>`;
  },
  formula: tex`\mathrm{LBP}=\sum_{j=0}^{7} s(g_j-g_c)\,2^{7-j},\qquad s(x)=\begin{cases}1,&x\ge 0\\0,&x<0\end{cases}`,
  symbols: 'g_c 为中心像素灰度，gⱼ 为左上角起顺时针第 j 个邻点（j = 0…7），最高位权值 2⁷ = 128。',
  pitfalls: [
    'LBP 特征维数只由邻域点数（2⁸ = 256）和图像分块数 n 决定，与原图灰度级数（如 256 级或 16 级）无关。',
    '在灰度接近平坦的区域，±1 的微弱噪声就可能改变邻点与中心的大小关系，LTP 通过设置容差半宽 t 来缓解这一问题。',
  ],
  check: [
    '把一幅 8 位灰度图压成 4 位灰度图后分 36 块提取原始 LBP，特征维数会减半吗？',
    '不会。每个像素仍与 8 个邻点比较得到 2⁸ = 256 种编码，36 块的总维数依然是 36 × 256 = 9216 维。',
  ],
  related: ['5-2', '梯度方向直方图 HOG'],
});

// =========================================================================
// 5.2 梯度方向直方图 HOG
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

  let cellPixels = seq(64, (i) => (i === 0 ? [th, ang.mag] : i === 1 ? [48 % d, 30] : [(37 * i + 20) % d, 5 + (i % 13)]));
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
    // Keep a trace of each vote in the tracked bin, including its pixel number.
    votesInBin: cellPixels.flatMap(([theta, mag], i) => (mag && floor(theta / w) % n === bin ? [{ pixel: i + 1, mag }] : [])),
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
    { id: '1', tag: '阶段 2', title: 'Cell 投票', sub: `8×8 → ${p.n} 维` },
    { id: '2', tag: '阶段 3', title: 'Block 归一化', sub: `2×2 → ${p.u} 维 L2` },
    { id: '3', tag: '阶段 4', title: '拼接全向量', sub: `${p.blocks}×${p.u} = ${p.totalDim} 维` },
    { id: 'real', tag: '实图', title: '人像实图', sub: '拖动 Block 观察' },
  ];
  if (isNarrowScreen()) return mobileStepperHtml(nodes, s.stage);

  const card = (id, x, w, title, sub, graphic) => {
    let on = String(s.stage) === id;
    return `<g class="flownode${on ? ' active' : ''}" data-stage="${id}" role="button" tabindex="0" style="cursor:pointer">${box(x, 8, w, 96, on ? pale : white, on ? blue : '#b9c6d8', on ? 2 : 1.25, 4)}${graphic}${txt(x + w / 2, 76, title, on ? blue : ink, 12.5, 'middle', sans, 'font-weight="600"')}${txt(x + w / 2, 93, sub, on ? blue : gray, 10.5, 'middle', mono)}</g>`;
  };

  const g0 = (x) =>
    gridAt(x + 26, 18, 3, 3, 13) +
    box(x + 39, 31, 13, 13, lemon, blue, 1) +
    arrow(x + 86, 26, x + 114, 46, red, 2, 5) +
    txt(x + 102, 22, 'm, θ', red, 10, 'middle', mono);
  const g1 = (x) =>
    gridAt(x + 18, 20, 4, 4, 9) +
    arrow(x + 58, 38, x + 72, 38, gray, 1.2, 4) +
    [10, 18, 34, 15, 22].map((h, i) => box(x + 78 + i * 10, 56 - h, 7, h, i === 2 ? red : blue)).join('') +
    line(x + 76, 56, x + 128, 56, gray, 1);
  const g2 = (x) =>
    box(x + 22, 18, 19, 19, pale, blue, 1.4) +
    box(x + 41, 18, 19, 19, '#f1f5f9', gray, 1) +
    box(x + 22, 37, 19, 19, '#f1f5f9', gray, 1) +
    box(x + 41, 37, 19, 19, '#f1f5f9', gray, 1) +
    arrow(x + 64, 37, x + 80, 37, gray, 1.2, 4) +
    txt(x + 109, 31, 'v / ‖v‖₂', green, 11.5, 'middle', mono, 'font-weight="700"') +
    txt(x + 109, 48, `${p.u} 维`, gray, 10, 'middle', mono);
  const g3 = (x) =>
    gridAt(x + 22, 16, 4, 5, 8) +
    box(x + 22, 16, 16, 16, 'none', blue, 1.6) +
    arrow(x + 58, 36, x + 72, 36, gray, 1.2, 4) +
    box(x + 76, 28, 58, 16, white, blue, 1.2) +
    box(x + 76, 28, 16, 16, pale, blue, 1) +
    box(x + 81, 28, 4, 16, red) +
    txt(x + 105, 53, `${p.totalDim} 维`, blue, 10, 'middle', mono);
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
  return svg(820, 112, body, 'HOG 嵌套结构流程图');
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

function hogSum(p, count) {
  const votes = p.votesInBin.filter((v) => v.pixel <= count);
  const terms = votes.map((v) => fix(v.mag)).join(' + ') || '0';
  const value = count === 64 ? p.cellFull[p.bin] : p.cellCur[p.bin];
  return `桶 ${p.bin}（${p.bin * p.w}°～${(p.bin + 1) * p.w}°，不含上界）　${terms} = <b>${fix(value)}</b>`;
}

const hogDemoSteps = [
  '',
  '第 1/10 步：选定中心像素（灰度 20）',
  '第 2/10 步：上下相邻像素求差得纵向梯度 Gₓ',
  '第 3/10 步：左右相邻像素求差得横向梯度 Gᵧ',
  '第 4/10 步：合成红色梯度向量并求幅值 m',
  '第 5/10 步：按方向角在罗盘中确定所属扇区',
  '第 6/10 步：统计第一个像素的贡献',
  '第 7/10 步：第 2 个像素向 48° 所在的桶投 30',
  '第 8/10 步：完成 64 个像素的统计，再看第一票所在的桶',
  '第 9/10 步：将 Cell 1 并入 2×2 Block 做 L2 归一化',
  '第 10/10 步：串联全部重叠 Block 形成整窗特征向量',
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
    s.stage = '1';
    s.count = 64;
  } else if (step === 9) {
    s.stage = '2';
    s.count = 64;
    s.blockJ = 1;
  } else if (step === 10) {
    s.stage = '3';
    s.progress = 100;
  }
}

lesson('5-2', '梯度方向直方图 HOG', {
  stars: 3,
  kind: 'flow',
  hideDisabled: true,
  shared: true,
  calcOpen: true,
  hint: '点击流程框切换阶段，或用播放键逐步观察',
  why: '怎样用一组数字描述行人的轮廓？肩膀、躯干和腿部的边缘朝向不同。HOG 把图像分成小格，分别记录每个方向上的灰度变化有多强。',
  principle: [
    {
      ol: [
        '对每个像素用差分求行、列梯度 Gₓ 与 Gᵧ，算出梯度幅值 m 和方向角 θ。',
        '将方向范围均分为 N_bin 个区间（如 0°～180° 分 9 桶，或 0°～360° 分 12 桶）。在 8 × 8 像素的 Cell 内，按方向将幅值 m 累加到对应桶中。',
        '把 2 × 2 个相邻 Cell 拼成一个 16 × 16 像素的 Block（4 × N_bin 维），做 L2 归一化以削弱局部对比度和光照缩放的影响。',
        '以步长（通常 8 像素）滑遍整幅检测窗口，串联全部 Block 的向量。标准 128 × 64 窗口含 15 × 7 = 105 个 Block，9 桶时总计 105 × 4 × 9 = 3780 维。',
      ],
    },
    {
      note: '图中从 0 开始给方向桶编号。第一个像素的梯度由灰度差算出，其余像素和相邻单元格使用示例数据。选择“人像实图验证”可查看从照片计算的梯度和投票。',
    },
  ],
  overview: hogOverviewSvg,
  onStage: (s, id) => {
    s.demo = 0;
    s.stage = id;
  },
  play: (s, d) => {
    const current = s.demo || { 0: 0, 1: s.count === 64 ? 8 : s.count > 1 ? 7 : s.count === 1 ? 6 : 5, 2: 9, 3: 10, real: 0 }[s.stage];
    applyHogDemo(s, clamp(current + d, 1, 10));
  },
  finished: (s) => s.demo === 10 || (s.stage === '3' && !s.demo),
  restart: (s) => applyHogDemo(s, 1),
  delay: 2400,
  playStatus: (s) => (s.demo ? hogDemoSteps[s.demo] : '共 10 步，从单像素梯度到整窗特征'),
  guide:
    '按“下一步”跟踪第一个像素。默认示例中，桶 2 的前两票合计 80。看看其余 62 个像素中还有哪些投进同一桶。到 Block 时，把对比度调到 3 倍，比较归一化前后的红柱。',
  presets: [
    { label: '单像素梯度', state: { stage: '0', demo: 0, bottom: 50, right: 50, deg: '180', bins: '9', win: '128 × 64', stride: '8' } },
    { label: '负角度换算', state: { stage: '0', demo: 0, bottom: 50, right: 0, deg: '180', bins: '9', win: '128 × 64', stride: '8' } },
    {
      label: 'Cell 前两票',
      state: { stage: '1', demo: 0, bottom: 50, right: 50, count: 2, deg: '180', bins: '9', win: '128 × 64', stride: '8' },
    },
    { label: 'Cell 完整统计', state: { stage: '1', demo: 0, bottom: 50, right: 50, count: 64, deg: '180', bins: '9' } },
    {
      label: 'Block 归一化',
      state: { stage: '2', demo: 0, bottom: 50, right: 50, blockJ: 1, gain: 2, deg: '180', bins: '9', win: '128 × 64', stride: '8' },
    },
    { label: '256×128 / 12 桶', state: { stage: '3', demo: 0, win: '256 × 128', stride: '8', bins: '12', progress: 100 } },
    { label: '人像实图验证', state: { stage: 'real', demo: 0, bins: '9', deg: '180', contrast: 1, light: 0, norm: '开启' } },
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
      0: ['bottom', 'right', 'deg', 'bins'],
      1: ['count', 'bottom', 'right', 'deg', 'bins'],
      2: ['blockJ', 'gain', 'bins', 'bottom', 'right', 'deg'],
      3: ['win', 'stride', 'bins', 'progress'],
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
    {
      key: 'bottom',
      name: '下邻灰度',
      meaning: '行方向梯度 Gₓ = 下邻灰度 − 20',
      effect: '同时更新阶段 1 梯度、阶段 2 首票和阶段 3 首块数据',
      watch: '梯度箭头与各阶段红柱',
    },
    {
      key: 'right',
      name: '右邻灰度',
      meaning: '列方向梯度 Gᵧ = 右邻灰度 − 10',
      effect: '改变梯度方向角与幅值',
      watch: '橙色水平分量与罗盘指针',
    },
    {
      key: 'deg',
      name: '方向范围',
      meaning: '180° 无符号合并相反明暗边，360° 有符号区分明暗朝向',
      effect: '9 桶时每桶宽 20°（180°）或 40°（360°）',
      watch: '罗盘扇区与角度表',
    },
    {
      key: 'bins',
      name: '方向桶数',
      meaning: '将方向范围均分为 9 个或 12 个区间',
      effect: '桶数增加使每 Cell 维数与总维数按比例增大',
      watch: '直方图横轴与顶部总维数',
    },
    {
      key: 'count',
      name: 'Cell 已投票像素',
      meaning: '依次把 8×8 Cell 的 64 个像素投入直方图',
      effect: '观察同方向梯度如何向同一桶累加幅值',
      watch: '8×8 网格红框与直方图红柱',
    },
    {
      key: 'blockJ',
      name: 'Block 序号',
      meaning: '在检测窗网格中按行扫描的位置示意',
      effect: '移动左图蓝框位置，右侧固定追踪第 1 块数据',
      watch: '左图网格蓝框',
    },
    {
      key: 'gain',
      name: '对比度倍数',
      meaning: '将当前 Block 所有像素梯度整体缩放',
      effect: '归一化前柱高成倍变化，除以 ‖v‖₂ 后各分量保持不变',
      watch: '阶段 3 中右两幅柱图',
    },
    { key: 'win', name: '检测窗口', meaning: '整幅检测区域的高与宽', effect: '增大窗口可容纳更多重叠 Block', watch: '滑窗网格与总特征维数' },
    {
      key: 'stride',
      name: 'Block 步长',
      meaning: '相邻 Block 起点之间的像素间距',
      effect: '步长越大，窗口内块数越少',
      watch: '纵横块数与总维数',
    },
    {
      key: 'progress',
      name: '拼接进度',
      meaning: '已串联的 Block 占全部块数的比例',
      effect: '展示向量逐块拼接的过程',
      watch: '右图进度条与已拼接维数',
    },
    {
      key: 'contrast',
      name: '实图对比度',
      meaning: '示例图的对比度缩放倍数',
      effect: '未截断前梯度幅值同比例缩放',
      watch: '归一化开关下的柱高变化',
    },
    {
      key: 'light',
      name: '实图亮度偏移',
      meaning: '所有像素统一增减的灰度值',
      effect: '未截断时相邻差分不变，梯度不受影响',
      watch: '实图梯度箭头',
    },
    {
      key: 'norm',
      name: 'Block L2 归一化',
      meaning: '是否把块内 4 个 Cell 向量除以自身 L2 范数',
      effect: '开启后可抑制实图对比度缩放的影响',
      watch: '实图直方图纵轴高度',
    },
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
              txt(
                150,
                179,
                showVec
                  ? `幅值 m = ${fix(ang.mag)}`
                  : showGy
                    ? `Gₓ=${gx}, Gᵧ=${gy}`
                    : showGx
                      ? `Gₓ = ${s.bottom} − 20 = ${gx}`
                      : '中心像素 = 20',
                red,
                12.5,
                'middle',
                mono,
              ),
            300,
            190,
          ),
          hogCompassSvg(ang, d, n, ang.mag, dimCompass),
        ) +
        note(
          ...(showGx ? [`Gₓ = ${s.bottom} − 20 = ${gx}`] : ['选中中心像素']),
          ...(showGy ? [`Gᵧ = ${s.right} − 10 = ${gy}`] : []),
          ...(showVec ? [`幅值 m = <b>${fix(ang.mag)}</b>`] : []),
          ...(dimCompass
            ? []
            : ang.mag
              ? [`梯度角 ${fix(ang.raw)}°`, `${d}° 方向 ${fix(th)}°，落入 <b>桶 ${bin}</b>`]
              : ['梯度为零，方向未定义']),
        )
      );
    }

    if (s.stage === '1') {
      let { cellPixels, cellCur, curBin, curMag, curAng } = p,
        curAObj = { raw: curAng, deg360: curAng, deg180: curAng % 180 };
      const complete = s.count === 64;
      const tracked = new Set(p.votesInBin.map((v) => v.pixel));
      return (
        row(
          panel(
            `Cell 1（8×8 像素，已统计 ${s.count}/64）`,
            repeat(64, (i) => {
              let x = 76 + (i % 8) * 21,
                y = 14 + floor(i / 8) * 21,
                r = (cellPixels[i][0] * PI) / 180;
              const mark = complete ? tracked.has(i + 1) : i === s.count - 1;
              return (
                box(x - 10.5, y - 10.5, 21, 21, mark ? rose : i < s.count ? pale : white, mark ? red : grid, mark ? 1.8 : 1) +
                (cellPixels[i][1]
                  ? arrow(x - 6 * sin(r), y - 6 * cos(r), x + 6 * sin(r), y + 6 * cos(r), i < s.count ? blue : grid, 1.1, 3)
                  : '')
              );
            }),
            300,
            190,
          ),
          complete
            ? panel(
                `桶 ${bin} 的全部贡献`,
                txt(150, 16, '像素序号　＋ 梯度幅值', gray, 13) +
                  p.votesInBin
                    .slice(0, 10)
                    .map(({ pixel, mag }, i) => {
                      const x = i < 5 ? 6 : 154,
                        y = 33 + (i % 5) * 26;
                      return (
                        box(x, y, 138, 23, pixel <= 2 ? lemon : pale) +
                        txt(x + 34, y + 11, `#${pixel}`, ink, 13, 'middle', mono) +
                        txt(x + 96, y + 11, `+${fix(mag)}`, blue, 13, 'middle', mono)
                      );
                    })
                    .join('') +
                  txt(150, 176, `${p.votesInBin.length} 个像素，合计 ${fix(p.cellFull[bin])}`, red, 14),
                300,
                190,
              )
            : hogCompassSvg(curAObj, d, n, curMag),
          panel(
            `${n} 维直方图（红柱为${s.count === 64 ? '追踪的桶' : '当前落桶'}）`,
            plot([[cellCur, blue]], {
              bars: true,
              pick: s.count === 64 ? bin : curMag ? curBin : -1,
              h: 186,
              hig: max(90, ...p.cellFull) * 1.06,
              ticks: seq(n),
            }),
            300,
            190,
          ),
        ) +
        note(
          ...(complete
            ? [hogSum(p, 64)]
            : !s.count
              ? ['尚未投票']
              : !curMag
                ? ['梯度为零，跳过当前像素']
                : [
                    `第 ${s.count} 个像素，方向 ${fix(curAng)}°`,
                    `桶 ${curBin}：${fix(cellCur[curBin] - curMag)} + <b>${fix(curMag)}</b> = <b>${fix(cellCur[curBin])}</b>`,
                  ]),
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
            `滑窗位置示意 · 第 ${s.blockJ} 块`,
            gridAt(104, 3, 8, 16, 11) +
              (i ? blockBox(i - 1, amber) : '') +
              blockBox(i, blue) +
              txt(150, 184, `位置示意，右侧固定使用首块数据`, blue, 11),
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
              ticks: [
                [0, 'C1'],
                [n, 'C2'],
                [2 * n, 'C3'],
                [3 * n, 'C4'],
              ],
              vlines: [
                [n - 0.5, grid, '', '2 2'],
                [2 * n - 0.5, grid, '', '2 2'],
                [3 * n - 0.5, grid, '', '2 2'],
              ],
            }) + tagPill(284, 18, `C1 桶 ${bin}: ${fix(p.scaledBlock[bin], 1)}`, red, '#ffffffeb', '#fecaca', 10.5, 'end', mono),
            300,
            192,
          ),
          panel(
            `L2 归一化后 ${p.u} 维向量`,
            plot([[p.unitBlock, green]], {
              bars: true,
              h: 186,
              hig: max(0.55, ...p.unitBlock) * 1.12,
              barColor: unitColor,
              ticks: [
                [0, 'C1'],
                [n, 'C2'],
                [2 * n, 'C3'],
                [3 * n, 'C4'],
              ],
              vlines: [
                [n - 0.5, grid, '', '2 2'],
                [2 * n - 0.5, grid, '', '2 2'],
                [3 * n - 0.5, grid, '', '2 2'],
              ],
            }) + tagPill(284, 18, `归一化后 ${fix(p.unitBlock[bin], 3)}`, red, '#ffffffeb', '#fecaca', 10.5, 'end', mono),
            300,
            192,
          ),
        ) +
        note(
          `Cell 1 桶 ${bin}：原始 <b>${fix(p.rawBlock[bin], 1)}</b>，×${g} 后 <b>${fix(p.scaledBlock[bin], 1)}</b>`,
          `${p.u} 维 L2 范数 ‖v‖₂ = <b>${fix(p.normScaled, 1)}</b>`,
          `归一化后分量 <span style="color:${green}"><b>${fix(p.unitBlock[bin], 4)}</b></span>`,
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
            ) + txt(150, 176, '红格为上阶段归一化后的第 1 块', red, 10.5),
            300,
            188,
          ),
          panel(
            '串联拼接整幅窗口的特征向量',
            box(16, 62, 268, 28, white, grid) +
              box(16, 62, (268 * doneN) / p.blocks, 28, blue) +
              (doneN > 0 ? box(16, 62, max(6, 268 / p.blocks), 28, red) : '') +
              txt(150, 36, `已拼接 ${doneN} / ${p.blocks} 块（红段为第 1 块 ${p.u} 维）`, ink, 12.5) +
              txt(150, 118, `${doneN * p.u} / ${p.totalDim} 维`, blue, 16, 'middle', mono) +
              txt(150, 146, `${p.rows} × ${p.cols} × 4 × ${p.n} = ${p.totalDim} 维`, gray, 12, 'middle', mono) +
              txt(150, 170, `第 ${bin + 1} 维数值来自阶段 3：${fix(p.unitBlock[bin], 4)}`, red, 11, 'middle', mono),
            300,
            188,
          ),
        ) +
        note(
          `纵向 (${p.hWin}−16)÷${p.stride}+1 = <b>${p.rows}</b>`,
          `横向 (${p.wWin}−16)÷${p.stride}+1 = <b>${p.cols}</b>`,
          `总维数 = <b>${p.totalDim} 维</b>`,
          `追踪分量 v[${bin}] = <b>${fix(p.unitBlock[bin], 4)}</b>`,
        )
      );
    }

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
          '放大 Block（点选任意像素）',
          box(16 + 112 * (pxObj.cell % 2), 6 + 112 * (pxObj.cell >> 1), 112, 112, pale) +
            gridAt(16, 6, 2, 2, 112) +
            cells
              .map(({ gx: gxR, gy: gyR, aa }, i) => {
                let x = 23 + (i % 16) * 14,
                  y = 13 + floor(i / 16) * 14,
                  r = 5 / (aa.mag || 1);
                return (
                  (aa.mag ? arrow(x - gyR * r, y - gxR * r, x + gyR * r, y + gxR * r, i === s.px ? red : ink, 1, 3) : dotAt(x, y, 1, grid)) +
                  (i === s.px ? box(x - 7, y - 7, 14, 14, 'none', red, 1.8) : '')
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
        pxObj.aa.mag
          ? `原始 ${fix(pxObj.aa.raw)}°，${d}° 方向 ${fix(pxObj.angle, 1)}°，桶 <b>${pxObj.bin}</b> (+${fix(pxObj.aa.mag)})`
          : '零梯度，不投票',
        `15 × 7 × 4 × ${n} = <b>${420 * n} 维</b>`,
      )
    );
  },
  narrate: (s) => {
    let p = rt(s).hog,
      { gx, gy, ang, d, n, w, th, bin } = p;
    if (s.demo === 1) return `选定中心像素（灰度 20），下一步将用它上下、左右四个紧邻像素计算一阶中心差分。`;
    if (s.demo === 2) return `用上下两个邻点求差，得到行方向梯度 Gₓ = ${s.bottom} − 20 = <b>${gx}</b>（中图蓝线）。`;
    if (s.demo === 3) return `用左右两个邻点求差，得到列方向梯度 Gᵧ = ${s.right} − 10 = <b>${gy}</b>（中图橙线）。`;
    if (s.demo === 4) return `合成红色梯度矢量，算得幅值 m = √((${gx})² + (${gy})²) = <b>${fix(ang.mag)}</b>，用作后续方向直方图的投票权重。`;
    if (s.stage === '0') {
      if (!ang.mag) return '上下与左右灰度差均为 0，梯度幅值为 0、方向未定义，该像素不参与投票。';
      return `原始梯度角为 ${fix(ang.raw)}°，按 ${d}° 范围换算为 <b>${fix(th)}°</b>。每个区间宽 ${d}° ÷ ${n} = ${w}°，幅值 ${fix(ang.mag)} 累加到第 ${bin} 号桶 [${bin * w}°, ${(bin + 1) * w}°)。`;
    }
    if (s.stage === '1') {
      if (!s.count) return '尚未计入像素，各方向桶累计值均为 0。';
      if (s.count === 64) {
        const first = sum(p.votesInBin.filter((v) => v.pixel <= 2).map((v) => v.mag));
        return `${!ang.mag ? '首个像素的梯度为 0，不投票。这里以桶 0 为例。' : ''}红框标出投进桶 ${bin} 的像素。前两个像素共贡献 ${fix(first)}，剩下 62 个又贡献 ${fix(p.cellFull[bin] - first)}，合计 <b>${fix(p.cellFull[bin])}</b>。下一步，整根红柱的数值会进入第一个 Cell 的向量。`;
      }
      if (!p.curMag) return '当前像素梯度为零，跳过投票，各桶累计值不变。';
      return `第 ${s.count} 个像素方向为 ${fix(p.curAng)}°，落入 [${p.curBin * w}°, ${(p.curBin + 1) * w}°)，桶 ${p.curBin} 增加 ${fix(p.curMag)} 后累计 <b>${fix(p.cellCur[p.curBin])}</b>。`;
    }
    if (s.stage === '2')
      return `把 4 个 Cell 拼成 ${p.u} 维向量。Cell 1 第 ${bin} 号桶原始值为 ${fix(p.rawBlock[bin])}，乘以对比度 ${s.gain} 倍后变为 ${fix(p.scaledBlock[bin])}，向量模长也按同一比例变化，除以 ‖v‖₂ 后该分量仍保持 <b>${fix(p.unitBlock[bin], 4)}</b>。`;
    if (s.stage === '3')
      return `检测窗高 ${p.hWin}、宽 ${p.wWin}，Block 边长 16、步长 ${p.stride}，纵向排布 ${p.rows} 块、横向 ${p.cols} 块。每块 4 个 Cell、每 Cell ${n} 维，总维数 = ${p.rows} × ${p.cols} × 4 × ${n} = <b>${p.totalDim}</b>。`;
    let { p: pxObj, den, rawBin, normBin } = p.real;
    return `示例图中该像素梯度幅值为 <b>${fix(pxObj.aa.mag)}</b>，${pxObj.aa.mag ? `向桶 ${pxObj.bin} 投出一票（桶内原始总票 ${fix(rawBin)}${s.norm === '开启' ? `，除以块 L2 范数 ${fix(den, 1)} 得 <b>${fix(normBin, 3)}</b>` : '，当前未归一化'}）。` : '幅值为 0，不投票。'}调节对比度可对比开关 L2 归一化时直方图纵轴的稳定性。`;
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
    if (s.demo > 0 && s.demo < 5)
      return [
        '',
        '中心差分取上下、左右两对紧邻像素。',
        `Gₓ = ${s.bottom} − 20 = ${gx}`,
        `Gᵧ = ${s.right} − 10 = ${gy}`,
        `m = √((${gx})² + (${gy})²) = ${fix(ang.mag)}`,
      ][s.demo];
    if (s.stage === '1') {
      if (!s.count) return '尚未投票。';
      const rows = p.cellPixels.slice(0, s.count).map(([theta, m], i) => {
        const k = floor(theta / w) % n;
        return [i + 1, m ? fix(theta) + '°' : '—', fix(m), m ? k : '—'];
      });
      const entries = s.count === 64 ? rows.filter((row) => row[3] === bin) : rows.slice(-4);
      return (
        '<div class="calc">' +
        hogSum(p, s.count) +
        '</div>' +
        (s.count === 64 ? `仅列出桶 ${bin} 收到的票。` : s.count > 4 ? '下面列出最近处理的 4 个像素。' : '') +
        (entries.length ? tabHtml('像素|方向|幅值|桶编号', entries, s.count === 64 ? -1 : entries.length - 1) : '')
      );
    }
    if (!ang.mag && (s.stage === '0' || s.stage === 'real')) return 'Gₓ = Gᵧ = 0，不计算梯度方向。';
    if (s.stage === '2')
      return `<div class="calc">${hogSum(p, 64)}</div><div class="calc">Cell 1 原始 ${n} 维直方图：[${p.cellFull.map((v) => fix(v, 1)).join(', ')}]（桶 ${bin} 为 ${fix(p.rawBlock[bin], 1)}，含阶段 1 像素贡献 ${fix(ang.mag, 1)}）</div>
      <div class="calc">拼入其余 3 个 Cell 成 ${p.u} 维向量并乘对比度 ${s.gain}×：桶 ${bin} 为 ${fix(p.scaledBlock[bin], 1)}，‖v‖₂ = ${fix(p.normScaled, 2)}，相除得 <b>${fix(p.unitBlock[bin], 4)}</b></div>
      <div class="calc" style="color:${gray};font-weight:400">二维示意：向量 (3, 4) 缩放 ${s.gain} 倍得 (${fix(3 * s.gain)}, ${fix(4 * s.gain)})，除以模长 ${fix(5 * s.gain)} 仍为 (0.6, 0.8)。</div>`;
    if (s.stage === '3')
      return `<div class="calc">总维数：(${p.hWin}−16)÷${p.stride}+1 = ${p.rows}，(${p.wWin}−16)÷${p.stride}+1 = ${p.cols}；共 ${p.blocks} 块 × 4 Cell × ${p.n} 桶 = <b>${p.totalDim} 维</b>（第 1 块追踪分量 v[${bin}] = <b>${fix(p.unitBlock[bin], 4)}</b>）。</div>`;
    return tabHtml(
      '角度层级|数值|说明',
      [
        ['原始梯度角 atan2(G_y, G_x)', `${fix(ang.raw)}°`, '范围 (−180°, +180°]，反映梯度向量所在象限'],
        ['360° 有符号方向', `${fix(ang.deg360)}°`, '负角加 360°，区分左暗右亮与左亮右暗'],
        ['180° 无符号方向', `${fix(ang.deg180)}°`, '对 180° 取余，相反明暗边界合并到同一方向'],
        [
          `落桶（${d}° / ${n} 桶）`,
          ang.mag ? `<b>桶 ${bin} [${bin * w}°, ${(bin + 1) * w}°)</b>` : '零梯度跳过',
          `投票权重 m = √((${gx})² + (${gy})²) = ${fix(ang.mag)}`,
        ],
      ],
      d === 180 ? 2 : 1,
    );
  },
  formula: tex`m=\sqrt{G_x^2+G_y^2},\quad \theta=\operatorname{atan2}(G_y,G_x),\quad \hat v=\frac{v}{\sqrt{\|v\|^2+\varepsilon^2}},\quad \text{维数}=N_{\rm block}\times 4\times N_{\rm bin}`,
  symbols: 'Gₓ、Gᵧ 为行、列梯度，m 为梯度幅值（投票权重），v 为 Block 内 4 个 Cell 拼成的向量，N_block 为块数，N_bin 为方向区间数。',
  pitfalls: [
    'HOG 方向直方图的纵坐标是梯度幅值 m 的累加和，而不是像素个数计数 +1，这样强边缘主导特征、平坦区弱起伏影响很小。',
    '180° 无符号方向把相差 180° 的相反明暗边界归入同一桶（如深衣配亮背景与浅衣配暗背景轮廓一致）；360° 有符号方向则加以区分。',
  ],
  check: [
    '检测窗改为 256 × 128、Block 仍为 16 × 16、步长 8、方向 12 桶，HOG 特征总维数是多少？',
    '纵向 (256−16)/8 + 1 = 31 块，横向 (128−16)/8 + 1 = 15 块，共 465 块；每块 4 × 12 = 48 维；总维数 = 465 × 48 = 22,320 维。',
  ],
  related: ['5-1', '局部二值模式 LBP 与 LTP'],
});

// =========================================================================
// 5.3 Haar 矩形特征
// =========================================================================
lesson('5-3', 'Haar 矩形特征', {
  stars: 1,
  kind: 'observe',
  shared: true,
  hint: '拖动图像上的矩形模板，比较白区与黑区灰度和',
  why: 'Haar 特征通过计算黑白相邻矩形内的灰度和之差，快速表达人脸等目标的局部明暗对比。',
  principle: [
    '常用 Haar 模板分为边缘、线性、中心和对角线四类。特征值定义为白色矩形内所有像素灰度之和减去黑色矩形内所有像素灰度之和（相当于白区权值 +1、黑区权值 −1）。',
  ],
  guide: '把模板从脸颊等平坦区拖到眼部或鼻梁交界处，观察白区和与黑区和的差值及符号变化。',
  presets: [
    { label: '边缘特征（眼眶/脸颊）', state: { type: '边缘', w: 24, x: 58, y: 48 } },
    { label: '线性特征（鼻梁）', state: { type: '线性', w: 30, x: 64, y: 64 } },
    { label: '中心特征', state: { type: '中心', w: 24, x: 55, y: 47 } },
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
    {
      key: 'type',
      name: '模板类别',
      meaning: '选择边缘、线性、中心或对角线四类矩形模板',
      effect: '改变黑白区域排布以匹配不同局部结构',
      watch: '右图模板与灰度和柱条',
    },
    { key: 'w', name: '模板边长', meaning: '矩形覆盖的像素范围', effect: '边长越大匹配的局部结构尺度越大', watch: '左图模板大小与响应值' },
    { key: 'x', name: '中心行 x', meaning: '模板中心行坐标', effect: '增大时模板下移', watch: '左图模板位置' },
    { key: 'y', name: '中心列 y', meaning: '模板中心列坐标', effect: '增大时模板右移', watch: '左图模板位置' },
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
            (annotated
              ? txt(x + b / 2, y + b / 4, '−1', white, 20, 'middle', mono) + txt(x + b / 2, y + (3 * b) / 4, '+1', ink, 20, 'middle', mono)
              : '')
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
                (annotated
                  ? txt(x + b / 2, y + b / 6, '−1', white, 18, 'middle', mono) + txt(x + b / 2, y + b / 2, '+1', ink, 18, 'middle', mono)
                  : '')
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
    const { pos, neg, diff } = rt(s).haar;
    return `模板中心位于 (${s.x}, ${s.y})，白区灰度和减黑区灰度和为 ${pos} − ${neg} = <b>${diff}</b>。${diff === 0 ? '两区灰度和相等。' : diff > 0 ? '白区总灰度高于黑区。' : '黑区总灰度高于白区。'}注意线性与中心模板中白、黑区域像素个数并不相等。`;
  },
  formula: tex`R=\sum_{(x,y)\in W}f(x,y)-\sum_{(x,y)\in B}f(x,y)`,
  symbols: 'W 为模板白色区域（权值 +1），B 为黑色区域（权值 −1），差值 R 即 Haar 特征值。',
  pitfalls: ['矩形模板只对水平、垂直、对角等规则方向结构敏感，面对复杂角度或遮挡时判别力有限。'],
});
