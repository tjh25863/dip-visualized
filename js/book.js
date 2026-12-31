'use strict';
const chapters = [
  [
    '数字图像与视觉基础',
    '合订本第 1、2 章及第 01、02 讲',
    '从像素矩阵与坐标系出发，依次讨论取样量化、邻接距离、代数运算，以及视觉特性与颜色模型。',
  ],
  ['灰度变换与直方图', '合订本第 3 章', '统计各灰度级的出现频率，利用累积概率分布实现直方图均衡化与规定化。'],
  ['空域滤波与卷积', '合订本第 3 章', '在滑动窗口内分别执行均值、高斯与中值平滑，区分互相关与模板卷积。'],
  ['边缘检测与图像分割', '合订本第 4 章', '用一阶与二阶微分定位灰度突变，再用阈值法与水平集方法划分目标区域。'],
  ['图像特征提取', '合订本第 5 章', '介绍局部二值模式 LBP、梯度方向直方图 HOG 与 Haar 矩形特征的计算方法。'],
  ['二维傅里叶变换', '合订本第 7 章', '建立空间条纹与频谱亮点的对应关系，验证平移、卷积、旋转与尺度性质。'],
  ['频域图像增强', '合订本第 8 章', '按六步流程在频域乘以传递函数，比较三类低通滤波器的平滑与振铃，以及高通增强方法。'],
  ['图像复原', '合订本第 9 章', '区分图像增强与复原，分别用频域陷波、自适应中值与修正阿尔法均值处理不同噪声。'],
  ['卷积神经网络', '合订本第 10 章', '分析感受野、卷积尺寸、多通道参数量、完整前向计算、激活函数与 ResNet 瓶颈结构。'],
  ['图像压缩', '《第6章 图像压缩》（课件封面第 7 章）', '围绕三类图像冗余，演示哈夫曼、算术、行程、LZW、预测编码与 JPEG 变换量化。'],
];
const chapterNumber = (n) => String(n).padStart(2, '0');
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

const kindLabels = { observe: '观察', compute: '计算', flow: '流程' };

