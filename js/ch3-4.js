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
// 3.1 空间域平滑滤波（均值 / 高斯 / 中值）
// =========================================================================
lesson('3-1', '空间域平滑滤波（均值、高斯与中值）', {
  stars: 3,
  kind: 'compute',
  hideDisabled: true,
  shared: true,
  calcOpen: true,
  hint: '共享图像 · 支持单算法邻域演算，或切至「三滤波同图对比」控制变量横向比较',
  why: '图像在采集和传输中常混入孤立的黑白噪点（椒盐噪声）或连续随机起伏（高斯噪声）。点运算只看单个像素，无法分辨某个亮点是噪点还是正常背景；必须借用周围邻居的灰度共同决定新值——这就是空间域平滑滤波。',
  principle: [
    '把一个 m × n 的小窗口依次滑过每个像素，利用窗口内的邻域像素算出新灰度写入新图（不覆盖原图），按运算方式分为两大类：',
    {
      table: [
        '滤波器|类型|计算方式|擅长噪声|对边缘的影响',
        [
          ['邻域平均（均值）', '线性平滑', '窗口内所有像素等权相加再除以总数（系数全正、和为 1）', '高斯 / 均匀噪声', '边缘明显模糊；窗口越大越糊'],
          ['高斯加权平均', '线性平滑', '离中心越近权值越大（如 3×3 核 [1,2,1;2,4,2;1,2,1]/16）', '高斯噪声', '模糊比等权均值略轻'],
          ['中值滤波', '非线性平滑', '把窗口内全部灰度从小到大排序，直接取正中间一项', '<b>脉冲（椒盐）噪声</b>', '<b>较好保持阶跃边缘</b>，但细线易丢失'],
        ],
      ],
    },
    {
      note: '<b>数值示例</b>：若 3×3 邻域为 [12, 15, 13, 14, <b>255</b>, 16, 11, 17, 18]（中心为 255 白盐噪点）。均值滤波把 255 计入总和，结果偏高至 <b>41.22</b>；中值滤波先排序得 [11, 12, 13, 14, <b>15</b>, 16, 17, 18, 255]，极端值 255 落在队尾，正中间第 5 项即为正常的 <b>15</b>。',
    },
  ],
  guide:
    '「单算法解剖」模式下，左图为含噪输入（蓝线为剖面行，蓝框为当前窗口），中图放大该窗口灰度，右图为滤波输出，下方对比行剖面；切换到「三滤波同图对比」可在相同图像、相同噪声与相同窗口下并排比较均值、高斯与中值滤波的效果与 MSE。',
  presets: [
    { label: '椒盐噪声 · 三滤波同图对比', state: { view: '三滤波同图对比', type: '椒盐', p: 18, w: '3', kind: '中值', x: 64, y: 64 } },
    { label: '高斯噪声 · 三滤波同图对比', state: { view: '三滤波同图对比', type: '高斯', p: 22, w: '5', kind: '高斯', x: 64, y: 64 } },
    { label: '单算法 · 椒盐 + 中值邻域排序', state: { view: '单算法解剖', type: '椒盐', p: 18, w: '3', kind: '中值', x: 64, y: 64 } },
    { label: '单算法 · 无噪 + 7×7 均值边缘变宽', state: { view: '单算法解剖', type: '无', p: 0, w: '7', kind: '均值', x: 64, y: 64 } },
  ],
  controls: [
    choice('view', '观察模式', '单算法解剖|三滤波同图对比'),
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
    { key: 'view', name: '观察模式', meaning: '单算法查看局部窗口数值，或同图对比三种平滑方法', effect: '切换为四图同步对照时可直观控制变量比较均值、高斯与中值', watch: '主图面板布局与下方多曲线剖面' },
    { key: 'type', name: '噪声类型', meaning: '椒盐（双极脉冲 0/255）、高斯随机噪声或无噪声', effect: '改变图像退化特征，检验线性与非线性平滑的适用范围', watch: '含噪输入图与下方灰色剖面曲线' },
    { key: 'w', name: '窗口边长', meaning: '参与计算的邻域大小（3×3、5×5、7×7）', effect: '窗口越大平滑抑噪越强，但边缘细节损失越多', watch: '输出图边缘锐度与剖面曲线跳变宽度' },
    { key: 'kind', name: '平滑方法', meaning: '选择非线性中值、等权均值或中心加权高斯', effect: '中值通过排序剔除极端尖峰，均值与高斯通过加权平均抵消随机起伏', watch: '下方蓝线在尖峰处与边缘处的贴合情况' },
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
          `坐标 (${s.x},${s.y}) 原值 ${a[k]}`,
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
    let sm = rt(s).sm,
      { values, w, medV, meanV } = sm,
      ext = values.filter((v) => v === 0 || v === 255).length;
    if (sm.compare) {
      let bestName = sm.mM <= sm.mA && sm.mM <= sm.mG ? '中值滤波' : sm.mG <= sm.mA ? '高斯滤波' : '均值滤波';
      if (s.type === '椒盐')
        return `相同 ${s.p}% 椒盐噪声、相同 ${w}×${w} 窗口下：均值（MSE=${fix(sm.mA, 1)}）与高斯（MSE=${fix(sm.mG, 1)}）均为线性加权平均，会把 0/255 脉冲扩散成灰斑；<span class="ok">非线性中值滤波（MSE=${fix(sm.mM, 1)}）</span>通过排序剔除极端值，同时较好保持阶跃边缘。`;
      if (s.type === '高斯')
        return `相同高斯噪声（σ=${s.p}）、相同 ${w}×${w} 窗口下：三种方法 MSE 分别为均值 <b>${fix(sm.mA, 1)}</b>、高斯 <b>${fix(sm.mG, 1)}</b>、中值 <b>${fix(sm.mM, 1)}</b>（当前 <b>${bestName}</b> 误差最低）。线性均值/高斯通过邻域平均使零均值正负起伏相互抵消，而非线性中值通过排序取中位项抑噪。`;
      return `无噪声条件下对比 ${w}×${w} 窗口：线性均值（MSE=${fix(sm.mA, 1)}）与高斯（MSE=${fix(sm.mG, 1)}）会把明暗交界平均成过渡斜坡；非线性中值（MSE=${fix(sm.mM, 1)}）对平直阶跃边缘保持最好，但会圆化尖角或抹去细于半窗宽的细线。`;
    }
    let { origVal, outVal, outMse, inMse } = sm;
    if (s.type === '椒盐' && s.kind === '中值')
      return `当前 ${w}×${w} 窗口内含 <b>${ext}</b> 个极端值（0 或 255）。非线性中值滤波对 ${w * w} 个灰度排序后取正中项 <b>${medV}</b>，极端尖刺落在序列两端被排除；下方蓝线中脉冲尖峰消失，同时阶跃边缘保持陡直（全图 MSE 由 ${fix(inMse, 1)} 降至 <b>${fix(outMse, 1)}</b>）。`;
    if (s.type === '椒盐' && s.kind !== '中值')
      return `<span class="warn">线性${s.kind}滤波处理椒盐噪声效果较差</span>：窗口内的 0/255 极端值参与加权求和，将当前输出拉偏至 <b>${fix(outVal)}</b>（同窗中值为 ${medV}），在画面上留下模糊灰斑（全图 MSE = ${fix(outMse, 1)}）。`;
    if (s.type === '无') {
      if (s.kind === '中值')
        return `无噪声时应用 <b>${w}×${w} 非线性中值滤波</b>：中值滤波按排序取中位项，不会把明暗两侧做加权平均。观察下方蓝线，平直的竖直阶跃边界保持原样未变成斜坡（当前输出 <b>${fix(outVal)}</b>，全图 MSE = ${fix(outMse, 1)}）；但若图像中存在宽度小于窗口一半的细线或孤立点，中值滤波仍会将其滤除。`;
      return `无噪声时应用 <b>${w}×${w} 线性${s.kind}滤波</b>：窗口跨过明暗边界时会把亮暗两侧按权平均，下方蓝线在阶跃处由垂直跳变变为过渡斜坡（全图 MSE = ${fix(outMse, 1)}）。模板越大，平滑作用越强，边缘细节损失也越多。`;
    }
    if (s.kind === '中值')
      return `当前为连续随机的高斯噪声（σ=${s.p}）。<b>中值滤波属于非线性排序滤波</b>（按灰度大小排序取第 ${(w * w + 1) >> 1} 项 <b>${medV}</b>，并非线性平均），可一定程度降低噪声起伏（全图 MSE 由 ${fix(inMse, 1)} 降至 <b>${fix(outMse, 1)}</b>），但对对称高斯噪声的平滑效率通常略逊于线性均值或高斯加权平均。`;
    return `高斯噪声在真值上下随机对称波动，线性<b>${s.kind}滤波</b>通过邻域加权平均使正负误差部分抵消（当前中心由 ${origVal} 变为 <b>${fix(outVal)}</b>，全图 MSE 由 ${fix(inMse, 1)} 降至 <b>${fix(outMse, 1)}</b>）。`;
  },
  calcDetail: (s) => {
    let { values, w, medV, meanV } = rt(s).sm,
      sorted = values.slice().sort((x, y) => x - y),
      mid = sorted.length >> 1;
    let preview =
      sorted.length <= 9
        ? sorted.map((v, i) => (i === mid ? `<b style="color:${blue};background:${pale};padding:1px 5px;border-radius:3px">${v}</b>` : v === 0 || v === 255 ? `<span style="color:${red}">${v}</span>` : v)).join(' , ')
        : `最小值 ${sorted[0]} … 第 ${mid} 项 ${sorted[mid - 1]} , <b style="color:${blue};background:${pale};padding:1px 5px;border-radius:3px">${sorted[mid]}</b> , 第 ${mid + 2} 项 ${sorted[mid + 1]} … 最大值 ${sorted.at(-1)}`;
    return `<div class="calc">排序取中值（非线性，第 ${mid + 1} / ${sorted.length} 项）：[ ${preview} ] → <b>${medV}</b></div>
    <div class="calc">邻域算术平均（线性）：总和 ${sum(values)} ÷ ${values.length} = <b>${fix(meanV)}</b>（当前窗口 ${w}×${w}）</div>`;
  },
  formula: tex`\bar f(x,y)=\frac{1}{mn}\sum_{(i,j)\in S}f(i,j),\qquad \tilde f(x,y)=\operatorname{median}_{(i,j)\in S} f(i,j)`,
  symbols: 'S 为以 (x, y) 为中心的 m × n 邻域窗口；均值是线性运算，中值是基于排序的非线性统计滤波器。',
  pitfalls: [
    '<b>中值滤波并非万能</b>：若目标细线宽度小于窗口的一半（如电路板细走线或孤立单像素星点），中值滤波也会把它当成噪点抹掉；且椒盐密度高于 20% 时，固定小窗中值本身也可能落到 0 或 255（需用第 8.2 节自适应中值）。',
    '<b>所有线性平滑模板系数之和必为 1</b>：保证均匀平坦区域滤波后平均亮度不发生整体漂移。',
  ],
  check: [
    '把 3×3 窗口中的单个白噪点从 255 改成 100，中值滤波和均值滤波的结果各会怎样变？',
    '只要 100 仍然排在 9 个数的最末尾，中值滤波的第 5 项纹丝不动；而均值滤波因为总和减少了 155，输出会直接下降 155/9 ≈ 17.2。',
  ],
  related: ['8-2', '椒盐密度飙到 50% 时普通中值失效？看自适应中值动态扩窗'],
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
  hint: '点击右侧 3×3 输出矩阵的任意格子，或按播放键看窗口逐步滑过输入',
  why: '不管是平滑去噪、边缘检测还是后面的卷积神经网络，底层运算都是「滑动一个小模板在图像上逐格计算」。初学者最容易卡在三个问题上：不补边时输出为什么会缩小？互相关和卷积到底差在哪？模板滑到图像最边上缺像素怎么办？',
  principle: [
    {
      ol: [
        '<b>不补边时的输出尺寸</b>：对 H × W 图像套用 K × K 模板，模板必须完全落在图像内，因此有效输出尺寸为 <b>(H − K + 1) × (W − K + 1)</b>。例如 5 × 5 输入经 3 × 3 模板，输出只有 (5−3+1) × (5−3+1) = <b>3 × 3</b>。',
        '<b>互相关 vs 卷积</b>：<b>互相关</b>把模板直接按原方向盖在邻域上逐项相乘再相加；<b>卷积</b>则先将模板绕中心<b>旋转 180°（上下翻转 + 左右翻转）</b>再做同样的逐项乘加。对中心对称模板（如均值、高斯、拉普拉斯），旋转 180° 后完全不变，因此两种运算结果相同；对不对称差分模板（如 Sobel、Prewitt），卷积会使 Gₓ、Gᵧ 同步反号。',
        '<b>边界补齐策略</b>：若希望输出与原图同尺寸，需在原图外圈补出缺失像素，常见有<b>补零</b>（最常用，边缘可能略暗）、<b>复制边缘</b>（取最近像素）与<b>镜像反射</b>。',
      ],
    },
  ],
  guide:
    '<b>左图</b>是 5×5 原始矩阵（蓝框是当前读取的 3×3 窗口），<b>中图</b>是实际套用的 3×3 模板（切到「卷积」时会现场把模板旋转 180°；蓝箭头标出响应向量方向），<b>右图</b>是 3×3 有效输出矩阵（直接点击任意格即可跳到该位置！）。下方同步展开当前格的完整乘加展开式与左上角边界补齐对照。',
  presets: [
    { label: 'Sobel 互相关（原方向模板）', state: { kind: 'Sobel', mode: '互相关', axis: '行方向 x', pad: '补零', j: 4 } },
    { label: 'Sobel 卷积（核转 180° 看符号翻转）', state: { kind: 'Sobel', mode: '卷积', axis: '行方向 x', pad: '补零', j: 4 } },
    { label: '拉普拉斯（对称核：卷积=互相关）', state: { kind: '拉普拉斯', mode: '卷积', axis: '行方向 x', pad: '补零', j: 4 } },
    { label: '十字中值（非线性排序，非乘加）', state: { kind: '十字中值', mode: '互相关', axis: '行方向 x', pad: '补零', j: 4 } },
  ],
  controls: [
    choice('kind', '模板类型', 'Sobel|Prewitt|拉普拉斯|锐化|十字中值'),
    choice('mode', '线性方式', '互相关|卷积'),
    choice('axis', '展示分量', '行方向 x|列方向 y'),
    choice('pad', '边界补齐示例', '补零|复制边缘|镜像'),
  ],
  init: { j: 4 },
  disabled: (s, k) =>
    (k === 'axis' && !['Sobel', 'Prewitt'].includes(s.kind)) || (k === 'mode' && s.kind === '十字中值'),
  play: cycle('j', 9),
  hit: { pick: (s, x, y) => (s.j = floor(2.999 * y) * 3 + floor(2.999 * x)) },
  params: [
    { key: 'kind', name: '模板类型', meaning: '决定模板系数矩阵（微分、锐化或十字排序选区）', effect: '改变中图系数与右图 3×3 响应结果', watch: '中图 3×3 系数矩阵与系数和' },
    { key: 'mode', name: '互相关 / 卷积', meaning: '决定乘加前是否把模板旋转 180°', effect: '对 Sobel/Prewitt 切换为卷积后分量反号、箭头反向；对称核不变', watch: '中图第一行与第三行系数的互换及蓝箭头朝向' },
    { key: 'pad', name: '边界补齐', meaning: '中心贴在图像左上角时如何填补越界的 5 个空位', effect: '补零会拉低边缘均值，复制与镜像更贴近边缘真实亮度', watch: '下方算例区中的边界补齐对比矩阵' },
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
                  txt(120, 211, s.mode === '卷积' ? '翻转后响应向量 (Gx, Gy)' : '梯度方向 (Gx, Gy)', blue, 11.5)
                : txt(120, 188, '零梯度', gray, 12.5)
              : ''),
          240,
          224,
        ),
        panel(
          '有效输出 · 3 × 3（点击选格）',
          matrix(result.map((r) => r.out), 3, 36, 24, 56, (i) => i === s.j) + zone('pick', 36, 24, 168, 168, 'pointer'),
          240,
          222,
        ),
      ) +
      note(
        `输出坐标 (${dy}, ${dx})`,
        isMedian ? `5 格排序 [${active.join(', ')}] → <b>${out}</b>` : grad ? `Gx = ${gx}，Gy = ${gy}，|Gx|+|Gy| = <b>${out}</b>` : `乘加输出 = <b>${out}</b>（模板和 = ${sum(k)}）`,
      )
    );
  },
  narrate: (s) => {
    let { cur, showY, mask } = rt(s).conv;
    if (cur.isMedian)
      return `十字中值只选取中心与上下左右 <b>5 个位置</b>（[${cur.active.join(', ')}]），从小到大排序后直接取第 3 项 <b>${cur.out}</b>，不涉及乘法与核翻转。`;
    if (cur.grad) {
      let val = showY ? cur.gy : cur.gx;
      return `当前对准输入窗口，使用 <b>${s.kind}（${s.mode}）</b>：${s.mode === '卷积' ? '模板先绕中心旋转了 180°（上正下负），因此 ' : '直接对位乘加（上负下正），因此 '}当前分量 ${showY ? 'Gᵧ' : 'Gₓ'} = <b>${val}</b>；两分量合成梯度强度 |${cur.gx}| + |${cur.gy}| = <b>${cur.out}</b>。注意：卷积会使 Gₓ、Gᵧ 同时变号（蓝箭头反向 180°），但取绝对值之和后幅度保持不变。`;
    }
    return `<b>${s.kind}模板是中心对称的</b>（旋转 180° 后完全重合），所以无论选「互相关」还是「卷积」，输出都是 <b>${cur.out}</b>。其模板系数和为 ${sum(mask)}${sum(mask) === 0 ? '，意味着在灰度平坦区域输出恒为 0。' : '，意味着在平坦区域保留原亮度。'}`;
  },
  calcDetail: (s) => {
    let { cur, showY, mask } = rt(s).conv;
    let expr = cur.isMedian
      ? `排序 [${cur.active.join(', ')}] → 中间第 3 项 = <b>${cur.out}</b>`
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
                ? corner[0]
                : corner[abs(1 - x) * 2 + abs(1 - y)],
        3,
      );
    return `<div class="calc">当前格逐项展开：${expr}</div>
    <div class="calc">边界补齐示例（以左上角 [20,30; 40,50] 做 3×3 均值为例，当前策略「${s.pad}」）：补全后 9 格 = [${padded.join(', ')}]，均值 = ${sum(padded)} ÷ 9 = <b>${fix(mean(padded))}</b></div>`;
  },
  formula: tex`(f*h)(x,y)=\sum_{i,j}f(x-i,y-j)\,h(i,j),\qquad H_{\rm out}=H-K+1`,
  symbols: 'f 为输入图像，h 为 K × K 模板系数；(x − i, y − j) 的负号对应将模板旋转 180°。',
  pitfalls: [
    '<b>CNN 里的“卷积层”实际按互相关实现</b>：因为权重是训练学出来的，学出翻转前还是翻转后的模板完全等价，省去了翻转开销。',
    '<b>核旋转 180° ≠ 转置</b>：180° 旋转是把整个 9 元素数组倒序（上下左右同时翻），而转置只是行列互换（把 Gₓ 变成 Gᵧ）。',
  ],
  check: [
    '把 3×3 均值模板旋转 180° 后做卷积，结果和互相关一样吗？那 Sobel 呢？',
    '均值模板完全中心对称，卷积与互相关结果一模一样；Sobel 模板反对称，旋转 180° 后 Gₓ 和 Gᵧ 同时变号，但合成幅度 |Gₓ|+|Gᵧ| 依然相同。',
  ],
  related: ['6-3', '换一条路理解卷积：为什么空域滑动模板等价于频域逐点相乘？'],
});

