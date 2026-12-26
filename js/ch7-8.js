'use strict';

const filters = ['理想', '巴特沃思', '高斯'];

// =========================================================================
// 7.1 频域滤波的基本流程（6 步标准管线）
// =========================================================================
let pipeCache;
function cachedPipeline(d, type, n) {
  let key = [revision, d, type, n].join(',');
  if (pipeCache?.key === key) return pipeCache;
  const a = getImage('摄影师'),
    mod = (arr) => arr.map((v, i) => ((floor(i / N) + (i % N)) % 2 ? -v : v)),
    b = mod(a),
    f = fft2(b),
    h = shift(transfer((dist) => low(dist, d, type, n))),
    g = f.map((r) => r.map((v, i) => v * h[i])),
    r = inverse(g),
    out = mod(r),
    signed = (arr) => arr.map((v) => clamp(128 + v * 0.49));
  pipeCache = { key, a, b, f, h, g, r, out, signed };
  return pipeCache;
}

lesson('7-1', '频域滤波的基本流程（6 步标准管线）', {
  stars: 3,
  kind: 'flow',
  shared: true,
  hint: '共享图像 · 点击上方 6 步全景流程图的任意一步，逐阶段查看图像怎样进出频域',
  why: '把一幅空域照片送进频率域做滤波，绝不是“直接 FFT 再画图乘一下”那么简单：为什么要先乘 (−1)^(x+y)？逆变换回来为什么满屏棋盘格子？只有亲眼走一遍完整的 6 步标准管线，每一步的数学意义才会豁然开朗。',
  principle: [
    '课件标准的频域滤波 6 步流程如下（以低通平滑为例）：',
    {
      ol: [
        '<b>① 中心化调制：f(x, y) · (−1)^(x+y)</b> — 把偶数格乘 +1、奇数格乘 −1，提前为把频谱原点移到中央做准备。',
        '<b>② 二维正变换（FFT）</b> — 得到已中心化的复数频谱 F(u, v)，正中央最亮点是直流平均灰度，越往外频率越高。',
        '<b>③ 构造传递函数 H(u, v)</b> — 按频点到中心的距离 D(u, v) 生成 0～1 的权重模板（白色 1 通过，黑色 0 阻断）。',
        '<b>④ 频域逐点相乘：G = F · H</b> — 把复数频谱 F 的实部与虚部分别乘以对应位置的实权重 H(u, v)，保留低频、衰减高频。',
        '<b>⑤ 二维逆变换（IFFT）</b> — 把改好的频谱还原回空域；此时像素里还残留着第 1 步乘进去的交替正负号！',
        '<b>⑥ 去调制还原：再乘 (−1)^(x+y)</b> — 同一位置连乘两次 (−1)^(x+y) 恒等于 +1，棋盘符号彻底消去，得到最终平滑后的实数图像！',
      ],
    },
  ],
  overview: (s) =>
    pipelineSvg(
      [
        { id: '1', tag: 'STEP 1', title: '中心化调制', sub: '乘 (−1)^(x+y)' },
        { id: '2', tag: 'STEP 2', title: '二维 FFT', sub: '进入频率域' },
        { id: '3', tag: 'STEP 3', title: '构造滤波器', sub: '生成 H(u,v)' },
        { id: '4', tag: 'STEP 4', title: '逐点相乘', sub: 'G = F · H' },
        { id: '5', tag: 'STEP 5', title: '二维 IFFT', sub: '回到空间域' },
        { id: '6', tag: 'STEP 6', title: '还原亮度', sub: '再乘 (−1)^(x+y)' },
      ],
      s.stage,
      '频域滤波六步标准流程',
    ),
  onStage: (s, id) => {
    s.stage = id;
  },
  guide:
    '<b>点击顶部流程图的第 1 步到第 6 步（或按下方「下一步 / 播放」）</b>，每一步都并排显示「本步输入 → 本步输出」的真实中间画面。特别留意第 1 步和第 5 步中灰底上的正负棋盘，以及第 6 步如何将其完全消去！',
  presets: [
    { label: '第 1 步：乘 (−1)^(x+y) 调制', state: { stage: '1', d: 14, type: '巴特沃思' } },
    { label: '第 4 步：频谱逐点相乘 F·H', state: { stage: '4', d: 14, type: '巴特沃思' } },
    { label: '第 5 步：逆变换后的棋盘残留', state: { stage: '5', d: 14, type: '巴特沃思' } },
    { label: '第 6 步：再乘一次彻底还原', state: { stage: '6', d: 14, type: '巴特沃思' } },
  ],
  controls: [
    range('d', '截止频率 D₀', 4, 36, 14),
    choice('type', '低通类型', '巴特沃思|高斯|理想'),
  ],
  init: { stage: '4' },
  play: (s, dir) => {
    let idx = (+s.stage - 1 + dir + 6) % 6;
    s.stage = String(idx + 1);
  },
  delay: 1400,
  params: [
    { key: 'd', name: '截止频率 D₀', meaning: '决定第 3、4 步滤波器白色通带圆的半径大小', effect: 'D₀ 越小，第 4 步外围频谱删得越多，第 6 步最终图越糊', watch: '第 3、4 步频谱白圈与第 6 步输出照片' },
    { key: 'type', name: '低通类型', meaning: '决定第 3 步 H(u,v) 边缘是陡峭截断还是平滑过渡', effect: '理想呈硬圆盘，巴特沃思与高斯边缘柔和渐变', watch: '第 3 步滤波器黑白边界与第 6 步是否有波纹' },
  ],
  draw: (s) => {
    let p = cachedPipeline(s.d, s.type, 2),
      st = +s.stage;
    let panels = [
      ['输入原图 f(x,y)', p.a],
      ['调制图 f·(−1)^(x+y)（中灰=0）', p.signed(p.b)],
      ['中心化频谱 |F(u,v)|', spec(p.f, false)],
      [`滤波器 H(u,v) · ${s.type} D₀=${s.d}`, p.h.map((v) => v * 255)],
      ['滤波后频谱 |F · H|', spec(p.g, false)],
      ['逆变换结果（仍含正负棋盘）', p.signed(p.r)],
      ['最终输出图像 g(x,y)', p.out],
    ];
    let map = { 1: [0, 1], 2: [1, 2], 3: [2, 3], 4: [2, 3, 4], 5: [4, 5], 6: [0, 5, 6] }[st];
    return (
      row(...map.map((k) => photo(panels[k][0], panels[k][1]))) +
      note(`当前处于 <b>第 ${st} / 6 步</b>`, `截止半径 D₀ = ${s.d}`, `最终输出均灰 ${fix(mean(p.out), 1)}（与原图 ${fix(mean(p.a), 1)} 一致）`)
    );
  },
  narrate: (s) => {
    const msgs = {
      1: `<b>第 1 步（调制）</b>：把输入图每个像素按坐标奇偶交替乘 +1 和 −1（中灰表示 0，亮为正、暗为负）。这一步纯属数学技巧，目的是让下一步 FFT 的零频恰好落在图像正中央。`,
      2: `<b>第 2 步（正变换 FFT）</b>：对调制后的矩阵做二维快速傅里叶变换，得到中心化复数频谱 F(u,v)（图中以对数幅度显示）。正中心最亮点是直流平均亮度，越往外对应越细密的边缘。`,
      3: `<b>第 3 步（构造滤波器）</b>：以正中心为原点，按每个频点距离 D(u,v) 生成 0～1 的实权重矩阵 H(u,v)。白区（H≈1）原样放行，黑区（H≈0）阻断滤除。`,
      4: `<b>第 4 步（频域逐点相乘）</b>：把复数频谱 F(u,v) 与 H(u,v) 逐像素相乘得到 G = F·H。观察右图：中心低频亮星被保留，外围代表细密纹理的高频一片漆黑！注意实际运算是对复数 F 的实部、虚部分别乘 H，绝不是拿显示用的对数图去乘。`,
      5: `<b>第 5 步（逆变换 IFFT）</b>：把 G(u,v) 逆变换回空域。画面为什么像棋盘一样正负交替发灰？因为第 1 步乘进去的 (−1)^(x+y) 还没有消掉！`,
      6: `<b>第 6 步（去调制还原）</b>：对逆变换结果再乘一次 (−1)^(x+y)，正负号两两相消得 +1，棋盘立刻消失，得到平滑后的清晰实图！把 D₀ 调小再看一次第 4 步和第 6 步的对照。`,
    };
    return msgs[s.stage];
  },
  formula: tex`g(x,y)=\operatorname{Re}\!\left[\mathcal F^{-1}\!\left\{H(u,v)\,\mathcal F\!\left\{f(x,y)(-1)^{x+y}\right\}\right\}\right](-1)^{x+y}`,
  symbols: 'f(x,y) 为原图，H(u,v) 为中心化频域传递函数；前后各乘一次 (−1)^(x+y) 实现中心化与还原。',
  pitfalls: [
    '<b>别忘了第 6 步再乘一次 (−1)^(x+y)</b>：若漏掉最后一步，输出的奇数位像素全是负数，直接显示会被截断成一半纯黑的棋盘格。',
    '<b>相乘的对象是复数 F(u,v)，不是对数幅度图</b>：对数 log(1+|F|) 只用来给人眼显示，参与滤波计算的必须是包含完整实部和虚部（相位）的原始复数谱。',
  ],
  related: ['7-2', '流程清楚了，下一节深入比较三种低通滤波器与完整因果链'],
});

