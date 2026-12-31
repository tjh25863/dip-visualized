'use strict';
const dialog = $('#dialog'),
  body = $('#body');
let toastTimer;
function toast(t) {
  $('#toast').textContent = t;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('#toast').textContent = ''), 2600);
}
function modal(name, content) {
  $('.modalhead b').textContent = name;
  body.innerHTML = content;
  dialog.showModal();
}
function closePopover() {
  const pop = $('#popover');
  if (pop) pop.hidden = true;
}
function showTerm(t, anchor) {
  const entry = gloss[t];
  if (!entry) return;
  const [id, cat, info] = entry,
    l = lessons.find((l) => l.rawId === id),
    pop = $('#popover');
  if (!pop || (anchor && anchor.closest('#dialog'))) {
    modal(
      t,
      `<div class="popmeta"><span>${cat}</span></div><p>${subHtml(info)}</p>${l ? `<a class="related" href="#s${id}">前往 ${id.replace('-', '.')}　${l.title} ↗</a>` : ''}`,
    );
    return;
  }
  pop.innerHTML = `<div class="pophead"><b>${esc(t)}</b><span class="popcat">${esc(cat)}</span><button class="popclose" aria-label="关闭">×</button></div><p>${subHtml(info)}</p>${l ? `<a class="related" href="#s${id}">前往 ${id.replace('-', '.')}　${l.title} ↗</a>` : ''}`;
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
async function copy(t) {
  try {
    await navigator.clipboard.writeText(t);
    toast('已复制');
  } catch {
    modal('选中后复制', '<textarea readonly style="width:100%"></textarea>');
    $('textarea', body).value = t;
    $('textarea', body).select();
  }
}
function sharePayload(l) {
  const base = l.init(),
    clean = {};
  for (let k of Object.keys(base)) {
    if (k.startsWith('_')) continue;
    const v = l.state[k],
      b = base[k];
    if (typeof b === 'number' && Number.isFinite(v)) clean[k] = v;
    else if (typeof b === 'string' && typeof v === 'string') clean[k] = v;
    else if (typeof b === 'boolean' && typeof v === 'boolean') clean[k] = v;
    else if (Array.isArray(b) && b.length <= 16 && Array.isArray(v) && v.length === b.length && v.every((x) => Number.isFinite(x)))
      clean[k] = v;
  }
  return [clean, source === '本地图片' ? '' : source];
}
function shareUrl(l) {
  return location.href.split('#')[0] + '#' + (l.ch ? l.id : 'start') + '?' + encodeURIComponent(JSON.stringify(sharePayload(l)));
}
function share(l) {
  copy(shareUrl(l));
  if (source === '本地图片') toast('已复制参数，私人图片不会写入链接');
}
function jump() {
  const [rawId, encoded] = location.hash.slice(1).split('?');
  if (!rawId) return;
  const hashId = rawId.split('/')[0];
  const redirects = { 's3-3': 's3-1', 'fs3-3': 'fs3-1', 's4-4': 's4-3', 'fs4-4': 'fs4-3' };
  const id = redirects[hashId] || hashId;
  let l = lessons.find((l) => l.id === (id === 'start' ? 's0-1' : id) || 'f' + l.id === id);
  if (hashId === 's4-4' || hashId === 'fs4-4') {
    l.state.view = 'CV 与 LCV 区域拟合';
    render(l);
  }
  if (l && encoded && id === hashId)
    try {
      let [obj, src] = JSON.parse(decodeURIComponent(encoded)),
        v = l.init();
      const pastLabels = { 因果链剖析: '单图分析', 单算法解剖: '单个滤波器', '1D 剖面解剖': '1D 灰度剖面', '2D 三层联动': '2D 边缘与邻域' };
      if (Object.hasOwn(pastLabels, obj.view)) obj.view = pastLabels[obj.view];
      for (let k of Object.keys(v)) {
        let c = l.controls.find((c) => c.key === k);
        if (c?.opts) {
          if (c.opts.includes(obj[k])) v[k] = obj[k];
        } else if (typeof v[k] === 'number' && Number.isFinite(obj[k])) v[k] = clamp(obj[k], c?.min ?? -999, c?.max ?? 999);
        else if (typeof v[k] === 'string' && typeof obj[k] === 'string') v[k] = obj[k];
        else if (
          Array.isArray(v[k]) &&
          Array.isArray(obj[k]) &&
          v[k].length === obj[k].length &&
          obj[k].every((x) => Number.isFinite(x) && abs(x) <= 9999)
        )
          v[k] = obj[k];
      }
      l.pause();
      l.state = v;
      if (l.shared && src !== source && (pics.includes(src) || src === '')) setSource(src);
      else render(l);
    } catch {
      toast('无法还原参数，已保留当前图示');
    }
  const target = document.getElementById(id);
  if (target?.tagName === 'DETAILS') target.open = true;
  if (target?.closest('article:not([data-stars="3"])') && document.body.classList.contains('core-mode')) {
    setCoreMode(false);
    toast('已显示全部章节，方便查看这条链接');
  }
  target?.scrollIntoView();
}
async function download(l, type) {
  let w = 1000,
    y = 18,
    s = '';
  for (let child of l.area.children) {
    let nodes = child.matches('svg') ? [child] : $$('svg', child);
    if (!nodes.length) continue;
    let col = (w - 36) / nodes.length;
    let widths = child.classList.contains('wave') ? [359, 102, 503] : nodes.map(() => col);
    let heights = nodes.map((n) => min(460, (widths[nodes.indexOf(n)] * n.viewBox.baseVal.height) / n.viewBox.baseVal.width));
    nodes.forEach((n, i) => {
      let v = n.cloneNode(true);
      $$('[data-hit]', v).forEach((e) => e.remove());
      v.setAttribute('x', 18 + sum(widths.slice(0, i)));
      v.setAttribute('y', y + (max(...heights) - heights[i]) / 2);
      v.setAttribute('width', widths[i]);
      v.setAttribute('height', heights[i]);
      s += v.outerHTML;
    });
    y += max(...heights) + 18;
  }
  const summary = $$('.readout > span', l.el).map((e) => [e.textContent, e.firstElementChild?.style?.color || e.style?.color || ink]);
  let offset = 24;
  for (let [t, col] of summary) {
    let len = [...t].reduce((n, c) => n + (c.charCodeAt(0) < 128 ? 9 : 16), 22);
    if (offset + len > w) {
      offset = 24;
      y += 29;
    }
    s += txt(offset, y + 12, t, col, 15, 'start');
    offset += len;
  }
  y += 40;
  let b = new Blob([svg(w, y, box(0, 0, w, y) + s, l.title)], { type: 'image/svg+xml;charset=utf-8' }),
    url = URL.createObjectURL(b);
  if (type === 'png') {
    let img = new Image();
    img.src = url;
    await img.decode();
    let c = document.createElement('canvas');
    c.width = w * 2;
    c.height = y * 2;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    url = URL.createObjectURL(await new Promise((ok) => c.toBlob(ok)));
  }
  let a = document.createElement('a');
  a.download = `${l.ch}-${l.no} ${l.title}.${type}`;
  a.href = url;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
function setSource(name) {
  source = name;
  revision++;
  $('#using').textContent = source || '示例图库';
  $('#gallery').classList.toggle('active', !!source);
  for (let l of lessons)
    if (l.shared) {
      l.pause();
      render(l);
    }
}
function openGallery() {
  let keys = Object.keys(imgs);
  modal(
    '全书示例图库',
    `<p>选择一幅图，联动所有标有「共享图像」的实验。固定算例保留各自的数据。</p>
 <div class="tiles">${keys.map((s, i) => `<button class="${source === s ? 'selected' : ''}" data-img="${i}">${svg(100, 80, bitmap(imgs[s], 10, 0, 80))}${s}</button>`).join('')}</div>
 <div class="actions"><button id="default">恢复各图默认</button><label class="file">导入本地图片<input hidden type="file" accept="image/*"></label></div>
 <p>图像会在浏览器内居中裁为正方形并转成 128 × 128 灰度图，不上传、不保存。</p>`,
  );
  $$('[data-img]', body).forEach(
    (e) =>
      (e.onclick = () => {
        setSource(keys[e.dataset.img]);
        dialog.close();
      }),
  );
  $('#default').onclick = () => {
    setSource('');
    dialog.close();
  };
  $('input', body).onchange = async (e) => {
    let file = e.target.files[0];
    if (!file) return;
    let u = URL.createObjectURL(file);
    try {
      let im = new Image();
      im.src = u;
      await im.decode();
      imgs['本地图片'] = fromImage(im);
      setSource('本地图片');
      dialog.close();
    } catch {
      toast('无法读取图片');
    } finally {
      URL.revokeObjectURL(u);
    }
  };
}
function search() {
  modal('搜索全书', `<input type="search" placeholder="输入关键词，如卷积、Otsu、振铃、HOG" aria-label="关键词"><div id="found"></div>`);
  let input = $('input', body);
  input.oninput = () => {
    let q = input.value.toLowerCase().trim();
    const matchedTerms = Object.entries(gloss).filter(([t, [, cat, info]]) => q && (t + ' ' + cat + ' ' + info).toLowerCase().includes(q));
    $('#found').innerHTML =
      (matchedTerms.length
        ? '<div class="foundgroup">术语词典</div>' +
          matchedTerms
            .slice(0, 8)
            .map(
              ([t, [id, cat, info]]) =>
                `<div class="dictrow"><div class="dicttop"><b>${esc(t)}</b><span class="popcat">${esc(cat)}</span><a class="dictgo" href="#s${id}">图 ${id} ↗</a></div><div class="dictdesc">${subHtml(info)}</div></div>`,
            )
            .join('')
        : '') +
        lessons
          .filter(
            (l) =>
              l.ch &&
              [
                l.title,
                l.why,
                JSON.stringify(l.principle || ''),
                l.guide,
                l.symbols,
                (l.pitfalls || []).join(' '),
                chapters[l.ch - 1].join(' '),
                l.rawId.replace('-', '.'),
                ...l.controls.map((c) => c.label + ' ' + (c.opts || '')),
              ]
                .join(' ')
                .toLowerCase()
                .includes(q),
          )
          .map(
            (l) =>
              `<a href="#${l.id}" class="foundsec"><span>${l.collapsed ? '拓展　' : `${l.ch}.${l.no}　`}${l.title}</span>${starsHtml(l.stars)}</a>`,
          )
          .join('') || '<p>没有找到相关内容。</p>';
  };
  input.oninput();
  input.focus();
}
function openDict() {
  let cat = '全部';
  modal(
    `专业术语词典（共 ${Object.keys(gloss).length} 条）`,
    `<input type="search" id="dictq" placeholder="搜索术语或释义，如 振铃、Otsu、各向同性、感受野" aria-label="搜索术语">
     <div class="catbar">${glossCats.map((c) => `<button data-cat="${c}" aria-pressed="${c === cat}">${c}</button>`).join('')}</div>
     <div id="dictlist"></div>`,
  );
  const draw = () => {
    const q = $('#dictq', body).value.toLowerCase().trim();
    const rows = Object.entries(gloss).filter(
      ([t, [, c, info]]) => (cat === '全部' || c === cat) && (!q || (t + ' ' + c + ' ' + info).toLowerCase().includes(q)),
    );
    $('#dictlist', body).innerHTML =
      rows
        .map(
          ([t, [id, c, info]]) =>
            `<div class="dictrow"><div class="dicttop"><b>${esc(t)}</b><span class="popcat">${esc(c)}</span><a class="dictgo" href="#s${id}">图 ${id} ↗</a></div><div class="dictdesc">${subHtml(info)}</div></div>`,
        )
        .join('') || '<p>没有匹配的术语。</p>';
  };
  $$('.catbar button', body).forEach(
    (b) =>
      (b.onclick = () => {
        cat = b.dataset.cat;
        $$('.catbar button', body).forEach((x) => x.setAttribute('aria-pressed', x.dataset.cat === cat));
        draw();
      }),
  );
  $('#dictq', body).oninput = draw;
  draw();
  $('#dictq', body).focus();
}
function openFormulas() {
  const keyRules = [
    ['分辨率结论', '保持 M×N 不变减少灰度级 L 会出现假轮廓；保持 L 不变减少 M×N 会出现棋盘状效果。'],
    ['坐标系与邻接', 'x 向下表示行号，y 向右表示列号；位置相邻且灰度满足准则 V 才构成邻接；三种距离恒满足 D₈ ≤ Dₑ ≤ D₄。'],
    ['空域与频域对应', '频域低通对应空域平滑，频域高通对应空域锐化；频域通带越窄，对应空域模板越宽，图像越模糊。'],
    ['三种低通的截止点', '在 D = D₀ 处，巴特沃思低通恒为 0.5（与阶数 n 无关），高斯低通约为 0.607；理想低通有明显振铃，连续高斯低通无振铃。'],
    ['图像压缩', '编码冗余、像素间冗余和心理视觉冗余是压缩的依据；编码效率 η = H / R，压缩比 C = b₁ / b₂。'],
    ['增强与复原', '两者都以改善图像质量为目标；增强偏重主观视觉效果，复原则根据退化模型求原图的客观估计。'],
    [
      'CNN 参数量规律',
      '单枚卷积核尺寸为 K × K × C_in，C_out 枚核的总权重数为 K² · C_in · C_out（不计偏置）；池化层无权重；卷积核边长为奇数且步长为 1 时取 P = (K − 1)/2 可保持输出尺寸不变。',
    ],
  ];
  const items = lessons
    .filter((l) => l.ch && !l.collapsed && l.formula)
    .map(
      (l) =>
        `<div class="fcard"><div class="ftop"><a href="#${l.id}"><b>${l.ch}.${l.no} ${l.title}</b></a><button class="icon" data-copy="${l.id}" title="复制 LaTeX">${icon('copy')}LaTeX</button></div><div class="fmath">${katex.renderToString(l.formula, { displayMode: true, throwOnError: false })}</div></div>`,
    )
    .join('');
  modal(
    '公式速查',
    `<div class="rulegrid">${keyRules.map(([k, v]) => `<div class="rulecard"><b>${k}</b><div>${subHtml(v)}</div></div>`).join('')}</div><div class="flist">${items}</div>`,
  );
  decorate(body);
}
function loadDone() {
  try {
    return new Set(JSON.parse(localStorage.getItem('dip-done-v2') || '[]'));
  } catch {
    return new Set();
  }
}
function syncDone(done) {
  const mainIds = new Set(lessons.filter((l) => l.ch && !l.collapsed).map((l) => l.id));
  const count = [...done].filter((id) => mainIds.has(id)).length;
  $('#progtext').textContent = `${count} / ${mainIds.size}`;
  $('#progfill').style.width = `${round((100 * count) / (mainIds.size || 1))}%`;
  $$('[data-done]').forEach((b) => {
    const ok = done.has(b.dataset.done);
    b.setAttribute('aria-pressed', ok);
    b.textContent = ok ? '✓ 已读' : '标为已读';
  });
  $$('.sublist a').forEach((a) => a.classList.toggle('done', done.has(a.hash.slice(1))));
}
function updateNav() {
  let i = $$('section').filter((s) => s.getBoundingClientRect().top <= 120).length - 1;
  i = max(0, i);
  let links = [$('#toc > a'), ...$$('#toc .chhead > a')];
  const cur = $$('article')
    .filter((a) => a.offsetHeight && a.getBoundingClientRect().top <= 135)
    .at(-1)?.id;
  $$('.sublist a').forEach((a) => a.classList.toggle('here', a.hash === '#' + cur));
  links.forEach((a, j) => a?.classList.toggle('current', i === j));
  $$('#toc .chhead').forEach((h, j) => h.classList.toggle('current', i === j + 1));
  $('#crumb').textContent = i ? `${chapterNumber(i)}　${chapters[i - 1][0]}` : '全书导读';
  $('#totop').hidden = scrollY < 480;
  let r = links[i]?.getBoundingClientRect();
  if (r && (r.bottom > innerHeight || r.top < 0)) $('#side').scrollTop += r.top - innerHeight / 2;
}
function setCoreMode(on) {
  const btn = $('#coreonly');
  document.body.classList.toggle('core-mode', on);
  btn.setAttribute('aria-pressed', String(on));
  btn.firstElementChild.textContent = on ? '正在看 ★★★ · 显示全部' : '只看核心重点（★★★）';
  // The TOC remains collapsible in both views.
  $$('#toc .chexp').forEach((button) => {
    const sub = $(`.sublist[data-sub="${button.dataset.ch}"]`);
    if (on) sub.dataset.beforeFilter = sub.classList.contains('open');
    const open = on || sub.dataset.beforeFilter === 'true';
    sub.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? '▾' : '▸';
  });
  fitEquations();
  updateNav();
}
async function init() {
  await initImages();
  build();
  lessons.forEach(bind);
  const done = loadDone();
  syncDone(done);
  $('#coreonly').onclick = () => {
    const on = !document.body.classList.contains('core-mode');
    const here = $$('article, .chapter')
      .filter((e) => e.offsetHeight && e.getBoundingClientRect().top <= 135)
      .at(-1);
    const top = here?.getBoundingClientRect().top;
    setCoreMode(on);
    if (here?.offsetHeight) window.scrollBy(0, here.getBoundingClientRect().top - top);
    else here?.closest('.chapter')?.scrollIntoView();
    updateNav();
  };
  $('#dict').onclick = openDict;
  $('#formulas').onclick = openFormulas;
  $('#totop').onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  $('#toc').addEventListener('click', (e) => {
    const btn = e.target.closest('.chexp');
    if (!btn) return;
    const sub = $(`.sublist[data-sub="${btn.dataset.ch}"]`);
    const open = sub.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
    btn.textContent = open ? '▾' : '▸';
  });
  $('#gallery').onclick = openGallery;
  $('#search').onclick = search;
  try {
    if (localStorage.getItem('dip-big') === '1') document.body.classList.add('big');
    if (localStorage.getItem('dip-closed') === '1') document.body.classList.add('closed');
  } catch {}
  $('#options').onclick = () => {
    const big = document.body.classList.contains('big');
    modal(
      '阅读设置',
      `<div class="actions"><button id="size-std" aria-pressed="${!big}">标准字号</button><button id="size-big" aria-pressed="${big}">较大字号</button></div><p>按 / 搜索全书和术语，按 Esc 关闭面板。每幅图右下方可复制当前参数链接或导出矢量 SVG / 高清 PNG。打印时自动保留当前图示并隐藏控件。</p>`,
    );
    const setBig = (on) => {
      document.body.classList.toggle('big', on);
      $('#size-std').setAttribute('aria-pressed', !on);
      $('#size-big').setAttribute('aria-pressed', on);
      try {
        localStorage.setItem('dip-big', on ? '1' : '0');
      } catch {}
      fitEquations();
    };
    $('#size-std').onclick = () => setBig(false);
    $('#size-big').onclick = () => setBig(true);
  };
  $('#print').onclick = () => {
    lessons.forEach((l) => l.pause());
    window.print();
  };
  $('#menu').onclick = () => {
    const cls = innerWidth <= 960 ? 'opened' : 'closed';
    document.body.classList.toggle(cls);
    if (cls === 'closed') {
      try {
        localStorage.setItem('dip-closed', document.body.classList.contains('closed') ? '1' : '0');
      } catch {}
    }
  };
  $('#shade').onclick = () => document.body.classList.remove('opened');
  const fshade = $('#focus-shade');
  if (fshade) fshade.onclick = closeFocus;
  $('#close').onclick = () => dialog.close();
  document.addEventListener('click', (e) => {
    const termBtn = e.target.closest('[data-term]');
    if (termBtn) {
      e.stopPropagation();
      showTerm(termBtn.dataset.term, termBtn);
      return;
    }
    if (!e.target.closest('#popover')) closePopover();
    const doneBtn = e.target.closest('[data-done]');
    if (doneBtn) {
      const id = doneBtn.dataset.done;
      if (done.has(id)) done.delete(id);
      else done.add(id);
      try {
        localStorage.setItem('dip-done-v2', JSON.stringify([...done]));
      } catch {}
      syncDone(done);
      return;
    }
    if (e.target.closest('a')) {
      dialog.close();
      closePopover();
      $('#shade').click();
      if (e.target.closest('a').hash === location.hash) jump();
    }
    let id = e.target.closest('[data-copy]')?.dataset.copy;
    if (id) copy(lessons.find((l) => l.id === id).formula);
  });
  dialog.onclick = (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  };
  window.onkeydown = (e) => {
    if (e.key === 'Escape') {
      if (dialog.open) {
        e.preventDefault();
        dialog.close();
        return;
      }
      closeFocus();
      closePopover();
      $('#shade').click();
    }
    if (e.key === '/' && !dialog.open && !e.target.closest('input,textarea,select')) {
      e.preventDefault();
      search();
    }
  };
  const mq = matchMedia('(max-width:680px)');
  mq.addEventListener('change', () => {
    const rmap = $('#roadmap-svg');
    if (rmap) rmap.innerHTML = knowledgeMapSvg();
    for (let l of lessons) if (l.formula) $('#' + l.id + ' .math').innerHTML = mathMarkup(l);
    for (let l of lessons) if (l.overview || l.ch === 9 || ['4-1', '1-4', '10-3', '8-3', '7-4'].includes(l.rawId)) render(l);
    fitEquations();
  });
  window.addEventListener('resize', fitEquations);
  document.fonts.ready.then(fitEquations);
  const io = new IntersectionObserver((changes) =>
    changes.forEach((v) => {
      if (!v.isIntersecting) lessons.find((l) => l.el === v.target)?.pause();
    }),
  );
  lessons.forEach((l) => io.observe(l.el));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) lessons.forEach((l) => l.pause());
  });
  let navTick = false;
  window.addEventListener(
    'scroll',
    () => {
      if (navTick) return;
      navTick = true;
      requestAnimationFrame(() => {
        navTick = false;
        updateNav();
      });
    },
    { passive: true },
  );
  window.onhashchange = jump;
  jump();
  updateNav();
  document.body.dataset.ready = 'true';
}
init().catch((e) => {
  console.error(e);
  toast('初始化异常，请确认文件夹完整后重新打开');
});
