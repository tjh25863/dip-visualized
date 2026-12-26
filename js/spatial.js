'use strict';
const noise = (a, type, p) => {
  let R = rng(734);
  return a.map((v, i) => {
    let t = R();
    return clamp(
      round(
        type === '椒盐'
          ? t < p / 200
            ? 0
            : t < p / 100
              ? 255
              : v
          : type === '高斯'
            ? v + p * sqrt(-2 * Math.log(1 - t)) * cos(TAU * R())
            : type === '周期'
              ? v + p * cos((TAU * (5 * floor(i / N) + 11 * (i % N))) / N)
              : v,
      ),
    );
  });
};
function blur(a, w, kind) {
  let weight = raster(
      (x, y) =>
        kind === '均值' ? 1 : exp(-((x - w / 2 + 0.5) ** 2 + (y - w / 2 + 0.5) ** 2) / ((w * w) / 8)),
      w,
    ),
    den = sum(weight);
  return raster((x, y) => {
    let values = windowAt(a, x, y, w);
    return kind === '中值' ? med(values) : dot(values, weight) / den;
  });
}
let blurCache;
function cachedBlur(type, p, w, kind) {
  let key = [revision, type, p, w, kind].join(',');
  if (blurCache?.key === key) return blurCache;
  let a = noise(getImage('阶跃边缘'), type, p),
    b = blur(a, w, kind);
  blurCache = { key, a, b };
  return blurCache;
}
lesson(
  '3-1',
  '平滑滤波与细节损失',
  '在明暗分界线上加入噪声。均值滤波把窗口内所有像素平摊；加权平均（高斯）给中心附近更大权值；中值滤波先排序再取中间值，孤立的极端噪点会被自然排除。沿蓝线剖面对比三种平滑滤波器的表现。',
  tex`\bar f=\frac{1}{mn}\sum_{(i,j)\in S}f(i,j),\qquad \tilde f=\operatorname{median}_{(i,j)\in S} f(i,j)`,
  [
    choice('type', '噪声', '椒盐|高斯|无'),
    range('p', '密度 % / 标准差', 0, 60, 18),
    choice('w', '窗口边长', '3|5|7'),
    choice('kind', '方法', '中值|均值|高斯'),
    range('x', '剖面行', 0, 127, 64),
  ],
  (s) => {
    let w = +s.w,
      { a, b } = cachedBlur(s.type, s.p, w, s.kind),
      values = windowAt(a, s.x, s.y, w),
      k = s.x * N + s.y;
    return (
      row(
        photo(
          '含噪输入',
          a,
          line(20, 3 + (s.x * 220) / N, 240, 3 + (s.x * 220) / N, blue, 1) + markPixel(s, w),
        ),
        panel(
          `邻域 · (${s.x}, ${s.y})`,
          matrix(values, w, 20, 3, 220 / w, (i) => i === (w * w) >> 1),
          260,
          228,
        ),
        photo(s.kind + '滤波', b, markPixel(s, w)),
      ) +
      svg(
        780,
        145,
        plot(
          [
            [a.slice(s.x * N, s.x * N + N), gray],
            [b.slice(s.x * N, s.x * N + N), blue],
          ],
          {
            w: 780,
            h: 145,
            probe: s.y,
            hig: 255,
            hit: 'pos',
            legendItems: [
              ['含噪输入', gray],
              [s.kind + '输出', blue],
            ],
          },
        ),
        '行剖面',
      ) +
      note(
        `输入 ${a[k]}`,
        `${s.kind}输出 <b>${fix(b[k])}</b>`,
        `窗口均值 ${fix(mean(values))}`,
        `窗口中值 ${med(values)}`,
      )
    );
  },
  '线性平滑滤波器（均值、加权平均）系数全正且和为 1：模板尺寸越大，去噪效果越强，但图像越模糊、边缘细节损失越多。非线性平滑滤波器（中值滤波）对脉冲（椒盐）噪声极有效，既能消除孤立噪点又能较好保持边缘轮廓，但尺寸小于模板一半的细线（如电路板细走线）也会被滤除。',
  {
    hint: '共享图像 · 拖动窗口或剖面探针',
    init: { y: 64 },
    shared: true,
    hit: { pixel: pixHit, pos: setpoint('y', 128) },
    example: { kind: '均值', w: '7', type: '无' },
  },
);
const sampleMatrix = [5, 5, 1, 6, 4, 7, 5, 2, 7, 7, 5, 8, 16, 7, 5, 6, 16, 8, 23, 6, 9, 8, 1, 4, 5];
function calcWindow(a, kind, flipped, j) {
  let x = floor(j / 3) + 1,
    y = (j % 3) + 1,
    v = windowAt(a, x, y, 3, 5),
    isMedian = kind === '十字中值',
    grad = ['Sobel', 'Prewitt'].includes(kind);
  let k = (isMedian ? [0, 1, 0, 1, 1, 1, 0, 1, 0] : kernels[kind]).slice();
  if (flipped) k.reverse();
  let h = transpose(k),
    active = v.filter((_, i) => k[i]).sort((a, b) => a - b),
    gx = dot(v, k),
    gy = dot(v, h);
  return {
    v,
    k,
    h,
    active,
    gx,
    gy,
    isMedian,
    grad,
    out: isMedian ? med(active) : grad ? abs(gx) + abs(gy) : gx,
  };
}
lesson(
  '3-2',
  '滑动模板、互相关与卷积',
  '选一个输出格子，回到它在原矩阵中的 3 × 3 窗口。按图中方向直接相乘求和得到互相关，先把模板旋转 180° 再做同样运算得到卷积。用不对称的 Sobel 模板比较符号。',
  tex`(f*h)(x,y)=\sum_{i,j}f(x-i,y-j)\,h(i,j)`,
  [
    choice('kind', '模板', 'Sobel|Prewitt|拉普拉斯|十字中值|锐化'),
    choice('mode', '线性步骤', '互相关|卷积'),
    choice('axis', '分量', '行方向 x|列方向 y'),
  ],
  (s) => {
    let result = seq(9, (j) => calcWindow(sampleMatrix, s.kind, s.mode === '卷积', j)),
      { v, k, h, gx, gy, grad, out, active, isMedian } = result[s.j],
      dx = s.j % 3,
      dy = floor(s.j / 3),
      showY = grad && s.axis[0] === '列',
      mask = showY ? h : k;
    let theta = Math.atan2(gx, gy);
    return (
      row(
        panel(
          '输入 · 5 × 5',
          matrix(
            sampleMatrix,
            5,
            20,
            8,
            40,
            (i) => abs((i % 5) - dx - 1) <= 1 && abs(floor(i / 5) - dy - 1) <= 1,
          ) + box(20 + dx * 40, 8 + dy * 40, 120, 120, 'none', blue, 2),
          240,
          222,
        ),
        panel(
          isMedian ? '十字选区' : grad ? (showY ? '模板 Gy（列差分）' : '模板 Gx（行差分）') : '模板系数',
          matrix(mask, 3, 48, 8, 48, (i) => isMedian && k[i]) +
            (grad
              ? hypot(gx, gy) > 0
                ? arrow(
                    120 - 21 * cos(theta),
                    178 - 21 * sin(theta),
                    120 + 21 * cos(theta),
                    178 + 21 * sin(theta),
                    blue,
                    2,
                    8,
                  ) + txt(120, 211, s.mode === '卷积' ? '翻转后响应向量 (Gx, Gy)' : '梯度向量 (Gx, Gy)', blue, 11.5)
                : txt(120, 188, '零梯度', gray, 12.5)
              : ''),
          240,
          224,
        ),
        panel(
          '有效输出 · 3 × 3',
          matrix(
            result.map((r) => r.out),
            3,
            36,
            24,
            56,
            (i) => i === s.j,
          ) + zone('pick', 36, 24, 168, 168),
          240,
          222,
        ),
      ) +
      note(
        isMedian
          ? `排序 [${active.join(', ')}] → <b>${out}</b>`
          : `${v
              .map((a, i) => (mask[i] ? `${a}×(${mask[i]})` : ''))
              .filter(Boolean)
              .join(' + ')} = <b>${showY ? gy : gx}</b>`,
        grad
          ? `Gx = ${gx}　Gy = ${gy}　|Gx| + |Gy| = <b>${out}</b>`
          : isMedian
            ? '非线性排序，不使用乘加'
            : '模板系数和 ' + sum(k),
      )
    );
  },
  '蓝箭头表示当前模板响应向量 (Gₓ, Gᵧ)：互相关时指向灰度增加最快的方向，卷积将模板旋转 180° 后两个分量均反号、箭头随之反向，但城市街区幅度 |Gₓ| + |Gᵧ| 保持不变。拉普拉斯模板系数和为 0，在平滑恒定区域输出为 0；十字中值属于非线性排序滤波，只取 5 个有效位置排序取中值。',
  {
    init: { j: 4 },
    hint: '点击输出矩阵，查看对应的输入窗口',
    play: cycle('j', 9),
    hit: { pick: (s, x, y) => (s.j = floor(2.999 * y) * 3 + floor(2.999 * x)) },
  },
);
let localCache;
function cachedLocalStats(a) {
  if (localCache?.rev === revision) return localCache;
  let [M, D] = stats(a),
    cf = cdf(hist(a)),
    local = raster((x, y) => stats(windowAt(a, x, y, 3)));
  localCache = { rev: revision, a, M, D, cf, local, eq: a.map((x) => 255 * cf[x]) };
  return localCache;
}
function tintedBitmap(a, mask, x, y, w) {
  let cv = document.createElement('canvas');
  cv.width = cv.height = N;
  let ctx = cv.getContext('2d'),
    data = ctx.createImageData(N, N);
  a.forEach((v, i) => {
    data.data[4 * i] = mask[i] ? round(v * 0.6 + 29 * 0.4) : v;
    data.data[4 * i + 1] = mask[i] ? round(v * 0.6 + 78 * 0.4) : v;
    data.data[4 * i + 2] = mask[i] ? round(v * 0.6 + 216 * 0.4) : v;
    data.data[4 * i + 3] = 255;
  });
  ctx.putImageData(data, 0, 0);
  return `<image x="${x}" y="${y}" width="${w}" height="${w}" preserveAspectRatio="none" href="${cv.toDataURL()}"/>`;
}
lesson(
  '3-3',
  '局部统计增强 · 看清暗处的钨丝',
  '全局直方图均衡化把整幅图一起拉伸，反而难以突出阴影里的细微钨丝。局部增强先对每个像素的 3 × 3 邻域计算局部均值 m_S 和局部标准差 σ_S：既要够暗（m_S ≤ k₀M_G），又要有适度起伏（k₁D_G ≤ σ_S ≤ k₂D_G），同时满足才把灰度乘以增益 E。',
  tex`m_S\le k_0M_G,\qquad k_1D_G\le \sigma_S\le k_2D_G`,
  [
    range('e', '增益 E', 1, 8, 4, 0.5),
    range('k', '亮度 k₀', 0.1, 1, 0.4, 0.05),
    range('l', '下界 k₁', 0, 0.2, 0.02, 0.01),
    range('h', '上界 k₂', 0.2, 1, 0.4, 0.05),
  ],
  (s) => {
    let { a, M, D, local, eq } = cachedLocalStats(getImage('钨丝')),
      i = s.x * N + s.y;
    let mask = local.map(([m, d]) => m <= s.k * M && d >= s.l * D && d <= s.h * D),
      b = a.map((v, j) => (mask[j] ? clamp(v * s.e) : v));
    return (
      row(
        panel('蓝色 · 满足条件的局部区域', tintedBitmap(a, mask, 20, 3, 220) + markPixel(s), 260, 228),
        photo('全局直方图均衡化', eq),
        photo('局部统计增强', b, markPixel(s)),
      ) +
      note(
        `局部均值 m = ${fix(local[i][0])} ≤ ${fix(s.k * M)} ${local[i][0] <= s.k * M ? '✓' : '×'}`,
        `局部标准差 σ = ${fix(local[i][1])}，区间 [${fix(s.l * D)}, ${fix(s.h * D)}]`,
        `(${s.x}, ${s.y})　${a[i]} → <b>${b[i]}</b>`,
      )
    );
  },
  '相比全局直方图均衡化，局部增强多了一个「选取局部区域」的步骤，直接利用邻域均值和标准差精准提亮暗部纹理，同时避免把原本清晰的区域过度拉白。设置标准差下界 k₁ 可排除纯平坦背景，设置上界 k₂ 可保护原本对比度足够的边缘。',
  {
    init: { x: 106, y: 110 },
    hit: { pixel: pixHit },
    shared: true,
    hint: '共享图像 · 在两侧图像上拖动取样',
    example: { e: 8, k: 1, h: 1 },
  },
);
function edge2d(a, op) {
  if (op === 'Sobel' || op === 'Prewitt') {
    let kx = kernels[op],
      ky = transpose(kx);
    return raster((x, y) => {
      let v = windowAt(a, x, y, 3);
      return clamp(abs(dot(v, kx)) + abs(dot(v, ky)));
    });
  }
  let k = op === '拉普拉斯 8 邻域' ? [1, 1, 1, 1, -8, 1, 1, 1, 1] : kernels['拉普拉斯'];
  if (op === '拉普拉斯锐化')
    return raster((x, y, i) => clamp(a[i] - dot(windowAt(a, x, y, 3), k)));
  return raster((x, y) => clamp(128 + dot(windowAt(a, x, y, 3), k)));
}
lesson(
  '4-1',
  '从灰度剖面到边缘',
  '沿一行穿过边缘，用相邻样本之差近似一阶微分，再求一次差近似二阶微分。一阶微分在边缘处取极值，二阶微分在边缘处过零。也可以切换为「2D 边缘与锐化」，在真实图像上对比 Prewitt、Sobel、拉普拉斯边缘提取与空域锐化，观察先平滑再去噪的效果。',
  tex`\Delta f_i=f_{i+1}-f_i,\qquad \Delta^2 f_i=f_{i+1}-2f_i+f_{i-1}`,
  [
    choice('view', '观察视图', '1D 灰度剖面|2D 边缘与锐化'),
    choice('type', '边缘', '阶跃|斜坡|脉冲|屋顶'),
    choice('op', '2D 算子', 'Sobel|Prewitt|拉普拉斯 4 邻域|拉普拉斯 8 邻域|拉普拉斯锐化'),
    range('p', '噪声幅度', 0, 30, 0),
    range('k', '探针', 0, 80, 40),
  ],
  (s) => {
    if (s.view === '2D 边缘与锐化') {
      let base = getImage('建筑'),
        noisy = s.p > 0 ? noise(base, '高斯', s.p) : base,
        smooth = blur(noisy, 3, '高斯'),
        rawOut = edge2d(noisy, s.op),
        cleanOut = edge2d(smooth, s.op);
      return (
        row(
          photo(s.p > 0 ? `含噪输入（σ = ${s.p}）` : '原始输入图像', noisy),
          photo(`直接 ${s.op}`, rawOut),
          photo(`先 3×3 高斯平滑再 ${s.op}`, cleanOut),
        ) +
        note(
          s.op === '拉普拉斯锐化'
            ? '锐化公式 g = f − ∇²f（叠加负拉普拉斯突出边缘）'
            : s.op.startsWith('拉普拉斯')
              ? '二阶算子各向同性，零响应为中灰，对噪声有双倍放大'
              : '一阶梯度算子 |Gₓ| + |Gᵧ|，沿正交方向自带平滑抑噪',
          s.p > 0 ? '先平滑再求导可大幅减少虚假边缘' : '调大「噪声幅度」对比中图与右图的抗噪差异',
        )
      );
    }
    let R = rng(),
      a = seq(81, (i) => {
        let x = i - 40;
        return round(
          34 +
            180 *
              {
                阶跃: +(x >= 0),
                斜坡: clamp((x + 9) / 18, 0, 1),
                脉冲: +(x === 0),
                屋顶: max(0, 1 - abs(x) / 11),
              }[s.type] +
            s.p * (R() - 0.5) * 2,
        );
      }),
      b = a.map((v, i) => (a[i + 1] ?? v) - v),
      c = b.map((v, i) => v - (b[i - 1] ?? v));
    let width = matchMedia('(max-width:680px)').matches ? 360 : 680,
      px = (idx) => 105 + ((width - 120) * idx) / 80;
    const annot = (i) => {
      if (s.p > 0) return '';
      if (i === 1 && (s.type === '阶跃' || s.type === '斜坡'))
        return pillTxt(px(40) + 12, 24, '极值（定位边缘）', blue, 11.5, 'start');
      if (i === 2 && (s.type === '阶跃' || s.type === '斜坡'))
        return dotAt(px(39.5), 48, 4.5, white, red, 1.8) + pillTxt(px(40) + 14, 30, '过零点（精确定位）', red, 11.5, 'start');
      return '';
    };
    return (
      [a, b, c]
        .map((v, i) =>
          svg(
            width,
            115,
            txt(48, 48, ['灰度剖面', '一阶微分', '二阶微分'][i], [ink, blue, red][i], 13.5, 'middle', sans, 'font-weight="600"') +
              plot([[v, [ink, blue, red][i]]], {
                x: 105,
                w: width,
                h: 115,
                probe: s.k,
                hit: 'probe',
                hig: i ? max(20, ...v.map(abs)) : 255,
                l: i ? -max(20, ...v.map(abs)) : 0,
              }) +
              annot(i),
            ['灰度', '一阶', '二阶'][i],
          ),
        )
        .join('') + note(`灰度 f = ${a[s.k]}`, `一阶差分 Δf = ${b[s.k]}`, `二阶差分 Δ²f = ${c[s.k]}`)
    );
  },
  '边缘对应灰度的阶跃变化或屋顶变化：一阶微分在边缘处取极值（峰值），二阶微分在边缘附近发生符号翻转（过零点），常用于精确定位。但微分算子——尤其是二阶微分——对噪声极为敏感，噪声会制造大量虚假过零点，因此检测边缘前一般先对图像平滑去噪。',
  {
    shared: true,
    hint: '共享图像 · 拖动竖线，或切换 2D 边缘与锐化视图',
    hit: { probe: setpoint('k', 81) },
    example: { view: '2D 边缘与锐化', op: '拉普拉斯 4 邻域', p: 16 },
  },
);
lesson(
  '4-2',
  'Otsu 阈值与类间方差',
  '把灰度不超过 t 的像素分到第一类，其余像素分到第二类。拖动阈值，查看二值图和两类的分离程度。总方差固定时，最大类间方差也对应最小类内方差。',
  tex`\sigma_B^2=w_1 w_2(\mu_1-\mu_2)^2,\qquad \sigma_T^2=\sigma_w^2+\sigma_B^2`,
  [
    range('t', '手动阈值', 0, 255, 125),
    choice('mode', '取值', '手动|自动最优'),
    choice('scene', '图像', '双目标|共享图像'),
    range('p', '光照梯度', 0, 190, 60),
  ],
  (s) => {
    let a = s.scene === '双目标' ? uneven(s.p) : getImage(),
      h = hist(a),
      { best, between: b, within: w } = otsu(h),
      t = s.mode === '手动' ? s.t : best;
    let ratio = w.map((v, i) => (v > 1e-7 ? b[i] / v : 0));
    return (
      row(
        photo('输入图像', a),
        panel(
          '灰度直方图 · 暗组 C₁ / 亮组 C₂',
          plot([[h, gray]], {
            bars: true,
            probe: t,
            h: 230,
            hit: 't',
            barColor: (i) => (i <= t ? '#64748b' : '#93c5fd'),
            vlines: t !== best ? [[best, green, `t*=${best}`, '4 3']] : [],
          }),
          300,
          230,
        ),
        photo(
          `二值分割 · t = ${t}`,
          a.map((v) => (v > t ? 255 : 0)),
        ),
      ) +
      row(
        panel(
          '类间方差 σ²B 与 类内方差 σ²w',
          plot(
            [
              [b, blue],
              [w, red, '6 3'],
            ],
            {
              probe: t,
              hit: 't',
              vlines: [[best, green, `最优 t*=${best}`, '4 3', 'bottom']],
              legendItems: [
                ['类间 σ²B', blue],
                ['类内 σ²w', red, '6 3'],
              ],
            },
          ),
          300,
          200,
        ),
        panel(
          '判据比值 σ²B / σ²w（越大越好）',
          plot([[ratio, green]], { probe: t, hit: 't', vlines: [[best, green, `t*=${best}`, '4 3']] }),
          300,
          200,
        ),
      ) +
      note(
        `最佳阈值 t* = <b>${best}</b>`,
        `当前 t = ${t}`,
        `<span style="color:${blue}">类间方差 σ²B = ${fix(b[t])}</span>`,
        `<span style="color:${red}">类内方差 σ²w = ${fix(w[t])}</span>`,
        `比值 σ²B / σ²w = ${w[t] > 1e-7 ? fix(ratio[t]) : '未定义'}`,
      )
    );
  },
  '最大类间方差法（Otsu 大津法）在总方差 σ²T 固定时，使组间（类间）方差 σ²B 最大等价于使组内（类内）方差 σ²w 最小，也等价于使比值 σ²B / σ²w 最大。但当光照梯度增大时，即便取到最佳阈值，暗处目标与亮处背景仍会分错——这是因为基于阈值的分割忽略了图像的空间几何结构。',
  {
    hint: '拖动曲线或切换到自动最优',
    shared: true,
    change: (s, k) => {
      if (k === 't') s.mode = '手动';
    },
    hit: {
      t: (s, x) => {
        s.mode = '手动';
        s.t = round(x * 255);
      },
    },
    example: { mode: '自动最优', scene: '双目标', p: 185 },
  },
);