// =========================================================================
// 7.2 三种频域低通滤波器与因果链（展示完整视觉因果链 + 四层参数 + 小数字例子）
// =========================================================================
lesson('7-2', '三种频域低通滤波器与因果链', {
  stars: 3,
  kind: 'observe',
  shared: true,
  hint: '共享图像 · 拖动截止频率 D₀，同步观察「频谱通带圆 → 浅红被滤高频 → 照片模糊 → 边缘放大变宽」',
  why: '光记住“截止频率越小，图像越模糊”只是死记硬背。要真正学懂频域低通滤波，必须亲眼看清一条完整的因果链：参数 D₀ 的改变，怎样一步步缩小频谱通带、削掉高频细节、拉宽空间过渡，最终让画面变模糊——同时搞懂理想、巴特沃思与高斯三种滤波器的分工。',
  principle: [
    '<b>什么是传递函数 H(u, v)？先看一个小数字例子</b>：假设某个高频分量的原始幅值是 <b>100</b>，在当前频率位置滤波器响应 H = <b>0.5</b>，那么滤波相乘后该频率就只剩下 <b>50</b>；如果 H = 0，该频率就被彻底砍掉。所谓频域滤波，就是给每个距离 D(u, v) 的频率分配一个 0～1 的保留比例！',
    {
      table: [
        '低通类型|在截止点 D = D₀ 的保留比例|过渡特点|核心优缺点',
        [
          ['理想低通 ILPF', '1（D≤D₀ 全通，D>D₀ 骤降为 0）', '垂直悬崖截断', '理论上最干脆，但空域产生强烈振铃（物理不可实现）'],
          ['巴特沃思 BLPF', '<b>恒为 0.5</b>（无论阶数 n 是几！）', 'n 越小越平缓，n 越大越陡峭逼近理想', 'n=1 无振铃、n=2 轻微振铃且平滑好，最灵活的折中方案'],
          ['高斯低通 GLPF', '<b>约 0.607</b>（e^(−1/2)）', '极其光滑的钟形衰减', '空域冲激响应仍为正高斯，<b>完全没有振铃</b>'],
        ],
      ],
    },
  ],
  guide:
    '<b>左图</b>同步画出三种低通曲线 H(D)（水平虚线标出 0.5 和 0.607，拖动蓝竖探针可读「原幅值 100 经滤波剩多少」）；<b>中图</b>在真实频谱上用蓝圈画通带、<b>浅红遮罩标出被衰减的高频区</b>；<b>右图</b>是滤波结果与右上角 <b>3× 局部边缘放大镜</b>，直接盯住边缘过渡带怎样变宽！',
  presets: [
    { label: 'D₀ = 24（通带较宽，细节保留多）', state: { d: 24, n: 2, type: '巴特沃思', r: 24 } },
    { label: 'D₀ = 8（通带收窄 → 因果链看变模糊）', state: { d: 8, n: 2, type: '巴特沃思', r: 8 } },
    { label: '巴特沃思 1 阶 vs 6 阶（D₀ 处恒为 0.5）', state: { d: 12, n: 6, type: '巴特沃思', r: 12 } },
    { label: '高斯低通（D₀ 处 ≈ 0.607，平滑无振铃）', state: { d: 10, n: 2, type: '高斯', r: 10 } },
  ],
  controls: [
    range('d', '截止频率 D₀', 3, 36, 12),
    range('n', '巴特沃思阶数 n', 1, 6, 2),
    choice('type', '应用到照片的类型', '巴特沃思|高斯|理想'),
    range('r', '频率探针 D(u,v)', 0, 48, 12),
  ],
  hit: { probe: setpoint('r', 49) },
  params: [
    { key: 'd', name: '截止频率 D₀', meaning: '划分允许通过的低频半径大小', effect: '增大后频谱蓝圈扩大、保留更多高频，图像更清晰；减小则变模糊', watch: '中图频谱蓝圈与浅红区域、右图照片与局部放大镜' },
    { key: 'n', name: '巴特沃思阶数 n', meaning: '控制巴特沃思曲线在 D₀ 附近的陡峭程度', effect: 'n 越大下降越急、越接近理想低通，但 D₀ 处始终钉死在 0.5', watch: '左图蓝虚线斜率（始终穿过 0.5 交点）' },
    { key: 'r', name: '探针距离 D(u,v)', meaning: '某频率点到频谱中心的欧氏距离（越大频率越高）', effect: '移动左图竖直探针，直读该频率「原幅值 100 → 过滤后剩多少」', watch: '左图三色圆点与底部数值读数' },
    { key: 'type', name: 'H(u,v) 类型', meaning: '决定中右两图实际应用哪一条传递函数曲线', effect: '切换理想/巴特沃思/高斯观察右图清晰度与边缘波纹差异', watch: '右图输出照片及右上角局部边缘放大镜' },
  ],
  draw: (s) => {
    let colors = [red, blue, green],
      dashes = ['', '6 3', '8 3 2 3'],
      curves = filters.map((k, i) => [seq(49, (d) => low(d, s.d, k, s.n)), colors[i], dashes[i]]);
    let a = getImage('摄影师'),
      F = fft2(a),
      hMask = transfer((d) => low(d, s.d, s.type, s.n)),
      out = filtered(F, hMask),
      sp = spec(F, true);
    let rPx = (s.d * 220) / N,
      specOverlay =
        `<defs><mask id="m72"><rect x="20" y="3" width="220" height="220" fill="white"/><circle cx="130" cy="113" r="${rPx}" fill="black"/></mask></defs>` +
        `<rect x="20" y="3" width="220" height="220" fill="#dc2626" opacity="0.28" mask="url(#m72)"/>` +
        dotAt(130, 113, rPx, 'none', '#60a5fa', 2) +
        pillTxt(130, 18, `D₀=${s.d} 蓝圈通带 / 浅红高频衰减`, '#1e3a8a', 10.5);
    // Magnified 32x32 crop around a sharp edge (row 28..59, col 42..73) overlaid in top-right corner of output
    let crop = raster((i, j) => clamp(out[(28 + i) * N + (42 + j)]), 32),
      cropOverlay =
        box(20 + (42 * 220) / N, 3 + (28 * 220) / N, (32 * 220) / N, (32 * 220) / N, 'none', '#f59e0b', 1.4) +
        box(156, 7, 80, 80, white, '#f59e0b', 1.8) +
        bitmap(crop, 158, 9, 76, 76, 32, true) +
        pillTxt(196, 95, '黄框 3× 边缘放大', amber, 10);
    let keptPct = (100 * sum(hMask.map((v) => +(v >= 0.5)))) / (N * N);
    s._lp = { vals: curves.map((c) => c[0][s.r]), keptPct, mseV: mse(a, out) };
    return (
      row(
        panel(
          '① 三种低通曲线 H(D)（点击拖探针 D）',
          plot(curves, {
            h: 224,
            hig: 1.05,
            probe: s.r,
            hit: 'probe',
            ticks: [0, 16, 32, 48],
            hlines: [
              [0.607, green, '0.607(高斯)', '2 3'],
              [0.5, blue, '0.5(巴特沃思)', '2 3'],
            ],
            vlines: [[s.d, gray, `D₀=${s.d}`, '3 3', 'bottom']],
            legendItems: filters.map((name, j) => [name, colors[j], dashes[j]]),
          }),
          300,
          228,
        ),
        photo('② 频谱通带圆与被衰减高频（浅红）', sp, specOverlay, true),
        photo(`③ ${s.type}低通结果（含局部放大）`, out, cropOverlay),
      ) +
      note(
        `在 D = ${s.r}（原幅值 100）：`,
        `<span style="color:${red}">理想 → ${fix(100 * curves[0][0][s.r], 1)}</span>`,
        `<span style="color:${blue}">巴特沃思(n=${s.n}) → <b>${fix(100 * curves[1][0][s.r], 1)}</b></span>`,
        `<span style="color:${green}">高斯 → <b>${fix(100 * curves[2][0][s.r], 1)}</b></span>`,
        `H ≥ 0.5 占比 ${fix(keptPct, 1)}%`,
      )
    );
  },
  narrate: (s) => {
    let { vals, keptPct } = s._lp,
      curH = vals[filters.indexOf(s.type)];
    return `<b>完整因果链（当前 ${s.type}低通，D₀ = ${s.d}）：</b><br>截止频率设为 <b>D₀ = ${s.d}</b> → 中图频谱通带圆仅覆盖全谱约 <b>${fix(keptPct, 1)}%</b> 的低频区 → 浅红色覆盖的高频成分（负责勾勒发丝、衣领等陡峭边缘）被大幅削弱 → 右图与黄框放大镜中边缘过渡带明显拉宽、图像${s.d <= 10 ? '<span class="warn">显著变模糊</span>' : s.d <= 18 ? '适度柔和去噪' : '大部分细节得以保留'}。<br>在当前探针 D = ${s.r} 处，若某频率原幅值为 100，经过 ${s.type}低通后仅保留 <b>${fix(100 * curH, 1)}</b>${s.r === s.d ? '（恰在截止点 D = D₀：巴特沃思恒为 50.0，高斯约 60.7！）' : '。'}`;
  },
  formula: tex`H_{\rm ILPF}(D)=[D\le D_0],\qquad H_{\rm BLPF}(D)=\frac{1}{1+(D/D_0)^{2n}},\qquad H_{\rm GLPF}(D)=e^{-D^2/(2D_0^2)}`,
  symbols: 'D(u,v) = √[(u−M/2)² + (v−N/2)²] 为频点到中心的距离；D₀ 为截止频率；n 为巴特沃思阶数。',
  pitfalls: [
    '<b>改变巴特沃思阶数 n 不会改变它在 D₀ 处的响应值</b>：因为 (D₀/D₀)^(2n) = 1^(2n) 恒为 1，所以 H_B(D₀) 永远等于 1/(1+1) = <b>0.5</b>！',
    '<b>频窄空宽法则</b>：D₀ 越小（频域允许通过的圆越窄），等价的空域模糊核反而越宽，画面也就越模糊。',
  ],
  related: ['7-3', '理想低通和高阶巴特沃思边缘为何出现鬼影波纹？下一节专讲振铃！'],
});