// =========================================================================
// 3.3 拓展案例（默认折叠）：局部统计增强（暗部钨丝）
// =========================================================================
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

lesson('3-3', '局部统计增强 · 看清暗处钨丝', {
  stars: 1,
  kind: 'observe',
  collapsed: true,
  shared: true,
  hint: '在左右图点击取样，观察局部均值与局部标准差双重筛选',
  why: '全局直方图均衡化把整幅图一起拉伸，容易把原本清晰的高亮区域拉白，却依然看不清右下角阴影里的细微钨丝。局部统计增强先用 3×3 邻域的均值和标准差「精准圈出偏暗但有细节的局部区域」，再只对这部分乘以增益 E。',
  principle: [
    '对每个像素统计 3×3 邻域均值 m_S 与标准差 σ_S，与全图均值 M_G、标准差 D_G 比较：只有同时满足 <b>够暗</b>（m_S ≤ k₀M_G）且 <b>有适度纹理起伏</b>（k₁D_G ≤ σ_S ≤ k₂D_G）时，才把该像素放大 E 倍。',
  ],
  controls: [
    range('e', '增益 E', 1, 8, 4, 0.5),
    range('k', '暗度阈值 k₀', 0.1, 1, 0.4, 0.05),
    range('l', '起伏下界 k₁', 0, 0.2, 0.02, 0.01),
    range('h', '起伏上界 k₂', 0.2, 1, 0.4, 0.05),
  ],
  init: { x: 106, y: 110 },
  hit: { pixel: pixHit },
  draw: (s) => {
    let { a, M, D, local, eq } = cachedLocalStats(getImage('钨丝')),
      i = s.x * N + s.y;
    let mask = local.map(([m, d]) => m <= s.k * M && d >= s.l * D && d <= s.h * D),
      b = a.map((v, j) => (mask[j] ? clamp(v * s.e) : v));
    rt(s).loc = { origVal: a[i], outVal: b[i], M, D, m: local[i][0], d: local[i][1], ok: mask[i] };
    return (
      row(
        panel('蓝色区 = 满足双重条件的暗部细节', tintedBitmap(a, mask, 20, 3, 220) + markPixel(s), 260, 228),
        photo('对比：全局直方图均衡化', eq),
        photo('局部统计增强结果', b, markPixel(s)),
      ) +
      note(
        `局部均值 ${fix(local[i][0])} ≤ ${fix(s.k * M)} ${local[i][0] <= s.k * M ? '✓' : '×'}`,
        `局部标准差 ${fix(local[i][1])} ∈ [${fix(s.l * D)}, ${fix(s.h * D)}]`,
        `(${s.x}, ${s.y})：${a[i]} → <b>${b[i]}</b>`,
      )
    );
  },
  narrate: (s) => {
    let { origVal, outVal, m, d, ok } = rt(s).loc;
    return `当前点 (${s.x}, ${s.y}) 原灰度 ${origVal}，局部均值 ${fix(m)}、标准差 ${fix(d)} → ${ok ? `<span class="ok">双重条件均满足</span>，灰度放大 ${s.e} 倍变为 <b>${outVal}</b>，暗区细节显现，同时亮部区域保持不变。` : '未同时满足暗度与起伏区间，保持原值不变（避免放大平坦暗背景噪声或拉白亮区）。'}`;
  },
  formula: tex`m_S\le k_0M_G,\qquad k_1D_G\le \sigma_S\le k_2D_G`,
  symbols: 'M_G、D_G 为全图均值与标准差；m_S、σ_S 为 3×3 局部邻域均值与标准差。',
});

