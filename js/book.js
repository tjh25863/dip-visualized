'use strict';
const chapters = [
  ['数字图像基础与分辨率', '1、2', '连续场景怎样通过取样与量化变成像素矩阵？像素之间如何定义邻接与距离？'],
  ['灰度映射与直方图变换', '3', '只改变像素的灰度分布，怎样扩大对比度或塑形为指定直方图？'],
  ['空间域滤波与局部增强', '3', '借助滑动模板做邻域运算，如何平滑去噪、锐化边缘或单独提亮暗区细节？'],
  ['边缘检测与图像分割', '4', '沿着灰度突变找边缘，或借助阈值与水平集能量泛函将目标与背景分离。'],
  ['图像特征提取三大算子', '5', 'LBP、HOG 与 Haar 怎样把局部纹理、轮廓梯度与灰度对比写成特征向量？'],
  ['二维傅里叶变换与频谱', '7', '不同方向、不同频率的二维余弦波如何合成图像？频谱有哪些核心性质？'],
  ['频率域图像增强', '8', '低通平滑与高通锐化在频域如何工作？为什么会产生振铃，又为何要高频加强？'],
  ['图像退化与图像复原', '9', '图像增强与图像复原有何本质区别？如何建立退化模型并滤除周期与脉冲噪声？'],
  ['深度神经网络与卷积神经网络', '10', '从局部连接、权值共享、池化到残差瓶颈，CNN 如何高效组织多层特征？'],
];
const $ = (s, p = document) => p.querySelector(s),
  $$ = (s, p = document) => Array.from(p.querySelectorAll(s));
const icons = {
  search: 'M20 20l-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
  menu: 'M3 5h18M3 12h18M3 19h18',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  image: 'M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M16 7h.2v.2H16z',
  print: 'M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM18 11h.1',
  settings: 'M4 6h8m4 0h4M12 4v4h4V4zM4 17h4m4 0h8M8 15v4h4v-4z',
  next: 'M4 12h16m-7-7 7 7-7 7',
  diagonal: 'M5 19 19 5H7m12 0v12',
  close: 'M5 5l14 14M5 19 19 5',
  reset: 'M4 11a8 8 0 1 1 1 6M4 4v7h7',
  move: 'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
  play: 'M6 4v16l13-8z',
  pause: 'M8 5v14M16 5v14',
  copy: 'M8 8h12v13H8zM4 16V3h11',
  link: 'M10 14l4-4M8 11l-3 3a4 4 0 0 0 6 6l3-3M16 13l3-3a4 4 0 0 0-6-6l-3 3',
  save: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  sigma: 'M18 5H6l7 7-7 7h12',
  check: 'M5 13l4 4L19 7',
};
const icon = (k) => `<i data-icon="${k}"></i>`;
function decorate(node = document) {
  $$('i[data-icon]:empty', node).forEach(
    (i) =>
      (i.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[i.dataset.icon]}"/></svg>`),
  );
}
const range = (key, label, min, max, val, step = 1, unit = '') => ({ key, label, min, max, val, step, unit }),
  choice = (key, label, opts, val) => ({ key, label, opts: opts.split('|'), val: val ?? opts.split('|')[0] }),
  lessons = [],
  tex = String.raw;
