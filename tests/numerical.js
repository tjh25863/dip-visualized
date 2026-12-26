'use strict';
let checks = 0,
  passed = 0;
function check(name, expected, actual, tolerance = 1e-9) {
  let ok =
    typeof actual === 'number'
      ? abs(actual - expected) <= tolerance
      : JSON.stringify(actual) === JSON.stringify(expected);
  checks++;
  passed += +ok;
  const format = (v) =>
    typeof v === 'number' && v !== 0 && abs(v) < 1e-6
      ? v.toExponential(2)
      : Array.isArray(v)
        ? v.join(' ')
        : v;
  $('tbody').insertAdjacentHTML(
    'beforeend',
    `<tr class="${ok ? '' : 'fail'}"><td>${name}</td><td>${format(expected)}</td><td>${format(actual)}</td><td>${ok ? '通过' : '失败'}</td></tr>`,
  );
}

// 1. 直方图与规定化
check('灰度计数', [2, 1, 1, 2], hist([0, 1, 65, 128, 220, 255], 4));
check(
  '离散 CDF 量化',
  [2, 2, 4, 7],
  cdf([2, 0, 2, 3]).map((x) => round(7 * x)),
);
for (let k = 0; k < 2; k++) {
  let [a, b] = matches[k];
  for (let g = 0; g < 2; g++) {
    let r = matching(a, b, !!g);
    check(
      `${k ? '第二组' : '课件'} ${g ? 'GML' : 'SML'} 误差`,
      [
        [0.48, 0.04],
        [0.38, 0.1],
      ][k][g],
      fix(r.err, 8),
    );
    check(
      '分组概率（%）',
      [
        [
          [44, 45, 11],
          [19, 62, 19],
        ],
        [
          [37, 31, 32],
          [15, 53, 32],
        ],
      ][k][g],
      r.out.filter(Boolean).map((v) => round(v * 100)),
    );
  }
}

// 2. 空域滤波、卷积与边缘
check(
  'Sobel 合成幅度',
  [24, 38, 20, 46, 46, 56, 18, 42, 32],
  seq(9, (j) => calcWindow(sampleMatrix, 'Sobel', false, j).out),
);
check(
  'Prewitt 中心窗 Gx/Gy/G',
  [18, 2, 20],
  (() => {
    let r = calcWindow(sampleMatrix, 'Prewitt', false, 0);
    return [r.gx, r.gy, r.out];
  })(),
);
check(
  '四邻域拉普拉斯',
  [2, 21, -6, 10, -39, 23, -34, 24, -67],
  seq(9, (j) => calcWindow(sampleMatrix, '拉普拉斯', false, j).out),
);
check('模板翻转后中心行梯度', -39, calcWindow(sampleMatrix, 'Sobel', true, 4).gx);
check('极端值中值', 18, med([12, 18, 21, 14, 255, 22, 13, 17, 20]));
check('Otsu 首个最优阈值', 1, otsu([1, 2, 0, 0, 0, 1, 2]).best);
// 回归测试 Bug #3：线性斜坡内部二阶差分恒为 0，非零冲激在起止两端
{
  let ramp = seq(81, (i) => round(34 + 180 * clamp((i - 40 + 9) / 18, 0, 1))),
    d1 = ramp.map((v, i) => (ramp[i + 1] ?? v) - v),
    d2 = d1.map((v, i) => v - (d1[i - 1] ?? v));
  check('斜坡边缘内部二阶导恒为 0', true, d2.slice(33, 48).every((v) => v === 0));
  check('斜坡起点二阶导为正峰', true, d2[31] > 0);
  check('斜坡终点二阶导为负峰', true, d2[49] < 0);
}

// 3. 局部特征算子（含 Bug #1 三层角度回归测试）
check('LBP 相等取 1', 211, lbp(baseLBP));
check('36 块原始 LBP 维数', 9216, 36 * 2 ** ring.length);
check('HOG 标准特征维数 (128×64, 9 桶)', 3780, outSize(128, 16, 0, 8) * outSize(64, 16, 0, 8) * 4 * 9);
check('HOG 扩展特征维数 (256×128, 12 桶)', 22320, outSize(256, 16, 0, 8) * outSize(128, 16, 0, 8) * 4 * 12);
{
  let a1 = hogAngles(30, 40);
  check('HOG 正分量 (30,40) 幅值与角度', [50, 53.13], [fix(a1.mag, 2), fix(a1.raw, 2)]);
  let a2 = hogAngles(30, -10);
  check('HOG 负分量 (30,-10) 原始角 atan2', -18.43, fix(a2.raw, 2));
  check('HOG 负分量 (30,-10) 360° 有符号角', 341.57, fix(a2.deg360, 2));
  check('HOG 负分量 (30,-10) 180° 无符号角', 161.57, fix(a2.deg180, 2));
}

