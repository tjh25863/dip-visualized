'use strict';
// Each scene keeps its own controls. Reuse a key within a lesson to carry a value forward.
const courses = {},
  lemon = '#fff0cc',
  rose = '#ffe6e3';
function course(id, lead, symbols, help, steps) {
  const l = lessons.find((a) => a.id === 's' + id);
  l.tips = help.split('|');
  if (l.tips.length !== l.controls.length) throw Error('参数说明 ' + id);
  const init = () => Object.fromEntries(steps.flatMap((s) => s[2].map((c) => [c.key, c.val])));
  courses[l.id] = { l, lead, symbols, steps, init, data: init(), i: 0 };
}
const mat = (title, a, n, mark, fmt = (v) => (typeof v === 'number' ? fix(v) : v)) => {
  let d = min(54, 250 / n, 166 / Math.ceil(a.length / n));
  return panel(
    title,
    matrix(a, n, 150 - (n * d) / 2, (176 - d * Math.ceil(a.length / n)) / 2, d, mark, fmt),
    300,
    176,
  );
};
const graph = (title, a, opts = {}, b = null) =>
  panel(title, plot([[a, blue], ...(b ? [[b, red, '5 3']] : [])], { h: 176, ...opts }), 300, 176);
const barplot = (title, a, pick, hig) => graph(title, a, { bars: true, pick, hig, ticks: seq(a.length) });
const tab = (heads, rows, pick = -1) =>
  `<div class="scrolltable"><table><thead><tr>${heads
    .split('|')
    .map((t) => `<th>${t}</th>`)
    .join(
      '',
    )}</tr></thead><tbody>${rows.map((r, i) => `<tr class="${i === pick ? 'lit' : ''}">${r.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const stack = (title, lines, focus = -1) =>
  panel(
    title,
    repeat(lines.length, (i) =>
      txt(
        150,
        ((i + 0.5) * 174) / lines.length,
        lines[i],
        i === focus ? blue : ink,
        min(16, 266 / [...String(lines[i])].reduce((s, c) => s + (c.charCodeAt(0) > 255 ? 1 : 0.6), 0)),
      ),
    ),
    300,
    176,
  );
function subHtml(t) {
  return String(t).replace(/([a-zA-Zσ²³])_([a-zA-Z0-9]+)/g, '$1<sub>$2</sub>');
}
function lessonBody(l, seen) {
  const g = courses[l.id];
  if (!g) throw Error('缺少分步讲解 ' + l.id);
  return `<p>${termsIn(g.lead, seen)}</p>
  <div class="study" id="learn-${l.id}" tabindex="-1">
   <div class="modes"><button data-g="learn" aria-pressed="true">分步讲解</button><button data-g="lab" aria-pressed="false">自由实验</button><div class="spacer"></div><button class="icon" title="复制当前讲解的链接" aria-label="复制当前讲解的链接" data-g="share">${icon('link')}</button><button class="icon" data-g="reset">${icon('reset')}重新开始</button></div>
   <div class="guided">
    <div class="stages">${g.steps.map(([name], i) => `<button data-g="${i}">${i + 1} ${name}</button>`).join('')}</div>
    <div class="aim"></div><div class="scene"></div><div class="adjust"></div><div class="focusplay"></div>
    <div class="reason" aria-live="polite"></div>
    <div class="walk"><button data-g="back">上一步</button><button data-g="auto" title="从本步开始，自动改变示例参数">自动讲解</button><button data-g="next" class="primary">下一步</button></div>
   </div>
   <div class="lab" hidden><div class="labnote">自由实验使用独立数据，切回分步讲解可继续原来的算例。</div><p>${termsIn(l.intro, seen)}</p>${figure(l)}</div>
  </div><p class="symbols">${termsIn(g.symbols, seen)}</p>`;
}
function stopGuide(g) {
  clearTimeout(g.timer);
  g.timer = 0;
  $('[data-g=auto]', g.el).textContent = '自动讲解';
}
function guideView(g, mode, scroll = false) {
  stopGuide(g);
  g.l.pause();
  $('.guided', g.el).hidden = mode;
  $('.lab', g.el).hidden = !mode;
  for (let a of $$('.modes button[data-g]', g.el))
    if (['lab', 'learn'].includes(a.dataset.g))
      a.setAttribute('aria-pressed', (a.dataset.g === 'lab') === mode);
  if (scroll) g.el.scrollIntoView({ block: 'start' });
}
function drawStep(g, setup = true) {
  let { el, i, steps, data } = g,
    [name, aim, cs, draw] = steps[i];
  if (setup) {
    $$('.stages button', el).forEach((e, j) => e.setAttribute('aria-current', j === i ? 'step' : 'false'));
    $('.aim', el).innerHTML = `<b>${i + 1} / ${steps.length}</b>　${termsIn(aim)}`;
    $('.adjust', el).innerHTML = cs.map((c) => ctl(c).replace('data-k=', 'data-guide=')).join('');

    $$('[data-guide]', el).forEach((e) => (e.value = data[e.dataset.guide]));
    $('[data-g=back]', el).disabled = i === 0;
    $('[data-g=next]', el).textContent = i === steps.length - 1 ? '进入自由实验' : '下一步';
  }
  const cue = stepCue(g);
  const play = $('.focusplay', el);
  if (setup)
    play.innerHTML = cue?.[2]
      ? `<button data-g="less">−</button><span>${cue[2]}</span><button data-g="more">＋</button>`
      : '';
  if (cue?.[2]) {
    const c = cs.find((c) => c.key === cue[0]);
    $('[data-g=less]', el).disabled = data[c.key] <= c.min;
    $('[data-g=more]', el).disabled = data[c.key] >= c.max;
  }
  $$('input[data-guide]', el).forEach(
    (e) => (e.nextElementSibling.textContent = e.value + cs.find((c) => c.key === e.dataset.guide).unit),
  );
  if (g.l.id === 's7-1') {
    let order = $('.adjust [data-guide=n]', el);
    if (order) order.disabled = !steps[i][0].includes('截止点') && data.type !== '巴特沃思';
  }
  if (g.l.id === 's2-1' && i === 1) $('[data-guide=gamma]', el).disabled = data.mode !== '幂律';
  let [art, calc, why] = draw(data);
  $('.scene', el).innerHTML = art;
  $('.reason', el).innerHTML = `<div class="calc">${calc}</div><div>${termsIn(why)}</div>`;
}
function startGuides() {
  let io = new IntersectionObserver((entries) =>
    entries.forEach((e) => {
      if (!e.isIntersecting) stopGuide(courses[e.target.parentNode.id]);
    }),
  );
  for (let g of Object.values(courses)) {
    const el = (g.el = $('#learn-' + g.l.id));
    drawStep(g);
    io.observe(el);
    el.addEventListener('input', (e) => {
      const k = e.target.dataset.guide;
      if (!k) return;
      stopGuide(g);
      g.data[k] = e.target.type === 'range' ? +e.target.value : e.target.value;
      drawStep(g, false);
    });
    el.addEventListener('click', (e) => {
      let a = e.target.closest('[data-g]')?.dataset.g;
      if (!a) return;
      const playing = g.timer;
      stopGuide(g);
      if (a === 'share') {
        if ($('.guided', el).hidden) return share(g.l);
        return copy(
          location.href.split('#')[0] +
            '#' +
            g.l.id +
            '/' +
            (g.i + 1) +
            '?' +
            encodeURIComponent(JSON.stringify(g.data)),
        );
      }
      if (a === 'more' || a === 'less') {
        let input = $('[data-guide=' + stepCue(g)[0] + ']', el);
        if (a === 'more') input.stepUp();
        else input.stepDown();
        input.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
      if (a === 'auto') {
        if (playing) return;

        drawStep(g);
        $('[data-g=auto]', el).textContent = '暂停';
        animateGuide(g);
        return;
      }
      if (a === 'learn' || a === 'lab') return guideView(g, a === 'lab');
      if (a === 'next' && g.i === g.steps.length - 1) return guideView(g, true, true);
      if (a === 'reset') {
        g.data = g.init();
        g.i = 0;
        g.l.pause();
        g.l.state = g.l.init();
        render(g.l);
        guideView(g, false);
      } else g.i = a === 'back' ? g.i - 1 : a === 'next' ? g.i + 1 : +a;
      drawStep(g);
      if ($('.aim', el).getBoundingClientRect().top < 58) el.scrollIntoView();
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) Object.values(courses).forEach(stopGuide);
  });
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-term]');
    if (btn) {
      e.stopPropagation();
      showTerm(btn.dataset.term, btn);
    } else if (!e.target.closest('#popover')) {
      closePopover();
    }
  });
}
function closePopover() {
  const pop = $('#popover');
  if (pop) pop.hidden = true;
}
function showTerm(t, anchor) {
  const entry = gloss[t];
  if (!entry) return;
  const [id, cat, info] = entry,
    l = lessons.find((l) => l.id === 's' + id),
    pop = $('#popover');
  if (!pop || (anchor && anchor.closest('#dialog'))) {
    modal(
      t,
      `<div class="popmeta"><span>${cat}</span></div><p>${subHtml(info)}</p>${l ? `<a class="related" href="#s${id}">前往图解 ${id.replace('-', '.')}　${l.title} ↗</a>` : ''}`,
    );
    return;
  }
  pop.innerHTML = `<div class="pophead"><b>${esc(t)}</b><span class="popcat">${esc(cat)}</span><button class="popclose" aria-label="关闭">×</button></div><p>${subHtml(info)}</p>${l ? `<a class="related" href="#s${id}">前往图解 ${id.replace('-', '.')}　${l.title} ↗</a>` : ''}`;
  pop.hidden = false;
  $('.popclose', pop).onclick = closePopover;
  if (anchor) {
    const r = anchor.getBoundingClientRect(),
      pw = min(360, innerWidth - 24);
    pop.style.width = pw + 'px';
    const ph = pop.offsetHeight || 140;
    let left = clamp(r.left, 12, innerWidth - pw - 12);
    let top = r.bottom + 8;
    if (top + ph > innerHeight - 12 && r.top - ph - 8 > 12) top = r.top - ph - 8;
    pop.style.left = left + 'px';
    pop.style.top = max(12, top) + 'px';
  }
}
function termsIn(t, seen = new Set()) {
  let added = 0;
  return subHtml(t).replace(/(<[^>]+>)|([a-zA-Z0-9\u4e00-\u9fff]+)/g, (chunk, tag) => {
    if (tag) return tag;
    return chunk.replace(termPattern, (m) =>
      seen.has(m) || added >= 3
        ? m
        : (seen.add(m), added++, `<button class="term" data-term="${m}">${m}</button>`),
    );
  });
}
function paramTips(l) {
  if (!l.tips) return '';
  return `<details class="tips"><summary>参数怎么用</summary>${l.controls.map((c, i) => `<div><b>${c.label}</b>　${subHtml(l.tips[i])}</div>`).join('')}</details>`;
}
function tipFocus(l, key) {
  if (!l.tips) return;
  let j = l.controls.findIndex((c) => c.key === key);
  if (j < 0) return;
  l.focusKey = key;
  const c = l.controls[j];
  $('.hintnow', l.el).innerHTML = `<b>${c.label}　${esc(l.state[key])}${c.unit || ''}</b>　${subHtml(l.tips[j])}`;
}

