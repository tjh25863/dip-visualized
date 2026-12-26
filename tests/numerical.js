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
check(
  'Sobel 合成幅度',
  [24, 38, 20, 46, 46, 56, 18, 42, 32],
  seq(9, (j) => calcWindow(sampleMatrix, 'Sobel', false, j).out),
);
check(
  '四邻域拉普拉斯',
  [2, 21, -6, 10, -39, 23, -34, 24, -67],
  seq(9, (j) => calcWindow(sampleMatrix, '拉普拉斯', false, j).out),
);
check('模板翻转后中心行梯度', -39, calcWindow(sampleMatrix, 'Sobel', true, 4).gx);
check('极端值中值', 18, med([12, 18, 21, 14, 255, 22, 13, 17, 20]));
check('Otsu 首个最优阈值', 1, otsu([1, 2, 0, 0, 0, 1, 2]).best);
check('LBP 相等取 1', 211, lbp(baseLBP));
check('36 块原始 LBP 维数', 9216, 36 * 2 ** ring.length);
check('HOG 特征维数', 3780, outSize(128, 16, 0, 8) * outSize(64, 16, 0, 8) * 4 * 9);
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
check('巴特沃思截止响应', 0.5, low(7, 7, '巴特沃思', 3));
check('高斯截止响应', Math.exp(-0.5), low(7, 7, '高斯', 1));
let pulse = seq(25, (i) => (i === 12 ? 255 : i * 4 + 3));
check('脉冲中心替换', 55, adapt(pulse, 2, 2, 5, 5).at(-1).out);
check(
  '平坦区扩窗至上限',
  7,
  adapt(
    seq(49, () => 85),
    3,
    3,
    7,
    7,
  ).at(-1).w,
);
check('步长 2 向下取整', 3, outSize(8, 3, 0, 2));
check('卷积核权重', 589824, 9 * 256 * 256);
check('瓶颈权重', 69632, 2 * 64 * 256 + 9 * 64 * 64);
check('阿尔法均值 d=0 退化为算术均值', 108.1111111111, alphaTrim([0, 92, 98, 100, 102, 104, 108, 114, 255], 0), 1e-6);
check('阿尔法均值 d=4 剔除极端值', 102.4, alphaTrim([0, 92, 98, 100, 102, 104, 108, 114, 255], 4), 1e-6);
check('阿尔法均值 d=8 退化为中值', 102, alphaTrim([0, 92, 98, 100, 102, 104, 108, 114, 255], 8), 1e-9);
{
  let r0 = rotShape('实心矩形', 0, 10, 40),
    r90 = rotShape('实心矩形', 90, 10, 40),
    s0 = amp(fft2(r0)),
    s90 = amp(fft2(r90));
  check('频谱旋转 90° 与转置一致', 0, delta(s0, raster((x, y) => s90[y * N + x])) / (N * N), 1e-6);
}

function exampleCheck(id, i, params, expected) {
  const g = courses['s' + id],
    step = g.steps[i - 1],
    r = step[3]({ ...g.init(), ...params })[1];
  check(id + ' ' + step[0], expected, r.includes(expected) ? expected : r);
}
exampleCheck('2-2', 4, {}, '0.6875 × 3 = 2.0625');
exampleCheck('2-3', 3, {}, '误差合计 0.48');
exampleCheck('2-3', 5, {}, '误差合计 0.04');
exampleCheck('3-1', 2, {}, '输出中心写入 15');
exampleCheck('3-1', 3, {}, '41.22');
exampleCheck('3-2', 3, { pad: '镜像' }, '360 ÷ 9');
exampleCheck('4-1', 3, {}, '|18| + |2| = 20');
exampleCheck('4-2', 3, {}, '最先达到最大值的阈值为 2');
exampleCheck('5-1', 1, {}, '11010011');
exampleCheck('5-2', 2, {}, '53.13° 落入桶 2');
exampleCheck('5-2', 3, { count: 2 }, '从 50 加上 30，得到 80');
exampleCheck('5-2', 6, { win: '256 × 128', bins: '12' }, '22320 维');
exampleCheck('6-1', 3, { f: 7 }, '÷ 128 ≈ 24');
exampleCheck('6-1', 6, {}, '峰值现在位于 (2, 2)');
exampleCheck('6-3', 2, {}, '同位置也是 3.5');
exampleCheck('7-1', 7, {}, '≈ 0.5');
exampleCheck('8-2', 3, {}, '255 → 120');
exampleCheck('8-2', 3, { limit: '3' }, '255 → 255');
exampleCheck('8-2', 3, { v: '125' }, '125 → 125');
exampleCheck('9-2', 2, {}, ' = 23');
exampleCheck('9-2', 3, {}, '27 × 16 = 432');
exampleCheck('9-2', 6, {}, 'max(3, 2, 3, 4) = 4');
exampleCheck('9-2', 7, {}, '3×(-1) = 3');
exampleCheck('1-4', 1, {}, '≈ 106');
exampleCheck('1-4', 2, {}, '差值为 50');
exampleCheck('1-4', 3, {}, '共有 4 个 1');
exampleCheck('6-4', 1, {}, '随之旋转 30°');
exampleCheck('8-3', 2, {}, '≈ 102.4');
exampleCheck('9-4', 3, {}, '= 69632');
$('#result').textContent = `${passed} / ${checks} 项通过。浮点变换允许 10⁻⁸ 的绝对误差。`;