// 4. 二维傅里叶、旋转与尺度主瓣（含 Bug #2 精确宽度与主瓣严格单调递减回归测试）
const rand = rng(73),
  a = raster(() => rand() * 255),
  f = fft2(a),
  delta = (x, y) => max(...x.map((v, i) => abs(v - y[i])));
check('直流值与均值', mean(a), f[0][0] / a.length);
check('FFT 逆变换的最大误差', 0, delta(a, inverse(f)), 1e-8);
check(
  '循环平移的幅度差',
  0,
  delta(amp(f), amp(fft2(raster((x, y) => a[x * N + ((y + 5) % N)])))) / a.length,
  1e-8,
);
check('幅相重建的最大误差', 0, delta(a, hybrid(f, f, '原样')), 1e-8);
for (let key of ['高斯', 'Sobel', '拉普拉斯']) {
  let k = kernels[key],
    b = convolve(a, k);
  check(key + '卷积定理最大误差', 0, delta(b, inverse(mul(f, fft2(kernelImage(k))))), 1e-8);
}
{
  let r0 = rotShape('实心矩形', 0, 10, 40),
    r90 = rotShape('实心矩形', 90, 10, 40),
    s0 = amp(fft2(r0)),
    s90 = amp(fft2(r90));
  check('频谱旋转 90° 与转置一致', 0, delta(s0, raster((x, y) => s90[y * N + x])) / (N * N), 1e-6);
  let widthCount = (w) => seq(N, (j) => +(rotShape('实心矩形', 0, w, 40)[64 * N + j] > 100)).reduce((x, y) => x + y, 0);
  check('矩形实测像素宽精确无 +1 偏差', [8, 16, 32], [widthCount(8), widthCount(16), widthCount(32)]);
  let lobeOf = (w) => {
    let lin = shift(amp(fft2(rotShape('实心矩形', 0, w, 40)))),
      dc = lin[64 * N + 64],
      sl = seq(65, (i) => lin[64 * N + 32 + i] / dc);
    return measureMainLobe(sl, 32).width;
  };
  let lobes = [lobeOf(8), lobeOf(16), lobeOf(32)];
  check('空宽频窄：宽 8/16/32 对应线性主瓣宽 32/16/8', [32, 16, 8], lobes);
}

// 5. 频域滤波与图像复原
check('巴特沃思截止响应恒为 0.5', 0.5, low(7, 7, '巴特沃思', 3));
check('高斯截止响应约 0.607', Math.exp(-0.5), low(7, 7, '高斯', 1));
let pulse = seq(25, (i) => (i === 12 ? 255 : i * 4 + 3));
check('自适应中值脉冲中心替换', 55, adapt(pulse, 2, 2, 5, 5).at(-1).out);
check(
  '自适应中值平坦区扩窗至上限',
  7,
  adapt(seq(49, () => 85), 3, 3, 7, 7).at(-1).w,
);
check('阿尔法均值 d=0 退化为算术均值', 108.1111111111, alphaTrim([0, 92, 98, 100, 102, 104, 108, 114, 255], 0), 1e-6);
check('阿尔法均值 d=4 剔除极端值', 102.4, alphaTrim([0, 92, 98, 100, 102, 104, 108, 114, 255], 4), 1e-6);
check('阿尔法均值 d=8 退化为中值', 102, alphaTrim([0, 92, 98, 100, 102, 104, 108, 114, 255], 8), 1e-9);

// 6. CNN 与 ResNet
check('步长 2 向下取整 (W=8,K=3,P=0,S=2)', 3, outSize(8, 3, 0, 2));
check('多通道卷积权重 (3×3×3×16)', 432, 3 * 3 * 3 * 16);
check('直接 3×3 卷积权重 (C=256)', 589824, 9 * 256 * 256);
check('Bottleneck 瓶颈权重 (C=256, B=64)', 69632, 2 * 64 * 256 + 9 * 64 * 64);
check('小型 CNN 前向传播 (v=5 → 甲3 乙1)', [3, 1], tinyCNN(5).scores);
check('小型 CNN 修改中心像素 (v=0 → 乙4反超甲-1)', [-1, 4], tinyCNN(0).scores);
check('小型 CNN 修改中心像素 (v=9 → 甲11大胜)', [11, -3], tinyCNN(9).scores);

// 7. 教材结构完整性校验
const mainLessons = lessons.filter((l) => l.ch && !l.collapsed);
check('全书正式小节数 = 32', 32, mainLessons.length);
check('全部正式小节均具备实时现象解读 narrate', true, mainLessons.every((l) => typeof l.narrate === 'function'));
check('全部正式小节均具备核心原理讲解', true, mainLessons.every((l) => !!l.principle));
check('全部术语指向有效小节编号', true, Object.values(gloss).every(([id]) => lessons.some((l) => l.rawId === id)));
check('已消除 6.4 术语混淆（不含「旋转不变性」）', false, '旋转不变性' in gloss);

$('#result').textContent = `${passed} / ${checks} 项通过。浮点变换允许 10⁻⁸ 的绝对误差。`;
