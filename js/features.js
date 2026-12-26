'use strict';
const baseLBP = [5, 9, 1, 4, 4, 6, 7, 2, 3];
function editCell(s, x, y) {
  s.i = floor(y * 2.999) * 3 + floor(x * 2.999);
  s.val = s.a[s.i];
}
lesson(
  '5-1',
  'LBP 顺时针编码与 LTP',
  '取左上角作为最高位，顺时针读完八个邻点。灰度恰好等于中心时取 1。点选左边的像素再调它的值，观察位串和权值。切换到三值模式 LTP，比较阈值带如何抑制小扰动。',
  tex`\mathrm{LBP}=\sum_{j=0}^7 [g_j\ge g_c]\,2^{7-j}`,
  [
    range('val', '选中灰度', 0, 15, 4),
    choice('mode', '模式', 'LBP|LTP'),
    range('t', '死区半宽', 0, 4, 2),
    range('rot', '循环移位', 0, 7, 0),
    range('num', '图像分块数', 1, 64, 42),
  ],
  (s) => {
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
    return (
      row(
        panel(
          '点击选格 · 蓝为编辑格 / 黄为当前位',
          matrix(a, 3, 38, 16, 56, (i) => (i === k ? '#fef3cf' : i === s.i ? true : false)) +
            box(38 + (s.i % 3) * 56, 16 + floor(s.i / 3) * 56, 56, 56, 'none', blue, 2) +
            txt(125, 204, `中心灰度 = ${a[4]}（比较规则：≥ 中心取 1）`, gray, 11.5) +
            zone('edit', 38, 16, 168, 168),
          250,
          220,
        ),
        panel(
          '顺时针读取 · 标有「起点」为最高位',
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
          lt ? '拆分为上模式（+1）与下模式（−1）' : '8 位二进制转十进制（位权展开）',
          repeat(
            8,
            (i) =>
              txt(24, 20 + i * 25, `${i + 1}`, gray, 14) +
              txt(
                130,
                20 + i * 25,
                lt
                  ? `${bits[i]}  →  (${top[i]}, ${bot[i]})`
                  : `${top[i]} × ${2 ** (7 - i)} = ${top[i] * 2 ** (7 - i)}`,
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
        `${lt ? '上模式 ' : 'LBP 编码 '}${top.join('')} = <b>${codes[0]}</b>`,
        lt ? `下模式 ${bot.join('')} = ${toCode(bot)}　死区 [${a[4] - s.t}, ${a[4] + s.t}] → 0` : `旋转不变最小码 ${min(...codes)}`,
        `特征维度 ${s.num} × ${lt ? '2 × 256' : '256'} = <b>${s.num * (lt ? 512 : 256)} 维</b>`,
      )
    );
  },
  'LBP 只比较邻点与中心灰度的相对大小（≥ 取 1、< 取 0），因此对整体光照单调变化具有灰度不变性；把 8 种循环移位统一映射到最小二进制码，即可获得旋转不变 LBP。注意 LBP 维度只取决于分块数 n 与 2⁸ = 256，与图像灰度级范围无关。LTP 引入阈值带 [g_c−t, g_c+t] 置零，再拆成上、下两组二值码（维度 2×n×256），显著提升抗噪能力与辨识度。',
  {
    init: { a: baseLBP, j: 0, i: 3 },
    hint: '从左上角开始，播放逐位比较',
    change: (s, k) => {
      if (k === 'val') s.a[s.i] = s.val;
    },
    hit: { edit: editCell },
    play: cycle('j', 8),
    example: { a: [4, 3, 5, 3, 4, 5, 4, 5, 3], mode: 'LBP', i: 4, val: 4 },
  },
);
lesson(
  '5-2',
  'HOG 梯度方向投票',
  '将 128 × 64 的检测窗口划分为 8 × 8 像素的 Cell。每个 Block 包含 2 × 2 个 Cell，相邻 Block 重叠一半。选择一个 Block，在放大图中点选像素，观察它向哪个方向区间投票。',
  tex`m=\sqrt{G_x^2+G_y^2},\quad \theta=\operatorname{atan2}(G_y,G_x),\quad \hat v=\frac{v}{\sqrt{\|v\|^2+\varepsilon^2}}`,
  [
    choice('bins', '方向', '9 / 180°|12 / 360°'),
    range('contrast', '对比度', 0.2, 2, 1, 0.1),
    range('light', '亮度', -50, 50, 0),
    choice('norm', 'Block L2', '开启|关闭'),
  ],
  (s) => {
    let a = getImage('人像').map((v) => clamp((v - 128) * s.contrast + 128 + s.light)),
      n = parseInt(s.bins),
      period = n === 9 ? 180 : 360,
      votes = Array(4 * n).fill(0);
    let cells = raster((i, j) => {
        let x = s.bx * 8 + i,
          y = 32 + s.by * 8 + j;
        let gx = a[idx(x + 1, y)] - a[idx(x - 1, y)],
          gy = a[idx(x, y + 1)] - a[idx(x, y - 1)],
          mag = hypot(gx, gy),
          angle = ((Math.atan2(gy, gx) * 180) / PI + 360) % period,
          bin = floor((angle * n) / period) % n,
          cell = (i >> 3) * 2 + (j >> 3);
        votes[cell * n + bin] += mag;
        return { gx, gy, mag, angle, bin, cell };
      }, 16),
      p = cells[s.px],
      den = s.norm === '开启' ? sqrt(dot(votes, votes) + 1e-8) : 1,
      h = votes.slice(p.cell * n, p.cell * n + n).map((v) => v / den);
    return (
      row(
        panel(
          '检测窗 · 拖动蓝框',
          bitmap(a, 24, 6, 224) +
            box(80, 6, 112, 224, 'none', white, 1.5) +
            gridAt(80, 6, 8, 16, 14) +
            box(80 + s.by * 14, 6 + s.bx * 14, 28, 28, 'none', blue, 3) +
            zone('move', 80, 6, 112, 224),
          272,
          236,
        ),
        panel(
          'Block · 梯度方向',
          box(16 + 112 * (p.cell % 2), 6 + 112 * (p.cell >> 1), 112, 112, pale) +
            gridAt(16, 6, 2, 2, 112) +
            cells
              .map(({ gx, gy, mag }, i) => {
                let x = 23 + (i % 16) * 14,
                  y = 13 + floor(i / 16) * 14,
                  r = 5 / (mag || 1);
                return (
                  (mag
                    ? arrow(x - gy * r, y - gx * r, x + gy * r, y + gx * r, i === s.px ? red : ink, 1, 3)
                    : dotAt(x, y, 1, grid)) + (i === s.px ? box(x - 7, y - 7, 14, 14, 'none', red, 1.8) : '')
                );
              })
              .join('') +
            zone('px', 16, 6, 224, 224),
          256,
          236,
        ),
        panel(
          `选中 Cell 的 ${n} 维方向直方图（每区间 ${period / n}°）`,
          plot([[h, blue]], { pick: p.mag ? p.bin : -1, bars: true, h: 230, ticks: seq(n), x: 48 }),
          300,
          236,
        ),
      ) +
      note(
        'Gₓ = ' + fix(p.gx) + '，Gᵧ = ' + fix(p.gy),
        p.mag ? `θ = ${fix(p.angle, 1)}° → 区间 ${p.bin} 累加幅值 ${fix(p.mag)}` : '零梯度，不投票',
        p.mag
          ? `原始桶高 ${fix(votes[p.cell * n + p.bin])}` +
              (s.norm === '开启' ? ` ÷ 块 L2 范数 ${fix(den, 2)} ≈ ${fix(h[p.bin], 3)}` : '')
          : '幅值为 0',
        `15 × 7 × 4 × ${n} = <b>${420 * n} 维</b>`,
      )
    );
  },
  'HOG 常用于行人检测，按「检测窗口 Win → 块 Block → 单元格 Cell → 像素」四级组织。每个像素按梯度方向归入对应区间，并以其梯度幅值加权累加（而非简单计数 +1），强边缘因此权重更大；随后在 Block 内做 L2 归一化，从而部分抵消局部光照与对比度变化。',
  {
    hint: '共享图像 · 观察红框像素的投票',
    shared: true,
    init: { bx: 5, by: 3, px: 91 },
    hit: {
      move: (s, x, y) => {
        s.by = round(x * 6);
        s.bx = round(y * 14);
      },
      px: (s, x, y) => (s.px = floor(y * 15.999) * 16 + floor(x * 15.999)),
    },
  },
);
lesson(
  '5-3',
  'Haar 矩形特征',
  '在眼睛与脸颊之间拖动模板。白色区域给像素赋正权，黑色区域给像素赋负权。试着让分界线沿着明暗突变处移动，观察响应的大小和符号。',
  tex`R=\sum_{(x,y)\in W}f(x,y)-\sum_{(x,y)\in B}f(x,y)`,
  [
    choice('type', '模板', '边缘|线性|中心|对角线'),
    range('w', '边长', 12, 48, 24, 6),
    range('x', '行中心', 24, 104, 55),
    range('y', '列中心', 24, 104, 48),
  ],
  (s) => {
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
            zone('pixel', 20, 3, 220, 220),
        ),
        panel(
          `${s.type}特征模板（白区 +1，黑区 −1）`,
          mask(54, 10, 152, true) +
            txt(18, 184, '白区', gray, 12, 'start') +
            box(54, 178, (145 * pos) / barMax, 12, pale, blue, 1) +
            txt(245, 184, pos, blue, 12, 'end', mono) +
            txt(18, 206, '黑区', gray, 12, 'start') +
            box(54, 200, (145 * neg) / barMax, 12, '#cbd5e1', ink, 1) +
            txt(245, 206, neg, ink, 12, 'end', mono),
          260,
          228,
        ),
      ) + note(`白色矩形灰度和 ${pos}`, `黑色矩形灰度和 ${neg}`, `Haar 特征值 = 白 − 黑 = <b>${pos - neg}</b>`)
    );
  },
  'Haar（哈尔）特征由边缘、线性、中心和对角线四类黑白矩形模板构成，特征值定义为「白色矩形像素灰度和 减去 黑色矩形像素灰度和」，直接反映局部明暗对比（如眼睛比脸颊暗、鼻梁比两侧亮）。但矩形模板仅对水平、垂直、对角等特定走向的简单结构敏感。',
  {
    shared: true,
    hint: '共享图像 · 在左图拖动矩形模板',
    hit: {
      pixel: (s, x, y) => {
        s.x = clamp(round(y * N), 24, 104);
        s.y = clamp(round(x * N), 24, 104);
      },
    },
  },
);
