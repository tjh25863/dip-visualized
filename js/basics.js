'use strict';
lesson(
  '1-1',
  '空间取样与灰度量化',
  '把连续图像数字化包含两个主要步骤：取样（决定空间分辨率 M × N）与量化（决定灰度分辨率 L）。先保持采样数不变、降低量化位数，观察平滑渐变如何裂成台阶；再保持灰度级不变、减少采样数，观察画面出现的方块感。',
  tex`f(x,y)\ \longrightarrow\ \frac{255}{L-1}\operatorname{round}\!\left(\frac{(L-1)f(x,y)}{255}\right)`,
  [choice('n', '每边采样数', '128|64|32|16|8', '64'), range('b', '量化位数', 1, 8, 4, 1, ' bit')],
  (s) => {
    let n = +s.n,
      l = 2 ** s.b;
    const sample = (a) =>
      raster((x, y) => (round((a[idx((x * N) / n, (y * N) / n)] * (l - 1)) / 255) * 255) / (l - 1), n);
    return (
      row(
        photo('平滑渐变', sample(imgs['灰度渐变']), '', true),
        photo(source || '摄影师', sample(getImage()), '', true),
      ) + note(`空间分辨率 ${n} × ${n}`, `灰度级 L = <b>${l}</b>`, `未压缩数据量 ${(n * n * s.b) / 8} B`)
    );
  },
  '保持空间分辨率 M × N 不变而减少灰度级 L，会导致假轮廓（左图渐变带明显断裂）；保持 L 不变而减少 M × N，会导致棋盘状效果（画面呈块状颗粒）。细节丰富的图像（右图）往往只需较少的灰度级，增加 L 对视觉改善相对不明显。',
  { shared: true, hint: '共享图像 · 比较平滑区域和细节区域' },
);
lesson(
  '1-2',
  '采样不足与混叠',
  '用一条正弦曲线表示一行明暗交替的条纹。蓝点是实际保留的样本。提高原信号频率，观察另一条更慢的波怎样穿过同一组样本。',
  tex`f_{\rm alias}=\left|f-\operatorname{round}(f/f_s)\,f_s\right|`,
  [
    range('f', '原频率', 1, 30, 11),
    range('n', '每单位采样数', 5, 60, 16),
    choice('aa', '采样前', '直接取样|理想低通'),
  ],
  (s) => {
    let f = s.f,
      n = s.n,
      g = f - n * round(f / n),
      pass = s.aa === '直接取样' || f * 2 < n,
      a = (t) => cos(TAU * f * t),
      b = (t) => (pass ? cos(TAU * g * t) : 0);
    let curve = (fun, c, d) =>
      path(
        seq(901, (j) => [30 + (730 * j) / 900, 112 - 70 * fun(j / 900)]),
        c,
        2,
        'none',
        d,
      );
    return (
      svg(
        790,
        235,
        legend(
          [
            ['原信号', gray, '5 3'],
            ['采样重建波', blue, ''],
          ],
          30,
          14,
          104,
        ) +
          dotAt(246, 14, 4, blue, white, 1) +
          txt(255, 14, '采样点', ink, 11.5, 'start') +
          txt(760, 14, `奈奎斯特极限 fₛ / 2 = ${fix(n / 2, 1)}`, gray, 12, 'end', mono) +
          line(30, 112, 760, 112, grid) +
          curve(a, gray, '5 3') +
          curve(b, blue) +
          repeat(n + 1, (j) => dotAt(30 + (730 * j) / n, 112 - 70 * b(j / n), 4, blue, white, 1)) +
          txt(30, 212, '0', gray) +
          txt(760, 212, '1', gray) +
          txt(395, 212, '空间位置', gray),
        '原波形与采样点',
      ) +
      note(
        `原波 f = ${f} 周期`,
        `采样率 fₛ = ${n}（极限 ${fix(n / 2, 1)}）`,
        `重建波 ${pass ? abs(g) : 0} 周期`,
        pass
          ? 2 * f > n
            ? `<span style="color:${red}"><b>发生混叠（f &gt; fₛ/2）</b></span>`
            : 2 * f === n
              ? `<span style="color:${amber}">位于奈奎斯特边界（f = fₛ/2）</span>`
              : `<span style="color:${green}">满足取样定理，可准确分辨</span>`
          : '高于 fₛ/2 的分量已被低通滤除',
      )
    );
  },
  '每个周期至少要采够两个点（即取样频率 fₛ > 2f），原频率才能被唯一恢复。当 f 超过奈奎斯特极限 fₛ/2 时，高频波在离散采样点上会伪装成低频波（混叠）；降低分辨率前先做低通滤波，可以避免高频折回形成伪纹理。',
  { hint: '固定采样数，慢慢提高原频率' },
);
lesson(
  '1-3',
  '像素坐标、距离与连通性',
  '沿用课件的矩阵坐标，原点在左上角，行号 x 向下、列号 y 向右。以 P 为中心，比较三个相同半径的邻域。再观察右图，空间上相邻的像素还须满足灰度条件才能连接。',
  tex`D_8=\max(|\Delta x|,|\Delta y|)\le D_e=\sqrt{\Delta x^2+\Delta y^2}\le D_4=|\Delta x|+|\Delta y|`,
  [range('r', '共同半径', 1, 5, 4), choice('adj', '邻接方式', '4 邻接|8 邻接|混合邻接'), range('v', '相似灰度上限 V', 1, 8, 3)],
  (s) => {
    let x = s.x - 5,
      y = s.y - 5,
      r = s.r * 22,
      qx = 161 + y * 22,
      qy = 151 + x * 22;
    let left =
      gridAt(40, 30, 11, 11, 22) +
      arrow(29, 19, 294, 19) +
      arrow(29, 19, 29, 284) +
      txt(303, 19, 'y', ink, 16, 'middle', serif, 'font-style="italic"') +
      txt(16, 285, 'x', ink, 16, 'middle', serif, 'font-style="italic"') +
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
      pillTxt(161 + r - 12, 151 - r + 10, 'D₈', amber, 12, 'end', mono) +
      pillTxt(161 - r * 0.72, 151 - r * 0.72, 'Dₑ', green, 12, 'middle', mono) +
      pillTxt(161, 151 + r - 10, 'D₄', blue, 12, 'middle', mono) +
      (x || y ? path([[161, 151], [qx, 151], [qx, qy]], gray, 1.1, 'none', '3 3') : '') +
      dotAt(161, 151) +
      dotAt(qx, qy, 6, red) +
      pillTxt(161, 136, 'P', blue, 14, 'middle', serif, 'font-style="italic" font-weight="700"') +
      pillTxt(qx, qy + (qy < 54 ? 16 : -15), 'Q', red, 14, 'middle', serif, 'font-style="italic" font-weight="700"') +
      zone('pos', 40, 30, 242, 242);
    let a = [
      2, 1, 7, 8, 5, 6, 7, 2, 3, 6, 7, 2, 1, 4, 5, 6, 2, 5, 3, 2, 8, 6, 8, 4, 1, 6, 6, 5, 4, 6, 2, 2, 3, 6, 7,
      2, 3, 6, 5, 5, 2, 1, 1, 2, 6, 7, 8, 2, 3,
    ];
    let seen = new Set([s.seed]);
    if (a[s.seed] > s.v) seen.clear();
    for (let i of seen) {
      let ix = floor(i / 7),
        iy = i % 7;
      for (let j = 0; j < 49; j++) {
        if (seen.has(j) || a[j] > s.v) continue;
        let jx = floor(j / 7),
          jy = j % 7,
          dx = abs(ix - jx),
          dy = abs(iy - jy);
        let ok =
          s.adj[0] === '4'
            ? dx + dy === 1
            : s.adj[0] === '8'
              ? max(dx, dy) === 1
              : dx + dy === 1 || (dx === 1 && dy === 1 && a[ix * 7 + jy] > s.v && a[jx * 7 + iy] > s.v);
        if (ok) seen.add(j);
      }
    }
    return (
      row(
        panel('等距轮廓 · 中心 P(5, 5)', left, 320, 294),
        panel(
          '连通区域 · 蓝可达 / 灰满足 V 但不可达',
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
        `<span style="color:${amber}">棋盘 D₈ = ${max(abs(x), abs(y))}</span>`,
        `<span style="color:${green}">欧氏 Dₑ = ${fix(hypot(x, y))}</span>`,
        `<span style="color:${blue}"><b>街区 D₄ = ${abs(x) + abs(y)}</b></span>`,
        `准则 V = [0, ${s.v}] · 连通 ${seen.size} 格`,
      )
    );
  },
  '同一半径下，城市街区距离 D₄（菱形）被欧氏距离 Dₑ（圆盘）包含，圆盘又被棋盘距离 D₈（正方形）包含，因此恒有 D₈ ≤ Dₑ ≤ D₄。右图展示邻接性与连通性：像素必须同时满足「位置相邻」和「灰度值满足相似性准则 V」才构成邻接；4 邻接必为 8 邻接，混合邻接则在没有共同可通行 4 邻点时才允许斜连。',
  {
    hint: '左图拖动 Q，右图点选起点',
    init: { x: 3, y: 8, seed: 0 },
    hit: {
      pos: (s, x, y) => {
        s.x = floor(y * 10.999);
        s.y = floor(x * 10.999);
      },
      seed: (s, x, y) => (s.seed = floor(y * 6.999) * 7 + floor(x * 6.999)),
    },
  },
);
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
lesson(
  '1-4',
  '三类图像与基本代数运算',
  '数字图像按通道与取值可分为二值图像（0 黑 1 白）、灰度图像（单通道）和 RGB 彩色图像（红、绿、蓝三通道）。代数运算中，图像减法常用于检测两幅图的微小差别，图像乘法配合 0/1 二值掩膜可实现 ROI 局部显示。',
  tex`\mathrm{Gray}=0.299R+0.587G+0.114B,\qquad g_{\rm sub}=f_1-f_2,\qquad g_{\rm mul}=f\cdot M`,
  [
    choice('mode', '实验内容', 'RGB 三通道拆解|图像减法（变化检测）|图像乘法（ROI 掩膜）'),
    range('r', '区域半径', 10, 52, 30),
    range('x', '行中心 x', 16, 112, 56),
    range('y', '列中心 y', 16, 112, 64),
  ],
  (s) => {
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
          photo('R 分量（红通道）', R, markPixel(s, 5)),
          photo('G 分量（绿通道）', G, markPixel(s, 5)),
        ) +
        row(
          photo('B 分量（蓝通道）', B, markPixel(s, 5)),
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
              txt(130, 180, `纯黑 (0,0,0) · 纯白 (255,255,255)`, gray, 12),
            260,
            228,
          ),
        ) +
        note(`位置 (${s.x}, ${s.y})`, `<span style="color:${red}">R = ${rv}</span>`, `<span style="color:${green}">G = ${gv}</span>`, `<span style="color:${blue}">B = ${bv}</span>`, `灰度 <b>${grayVal}</b>`)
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
      return (
        row(
          photo('原图 f₁', a, markPixel(s, 5)),
          photo('变化后图像 f₂（拖动目标）', b, markPixel(s, 5)),
          photo(
            '差值图 f₂ − f₁（零值为灰）',
            diff.map((v) => clamp(128 + v)),
          ),
        ) +
        note(`变化像素 ${changed} 格`, `最大正差 +${max(...diff)}`, `最小负差 ${min(...diff)}`, '亮区表示变亮，暗区表示变暗，中灰表示无变化')
      );
    }
    let mask = raster((i, j) => +(hypot(i - s.x, j - s.y) <= s.r)),
      out = a.map((v, i) => v * mask[i]);
    return (
      row(
        photo('原图 f', a, markPixel(s, 5)),
        photo(
          '二值掩膜 M（0 黑 / 1 白）',
          mask.map((v) => v * 255),
          zone('pixel', 20, 3, 220, 220),
        ),
        photo('乘法结果 f · M（ROI 局部显示）', out),
      ) +
      note(`ROI 圆心 (${s.x}, ${s.y})，半径 ${s.r} px`, `保留像素 ${sum(mask)} / ${N * N}（${fix((100 * sum(mask)) / (N * N), 1)}%）`)
    );
  },
  '彩色图像由 R、G、B 三个单色通道叠加而成，每通道取值 [0, 255]；二值图像仅取 0（黑）和 1（白）。减法运算能凸显两幅图的细微差异（负值需标定显示），乘法运算用二值掩膜实现图像局部显示。',
  {
    shared: true,
    hint: '共享图像 · 拖动圆心或点击取样像素',
    hit: {
      pixel: (s, x, y) => {
        s.x = clamp(round(y * N), 16, 112);
        s.y = clamp(round(x * N), 16, 112);
      },
    },
  },
);
lesson(
  '2-1',
  '直方图遗漏了什么',
  '直方图把所有灰度相同的像素放进同一个计数器。试着打乱图像，或者把所有像素按灰度从小到大排好。观察下方的分布是否跟着改变。',
  tex`p(r_k)=n_k/(MN),\qquad \sum_k p(r_k)=1`,
  [range('p', '打乱比例', 0, 100, 55, 1, '%')],
  (s) => {
    let a = getImage(),
      b = a.slice(),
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
      ha = hist(a),
      hb = hist(b),
      hc = hist(c);
    return (
      row(photo('原图', a), photo('位置打乱', b), photo('按灰度排序', c)) +
      row(
        ...[ha, hb, hc].map((v) =>
          svg(260, 116, plot([[v, blue]], { bars: true, w: 260, h: 116 }), '灰度直方图'),
        ),
      ) +
      note(
        '横轴 灰度级',
        '纵轴 像素数',
        `三组直方图计数差的最大值 <b>${max(...ha.map((x, i) => abs(x - hb[i])))}</b>`,
      )
    );
  },
  '灰度直方图只统计每一灰度级出现的频数或概率，并不反映图像的空间结构信息。即使三幅图的直方图完全一模一样，物体的轮廓也可能已经彻底消失——第 4 章中只看直方图的全局阈值法同样面临这一局限。',
  { shared: true, hint: '共享图像 · 改变位置，保留灰度' },
);
const presets = {
  暗部: [40, 26, 19, 7, 4, 2, 1, 1],
  亮部: [1, 1, 2, 4, 7, 19, 26, 40],
  灰雾: [1, 2, 4, 42, 37, 10, 3, 1],
  双峰: [4, 35, 9, 2, 3, 11, 32, 4],
};
lesson(
  '2-2',
  '从累积分布到直方图均衡化',
  '把灰度轴想成一把刻度疏密不均的尺。像素多的区间使累积分布函数 CDF 上升更快，映射后这些区间通常能分到更大的灰度跨度。拖动左侧的柱子检查这一点，或选择「共享图像」查看真实分布和均衡结果。',
  tex`s_k=\sum_{j=0}^k p(r_j),\qquad z_k=\lfloor (L-1)s_k+0.5\rfloor`,
  [
    choice('preset', '分布', '暗部|亮部|灰雾|双峰|共享图像'),
    range('l', '输出级数', 2, 16, 8),
    range('k', '跟踪灰度', 0, 7, 2),
  ],
  (s) => {
    let linked = s.preset === '共享图像',
      input = getImage(),
      a = linked ? hist(input, 8) : s.a,
      c = cdf(a),
      z = c.map((v) => round(v * (s.l - 1))),
      b = Array(s.l).fill(0);
    z.forEach((v, i) => (b[v] += a[i]));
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
        panel('① 原始直方图（可拖柱高）', bar(a, s.k, linked ? max(...a) : 60, 'bar'), 300, 200),
        panel(
          '② 累积直方图 sₖ（映射曲线）',
          plot([[c, blue]], {
            hig: 1,
            probe: s.k,
            ticks: seq(8),
            hlines: [[c[s.k], red, `s${s.k}=${fix(c[s.k], 2)} → z=${z[s.k]}`, '4 3']],
          }) + dotAt(36 + ((300 - 51) * s.k) / 7, 12 + (158 * (1 - c[s.k])), 5, red, white, 1.5),
          300,
          200,
        ),
        panel('③ 均衡化后直方图', bar(b, z[s.k], max(60, ...b)), 300, 200),
      ) +
      note(
        `原灰度 ${s.k} 概率 p = ${fix(a[s.k] / sum(a), 3)}`,
        `累积 s${s.k} = ${fix(c[s.k], 3)}`,
        `取整扩展 <b>${s.k} → ${z[s.k]}</b>`,
        `输出 ${z[s.k]} 合并了原灰度 ${seq(8)
          .filter((i) => z[i] === z[s.k])
          .join('、')}`,
      ) +
      (linked
        ? row(
            photo(
              '输入 · 8 级量化',
              input.map((v) => (floor(v / 32) * 255) / 7),
            ),
            photo(
              '均衡结果',
              input.map((v) => (z[floor(v / 32)] * 255) / (s.l - 1)),
            ),
          )
        : '')
    );
  },
  '直方图均衡化的基本思想是用单值单增的累积直方图将灰度拉向近似均匀分布，从而扩大动态范围、增强图像整体对比度（反差）。在离散情况下，它的实质是减少（合并）部分灰度级以换取对比度扩大——同一灰度值的像素只能整体映射，不能拆开，因此均衡后的各柱通常不会完全等高。',
  {
    init: { a: presets['暗部'] },
    shared: true,
    hint: '共享图像 · 预设可拖动柱高，红柱标记跟踪灰度',
    change: (s, k) => {
      if (k === 'preset' && presets[s.preset]) s.a = presets[s.preset].slice();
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
  },
);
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
lesson(
  '2-3',
  '直方图规定化 · SML 与 GML',
  '要让输出接近指定的分布，可以把原始和目标概率排成两条等长色带。单映射 SML 从原始累计值寻找最近的目标累计值，组映射 GML 从目标累计值反向寻找原始分组的右边界。',
  tex`E=\sum_l\left|p_{\rm out}(z_l)-p_{\rm target}(z_l)\right|`,
  [choice('data', '数据', '课件示例|第二组数据'), range('k', '输入灰度', 0, 7, 1)],
  (s) => {
    let [a, b] = matches[+(s.data !== '课件示例')];
    function show(group) {
      let { map, out, err, s: c, v } = matching(a, b, group),
        selected = map[s.k],
        X = (t) => 18 + t * 364;
      function band(list, y, k, showCallout = false) {
        return list
          .map((u, i) => {
            let p = list[i - 1] || 0;
            if (p === u) return '';
            let cx = X((u + p) / 2);
            return (
              box(
                X(p),
                y,
                X(u) - X(p),
                26,
                i === k ? pale : i % 2 ? '#f1f4f8' : white,
                i === k ? blue : gray,
              ) +
              (u - p > 0.042
                ? txt(cx, y + 13, i, i === k ? blue : ink, 13)
                : showCallout && i === k
                  ? pillTxt(cx, y - 9, i, blue, 11.5, 'middle', mono)
                  : '')
            );
          })
          .join('');
      }
      const ruler =
        line(X(0), 79, X(1), 79, grid, 1) +
        [0, 0.2, 0.4, 0.6, 0.8, 1]
          .map(
            (t) =>
              line(X(t), 75, X(t), 83, gray, 0.9) + txt(X(t), 91, fix(t, 1), gray, 10, 'middle', mono),
          )
          .join('');
      return panel(
        group ? 'GML（组映射）· 从规定找分界' : 'SML（单映射）· 从原图找最近',
        band(c, 16, s.k, true) +
          ruler +
          band(v, 118, selected) +
          map
            .map((m, i) => {
              if (group && map[i + 1] === m) return '';
              let from = X(c[i]),
                to = X(v[m]),
                color = (group ? selected === m : i === s.k) ? blue : grid;
              return group ? arrow(to, 116, from, 44, color, 1.5) : arrow(from, 44, to, 116, color, 1.5);
            })
            .join('') +
          txt(200, 164, `映射 ${s.k} → ${selected}     映射误差 E = ${fix(err)}`, blue, 15.5) +
          repeat(3, (i) => {
            let j = b.map((x, k) => (x ? k : -1)).filter((x) => x >= 0)[i],
              h = 192 + i * 26;
            return (
              txt(20, h, `z${j}`, gray, 13, 'start', mono) +
              box(52, h - 7, (265 * b[j]) / 100, 14, 'none', ink, 1.2) +
              box(52, h - 4, 265 * out[j], 8, blue) +
              txt(382, h, `${fix(out[j])} / ${fix(b[j] / 100)}`, ink, 12.5, 'end', mono)
            );
          }),
        400,
        266,
      );
    }
    return (
      row(show(false), show(true)) +
      note(`上带 原始计数 ${a.join(' · ')}`, `下带 目标计数 ${b.join(' · ')}`, '黑框 目标概率　蓝条 实际概率')
    );
  },
  '直方图均衡化自动增强整幅图像、效果不易控制；直方图规定化则通过给定目标分布，有选择地增强特定灰度段的对比度。单映射（SML）由原始累积值向下找最近目标，简单直观但取整误差常较大；组映射（GML）由规定累积值反向划分原始分组边界，映射误差通常显著更小。',
  { hint: '顺着箭头观察累计概率分界', play: cycle('k', 8) },
);
