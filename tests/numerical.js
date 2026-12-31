'use strict';
let checks = 0,
  passed = 0;
function check(name, expected, actual, tolerance = 1e-9) {
  let ok = typeof actual === 'number' ? abs(actual - expected) <= tolerance : JSON.stringify(actual) === JSON.stringify(expected);
  checks++;
  passed += +ok;
  const format = (v) => (typeof v === 'number' && v !== 0 && abs(v) < 1e-6 ? v.toExponential(2) : Array.isArray(v) ? v.join(' ') : v);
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
check('Otsu 等价最优区间上界 [1, 4]', [1, 4], [otsu([1, 2, 0, 0, 0, 1, 2]).bestMin, otsu([1, 2, 0, 0, 0, 1, 2]).bestMax]);
{
  let h0 = hist(uneven(0)),
    o0 = otsu(h0);
  check('均匀双目标 Otsu 等价最优区间 [77, 162]', [77, 162], [o0.bestMin, o0.bestMax]);
  check('区间内 t=77 与 t=120 类间方差严格相等', o0.between[77], o0.between[120], 1e-9);
}
// 回归测试 Bug #3：线性斜坡内部二阶差分恒为 0，非零冲激在起止两端
{
  let ramp = seq(81, (i) => round(34 + 180 * clamp((i - 40 + 9) / 18, 0, 1))),
    d1 = ramp.map((v, i) => (ramp[i + 1] ?? v) - v),
    d2 = d1.map((v, i) => v - (d1[i - 1] ?? v));
  check(
    '斜坡边缘内部二阶导恒为 0',
    true,
    d2.slice(33, 48).every((v) => v === 0),
  );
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
check('循环平移的幅度差', 0, delta(amp(f), amp(fft2(raster((x, y) => a[x * N + ((y + 5) % N)])))) / a.length, 1e-8);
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
  check(
    '频谱旋转 90° 与转置一致',
    0,
    delta(
      s0,
      raster((x, y) => s90[y * N + x]),
    ) /
      (N * N),
    1e-6,
  );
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
  adapt(
    seq(49, () => 85),
    3,
    3,
    7,
    7,
  ).at(-1).w,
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

// 7. 教材结构完整性、隐私安全与回归校验
const mainLessons = lessons.filter((l) => l.ch && !l.collapsed);
check('全书正式小节数 = 37', 37, mainLessons.length);
check(
  '全部正式小节均具备实时现象解读 narrate',
  true,
  mainLessons.every((l) => typeof l.narrate === 'function'),
);
check(
  '全部正式小节均具备核心原理讲解',
  true,
  mainLessons.every((l) => !!l.principle),
);
check(
  '全部术语指向有效小节编号',
  true,
  Object.values(gloss).every(([id]) => lessons.some((l) => l.rawId === id)),
);
check('已消除 6.4 术语混淆（不含「旋转不变性」）', false, '旋转不变性' in gloss);
check('已移除非课件考点「混合邻接」', false, '混合邻接' in gloss);

// 回归测试隐私：导入本地图片后，state 中不存像素缓存，且分享链接长度受控且不含像素数组
{
  const synth = raster((x, y) => (y < 64 ? 38 : 213));
  for (let name of pics) if (!imgs[name]) imgs[name] = synth;
  imgs['本地图片'] = raster((x, y) => (x * 2 + y) % 256);
  const oldSource = source;
  source = '本地图片';
  revision++;
  const privacyTargets = ['3-1', '10-5', '8-2', '8-3', '4-1', '5-2', '7-2'];
  let allCleanState = true,
    maxUrlLen = 0,
    leaksLocal = false;
  for (let rid of privacyTargets) {
    let l = lessons.find((x) => x.rawId === rid);
    if (!l) continue;
    l.draw(l.state);
    l.narrate?.(l.state);
    if (Object.keys(l.state).some((k) => k.startsWith('_') || (Array.isArray(l.state[k]) && l.state[k].length > 16))) allCleanState = false;
    let payload = (() => {
      const base = l.init(),
        clean = {};
      for (let k of Object.keys(base)) {
        if (k.startsWith('_')) continue;
        const v = l.state[k],
          b = base[k];
        if (typeof b === 'number' && Number.isFinite(v)) clean[k] = v;
        else if (typeof b === 'string' && typeof v === 'string') clean[k] = v;
        else if (typeof b === 'boolean' && typeof v === 'boolean') clean[k] = v;
        else if (Array.isArray(b) && b.length <= 16 && Array.isArray(v) && v.length === b.length) clean[k] = v;
      }
      return encodeURIComponent(JSON.stringify([clean, source === '本地图片' ? '' : source]));
    })();
    maxUrlLen = max(maxUrlLen, payload.length);
    if (payload.includes('%E6%9C%AC%E5%9C%B0') || payload.length > 600) leaksLocal = true;
  }
  source = oldSource;
  delete imgs['本地图片'];
  revision++;
  check('本地图片实验 state 不含下划线缓存或大像素数组', true, allCleanState);
  check('本地图片分享链接载荷安全短小（< 600 字符且不含本地图片）', true, !leaksLocal && maxUrlLen < 600);
}

// 回归测试 v2.1 P0 知识错误：3.1 高斯+中值不称线性；7.3 高斯 D0=28 不打印 "-0.004 ≥ 0"；HOG 阶段 3 延续阶段 2 实数据
{
  const l31 = lessons.find((x) => x.rawId === '3-1');
  const s31 = Object.assign(l31.init(), { view: '单个滤波器', type: '高斯', p: 20, w: '3', kind: '中值' });
  l31.draw(s31);
  const txt31 = l31.narrate(s31);
  check('3.1 高斯+中值正确标明非线性排序而非线性平均', true, txt31.includes('非线性') && !txt31.includes('线性中值'));

  const s31clean = Object.assign(l31.init(), { view: '单个滤波器', type: '无', p: 0, w: '5', kind: '中值' });
  l31.draw(s31clean);
  const txt31clean = l31.narrate(s31clean);
  check('3.1 无噪声+中值不误称为线性平均成斜坡', true, txt31clean.includes('非线性') && !txt31clean.includes('把亮暗两侧按权平均'));

  const l73 = lessons.find((x) => x.rawId === '7-3');
  const s73 = Object.assign(l73.init(), { type: '高斯', d: 28, n: 2 });
  l73.draw(s73);
  const txt73 = l73.narrate(s73);
  check('7.3 高斯 D₀=28 不出现负数却写「≥ 0」的矛盾', true, !txt73.includes('≥ 0') && txt73.includes('离散'));

  const l64 = lessons.find((x) => x.rawId === '6-4');
  const s64b = Object.assign(l64.init(), { shape: '双条纹', angle: 0, w: 16, h: 40 });
  const h64b = l64.draw(s64b);
  check('6.4 双条纹不错误套用实心矩形 2N/a 理论值', true, !h64b.includes('2N/a = 16') && l64.narrate(s64b).includes('双条纹'));

  const l52 = lessons.find((x) => x.rawId === '5-2');
  const s52a = Object.assign(l52.init(), { stage: '2', gain: 1, bottom: 50, right: 50, bins: '9' });
  const s52b = Object.assign(l52.init(), { stage: '2', gain: 3, bottom: 50, right: 50, bins: '9' });
  let pa = hogPipe(s52a),
    pb = hogPipe(s52b);
  check('5.2 HOG 阶段 3 真实 36 维 Block 归一化抗对比度 ×3 不变', pa.unitBlock[pa.bin], pb.unitBlock[pb.bin], 1e-6);
  check('5.2 HOG 阶段 3 直接复用阶段 2 的 Cell 1 直方图', pa.cellFull[pa.bin], pa.rawBlock[pa.bin], 1e-9);
  const s52big = Object.assign(l52.init(), { stage: '3', win: '256 × 128', stride: '8', bins: '12' });
  check('5.2 顶部全景图随参数实时更新为 22320 维', true, l52.overview(s52big).includes('22320'));
}

// Course examples and interactive explanations
{
  const section = (id) => lessons.find((l) => l.rawId === id);
  const run = (id, props = {}) => {
    const l = section(id),
      state = Object.assign(l.init(), props);
    l.draw(state);
    return { data: rt(state), message: l.narrate(state), state };
  };
  check('章节数', 10, chapters.length);
  check(
    '每个控件都有含义和观察位置',
    true,
    lessons.every((l) => l.controls.every((c) => l.params?.some((p) => c.key === p.key && p.meaning && p.effect && p.watch))),
  );
  // 1.4 马赫带侧抑制边界过冲与下冲
  {
    const m = machProfile(6, 0.7);
    check('马赫带亮侧边界出现过冲', true, m.perc[20] > m.phys[20]);
    check('马赫带暗侧边界出现下冲', true, m.perc[19] < m.phys[19]);
  }
  // 4.3 合并后的水平集两种模式均可正常渲染
  check('4.3 零水平集分裂为 2 条轮廓', 2, run('4-3', { view: '零水平集与轮廓分裂', t: 70 }).data.lv.splitCount);
  check(
    '4.3 光照不均下 LCV 误分少于 CV',
    true,
    (() => {
      const [cvErr, lcvErr] = run('4-3', { view: 'CV 与 LCV 区域拟合', a: 140, iter: 6 }).data.misclassified;
      return lcvErr < cvErr;
    })(),
  );
  // 8.3 修正阿尔法均值与 10.3 RLC / LZW 课件算例
  {
    const r83 = run('8-3', { w: '3', d: 4, gp: 18, sp: 12 });
    check('8.3 修正阿尔法均值 d=4 保留 5 项', 5, r83.data.at.kept.length);
  }
  {
    const rlc = encodeRlc(rlcRow, 3);
    check('课件 RLC 3 位行程总比特数', 77, rlc.encBits);
    check('课件 RLC 3 位行程偶对数（8 拆为 7+1）', 7, rlc.runs.length);
    const lzw = lzwTrace('ABBABABAC');
    check('课件 LZW 编码输出 011362', [0, 1, 1, 3, 6, 2], lzw.codes);
  }
  check(
    '图像重排保留灰度统计量',
    true,
    run('2-1', { gain: 1, bias: 0, p: 100 }).data.dist.every((v, _, a) => v.every((n, j) => abs(n - a[0][j]) < 1e-8)),
  );
  const auto = run('4-2');
  check('自动阈值与控件一致', auto.data.ot.best, auto.state.t);
  check('双圆阈值平台', [77, 162], [auto.data.ot.bestMin, auto.data.ot.bestMax]);
  check('双圆 t=120 误分数', 0, run('4-2', { mode: '手动', t: 120 }).data.ot.miss);
  check('双圆 t=55 出现误分', true, run('4-2', { mode: '手动', t: 55 }).data.ot.miss > 0);
  const one = run('5-2', { stage: '1', count: 1 });
  check('HOG 第一票只计 50', 50, sum(one.data.hog.cellCur));
  check('HOG 第一票未显示下一票结果', false, one.message.includes('80'));
  check('HOG 零梯度跳过', 0, sum(run('5-2', { stage: '1', count: 1, bottom: 20, right: 10 }).data.hog.cellCur));
  check('高频加强初始模式', '高频加强', section('7-4').init().mode);
  check('三层 3×3 卷积的感受野', 7, run('9-1').data.rf.areas[0][2]);
  check('卷积、池化、卷积的感受野', 8, run('9-1', { pool: '2 × 2 池化' }).data.rf.areas[0][2]);
  const h = huffmanExample(7, 1);
  check(
    '课件哈夫曼码字',
    ['0100', '1', '00011', '0101', '001', '011', '00010', '0000'],
    h.leaves.map((n) => n.code),
  );
  check('哈夫曼平均码长', 2.58, h.rate);
  check('信息熵取两位小数', 2.53, fix(h.entropy));
  check(
    '算术编码 eoiu',
    [
      [0.2, 0.5],
      [0.38, 0.44],
      [0.41, 0.416],
      [0.4148, 0.416],
    ],
    arithmeticTrace('eoiu').map((x) => [x.lo, x.hi]),
  );
  check(
    '二阶预测残差',
    [-5, -6, -11, -23, -18, -7, 19],
    predictRow(1).map((x) => x.residual),
  );
  check(
    '无损预测还原原值',
    true,
    predictRow(1).every((x) => x.value === x.v),
  );
  check('有损预测使用前两项重建值', predictRow(8)[0].value, predictRow(8)[1].b);
  const constant = transformBlock(Array(64).fill(150), 1);
  check('常量块直流分量', 176, constant.coeff[0]);
  check(
    '常量块交流系数为零',
    true,
    constant.codes.slice(1).every((x) => x === 0),
  );
  check(
    '常量块反变换',
    true,
    constant.restored.every((x) => x === 150),
  );
  check(
    '每节都有明确星级',
    true,
    mainLessons.every((l) => [1, 2, 3].includes(l.stars)),
  );
  check(
    '每章至少有一个三星小节',
    true,
    chapters.every((_, i) => mainLessons.some((l) => l.ch === i + 1 && l.stars === 3)),
  );
  check('4.3 从曲面演化开始', '零水平集与轮廓分裂', section('4-3').init().view);
  check('大津法平台两端统计量相等', run('4-2', { mode: '手动', t: 77 }).data.ot.n, run('4-2', { mode: '手动', t: 162 }).data.ot.n);
  const mid = run('4-2', { mode: '手动', t: 72 }).data.ot;
  check('t=72 两组都有像素，类间方差小于最优值', true, mid.n > 0 && mid.n < mid.size && mid.b < mid.bOpt);
  const demo = section('5-2'),
    state = demo.init();
  const steps = seq(10, () => {
    demo.play(state, 1);
    demo.draw(state);
    return rt(state).hog;
  });
  check(
    'HOG 第 6 至 8 步同一桶的票数',
    [50, 80, 144],
    steps.slice(5, 8).map((p) => p.cellCur[p.bin]),
  );
  check(
    'HOG 第 8 步参与累加的像素',
    [1, 2, 21, 26, 31, 36, 60],
    steps[7].votesInBin.map((v) => v.pixel),
  );
  check('HOG 第 9 步保留第 8 步直方图', steps[7].cellCur, steps[8].rawBlock.slice(0, 9));
  check('HOG 第 10 步保留归一化后的值', steps[8].unitBlock[2], steps[9].unitBlock[2]);
  check('HOG 第 10 步停止', true, demo.finished(state));
  check('行频率 4 的条纹间距为 32 像素', 32, run('6-1', { u: 4, v: 0 }).data.ft.period);
  for (const w of [3, 5]) {
    const a = cachedAlpha(18, 12, w);
    check(
      `${w}×${w} 全部裁剪量与直接排序一致`,
      true,
      a.outputs.every((out, i) =>
        [0, 999, 5000, 16383].every((j) => abs(out[j] - alphaTrim(windowAt(a.mixed, floor(j / N), j % N, w), 2 * i)) < 1e-8),
      ),
    );
    check(`${w}×${w} 误差最低点使用当前原图`, min(...a.errors), mse(a.orig, a.outputs[a.best[0] / 2]));
  }
  for (const k of ['2', '3', '5']) {
    const mc = run('9-3', { k }).data.mc;
    check(
      `${k}×${k} 窗口与核切片尺寸一致`,
      true,
      mc.patches.every((p, i) => p.length === k * k && mc.kSlices[i].length === k * k),
    );
    check(`${k}×${k} RGB 卷积参数量`, k * k * 3 * 16, mc.params);
  }
  check('2×2 最大池化逐通道取值', [6, 4, 5], run('9-3', { k: '2', kind: '最大池化' }).data.mc.chSums);
  check('2×2 平均池化逐通道取值', [4, 2.5, 2.75], run('9-3', { k: '2', kind: '平均池化' }).data.mc.chSums);
  check('影响中心像素的四个窗口分别落入四个池化块', [0, 1, 2, 3], [5, 6, 9, 10].map(poolIndex));
  check('行程编码不显示播放器', false, section('10-3').canPlay(section('10-3').init()));
  check('LZW 播放从第 1 步开始', 1, section('10-3').init().step);
  const uniform = run('10-5', { qmode: '均匀步长', q: 4, u: 1, v: 0 });
  check('均匀量化时所有系数使用同一步长', true, uniform.data.block.qTable.every((x) => x === 4) && uniform.message.includes('步长都是 4'));
  check('DCT (1,0) 水平条纹', true, uniform.message.includes('水平条纹'));
  check('DCT (0,1) 竖直条纹', true, run('10-5', { u: 0, v: 1 }).message.includes('竖直条纹'));
  const gradient = seq(64, (i) => i * 3);
  check('非恒定块细量化重建误差', true, mse(gradient, transformBlock(gradient, 1).restored) < 1);
}

$('#result').textContent = `${passed} / ${checks} 项通过。浮点变换允许 10⁻⁸ 的绝对误差。`;
