'use strict';

// Shared spatial helpers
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
            : type === '均匀'
              ? v + (t - 0.5) * 2 * p * sqrt(3)
              : type === '周期'
                ? v + p * cos((TAU * (5 * floor(i / N) + 11 * (i % N))) / N)
                : v,
      ),
    );
  });
};

function blur(a, w, kind) {
  let weight = raster((x, y) => (kind === '均值' ? 1 : exp(-((x - w / 2 + 0.5) ** 2 + (y - w / 2 + 0.5) ** 2) / ((w * w) / 8))), w),
    den = sum(weight);
  return raster((x, y) => {
    let values = windowAt(a, x, y, w);
    return kind === '中值' ? med(values) : dot(values, weight) / den;
  });
}

let blurCache, blurAllCache;
function cachedBlur(type, p, w, kind) {
  let key = [revision, type, p, w, kind].join(',');
  if (blurCache?.key === key) return blurCache;
  let orig = getImage('阶跃边缘'),
    a = noise(orig, type, p),
    b = blur(a, w, kind);
  blurCache = { key, orig, a, b };
  return blurCache;
}
function cachedBlurAll(type, p, w) {
  let key = [revision, type, p, w].join(',');
  if (blurAllCache?.key === key) return blurAllCache;
  let orig = getImage('阶跃边缘'),
    a = noise(orig, type, p);
  blurAllCache = {
    key,
    orig,
    a,
    avg: blur(a, w, '均值'),
    gau: blur(a, w, '高斯'),
    med: blur(a, w, '中值'),
  };
  return blurAllCache;
}

// =========================================================================
// 3.1 均值、高斯与中值滤波
// =========================================================================
lesson('3-1', '均值、高斯与中值滤波', {
  stars: 3,
  kind: 'compute',
  hideDisabled: true,
  shared: true,
  calcOpen: true,
  hint: '切换噪声类型、窗口边长或点击图像选取邻域',
  why: '空域平滑滤波用邻域像素替换中心像素以抑制噪声，分为线性平滑与非线性平滑两类。',
  principle: [
    '<b>均值滤波（邻域平均）</b>对窗口内像素等权平均，<b>高斯加权平均</b>赋予中心较大权值、外围较小权值，两者均为线性平滑（系数全正且和为 1）。窗口越大，去噪越强，但边缘模糊也越明显。',
    '<b>中值滤波</b>属于非线性滤波：把窗口内全部像素按灰度从小到大排序，取中间一项作为输出。若 3 × 3 窗口里有 8 个灰度为 20 的背景像素和 1 个灰度为 255 的白噪点，均值会被拉高到约 46.1，而中值仍保持 20，因此中值滤波适合抑制椒盐（脉冲）噪声并较好地保护边缘。',
  ],
  guide: '保持图像与窗口不变，先在椒盐噪声下比较三类滤波的残留噪点和边缘宽度，再切到高斯噪声观察各方法均方误差的变化。',
  presets: [
    { label: '椒盐 · 三滤波对比', state: { view: '三滤波同图对比', type: '椒盐', p: 18, w: '3', kind: '中值', x: 64, y: 64 } },
    { label: '高斯 · 三滤波对比', state: { view: '三滤波同图对比', type: '高斯', p: 22, w: '5', kind: '高斯', x: 64, y: 64 } },
    { label: '中值邻域排序', state: { view: '单个滤波器', type: '椒盐', p: 18, w: '3', kind: '中值', x: 64, y: 64 } },
    { label: '7×7 均值模糊', state: { view: '单个滤波器', type: '无', p: 0, w: '7', kind: '均值', x: 64, y: 64 } },
  ],
  controls: [
    choice('view', '观察模式', '单个滤波器|三滤波同图对比'),
    choice('type', '噪声类型', '椒盐|高斯|无'),
    range('p', '噪声强度 (% / σ)', 0, 50, 18),
    choice('w', '窗口边长', '3|5|7'),
    choice('kind', '平滑方法', '中值|均值|高斯'),
    range('x', '剖面行 x', 0, 127, 64),
  ],
  init: { y: 64 },
  disabled: (s, k) => (k === 'p' && s.type === '无') || (k === 'kind' && s.view === '三滤波同图对比'),
  hit: { pixel: pixHit, pos: setpoint('y', 128) },
  params: [
    {
      key: 'view',
      name: '观察模式',
      meaning: '单算法查看窗口数值，或四图并排对比三种方法',
      effect: '便于在相同噪声和窗口下比较输出',
      watch: '主图面板与下方灰度剖面',
    },
    {
      key: 'type',
      name: '噪声类型',
      meaning: '选择椒盐脉冲噪声、高斯随机噪声或无噪声',
      effect: '检验线性平滑与非线性中值各自的适用场景',
      watch: '输入图与灰色剖面线',
    },
    {
      key: 'p',
      name: '噪声强度',
      meaning: '椒盐表示受污染像素比例，高斯表示标准差 σ',
      effect: '增大后噪声干扰增强',
      watch: '输入图与均方误差',
    },
    {
      key: 'w',
      name: '窗口边长',
      meaning: '邻域尺寸（3×3、5×5、7×7）',
      effect: '窗口越大平滑越强，边缘过渡带也越宽',
      watch: '边缘锐度与剖面斜坡宽度',
    },
    {
      key: 'kind',
      name: '平滑方法',
      meaning: '选择中值、均值或高斯加权平均',
      effect: '中值通过排序剔除极端值，均值与高斯通过加权平均平滑起伏',
      watch: '输出图与蓝线剖面',
    },
    { key: 'x', name: '剖面行 x', meaning: '沿第 x 行读取所有列的灰度曲线', effect: '增大时取样水平线下移', watch: '输入图蓝线与下方曲线' },
  ],
  draw: (s) => {
    let w = +s.w,
      k = s.x * N + s.y;
    if (s.view === '三滤波同图对比') {
      let { orig, a, avg, gau, med: md } = cachedBlurAll(s.type, s.p, w),
        values = windowAt(a, s.x, s.y, w),
        mA = mse(orig, avg),
        mG = mse(orig, gau),
        mM = mse(orig, md),
        hLine = line(20, 3 + (s.x * 220) / N, 240, 3 + (s.x * 220) / N, blue, 1);
      rt(s).sm = {
        compare: true,
        values,
        w,
        origVal: a[k],
        avgVal: avg[k],
        gauVal: gau[k],
        medVal: md[k],
        mA,
        mG,
        mM,
        medV: med(values),
        meanV: mean(values),
      };
      return (
        row(
          photo(`含噪输入 · ${s.type}${s.type === '无' ? '' : ' ' + s.p}`, a, hLine + markPixel(s, w)),
          photo(`均值滤波 ${w}×${w}（MSE=${fix(mA, 1)}）`, avg, hLine + markPixel(s, w)),
        ) +
        row(
          photo(`高斯滤波 ${w}×${w}（MSE=${fix(mG, 1)}）`, gau, hLine + markPixel(s, w)),
          photo(`中值滤波 ${w}×${w}（MSE=${fix(mM, 1)}）`, md, hLine + markPixel(s, w)),
        ) +
        svg(
          780,
          158,
          plot(
            [
              [a.slice(s.x * N, s.x * N + N), '#94a3b8'],
              [avg.slice(s.x * N, s.x * N + N), red, '5 3'],
              [gau.slice(s.x * N, s.x * N + N), green, '8 3 2 3'],
              [md.slice(s.x * N, s.x * N + N), blue],
            ],
            {
              w: 780,
              h: 158,
              probe: s.y,
              hig: 300,
              hit: 'pos',
              legendItems: [
                ['含噪输入', '#94a3b8'],
                ['均值', red, '5 3'],
                ['高斯', green, '8 3 2 3'],
                ['中值', blue],
              ],
            },
          ),
          '三种平滑滤波同剖面对比',
        ) +
        note(
          `坐标 (${s.x}, ${s.y}) 原值 ${a[k]}`,
          `<span style="color:${red}">均值 ${fix(avg[k], 1)} (MSE ${fix(mA, 1)})</span>`,
          `<span style="color:${green}">高斯 ${fix(gau[k], 1)} (MSE ${fix(mG, 1)})</span>`,
          `<span style="color:${blue}">中值 <b>${fix(md[k], 1)}</b> (MSE ${fix(mM, 1)})</span>`,
        )
      );
    }

    let { orig, a, b } = cachedBlur(s.type, s.p, w, s.kind),
      values = windowAt(a, s.x, s.y, w),
      outMse = mse(orig, b),
      inMse = mse(orig, a),
      rowDiff = abs(b[s.x * N + 64] - b[s.x * N + 63]);
    rt(s).sm = {
      compare: false,
      origVal: a[k],
      outVal: b[k],
      values,
      w,
      medV: med(values),
      meanV: mean(values),
      outMse,
      inMse,
      rowDiff,
    };
    return (
      row(
        photo('含噪输入（点击选窗口）', a, line(20, 3 + (s.x * 220) / N, 240, 3 + (s.x * 220) / N, blue, 1) + markPixel(s, w)),
        panel(
          `当前 ${w}×${w} 邻域 · (${s.x}, ${s.y})`,
          matrix(values, w, 20, 3, 220 / w, (i) => (i === (w * w) >> 1 ? true : values[i] === 0 || values[i] === 255 ? rose : false)),
          260,
          228,
        ),
        photo(s.kind + '滤波输出', b, markPixel(s, w)),
      ) +
      svg(
        780,
        142,
        plot(
          [
            [a.slice(s.x * N, s.x * N + N), gray],
            [b.slice(s.x * N, s.x * N + N), blue],
          ],
          {
            w: 780,
            h: 142,
            probe: s.y,
            hig: 255,
            hit: 'pos',
            legendItems: [
              ['含噪输入', gray],
              [s.kind + '输出', blue],
            ],
          },
        ),
        '行剖面曲线',
      ) +
      note(
        `中心原值 ${a[k]}`,
        `${s.kind}输出 <b>${fix(b[k])}</b>`,
        `同窗均值 ${fix(mean(values))}`,
        `同窗中值 ${med(values)}`,
        `全图 MSE <b>${fix(outMse, 1)}</b>`,
      )
    );
  },
  narrate: (s) => {
    const sm = rt(s).sm,
      { w, values, medV, outVal, inMse, outMse } = sm;
    if (sm.compare) {
      const scores = [
        ['均值', sm.mA],
        ['高斯', sm.mG],
        ['中值', sm.mM],
      ];
      const best = min(...scores.map((x) => x[1]));
      return `在相同的 ${w} × ${w} 窗口下，三种结果与原图的均方误差分别为 ${scores.map(([k, v]) => k + ' ' + fix(v, 1)).join('、')}，误差最小的是 <b>${scores
        .filter((x) => x[1] === best)
        .map((x) => x[0])
        .join('、')}</b>。对照下方曲线还能看出边缘陡峭程度的差别。`;
    }
    const reason =
      s.kind === '中值'
        ? `中值滤波属于非线性排序滤波：将窗口内 ${w * w} 个数从小到大排列，取居中的第 ${(w * w + 1) / 2} 项，结果为 <b>${medV}</b>。`
        : `${s.kind}滤波属于线性平滑：对邻域做${s.kind === '均值' ? '等权平均' : '中心加权平均'}，输出为 <b>${fix(outVal)}</b>（同窗口的中值为 ${medV}）。`;
    return (
      reason +
      (s.type === '椒盐' ? `当前窗口含 ${values.filter((v) => v === 0 || v === 255).length} 个 0 或 255 的脉冲点。` : '') +
      `滤波前后全图均方误差由 ${fix(inMse, 1)} 变为 ${fix(outMse, 1)}。`
    );
  },
  calcDetail: (s) => {
    let { values, w, medV, meanV } = rt(s).sm,
      sorted = values.slice().sort((x, y) => x - y),
      mid = sorted.length >> 1;
    let preview =
      sorted.length <= 9
        ? sorted
            .map((v, i) =>
              i === mid
                ? `<b style="color:${blue};background:${pale};padding:1px 5px;border-radius:3px">${v}</b>`
                : v === 0 || v === 255
                  ? `<span style="color:${red}">${v}</span>`
                  : v,
            )
            .join(' , ')
        : `最小 ${sorted[0]} … 第 ${mid} 项 ${sorted[mid - 1]} , <b style="color:${blue};background:${pale};padding:1px 5px;border-radius:3px">${sorted[mid]}</b> , 第 ${mid + 2} 项 ${sorted[mid + 1]} … 最大 ${sorted.at(-1)}`;
    return `<div class="calc">排序取中值（第 ${mid + 1} / ${sorted.length} 项）：[ ${preview} ]，得 <b>${medV}</b></div>
    <div class="calc">算术均值（${w}×${w} 窗口）：总和 ${sum(values)} ÷ ${values.length} = <b>${fix(meanV)}</b></div>`;
  },
  formula: tex`\bar f(x,y)=\frac{1}{mn}\sum_{(i,j)\in S}f(i,j),\qquad \tilde f(x,y)=\operatorname{median}_{(i,j)\in S} f(i,j)`,
  symbols: 'S 为以 (x, y) 为中心的 m × n 邻域；均值是线性滤波，中值是基于排序的非线性统计滤波。',
  pitfalls: [
    '所有线性平滑模板的系数之和都应为 1，以保证平坦区域滤波后的平均亮度不变。',
    '若画面中的细线或小孤立亮点在窗口内占比不足一半，中值滤波也会将其当作异常值抹去。',
  ],
  check: [
    '把 3×3 窗口里的单个白噪点从 255 改成 100，中值滤波和均值滤波的输出各会怎样变化？',
    '只要 100 仍排在 9 个数的最大端，中值滤波的第 5 项保持不变；而均值滤波的总和减少 155，输出下降约 17.2。',
  ],
  related: ['8-2', '自适应中值滤波'],
});