// =========================================================================
// 4.1 边缘检测与空域锐化（8大标杆：三层联动 + 修正斜坡边缘二阶导标注）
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

lesson('4-1', '边缘检测与空域锐化（一阶与二阶微分）', {
  stars: 3,
  kind: 'compute',
  hideDisabled: true,
  shared: true,
  calcOpen: true,
  hint: '共享图像 · 2D 模式下直接点击/拖动图像上的边缘点，实时联动 3×3 邻域演算',
  why: '物体的轮廓几乎都藏在「灰度突然发生跃变」的地方——也就是边缘。积分（求和平均）平滑图像，微分（求差）则放大变化、突出边缘与锐化细节。理解一阶微分与二阶微分的差异，就能看懂 Prewitt、Sobel、拉普拉斯为何各有分工。',
  principle: [
    '离散图像中用相邻像素相减（差分）近似导数：',
    {
      table: [
        '算子类别|代表模板|边缘特征|方向性|抗噪能力',
        [
          ['一阶微分（梯度）', 'Prewitt（等权 1,1,1）<br>Sobel（加权 1,2,1）', '在阶跃/斜坡边缘处取<b>极值（峰/谷）</b>；斜坡越宽峰越宽', '有方向（Gₓ 测水平边缘，Gᵧ 测竖直边缘）', '沿正交方向自带平滑，Sobel 抑噪强于 Prewitt'],
          ['二阶微分（拉普拉斯）', '4 邻域中心 −4<br>8 邻域中心 −8', '理想阶跃处正负翻号（<b>过零点</b>）；宽斜坡则在<b>起止两端</b>出现正负双峰、中间恒零', '<b>各向同性</b>（旋转不变，但不能测边缘方向）', '对噪声有<b>双倍加强作用</b>，检测前常先高斯平滑'],
        ],
      ],
    },
    {
      note: '<b>拉普拉斯空域锐化</b>：用原图减去拉普拉斯响应（g = f − ∇²f，等效于中心为 +5、四邻域为 −1 的模板），在保留原始背景亮度的同时加强边缘反差。',
    },
  ],
  guide:
    '本图支持<b>三层联动（2D 模式）</b>与<b>剖面解剖（1D 模式）</b>：在 2D 模式里，<b>左图</b>拖动探针选一条边缘，<b>中图</b>立刻放大该处 3×3 邻域并现场算出 Gₓ、Gᵧ（或拉普拉斯 ∇²f）与方向判断，<b>右图</b>是整幅边缘/锐化输出并高亮对应像素；若调大噪声，还会自动并排对比「先 3×3 高斯平滑再求导」的抗噪威力！',
  presets: [
    { label: '2D 三层联动 · Sobel 边缘', state: { view: '2D 三层联动', op: 'Sobel', p: 0, x: 48, y: 31 } },
    { label: '三算子同图对比（Prewitt/Sobel/拉普拉斯）', state: { view: '三算子同图对比', op: 'Sobel', p: 0, x: 48, y: 31 } },
    { label: '2D · 拉普拉斯加噪对比抗噪性', state: { view: '2D 三层联动', op: '拉普拉斯 4 邻域', p: 16, x: 48, y: 31 } },
    { label: '2D · 拉普拉斯空域锐化', state: { view: '2D 三层联动', op: '拉普拉斯锐化', p: 0, x: 48, y: 31 } },
    { label: '1D 剖面 · 斜坡边缘（两端双峰）', state: { view: '1D 剖面解剖', type: '斜坡', p: 0, k: 31 } },
  ],
  controls: [
    choice('view', '观察视图', '2D 三层联动|三算子同图对比|1D 剖面解剖'),
    choice('op', '2D 算子', 'Sobel|Prewitt|拉普拉斯 4 邻域|拉普拉斯 8 邻域|拉普拉斯锐化'),
    choice('type', '1D 边缘形状', '阶跃|斜坡|脉冲|屋顶'),
    range('p', '高斯噪声 σ', 0, 28, 0),
    range('k', '1D 探针位置', 0, 80, 40),
  ],
  init: { x: 48, y: 31 },
  disabled: (s, k) =>
    s.view === '2D 三层联动'
      ? ['type', 'k'].includes(k)
      : s.view === '三算子同图对比'
        ? ['op', 'type', 'k'].includes(k)
        : k === 'op',
  hit: { pixel: pixHit, probe: setpoint('k', 81) },
  params: [
    { key: 'view', name: '观察视图', meaning: '切换单算子 3 层联动、三算子同图对比或 1D 剖面曲线', effect: '把一维导数规律与二维 3×3 实图响应直接打通', watch: '整个画布视图与对应边缘响应' },
    { key: 'op', name: '2D 算子', meaning: '选择一阶梯度（Sobel/Prewitt）或二阶拉普拉斯/锐化', effect: '改变中图 3×3 模板系数着色与右图边缘形态', watch: '中图实时算式与右图边缘图' },
    { key: 'p', name: '高斯噪声 σ', meaning: '向输入叠加随机噪声，检验微分算子的抗噪差异', effect: '增大后二阶拉普拉斯受噪点影响最明显，先高斯平滑可改善', watch: '「直接检测 vs 先平滑再检测」或三算子同图对比' },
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
    if (s.view === '2D 三层联动') {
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
          isGrad
            ? info.kx[i] > 0
              ? true
              : info.kx[i] < 0
                ? lemon
                : false
            : i === 4
              ? true
              : info.kl[i] > 0
                ? lemon
                : false,
        ) +
          txt(
            130,
            210,
            isGrad ? '蓝=下侧(+)，黄=上侧(−) · 算 Gx' : '蓝=中心(−)，黄=邻域(+)',
            gray,
            11.5,
          ),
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
        smoothRow = row(
          photo('先 3×3 高斯平滑去噪', smooth, markPixel(s, 3)),
          photo(`先平滑再 ${s.op}（噪点明显减弱）`, cleanOut, markPixel(s, 3)),
        );
      }
      return (
        topRow +
        smoothRow +
        note(
          isGrad
            ? `Gₓ(下−上) = <b>${info.gx}</b>`
            : `中心灰度 ${v[4]}`,
          isGrad
            ? `Gᵧ(右−左) = <b>${info.gy}</b>`
            : `拉普拉斯 ∇²f = <b>${info.lap}</b>`,
          isGrad
            ? `合成梯度 |Gₓ|+|Gᵧ| = <b>${info.g}</b>`
            : s.op === '拉普拉斯锐化'
              ? `锐化输出 f−∇²f = <b>${info.sharp}</b>`
              : `显示亮度 128+∇²f = <b>${clamp(128 + info.lap)}</b>`,
        )
      );
    }

    // 1D profile view (with ramp 2nd-derivative annotations)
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
        if (i === 1) return pillTxt(px(40) + 12, 24, '极值峰（定位边缘）', blue, 11.5, 'start');
        if (i === 2)
          return dotAt(px(39.5), 48, 4.5, white, red, 1.8) + pillTxt(px(40) + 12, 28, '正负翻号过零点', red, 11.5, 'start');
      }
      if (s.type === '斜坡') {
        if (i === 1) return pillTxt(px(40), 20, '整个斜坡段恒为非零平台', blue, 11.5, 'middle');
        if (i === 2)
          return (
            pillTxt(px(31) - 6, 20, '起点正峰', red, 11, 'end') +
            pillTxt(px(49) + 6, 78, '终点负峰', red, 11, 'start') +
            pillTxt(px(40), 34, '斜坡内部二阶导恒为 0', gray, 11, 'middle')
          );
      }
      if (s.type === '屋顶' && i === 2) return pillTxt(px(40) + 10, 78, '顶点处强负峰', red, 11.5, 'start');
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
      return `在相同坐标 (${s.x}, ${s.y})${s.p > 0 ? `（含 σ=${s.p} 高斯噪声）` : ''}下同步对比：Prewitt 梯度为 <b>${pG}</b>，Sobel 因中心行/列权重由 1 增至 2 响应为 <b>${sG}</b>（抑噪较强但边缘略宽），二阶拉普拉斯响应为 <b>${lap}</b>（各向同性，但对随机噪声敏感度明显高于一阶算子）。`;
    }
    if (s.view === '2D 三层联动') {
      let info = rt(s).e2d;
      if (info.isGrad) {
        let dir =
          info.g < 25
            ? '两方向灰度差均较小，当前点位于<b>平坦区域</b>。'
            : abs(info.gx) > abs(info.gy) * 1.6
              ? `纵向差 |Gₓ|=${abs(info.gx)} 显著大于横向差 |Gᵧ|=${abs(info.gy)}，说明上下明暗变化剧烈、左右相近，该点位于一条<b>近似水平的边缘</b>上。`
              : abs(info.gy) > abs(info.gx) * 1.6
                ? `横向差 |Gᵧ|=${abs(info.gy)} 显著大于纵向差 |Gₓ|=${abs(info.gx)}，说明左右明暗变化剧烈、上下相近，该点位于一条<b>近似竖直的边缘</b>上。`
                : `Gₓ=${info.gx} 与 Gᵧ=${info.gy} 均较大，该点位于<b>斜向边缘或角点</b>处。`;
        return `当前 3×3 邻域经 <b>${s.op}</b> 计算得 Gₓ=${info.gx}、Gᵧ=${info.gy}，合成梯度强度 <b>${info.g}</b>。${dir}${s.p > 0 ? ' 对比下排可见：先做 3×3 高斯平滑再求梯度，噪声引起的虚假边缘明显减少。' : ''}`;
      }
      return `当前 3×3 邻域经 <b>${s.op}</b> 得二阶响应 ∇²f = <b>${info.lap}</b>。${s.op === '拉普拉斯锐化' ? `原像素 ${info.v[4]} 减去拉普拉斯响应后变为 <b>${info.sharp}</b>，在明暗交界处增强局部反差。` : '二阶算子具有各向同性，但在噪声 σ 较大时会成倍放大随机抖动，实际工程中通常先高斯平滑再做二阶检测。'}`;
    }
    let { a, b, c } = rt(s).e1d,
      k = s.k;
    if (s.p > 0)
      return `<span class="warn">叠加 σ=${s.p} 噪声后</span>：原始曲线的细小毛刺经一阶求差被放大，再求二阶差分（红线）产生大量剧烈正负震荡与虚假过零点，体现了二阶微分对噪声的敏感性。`;
    if (s.type === '斜坡')
      return `注意观察<b>斜坡边缘与理想阶跃的区别</b>：斜坡段内部灰度匀速上升，一阶导数为恒定正平台，而<b>二阶导数在斜坡内部整段恒为 0</b>，仅在斜坡起点出现正峰、在终点出现负峰。因此不能认为只要二阶导等于 0 就是边缘中心。当前探针处 f=${a[k]}，Δf=${b[k]}，Δ²f=${c[k]}。`;
    if (s.type === '阶跃')
      return `理想阶跃在跳变位置处：一阶差分呈现单一峰值，二阶差分在暗侧取正、亮侧取负，形成清晰的<b>过零点</b>。当前探针处 f=${a[k]}，Δf=${b[k]}，Δ²f=${c[k]}。`;
    return `当前为「${s.type}」边缘，探针位置 ${k} 处 f=${a[k]}，Δf=${b[k]}，Δ²f=${c[k]}。可切换不同边缘形状比较一阶与二阶差分响应特征。`;
  },
  calcDetail: (s) => {
    if (s.view === '三算子同图对比') {
      let c = rt(s).eComp;
      return `<div class="calc">同一 3×3 邻域 [${c.v.join(', ')}]：Prewitt = |${c.pGx}|+|${c.pGy}| = <b>${c.pG}</b>；Sobel = |${c.sGx}|+|${c.sGy}| = <b>${c.sG}</b>；拉普拉斯 4 邻域 = <b>${c.lap}</b></div>`;
    }
    if (s.view !== '2D 三层联动') return '<div class="calc">切回「2D 三层联动」或「三算子同图对比」即可查看所选边缘点的完整 3×3 乘加展开。</div>';
    let info = rt(s).e2d;
    if (info.isGrad) {
      let ex = info.v.map((x, i) => (info.kx[i] ? `${x}×(${info.kx[i]})` : '')).filter(Boolean).join(' + ');
      let ey = info.v.map((x, i) => (info.ky[i] ? `${x}×(${info.ky[i]})` : '')).filter(Boolean).join(' + ');
      return `<div class="calc">Gₓ（行方向，下减上）= ${ex} = <b>${info.gx}</b></div>
      <div class="calc">Gᵧ（列方向，右减左）= ${ey} = <b>${info.gy}</b></div>
      <div class="calc">合成梯度强度 G = |${info.gx}| + |${info.gy}| = <b>${info.g}</b>（欧氏长度 √(Gₓ²+Gᵧ²) ≈ ${fix(hypot(info.gx, info.gy))}）</div>`;
    }
    let el = info.v.map((x, i) => (info.kl[i] ? `${x}×(${info.kl[i]})` : '')).filter(Boolean).join(' + ');
    return `<div class="calc">拉普拉斯 ∇²f = ${el} = <b>${info.lap}</b></div>` +
      (s.op === '拉普拉斯锐化' ? `<div class="calc">空域锐化 g = f − ∇²f = ${info.v[4]} − (${info.lap}) = <b>${info.sharp}</b>（截断到 0～255）</div>` : '');
  },
  formula: tex`\nabla f=\begin{bmatrix}G_x\\G_y\end{bmatrix},\quad G\approx |G_x|+|G_y|,\quad \nabla^2 f=f(x+1,y)+f(x-1,y)+f(x,y+1)+f(x,y-1)-4f(x,y)`,
  symbols: 'Gₓ、Gᵧ 为行、列方向一阶差分；∇²f 为 4 邻域拉普拉斯二阶差分；锐化输出 g = f − ∇²f。',
  pitfalls: [
    '<b>斜坡边缘的二阶导数并非单一过零点</b>：宽斜坡内部斜率恒定，二阶导数是一段连续的 0，只在起止拐点出现正负双峰。',
    '<b>梯度方向垂直于边缘走向</b>：竖直边缘左右变化大，所以 Gᵧ 强、梯度指向水平，旋转 90° 才是边缘切线方向。',
  ],
  check: [
    '如果画面中有一条竖直的左暗右亮边界，Prewitt / Sobel 的 Gₓ 和 Gᵧ 哪一个分量更强？',
    'Gᵧ（列方向，右减左）更强。因为沿竖直边缘上下移动灰度几乎不变（Gₓ ≈ 0），而向右跨过边缘灰度剧烈上升（Gᵧ 很大）。',
  ],
  related: ['5-2', '把每个像素的梯度方向和幅值投进直方图，就是 HOG 特征'],
});