function level(s) {
  let a = (s.rot * PI) / 180,
    c = cos(a),
    d = sin(a),
    t = 0.08 + (0.86 * s.t) / 100;
  let phi = (x, y) => exp(-4 * ((x - 0.58) ** 2 + y * y)) + exp(-4 * ((x + 0.58) ** 2 + y * y)) - t;
  let proj = (x, y, z) => [199 + 94 * (c * x - d * y), 132 + 39 * (d * x + c * y) - 89 * z];
  let xy = (i, j) => [(j / 48 - 0.5) * 2.9, (i / 48 - 0.5) * 2.9],
    p = (i, j) => {
      let [x, y] = xy(i, j);
      return proj(x, y, phi(x, y));
    };
  let z = path(
      [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ].map(([x, y]) => proj(x * 1.3, y * 1.3, 0)),
      blue,
      1,
      pale,
    ),
    cut = '',
    flat = '';
  for (let i = 0; i < 48; i++) {
    z +=
      path(
        seq(49, (j) => p(i, j)),
        gray,
        0.85,
      ) +
      path(
        seq(49, (j) => p(j, i)),
        gray,
        0.85,
      );
    for (let j = 0; j < 48; j++) {
      let q = [xy(i, j), xy(i, j + 1), xy(i + 1, j + 1), xy(i + 1, j)],
        hits = [];
      for (let k = 0; k < 4; k++) {
        let A = q[k],
          B = q[(k + 1) % 4],
          u = phi(...A),
          v = phi(...B);
        if (u > 0 !== v > 0) hits.push(A.map((e, l) => e + ((B[l] - e) * u) / (u - v)));
      }
      if (hits.length === 2) {
        cut += path(
          hits.map(([x, y]) => proj(x, y, 0)),
          blue,
          3,
        );
        flat += path(
          hits.map(([x, y]) => [199 + x * 110, 151 + y * 110]),
          blue,
          3,
        );
      }
    }
  }
  const splitCount = phi(0, 0) > 0 ? 1 : 2;
  return (
    row(
      panel(
        '高一维水平集曲面 φ(x, y) 与 z = 0 截面',
        z + cut + pillTxt(324, 244, 'z = 0 截面', blue, 12, 'end'),
        400,
        305,
      ),
      panel(
        '零水平集轮廓 C = { φ = 0 }（俯视）',
        gridAt(64, 16, 10, 10, 27) +
          flat +
          pillTxt(
            200,
            295,
            splitCount === 1 ? '当前：1 条闭合轮廓（两峰仍相连）' : '已自然分裂为 2 条独立闭合轮廓',
            splitCount === 1 ? gray : blue,
            12,
          ),
        400,
        305,
      ),
    ) +
    note(
      `截取高度 ${fix(t, 3)}`,
      `鞍点处 φ(0, 0) = ${fix(phi(0, 0), 3)}`,
      `闭合轮廓 <b>${splitCount} 条</b>`,
    )
  );
}
lesson(
  '4-3',
  '水平集与轮廓分裂',
  '把一条曲线表示成曲面与零平面的交线。这里用两个高斯峰构造一个可控曲面，逐渐降低曲面，观察两个峰之间的鞍点如何穿过零平面。',
  tex`C(t)=\{(x,y):\phi(x,y,t)=0\}`,
  [range('t', '演化', 0, 100, 38), range('rot', '方位角', -70, 70, 32, 1, '°')],
  level,
  '水平集属于基于能量泛函的几何活动轮廓方法：用高一维连续曲面的零水平集隐式表达平面闭合曲线。只需随时间演化函数 φ 的高度，闭合轮廓便能自然分裂或合并，轻松应对复杂拓扑结构变化，无需手动拆点或重连曲线参数。',
  { hint: '播放演化，或旋转曲面观察交线', play: cycle('t', 101), delay: 90 },
);
// Regional data fitting comparison via alternating labels and regional means.
function regionFit(a, local, steps) {
  let u = raster((x, y) => +(hypot(x - 64, abs(y - 64) - 32) < 15));
  let area = (a) => {
    let I = new Float64Array(129 * 129);
    for (let x = 1; x <= 128; x++)
      for (let y = 1; y <= 128; y++) {
        let j = x * 129 + y;
        I[j] = a[(x - 1) * 128 + y - 1] + I[j - 1] + I[j - 129] - I[j - 130];
      }
    return raster((x, y) => {
      let t = max(x - 28, 0) * 129,
        b = min(x + 29, N) * 129,
        l = max(0, y - 28),
        r = min(y + 29, N);
      return I[b + r] + I[t + l] - I[b + l] - I[t + r];
    });
  };
  let counts = local && area(a.map(() => 1)),
    sums = local && area(a);
  for (let t = 0; t < steps; t++) {
    let inside = u.map((v, i) => v * a[i]),
      sz = sum(u),
      m1 = sum(inside) / (sz || 1),
      m0 = (sum(a) - sum(inside)) / (N * N - sz || 1),
      count = local && area(u),
      total = local && area(inside);
    u = raster((x, y, i) => {
      let diff = (b, c) => (a[i] - b) ** 2 - (a[i] - c) ** 2,
        score = diff(m1, m0);
      if (local) {
        let n = count[i],
          m = counts[i] - n;
        score += 9 * diff(n ? total[i] / n : m1, m ? (sums[i] - total[i]) / m : m0);
      }
      let adj = u[idx(x - 1, y)] + u[idx(x + 1, y)] + u[idx(x, y + 1)] + u[idx(x, y - 1)];
      return +(score + 150 * (2 - adj) < 0);
    });
  }
  return u.map((v) => 255 * v);
}
lesson(
  '4-4',
  'CV 与 LCV 的区域拟合',
  '两个圆形目标具有相同的反射特性，但光照随位置渐变。CV 用整个内外区域的均值描述目标和背景。LCV 的思路是在全局误差之外考虑局部拟合误差。',
  tex`E_{\rm fit}=E_{\rm global}+\lambda E_{\rm local}`,
  [range('a', '光照梯度', 0, 170, 120), range('iter', '迭代次数', 0, 12, 4)],
  (s) => {
    let a = uneven(s.a);
    return row(
      photo('光照不均的目标', a),
      photo('仅全局拟合', regionFit(a, false, s.iter)),
      photo('全局与局部联合', regionFit(a, true, s.iter)),
    );
  },
  'CV（Chan-Vese）模型属于区域型水平集方法，假设目标与背景内部灰度分别近似均匀，因此不能准确分割存在灰度不均匀（光照渐变）的图像。LCV（Local Chan-Vese）模型属于混合型水平集方法，融合了全局保真项与局部保真项，在较小局部窗口内灰度仍近似均匀，从而有效克服灰度不均匀效应。本图用离散区域拟合直观对比两种保真项的差异。',
  { play: cycle('iter', 13), hint: '从第 0 步查看两种方法的相同初值' },
);