// =========================================================================
// 3.2 滑动模板、互相关与卷积
// =========================================================================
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

lesson('3-2', '滑动模板、互相关与卷积', {
  stars: 3,
  kind: 'compute',
  calcOpen: true,
  hint: '点击右侧 3×3 输出格，或切换互相关与卷积',
  why: '一张 5 × 5 的图像，用 3 × 3 的窗口从左上角开始逐格移动。每行只能放下 3 个完整窗口，一共能放 3 行，所以输出有 3 × 3 个数。每个数是怎么算出来的？',
  principle: [
    '<b>互相关</b>直接把模板系数与对应邻域像素逐项相乘再求和；<b>卷积</b>则先将模板绕中心旋转 180°（上下、左右同时颠倒），再做同样的乘加运算。',
    '对于中心对称模板（如均值、高斯、拉普拉斯），旋转 180° 后模板不变，卷积与互相关结果相等；对于反对称模板（如 Prewitt、Sobel），旋转后各项变号，分量符号取反。',
    '下面采用课件中的 5 × 5 矩阵算例，步长 1 且不补零时输出 3 × 3 矩阵；十字中值模板则只取中心与上下左右共 5 格排序取第 3 项。',
  ],
  guide: '点选右图任意输出格核对左图 3×3 蓝框；保持位置不变切换互相关与卷积，观察中图系数符号及梯度箭头方向的变化。',
  presets: [
    { label: 'Sobel 互相关', state: { kind: 'Sobel', mode: '互相关', axis: '行方向 x', pad: '补零', j: 4 } },
    { label: 'Sobel 卷积（转 180°）', state: { kind: 'Sobel', mode: '卷积', axis: '行方向 x', pad: '补零', j: 4 } },
    { label: '拉普拉斯（对称核）', state: { kind: '拉普拉斯', mode: '卷积', axis: '行方向 x', pad: '补零', j: 4 } },
    { label: '十字中值（5 格排序）', state: { kind: '十字中值', mode: '互相关', axis: '行方向 x', pad: '补零', j: 4 } },
  ],
  controls: [
    choice('kind', '模板类型', 'Sobel|Prewitt|拉普拉斯|锐化|十字中值'),
    choice('mode', '线性方式', '互相关|卷积'),
    choice('axis', '展示分量', '行方向 x|列方向 y'),
    choice('pad', '边界补齐示例', '补零|复制边缘|镜像'),
  ],
  init: { j: 4 },
  disabled: (s, k) => (k === 'axis' && !['Sobel', 'Prewitt'].includes(s.kind)) || (k === 'mode' && s.kind === '十字中值'),
  play: cycle('j', 9),
  hit: { pick: (s, x, y) => (s.j = floor(2.999 * y) * 3 + floor(2.999 * x)) },
  params: [
    {
      key: 'kind',
      name: '模板类型',
      meaning: '选择微分算子、锐化模板或 5 点十字中值选区',
      effect: '改变中图系数与右侧 3×3 输出矩阵',
      watch: '中图系数与右图输出',
    },
    {
      key: 'mode',
      name: '互相关 / 卷积',
      meaning: '乘加前是否先将模板旋转 180°',
      effect: '反对称算子切换为卷积后系数变号；对称算子不变',
      watch: '中图上下行系数的互换',
    },
    { key: 'axis', name: '展示分量', meaning: '选择行方向 Gₓ 或列方向 Gᵧ 模板', effect: '切换中图所展示的差分方向', watch: '中图正负权值位置' },
    {
      key: 'pad',
      name: '边界补齐',
      meaning: '窗口中心落在图像角点时如何填充越界位置',
      effect: '影响角点邻域的补全数值与均值',
      watch: '下方计算过程末行',
    },
  ],
  draw: (s) => {
    let result = seq(9, (j) => calcWindow(sampleMatrix, s.kind, s.mode === '卷积', j)),
      cur = result[s.j],
      { v, k, h, gx, gy, grad, out, active, isMedian } = cur,
      dx = s.j % 3,
      dy = floor(s.j / 3),
      showY = grad && s.axis[0] === '列',
      mask = showY ? h : k,
      theta = Math.atan2(gx, gy);
    rt(s).conv = { cur, showY, mask, dx, dy };
    return (
      row(
        panel(
          '输入 · 5 × 5（蓝框为当前窗口）',
          matrix(sampleMatrix, 5, 20, 8, 40, (i) => abs((i % 5) - dx - 1) <= 1 && abs(floor(i / 5) - dy - 1) <= 1) +
            box(20 + dx * 40, 8 + dy * 40, 120, 120, 'none', blue, 2),
          240,
          222,
        ),
        panel(
          isMedian ? '十字选区（5 格排序）' : grad ? `${s.kind} ${showY ? 'Gy(列)' : 'Gx(行)'} · ${s.mode}` : `${s.kind}模板 · ${s.mode}`,
          matrix(mask, 3, 48, 8, 48, (i) => (isMedian ? !!k[i] : mask[i] > 0 ? true : mask[i] < 0 ? lemon : false)) +
            (grad
              ? hypot(gx, gy) > 0
                ? arrow(120 - 21 * cos(theta), 178 - 21 * sin(theta), 120 + 21 * cos(theta), 178 + 21 * sin(theta), blue, 2, 8) +
                  txt(120, 211, s.mode === '卷积' ? '翻转后响应 (Gx, Gy)' : '梯度方向 (Gx, Gy)', blue, 11.5)
                : txt(120, 188, '零梯度', gray, 12.5)
              : ''),
          240,
          224,
        ),
        panel(
          '有效输出 · 3 × 3（点击选格）',
          matrix(
            result.map((r) => r.out),
            3,
            36,
            24,
            56,
            (i) => i === s.j,
          ) + zone('pick', 36, 24, 168, 168, 'pointer'),
          240,
          222,
        ),
      ) +
      note(
        `输出坐标 (${dy}, ${dx})`,
        isMedian
          ? `5 格排序 [${active.join(', ')}]，中值为 <b>${out}</b>`
          : grad
            ? `Gx = ${gx}，Gy = ${gy}，|Gx|+|Gy| = <b>${out}</b>`
            : `乘加输出 = <b>${out}</b>（模板和 = ${sum(k)}）`,
      )
    );
  },
  narrate: (s) => {
    let { cur, showY, mask } = rt(s).conv;
    if (cur.isMedian)
      return `十字中值只取中心与上下左右 5 个位置（[${cur.active.join(', ')}]），从小到大排序后取第 3 项，输出 <b>${cur.out}</b>，不涉及乘加或模板翻转。`;
    if (cur.grad) {
      let val = showY ? cur.gy : cur.gx;
      return `在当前窗口使用 ${s.kind}（${s.mode}）${s.mode === '卷积' ? '，模板先旋转 180° 后逐项乘加' : '直接逐项乘加'}，得 ${showY ? 'Gᵧ' : 'Gₓ'} = <b>${val}</b>，城市街区梯度 |${cur.gx}| + |${cur.gy}| = <b>${cur.out}</b>。卷积使 Gₓ 与 Gᵧ 同时变号，但合成幅值不变。`;
    }
    return `${s.kind}模板中心对称，旋转 180° 后保持不变，因此互相关与卷积输出均为 <b>${cur.out}</b>。其系数和为 ${sum(mask)}，${sum(mask) === 0 ? '在平坦区域输出恒为 0。' : '在平坦区域保留原灰度。'}`;
  },
  calcDetail: (s) => {
    let { cur, showY, mask } = rt(s).conv;
    let expr = cur.isMedian
      ? `排序 [${cur.active.join(', ')}]，第 3 项 = <b>${cur.out}</b>`
      : cur.v
          .map((a, i) => (mask[i] ? `${a}×(${mask[i]})` : ''))
          .filter(Boolean)
          .join(' + ') + ` = <b>${showY ? cur.gy : cur.gx}</b>`;
    let corner = [20, 30, 40, 50],
      padded = raster(
        (x, y) =>
          x * y
            ? corner[(x - 1) * 2 + y - 1]
            : s.pad === '补零'
              ? 0
              : s.pad === '复制边缘'
                ? corner[max(x - 1, 0) * 2 + max(y - 1, 0)]
                : corner[abs(1 - x) * 2 + abs(1 - y)],
        3,
      );
    const flow = cur.isMedian
      ? ''
      : tabHtml(
          '窗口行|邻域灰度|对应系数|逐项乘积|本行小计',
          seq(3, (i) => {
            const a = cur.v.slice(3 * i, 3 * i + 3),
              m = mask.slice(3 * i, 3 * i + 3);
            return [i + 1, a.join('　'), m.join('　'), a.map((v, j) => v * m[j]).join('　'), dot(a, m)];
          }),
        );
    return (
      flow +
      `<div class="calc">${cur.isMedian ? '取中值' : (showY ? 'Gᵧ' : cur.grad ? 'Gₓ' : '输出') + '（略去零项）'}　${expr}</div>
    <div class="calc">独立示例 · 边界补齐（左上角 [20,30; 40,50] 按「${s.pad}」补成 3×3）：[${padded.join(', ')}]，均值 = ${sum(padded)} ÷ 9 = <b>${fix(mean(padded))}</b></div>`
    );
  },
  formula: tex`(f*h)(x,y)=\sum_{i,j}f(x-i,y-j)\,h(i,j),\qquad H_{\rm out}=H-K+1`,
  symbols: 'f 为输入图像，h 为 K × K 模板；(x − i, y − j) 对应将模板旋转 180°。',
  pitfalls: [
    '模板旋转 180° 是将上下与左右同时颠倒，不同于矩阵转置（行列互换）。',
    '卷积神经网络的卷积层在代码实现中常直接按互相关计算，因为权重通过训练学习，翻转与否等价。',
  ],
  check: [
    '把 3×3 均值模板旋转 180° 后做卷积，结果与互相关相同吗？Sobel 模板呢？',
    '均值模板中心对称，卷积与互相关结果相同；Sobel 模板反对称，旋转 180° 后 Gₓ 与 Gᵧ 均变号，但取绝对值相加的 |Gₓ|+|Gᵧ| 保持不变。',
  ],
  related: ['6-3', '卷积定理'],
});