// =========================================================================
// 7.3 频域截断为什么会产生振铃现象（8大标杆核心）
// =========================================================================
lesson('7-3', '频域截断为什么会产生振铃现象', {
  stars: 3,
  kind: 'observe',
  shared: true,
  hint: '共享图像 · 切换理想 / 高阶巴特沃思 / 高斯低通，盯住中图红阴影负旁瓣与右图阶跃过冲',
  why: '很多人背过“理想低通有振铃、高斯低通没有振铃”，却始终想不通：我只是在频谱里干净利落地切掉高频，凭什么照片平直的边缘旁边会长出一圈圈明暗交替的波纹（鬼影）？这一节用 4 张联动图把振铃的成因彻底讲透。',
  principle: [
    '振铃现象的根源藏在<b>卷积定理（频域相乘 = 空域卷积）</b>里，只需三步就彻底打通：',
    {
      ol: [
        '<b>① 频域越陡峭，空域冲激响应 h(x) 震荡越剧烈</b>：理想低通在频域是一个垂直截断的方波（圆盘），它的傅里叶逆变换是 <b>sinc 函数（sin x / x）</b>——除了中心正主峰，两侧还有一串不断正负交替的旁瓣，其中跌破零线的部分就是<b>负旁瓣</b>（图中浅红阴影）。',
        '<b>② 用带负旁瓣的核去卷积一条阶跃边缘</b>：当滤波窗口从暗区滑向亮区时，先吞进正主峰使亮度上升；继续前移时，右侧的<b>负旁瓣</b>扫过暗区/亮区做减法，把刚爬上去的亮度又拉高冲过 1.0（<b>过冲</b>）或拉低跌破 0（<b>下冲</b>），来回摆动便形成了明暗交替的<b>振铃波纹</b>！',
        '<b>③ 为什么高斯低通永远零振铃？</b>：因为高斯函数的傅里叶逆变换<b>仍然是处处大于 0 的高斯函数</b>，一个负旁瓣都没有！全正权重平均一条阶跃边缘，输出绝不可能超过最大值或低于最小值，因此彻底杜绝振铃。',
      ],
    },
  ],
  guide:
    '<b>上排三图严格对应三步因果</b>：① 频域传递函数 H(D) 的截断陡峭度 → ② 对应的空域冲激响应 h(x)（<b>浅红阴影标出跌破零线的负旁瓣</b>）→ ③ 单位阶跃滤波输出（看蓝/红曲线在边缘处是否冲破 1.0 产生震荡波纹）。<b>下排</b>把当前选中的滤波器直接套在真实阶跃图上，亲眼看边缘旁边的亮暗条纹！',
  presets: [
    { label: '理想低通（强负旁瓣 → 剧烈振铃！）', state: { d: 8, n: 2, type: '理想' } },
    { label: '2 阶巴特沃思（轻微负旁瓣 → 几乎无振铃）', state: { d: 8, n: 2, type: '巴特沃思' } },
    { label: '6 阶巴特沃思（阶数太高 → 逼近理想出现振铃）', state: { d: 8, n: 6, type: '巴特沃思' } },
    { label: '高斯低通（零负旁瓣 → 0.0% 过冲！）', state: { d: 8, n: 2, type: '高斯' } },
  ],
  controls: [
    choice('type', '重点解剖滤波器', '理想|巴特沃思|高斯'),
    range('d', '截止频率 D₀', 3, 28, 8),
    range('n', '巴特沃思阶数 n', 1, 6, 2),
  ],
  disabled: (s, k) => k === 'n' && s.type !== '巴特沃思',
  params: [
    { key: 'type', name: '重点滤波器', meaning: '决定中图浅红负旁瓣高亮对象与下排二维实图滤波效果', effect: '理想 → 显著负旁瓣与波纹；高斯 → 零负旁瓣完全平滑', watch: '上中图浅红负旁瓣面积与下右图明暗条纹' },
    { key: 'd', name: '截止频率 D₀', meaning: '决定频域通带宽度', effect: 'D₀ 越小，空域冲激响应主峰越宽、振铃波纹间距也越宽（越显眼）', watch: '上中图冲激主峰宽度与下右图波纹条间距' },
    { key: 'n', name: '巴特沃思阶数 n', meaning: '控制巴特沃思边缘过渡的陡峭度', effect: 'n=1 无振铃，n=2 极轻微，n≥4 负旁瓣加深、振铃逼近理想低通', watch: '蓝虚线负旁瓣深度与过冲百分比' },
  ],
  draw: (s) => {
    let colors = [red, blue, green],
      dashes = ['', '6 3', '8 3 2 3'],
      signal = seq(N, (i) => +(i >= 64)),
      step = signal.slice(),
      im = step.map(() => 0);
    fft(step, im);
    let curves = filters.map((name) => {
      let f = (d) => low(abs(d), s.d, name, s.n),
        h = seq(N, (j) => f(freq(j))),
        r = h.map((v, j) => v * step[j]),
        b = h.map((v, j) => v * im[j]);
      fft(r, b, true);
      fft(h, h.map(() => 0), true);
      let hSlice = h.slice(96).concat(h.slice(0, 33)),
        peakH = max(...hSlice) || 1;
      return [seq(65, f), hSlice.map((v) => v / peakH), r.slice(32, 97)];
    });
    let selIdx = filters.indexOf(s.type),
      overshoots = curves.map((c) => max(0, max(...c[2]) - 1) * 100),
      minLobes = curves.map((c) => min(...c[1]));
    s._rg = { selIdx, overshoots, minLobes };

    let F = fft2(getImage('阶跃边缘')),
      mask = transfer((d) => low(d, s.d, s.type, s.n)),
      outImg = filtered(F, mask);

    // Put selected filter first in panel 2 so fillNeg shades the selected filter's negative lobes!
    let hSeries = [
      [curves[selIdx][1], colors[selIdx], dashes[selIdx]],
      ...filters.map((_, j) => (j === selIdx ? null : [curves[j][1], colors[j], dashes[j]])).filter(Boolean),
    ];

    return (
      row(
        panel(
          '① 频域传递函数 H(D)（看陡峭度）',
          plot(
            curves.map((c, j) => [c[0], colors[j], dashes[j]]),
            {
              probe: s.d,
              ticks: [0, 32, 64],
              x: 41,
              legendItems: filters.map((name, j) => [name, colors[j], dashes[j]]),
            },
          ),
          300,
          202,
        ),
        panel(
          `② 空域冲激响应 h(x)（红影=${s.type}负旁瓣）`,
          plot(hSeries, {
            probe: 32,
            l: -0.28,
            hig: 1.05,
            fillNeg: true,
            ticks: [[0, -32], [32, 0], [64, 32]],
            x: 41,
          }) + (minLobes[selIdx] < -0.01 ? pillTxt(220, 152, '负旁瓣 (< 0)', red, 10.5, 'start') : pillTxt(216, 146, '处处 ≥ 0，无负旁瓣', green, 10.5, 'middle')),
          300,
          202,
        ),
        panel(
          '③ 单位阶跃输出（冲破 1.0 即振铃）',
          plot(
            [...curves.map((c, j) => [c[2], colors[j], dashes[j]]), [signal.slice(32, 97), '#94a3b8', '2 2']],
            {
              probe: 32,
              l: -0.15,
              hig: 1.18,
              ticks: [[0, -32], [32, 0], [64, 32]],
              x: 41,
              hlines: [[1, gray, '目标 1.0', '2 3']],
            },
          ) + (overshoots[selIdx] > 0.5 ? pillTxt(50, 24, `过冲 +${fix(overshoots[selIdx], 1)}%`, red, 11, 'start', mono) : ''),
          300,
          202,
        ),
      ) +
      note(
        ...filters.map(
          (k, i) =>
            `<span style="color:${colors[i]}">${k}：最低旁瓣 ${fix(minLobes[i], 2)} · 过冲 <b>${fix(overshoots[i], 1)}%</b></span>`,
        ),
      ) +
      row(
        photo('二维输入（阶跃边缘）', getImage('阶跃边缘')),
        photo(`${s.type}低通 2D 传递函数`, shift(mask).map((v) => v * 255)),
        photo(`${s.type}低通 2D 输出（盯住边缘两侧条纹）`, outImg),
      )
    );
  },
  narrate: (s) => {
    let { selIdx, overshoots, minLobes } = s._rg,
      ov = overshoots[selIdx],
      ml = minLobes[selIdx];
    if (s.type === '理想')
      return `<span class="warn">剧烈振铃！</span> 理想低通在 D₀ = ${s.d} 处垂直截断 → 上中图空域冲激响应跌破零线形成深红<b>负旁瓣（最低 ${fix(ml, 2)}）</b> → 卷积阶跃边缘后产生高达 <b>+${fix(ov, 1)}%</b> 的向上过冲与来回震荡 → 下右图阶跃边界左右出现一排清晰的明暗鬼影条纹！`;
    if (s.type === '高斯')
      return `<span class="ok">完全零振铃！</span> 高斯低通在频域平滑衰减 → 它的逆变换仍是处处非负的高斯函数（最低值 <b>${fix(ml, 3)} ≥ 0</b>，零负旁瓣） → 阶跃响应单调平滑过渡，过冲为 <b>0.0%</b>，下右图边缘柔和干净、绝无条纹鬼影！`;
    return s.n <= 2
      ? `<span class="ok">${s.n} 阶巴特沃思：极佳折中。</span> 过渡较平缓，空域负旁瓣很浅（${fix(ml, 3)}），阶跃过冲仅 <b>${fix(ov, 1)}%</b>，肉眼几乎看不到振铃。把阶数 n 调到 6 观察它如何迅速逼近理想低通并产生强烈振铃！`
      : `<span class="warn">${s.n} 阶巴特沃思已出现明显振铃！</span> 阶数升高使曲线在 D₀ 处陡然变直 → 空域负旁瓣加深至 <b>${fix(ml, 2)}</b> → 阶跃过冲升至 <b>+${fix(ov, 1)}%</b>，下右图边缘旁出现波纹。`;
  },
  formula: tex`\operatorname{rect}\!\left(\frac{D}{2D_0}\right)\xleftrightarrow{\;\mathcal F^{-1}\;}\operatorname{sinc}\text{（含负旁瓣→振铃）},\qquad e^{-D^2/(2D_0^2)}\xleftrightarrow{\;\mathcal F^{-1}\;}e^{-2\pi^2 D_0^2 r^2}>0\text{（无振铃）}`,
  symbols: 'sinc 函数的负旁瓣是振铃的直接元凶；高斯函数经傅里叶逆变换后仍恒正，故永远无振铃。',
  pitfalls: ['<b>不要把“振铃”和“模糊”混为一谈</b>：三种低通都会让图像变模糊（因为都滤掉了高频），但只有含空域负旁瓣的滤波器（理想、高阶巴特沃思）才会在模糊的同时长出明暗波纹。'],
  check: [
    '把巴特沃思低通的阶数从 n = 1 提高到 n = 6，边缘为什么既更陡峭又更容易出现波纹？',
    '阶数越高，频域传递函数在 D₀ 处下降越突然、越接近理想低通的硬截断，其空域冲激响应的负旁瓣随之显著加深，从而在阶跃边缘激发出过冲和振铃波纹。',
  ],
  related: ['7-4', '用 1 减去低通滤波器，就得到专门突出边缘的高通滤波器'],
});