function lesson(id, title, intro, formula, controls, draw, explain, extra = {}) {
  const [ch, no] = id.split('-').map(Number);
  const init = () => ({
    ...Object.fromEntries(controls.map((c) => [c.key, c.val])),
    ...structuredClone(extra.init || {}),
  });
  lessons.push({
    id: 's' + id,
    title,
    intro,
    formula,
    controls,
    draw,
    explain,
    ch,
    no,
    init,
    state: init(),
    ...Object.fromEntries(Object.entries(extra).filter(([k]) => k !== 'init')),
  });
}
function ctl(c) {
  return (
    `<label class="${c.opts ? '' : 'range'}"><span>${c.label}</span>` +
    (c.opts
      ? `<select data-k="${c.key}">${c.opts.map((v) => `<option>${v}</option>`).join('')}</select>`
      : `<input type="range" data-k="${c.key}" min="${c.min}" max="${c.max}" step="${c.step}"><output></output>`) +
    `</label>`
  );
}
function figure(l) {
  let { ch, no, id, play, controls, title, hint = '调整参数，比较图像变化', example } = l;
  return `<figure id="f${id}"><div class="frame">
 <div class="tools">${icon('move')}<span>${hint}</span><div class="spacer"></div>
 ${example ? '<button data-act="demo">观察局限</button>' : ''}
 ${!ch ? `<button data-act="play" class="primary">${icon('play')}自动演示</button>` : ''}
 <button class="icon" title="重置本图" aria-label="重置本图" data-act="reset">${icon('reset')}</button></div>
 <div class="viz"></div>
 ${play && ch ? `<div class="player"><button data-act="prev">上一步</button><button data-act="play" class="primary">播放</button><button data-act="next">下一步</button><select aria-label="播放速度" data-speed><option value="1">1×</option><option value="0.5">0.5×</option><option value="2">2×</option></select></div>` : ''}
 <div class="controls">${controls.map(ctl).join('')}</div>${l.tips ? '<div class="hintnow"></div>' : ''}${paramTips(l)}</div>
 <figcaption class="capt"><strong>${ch ? '图 ' + ch + '-' + no : '导图'}</strong>${title}
 <div class="actions"><button class="icon" data-act="link">${icon('link')}链接</button><button class="icon" data-act="svg">${icon('save')}SVG</button><button class="icon" data-act="png">${icon('save')}PNG</button></div>
 </figcaption></figure>`;
}
function mathMarkup(l) {
  const narrow = matchMedia('(max-width:680px)').matches;
  let terms = [l.formula];
  if (narrow) {
    terms = l.formula.split(/,?\s*\\q(?:q)?uad\s*/);
    if (l.id === 's1-3')
      terms = [
        tex`D_8=\max(|\Delta x|,|\Delta y|)`,
        tex`D_e=\sqrt{\Delta x^2+\Delta y^2}`,
        tex`D_4=|\Delta x|+|\Delta y|,\quad D_8\le D_e\le D_4`,
      ];
  }
  return terms.map((t) => katex.renderToString(t, { displayMode: true, throwOnError: false })).join('');
}
function fitEquations() {
  for (let el of $$('.math .katex-display')) {
    el.style.zoom = 1;
    let ratio = el.parentElement.clientWidth / (el.offsetWidth + 2);
    el.style.zoom = Math.min(1, ratio);
  }
}
const connections = {
  's1-2': ['s6-1', '把一行波形铺成二维条纹，看看采样后的频率落在哪里。'],
  's1-3': ['s3-2', '同样的行列坐标，还决定了 Sobel 两个分量的方向。'],
  's2-1': ['s4-2', '试试只用直方图选阈值，观察空间信息缺失的后果。'],
  's2-2': ['s3-3', '全局均衡化怎样影响钨丝暗部？对照局部统计增强。'],
  's3-1': ['s8-2', '让窗口根据噪点自动改变大小。'],
  's3-2': ['s6-3', '换一条计算路径，用频谱相乘验证卷积。'],
  's4-1': ['s5-2', '把相邻像素的差分变成方向直方图中的一票。'],
  's5-1': ['s2-1', '回看灰度直方图，比较统计灰度与统计局部编码有何不同。'],
  's6-1': ['s1-2', '回到采样实验，看看频率超过采样带宽时会发生什么。'],
  's6-3': ['s3-2', '回到滑动模板，检查核翻转对梯度符号的影响。'],
  's7-2': ['s8-1', '在频谱上选中具体噪声，比较陷波与带阻。'],
  's8-2': ['s3-1', '回到固定窗口，比较普通中值和均值的边缘表现。'],
  's9-2': ['s3-2', '对照单通道模板，理解网络中常用的互相关计算。'],
};
const importance = {
  's1-1': 3,
  's1-2': 1,
  's1-3': 3,
  's1-4': 2,
  's2-1': 2,
  's2-2': 3,
  's2-3': 3,
  's3-1': 3,
  's3-2': 3,
  's3-3': 1,
  's4-1': 3,
  's4-2': 3,
  's4-3': 2,
  's4-4': 2,
  's5-1': 3,
  's5-2': 3,
  's5-3': 1,
  's6-1': 3,
  's6-2': 2,
  's6-3': 2,
  's6-4': 2,
  's7-1': 3,
  's7-2': 2,
  's8-1': 3,
  's8-2': 2,
  's8-3': 2,
  's9-1': 2,
  's9-2': 3,
  's9-3': 3,
  's9-4': 3,
};
const starLabels = { 3: '核心重点', 2: '重要掌握', 1: '直观拓展' };
function starBadge(id, withText = false) {
  const n = importance[id];
  if (!n) return '';
  return `<span class="stars s${n}" title="${starLabels[n]}" aria-label="${starLabels[n]}">${'★'.repeat(n)}${withText ? `<em>${starLabels[n]}</em>` : ''}</span>`;
}
function article(l) {
  const link = connections[l.id],
    seen = new Set();
  return `<article id="${l.id}" data-stars="${importance[l.id] || 0}"><h3><a href="#${l.id}"><span>${l.ch}.${l.no}</span>${l.title}</a>${starBadge(l.id, true)}<button class="donebtn" data-done="${l.id}" aria-pressed="false" title="标记本节学习进度">标为已懂</button></h3>
 ${lessonBody(l, seen)}${l.formula ? `<div class="equation"><div class="math">${mathMarkup(l)}</div><button class="icon" data-copy="${l.id}" title="复制 LaTeX" aria-label="复制 LaTeX">${icon('copy')}</button></div>` : ''}
 <p class="takeaway">${termsIn(l.explain, seen)}</p>${afterthought(l)}${link ? `<a href="#${link[0]}" class="related">图 ${link[0].slice(1)}　${link[1]} ↗</a>` : ''}</article>`;
}
function build() {
  $('#hero').innerHTML = figure(lessons.find((l) => !l.ch));
  $('#toc').innerHTML =
    `<a href="#start" class="current">${icon('book')}全书导读</a>` +
    `<button id="coreonly" class="coretoggle" aria-pressed="false"><span class="stars s3">★★★</span><span>只高亮核心重点</span></button>` +
    chapters
      .map(
        ([title, chapter], i) =>
          `<div class="chhead"><a href="#c${i + 1}"><b>0${i + 1}</b><span>${title}<small>课件第 ${chapter} 章</small></span></a><button class="chexp" data-ch="${i + 1}" aria-label="展开或收起本章小节" aria-expanded="false">▸</button></div><div class="sublist" data-sub="${i + 1}">${lessons
            .filter((l) => l.ch === i + 1)
            .map(
              (l) =>
                `<a href="#${l.id}" data-stars="${importance[l.id] || 0}"><span>${l.ch}.${l.no}　${l.title}</span>${starBadge(l.id)}</a>`,
            )
            .join('')}</div>`,
      )
      .join('');
  $('#chapters').innerHTML = chapters
    .map(([title, c, sub], i) => {
      let a = lessons.filter((l) => l.ch === i + 1);
      return `<section class="chapter" id="c${i + 1}"><div class="eyebrow">CHAPTER 0${i + 1}</div><h2>${title}</h2><p class="intro">${sub}</p><div class="chlinks">${a.map((l) => `<a href="#${l.id}" data-stars="${importance[l.id] || 0}">${l.ch}.${l.no} ${l.title} ${starBadge(l.id)}</a>`).join('')}</div>${a.map(article).join('')}</section>`;
    })
    .join('');
  decorate();
}
const cycle = (key, n) => (s, d) => {
    s[key] = (s[key] + d + n) % n;
  },
  setpoint = (k, n) => (s, x) => {
    s[k] = round(x * (n - 1));
  },
  pixHit = (s, x, y) => {
    s.x = round(y * (N - 1));
    s.y = round(x * (N - 1));
  },
  markPixel = (s, size = 3) =>
    box(
      20 + ((s.y - (size >> 1)) * 220) / N,
      3 + ((s.x - (size >> 1)) * 220) / N,
      (220 * size) / N,
      (220 * size) / N,
      'none',
      blue,
      2,
    ) + zone('pixel', 20, 3, 220, 220);