// =========================================================================
// 4.1 边缘检测与拉普拉斯锐化
// =========================================================================
function edge2d(a, op) {
  if (op === 'Sobel' || op === 'Prewitt') {
    let kx = kernels[op],
      ky = transpose(kx);
    return raster((x, y) => {
      let v = windowAt(a, x, y, 3);
      return clamp(abs(dot(v, kx)) + abs(dot(v, ky)));
    });
  }
  let k = op === '拉普拉斯 8 邻域' ? kernels['拉普拉斯8'] : kernels['拉普拉斯'];
  if (op === '拉普拉斯锐化') return raster((x, y, i) => clamp(a[i] - dot(windowAt(a, x, y, 3), k)));
  return raster((x, y) => clamp(128 + dot(windowAt(a, x, y, 3), k)));
}

lesson('4-1', '边缘检测与拉普拉斯锐化', {
  stars: 3,
  kind: 'compute',
  hideDisabled: true,
  shared: true,
  calcOpen: true,
  hint: '点选图像中的边缘位置，或切换到一维剖面',
  why: '边缘对应图像灰度的阶跃或屋顶变化，一阶差分寻找极值峰，二阶差分寻找正负过零点。',
  principle: [
    '基础梯度与 Roberts 算子仅做紧邻差分，对噪声敏感。<b>Prewitt</b> 在正交方向做 1、1、1 等权平均再差分，能兼顾边缘检测与抑噪；<b>Sobel</b> 对 4 邻域加权 1、2、1，抑噪更强但检测出的边缘略宽。工程中常用城市街区距离 |Gₓ| + |Gᵧ| 近似梯度幅值。',
    '<b>拉普拉斯算子</b>属于二阶微分算子，模板系数之和为 0（平坦区域输出 0），且具有各向同性（不能单独分辨边缘方向）。使用中心为 −4 的四邻域模板时，用原图减去拉普拉斯响应 g = f − ∇²f 可实现空域锐化。',
    '基于微分的边缘检测对噪声较敏感，二阶算子尤为明显；含噪图像常先做高斯平滑再求微分。',
  ],
  guide: '在建筑图像上点选水平和竖直边界，比较 Gₓ 与 Gᵧ 的大小；再切到一维斜坡剖面，观察斜坡内部与两端的二阶差分形态。',
  presets: [
    { label: 'Sobel 边缘', state: { view: '2D 边缘与邻域', op: 'Sobel', p: 0, x: 48, y: 31 } },
    { label: '三算子对比', state: { view: '三算子同图对比', op: 'Sobel', p: 0, x: 48, y: 31 } },
    { label: '拉普拉斯加噪', state: { view: '2D 边缘与邻域', op: '拉普拉斯 4 邻域', p: 16, x: 48, y: 31 } },
    { label: '拉普拉斯锐化', state: { view: '2D 边缘与邻域', op: '拉普拉斯锐化', p: 0, x: 48, y: 31 } },
    { label: '斜坡一维剖面', state: { view: '1D 灰度剖面', type: '斜坡', p: 0, k: 31 } },
  ],
  controls: [
    choice('view', '观察视图', '2D 边缘与邻域|三算子同图对比|1D 灰度剖面'),
    choice('op', '2D 算子', 'Sobel|Prewitt|拉普拉斯 4 邻域|拉普拉斯 8 邻域|拉普拉斯锐化'),
    choice('type', '1D 边缘形状', '阶跃|斜坡|脉冲|屋顶'),
    range('p', '高斯噪声 σ', 0, 28, 0),
    range('k', '1D 探针位置', 0, 80, 40),
  ],
  init: { x: 48, y: 31 },
  disabled: (s, k) =>
    s.view === '2D 边缘与邻域' ? ['type', 'k'].includes(k) : s.view === '三算子同图对比' ? ['op', 'type', 'k'].includes(k) : k === 'op',
  hit: { pixel: pixHit, probe: setpoint('k', 81) },
  params: [
    {
      key: 'view',
      name: '观察视图',
      meaning: '切换单算子 3×3 邻域视图、三算子对比或一维剖面',
      effect: '对照一维导数规律与二维实图边缘响应',
      watch: '主画布与数值计算区',
    },
    {
      key: 'op',
      name: '2D 算子',
      meaning: '选择一阶梯度算子、二阶拉普拉斯或拉普拉斯锐化',
      effect: '改变模板权值与输出边缘形态',
      watch: '中图邻域着色与右图结果',
    },
    { key: 'type', name: '1D 边缘形状', meaning: '灰度沿一维直线的理想变化模型', effect: '改变一阶与二阶差分曲线形态', watch: '三条一维曲线' },
    {
      key: 'p',
      name: '高斯噪声 σ',
      meaning: '向输入图像叠加的高斯随机噪声标准差',
      effect: '噪声增大后二阶算子虚假响应增多，可对比先平滑后的效果',
      watch: '直接检测与先平滑再检测',
    },
    { key: 'k', name: '1D 探针位置', meaning: '读取一维灰度与差分值的横坐标', effect: '沿剖面移动读取线', watch: '三条曲线上的蓝点' },
  ],
  draw: (s) => {
    if (s.view === '三算子同图对比') {
      let base = getImage('建筑'),
        noisy = s.p > 0 ? noise(base, '高斯', s.p) : base,
        outP = edge2d(noisy, 'Prewitt'),
        outS = edge2d(noisy, 'Sobel'),
        outL = edge2d(noisy, '拉普拉斯 4 邻域'),
        v = windowAt(noisy, s.x, s.y, 3),
        pGx = dot(v, kernels.Prewitt),
        pGy = dot(v, transpose(kernels.Prewitt)),
        sGx = dot(v, kernels.Sobel),
        sGy = dot(v, transpose(kernels.Sobel)),
        lap = dot(v, kernels['拉普拉斯']);
      rt(s).eComp = { v, pG: abs(pGx) + abs(pGy), sG: abs(sGx) + abs(sGy), lap, pGx, pGy, sGx, sGy };
      return (
        row(
          photo(s.p > 0 ? `含噪输入（σ=${s.p}，点击选点）` : '原始输入（点击选点）', noisy, markPixel(s, 3)),
          photo(`Prewitt 梯度（G=${abs(pGx) + abs(pGy)}）`, outP, markPixel(s, 3)),
        ) +
        row(
          photo(`Sobel 梯度（G=${abs(sGx) + abs(sGy)}）`, outS, markPixel(s, 3)),
          photo(`拉普拉斯 4 邻域（∇²f=${lap}）`, outL, markPixel(s, 3)),
        ) +
        note(
          `坐标 (${s.x}, ${s.y})`,
          `Prewitt G = <b>${abs(pGx) + abs(pGy)}</b>`,
          `Sobel G = <b>${abs(sGx) + abs(sGy)}</b>`,
          `拉普拉斯 ∇²f = <b>${lap}</b>`,
        )
      );
    }
    if (s.view === '2D 边缘与邻域') {
      let base = getImage('建筑'),
        noisy = s.p > 0 ? noise(base, '高斯', s.p) : base,
        rawOut = edge2d(noisy, s.op),
        v = windowAt(noisy, s.x, s.y, 3),
        isGrad = s.op === 'Sobel' || s.op === 'Prewitt';
      let info;
      if (isGrad) {
        let kx = kernels[s.op],
          ky = transpose(kx),
          gx = dot(v, kx),
          gy = dot(v, ky),
          g = abs(gx) + abs(gy);
        info = { isGrad: true, v, kx, ky, gx, gy, g };
      } else {
        let kl = s.op === '拉普拉斯 8 邻域' ? kernels['拉普拉斯8'] : kernels['拉普拉斯'],
          lap = dot(v, kl),
          sharp = clamp(v[4] - lap);
        info = { isGrad: false, v, kl, lap, sharp };
      }
      rt(s).e2d = info;
      let patchPanel = panel(
        `当前 3×3 邻域 · (${s.x}, ${s.y})`,
        matrix(v, 3, 40, 12, 60, (i) =>
          isGrad ? (info.kx[i] > 0 ? true : info.kx[i] < 0 ? lemon : false) : i === 4 ? true : info.kl[i] > 0 ? lemon : false,
        ) + txt(130, 210, isGrad ? '蓝=下侧(+)，黄=上侧(−) · 算 Gx' : '蓝=中心(−)，黄=邻域(+)', gray, 11.5),
        260,
        228,
      );
      let topRow = row(
        photo(s.p > 0 ? `含噪输入（σ=${s.p}）· 点选边缘` : '原始输入 · 点选边缘', noisy, markPixel(s, 3)),
        patchPanel,
        photo(`直接 ${s.op} 输出`, rawOut, markPixel(s, 3)),
      );
      let smoothRow = '';
      if (s.p > 0) {
        let smooth = blur(noisy, 3, '高斯'),
          cleanOut = edge2d(smooth, s.op);
        smoothRow = row(photo('先 3×3 高斯平滑', smooth, markPixel(s, 3)), photo(`先平滑再 ${s.op}`, cleanOut, markPixel(s, 3)));
      }
      return (
        topRow +
        smoothRow +
        note(
          isGrad ? `Gₓ(下−上) = <b>${info.gx}</b>` : `中心灰度 ${v[4]}`,
          isGrad ? `Gᵧ(右−左) = <b>${info.gy}</b>` : `拉普拉斯 ∇²f = <b>${info.lap}</b>`,
          isGrad
            ? `合成梯度 |Gₓ|+|Gᵧ| = <b>${info.g}</b>`
            : s.op === '拉普拉斯锐化'
              ? `锐化输出 f−∇²f = <b>${info.sharp}</b>`
              : `标定亮度 128+∇²f = <b>${clamp(128 + info.lap)}</b>`,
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
    rt(s).e1d = { a, b, c };
    let width = matchMedia('(max-width:680px)').matches ? 360 : 680,
      px = (idx) => 105 + ((width - 120) * idx) / 80;
    const annot = (i) => {
      if (s.p > 0) return '';
      if (s.type === '阶跃') {
        if (i === 1) return pillTxt(px(40) + 12, 24, '极值峰', blue, 11.5, 'start');
        if (i === 2) return dotAt(px(39.5), 48, 4.5, white, red, 1.8) + pillTxt(px(40) + 12, 28, '正负过零点', red, 11.5, 'start');
      }
      if (s.type === '斜坡') {
        if (i === 1) return pillTxt(px(40), 20, '斜坡段恒为正平台', blue, 11.5, 'middle');
        if (i === 2)
          return (
            pillTxt(px(31) - 6, 20, '起点正峰', red, 11, 'end') +
            pillTxt(px(49) + 6, 78, '终点负峰', red, 11, 'start') +
            pillTxt(px(40), 34, '斜坡内部二阶导为 0', gray, 11, 'middle')
          );
      }
      if (s.type === '屋顶' && i === 2) return pillTxt(px(40) + 10, 78, '顶点负峰', red, 11.5, 'start');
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
        .join('') + note(`位置 ${s.k}`, `灰度 f = ${a[s.k]}`, `一阶差分 Δf = <b>${b[s.k]}</b>`, `二阶差分 Δ²f = <b>${c[s.k]}</b>`)
    );
  },
  narrate: (s) => {
    if (s.view === '三算子同图对比') {
      let { pG, sG, lap } = rt(s).eComp;
      return `在坐标 (${s.x}, ${s.y})${s.p > 0 ? `（高斯噪声 σ=${s.p}）` : ''}处，Prewitt 梯度为 <b>${pG}</b>，Sobel 梯度为 <b>${sG}</b>，四邻域拉普拉斯响应为 <b>${lap}</b>。调大噪声 σ 可比较二阶算子与一阶算子对噪声的敏感程度。`;
    }
    if (s.view === '2D 边缘与邻域') {
      let info = rt(s).e2d;
      if (info.isGrad) {
        let dir =
          info.g < 25
            ? '两个方向灰度差都很小，当前处于平坦区域。'
            : abs(info.gx) > abs(info.gy) * 1.6
              ? `行方向差 |Gₓ| = ${abs(info.gx)} 大于列方向差 |Gᵧ| = ${abs(info.gy)}，说明上下明暗反差大，该点靠近水平边缘。`
              : abs(info.gy) > abs(info.gx) * 1.6
                ? `列方向差 |Gᵧ| = ${abs(info.gy)} 大于行方向差 |Gₓ| = ${abs(info.gx)}，说明左右明暗反差大，该点靠近竖直边缘。`
                : `Gₓ = ${info.gx} 与 Gᵧ = ${info.gy} 均较大，该点位于斜向边缘或角点附近。`;
        return `${s.op} 算子在当前 3×3 邻域算得 Gₓ = ${info.gx}、Gᵧ = ${info.gy}，合成梯度 <b>${info.g}</b>。${dir}${s.p > 0 ? ' 下排对比可见，先做 3×3 高斯平滑再求梯度，可减弱噪声产生的杂边。' : ''}`;
      }
      return `${s.op} 算得二阶响应 ∇²f = <b>${info.lap}</b>。${s.op === '拉普拉斯锐化' ? `原像素 ${info.v[4]} 减去 ∇²f 得到 <b>${info.sharp}</b>，在明暗交界处拉大了局部对比。` : '二阶算子各向同性，但对噪声的放大作用强于一阶算子。'}`;
    }
    let { a, b, c } = rt(s).e1d,
      k = s.k;
    if (s.p > 0) return `叠加 σ = ${s.p} 的噪声后，原始曲线的小波动经两次差分被大幅放大，红线出现密集的正负震荡与虚假过零点。`;
    if (s.type === '斜坡')
      return `宽斜坡内部灰度匀速上升，一阶差分为恒定正值，二阶差分在斜坡内部整段为 0，仅在起点出现正峰、终点出现负峰，因此斜坡边缘不能简单以“二阶导等于 0”作为唯一判据。当前位置 f = ${a[k]}，Δf = ${b[k]}，Δ²f = ${c[k]}。`;
    if (s.type === '阶跃')
      return `理想阶跃在跳变点处一阶差分出现单一峰值，二阶差分由正变负穿过零点。当前位置 f = ${a[k]}，Δf = ${b[k]}，Δ²f = ${c[k]}。`;
    return `当前为「${s.type}」剖面，位置 ${k} 处 f = ${a[k]}，Δf = ${b[k]}，Δ²f = ${c[k]}。`;
  },
  calcDetail: (s) => {
    if (s.view === '三算子同图对比') {
      let c = rt(s).eComp;
      return `<div class="calc">同一 3×3 邻域 [${c.v.join(', ')}]：Prewitt = |${c.pGx}|+|${c.pGy}| = <b>${c.pG}</b>，Sobel = |${c.sGx}|+|${c.sGy}| = <b>${c.sG}</b>，拉普拉斯 = <b>${c.lap}</b></div>`;
    }
    if (s.view !== '2D 边缘与邻域') return '<div class="calc">切回「2D 边缘与邻域」或「三算子同图对比」可查看 3×3 乘加展开。</div>';
    let info = rt(s).e2d;
    if (info.isGrad) {
      let ex = info.v
        .map((x, i) => (info.kx[i] ? `${x}×(${info.kx[i]})` : ''))
        .filter(Boolean)
        .join(' + ');
      let ey = info.v
        .map((x, i) => (info.ky[i] ? `${x}×(${info.ky[i]})` : ''))
        .filter(Boolean)
        .join(' + ');
      return `<div class="calc">Gₓ（行方向，下减上）= ${ex} = <b>${info.gx}</b></div>
      <div class="calc">Gᵧ（列方向，右减左）= ${ey} = <b>${info.gy}</b></div>
      <div class="calc">合成梯度 G = |${info.gx}| + |${info.gy}| = <b>${info.g}</b>（欧氏幅值约 ${fix(hypot(info.gx, info.gy))}）</div>`;
    }
    let el = info.v
      .map((x, i) => (info.kl[i] ? `${x}×(${info.kl[i]})` : ''))
      .filter(Boolean)
      .join(' + ');
    return (
      `<div class="calc">拉普拉斯 ∇²f = ${el} = <b>${info.lap}</b></div>` +
      (s.op === '拉普拉斯锐化'
        ? `<div class="calc">锐化结果 g = f − ∇²f = ${info.v[4]} − (${info.lap}) = <b>${info.sharp}</b>（截断至 0～255）</div>`
        : '')
    );
  },
  formula: tex`\nabla f=\begin{bmatrix}G_x\\G_y\end{bmatrix},\quad G\approx |G_x|+|G_y|,\quad \nabla^2 f=f(x+1,y)+f(x-1,y)+f(x,y+1)+f(x,y-1)-4f(x,y)`,
  symbols: 'Gₓ、Gᵧ 为行、列方向一阶差分；∇²f 为 4 邻域拉普拉斯响应；锐化输出 g = f − ∇²f。',
  pitfalls: [
    '梯度方向垂直于边缘切线：竖直边缘沿水平方向（列方向）变化最剧烈，因此 Gᵧ 远大于 Gₓ。',
    '平滑斜坡内部的二阶导数为一段连续的零，正负峰值分别落在斜坡起点和终点。',
  ],
  check: [
    '画面中有一条竖直的左暗右亮边缘，Prewitt 与 Sobel 的 Gₓ 和 Gᵧ 哪一个分量更强？',
    'Gᵧ（列方向，右减左）更强。沿竖直边缘上下移动灰度几乎不变（Gₓ ≈ 0），而左右跨过边界灰度跳变明显。',
  ],
  related: ['5-2', '梯度方向直方图 HOG'],
});

// =========================================================================
// 4.2 大津法与全局阈值分割
// =========================================================================
lesson('4-2', '大津法与全局阈值分割', {
  stars: 3,
  kind: 'flow',
  shared: true,
  hint: '拖动直方图或方差曲线上的阈值线，或调节光照梯度',
  why: '图里有两个亮圆和一片暗背景。用哪个灰度值把它们分开？大津法（Otsu）逐一比较阈值，寻找能让两组灰度分得最开的那个值。',
  principle: [
    '用阈值 t 把像素分为暗组 C₁（≤ t）和亮组 C₂（> t），各占比例 w₁、w₂，灰度均值 μ₁、μ₂。因为全图总方差 σ²_T = σ²_w + σ²_B 为常数，所以最大化类间方差 σ²_B 等价于最小化类内方差 σ²_w（也等价于最大化 σ²_B / σ²_w）。',
    {
      ol: [
        '统计灰度直方图，计算每一级的像素数与概率。',
        '对每个阈值 t 累算出两组比例 w₁、w₂ 与均值 μ₁、μ₂。',
        '求类间方差 σ²_B(t) = w₁w₂(μ₁ − μ₂)²，取使其最大的 t* 作为最佳阈值。',
      ],
    },
  ],
  overview: (s) => {
    const nodes = [
      { id: '0', tag: 'STEP 1', title: '统计直方图', sub: '双峰灰度分布' },
      { id: '1', tag: 'STEP 2', title: '按 t 分两组', sub: 'C₁(≤t) / C₂(>t)' },
      { id: '2', tag: 'STEP 3', title: '算类间方差', sub: 'σ²B = w₁w₂(μ₁−μ₂)²' },
      { id: '3', tag: 'STEP 4', title: '取最优 t*', sub: '输出二值分割' },
    ];
    if (isNarrowScreen()) return mobileStepperHtml(nodes, s.stage);
    const card = (id, x, w, title, sub, graphic) => {
      let on = String(s.stage) === id;
      return `<g class="flownode${on ? ' active' : ''}" data-stage="${id}" role="button" tabindex="0" style="cursor:pointer">${box(x, 8, w, 92, on ? pale : white, on ? blue : '#b9c6d8', on ? 2 : 1.25, 4)}${graphic}${txt(x + w / 2, 74, title, on ? blue : ink, 12.5, 'middle', sans, 'font-weight="600"')}${txt(x + w / 2, 90, sub, on ? blue : gray, 10.5, 'middle', sans)}</g>`;
    };
    const miniHist = (x0, split) => {
      const bars = [4, 14, 28, 34, 22, 7, 2, 2, 6, 20, 32, 28, 12, 4];
      return (
        bars.map((h, i) => box(x0 + i * 9, 58 - h, 7, h, split ? (i < 7 ? '#64748b' : '#60a5fa') : '#94a3b8')).join('') +
        line(x0 - 2, 58, x0 + 128, 58, gray, 1) +
        (split
          ? line(x0 + 62, 18, x0 + 62, 58, blue, 1.8, '3 2') +
            txt(x0 + 30, 22, 'C₁', '#475569', 10, 'middle', mono) +
            txt(x0 + 96, 22, 'C₂', blue, 10, 'middle', mono)
          : '')
      );
    };
    const miniCurve = (x0) =>
      box(x0 + 44, 18, 28, 40, '#dcfce7') +
      path(
        [
          [x0, 56],
          [x0 + 20, 48],
          [x0 + 44, 22],
          [x0 + 72, 22],
          [x0 + 96, 46],
          [x0 + 120, 56],
        ],
        blue,
        1.8,
      ) +
      line(x0, 56, x0 + 122, 56, gray, 1) +
      line(x0 + 44, 18, x0 + 44, 56, green, 1.4, '3 2') +
      txt(x0 + 58, 15, '最大平台', green, 9.5);
    const miniBin = (x0) => box(x0 + 16, 16, 88, 42, '#1e293b', gray, 1, 2) + dotAt(x0 + 42, 37, 12, white) + dotAt(x0 + 78, 37, 12, white);
    let g =
      card('0', 10, 178, '统计直方图', '灰度频数分布', miniHist(36, false)) +
      arrow(188, 54, 214, 54, gray, 1.4, 6) +
      card('1', 216, 178, '按阈值 t 分两组', 'C₁(≤t) / C₂(>t)', miniHist(242, true)) +
      arrow(394, 54, 420, 54, gray, 1.4, 6) +
      card('2', 422, 178, '求最大类间方差', '最优区间可能成段', miniCurve(450)) +
      arrow(600, 54, 626, 54, gray, 1.4, 6) +
      card('3', 628, 182, '输出二值分割', '前景白 / 背景黑', miniBin(659));
    return svg(820, 108, g, '大津法流程图');
  },
  onStage: (s, id) => {
    s.stage = id;
    if (id === '3') s.mode = '自动最优';
    if (id === '1') {
      s.mode = '手动';
      if (s.scene === '双目标' && s.p === 0 && s.t >= 77 && s.t <= 162) s.t = 72;
    }
  },
  guide: '在双目标图上依次把阈值放到 77、120 和 72，观察两峰之间无像素时分割结果是否改变；再调大光照梯度观察全局阈值的局限。',
  presets: [
    { label: '均匀光照最优', state: { mode: '自动最优', scene: '双目标', p: 0, t: 77, stage: '3' } },
    { label: '手动 t = 120', state: { mode: '手动', scene: '双目标', p: 0, t: 120, stage: '2' } },
    { label: '手动 t = 72', state: { mode: '手动', scene: '双目标', p: 0, t: 72, stage: '1' } },
    { label: '手动 t = 55', state: { mode: '手动', scene: '双目标', p: 0, t: 55, stage: '1' } },
    { label: '光照不均失效', state: { mode: '自动最优', scene: '双目标', p: 185, t: 125, stage: '3' } },
    { label: '示例图库', state: { mode: '自动最优', scene: '共享图像', p: 60, t: 125, stage: '3' } },
  ],
  controls: [
    range('t', '手动阈值 t', 0, 255, 120),
    choice('mode', '阈值模式', '自动最优|手动'),
    choice('scene', '测试场景', '双目标|共享图像'),
    range('p', '左右光照梯度', 0, 190, 0),
  ],
  init: { stage: '3' },
  disabled: (s, k) => k === 'p' && s.scene === '共享图像',
  change: (s, k) => {
    if (k === 't') s.mode = '手动';
  },
  hit: {
    t: (s, x) => {
      s.mode = '手动';
      s.t = round(x * 255);
    },
  },
  params: [
    {
      key: 't',
      name: '阈值 t',
      meaning: '区分暗组（≤ t）与亮组（> t）的灰度分界',
      effect: '移动后两组像素占比和均值随之变化',
      watch: '绿色最优区间与右侧二值图',
    },
    { key: 'mode', name: '阈值模式', meaning: '自动取类间方差最大处，或手动拖动测试', effect: '决定阈值来源', watch: '竖直阈值线' },
    {
      key: 'scene',
      name: '测试场景',
      meaning: '合成双圆（含已知轮廓真值）或示例图库',
      effect: '双圆场景可统计精确误分像素数',
      watch: '左图输入与右图分割',
    },
    {
      key: 'p',
      name: '左右光照梯度',
      meaning: '从左向右递增的亮度偏移，模拟光照不均',
      effect: '增大后双峰交叠，单一全局阈值难以分离左圆与右背景',
      watch: '直方图双峰合并与右图误分',
    },
  ],
  draw: (s) => {
    let a = s.scene === '双目标' ? uneven(s.p) : getImage(),
      h = hist(a),
      { best, bestMin, bestMax, between: b, within: w, total } = otsu(h),
      t = s.mode === '手动' ? s.t : best,
      n = sum(h.slice(0, t + 1)),
      size = a.length,
      m1 = n ? sum(h.slice(0, t + 1).map((v, i) => v * i)) / n : 0,
      m2 = n < size ? (sum(a) - n * m1) / (size - n) : 0,
      hasPlateau = total > 0 && bestMax > bestMin && !h.slice(bestMin + 1, bestMax + 1).some(Boolean),
      inPlateau = total > 0 && abs(b[t] - b[best]) < 1e-9,
      diffPx = sum(a.map((v) => +(v > t !== v > best)));
    if (s.mode === '自动最优') s.t = t;
    const miss = s.scene === '双目标' ? sum(uneven(0).map((v, i) => Number(v > 120 !== a[i] > t))) : null;
    rt(s).ot = { h, n, size, m1, m2, miss, t, best, bestMin, bestMax, hasPlateau, inPlateau, diffPx, b: b[t], bOpt: b[best], w: w[t], total };
    let optBandQuiet = hasPlateau ? [[bestMin, bestMax, '#dcfce799', '', green]] : [];
    let midX = 36 + ((300 - 51) * (bestMin + bestMax)) / 2 / 255;
    let histTag = hasPlateau ? tagPill(clamp(midX, 95, 225), 25, `最优区间 ${bestMin}～${bestMax}`, green, '#f0fdf4f2', '#86efac', 10.5) : '';
    let varTag = hasPlateau
      ? tagPill(clamp(midX, 95, 225), 96, `t* ∈ [${bestMin}, ${bestMax}]`, green, '#f0fdf4f2', '#86efac', 10.5, 'middle', mono)
      : '';
    return (
      row(
        photo('输入图像', a),
        panel(
          '灰度直方图 · 暗组 C₁ / 亮组 C₂',
          plot([[h, gray]], {
            bars: true,
            probe: t,
            h: 226,
            hit: 't',
            bands: optBandQuiet,
            barColor: (i) => (i <= t ? '#64748b' : '#93c5fd'),
            vlines: !inPlateau ? [[best, green, `t*=${best}`, '4 3']] : [],
          }) + histTag,
          300,
          228,
        ),
        photo(
          `二值分割结果 · t = ${t}`,
          a.map((v) => (v > t ? 255 : 0)),
        ),
      ) +
      row(
        panel(
          '类间方差 σ²B（蓝）与 类内方差 σ²w（红）',
          plot(
            [
              [b, blue],
              [w, red, '6 3'],
            ],
            {
              probe: t,
              hit: 't',
              bands: optBandQuiet,
              vlines: !hasPlateau ? [[best, green, `最优 t*=${best}`, '4 3', 'bottom']] : [[best, green, '', '4 3']],
              legendItems: [
                ['类间 σ²B', blue],
                ['类内 σ²w', red, '6 3'],
              ],
            },
          ) + varTag,
          300,
          196,
        ),
        panel(
          '当前阈值下的两组统计量',
          box(12, 6, 276, 26, '#eff4fa') +
            ['组别', '像素数', '比例', '均值'].map((v, i) => txt([45, 113, 184, 253][i], 19, v, gray, 13)).join('') +
            [
              [`≤ ${t}`, n, m1],
              [`> ${t}`, size - n, m2],
            ]
              .map(([key, count, avg], i) =>
                [key, count, fix((count * 100) / size, 1) + '%', count ? fix(avg, 2) : '—']
                  .map((v, j) => txt([45, 113, 184, 253][j], 52 + i * 34, v, i ? blue : ink, 14, 'middle', mono))
                  .join(''),
              )
              .join('') +
            line(12, 106, 288, 106, grid) +
            txt(150, 127, '类间方差 = 两组比例之积 × 均值差²', ink, 14) +
            txt(
              150,
              156,
              n && n < size ? `${fix(n / size, 3)} × ${fix(1 - n / size, 3)} × ${fix(m2 - m1, 2)}²` : '当前只有一组有像素',
              blue,
              15,
              'middle',
              mono,
            ) +
            txt(150, 180, n && n < size ? `≈ ${fix(b[t], 2)}` : '请移动阈值线', blue, 16),
          300,
          196,
        ),
      ) +
      note(
        hasPlateau ? `等价最优区间 <b>[${bestMin}, ${bestMax}]</b>` : `最佳阈值 t* = <b>${best}</b>`,
        `当前 t = ${t}（与最优分类差异 <b>${diffPx}</b> 像素）`,
        `<span style="color:${blue}">σ²B = ${fix(b[t])}</span>`,
        `<span style="color:${red}">σ²w = ${fix(w[t])}</span>`,
        `σ²B + σ²w = ${fix(total)}`,
      )
    );
  },
  narrate: (s) => {
    const { t, best, bestMin, bestMax, hasPlateau, inPlateau, diffPx, b, bOpt, w, total, n, size, m1, m2, miss } = rt(s).ot;
    if (!total) return '图像只有一个灰度级，无法分成两个非空组。';
    if (s.stage === '0') return `统计全部 ${size} 个像素的灰度分布，阈值线左侧（含 ${t}）共有 ${n} 个像素。`;
    if (!n || n === size) return '当前有一组为空，请把阈值移到两个非空灰度峰之间。';
    const split = `暗组 ${n} 像素（均值 ${fix(m1)}），亮组 ${size - n} 像素（均值 ${fix(m2)}）。`;
    const effect = miss === null ? '' : `与真实圆轮廓对照，当前误分 <b>${miss}</b> 个像素。`;
    if (s.stage === '1') return split + effect;
    const result = inPlateau
      ? hasPlateau
        ? `阈值从 ${bestMin} 移到 ${bestMax} 时，只有灰度 ${bestMin + 1}～${bestMax} 的像素可能换组。图中这些灰度的像素数都为 0，所以两组的比例、均值和分割结果都不变。`
        : `阈值 ${t} 使类间方差达到最大。`
      : `当前类间方差低于最大值 ${fix(bOpt)}，与 t = ${best} 相比有 ${diffPx} 个像素改变了归属。`;
    return (
      `类间方差为 <b>${fix(b)}</b>，类内方差为 ${fix(w)}。` +
      result +
      effect +
      (miss > 0 && inPlateau ? '光照不均时，亮处背景与暗处目标灰度重叠，单一全局阈值难以分离。' : '')
    );
  },
  calcDetail: (s) => {
    const { h, t, best, size, hasPlateau, bestMax, total } = rt(s).ot;
    if (!total) return '只有一个灰度级，无法比较两组的均值。';
    const levels = [...new Set([t, best, ...(hasPlateau ? [bestMax] : []), ...(s.scene === '双目标' && s.p === 0 ? [72, 77, 120] : [])])].sort(
      (a, b) => a - b,
    );
    const all = sum(h.map((v, i) => i * v));
    const rows = levels.map((u) => {
      const left = h.slice(0, u + 1),
        count = sum(left),
        right = size - count;
      const subtotal = sum(left.map((v, i) => v * i)),
        m1 = count ? subtotal / count : 0,
        m2 = right ? (all - subtotal) / right : 0;
      return [
        u,
        count,
        right,
        count ? fix(m1) : '—',
        right ? fix(m2) : '—',
        count && right ? fix((count / size) * (right / size) * (m1 - m2) ** 2) : '—',
      ];
    });
    return (
      '高亮行为当前阈值。阈值升高时，跨过的灰度级如果没有像素，两组的统计量就保持不变。' +
      tabHtml('阈值 t|暗组像素数|亮组像素数|暗组均值|亮组均值|类间方差', rows, levels.indexOf(t))
    );
  },
  calcOpen: true,
  formula: tex`\sigma_B^2(t)=w_1w_2(\mu_1-\mu_2)^2,\qquad \sigma_T^2=\sigma_w^2+\sigma_B^2,\qquad t^*=\arg\max_t \sigma_B^2(t)`,
  symbols: 'w₁、w₂ 为两组像素占比（w₁ + w₂ = 1），μ₁、μ₂ 为两组灰度均值，σ²_T 为全图总方差。',
  pitfalls: [
    '两组均值相差很大时，还要看各组有多少像素。如果一组只有几个像素，乘积 w₁w₂ 就很小，类间方差也会受影响。',
    '阈值分割只依赖灰度直方图，忽略了目标的空间几何结构；面对光照不均图像，需改用局部阈值或区域模型（见 4.3 节 LCV）。',
  ],
  check: [
    '为什么最大化类间方差 σ²_B 等价于最小化类内方差 σ²_w？',
    '全图总方差 σ²_T = σ²_w + σ²_B 由图像本身决定，与阈值 t 无关，因此 σ²_B 最大时 σ²_w 必然最小。',
  ],
  related: ['4-3', '水平集与 CV / LCV 模型'],
});

// =========================================================================
// 4.3 水平集与 CV / LCV 模型（合并原 4.3 轮廓分裂与 4.4 区域拟合对比）
// =========================================================================
function levelDraw(s) {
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
  rt(s).lv = { t, saddle: phi(0, 0), splitCount };
  return (
    row(
      panel('高一维水平集曲面 φ(x,y) 与 z=0 截面', z + cut + pillTxt(324, 244, 'z = 0 平面', blue, 12, 'end'), 400, 305),
      panel(
        '零水平集轮廓 C = { φ = 0 }（俯视）',
        gridAt(64, 16, 10, 10, 27) +
          flat +
          pillTxt(200, 295, splitCount === 1 ? '1 条闭合轮廓（两峰相连）' : '已分裂为 2 条独立轮廓', splitCount === 1 ? gray : blue, 12),
        400,
        305,
      ),
    ) + note(`截取高度 ${fix(t, 3)}`, `中央鞍点 φ(0,0) = <b>${fix(phi(0, 0), 3)}</b>`, `闭合轮廓数 <b>${splitCount} 条</b>`)
  );
}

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

lesson('4-3', '水平集与 CV / LCV 模型', {
  stars: 2,
  kind: 'observe',
  hideDisabled: true,
  hint: '切换零水平集演化或 CV / LCV 区域拟合对比',
  why: '假如一条闭合曲线圈住了两个物体，怎样让它沿着物体边界收缩，最后分成两个圈？',
  principle: [
    '<b>零水平集</b>　把图像上的每个点想成地形上的一个位置，高度用 φ(x, y, t) 表示。用水平面 z = 0 去截这片地形，交线就是我们要的轮廓。两座山峰之间的低处叫鞍点。当鞍点降到平面以下，原本连在一起的轮廓就分成了两个圈。',
    '<b>CV 模型</b>　该让轮廓往哪边移动？Chan-Vese 模型用圈内、圈外各自的平均灰度代表目标和背景。光照不均时，亮处的背景可能比暗处的目标还亮，只靠这两个平均值就容易分错。',
    '<b>LCV 模型</b>　在全局比较之外，Local Chan-Vese 还会比较像素附近的目标和背景。即使图像左侧整体偏暗，圆也可能比周围的背景亮。利用这一局部差异，可以减少误分。',
  ],
  guide: '从“分裂前”拖到“分裂后”，看两个峰之间的蓝线在哪里断开。再比较均匀光照和光照不均两种场景，观察右边的亮背景有多少被分进了白色目标。',
  presets: [
    { label: '零水平集 · 分裂前', state: { view: '零水平集与轮廓分裂', t: 30, rot: 32 } },
    { label: '零水平集 · 分裂后', state: { view: '零水平集与轮廓分裂', t: 70, rot: 32 } },
    { label: 'CV / LCV · 均匀光照', state: { view: 'CV 与 LCV 区域拟合', a: 0, iter: 5 } },
    { label: 'CV / LCV · 光照不均', state: { view: 'CV 与 LCV 区域拟合', a: 140, iter: 6 } },
  ],
  controls: [
    choice('view', '演示内容', '零水平集与轮廓分裂|CV 与 LCV 区域拟合'),
    range('a', '光照不均匀梯度', 0, 170, 140),
    range('iter', '拟合迭代次数', 0, 12, 5),
    range('t', '曲面演化进度', 0, 100, 34),
    range('rot', '三维观察方位角', -70, 70, 32, 1, '°'),
  ],
  disabled: (s, k) => {
    if (k === 'view') return false;
    return s.view === '零水平集与轮廓分裂' ? !['t', 'rot'].includes(k) : !['a', 'iter'].includes(k);
  },
  play: (s, d) => {
    if (s.view === '零水平集与轮廓分裂') cycle('t', 101)(s, d);
    else cycle('iter', 13)(s, d);
  },
  delay: 220,
  params: [
    {
      key: 'view',
      name: '演示内容',
      meaning: '切换 CV / LCV 区域分割对比或三维零水平集拓扑分裂',
      effect: '观察能量拟合差异或隐式轮廓演化',
      watch: '主图面板',
    },
    {
      key: 'a',
      name: '光照梯度',
      meaning: '从左向右递增的亮度不均匀场',
      effect: '梯度越大，暗处目标与亮处背景灰度越容易重叠',
      watch: '中图 CV 漏分与右图 LCV 保留情况',
    },
    {
      key: 'iter',
      name: '迭代次数',
      meaning: '交替更新内外均值与像素归属的步数',
      effect: '从相同初始轮廓出发逐步演化至稳态',
      watch: '中右两图白色目标轮廓',
    },
    {
      key: 't',
      name: '曲面演化进度',
      meaning: '改变水平集曲面相对 z = 0 截面的高度',
      effect: '鞍点降到零面以下时，轮廓自然裂为两条',
      watch: '左图鞍点与右图轮廓条数',
    },
    { key: 'rot', name: '三维方位角', meaning: '旋转左侧三维曲面的观察视角', effect: '仅调整展示视角，不改变二维交线', watch: '左图曲面' },
  ],
  draw: (s) => {
    if (s.view === '零水平集与轮廓分裂') return levelDraw(s);
    let a = uneven(s.a),
      cv = regionFit(a, false, s.iter),
      lcv = regionFit(a, true, s.iter);
    const truth = uneven(0).map((v) => v > 120);
    const errors = (mask) => mask.reduce((n, v, i) => n + Number(Boolean(v) !== truth[i]), 0);
    rt(s).misclassified = [errors(cv), errors(lcv)];
    return (
      row(photo('输入图像', a), photo('全局拟合（CV 思路）', cv), photo('全局 + 局部拟合（LCV 思路）', lcv)) +
      note(
        `光照梯度 ${s.a}`,
        `迭代第 <b>${s.iter}</b> 步`,
        `CV 误分 ${rt(s).misclassified[0]} 像素`,
        `LCV 误分 <b>${rt(s).misclassified[1]}</b> 像素`,
      )
    );
  },
  narrate: (s) => {
    if (s.view === '零水平集与轮廓分裂') {
      let { saddle, splitCount } = rt(s).lv;
      if (splitCount === 1)
        return `两峰之间的鞍点高度 φ(0, 0) = <b>+${fix(saddle, 3)} > 0</b>，仍高于 z = 0 截面，右图维持 1 条闭合轮廓。继续增大演化进度可看到鞍点落到零面下方。`;
      return `鞍点已降至 φ(0, 0) = <b>${fix(saddle, 3)} < 0</b>，三维曲面仍连续光滑，而零水平集交线自然分裂为 <b>2 条独立闭合轮廓</b>。`;
    }
    const [a, b] = rt(s).misclassified;
    if (!s.iter) return '两种模型从相同的双圆初始轮廓出发，白色表示当前判定的目标区域。';
    return `对照真实双圆轮廓，经过 ${s.iter} 轮拟合，仅靠全局均值的 CV 模型误分 <b>${a}</b> 像素，融合局部拟合项的 LCV 模型误分 <b>${b}</b> 像素。${a > b ? '局部比较减少了误分。注意右侧的白色区域，伸到圆外的白色部分是被错认成目标的亮背景。' : '当前光照梯度较弱，两种模型表现接近。'}`;
  },
  formula: tex`C(t)=\{(x,y):\phi(x,y,t)=0\},\qquad E_{\rm LCV}=E_{\rm global}+\lambda E_{\rm local}`,
  symbols: 'φ(x, y, t) 为高一维水平集函数，C(t) 为零水平集轮廓；E_global 与 E_local 分别衡量全局与局部区域拟合误差。',
  pitfalls: ['图示用离散区域迭代对比 CV 与 LCV 的保真项作用；连续水平集求解时还会加入曲线长度规则化项以维持边界平滑。'],
});