// =========================================================================
// 7.4 频域高通、高频提升与高频加强
// =========================================================================
lesson('7-4', '频域高通、高频提升与高频加强', {
  stars: 2,
  kind: 'observe',
  shared: true,
  hint: '共享图像 · 一键切换纯高通 / 高频提升 / 高频加强，看清常数 a 与系数 b 的分工',
  why: '低通滤波保留了缓慢变化的背景；用原图减去低通结果（等价于频域乘 H_hp = 1 − H_lp），就只剩下边缘与细节。但纯高通会把平均亮度（直流 F(0,0)）清零，导致画面几乎全黑——怎么既锐化边缘又留住正常背景？',
  principle: [
    {
      ol: [
        '<b>纯高通滤波：H_hp = 1 − H_lp</b> — 把中心直流与低频背景彻底滤除（H_hp(0,0) = 0），只突出轮廓边缘，结果画面整体发黑。',
        '<b>高频提升滤波（钝化模板）：H_hb = (A − 1) + H_hp</b> — 等价于把原图按比例加回高通边缘（a = A−1, b = 1），找回正常背景并提升锐度。',
        '<b>高频加强滤波：H_hfe = a + b · H_hp（a ≥ 0, b > a）</b> — 加常数 <b>a</b> 保护零频背景不丢失，再令 <b>b > 1</b> 独立放大高频边缘，同时兼顾正常明暗与强劲锐化！',
      ],
    },
  ],
  guide:
    '<b>左图</b>是原图，<b>中图</b>是纯高通提取出的有符号细节残差（中灰=0，白=亮侧边，黑=暗侧边），<b>右图</b>是按 a·原图 + b·残差 合成的最终输出。点击三个预设按钮，立刻看出 a=0 为什么发黑、a=1 b=1.8 为什么清晰通透！',
  presets: [
    { label: '纯高通（a=0, b=1 → 背景全黑）', state: { type: '高斯', mode: '纯高通', d: 9, a: 0, b: 1 } },
    { label: '高频提升（a=1, b=1 → 保背景微锐化）', state: { type: '高斯', mode: '高频提升', d: 9, a: 1, b: 1 } },
    { label: '高频加强（a=1, b=2.0 → 强边缘锐化）', state: { type: '高斯', mode: '高频加强', d: 9, a: 1, b: 2 } },
  ],
  controls: [
    choice('type', '基础高通类型', '高斯|巴特沃思|理想'),
    choice('mode', '增强模式', '纯高通|高频提升|高频加强'),
    range('d', '截止频率 D₀', 2, 36, 9),
    range('a', '背景保留系数 a', 0, 1.5, 1, 0.1),
    range('b', '高频加强系数 b', 0, 3, 1.8, 0.1),
  ],
  change: (s, k) => {
    if (k === 'mode') {
      s.a = s.mode === '纯高通' ? 0 : 1;
      s.b = s.mode === '高频加强' ? 1.8 : 1;
    } else if (k === 'a' || k === 'b') {
      s.mode = s.a === 0 ? '纯高通' : s.b > 1 ? '高频加强' : '高频提升';
    }
  },
  params: [
    { key: 'a', name: '背景系数 a', meaning: '赋予零频 F(0,0) 的常数增益 H_out(0,0) = a', effect: 'a = 0 时背景归黑；a = 1 时完整保留原图整体亮度', watch: '右图平坦背景区的明暗与底部「输出均值」' },
    { key: 'b', name: '高频系数 b', meaning: '对高通细节残差的放大倍数', effect: 'b > 1 进一步拉大边缘明暗反差，过高会同时放大高频噪声与白边截断', watch: '右图轮廓锐利度与底部「显示截断比例」' },
  ],
  draw: (s) => {
    let a = getImage(),
      f = fft2(a),
      res = filtered(f, transfer((d) => 1 - low(d, s.d, s.type, 2))),
      out = a.map((v, i) => s.a * v + s.b * res[i]),
      clipPct = (100 * out.filter((x) => x < -1e-5 || x > 255.00001).length) / out.length;
    s._hp = { avg: mean(out), clipPct };
    return (
      row(photo('原图 f', a), photo('高通细节残差（中灰 = 0）', res.map((v) => clamp(128 + v))), photo(`输出 · ${s.mode}（a=${s.a}, b=${s.b}）`, out.map((v) => clamp(v)))) +
      note(`零频增益 H(0,0) = <b>${s.a}</b>`, `输出均灰 ${fix(mean(out), 1)}`, `超出 [0,255] 截断像素 <b>${fix(clipPct, 1)}%</b>`)
    );
  },
  narrate: (s) => {
    if (s.a === 0)
      return `<span class="warn">纯高通模式（a = 0）</span>：直流分量 H(0,0) = 0 被彻底砍掉，所有平坦区域变黑（均值仅 ${fix(s._hp.avg, 1)}），画面中只剩亮边轮廓。把 a 调到 1 即可把正常背景请回来！`;
    return `<b>${s.mode}（H = ${s.a} + ${s.b}·H_hp）</b>：常数 a = ${s.a} 保护了零频直流使背景亮度自然（均值 ${fix(s._hp.avg, 1)}），系数 b = ${s.b} 把中图的边缘细节叠加回原图；${s._hp.clipPct > 12 ? `<span class="warn">注意已有 ${fix(s._hp.clipPct, 1)}% 像素超出 0～255 发生截断</span>，b 过大易出现刺眼白边与噪声放大。` : '轮廓明显更锐利且背景自然。'}`;
  },
  formula: tex`H_{\rm hp}=1-H_{\rm lp},\qquad H_{\rm hfe}(u,v)=a+b\,H_{\rm hp}(u,v)`,
  symbols: 'H_hp 为高通传递函数；a ≥ 0 保留零频背景，b > 1 放大高频边缘；高频提升是 b = 1、a = A − 1 的特例。',
});

