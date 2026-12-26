'use strict';
const chapters = [
  ['数字图像基础与分辨率', '1、2', '连续场景怎样通过取样与量化变成像素矩阵？像素间如何定义距离与邻接？'],
  ['灰度映射与直方图变换', '3', '只改变像素的灰度分布，怎样通过点运算、均衡化与规定化塑形画面对比度？'],
  ['空间域滤波与模板操作', '3', '借助滑动模板做邻域运算，如何区分平滑与锐化、互相关与卷积，以及不同滤波器的取舍？'],
  ['边缘检测与图像分割', '4', '沿着灰度突变寻找边缘，或利用最大类间方差与水平集将目标与背景分离。'],
  ['图像特征提取三大算子', '5', 'LBP、HOG 与 Haar 怎样把局部纹理、轮廓梯度方向与明暗反差写成可供识别的特征向量？'],
  ['二维傅里叶变换与频谱', '7', '二维余弦波如何合成图像？频谱的共轭对称、相位结构、卷积定理、旋转与尺度性质有何物理意义？'],
  ['频率域图像增强', '8', '图像怎样进入频域再回到空域？三种低通为何有不同模糊与振铃？高通为何需要高频加强？'],
  ['图像退化与图像复原', '9', '图像增强与复原有何本质区别？如何辨认噪声分布并用陷波、自适应中值与阿尔法均值精准复原？'],
  ['深度神经网络与卷积神经网络', '10', '从局部连接与感受野，到填充步长、多通道参数量、完整前向传播、激活梯度与 ResNet 瓶颈结构。'],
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
  expand: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',
  map: 'M9 4 3 7v13l6-3 6 3 6-3V4l-6 3-6-3zm0 0v13m6-10v13',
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

// Unified lesson registration: every lesson carries its prose, optional interactive overview, figure, live causal narrator, and inline calc breakdown.
function lesson(id, title, cfg) {
  const [ch, no] = id.split('-').map(Number);
  const controls = cfg.controls || [];
  const init = () => ({
    ...Object.fromEntries(controls.map((c) => [c.key, c.val])),
    ...structuredClone(cfg.init || {}),
  });
  lessons.push({
    id: 's' + id,
    rawId: id,
    title,
    ch,
    no,
    stars: cfg.stars || 0,
    kind: cfg.kind || 'observe',
    controls,
    init,
    state: init(),
    ...Object.fromEntries(Object.entries(cfg).filter(([k]) => k !== 'init' && k !== 'controls')),
  });
}

const starLabels = { 3: '核心重点', 2: '重要掌握', 1: '直观拓展' };
const kindLabels = { observe: '现象观察', compute: '逐步计算', flow: '算法流程' };

function starBadge(l, withText = false) {
  const n = l.stars;
  if (!n) return '';
  return `<span class="stars s${n}" title="${starLabels[n]}" aria-label="${starLabels[n]}">${'★'.repeat(n)}${withText ? `<em>${starLabels[n]}</em>` : ''}</span>`;
}
function subHtml(t) {
  return String(t).replace(/([a-zA-Zσ²³])_([a-zA-Z0-9]+)/g, '$1<sub>$2</sub>');
}
function termsIn(t, seen = new Set()) {
  if (!t) return '';
  let added = 0;
  return subHtml(t).replace(/(<[^>]+>)|([a-zA-Z0-9\u4e00-\u9fff]+)/g, (chunk, tag) => {
    if (tag) return tag;
    return chunk.replace(termPattern, (m) =>
      seen.has(m) || added >= 4
        ? m
        : (seen.add(m), added++, `<button class="term" data-term="${m}">${m}</button>`),
    );
  });
}

function ctl(c) {
  return (
    `<label class="${c.opts ? '' : 'range'}"><span>${subHtml(c.label)}</span>` +
    (c.opts
      ? `<select data-k="${c.key}">${c.opts.map((v) => `<option>${v}</option>`).join('')}</select>`
      : `<input type="range" data-k="${c.key}" min="${c.min}" max="${c.max}" step="${c.step}"><output></output>`) +
    `</label>`
  );
}

function mathMarkup(l) {
  const narrow = matchMedia('(max-width:680px)').matches;
  let terms = [l.formula];
  if (narrow) {
    terms = l.formula.split(/,?\s*\\q(?:q)?uad\s*/);
    if (l.rawId === '1-2')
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

function paramTableHtml(l) {
  if (!l.params?.length) return '';
  const open = l.stars === 3 ? ' open' : '';
  return `<details class="parambox"${open}><summary>参数含义与观察指南（点此展开 / 收起）</summary><div class="scrolltable"><table class="paramtab"><thead><tr><th>参数</th><th>它代表什么</th><th>增大后的影响</th><th>图中观察位置</th></tr></thead><tbody>${l.params
    .map(
      (p) =>
        `<tr data-pk="${p.key || ''}"><td><b>${subHtml(p.name)}</b></td><td>${subHtml(p.meaning)}</td><td>${subHtml(p.effect)}</td><td>${subHtml(p.watch)}</td></tr>`,
    )
    .join('')}</tbody></table></div></details>`;
}

function figure(l, seen = new Set()) {
  let { ch, no, id, play, controls, title, hint = '调整参数或点击典型场景，观察因果变化', presets, guide, overview, calcDetail } = l;
  const presetBar = presets?.length
    ? `<div class="presets"><span class="plabel">典型场景：</span>${presets
        .map((p, i) => `<button data-preset="${i}" title="${esc(p.tip || '')}">${esc(p.label)}</button>`)
        .join('')}</div>`
    : '';
  const watchBox = guide
    ? `<div class="watchguide"><b>看图指南</b><div>${termsIn(guide, seen)}</div></div>`
    : '';
  const overviewBox = overview
    ? `<div class="overview"><div class="ovhead"><b>算法全貌</b><span>${l.onStage ? '点击任意环节可同步切换下方焦点' : l.ovHint || '算法物理链路与决策流程'}</span></div><div class="ovsvg"></div></div>`
    : '';
  const calcBox = calcDetail
    ? l.calcOpen
      ? `<div class="calcwrap"><div class="calchead">当前算例逐步演算（与上图实时联动）</div><div class="calcbody"></div></div>`
      : `<details class="calcwrap"><summary>展开当前状态的完整计算过程（与上图实时联动）</summary><div class="calcbody"></div></details>`
    : '';
  return `<figure id="f${id}">
 ${ch ? `<div class="focusbar"><span class="fb-title"><b>图 ${ch}-${no}</b>　${esc(title)}</span><div class="spacer"></div><button type="button" class="primary" data-act="focus">${icon('close')}退出专注 (Esc)</button></div>` : ''}
 ${overviewBox}
 ${watchBox}
 <div class="frame">
 <div class="lab-main">
 <div class="tools">${icon('move')}<span>${subHtml(hint)}</span><div class="spacer"></div>
 ${!ch ? `<button data-act="play" class="primary">${icon('play')}自动演示</button>` : `<button class="focusbtn" data-act="focus" title="在专注实验视图中同屏操作与阅读">${icon('expand')}专注实验</button>`}
 <button class="icon" title="重置本图" aria-label="重置本图" data-act="reset">${icon('reset')}</button></div>
 ${presetBar}
 <div class="viz"></div>
 ${play && ch ? `<div class="player"><button data-act="prev">上一步</button><button data-act="play" class="primary">播放</button><button data-act="next">下一步</button><select aria-label="播放速度" data-speed><option value="1">1×</option><option value="0.5">0.5×</option><option value="2">2×</option></select><span class="playstat"></span></div>` : ''}
 <div class="controls">${controls.map(ctl).join('')}</div>
 </div>
 <div class="lab-side">
 ${l.narrate ? '<div class="livewhy" aria-live="polite"></div>' : ''}
 ${calcBox}
 ${paramTableHtml(l)}
 </div>
 </div>
 <figcaption class="capt"><strong>${ch ? '图 ' + ch + '-' + no : '导图'}</strong>${title}
 <div class="actions"><button class="icon" data-act="link">${icon('link')}链接</button><button class="icon" data-act="svg">${icon('save')}SVG</button><button class="icon" data-act="png">${icon('save')}PNG</button></div>
 </figcaption></figure>`;
}

function principleHtml(p, seen) {
  if (!p) return '';
  if (typeof p === 'string') return `<p>${termsIn(p, seen)}</p>`;
  return p
    .map((block) => {
      if (typeof block === 'string') return `<p>${termsIn(block, seen)}</p>`;
      if (block.ol) return `<ol class="stepslist">${block.ol.map((x) => `<li>${termsIn(x, seen)}</li>`).join('')}</ol>`;
      if (block.ul) return `<ul class="bulllist">${block.ul.map((x) => `<li>${termsIn(x, seen)}</li>`).join('')}</ul>`;
      if (block.table) return tabHtml(block.table[0], block.table[1].map((r) => r.map((c) => subHtml(c))), -1, 'prosetab');
      if (block.note) return `<div class="exnote">${termsIn(block.note, seen)}</div>`;
      return '';
    })
    .join('');
}

function article(l) {
  if (l.collapsed) {
    const seen = new Set();
    return `<details class="casebox" id="${l.id}" data-stars="${l.stars}"><summary><span>拓展案例 · ${l.title}</span>${starBadge(l, true)}</summary><div class="caseinner">
    ${l.why ? `<p class="whybox">${termsIn(l.why, seen)}</p>` : ''}
    ${principleHtml(l.principle, seen)}
    ${figure(l, seen)}
    ${l.formula ? `<div class="equation"><div class="math">${mathMarkup(l)}</div><button class="icon" data-copy="${l.id}" title="复制 LaTeX">${icon('copy')}</button></div>` : ''}
    ${l.symbols ? `<p class="symbols">${termsIn(l.symbols, seen)}</p>` : ''}
    </div></details>`;
  }
  const seen = new Set();
  const kindTag = `<span class="kindtag k-${l.kind}">${kindLabels[l.kind]}</span>`;
  return `<article id="${l.id}" data-stars="${l.stars}">
  <h3><a href="#${l.id}"><span>${l.ch}.${l.no}</span>${l.title}</a>${starBadge(l, true)}${kindTag}<button class="donebtn" data-done="${l.id}" aria-pressed="false" title="标记本节学习进度">标为已懂</button></h3>
  ${l.why ? `<p class="whybox"><b>为什么需要它：</b>${termsIn(l.why, seen)}</p>` : ''}
  ${l.principle ? `<div class="secbody"><div class="sechead">核心原理与步骤</div>${principleHtml(l.principle, seen)}</div>` : ''}
  ${figure(l, seen)}
  ${l.formula ? `<div class="secbody"><div class="sechead">核心公式与符号</div><div class="equation"><div class="math">${mathMarkup(l)}</div><button class="icon" data-copy="${l.id}" title="复制 LaTeX" aria-label="复制 LaTeX">${icon('copy')}</button></div>${l.symbols ? `<p class="symbols">${termsIn(l.symbols, seen)}</p>` : ''}</div>` : ''}
  ${l.pitfalls?.length ? `<div class="pitfalls"><div class="sechead">容易混淆的地方与局限</div><ul>${l.pitfalls.map((x) => `<li>${termsIn(x, seen)}</li>`).join('')}</ul></div>` : ''}
  ${l.check ? `<details class="think"><summary>自检思考：${subHtml(l.check[0])}</summary><p>${termsIn(l.check[1], seen)}</p></details>` : ''}
  ${l.related ? `<a href="#s${l.related[0]}" class="related">关联章节 · ${l.related[0].replace('-', '.')}　${l.related[1]} ↗</a>` : ''}
  </article>`;
}

function build() {
  $('#hero').innerHTML = figure(lessons.find((l) => !l.ch));
  const rmap = $('#roadmap-svg');
  if (rmap) rmap.innerHTML = knowledgeMapSvg();
  const mainLessons = lessons.filter((l) => l.ch && !l.collapsed);
  $('#toc').innerHTML =
    `<a href="#start" class="current">${icon('book')}全书导读</a>` +
    `<button id="coreonly" class="coretoggle" aria-pressed="false"><span class="stars s3">★★★</span><span>只高亮核心重点</span></button>` +
    chapters
      .map(
        ([title, chapter], i) =>
          `<div class="chhead"><a href="#c${i + 1}"><b>0${i + 1}</b><span>${title}<small>课件第 ${chapter} 章</small></span></a><button class="chexp" data-ch="${i + 1}" aria-label="展开或收起本章小节" aria-expanded="false">▸</button></div><div class="sublist" data-sub="${i + 1}">${mainLessons
            .filter((l) => l.ch === i + 1)
            .map(
              (l) =>
                `<a href="#${l.id}" data-stars="${l.stars}"><span>${l.ch}.${l.no}　${l.title}</span>${starBadge(l)}</a>`,
            )
            .join('')}</div>`,
      )
      .join('');
  $('#chapters').innerHTML = chapters
    .map(([title, c, sub], i) => {
      let a = lessons.filter((l) => l.ch === i + 1);
      let navItems = a.filter((l) => !l.collapsed);
      return `<section class="chapter" id="c${i + 1}"><div class="eyebrow">CHAPTER 0${i + 1}</div><h2>${title}</h2><p class="intro">${sub}</p><div class="chlinks">${navItems.map((l) => `<a href="#${l.id}" data-stars="${l.stars}">${l.ch}.${l.no} ${l.title} ${starBadge(l)}</a>`).join('')}</div>${a.map(article).join('')}</section>`;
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

function highlightParamRow(l, key) {
  if (!l.el) return;
  $$('.paramtab tr[data-pk]', l.el).forEach((tr) => tr.classList.toggle('lit', !!key && tr.dataset.pk === key));
}

let focusedLesson = null;
function closeFocus() {
  if (!focusedLesson) return;
  focusedLesson.el.classList.remove('focused');
  document.body.classList.remove('focus-open');
  const btn = $('.focusbtn', focusedLesson.el);
  if (btn) btn.setAttribute('aria-pressed', 'false');
  focusedLesson = null;
}
function toggleFocus(l) {
  if (focusedLesson === l) return closeFocus();
  closeFocus();
  focusedLesson = l;
  l.el.classList.add('focused');
  document.body.classList.add('focus-open');
  const btn = $('.focusbtn', l.el);
  if (btn) btn.setAttribute('aria-pressed', 'true');
  // Auto-open calcwrap details in Focus Mode for immediate visibility
  const det = $('details.calcwrap', l.el);
  if (det) det.open = true;
}

function render(l) {
  if (l.overview) $('.ovsvg', l.el).innerHTML = l.overview(l.state);
  l.area.innerHTML = l.draw(l.state);
  if (l.narrate) $('.livewhy', l.el).innerHTML = `<div class="whyhead">当前现象与因果解读</div><div class="whytext">${subHtml(l.narrate(l.state))}</div>`;
  if (l.calcDetail) $('.calcbody', l.el).innerHTML = subHtml(l.calcDetail(l.state));
  const statEl = $('.playstat', l.el);
  if (statEl) statEl.textContent = l.playStatus ? l.playStatus(l.state) : '';
  if (l.presets) {
    $$('[data-preset]', l.el).forEach((btn, idx) => {
      const target = l.presets[idx].state;
      const match = Object.entries(target).every(([k, v]) => String(l.state[k]) === String(v));
      btn.setAttribute('aria-pressed', match);
    });
  }
  $$('[data-k]', l.el).forEach((e) => {
    let k = e.dataset.k,
      v = l.state[k],
      dis = l.disabled ? !!l.disabled(l.state, k) : false;
    e.disabled = dis;
    if (l.hideDisabled) e.closest('label').hidden = dis;
    if (l.rawId === '9-3' && k === 'layer') e.max = l.state.cin;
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
      (l.delay || 620) / Number($('[data-speed]', el)?.value || 1),
    );
  }
  l.pause = pause;
  el.addEventListener('focusin', (e) => highlightParamRow(l, e.target.dataset.k));
  el.addEventListener('pointerover', (e) => {
    const key = e.target.closest('label')?.querySelector('[data-k]')?.dataset.k;
    if (key) highlightParamRow(l, key);
  });
  el.oninput = (e) => {
    let k = e.target.dataset.k;
    if (!k) return;
    pause();
    l.state[k] = e.target.type === 'range' ? +e.target.value : e.target.value;
    l.change?.(l.state, k);
    highlightParamRow(l, k);
    render(l);
  };
  el.onchange = (e) => {
    if (e.target.hasAttribute('data-speed') && l.timer) start();
  };
  el.onclick = (e) => {
    const stNode = e.target.closest('[data-stage]');
    if (stNode && l.onStage) {
      pause();
      l.onStage(l.state, stNode.dataset.stage);
      render(l);
      return;
    }
    const preBtn = e.target.closest('[data-preset]');
    if (preBtn && l.presets) {
      pause();
      const target = l.presets[+preBtn.dataset.preset].state;
      Object.assign(l.state, structuredClone(target));
      l.change?.(l.state, '__preset');
      render(l);
      return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    if (act === 'play') return l.timer ? pause() : start();
    if (act === 'focus') return toggleFocus(l);
    pause();
    if (act === 'reset') l.state = l.init();
    if (act === 'prev' || act === 'next') l.play(l.state, act === 'prev' ? -1 : 1);
    if (act === 'svg' || act === 'png') return download(l, act);
    if (act === 'link') return share(l);
    render(l);
  };
  el.onkeydown = (e) => {
    const stNode = e.target.closest('[data-stage]');
    if (stNode && (e.key === 'Enter' || e.key === ' ') && l.onStage) {
      e.preventDefault();
      pause();
      l.onStage(l.state, stNode.dataset.stage);
      render(l);
    }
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