// =========================================================================
// 4.2 大津阈值法（Otsu）与全局分割局限（C 类：算法流程）
// =========================================================================
lesson('4-2', '大津阈值法（Otsu）与全局分割局限', {
  stars: 3,
  kind: 'flow',
  shared: true,
  hint: '共享图像 · 拖动直方图或方差曲线上的蓝色阈值线，或一键开启光照不均观察失效',
  why: '要把图像里的目标和背景切开，最简单的方法是设一个灰度阈值 t：≤ t 算暗组，> t 算亮组。但人工靠肉眼挑阈值既慢又不稳定；大津阈值法（Otsu）提出一个客观统计标准，全自动找到让两组差异最大的最佳阈值 t*。',
  principle: [
    '设整幅图的总方差为 σ²_T（只要图像定下来，总方差就是一个常数）。任选阈值 t 把像素分成暗组 C₁（占比 w₁、均值 μ₁）与亮组 C₂（占比 w₂、均值 μ₂），总方差严格拆成两部分：<b>σ²_T = σ²_w（类内方差）+ σ²_B（类间方差）</b>。',
    {
      ol: [
        '<b>统计全图直方图</b>：得到每个灰度的概率 p(i) 与全图均值 μ_T。',
        '<b>遍历所有候选阈值 t ∈ [0, 255]</b>：对每个 t 分别算出暗组 C₁ 和亮组 C₂ 的像素占比 w₁, w₂ 及各自均值 μ₁, μ₂。',
        '<b>计算类间方差 σ²_B(t) = w₁·w₂·(μ₁ − μ₂)²</b>：均值差 (μ₁ − μ₂) 越大、且两组占比都不太极端，σ²_B 就越大；由于 σ²_T 恒定，<b>最大化类间方差 σ²_B 完全等价于最小化类内方差 σ²_w，也等价于最大化比值 σ²_B / σ²_w</b>。',
        '<b>选取最佳阈值 t* 并二值化</b>：取 σ²_B 最大的 t*，逐像素按 f(x, y) > t* 输出黑白分割图。',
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
    // Graphical textbook Otsu overview SVG (histogram -> split -> variance peak -> binary output)
    const card = (id, x, w, title, sub, graphic) => {
      let on = String(s.stage) === id;
      return `<g class="flownode${on ? ' active' : ''}" data-stage="${id}" role="button" tabindex="0" style="cursor:pointer">${box(x, 8, w, 92, on ? pale : white, on ? blue : '#b9c6d8', on ? 2 : 1.25, 4)}${graphic}${txt(x + w / 2, 74, title, on ? blue : ink, 12.5, 'middle', sans, 'font-weight="600"')}${txt(x + w / 2, 90, sub, on ? blue : gray, 10.5, 'middle', sans)}</g>`;
    };
    const miniHist = (x0, split) => {
      const bars = [4, 14, 28, 34, 22, 7, 2, 2, 6, 20, 32, 28, 12, 4];
      return (
        bars
          .map((h, i) => box(x0 + i * 9, 58 - h, 7, h, split ? (i < 7 ? '#64748b' : '#60a5fa') : '#94a3b8'))
          .join('') +
        line(x0 - 2, 58, x0 + 128, 58, gray, 1) +
        (split ? line(x0 + 62, 18, x0 + 62, 58, blue, 1.8, '3 2') + txt(x0 + 30, 22, 'C₁', '#475569', 10, 'middle', mono) + txt(x0 + 96, 22, 'C₂', blue, 10, 'middle', mono) : '')
      );
    };
    const miniCurve = (x0) =>
      box(x0 + 44, 18, 28, 40, '#dcfce7') +
      path(
        [[x0, 56], [x0 + 20, 48], [x0 + 44, 22], [x0 + 72, 22], [x0 + 96, 46], [x0 + 120, 56]],
        blue,
        1.8,
      ) +
      line(x0, 56, x0 + 122, 56, gray, 1) +
      line(x0 + 44, 18, x0 + 44, 56, green, 1.4, '3 2') +
      txt(x0 + 58, 15, '最大平台', green, 9.5);
    const miniBin = (x0) =>
      box(x0 + 16, 16, 88, 42, '#1e293b', gray, 1, 2) +
      dotAt(x0 + 42, 37, 12, white) +
      dotAt(x0 + 78, 37, 12, white);
    let g =
      card('0', 10, 178, '统计直方图', '灰度频数分布', miniHist(36, false)) +
      arrow(188, 54, 214, 54, gray, 1.4, 6) +
      card('1', 216, 178, '按阈值 t 分两组', 'C₁(≤t) / C₂(>t)', miniHist(242, true)) +
      arrow(394, 54, 420, 54, gray, 1.4, 6) +
      card('2', 422, 178, '求最大类间方差', '最优区间可能成段', miniCurve(450)) +
      arrow(600, 54, 626, 54, gray, 1.4, 6) +
      card('3', 628, 182, '输出二值分割', '前景白 / 背景黑', miniBin(659));
    return svg(820, 108, g, 'Otsu 算法图形化全景流程');
  },
  onStage: (s, id) => {
    s.stage = id;
    if (id === '3') s.mode = '自动最优';
    if (id === '1') {
      s.mode = '手动';
      if (s.scene === '双目标' && s.p === 0 && s.t >= 77 && s.t <= 162) s.t = 55;
    }
  },
  guide:
    '上排为原图、按阈值 t 分色的直方图（深灰=C₁，浅蓝=C₂，绿色阴影=等价最优区间）与二值结果；下排对照类间方差 σ²_B（蓝实线）与类内方差 σ²_w（红虚线）。注意观察双峰之间的空谷区间：凡落入绿色最优区间的阈值都能获得完全相同的最大类间方差。',
  presets: [
    { label: '均匀光照 · 自动最优 t*', state: { mode: '自动最优', scene: '双目标', p: 0, t: 77, stage: '3' } },
    { label: '等价最优区间内（t=120，零误分）', state: { mode: '手动', scene: '双目标', p: 0, t: 120, stage: '2' } },
    { label: '手动偏离区间（t=55，出现误分）', state: { mode: '手动', scene: '双目标', p: 0, t: 55, stage: '1' } },
    { label: '强光照不均 · 全局阈值失效', state: { mode: '自动最优', scene: '双目标', p: 185, t: 125, stage: '3' } },
    { label: '真实共享照片测试', state: { mode: '自动最优', scene: '共享图像', p: 60, t: 125, stage: '3' } },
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
    { key: 't', name: '阈值 t', meaning: '划分暗组 C₁（≤ t）和亮组 C₂（> t）的灰度分界线', effect: '在绿色最优区间内移动不改变分割结果；偏离该区间后类间方差下降、误分像素增多', watch: '中图绿色区间阴影与右图二值分割结果' },
    { key: 'p', name: '左右光照梯度', meaning: '模拟从左到右逐渐变亮的不均匀光照', effect: '拉大后左圆变暗、右侧背景变亮，直方图双峰合并，全局阈值难以分离', watch: '直方图双峰消失过程与右图左圆丢失/右背景发白' },
  ],
  draw: (s) => {
    let a = s.scene === '双目标' ? uneven(s.p) : getImage(),
      h = hist(a),
      { best, bestMin, bestMax, between: b, within: w, total } = otsu(h),
      t = s.mode === '手动' ? s.t : best,
      ratio = w.map((v, i) => (v > 1e-7 ? b[i] / v : 0)),
      hasPlateau = bestMax > bestMin,
      inPlateau = t >= bestMin && t <= bestMax,
      diffPx = sum(a.map((v) => +((v > t) !== (v > best))));
    rt(s).ot = { t, best, bestMin, bestMax, hasPlateau, inPlateau, diffPx, b: b[t], bOpt: b[best], w: w[t], total };
    let optBand = hasPlateau ? [[bestMin, bestMax, '#dcfce799', `最优区间 ${bestMin}～${bestMax}`, green]] : [],
      optBandQuiet = hasPlateau ? [[bestMin, bestMax, '#dcfce799', '', green]] : [];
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
            bands: optBand,
            barColor: (i) => (i <= t ? '#64748b' : '#93c5fd'),
            vlines: !inPlateau ? [[best, green, `t*=${best}`, '4 3']] : [],
          }),
          300,
          228,
        ),
        photo(`二值分割结果 · t = ${t}`, a.map((v) => (v > t ? 255 : 0))),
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
              vlines: [[best, green, hasPlateau ? `t*∈[${bestMin},${bestMax}]` : `最优 t*=${best}`, '4 3', 'bottom']],
              legendItems: [
                ['类间 σ²B', blue],
                ['类内 σ²w', red, '6 3'],
              ],
            },
          ),
          300,
          196,
        ),
        panel(
          '分离度比值 σ²B / σ²w（越高越好）',
          plot([[ratio, green]], {
            probe: t,
            hit: 't',
            bands: optBandQuiet,
            vlines: [[best, green, hasPlateau ? `最优[${bestMin},${bestMax}]` : `t*=${best}`, '4 3', 'bottom']],
          }),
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
    let { t, best, bestMin, bestMax, hasPlateau, inPlateau, diffPx, b, bOpt, w, total } = rt(s).ot;
    if (s.scene === '双目标' && s.p >= 120)
      return `<span class="warn">全局阈值的固有局限：</span> 光照梯度达 ${s.p} 时，左侧目标的灰度反而低于右侧背景。Otsu 仅依据全图灰度直方图选阈值（不包含空间坐标），即便取数学最优的 t* = <b>${best}</b>，仍会把左侧暗目标判成背景、把右侧亮背景判成目标。此类场景需借助第 4.4 节局部区域分割（LCV）。`;
    if (inPlateau && hasPlateau)
      return `<span class="ok">当前阈值 t = ${t} 落在等价最优区间 [${bestMin}, ${bestMax}] 内。</span> 两个灰度峰之间（${bestMin + 1}～${bestMax}）没有像素分布，因此阈值在该绿色区间内任意移动，都不会改变任何像素的分类（差异像素为 <b>0</b>），类间方差始终保持最大值 <b>${fix(b)}</b>。这说明 Otsu 的最优阈值不一定唯一。`;
    if (inPlateau)
      return `<span class="ok">命中大津最优阈值 t* = ${best}</span>：此时类间方差达到峰值 σ²B = <b>${fix(b)}</b>，类内方差降至谷底 σ²w = <b>${fix(w)}</b>（两者之和恒等于总方差 ${fix(total)}）。`;
    return `当前手动阈值 t = <b>${t}</b> 偏离了最优${hasPlateau ? `区间 [${bestMin}, ${bestMax}]` : `阈值 t* = ${best}`} → 类间方差 σ²B 由 ${fix(bOpt)} 降至 <b>${fix(b)}</b>、类内方差升至 ${fix(w)}，与最优分割相比共有 <b>${diffPx}</b> 个像素改变了分类归属。`;
  },
  formula: tex`\sigma_B^2(t)=w_1w_2(\mu_1-\mu_2)^2,\qquad \sigma_T^2=\sigma_w^2+\sigma_B^2,\qquad t^*=\arg\max_t \sigma_B^2(t)`,
  symbols: 'w₁、w₂ 为暗/亮两组像素占比（w₁+w₂=1）；μ₁、μ₂ 为两组灰度均值；σ²_T 为全图总方差。',
  pitfalls: [
    '<b>不能只追求 |μ₁ − μ₂| 最大</b>：公式前乘以 w₁w₂ 非常关键——它防止算法只挑出极少数最黑或最白点凑出很大均值差。',
    '<b>全局阈值对光照不均无能为力</b>：因为所有相同灰度的像素无论位置在哪都会分入同一组，光照渐变时必须采用局部阈值或局部区域分割（如 4.4 节 LCV）。',
  ],
  check: [
    '为什么最大化类间方差 σ²_B 等价于最小化类内方差 σ²_w？',
    '因为一幅图的总方差 σ²_T = σ²_w + σ²_B 是固定常数，不受阈值 t 影响；σ²_B 越大，σ²_w 就必然越小。',
  ],
  related: ['4-4', '遇到光照不均 Otsu 失效了？看看 LCV 局部区域拟合如何破解'],
});