// =========================================================================
// 8.1 图像退化模型与周期噪声复原（C 类：算法流程）
// =========================================================================
lesson('8-1', '图像退化模型与周期噪声复原', {
  stars: 3,
  kind: 'flow',
  ovHint: '从成像退化到频域/空域客观复原的物理链路',
  shared: true,
  hint: '共享图像 · 在下左「观测频谱」中直接点击对称噪点，对比陷波精准挖点与带阻挖环的差异',
  why: '相机抖动、镜头失焦、电路电磁干扰都会让清晰照片发生退化。很多人分不清「图像增强」和「图像复原」的区别，也不知道面对满屏斜条纹的周期噪声该在空域还是频域下手。',
  principle: [
    '<b>先彻底分清「图像增强」与「图像复原」</b>：两者目的都是改善图像质量，但<b>图像增强是主观过程</b>（不追究照片怎么坏的，只让人眼看起来舒服）；<b>图像复原是客观过程</b>（先建立物理退化模型 <b>g = h ∗ f + η</b>，再尽可能客观地求逆恢复出原始图像的最优估值 f̂）。',
    {
      ul: [
        '<b>周期噪声的频域突破口</b>：空域里周期条纹铺满整张照片，用均值/中值根本抹不掉（抹掉条纹照片也全糊了）；但在频域里，一条规则正弦条纹只浓缩为<b>关于原点共轭对称的一对孤立亮点</b>！',
        '<b>陷波滤波器（精准狙击）</b>：只在频谱上挖掉那一对对称亮点的小邻域，几乎不伤其他正常纹理，复原均方误差 MSE 骤降！',
        '<b>带阻滤波器（伤及无辜）</b>：把与干扰点同半径的一整圈环形频带全删掉，半径相近的正常画面纹理也会一并被破坏。',
      ],
    },
  ],
  overview: () =>
    pipelineSvg(
      [
        { title: '原始图像 f', sub: '理想清晰图', click: false },
        { title: '退化系统 h', sub: '空域卷积 h∗f', click: false },
        { title: '叠加噪声 +η', sub: '观测图 g=h∗f+η', tint: rose, stroke: red, click: false },
        { title: '频域/空域复原', sub: '陷波 / 排序滤波', tint: pale, stroke: blue, click: false },
        { title: '最优估值 f̂', sub: '最小化 MSE', tint: mint, stroke: green, click: false },
      ],
      '',
      '图像退化与复原模型',
    ),
  guide:
    '上排对比<b>原图 f → 退化图 g → 复原估值 f̂</b>；下排左图是观测图频谱（<b>红圈/红环标出将被阻断的频率区域</b>，直接点击噪点亮点可移动中心！），下中图是纯噪声频谱，下右图是噪声残差直方图。',
  presets: [
    { label: '周期条纹 → 陷波精准去噪（MSE 骤降）', state: { type: '周期', p: 42, mode: '陷波', r: 1, u: 5, v: 11 } },
    { label: '周期条纹 → 宽带阻（看整圈误伤纹理）', state: { type: '周期', p: 42, mode: '带阻', r: 8, u: 5, v: 11 } },
    { label: '周期条纹 → 错用空域均值（条纹去不掉）', state: { type: '周期', p: 42, mode: '均值', r: 1, u: 5, v: 11 } },
    { label: '高斯噪声 → 频谱分散全图（看残差钟形）', state: { type: '高斯', p: 25, mode: '均值', r: 2, u: 5, v: 11 } },
  ],
  controls: [
    choice('type', '退化噪声类型', '周期|高斯|椒盐'),
    range('p', '噪声强度', 0, 75, 42),
    choice('mode', '复原滤波器', '陷波|带阻|中值|均值'),
    range('r', '频域阻带半径', 0, 9, 1),
  ],
  init: { u: 5, v: 11 },
  disabled: (s, k) => k === 'r' && ['中值', '均值'].includes(s.mode),
  hit: {
    pick: (s, x, y) => {
      s.u = clamp(round(y * N) - 64, -63, 63);
      s.v = clamp(round(x * N) - 64, -63, 63);
    },
  },
  params: [
    { key: 'type', name: '噪声类型', meaning: '周期（对称亮星）、高斯（分散全谱）或椒盐（空域脉冲）', effect: '不同噪声在频谱和直方图上留下完全不同的指纹', watch: '下中图「噪声频谱」与下右图「残差直方图」' },
    { key: 'mode', name: '复原滤波器', meaning: '选择频域陷波、带阻，或空域中值、均值', effect: '周期噪声下陷波效果碾压其余三者', watch: '上右图复原清晰度与底部均方误差 MSE' },
    { key: 'r', name: '阻带半径', meaning: '频域红圈/红环挖除的频率格半径', effect: '半径越大，误删的正常图像频点越多，画质越易受损', watch: '下左图红色阻断面积与 MSE 变化' },
  ],
  draw: (s) => {
    let a = getImage(),
      b = noise(a, s.type, s.p),
      dif = b.map((v, i) => v - a[i]),
      f = fft2(b),
      h = transfer(
        (d, x, y) =>
          +(s.mode === '带阻'
            ? abs(d - hypot(s.u, s.v)) > s.r
            : min(hypot(x - s.u, y - s.v), hypot(x + s.u, y + s.v)) > s.r),
      ),
      spatial = ['中值', '均值'].includes(s.mode),
      out = (spatial ? blur(b, 3, s.mode) : filtered(f, h)).map((v) => clamp(v)),
      mBefore = mse(a, b),
      mAfter = mse(a, out);
    s._res = { mBefore, mAfter, onTarget: abs(s.u) === 5 && s.v === Math.sign(s.u) * 11 };

    let r0 = hypot(s.u, s.v),
      rIn = (max(0, r0 - s.r) * 220) / N,
      rOut = ((r0 + s.r) * 220) / N,
      cross = line(20, 114, 240, 114, '#64748b', 0.8, '3 3') + line(131, 3, 131, 223, '#64748b', 0.8, '3 3'),
      overlay =
        cross +
        (spatial
          ? ''
          : s.mode === '带阻'
            ? dotAt(131, 114, (rIn + rOut) / 2, 'none', '#ef444455', max(2, rOut - rIn)) +
              dotAt(131, 114, rOut, 'none', red, 1.3) +
              (rIn > 1 ? dotAt(131, 114, rIn, 'none', red, 1.3) : '')
            : [1, -1]
                .map((k) =>
                  dotAt(131 + (220 * k * s.v) / N, 114 + (220 * k * s.u) / N, max(4, ((s.r + 0.5) * 220) / N), '#ef444433', red, 1.6),
                )
                .join('')) +
        zone('pick', 20, 3, 220, 220);
    return (
      row(photo('原始图 f', a), photo(`退化观测 g（${s.type}噪声）`, b), photo(`${s.mode}复原估值 f̂`, out)) +
      row(
        photo('观测频谱（点击选中干扰频点）', spec(f), overlay, true),
        photo('纯噪声频谱（看能量分布）', spec(fft2(dif)), '', true),
        panel(
          '噪声残差分布直方图',
          plot([[hist(dif.map((v) => clamp(round((v + 255) / 2))), 64), blue]], {
            bars: true,
            ticks: [[0, -255], [32, 0], [63, 255]],
            x: 45,
            h: 224,
          }),
          300,
          228,
        ),
      ) +
      note(`频域中心 ±(${s.u}, ${s.v})`, `退化 MSE ${fix(mBefore, 1)} → 复原后 MSE <b>${fix(mAfter, 1)}</b>`)
    );
  },
  narrate: (s) => {
    let { mBefore, mAfter, onTarget } = s._res;
    if (s.type === '周期' && s.mode === '陷波')
      return onTarget
        ? `<span class="ok">精准命中周期干扰 ±(5, 11)！</span> 陷波只挖去一对共轭对称小红圈，几乎不伤其他频率，MSE 从 <b>${fix(mBefore, 1)}</b> 暴跌至 <b>${fix(mAfter, 1)}</b>，斜条纹瞬间消失！`
        : `<span class="warn">红圈偏离了真实干扰点 ±(5, 11)</span>：挖错了频率位置不仅去不掉条纹（MSE = ${fix(mAfter, 1)}），还会误伤原图正常成分。点「陷波精准去噪」预设或直接点击频谱里对称的亮星！`;
    if (s.type === '周期' && s.mode === '带阻')
      return `带阻把半径 ≈ ${fix(hypot(s.u, s.v), 1)} 周围<b>整整一圈红色环带</b>全删了 → 虽然条纹被压制，但同半径各个方向的正常画面纹理也遭殃（尤其 r=${s.r} 较大时，MSE = ${fix(mAfter, 1)} 远不如陷波精准）。`;
    if (s.type === '周期')
      return `面对铺满全图的周期条纹，空域 ${s.mode}滤波只能局部平滑，根本无法精准剔除固定频率条纹（MSE 仍高达 ${fix(mAfter, 1)}）。切到「陷波」体会频域复原的降维打击！`;
    return `观察下中图「纯噪声频谱」：${s.type}噪声能量弥漫在整个频谱平面，并不集中于少数亮星，因此无法靠挖几个陷波点消除，需要转回空域用均值/中值/阿尔法均值统计滤波复原。`;
  },
  formula: tex`g(x,y)=h(x,y)*f(x,y)+\eta(x,y),\qquad \widehat F(u,v)=H_{\rm notch}(u,v)\,G(u,v)`,
  symbols: 'f 为原图，h 为退化系统，η 为加性噪声，g 为观测图；因频谱共轭对称，陷波滤波器 H_notch 必成对对称出现。',
  pitfalls: ['<b>陷波点必须成对出现</b>：若只删 (+u₀, +v₀) 而不删 (−u₀, −v₀)，破坏共轭对称性，逆变换会出现虚部。'],
});

