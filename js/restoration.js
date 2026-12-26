'use strict';
const mse = (x, y) => mean(x.map((v, i) => (v - y[i]) ** 2));
lesson(
  '8-1',
  '图像退化、复原与周期噪声滤波',
  '图像增强与图像复原目的相似（都是改善图像质量），但本质不同：增强是主观过程，不考虑降质原因；复原是客观过程，根据退化模型 g = h ∗ f + η 做逆向估计，追求恢复原始图像的最优估值。周期噪声在频谱上呈关于原点对称的亮点，可对比频域陷波与带阻滤波的复原差异。',
  tex`g=h*f+\eta,\qquad \widehat F=H_{\rm notch}\,G`,
  [
    choice('type', '噪声', '周期|高斯|椒盐'),
    range('p', '幅度 / σ / 密度 %', 0, 75, 38),
    choice('mode', '滤波', '陷波|带阻|中值|均值'),
    range('r', '阻带半径', 0, 9, 1),
  ],
  (s) => {
    let a = getImage(),
      b = noise(a, s.type, s.p),
      dif = b.map((v, i) => v - a[i]),
      f = fft2(b);
    let h = transfer(
      (d, x, y) =>
        +(s.mode === '带阻'
          ? abs(d - hypot(s.u, s.v)) > s.r
          : min(hypot(x - s.u, y - s.v), hypot(x + s.u, y + s.v)) > s.r),
    );
    let spatial = ['中值', '均值'].includes(s.mode),
      out = (spatial ? blur(b, 3, s.mode) : filtered(f, h)).map((v) => clamp(v));
    let r0 = hypot(s.u, s.v),
      rIn = (max(0, r0 - s.r) * 220) / N,
      rOut = ((r0 + s.r) * 220) / N,
      cross = line(20, 114, 240, 114, '#64748b', 0.8, '3 3') + line(131, 3, 131, 223, '#64748b', 0.8, '3 3');
    let overlay =
      cross +
      (spatial
        ? ''
        : s.mode === '带阻'
          ? dotAt(131, 114, (rIn + rOut) / 2, 'none', '#ef444455', max(2, rOut - rIn)) +
            dotAt(131, 114, rOut, 'none', red, 1.3) +
            (rIn > 1 ? dotAt(131, 114, rIn, 'none', red, 1.3) : '')
          : [1, -1]
              .map((k) =>
                dotAt(
                  131 + (220 * k * s.v) / N,
                  114 + (220 * k * s.u) / N,
                  max(4, ((s.r + 0.5) * 220) / N),
                  '#ef444433',
                  red,
                  1.6,
                ),
              )
              .join('')) +
      zone('pick', 20, 3, 220, 220);
    return (
      row(photo('原图 f', a), photo('退化观测 g', b), photo(s.mode + '复原', out)) +
      row(
        photo('观测频谱 · 点选中心', spec(f), overlay, true),
        photo('噪声频谱', spec(fft2(dif)), '', true),
        panel(
          '噪声直方图 · 截断后残差',
          plot(
            [
              [
                hist(
                  dif.map((v) => (v + 255) / 2),
                  64,
                ),
                blue,
              ],
            ],
            {
              bars: true,
              ticks: [
                [0, -255],
                [32, 0],
                [63, 255],
              ],
              x: 45,
              h: 225,
            },
          ),
          300,
          230,
        ),
      ) +
      note(`中心 ±(${s.u}, ${s.v})`, `均方误差 ${fix(mse(a, b))} → <b>${fix(mse(a, out))}</b>`)
    );
  },
  '因傅里叶频谱具有共轭对称性，陷波滤波器必须成对关于原点对称出现，只精准阻断干扰频点邻域；带阻滤波器则会把半径相近的一整圈频率全部削弱，容易误伤正常纹理。高斯噪声分布在全频谱，脉冲（椒盐）噪声则更适合在空域用排序滤波器复原。',
  {
    shared: true,
    hint: '共享图像 · 在观测频谱中选择一对频点',
    init: { u: 5, v: 11 },
    hit: {
      pick: (s, x, y) => {
        s.u = clamp(round(y * N) - 64, -63, 63);
        s.v = clamp(round(x * N) - 64, -63, 63);
      },
    },
    example: { mode: '带阻', r: 8, type: '周期' },
  },
);
let adaptiveCache;
function adaptiveImages(a, p, maxW) {
  let key = [revision, p, maxW].join(',');
  if (adaptiveCache?.key === key) return adaptiveCache;
  let noisy = noise(a, '椒盐', p),
    out = [],
    map = [];
  for (let i = 0; i < a.length; i++) {
    let r = adapt(noisy, floor(i / N), i % N, maxW).at(-1);
    out.push(r.out);
    map.push({ 3: 55, 5: 150, 7: 240 }[r.w]);
  }
  adaptiveCache = { key, noisy, out, map, fixed: blur(noisy, maxW, '中值') };
  return adaptiveCache;
}
function adaptiveStep(s, d) {
  let { noisy } = adaptiveImages(getImage('电路板'), s.p, +s.w),
    t = adapt(noisy, s.x, s.y, +s.w);
  s.j = (s.j + d + t.length + 1) % (t.length + 1);
}
lesson(
  '8-2',
  '自适应中值滤波与动态扩窗',
  '普通中值会对所有像素执行相同的排序替换。自适应中值先判断窗口的中值能否摆脱极端值，再判断中心像素是否需要替换。点击一个噪点，逐步查看 A 层与 B 层判断。',
  tex`\mathrm{A}:\ z_{\min}<z_{\rm med}<z_{\max},\qquad \mathrm{B}:\ z_{\min}<z_{xy}<z_{\max}`,
  [
    range('p', '椒盐总密度', 1, 85, 50, 1, '%'),
    choice('w', '最大窗口', '3|5|7', '7'),
    range('x', '行 x', 0, 127, 65),
    range('y', '列 y', 0, 127, 33),
  ],
  (s) => {
    let { noisy, out, fixed, map } = adaptiveImages(getImage('电路板'), s.p, +s.w),
      t = adapt(noisy, s.x, s.y, +s.w),
      r = t[min(s.j, t.length - 1)],
      { w, lo, m, hi, ok, v, keep } = r,
      done = s.j >= t.length;
    let verdict = done
      ? ok
        ? keep
          ? 'B 通过，保留中心'
          : 'B 未通过，使用中值'
        : '窗口已达上限，使用中值'
      : ok
        ? 'A 通过，进入 B 层'
        : w < +s.w
          ? 'A 未通过，扩大窗口'
          : 'A 未通过，已达上限';
    let traces = t
      .slice(0, s.j + 1)
      .map((r) => r.w + '×' + r.w)
      .join(' → ');
    return (
      row(
        photo('含噪图 · 点选像素', noisy, markPixel(s, w), true),
        panel(
          `当前窗口 ${w} × ${w}`,
          matrix(windowAt(noisy, s.x, s.y, w), w, 20, 3, 220 / w, (i) => i === (w * w) >> 1),
          260,
          228,
        ),
        photo('窗口尺寸 · 亮处更大', map, markPixel(s, w), true),
      ) +
      note(
        traces,
        `最小 ${lo}　中值 ${m}　最大 ${hi}`,
        `<b>${verdict}</b>`,
        done ? `中心 ${v} → ${r.out}` : `中心 ${v}`,
      ) +
      row(photo('固定 ' + s.w + ' × ' + s.w, fixed), photo('自适应输出', out))
    );
  },
  '传统中值滤波器只适合低密度脉冲噪声（p_a, p_b < 0.2），噪声太密时不得不开大窗口导致画面糊成一团。自适应中值滤波器分两步决策：A 层先判断中值 z_med 是否为非脉冲，否则动态扩窗至上限 S_max；B 层再判断原中心 z_xy 是否非脉冲，若非脉冲则原样保留——从而在滤除高密度椒盐噪声的同时尽可能保持图像细节。',
  {
    shared: true,
    hint: '共享图像 · 逐步查看所选像素的判断',
    init: { j: 0 },
    change: (s) => (s.j = 0),
    hit: {
      pixel: (s, x, y) => {
        pixHit(s, x, y);
        s.j = 0;
      },
    },
    play: adaptiveStep,
    delay: 1050,
  },
);
let alphaCache;
function mixedNoise(a, mode, p) {
  let R = rng(913);
  return a.map((v) => {
    let u = R();
    if (mode === '均匀噪声') return clamp(round(v + (u * 2 - 1) * p * 1.73));
    if (mode === '高斯噪声') return clamp(round(v + p * sqrt(-2 * Math.log(1 - u)) * cos(TAU * R())));
    if (mode === '椒盐噪声') return u < p / 200 ? 0 : u < p / 100 ? 255 : v;
    // 高斯 + 椒盐混合
    if (u < p / 400) return 0;
    if (u < p / 200) return 255;
    let g = p * 0.75 * sqrt(-2 * Math.log(1 - R())) * cos(TAU * R());
    return clamp(round(v + g));
  });
}
function cachedAlpha(mode, p, d) {
  let key = [revision, mode, p, d].join(',');
  if (alphaCache?.key === key) return alphaCache;
  let a = getImage('摄影师'),
    noisy = mixedNoise(a, mode, p),
    dif = noisy.map((v, i) => v - a[i]),
    out = raster((x, y) => alphaTrim(windowAt(noisy, x, y, 3), d)),
    avg = blur(noisy, 3, '均值'),
    md = blur(noisy, 3, '中值');
  alphaCache = { key, a, noisy, dif, out, avg, md };
  return alphaCache;
}
lesson(
  '8-3',
  '噪声概率密度与阿尔法均值滤波',
  '不同成像退化对应不同的噪声概率密度分布（PDF）：高斯噪声呈对称钟形，均匀噪声在区间内平坦分布，椒盐噪声在黑白两端呈脉冲尖峰。修正后的阿尔法均值滤波器先把 3 × 3 窗口排序，首尾各删去 d/2 个极端值再求平均，在混合噪声下兼顾均值与中值之长。',
  tex`\hat f(x,y)=\frac{1}{mn-d}\sum_{(s,t)\in S_{\rm trim}}g(s,t),\qquad d\in\{0,2,4,6,8\}`,
  [
    choice('mode', '噪声模型', '高斯+椒盐混合|高斯噪声|均匀噪声|椒盐噪声'),
    range('p', '噪声强度', 6, 45, 22),
    choice('d', '首尾切除总数 d', '0|2|4|6|8', '4'),
  ],
  (s) => {
    let d = +s.d,
      { a, noisy, dif, out, avg, md } = cachedAlpha(s.mode, s.p, d),
      h = hist(
        dif.map((v) => clamp(round((v + 255) / 2))),
        64,
      );
    let hMax = max(1, ...h),
      sig = max(4, s.p * (s.mode === '高斯+椒盐混合' ? 0.75 : 1)),
      half = s.p * 1.73;
    let pdfCurve = seq(64, (i) => {
      let z = (i - 31.5) * 8;
      if (s.mode === '均匀噪声') return abs(z) <= half ? hMax * 0.72 : 0;
      if (s.mode === '椒盐噪声') return i <= 2 || i >= 61 ? hMax * 0.8 : 0;
      return hMax * 0.85 * exp(-(z * z) / (2 * sig * sig));
    });
    return (
      row(
        photo(`含噪输入 · ${s.mode}`, noisy),
        panel(
          '残差分布（蓝柱）与理论 PDF 轮廓（红线）',
          plot(
            [[h, '#93c5fd']],
            {
              bars: true,
              h: 224,
              x: 44,
              ticks: [
                [0, -255],
                [32, 0],
                [63, 255],
              ],
            },
          ) +
            plot([[pdfCurve, red]], {
              h: 224,
              x: 44,
              hig: hMax,
              l: 0,
              labels: false,
              ticks: [],
            }),
          300,
          228,
        ),
        photo(`阿尔法均值滤波（d = ${d}）`, out),
      ) +
      row(photo('算术均值（等价 d = 0）', avg), photo('中值滤波（等价 d = 8）', md)) +
      note(
        `每窗保留 ${9 - d} / 9 个样本`,
        `退化 MSE ${fix(mse(a, noisy))}`,
        `均值 MSE ${fix(mse(a, avg))}`,
        `中值 MSE ${fix(mse(a, md))}`,
        `阿尔法均值 MSE <b>${fix(mse(a, out))}</b>`,
      )
    );
  },
  '修正后的阿尔法均值滤波器在两头各删去 d/2 个极端像素后再平均：当 d = 0 时退化为普通算术均值滤波器，当 d = mn − 1（3×3 时 d = 8）时退化为中值滤波器。当图像同时存在高斯噪声和椒盐脉冲噪声时，取中等 d（如 d = 2 或 4）既能删掉椒盐尖峰，又能对剩余像素平均以压低高斯起伏。',
  { shared: true, hint: '共享图像 · 调节切除数 d，对比它与均值、中值的均方误差' },
);