// =========================================================================
// 4.3 水平集与轮廓分裂（A 类：现象观察）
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
      path(seq(49, (j) => p(i, j)), gray, 0.85) +
      path(seq(49, (j) => p(j, i)), gray, 0.85);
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
        cut += path(hits.map(([x, y]) => proj(x, y, 0)), blue, 3);
        flat += path(hits.map(([x, y]) => [199 + x * 110, 151 + y * 110]), blue, 3);
      }
    }
  }
  const splitCount = phi(0, 0) > 0 ? 1 : 2;
  rt(s).lv = { t, saddle: phi(0, 0), splitCount };
  return (
    row(
      panel('高一维水平集曲面 φ(x,y) 与 z=0 蓝截面', z + cut + pillTxt(324, 244, 'z = 0 平面', blue, 12, 'end'), 400, 305),
      panel(
        '零水平集轮廓 C = { φ = 0 }（俯视）',
        gridAt(64, 16, 10, 10, 27) +
          flat +
          pillTxt(200, 295, splitCount === 1 ? '1 条闭合轮廓（两峰仍相连）' : '已自然分裂为 2 条独立轮廓', splitCount === 1 ? gray : blue, 12),
        400,
        305,
      ),
    ) +
    note(`演化截取高度 ${fix(t, 3)}`, `中央鞍点 φ(0,0) = <b>${fix(phi(0, 0), 3)}</b>`, `闭合轮廓数 <b>${splitCount} 条</b>`)
  );
}