// =========================================================================
// 8.2 自适应中值滤波（8大标杆：动态高亮 A/B 层决策 SVG 流程图 + 实图扩窗对比）
// =========================================================================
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

function adaptiveFlowSvg(r, done, maxW) {
  // Textbook orthogonal SVG decision diagram of Level A & Level B, dynamically highlighting the exact path!
  let aPass = r.ok,
    bPass = done && r.ok && r.keep,
    bFail = done && r.ok && !r.keep,
    aGrow = !aPass && r.w < maxW,
    aLimit = !aPass && r.w >= maxW;
  const nd = (x, y, w, h, title, sub, active, accent = blue, fill = pale) =>
    box(x, y, w, h, active ? fill : white, active ? accent : '#b9c6d8', active ? 2 : 1.2, 4) +
    txt(x + w / 2, y + (sub ? h * 0.36 : h * 0.5), title, active ? accent : ink, 12.5, 'middle', sans, 'font-weight="600"') +
    (sub ? txt(x + w / 2, y + h * 0.72, sub, active ? accent : gray, 11, 'middle', mono) : '');

  let s =
    nd(12, 26, 134, 54, `取 ${r.w}×${r.w} 窗排序`, `lo=${r.lo} m=${r.m} hi=${r.hi}`, true, blue, pale) +
    arrow(146, 53, 182, 53, blue, 1.6) +
    nd(182, 18, 186, 70, 'A 层：中值非脉冲？', `${r.lo} < ${r.m} < ${r.hi} (${aPass ? '是' : '否'})`, true, aPass ? green : amber, aPass ? mint : lemon) +
    // A -> Yes -> B
    arrow(368, 53, 424, 53, aPass ? green : gray, aPass ? 2 : 1.2) +
    pillTxt(396, 40, '是', aPass ? green : gray, 11.5) +
    nd(424, 18, 184, 70, 'B 层：中心非脉冲？', `${r.lo} < ${r.v} < ${r.hi} (${!aPass ? '跳过' : r.keep ? '是' : '否'})`, aPass && done, bPass ? green : bFail ? blue : gray, bPass ? mint : bFail ? pale : white) +
    // B -> Yes -> keep center
    arrow(608, 38, 660, 38, bPass ? green : gray, bPass ? 2 : 1.2) +
    pillTxt(634, 26, '是', bPass ? green : gray, 11) +
    nd(660, 14, 148, 46, '保留原中心像素', `输出 ${r.v}`, bPass, green, mint) +
    // B -> No -> use med
    arrow(608, 72, 660, 72, bFail || aLimit ? blue : gray, bFail ? 2 : 1.2) +
    pillTxt(634, 62, '否', bFail ? blue : gray, 11) +
    nd(660, 68, 148, 46, '改用窗口中值', `输出 ${r.m}`, bFail || aLimit, blue, pale) +
    // A -> No -> grow or limit
    path([[275, 88], [275, 134], [344, 134]], !aPass ? amber : gray, !aPass ? 2 : 1.2) +
    arrow(344, 134, 360, 134, !aPass ? amber : gray, !aPass ? 2 : 1.2) +
    pillTxt(292, 110, '否', !aPass ? amber : gray, 11.5) +
    nd(360, 108, 224, 50, aLimit ? `已达上限 ${maxW}×${maxW}` : `扩大窗口至 ${r.w + 2}×${r.w + 2}`, aLimit ? '强制输出当前中值' : '返回重新排序检查 A 层', !aPass, aLimit ? red : amber, aLimit ? rose : lemon) +
    // Loop back arrow
    path([[360, 146], [79, 146], [79, 86]], aGrow ? amber : '#cbd5e1', aGrow ? 1.8 : 1.1, 'none', aGrow ? '' : '4 3') +
    arrow(79, 92, 79, 80, aGrow ? amber : '#cbd5e1', aGrow ? 1.8 : 1.1) +
    // Limit arrow to output med
    path([[584, 133], [734, 133], [734, 120]], aLimit ? red : '#cbd5e1', aLimit ? 1.8 : 1.1, 'none', aLimit ? '' : '4 3') +
    arrow(734, 124, 734, 114, aLimit ? red : '#cbd5e1', aLimit ? 1.8 : 1.1);
  return svg(820, 168, s, '自适应中值滤波 A/B 层动态决策流程图');
}