// Curated intermediate values show a change of one variable before moving on.
const stepFrames = {
  's1-1': [
    ['y', [60, 61, 62, 63, 64]],
    ['n', ['128', '32', '8']],
    ['b', [8, 4, 2, 1]],
  ],
  's1-2': [['n', [8, 9, 12, 8]]],
  's1-3': [
    ['y', [1, 2, 3, 4]],
    ['bridge', ['0', '1']],
  ],
  's1-4': [
    ['r', [255, 0, 220]],
    ['delta', [0, 50, -40]],
    ['roi', ['中心 2×2', '上半区', '主对角线']],
  ],
  's2-1': [
    ['i', seq(16, (i) => i + 1), '逐个像素'],
    ['gamma', [1, 0.5, 2]],
  ],
  's2-2': [
    ['k', seq(4)],
    ['k', seq(4)],
    ['k', seq(4)],
    ['k', seq(4)],
    ['j', seq(16, (i) => i + 1), '逐个替换'],
    ['l', [4, 2, 8]],
  ],
  's2-3': [
    ['k', [0, 1, 2]],
    ['k', seq(8), '逐级匹配'],
    ['q', [1, 2, 3]],
    ['q', [1, 2, 3], '逐组划界'],
    ['q', [1, 2, 3]],
    ['k', [1, 4, 7]],
  ],
  's3-1': [
    ['shape', ['十字形', '方形']],
    ['v', [255, 100, 255]],
    ['v', [255, 100, 255]],
    ['v', [255, 15]],
  ],
  's3-2': [
    ['j', seq(9, (i) => i + 1), '移动窗口'],
    ['n', seq(9, (i) => i + 1), '逐项乘加'],
    ['pad', ['补零', '复制边缘', '镜像']],
  ],
  's3-3': [['v', [30, 80, 150, 30]]],
  's4-1': [
    ['v', [80, 10, 0, 80]],
    ['axis', ['行 x', '列 y']],
    ['j', seq(9, (i) => i + 1), '逐格写入'],
    ['c', [20, 21, 40]],
  ],
  's4-2': [
    ['d', [0, 1, 2, 3]],
    ['t', [1, 2, 3]],
    ['t', seq(6), '逐档移动阈值'],
  ],
  's4-3': [['t', [0.1, 0.3, 0.45, 0.5, 0.55, 0.7, 0.9]]],
  's4-4': [['l', [0, 1, 2, 3]]],
  's5-1': [
    ['k', seq(8, (i) => i + 1), '逐位编码'],
    ['num', seq(8, (i) => i + 1), '逐个计数'],
    ['t', [0, 1, 2]],
  ],
  's5-2': [
    ['right', [10, 30, 50]],
    ['bins', ['9', '12', '9']],
    ['count', [0, 1, 2, 3, 4, 8, 16, 32, 64], '逐个投票'],
    ['j', [1, 2, 3, 7, 8, 9], '移动一块'],
    ['gain', [1, 2, 3]],
    ['progress', [0, 1, 5, 20, 40, 75, 100]],
  ],
  's5-3': [['v', [0, 10, 60, 100]]],
  's6-1': [
    ['ph', [0, 90, 180, 270, 360]],
    ['amp', [0, 12, 24]],
    ['f', [2, 5, 7]],
    ['u', [0, 2, 4, -4]],
    ['ph', [0, 45, 90, 180]],
    ['mode', ['原样', '乘正负棋盘']],
    ['d', [0, 2, 4, 8, 16, 32, 64, 91]],
  ],
  's6-2': [
    ['offset', [0, 16, 32, 64]],
    ['q', [0, 45, 90, 135, 180]],
  ],
  's6-3': [
    ['f', [1, 4, 8, 10]],
    ['k', seq(4)],
  ],
  's6-4': [
    ['ang', [0, 30, 60, 90, 120]],
    ['w', [6, 14, 26, 42]],
  ],
  's7-1': [
    null,
    null,
    ['d', [3, 10, 20]],
    ['d', [20, 10]],
    null,
    ['d', [3, 10, 32]],
    ['r', [0, 16, 32, 40]],
    ['d', [32, 12, 4]],
    ['type', ['理想', '巴特沃思', '高斯']],
  ],
  's7-2': [
    ['k', seq(8), '逐点比较'],
    ['b', [0, 1, 2]],
  ],
  's8-1': [
    ['n', [0, 15, 30]],
    ['u', [3, 4, 5]],
  ],
  's8-2': [null, ['limit', ['3', '5']], ['v', ['255', '125', '0']]],
  's8-3': [
    ['kind', ['高斯噪声', '均匀噪声', '椒盐噪声']],
    ['d', ['0', '2', '4', '8']],
  ],
  's9-1': [
    ['w', [-1, 0, 1, 2]],
    ['j', seq(9, (i) => i + 1), '移动窗口'],
    ['n', [1, 2, 3, 4]],
  ],
  's9-2': [
    ['t', [1, 2, 3]],
    ['ch', ['R', 'G', 'B']],
    ['cout', [1, 4, 8, 16]],
    ['j', seq(16, (i) => i + 1), '移动卷积核'],
    null,
    ['q', [1, 2, 3, 4], '移动池化窗'],
    ['label', ['甲', '乙']],
    ['size', ['7', '14']],
  ],
  's9-3': [
    ['x', [-1, 0, 1, 2, 3]],
    ['n', [1, 2, 4, 8, 12]],
  ],
  's9-4': [
    ['w', [0.25, 0, -0.5]],
    ['k', [1, 2, 3]],
    ['b', [256, 128, 64, 32]],
  ],
};
function stepCue(g) {
  return stepFrames[g.l.id]?.[g.i];
}
function animateGuide(g) {
  let j = 0;
  function advance() {
    let [k, values] = stepCue(g) || [null, []];
    if (j < values.length) {
      const input = $('[data-guide=' + k + ']', g.el);
      g.data[k] = values[j++];
      input.value = g.data[k];
      drawStep(g, false);
      g.timer = setTimeout(
        advance,
        j === values.length ? 3700 : Math.max(440, Math.min(2300, 6900 / values.length)),
      );
    } else if (g.i < g.steps.length - 1) {
      g.i++;
      j = 0;
      drawStep(g);
      g.timer = setTimeout(advance, stepCue(g) ? 1400 : 6400);
    } else stopGuide(g);
  }
  if (stepCue(g)) advance();
  else g.timer = setTimeout(advance, 6000);
}