function render(l) {
  l.area.innerHTML = l.draw(l.state);
  tipFocus(l, l.focusKey || l.controls[0]?.key);
  $$('[data-k]', l.el).forEach((e) => {
    let k = e.dataset.k,
      v = l.state[k];
    if (l.id === 's9-2') {
      if (k === 'layer') e.max = l.state.cin;
      if (['cout', 'bias'].includes(k)) e.disabled = l.state.kind !== '卷积';
    }
    if (l.id === 's3-1' && k === 'p') e.disabled = l.state.type === '无';
    if (l.id === 's5-1' && k === 't') e.disabled = l.state.mode !== 'LTP';
    if (l.id === 's3-2') {
      if (k === 'axis') e.disabled = !['Sobel', 'Prewitt'].includes(l.state.kind);
      if (k === 'mode') e.disabled = l.state.kind === '十字中值';
    }
    if (l.id === 's1-4' && k === 'r') e.disabled = l.state.mode === 'RGB 三通道拆解';
    if (l.id === 's4-1') {
      if (k === 'op') e.disabled = l.state.view !== '2D 边缘与锐化';
      if (k === 'type' || k === 'k') e.disabled = l.state.view === '2D 边缘与锐化';
    }
    if (l.id === 's4-2' && k === 'p') e.disabled = l.state.scene === '共享图像';
    if (l.id === 's8-1' && k === 'r') e.disabled = ['中值', '均值'].includes(l.state.mode);
    e.value = v;
    if (e.type === 'range') e.nextElementSibling.textContent = v + l.controls.find((c) => c.key === k).unit;
  });
}
function bind(l) {
  const el = (l.el = $('#f' + l.id));
  l.area = $('.viz', el);
  function pause() {
    clearInterval(l.timer);
    l.timer = null;
    if (l.play) {
      $('[data-act=play]', el).innerHTML = l.ch ? '播放' : icon('play') + '自动演示';
      decorate(el);
    }
  }
  function start() {
    pause();
    $('[data-act=play]', el).innerHTML = icon('pause') + '暂停';
    decorate(el);
    l.timer = setInterval(
      () => {
        l.play(l.state, 1);
        render(l);
      },
      (l.delay || 570) / Number($('[data-speed]', el)?.value || 1),
    );
  }
  l.pause = pause;
  el.addEventListener('focusin', (e) => tipFocus(l, e.target.dataset.k));
  el.addEventListener('pointerover', (e) => {
    const key = e.target.closest('label')?.querySelector('[data-k]')?.dataset.k;
    if (key && key !== l.focusKey) tipFocus(l, key);
  });
  el.oninput = (e) => {
    let k = e.target.dataset.k;
    if (!k) return;
    pause();
    l.focusKey = k;
    l.state[k] = e.target.type === 'range' ? +e.target.value : e.target.value;
    l.change?.(l.state, k);
    render(l);
  };
  el.onchange = (e) => {
    if (e.target.hasAttribute('data-speed') && l.timer) start();
  };
  el.onclick = (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    if (act === 'play') return l.timer ? pause() : start();
    pause();
    if (act === 'reset') l.state = l.init();
    if (act === 'demo') Object.assign(l.state, l.example);
    if (act === 'prev' || act === 'next') l.play(l.state, act === 'prev' ? -1 : 1);
    if (act === 'svg' || act === 'png') return download(l, act);
    if (act === 'link') return share(l);
    render(l);
  };
  let drag;
  function touch(e) {
    if (!drag) return;
    let [r, f] = drag;
    f(
      l.state,
      clamp((e.clientX - r.left) / r.width, 0, 1),
      clamp((e.clientY - r.top) / r.height, 0, 1),
      e.type === 'pointerdown',
    );
    render(l);
  }
  el.onpointerdown = (e) => {
    let k = e.target.dataset.hit;
    if (!k || !l.hit?.[k]) return;
    pause();
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    drag = [e.target.getBoundingClientRect(), l.hit[k]];
    touch(e);
  };
  el.onpointermove = (e) => {
    if (drag) touch(e);
    else if (l.hover && e.target.dataset.hit === 'hover' && e.pointerType === 'mouse') {
      drag = [e.target.getBoundingClientRect(), l.hover];
      touch(e);
      drag = null;
    }
  };
  el.onlostpointercapture = el.onpointercancel = el.onpointerup = () => (drag = null);
  render(l);
}