lesson('8-2', '自适应中值滤波（动态扩窗）', {
  stars: 2,
  kind: 'flow',
  ovHint: '随当前像素的 A / B 层判断轨迹实时高亮',
  shared: true,
  hint: '共享图像 · 点击左图任意噪点或正常线路像素，按「下一步 / 播放」追踪顶部 A/B 层高亮路径',
  why: '传统固定 3×3 中值滤波只适合低密度椒盐噪声（p < 20%）。一旦椒盐飙升到 50%，3×3 窗里大半都是 0 和 255，连中值本身也是噪点！如果干脆把全图都换成固定 7×7 大中值，噪点虽没了，电路板细走线也全糊成一团。自适应中值滤波靠两层判断完美兼顾二者。',
  principle: [
    '对每个像素都从最小 3×3 窗口起步，执行 <b>A 层（找可靠中值）</b> 与 <b>B 层（保护正常中心）</b> 两道关卡：',
    {
      ol: [
        '<b>A 层判断：z_min < z_med < z_max？</b> — 检查当前中值本身是不是极端噪点。若<b>不成立</b>，说明窗口内噪点太密，把窗口边长扩大 +2（3→5→7）重来，直到找到非脉冲中值或达到上限 S_max。',
        '<b>B 层判断：z_min < z_xy < z_max？</b> — A 层通过后，再检查原中心像素 z_xy 自己是不是噪点：若严格在极值之间，说明中心像素<b>大概率没坏，直接原样保留 z_xy（保护细微纹理！）</b>；否则才用安全中值 z_med 替换！',
      ],
    },
  ],
  overview: (s) => {
    let { noisy } = adaptiveImages(getImage('电路板'), s.p, +s.w),
      t = adapt(noisy, s.x, s.y, +s.w),
      r = t[min(s.j, t.length - 1)],
      done = s.j >= t.length;
    return adaptiveFlowSvg(r, done, +s.w);
  },
  guide:
    '<b>先看顶部动态流程图</b>（随当前像素实际走过的判断分支实时亮起！），再对照下方：<b>上排</b>展示含噪电路板（点击选点）、当前正在排序的 w×w 窗口以及各像素实际用到的最终窗口大小图（越亮扩窗越大）；<b>下排</b>直观对比「固定 7×7 中值」vs「自适应中值」的细线保持差距！',
  presets: [
    { label: '50% 高密椒盐 · 选噪点看扩窗替换', state: { p: 50, w: '7', x: 65, y: 33, j: 2 } },
    { label: '选正常像素看 B 层原样保留', state: { p: 50, w: '7', x: 64, y: 64, j: 2 } },
    { label: '限制上限 3×3（看高密噪声残留）', state: { p: 50, w: '3', x: 65, y: 33, j: 1 } },
  ],
  controls: [
    range('p', '椒盐总密度', 10, 80, 50, 5, '%'),
    choice('w', '最大允许窗口 S_max', '3|5|7', '7'),
    range('x', '观察行 x', 0, 127, 65),
    range('y', '观察列 y', 0, 127, 33),
  ],
  init: { j: 2 },
  change: (s) => (s.j = 0),
  hit: {
    pixel: (s, x, y) => {
      pixHit(s, x, y);
      s.j = 0;
    },
  },
  play: adaptiveStep,
  delay: 1100,
  params: [
    { key: 'p', name: '椒盐总密度', meaning: '随机置为 0 或 255 的像素总百分比', effect: '越高时小窗越难通过 A 层，迫使更多像素动态扩窗到 5×5 或 7×7', watch: '上右图「窗口尺寸图」变亮区域面积' },
    { key: 'w', name: '最大窗口 S_max', meaning: '允许动态扩展的最大窗口边长上限', effect: '高密度噪声下增大 S_max 可清净噪点，同时靠 B 层避免像固定大窗那样糊掉细线', watch: '下排左右两张结果图的电路走线清晰度对比' },
  ],
  draw: (s) => {
    let { noisy, out, fixed, map } = adaptiveImages(getImage('电路板'), s.p, +s.w),
      t = adapt(noisy, s.x, s.y, +s.w),
      r = t[min(s.j, t.length - 1)],
      done = s.j >= t.length;
    s._ad = { t, r, done, orig: getImage('电路板'), out, fixed };
    let traces = t.slice(0, s.j + 1).map((x) => x.w + '×' + x.w).join(' → ');
    return (
      row(
        photo(`含噪输入（${s.p}% 椒盐，点击选点）`, noisy, markPixel(s, r.w), true),
        panel(
          `当前窗口 ${r.w}×${r.w}（蓝为中心，红为 0/255）`,
          matrix(windowAt(noisy, s.x, s.y, r.w), r.w, 20, 3, 220 / r.w, (i) =>
            i === (r.w * r.w) >> 1 ? true : windowAt(noisy, s.x, s.y, r.w)[i] === 0 || windowAt(noisy, s.x, s.y, r.w)[i] === 255 ? rose : false,
          ),
          260,
          228,
        ),
        photo('实际使用窗口尺寸（越亮越大）', map, markPixel(s, r.w), true),
      ) +
      note(
        `扩窗轨迹：<b>${traces}</b>`,
        `z_min=${r.lo}　z_med=${r.m}　z_max=${r.hi}　z_xy=${r.v}`,
        `输出：<b>${r.v} → ${r.out}</b>`,
      ) +
      row(
        photo(`固定 ${s.w}×${s.w} 普通中值（MSE=${fix(mse(getImage('电路板'), fixed), 1)}）`, fixed),
        photo(`自适应中值输出（MSE=${fix(mse(getImage('电路板'), out), 1)}）`, out),
      )
    );
  },
  narrate: (s) => {
    let { t, r, done, orig, out, fixed } = s._ad;
    let stepDesc = !r.ok
      ? r.w < +s.w
        ? `<span class="warn">A 层未通过</span>（中值 ${r.m} 等于极值 ${r.lo} 或 ${r.hi}，仍是噪点！）→ 按顶部橙色分支动态扩大窗口至 ${r.w + 2}×${r.w + 2}（点击「下一步」查看）。`
        : `<span class="warn">A 层未通过且已达上限 ${s.w}×${s.w}</span> → 无法继续扩窗，强制输出当前中值 <b>${r.m}</b>。`
      : done
        ? r.keep
          ? `<span class="ok">A 层通过 → 进入 B 层也通过！</span> 原中心 z_xy = <b>${r.v}</b> 严格介于 ${r.lo} 与 ${r.hi} 之间，判定为未受损的正常像素 → <b>原样保留 ${r.v}</b>，不破坏电路板细节！`
          : `<span class="ok">A 层通过 → B 层拦截到噪点！</span> 原中心 z_xy = <b>${r.v}</b> 落到极值端，判定为脉冲噪点 → 用安全中值 <b>${r.m}</b> 精准替换！`
        : `在 ${r.w}×${r.w} 窗口下 <b>A 层通过</b>（${r.lo} < ${r.m} < ${r.hi}，中值安全），点击「下一步」进入 B 层检验原中心 z_xy = ${r.v}。`;
    return `${stepDesc}<br>全图对照：在 ${s.p}% 高密椒盐下，自适应中值 MSE 仅 <b>${fix(mse(orig, out), 1)}</b>，远优于固定 ${s.w}×${s.w} 中值的 ${fix(mse(orig, fixed), 1)}，因为它在干净处只用小窗并原样保留正常像素！`;
  },
  formula: tex`\mathrm{A}:\ z_{\min}<z_{\rm med}<z_{\max},\qquad \mathrm{B}:\ z_{\min}<z_{xy}<z_{\max}`,
  symbols: 'z_min、z_med、z_max 为当前窗口内最小、中值、最大灰度；z_xy 为当前中心像素原灰度。',
  pitfalls: ['<b>一片完全干净的纯色平坦区也会扩窗到上限</b>：因为全窗像素全相等（例如全是 120），严格不等式 120 < 120 < 120 始终不成立；到达 S_max 后输出中值 120，画面丝毫不受影响。'],
});