function openStep(id, number, encoded) {
  const g = courses[id];
  if (!g || !/^\d+$/.test(number) || +number < 1 || +number > g.steps.length) return;
  guideView(g, false);
  g.i = +number - 1;
  if (encoded)
    try {
      const raw = JSON.parse(decodeURIComponent(encoded)),
        v = g.init();
      for (const c of g.steps.flatMap((s) => s[2])) {
        const x = raw[c.key];
        if (
          c.opts
            ? c.opts.includes(x)
            : Number.isFinite(x) &&
              x >= c.min &&
              x <= c.max &&
              abs(round((x - c.min) / c.step) - (x - c.min) / c.step) < 1e-7
        )
          v[c.key] = x;
      }
      g.data = v;
    } catch {
      toast('参数链接无效，保留当前算例');
    }
  drawStep(g);
  $('#' + id).scrollIntoView();
}

const prompts = {
  's1-1': [
    '图像出现一圈圈灰阶，增加采样点有用吗？',
    '在平滑渐变上把灰度减到 2 位，再把每边点数从 16 调回 128。可用亮度仍只有 4 档，灰阶分界还在。提高位数才会让台阶变细。',
  ],
  's2-2': [
    '能让 16 格刚好均分到 4 个桶吗？',
    '每个桶应有 4 格，但原灰度 1 已占 7 格，同一灰度只能整体映射。无论怎样重新指定灰度，都无法用这一张映射表把它拆成两组。',
  ],
  's2-3': [
    '为什么 0.44 在两种方法下去了不同地方？',
    'SML 比较 |0.44 − 0.20| 与 |0.44 − 0.80|，选前者。GML 先替目标 0.20 找边界，0.19 比 0.44 更近，第一组到此结束。对应 0.44 的那 25 个像素只能留给下一组。',
  ],
  's3-1': [
    '把异常值从 255 换成 0，中值也保持 15 吗？',
    '把九个样本中的最大值放到最小端，其余样本在排序中的位置往后挪一格。新的第 5 项是 14。中值对极端数值不敏感，仍会受到排序变化的影响。',
  ],
  's3-2': [
    '卷积核转过 180°，输出一定变吗？',
    '换用拉普拉斯核试一次。它绕中心旋转后与自己重合，两种输出完全相同。再换 Prewitt 看分量符号，两个分量变号后绝对值之和仍相同。',
  ],
  's4-1': [
    '一条竖直的明暗边界，哪个分量更强？',
    '沿边界上下移动时灰度变化很小，向右跨过边界时变化很大。按本书行 x、列 y 的约定，主要响应在 Gᵧ。把梯度方向旋转 90° 才得到边缘的切线方向。',
  ],
  's4-2': [
    '为什么光照不均时，最优阈值仍会分错？',
    'Otsu 在全图上只比较各灰度出现多少次。两个灰度相同的像素，无论一个属于暗处的目标、另一个属于亮处的背景，都会被分到同一组。',
  ],
  's5-1': [
    '灰度由 8 位换成 4 位，普通 LBP 的桶数会减半吗？',
    '仍比较八个邻点，每次比较仍只有 0 和 1 两种结果，所以共有 256 个可能的码。量化可能改变编码的出现次数，尤其会增加相等的情况。',
  ],
  's5-2': [
    '方向从 53° 反转成 233°，还会投到同一桶吗？',
    '在 180° 范围内两者相差半圈，会折回同一方向。按 360° 分 12 桶，每桶 30°，从 0 开始编号，53° 在桶 1，233° 在桶 7。能否区分正反取决于方向范围。',
  ],
  's6-1': [
    '只把照片整体加亮，频谱上哪里会变？',
    '未发生截断时，所有像素同加一个常数，相当于只加入一个零频波，只有直流分量变化。若亮处被截到 255，增加量就不再处处相同。',
  ],
  's6-3': [
    '为什么在图像边缘，两种卷积算法有时对不上？',
    '频谱相乘自然对应周期卷积，越界后会接到对侧。若空域算法采用补零，两边读入的邻点不同。比较前先统一边界条件。',
  ],
  's7-1': [
    '把巴特沃思阶数从 1 换到 6，截止点会变亮吗？',
    '恰在截止点，D/D₀ = 1，任何正阶数下 1 的幂都等于 1，响应仍是 1/2。把探针稍微移出截止点，就能看出高阶曲线下降得更快。',
  ],
  's8-2': [
    '一片干净的平坦区域也会扩窗吗？',
    '会。若所有灰度都是 120，最小值、中值、最大值相等，A 层严格不等式始终不成立。到达上限后输出中值 120，图像不变。',
  ],
  's9-2': [
    '把一幅输入图的宽高都加倍，卷积层也要多学四倍参数吗？',
    '同样的卷积核跨位置共享。核尺寸和输入、输出通道数不变时，权重数不变。若展平后接固定输出数的全连接层，展平长度变成四倍就要四倍权重。',
  ],
  's9-4': [
    '如果中间通道和输入一样多，瓶颈还省参数吗？',
    '此时 3 × 3 的计算没有缩小，还多做了两次 1 × 1。直接卷积需要 9C² 个权重，三层合计 11C² 个。试把 B 和 C 都设为 256 验证。',
  ],
};
function afterthought(l) {
  const q = prompts[l.id];
  return q ? `<details class="think"><summary>${q[0]}</summary><p>${q[1]}</p></details>` : '';
}