lesson('4-3', '水平集方法与拓扑分裂', {
  stars: 2,
  kind: 'observe',
  hint: '点击播放或拖动「演化进度」，观察一圈岸线如何自然分裂成两圈',
  why: '若直接用一串首尾相连的控制点去描摹物体边界（参数活动轮廓），当一个物体分裂成两个、或者两个合并成一个时，程序必须手工判断何时拆点、重新连线，非常繁琐。水平集方法采用高一维曲面来隐式表达轮廓。',
  principle: [
    '把二维平面上的闭合曲线 C(t)，看作一个<b>三维连续曲面 φ(x, y, t) 与水平面 z = 0 的交线（零水平集）</b>：曲面高于 0 的内部算目标，低于 0 的外部算背景。',
    '演化过程中，算法不直接搬运曲线上的点，而是平滑升降整张三维曲面 φ——就像水位漫过两座山峰之间的山脊，原本连成一圈的闭合轮廓会自然、平滑地分裂成两圈。',
  ],
  guide:
    '左图是三维水平集曲面 φ(x, y) 与浅蓝色的 z = 0 截面，深蓝粗线为交线（零水平集）；右图是将交线投影到二维平面的俯视轮廓。把「演化进度」从 25 拖过 52，观察两峰之间的鞍点穿过蓝色截面的变化。',
  presets: [
    { label: '1 条闭合轮廓（两峰相连）', state: { t: 30, rot: 32 } },
    { label: '临界鞍点（即将断开）', state: { t: 50, rot: 32 } },
    { label: '2 条独立轮廓（自然分裂）', state: { t: 70, rot: 32 } },
  ],
  controls: [
    range('t', '演化进度', 0, 100, 34),
    range('rot', '三维观察方位角', -70, 70, 32, 1, '°'),
  ],
  play: cycle('t', 101),
  delay: 90,
  params: [
    { key: 't', name: '演化进度', meaning: '等价于逐渐下压三维曲面（或抬升零水平面）', effect: '当两峰之间鞍点降到 z = 0 以下时，零水平集自然裂为两圈', watch: '左图两峰山脊与右图轮廓断开过程' },
    { key: 'rot', name: '三维方位角', meaning: '旋转左侧三维曲面的观察视角', effect: '仅改变三维展示视角，不改变右图二维轮廓本身的位置', watch: '左图曲面立体形态' },
  ],
  draw: levelDraw,
  narrate: (s) => {
    let { saddle, splitCount } = rt(s).lv;
    if (splitCount === 1)
      return `当前两峰之间的中央鞍点高度 φ(0, 0) = <b>+${fix(saddle, 3)} > 0</b>，仍高于 z = 0 截面，右图轮廓保持为 <b>1 条闭合曲线</b>。继续增大「演化进度」可观察鞍点降至零面以下。`;
    return `<span class="ok">拓扑分裂完成：</span> 中央鞍点已降至 φ(0, 0) = <b>${fix(saddle, 3)} < 0</b>，曲面仍保持连续光滑，但零水平集自然裂成 <b>2 条独立闭合轮廓</b>，无需手工拆点或重连。`;
  },
  formula: tex`C(t)=\{(x,y):\phi(x,y,t)=0\}`,
  symbols: 'φ(x, y, t) 为高一维水平集函数，C(t) 为 t 时刻所有满足 φ = 0 的二维分割轮廓点集合。',
  pitfalls: ['<b>水平集优势是“隐式表示解决拓扑变化”</b>：代价是把二维曲线演化变成整个二维网格上函数的偏微分方程更新，计算量比显式曲线更高。'],
});