// =========================================================================
// 8.3 噪声概率密度（PDF）与阿尔法均值滤波
// =========================================================================
let alphaCache;
function mixedNoise(a, mode, p) {
  let R = rng(913);
  return a.map((v) => {
    let u = R();
    if (mode === '均匀噪声') return clamp(round(v + (u * 2 - 1) * p * 1.73));
    if (mode === '高斯噪声') return clamp(round(v + p * sqrt(-2 * Math.log(1 - u)) * cos(TAU * R())));
    if (mode === '椒盐噪声') return u < p / 200 ? 0 : u < p / 100 ? 255 : v;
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

lesson('8-3', '噪声概率密度（PDF）与阿尔法均值滤波', {
  stars: 2,
  kind: 'compute',
  shared: true,
  hint: '共享图像 · 调节首尾切除总数 d，联动下方 9 格排序切除示意图与混合噪声 MSE 对比',
  why: '面对现实世界里「既有高斯热噪声、又混着椒盐脉冲噪点」的混合退化，算术均值会被 0/255 椒盐拉偏，纯中值又不如均值擅长压制高斯随机起伏。修正后的阿尔法均值滤波用一条极巧妙的规则把两者的优点融为一体。',
  principle: [
    '选择复原滤波器前，先通过残差直方图识别噪声的概率密度分布（PDF）：<b>高斯噪声</b>呈钟形对称（热噪声）、<b>均匀噪声</b>呈区间平坦矩形（量化建模）、<b>椒盐噪声</b>只在黑白 0/255 两端出现尖峰。',
    '<b>修正后的阿尔法均值滤波（3×3 窗口共 mn = 9 像素）</b>：先把窗口内 9 个像素从小到大排好，<b>从最小端删去 d/2 个、从最大端删去 d/2 个极端值</b>，只对中间剩下的 (9 − d) 个像素求平均：',
    {
      ul: [
        '<b>d = 0</b>：一个不删 → 退化为<b>普通算术均值滤波</b>。',
        '<b>d = 8（即 mn − 1）</b>：首尾各删 4 个只剩正中 1 个 → 退化为<b>中值滤波</b>。',
        '<b>d = 2 或 4</b>：先切掉首尾 0 和 255 椒盐极端值，再把中间温和的高斯起伏平均抵消——混合噪声下的最优解！',
      ],
    },
  ],
  guide:
    '上排对比<b>含噪输入</b>、<b>残差直方图与红线理论 PDF 轮廓</b>及<b>阿尔法均值结果</b>；下排左侧给出<b>9 格排序首尾红叉切除示意图（随 d 实时联动！）</b>，右侧并排对照同图的均值（d=0）与中值（d=8）输出及 MSE。',
  presets: [
    { label: '混合噪声 + d=4（兼顾均值与中值，MSE 最低）', state: { mode: '高斯+椒盐混合', p: 24, d: '4' } },
    { label: '混合噪声 + d=0（退化为均值，被椒盐拉脏）', state: { mode: '高斯+椒盐混合', p: 24, d: '0' } },
    { label: '混合噪声 + d=8（退化为中值，高斯残留多）', state: { mode: '高斯+椒盐混合', p: 24, d: '8' } },
    { label: '查看纯均匀噪声 PDF（矩形分布）', state: { mode: '均匀噪声', p: 26, d: '0' } },
  ],
  controls: [
    choice('mode', '噪声模型', '高斯+椒盐混合|高斯噪声|均匀噪声|椒盐噪声'),
    range('p', '噪声强度', 6, 45, 24),
    choice('d', '首尾切除总数 d', '0|2|4|6|8', '4'),
  ],
  params: [
    { key: 'mode', name: '噪声模型', meaning: '决定生成哪种理论 PDF 的退化图像', effect: '改变上中图残差直方图的形状（钟形 / 矩形 / 两端尖峰）', watch: '上中图蓝柱与红线理论 PDF 的吻合形状' },
    { key: 'd', name: '首尾切除数 d', meaning: '排序后从两端合计剔除的极端像素数（每端 d/2 个）', effect: 'd=0 等价算术均值，d=8 等价中值，d=2/4 专克混合噪声', watch: '下左图红叉剔除的格数与底部阿尔法 MSE' },
  ],
  draw: (s) => {
    let d = +s.d,
      cut = d >> 1,
      { a, noisy, dif, out, avg, md } = cachedAlpha(s.mode, s.p, d),
      h = hist(dif.map((v) => clamp(round((v + 255) / 2))), 64),
      hMax = max(1, ...h),
      sig = max(4, s.p * (s.mode === '高斯+椒盐混合' ? 0.75 : 1)),
      half = s.p * 1.73;
    let pdfCurve = seq(64, (i) => {
      let z = (i - 31.5) * 8;
      if (s.mode === '均匀噪声') return abs(z) <= half ? hMax * 0.72 : 0;
      if (s.mode === '椒盐噪声') return i <= 2 || i >= 61 ? hMax * 0.8 : 0;
      return hMax * 0.85 * exp(-(z * z) / (2 * sig * sig));
    });
    let demoSorted = [0, 92, 98, 100, 102, 104, 108, 114, 255],
      demoKept = demoSorted.slice(cut, 9 - cut),
      demoMean = mean(demoKept);
    let mN = mse(a, noisy),
      mAvg = mse(a, avg),
      mMd = mse(a, md),
      mOut = mse(a, out);
    s._al = { d, cut, demoKept, demoMean, mN, mAvg, mMd, mOut };

    let trimStrip = panel(
      `原理示意：排序 9 格首尾各切 ${cut} 格（保留 ${9 - d} 格求平均）`,
      repeat(9, (i) => {
        let x = 8 + i * 31.5,
          drop = i < cut || i >= 9 - cut;
        return (
          box(x, 62, 29, 44, drop ? rose : pale, drop ? red : blue, 1.3) +
          txt(x + 14.5, 84, demoSorted[i], drop ? red : blue, 12.5, 'middle', mono) +
          (drop ? line(x + 3, 66, x + 26, 102, red, 1.3) : '')
        );
      }) +
        txt(150, 32, '示例含「高斯+椒盐」邻域排序结果', gray, 12.5) +
        txt(150, 134, `保留均值 = ${sum(demoKept)} ÷ ${demoKept.length} = ${fix(demoMean)}`, blue, 13.5, 'middle', mono) +
        txt(150, 160, d === 0 ? '当前 d=0 → 退化为算术均值' : d === 8 ? '当前 d=8 → 退化为中值滤波' : '两端 0 与 255 已被精准切除！', d === 0 ? red : green, 12.5),
      300,
      200,
    );

    return (
      row(
        photo(`含噪输入 · ${s.mode}`, noisy),
        panel(
          '残差分布（蓝柱）与理论 PDF（红线）',
          plot([[h, '#93c5fd']], { bars: true, h: 224, x: 44, ticks: [[0, -255], [32, 0], [63, 255]] }) +
            plot([[pdfCurve, red]], { h: 224, x: 44, hig: hMax, l: 0, labels: false, ticks: [] }),
          300,
          228,
        ),
        photo(`阿尔法均值滤波（d = ${d}）`, out),
      ) +
      row(
        trimStrip,
        photo(`对比：算术均值 d=0（MSE=${fix(mAvg, 1)}）`, avg),
        photo(`对比：中值滤波 d=8（MSE=${fix(mMd, 1)}）`, md),
      ) +
      note(
        `每窗保留 <b>${9 - d} / 9</b> 个像素`,
        `含噪 MSE ${fix(mN, 1)}`,
        `均值 MSE ${fix(mAvg, 1)}`,
        `中值 MSE ${fix(mMd, 1)}`,
        `阿尔法均值 MSE <b>${fix(mOut, 1)}</b>`,
      )
    );
  },
  narrate: (s) => {
    let { d, cut, demoMean, mAvg, mMd, mOut } = s._al;
    let bestTag = mOut <= min(mAvg, mMd) + 0.5 ? '<span class="ok">在三种方法里 MSE 表现最优！</span>' : '';
    return `当前切除总数 <b>d = ${d}</b>（首尾各删 ${cut} 格，保留中间 ${9 - d} 格求平均，示例邻域输出 <b>${fix(demoMean)}</b>）。在「${s.mode}」下，阿尔法均值 MSE = <b>${fix(mOut, 1)}</b>（对比均值 ${fix(mAvg, 1)}、中值 ${fix(mMd, 1)}）。${bestTag}${d === 0 ? ' d = 0 时未剔除极端值，恰好等价算术均值。' : d === 8 ? ' d = 8 时仅剩最中间 1 格，恰好等价中值滤波。' : ' 切除两端椒盐尖峰后再对中间像素平均，成功兼顾去脉冲与压高斯！'}`;
  },
  formula: tex`\hat f(x,y)=\frac{1}{mn-d}\sum_{(s,t)\in S_{\rm trim}} g(s,t),\qquad d\in\{0,2,4,\dots,mn-1\}`,
  symbols: 'S_trim 为窗口 mn 个像素排序后首尾各删去 d/2 个极端值所剩余的 mn − d 个像素。',
});