function subHtml(t) {
  return String(t).replace(/([a-zA-Zσ²³])_([a-zA-Z0-9]+)/g, '$1<sub>$2</sub>');
}
function termsIn(t, seen = new Set()) {
  if (!t) return '';
  let added = 0;
  return subHtml(t).replace(/(<[^>]+>)|([a-zA-Z0-9\u4e00-\u9fff]+)/g, (chunk, tag) => {
    if (tag) return tag;
    return chunk.replace(termPattern, (m) =>
      seen.has(m) || added >= 4 ? m : (seen.add(m), added++, `<button class="term" data-term="${m}">${m}</button>`),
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
    if (!el.parentElement.clientWidth) continue;
    el.style.zoom = 1;
    let ratio = el.parentElement.clientWidth / (el.offsetWidth + 2);
    el.style.zoom = Math.max(0.88, Math.min(1, ratio));
  }
}

function paramTableHtml(l) {
  if (!l.params?.length) return '';
  return `<details class="parambox"><summary>参数说明</summary><div class="scrolltable"><table class="paramtab"><thead><tr><th>参数</th><th>含义</th><th>对结果的影响</th><th>观察位置</th></tr></thead><tbody>${l.params
    .map(
      (p) =>
        `<tr data-pk="${p.key || ''}"><td><b>${subHtml(p.name)}</b></td><td>${subHtml(p.meaning)}</td><td>${subHtml(p.effect)}</td><td>${subHtml(p.watch)}</td></tr>`,
    )
    .join('')}</tbody></table></div></details>`;
}

function figure(l, seen = new Set()) {
  let { ch, no, id, play, controls, title, hint = '选择示例或调整参数', presets, guide, overview, calcDetail } = l;
  const presetBar = presets?.length
    ? `<div class="presets"><span class="plabel">示例</span>${presets
        .map((p, i) => `<button data-preset="${i}" title="${esc(p.tip || '')}">${esc(p.label)}</button>`)
        .join('')}</div>`
    : '';
  const watchBox = guide ? `<div class="watchguide"><b>读图</b><div>${termsIn(guide, seen)}</div></div>` : '';
  const overviewBox = overview
    ? `<div class="overview"><div class="ovhead"><b>步骤</b><span>${l.onStage ? '选择一步查看对应结果' : l.ovHint || ''}</span></div><div class="ovsvg"></div></div>`
    : '';
  const calcBox = calcDetail
    ? l.calcOpen
      ? `<div class="calcwrap"><div class="calchead">计算过程</div><div class="calcbody"></div></div>`
      : `<details class="calcwrap"><summary>查看计算过程</summary><div class="calcbody"></div></details>`
    : '';
  return `<figure id="f${id}">
 ${ch ? `<div class="focusbar"><span class="fb-title"><b>图 ${ch}-${no}</b>　${esc(title)}</span><div class="spacer"></div><button type="button" class="primary" data-act="focus">${icon('close')}退出专注 (Esc)</button></div>` : ''}
 ${overviewBox}
 <div class="frame">
 <div class="lab-main">
 ${watchBox}
 <div class="tools">${icon('move')}<span>${subHtml(hint)}</span><div class="spacer"></div>
 ${!ch ? `<button data-act="play" class="primary">${icon('play')}自动演示</button>` : `<button class="focusbtn" data-act="focus" title="放大图示与控制面板">${icon('expand')}放大图示</button>`}
 <button data-act="zoom" class="zoombtn" aria-pressed="false" title="放大图中标注，可左右滚动">放大细节</button>
 <button class="icon" title="重置本图" aria-label="重置本图" data-act="reset">${icon('reset')}</button></div>
 ${presetBar}
 <div class="plot-scroll"><div class="viz"></div></div>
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
      if (block.table)
        return tabHtml(
          block.table[0],
          block.table[1].map((r) => r.map((c) => subHtml(c))),
          -1,
          'prosetab',
        );
      if (block.note) return `<div class="exnote">${termsIn(block.note, seen)}</div>`;
      return '';
    })
    .join('');
}

function starsHtml(n, showLabel = false) {
  if (!n) return '';
  const labels = { 3: '重点', 2: '常用', 1: '了解' };
  return `<span class="stars s${n}" title="${labels[n] || ''}">${'★'.repeat(n)}${showLabel && labels[n] ? `<em>${labels[n]}</em>` : ''}</span>`;
}

function article(l) {
  const seen = new Set();
  return `<article id="${l.id}" data-stars="${l.stars}">
  <h3><a href="#${l.id}"><span>${l.ch}.${l.no}</span>${l.title}</a>${starsHtml(l.stars, true)}<button class="donebtn" data-done="${l.id}" aria-pressed="false" title="标记本节学习进度">标为已读</button></h3>
  ${l.why ? `<p class="lead">${termsIn(l.why, seen)}</p>` : ''}
  ${l.principle ? `<div class="secbody">${principleHtml(l.principle, seen)}</div>` : ''}
  ${figure(l, seen)}
  ${l.formula ? `<div class="secbody"><div class="sechead">公式</div><div class="equation"><div class="math">${mathMarkup(l)}</div><button class="icon" data-copy="${l.id}" title="复制 LaTeX" aria-label="复制 LaTeX">${icon('copy')}</button></div>${l.symbols ? `<p class="symbols">${termsIn(l.symbols, seen)}</p>` : ''}</div>` : ''}
  ${l.pitfalls?.length ? `<div class="pitfalls"><div class="sechead">要点说明</div><ul>${l.pitfalls.map((x) => `<li>${termsIn(x, seen)}</li>`).join('')}</ul></div>` : ''}
  ${l.check ? `<details class="think"><summary>${subHtml(l.check[0])}</summary><p>${termsIn(l.check[1], seen)}</p></details>` : ''}
  ${l.related ? `<a href="#s${l.related[0]}" class="related">参见 ${l.related[0].replace('-', '.')}　${l.related[1]} ↗</a>` : ''}
  </article>`;
}

function build() {
  $('#hero').innerHTML = figure(lessons.find((l) => !l.ch));
  const rmap = $('#roadmap-svg');
  if (rmap) rmap.innerHTML = knowledgeMapSvg();
  const mainLessons = lessons.filter((l) => l.ch && !l.collapsed);
  $('#toc').innerHTML =
    `<a href="#start" class="current">${icon('book')}全书导读</a>` +
    `<button id="coreonly" class="coretoggle" aria-pressed="false"><span>只看核心重点（★★★）</span></button>` +
    chapters
      .map(
        ([title, chapter], i) =>
          `<div class="chhead"><a href="#c${i + 1}"><b>${chapterNumber(i + 1)}</b><span>${title}<small>${chapter}</small></span></a><button class="chexp" data-ch="${i + 1}" aria-label="展开或收起本章小节" aria-expanded="false">▸</button></div><div class="sublist" data-sub="${i + 1}">${mainLessons
            .filter((l) => l.ch === i + 1)
            .map((l) => `<a href="#${l.id}" data-stars="${l.stars}"><span>${l.ch}.${l.no}　${l.title}</span>${starsHtml(l.stars)}</a>`)
            .join('')}</div>`,
      )
      .join('');
  $('#chapters').innerHTML = chapters
    .map(([title, c, sub], i) => {
      let a = lessons.filter((l) => l.ch === i + 1);
      let navItems = a.filter((l) => !l.collapsed);
      return `<section class="chapter" id="c${i + 1}"><div class="eyebrow">CHAPTER ${chapterNumber(i + 1)}</div><h2>${title}</h2><small class="source">${c}</small><p class="intro">${sub}</p><div class="chlinks">${navItems.map((l) => `<a href="#${l.id}" data-stars="${l.stars}">${l.ch}.${l.no} ${l.title}${starsHtml(l.stars)}</a>`).join('')}</div>${a.map(article).join('')}</section>`;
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
    box(20 + ((s.y - (size >> 1)) * 220) / N, 3 + ((s.x - (size >> 1)) * 220) / N, (220 * size) / N, (220 * size) / N, 'none', blue, 2) +
    zone('pixel', 20, 3, 220, 220);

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
  if (l.narrate) $('.livewhy', l.el).innerHTML = `<div class="whyhead">图中结果</div><div class="whytext">${subHtml(l.narrate(l.state))}</div>`;
  if (l.calcDetail) $('.calcbody', l.el).innerHTML = subHtml(l.calcDetail(l.state));
  if (l.canPlay) $('.player', l.el).hidden = !l.canPlay(l.state);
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
    if (l.rawId === '8-3' && k === 'd') e.max = +l.state.w * +l.state.w - 1;
    e.value = v;
    if (e.type === 'range') e.nextElementSibling.textContent = v + l.controls.find((c) => c.key === k).unit;
  });
}

function bind(l) {
  const el = (l.el = $('#f' + l.id));
  l.area = $('.viz', el);
  const help = new Map(l.params?.map((p) => [p.key, p]));
  for (const [key, p] of help) {
    const input = $$('[data-k]', el).find((e) => e.dataset.k === key);
    if (input) {
      const desc = document.createElement('span');
      desc.className = 'sr-only';
      desc.id = l.id + '-help-' + key;
      desc.innerHTML = subHtml(p.meaning + '。' + p.effect);
      input.setAttribute('aria-describedby', desc.id);
      input.closest('label').title = desc.textContent;
      el.append(desc);
    }
  }
  const fieldHelp = document.createElement('div');
  fieldHelp.className = 'fieldhelp';
  fieldHelp.hidden = true;
  $('.controls', el).after(fieldHelp);
  function explain(key) {
    const p = help.get(key);
    fieldHelp.hidden = !p;
    if (p) fieldHelp.innerHTML = subHtml('<b>' + p.name + '</b>　' + p.meaning + '。' + p.effect);
    else fieldHelp.textContent = '';
    highlightParamRow(l, key);
  }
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
    if (l.finished?.(l.state)) {
      if (l.restart) l.restart(l.state);
      else l.state.step = 1;
      render(l);
    }
    l.timer = setInterval(
      () => {
        l.play(l.state, 1);
        if (l.finished?.(l.state)) pause();
        render(l);
      },
      (l.delay || 620) / Number($('[data-speed]', el)?.value || 1),
    );
  }
  l.pause = pause;
  el.addEventListener('focusin', (e) => {
    if (e.target.dataset.k) explain(e.target.dataset.k);
    else if (e.target.closest('button,[data-stage]')) explain();
  });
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
    explain(k);
    render(l);
  };
  el.onchange = (e) => {
    if (e.target.hasAttribute('data-speed') && l.timer) start();
  };
  el.onclick = (e) => {
    const stNode = e.target.closest('[data-stage]');
    if (stNode && l.onStage) {
      explain();
      pause();
      l.onStage(l.state, stNode.dataset.stage);
      render(l);
      return;
    }
    const preBtn = e.target.closest('[data-preset]');
    if (preBtn && l.presets) {
      explain();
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
    if (act === 'zoom') {
      const zoom = l.area.classList.toggle('zoomed');
      const btn = $('.zoombtn', el);
      btn.setAttribute('aria-pressed', zoom);
      btn.textContent = zoom ? '原始比例' : '放大细节';
      if (zoom) {
        const viewport = $('.plot-scroll', el);
        viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
      }
      return;
    }
    if (act === 'focus') return toggleFocus(l);
    pause();
    if (act === 'reset') {
      l.state = l.init();
      if (l.area.classList.contains('zoomed')) $('.zoombtn', el).click();
    }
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
    f(l.state, clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1), e.type === 'pointerdown');
    render(l);
  }
  el.onpointerdown = (e) => {
    let k = e.target.dataset.hit;
    if (!k || !l.hit?.[k]) return;
    pause();
    e.preventDefault();
    explain();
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