// =========================================================================
// 4.4 CV 与 LCV 区域拟合对比（A 类：现象观察）
// =========================================================================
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

lesson('4-4', 'CV 与 LCV 区域拟合对比', {
  stars: 2,
  kind: 'observe',
  hint: '增大光照梯度并推进迭代，对照全局 CV 何时崩坏、局部 LCV 如何稳稳扣出双圆',
  why: '面对边缘模糊或有噪声的图像，基于区域统计的水平集模型（如 CV 模型）比依赖边缘梯度的方法更稳健。但它假设目标内部与背景内部各自灰度近似均匀——一旦存在明显光照渐变（灰度不均匀），CV 模型就会出现分割失真。',
  principle: [
    {
      ul: [
        '<b>CV（Chan-Vese）区域型模型</b>：用全图目标均值 c₁ 和全图背景均值 c₂ 去拟合整幅图像。在均匀光照下效果良好；但在左暗右亮的渐变光照下，左侧阴影里的目标甚至比右侧背景还暗，全图均值会将其误判为背景。',
        '<b>LCV（Local Chan-Vese）混合型模型</b>：在全局保真项 E_global 之外叠加<b>局部保真项 λ·E_local</b>。在足够小的局部窗口内光照近似均匀——阴影里的目标虽然全局较暗，但比紧邻的局部背景更亮，因此能够被正确分离。',
      ],
    },
    {
      note: '<b>数值示例</b>：假设阴影里某目标像素灰度为 90。全图看：目标均值 160、背景均值 70，90 更接近 70，CV 将其判为背景；局部看：附近目标均值 95、附近背景均值 40，90 更接近 95，LCV 加入局部项后将其正确判为目标。',
    },
  ],
  guide:
    '<b>左图</b>是有光照渐变的两个圆形目标；<b>中图</b>仅靠全局均值拟合（CV 思路）；<b>右图</b>融合了全局与局部拟合（LCV 思路）。从迭代次数 0 开始点击播放，观察两者从完全相同的初始轮廓出发，如何走向截然不同的结果。',
  presets: [
    { label: '均匀光照（CV 与 LCV 都成功）', state: { a: 0, iter: 5 } },
    { label: '强光照不均（CV 失败，LCV 成功）', state: { a: 140, iter: 6 } },
    { label: '第 0 步（查看相同初始轮廓）', state: { a: 140, iter: 0 } },
  ],
  controls: [
    range('a', '光照不均匀梯度', 0, 170, 140),
    range('iter', '区域拟合迭代次数', 0, 12, 5),
  ],
  play: cycle('iter', 13),
  params: [
    { key: 'a', name: '光照梯度', meaning: '模拟从左到右逐渐变亮的灰度不均匀场', effect: '超过 ~90 后，左侧目标比右侧背景更暗，全局 CV 开始崩坏', watch: '中图左圆是否消失、右半背景是否被误吃成白色' },
    { key: 'iter', name: '迭代次数', meaning: '区域拟合不断更新内外均值与像素归属的轮数', effect: '第 0 步是相同初值，随迭代推进中右两图迅速分化', watch: '中图与右图白块轮廓的演变轨迹' },
  ],
  draw: (s) => {
    let a = uneven(s.a),
      cv = regionFit(a, false, s.iter),
      lcv = regionFit(a, true, s.iter);
    return (
      row(photo('光照不均输入图像', a), photo('全局拟合（CV 思路）', cv), photo('全局 + 局部联合（LCV 思路）', lcv)) +
      note(`光照梯度 ${s.a}`, `迭代第 <b>${s.iter}</b> 步`, `CV 白色占比 ${fix((100 * sum(cv)) / (255 * N * N), 1)}%`, `LCV 白色占比 ${fix((100 * sum(lcv)) / (255 * N * N), 1)}%`)
    );
  },
  narrate: (s) => {
    if (s.iter === 0)
      return `第 0 步：CV 与 LCV 使用<b>完全相同的初始轮廓</b>（两圆内部小圆）。点击「下一步」或「播放」，观察两种保真能量怎样把轮廓推向不同归宿。`;
    if (s.a >= 90)
      return `光照梯度达到 <b>${s.a}</b> → <span class="warn">中图全局 CV 失效</span>：右侧背景太亮被并入目标，左侧目标太暗被吞进背景；<span class="ok">右图 LCV 凭借局部保真项</span>，在每个小窗口内只需比较“局部目标是否比局部背景亮”，成功完整分离两个圆形目标。`;
    return `光照梯度较弱（${s.a}），两圆灰度相近，因此中图 CV 与右图 LCV 都能准确分割。增大「光照不均匀梯度」至 140 可观察两者的明显差异。`;
  },
  formula: tex`E_{\rm fit}=E_{\rm global}+\lambda E_{\rm local}`,
  symbols: 'E_global 用全图内外均值计算拟合误差，E_local 用局部窗口内外均值计算拟合误差，λ 调节局部保真项比重。',
  pitfalls: ['<b>本图用离散区域拟合直观模拟 CV/LCV 保真项差异</b>：实际连续水平集实现还会包含曲线长度规则化项以保持轮廓光滑。'],
});
