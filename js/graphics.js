'use strict';
const blue = '#1d4ed8',
  red = '#b91c1c',
  green = '#15803d',
  amber = '#b45309',
  ink = '#151b27',
  gray = '#5a687b',
  grid = '#d4dde8',
  pale = '#eaf1ff',
  lemon = '#fff0cc',
  rose = '#ffe6e3',
  mint = '#e8f7ee',
  white = '#fff',
  sans = 'Microsoft YaHei, PingFang SC, system-ui, sans-serif',
  mono = 'Consolas, monospace',
  serif = 'Georgia, Times New Roman, serif',
  esc = (x) =>
    String(x)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;'),
  line = (x, y, u, v, c = ink, w = 1.2, d = '') =>
    `<path d="M${x} ${y}L${u} ${v}" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d || 'none'}"/>`,
  box = (x, y, w, h, fill = white, stroke = 'none', sw = 1, rx = 0) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${rx ? `rx="${rx}"` : ''} fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`,
  txt = (x, y, t, c = ink, z = 15, anchor = 'middle', font = sans, extra = '') =>
    `<text x="${x}" y="${y}" fill="${c}" font-family="${font}" font-size="${z}" text-anchor="${anchor}" dominant-baseline="central" ${extra}>${esc(t)}</text>`,
  pillTxt = (x, y, t, c = ink, z = 13, anchor = 'middle', font = sans, extra = '') =>
    txt(x, y, t, c, z, anchor, font, `class="halo" ${extra}`),
  tagPill = (x, y, t, c = ink, bg = '#ffffffeb', stroke = '#cbd5e1', z = 11, anchor = 'middle', font = sans) => {
    const str = String(t),
      tw = [...str].reduce((n, ch) => n + (ch.charCodeAt(0) > 127 ? z : z * 0.62), 0),
      pw = tw + 12,
      ph = z + 7,
      rx = anchor === 'start' ? x : anchor === 'end' ? x - pw : x - pw / 2;
    return box(rx, y - ph / 2, pw, ph, bg, stroke, 0.9, 3) + txt(rx + pw / 2, y, str, c, z, 'middle', font, 'font-weight="600"');
  },
  legend = (items, x = 44, y = 11, gap = 78) =>
    items
      .map(
        ([label, c, d = ''], i) =>
          line(x + i * gap, y, x + i * gap + 18, y, c, 2, d) +
          txt(x + i * gap + 23, y, label, ink, 11.5, 'start'),
      )
      .join(''),
  dotAt = (x, y, r = 4, c = blue, stroke = 'none', sw = 1) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="${sw}"/>`,
  path = (pts, c = ink, w = 1.5, fill = 'none', d = '') =>
    `<path d="M${pts.map((p) => p.map((x) => fix(x, 2)).join(',')).join('L')}" stroke="${c}" stroke-width="${w}" fill="${fill}" stroke-linejoin="round" stroke-dasharray="${d || 'none'}"/>`,
  repeat = (n, f) => seq(n, f).join(''),
  arrow = (x, y, u, v, c = ink, w = 1.4, size = 6) => {
    let a = Math.atan2(v - y, u - x);
    return (
      line(x, y, u, v, c, w) +
      path(
        [
          [u, v],
          [u - size * cos(a - 0.45), v - size * sin(a - 0.45)],
          [u - size * cos(a + 0.45), v - size * sin(a + 0.45)],
          [u, v],
        ],
        c,
        1,
        c,
      )
    );
  },
  zone = (id, x, y, w, h, style = 'crosshair') =>
    `<rect data-hit="${id}" x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent" style="cursor:${style};touch-action:none"/>`,
  svg = (w, h, s, label = '') =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">${s}</svg>`,
  panel = (label, content, w = 300, h = 250) =>
    svg(
      w,
      h + 34,
      txt(w / 2, 15, label, ink, min(16, (w-12) / max(1, Array.from(label).reduce((n,c)=>n+(c.charCodeAt(0)<128 ? .58 : 1),0))), 'middle', sans, 'font-weight="600"') +
        `<g transform="translate(0,34)">${content}</g>`,
      label,
    ),
  row = (...items) => `<div class="panels n${items.length}">${items.join('')}</div>`,
  note = (...items) => `<div class="readout">${items.map((t) => `<span>${typeof subHtml === 'function' ? subHtml(t) : t}</span>`).join('')}</div>`,
  gridAt = (x, y, n, m, s) =>
    repeat(n + 1, (i) => line(x + s * i, y, x + s * i, y + s * m, grid, 1)) +
    repeat(m + 1, (i) => line(x, y + s * i, x + s * n, y + s * i, grid, 1));

// Textbook-style interactive pipeline diagram (horizontal SVG on desktop, legible vertical stepper on narrow mobile).
function isNarrowScreen() {
  return typeof matchMedia === 'function' && matchMedia('(max-width:680px)').matches;
}

function mobileStepperHtml(nodes, activeId = '') {
  return (
    `<div class="ovmobile">` +
    nodes
      .map((nd, i) => {
        let on = nd.id !== undefined && String(nd.id) === String(activeId),
          clickable = nd.id !== undefined && nd.click !== false,
          tag = nd.tag ? `<span class="ovm-tag">${esc(nd.tag)}</span>` : `<span class="ovm-tag">${i + 1}</span>`,
          inner = `${tag}<span class="ovm-body"><b>${esc(nd.title)}</b>${nd.sub ? `<small>${esc(nd.sub)}</small>` : ''}</span>`;
        let cls = `ovm-item${on ? ' active' : ''}${nd.tint === rose ? ' warn' : nd.tint === mint ? ' ok' : ''}`;
        return (
          (clickable
            ? `<button type="button" class="${cls}" data-stage="${esc(nd.id)}" aria-pressed="${on}">${inner}</button>`
            : `<div class="${cls} static">${inner}</div>`) +
          (i < nodes.length - 1 ? '<span class="ovm-arrow" aria-hidden="true">↓</span>' : '')
        );
      })
      .join('') +
    `</div>`
  );
}

function pipelineSvg(nodes, activeId = '', caption = '算法全貌') {
  if (isNarrowScreen()) return mobileStepperHtml(nodes, activeId);
  let n = nodes.length,
    gap = 26,
    padX = 12,
    w = 820,
    bw = (w - 2 * padX - (n - 1) * gap) / n,
    bh = 62,
    y = 14,
    h = 92;
  let body = nodes
    .map((nd, i) => {
      let x = padX + i * (bw + gap),
        on = nd.id !== undefined && String(nd.id) === String(activeId),
        clickable = nd.id !== undefined && nd.click !== false,
        fill = on ? pale : nd.tint || white,
        stroke = on ? blue : nd.stroke || '#b9c6d8',
        sw = on ? 2 : 1.25;
      let conn = i < n - 1 ? arrow(x + bw + 2, y + bh / 2, x + bw + gap - 2, y + bh / 2, gray, 1.4, 6) : '';
      let tag = nd.tag ? txt(x + bw / 2, y + 11, nd.tag, on ? blue : gray, 10.5, 'middle', mono) : '';
      let ty = nd.tag ? y + 30 : y + 23;
      let sy = nd.tag ? y + 48 : y + 43;
      let inner =
        box(x, y, bw, bh, fill, stroke, sw, 4) +
        tag +
        txt(x + bw / 2, ty, nd.title, on ? blue : ink, min(13.5, bw / max(4, [...nd.title].length * 0.95)), 'middle', sans, 'font-weight="600"') +
        (nd.sub ? txt(x + bw / 2, sy, nd.sub, on ? blue : gray, min(11, bw / max(6, [...nd.sub].length * 0.78)), 'middle', sans) : '');
      return (
        (clickable
          ? `<g class="flownode${on ? ' active' : ''}" data-stage="${esc(nd.id)}" role="button" tabindex="0" style="cursor:pointer">${inner}</g>`
          : `<g>${inner}</g>`) + conn
      );
    })
    .join('');
  return svg(w, h, body, caption);
}

// Book-wide interactive textbook knowledge graph (clickable chapter/section jump nodes).
function knowledgeMapSvg() {
  const node = (x, y, w, h, href, title, sub, fill = white, stroke = '#94a3b8', titleCol = ink) =>
    `<a href="${href}" class="kmap-node"><g>` +
    box(x, y, w, h, fill, stroke, 1.35, 5) +
    txt(x + w / 2, y + (sub ? h * 0.37 : h * 0.5), title, titleCol, 13, 'middle', sans, 'font-weight="600"') +
    (sub ? txt(x + w / 2, y + h * 0.73, sub, gray, 10.5, 'middle', sans) : '') +
    `</g></a>`;

  if (isNarrowScreen()) {
    const mNode = (x, y, w, h, href, title, sub, fill = white, stroke = '#94a3b8', titleCol = ink) =>
      `<a href="${href}" class="kmap-node"><g>` +
      box(x, y, w, h, fill, stroke, 1.35, 5) +
      txt(x + w / 2, y + (sub ? h * 0.38 : h * 0.5), title, titleCol, 12.5, 'middle', sans, 'font-weight="600"') +
      (sub ? txt(x + w / 2, y + h * 0.74, sub, gray, 10.5, 'middle', sans) : '') +
      `</g></a>`;
    let g =
      mNode(75, 10, 190, 44, '#c1', '数字图像与视觉基础', '第 1 章 · 取样/量化/视觉/颜色', pale, blue, blue) +
      path([[170, 54], [170, 72], [85, 72]], gray, 1.3) +
      path([[170, 72], [255, 72]], gray, 1.3) +
      dotAt(170, 72, 3, gray) +
      arrow(85, 72, 85, 86, gray, 1.3, 5) +
      arrow(255, 72, 255, 86, gray, 1.3, 5) +
      // Spatial vs Frequency headers
      box(14, 88, 142, 26, '#f1f5f9', '#cbd5e1', 1, 4) +
      txt(85, 101, '空间域（像素运算）', ink, 11.5, 'middle', sans, 'font-weight="600"') +
      box(184, 88, 142, 26, '#f1f5f9', '#cbd5e1', 1, 4) +
      txt(255, 101, '频率域（变换运算）', ink, 11.5, 'middle', sans, 'font-weight="600"') +
      arrow(85, 114, 85, 130, gray, 1.2, 5) +
      arrow(255, 114, 255, 130, gray, 1.2, 5) +
      mNode(14, 132, 142, 46, '#c2', '直方图与灰度变换', '第 2 章 · 均衡化/规定化', white, '#94a3b8') +
      mNode(184, 132, 142, 46, '#c6', '二维傅里叶变换', '第 6 章 · 频谱/相位/尺度', white, '#94a3b8') +
      arrow(85, 178, 85, 198, gray, 1.2, 5) +
      arrow(255, 178, 255, 198, gray, 1.2, 5) +
      mNode(14, 200, 142, 46, '#c3', '空域滤波与卷积', '第 3 章 · 平滑/模板卷积', white, blue, blue) +
      mNode(184, 200, 142, 46, '#c7', '频域图像增强', '第 7 章 · 低通/振铃/高通', white, blue, blue) +
      // Convolution theorem bridge
      line(156, 223, 184, 223, amber, 1.6, '4 2') +
      `<a href="#s6-3" class="kmap-node"><g>${box(122, 256, 96, 26, lemon, amber, 1.2, 12)}${txt(170, 269, '6.3 卷积定理', amber, 11, 'middle', sans, 'font-weight="600"')}</g></a>` +
      arrow(170, 223, 170, 254, amber, 1.2, 4) +
      arrow(85, 246, 85, 294, gray, 1.2, 5) +
      arrow(255, 246, 255, 294, gray, 1.2, 5) +
      mNode(14, 296, 142, 46, '#c4', '边缘检测与分割', '第 4 章 · Sobel/Otsu/水平集', white, '#94a3b8') +
      mNode(184, 296, 142, 46, '#c8', '图像复原', '第 8 章 · 陷波/自适应/阿尔法', white, '#94a3b8') +
      arrow(85, 342, 85, 362, gray, 1.2, 5) +
      mNode(14, 364, 142, 46, '#c5', '图像特征提取', '第 5 章 · LBP / HOG / Haar', white, '#94a3b8') +
      arrow(85, 410, 85, 430, gray, 1.2, 5) +
      mNode(14, 432, 312, 44, '#c9', '卷积神经网络（CNN 与 ResNet）', '第 9 章 · 感受野 / 卷积尺寸 / 多通道 / 残差瓶颈', mint, green, green) +
      line(24, 492, 316, 492, grid, 1, '4 3') +
      mNode(14, 504, 312, 44, '#c10', '图像压缩（无损与有损编码）', '第 10 章 · 哈夫曼 / 算术 / 行程 / LZW / 预测 / JPEG', '#f8fafc', '#94a3b8');
    return svg(340, 560, g, '全书章节关系图');
  }

  let g =
    // Root: Digital Image
    node(308, 12, 224, 46, '#c1', '数字图像与视觉基础', '第 1 章 · 取样 / 量化 / 视觉 / 颜色', pale, blue, blue) +
    // Orthogonal split to Spatial (left) and Frequency (right)
    path([[420, 58], [420, 76], [206, 76]], gray, 1.4) +
    path([[420, 76], [646, 76]], gray, 1.4) +
    dotAt(420, 76, 3.2, gray) +
    arrow(206, 76, 206, 94, gray, 1.4, 6) +
    arrow(646, 76, 646, 94, gray, 1.4, 6) +
    // Domain banners
    box(134, 96, 144, 26, '#f1f5f9', '#cbd5e1', 1, 4) +
    txt(206, 109, '空间域（像素域）', ink, 12.5, 'middle', sans, 'font-weight="600"') +
    box(574, 96, 144, 26, '#f1f5f9', '#cbd5e1', 1, 4) +
    txt(646, 109, '频率域（变换域）', ink, 12.5, 'middle', sans, 'font-weight="600"') +
    // Spatial sub-split: Point ops vs Neighborhood ops
    path([[206, 122], [206, 138], [94, 138]], gray, 1.3) +
    path([[206, 138], [286, 138]], gray, 1.3) +
    dotAt(206, 138, 3, gray) +
    arrow(94, 138, 94, 154, gray, 1.3, 5) +
    arrow(286, 138, 286, 154, gray, 1.3, 5) +
    node(14, 156, 160, 48, '#c2', '直方图与灰度变换', '第 2 章 · 均衡化 / 规定化', white, '#94a3b8') +
    node(204, 156, 164, 48, '#c3', '空域滤波与卷积', '第 3 章 · 平滑 / 模板卷积', white, blue, blue) +
    // Frequency sub-split: 2D FFT vs Freq Filtering
    path([[646, 122], [646, 138], [566, 138]], gray, 1.3) +
    path([[646, 138], [736, 138]], gray, 1.3) +
    dotAt(646, 138, 3, gray) +
    arrow(566, 138, 566, 154, gray, 1.3, 5) +
    arrow(736, 138, 736, 154, gray, 1.3, 5) +
    node(490, 156, 152, 48, '#c6', '二维傅里叶变换', '第 6 章 · 频谱 / 相位 / 尺度', white, '#94a3b8') +
    node(658, 156, 168, 48, '#c7', '频域图像增强', '第 7 章 · 流程 / 低通 / 高通', white, blue, blue) +
    // Convolution Theorem Bridge (3 <-> 6.3 <-> 7)
    path([[368, 180], [386, 180]], amber, 1.6, 'none', '4 2') +
    `<a href="#s6-3" class="kmap-node"><g>${box(386, 162, 88, 36, lemon, amber, 1.4, 18)}${txt(430, 175, '卷积定理', amber, 12, 'middle', sans, 'font-weight="700"')}${txt(430, 190, '6.3', amber, 10, 'middle', mono)}</g></a>` +
    path([[474, 180], [488, 180]], amber, 1.6, 'none', '4 2') +
    path([[642, 180], [656, 180]], gray, 1.3) +
    arrow(650, 180, 658, 180, gray, 1.3, 5) +
    // Lower row: Ch4 Edge/Seg -> Ch5 Features & Ch9 CNN; Ch7 -> Ch8 Restoration
    arrow(286, 204, 286, 224, gray, 1.3, 5) +
    node(196, 226, 180, 46, '#c4', '边缘检测与图像分割', '第 4 章 · Sobel / Otsu / 水平集', white, '#94a3b8') +
    // From Ch4 to Ch5 (left) and Ch9 (center-right)
    path([[196, 249], [180, 249]], gray, 1.3) +
    arrow(186, 249, 174, 249, gray, 1.3, 5) +
    node(14, 226, 160, 46, '#c5', '图像特征提取', '第 5 章 · LBP / HOG / Haar', white, '#94a3b8') +
    path([[376, 249], [412, 249]], green, 1.4) +
    arrow(404, 249, 418, 249, green, 1.4, 5) +
    node(418, 226, 208, 46, '#c9', '卷积神经网络', '第 9 章 · 多通道 / 池化 / ResNet', mint, green, green) +
    // Restoration from Ch7 (and dashed link from Ch3 spatial order filters)
    arrow(742, 204, 742, 224, gray, 1.3, 5) +
    node(658, 226, 168, 46, '#c8', '图像复原', '第 8 章 · 陷波 / 自适应 / 阿尔法', white, '#94a3b8') +
    // Subtle link from Ch2 histogram to Ch4 Otsu
    path([[94, 204], [94, 214], [240, 214], [240, 224]], '#94a3b8', 1, 'none', '3 3');

  g += arrow(532, 35, 573, 35, gray, 1.3, 5) +
    node(575, 12, 222, 46, '#c10', '图像压缩', '第 10 章 · 哈夫曼 / LZW / 预测 / JPEG');
  return svg(840, 284, g, '全书章节关系图');
}

function matrix(a, n, x, y, s, mark = () => false, fmt = (v) => (typeof v === 'number' ? fix(v, 2) : v)) {
  return a
    .map((v, i) => {
      let c = mark(i),
        u = x + (i % n) * s,
        b = y + floor(i / n) * s;
      return (
        box(u, b, s, s, c === true ? pale : c || white, grid) +
        txt(
          u + s / 2,
          b + s / 2,
          fmt(v, i),
          c === true ? blue : typeof v === 'number' && v < 0 ? red : ink,
          min(18, s * 0.44, (s * 1.4) / (String(fmt(v, i)).length || 1)),
          'middle',
          mono,
        )
      );
    })
    .join('');
}

function plot(
  series,
  {
    w = 300,
    h = 200,
    x = 36,
    y = 12,
    l,
    hig,
    probe = -1,
    axis = '',
    bars = false,
    pick = -1,
    hit = '',
    ticks,
    labels = true,
    hlines = [],
    vlines = [],
    bands = [],
    barColor = null,
    legendItems = [],
    legendAlign = 'right',
    fillNeg = false,
  } = {},
) {
  let ww = w - x - 15,
    hh = h - y - 30,
    n = series[0][0].length,
    all = series.flatMap((v) => v[0]);
  l ??= min(0, ...all);
  hig ??= max(...all);
  if (hig <= l) hig = l + 1;
  const X = (j) => x + ww * (bars ? (j + 0.5) / n : j / (n - 1)),
    Y = (v) => y + (hh * (hig - v)) / (hig - l);
  let t = bands
    .map(([a, b, fill, lbl, lblColor = gray]) => {
      let x1 = X(a),
        x2 = X(b);
      return (
        box(min(x1, x2), y, abs(x2 - x1), hh, fill) +
        (lbl ? pillTxt((x1 + x2) / 2, y + 12, lbl, lblColor, 10.5) : '')
      );
    })
    .join('');
  t += repeat(5, (j) => {
    let v = l + ((hig - l) * j) / 4;
    return (
      line(x, Y(v), w - 14, Y(v), grid, 0.8) +
      (j % 2 === 0 && labels
        ? txt(x - 5, Y(v), Math.abs(v) >= 100 ? round(v) : fix(v, 2), gray, 11, 'end', mono)
        : '')
    );
  });
  for (let [val, c = gray, lbl = '', d = '3 3'] of hlines) {
    if (val < l || val > hig) continue;
    t += line(x, Y(val), w - 14, Y(val), c, 1.1, d);
  }
  let y0 = Y(clamp(0, l, hig));
  t += line(x, y, x, y + hh, gray, 1) + line(x, y0, w - 14, y0, gray, 1);
  if (fillNeg && series.length && !bars) {
    let a = series[0][0],
      pts = [[X(0), y0]];
    for (let i = 0; i < n; i++) pts.push([X(i), Y(min(0, a[i]))]);
    pts.push([X(n - 1), y0]);
    t += path(pts, 'none', 0, '#fecaca88');
  }
  for (let [a, c = blue, d = ''] of series) {
    if (bars)
      t += a
        .map((v, i) =>
          box(
            X(i) - (ww / n) * 0.43,
            Y(v),
            (ww / n) * 0.86,
            max(0, Y(0) - Y(v)),
            i === pick ? red : barColor ? barColor(i) : c,
          ),
        )
        .join('');
    else
      t += path(
        a.map((v, i) => [X(i), Y(v)]),
        c,
        1.9,
        'none',
        d,
      );
    if (probe >= 0 && probe < n) t += dotAt(X(probe), Y(a[probe]), 4, c, white, 1);
  }
  for (let [val, c = gray, lbl = ''] of hlines) {
    if (val < l || val > hig || !lbl) continue;
    t += pillTxt(w - 16, max(y + 10, Y(val) - 8), lbl, c, 10.5, 'end', mono);
  }
  for (let [idx, c = green, lbl = '', d = '4 3', pos = 'top'] of vlines) {
    t +=
      line(X(idx), y, X(idx), y + hh, c, 1.4, d) +
      (lbl
        ? pillTxt(clamp(X(idx), x + 28, w - 36), pos === 'bottom' ? y + hh - 10 : y + 10, lbl, c, 11, 'middle', mono)
        : '');
  }
  if (probe >= 0 && probe < n) t += line(X(probe), y, X(probe), y + hh, blue, 1.3, '4 3');
  if (legendItems.length) {
    if (legendAlign === 'left') {
      let cur = x + 8;
      for (let [lbl, c, d = ''] of legendItems) {
        let tw = [...lbl].reduce((s, ch) => s + (ch.charCodeAt(0) > 127 ? 12 : 6.8), 0);
        t += line(cur, y + 9, cur + 14, y + 9, c, 2, d);
        t += pillTxt(cur + 18, y + 9, lbl, ink, 11, 'start');
        cur += tw + 26;
      }
    } else {
      let cur = w - 18;
      for (let [lbl, c, d = ''] of legendItems.slice().reverse()) {
        let tw = [...lbl].reduce((s, ch) => s + (ch.charCodeAt(0) > 127 ? 12.2 : 6.8), 0);
        t += pillTxt(cur, y + 9, lbl, ink, 11, 'end');
        t += line(cur - tw - 18, y + 9, cur - tw - 4, y + 9, c, 2, d);
        cur -= tw + 26;
      }
    }
  }
  let ts = ticks || [0, floor((n - 1) / 2), n - 1];
  for (let e of ts) {
    let [j, s] = Array.isArray(e) ? e : [e, e];
    t += txt(X(j), y + hh + 15, s, gray, 12, 'middle', mono);
  }
  return (
    t + (axis ? txt(w - 15, y + hh + 16, axis, gray, 12, 'end') : '') + (hit ? zone(hit, x, y, ww, hh) : '')
  );
}

const imgs = {},
  pics = [
    '摄影师',
    '钨丝',
    '建筑',
    '人像',
    '电路板',
    '灰度渐变',
    '阶跃边缘',
    '棋盘格',
    '正弦条纹',
    '不均匀光照',
  ];
let source = '',
  revision = 0;
function getImage(name = '摄影师') {
  return imgs[source || name] || imgs[name];
}
function fromImage(image) {
  let canvas = document.createElement('canvas');
  canvas.width = canvas.height = N;
  let g = canvas.getContext('2d'),
    s = min(image.width, image.height);
  g.drawImage(image, (image.width - s) / 2, (image.height - s) / 2, s, s, 0, 0, N, N);
  let a = g.getImageData(0, 0, N, N).data;
  return seq(N * N, (i) => round(0.299 * a[i * 4] + 0.587 * a[i * 4 + 1] + 0.114 * a[i * 4 + 2]));
}
async function initImages() {
  await Promise.all(
    Object.entries(photos).map(async ([name, url]) => {
      let im = new Image();
      im.src = url;
      await im.decode();
      imgs[name] = fromImage(im);
    }),
  );
  let R = rng();
  imgs['建筑'] = raster((x, y) => {
    let b = floor(y / 31),
      z = x - [28, 48, 14, 34, 70][b];
    return z < 0
      ? 150 + x
      : y % 31 < 2 || z < 3
        ? 42
        : z % 12 < 7 && y % 10 < 6
          ? 45 + round(R() * 50)
          : 205 - (y % 31) * 2;
  });
  imgs['人像'] = raster((x, y) => {
    let a = y - 64,
      b = x - 63,
      r = hypot(a / 42, b / 54),
      e = abs(a);
    return r > 1
      ? 65 + floor(x / 5)
      : b < -31 + cos(a * 0.08) * 9
        ? 26
        : round(
            225 -
              r * 45 -
              130 * exp(-(((e - 17) / 10) ** 2 + ((b + 8) / 5) ** 2)) -
              70 * exp(-(((e - 16) / 12) ** 2 + ((b + 17) / 2) ** 2)) -
              83 * exp(-((a / 14) ** 2 + ((b - 24 + (a * a) / 65) / 3) ** 2)) +
              22 * exp(-((a / 6) ** 2 + (b / 14) ** 2)),
          );
  });
  imgs['电路板'] = raster((x, y) => {
    let l = abs(x - 64),
      m = abs(y - 64);
    return m < 28 && l < 32
      ? 45
      : (l < 42 && m < 28 && y % 7 < 3) || (m < 39 && l < 32 && x % 8 < 4)
        ? 230
        : y % 28 < 2 || x % 31 < 2 || abs(l - m) < 1
          ? 158
          : 90;
  });
  imgs['灰度渐变'] = raster((x, y) => round((255 * y) / 127));
  imgs['阶跃边缘'] = raster((x, y) => (y < 64 ? 38 : 213));
  imgs['棋盘格'] = raster((x, y) => ((floor(x / 8) + floor(y / 8)) % 2 ? 235 : 25));
  imgs['正弦条纹'] = raster((x, y) => round(127 + 120 * cos((TAU * (3 * x + 8 * y)) / N)));
  imgs['不均匀光照'] = uneven(125);
}
function uneven(a) {
  return raster((x, y) =>
    clamp(round(73 + a * (y / N - 0.5) + (hypot(x - 62, abs(y - 64) - 32) < 22 ? 94 : 0) + 4 * cos(x + y))),
  );
}
function bitmap(a, x, y, w, h = w, n = sqrt(a.length), sharp = false) {
  let cv = document.createElement('canvas');
  cv.width = n;
  cv.height = a.length / n;
  let ctx = cv.getContext('2d'),
    data = ctx.createImageData(cv.width, cv.height);
  a.forEach((v, i) => {
    data.data[4 * i] = data.data[4 * i + 1] = data.data[4 * i + 2] = v;
    data.data[4 * i + 3] = 255;
  });
  ctx.putImageData(data, 0, 0);
  return `<image x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" style="image-rendering:${sharp ? 'pixelated' : 'auto'}" href="${cv.toDataURL()}"/>`;
}
function rgbBitmap(fn, x, y, w, h = w, n = N, sharp = false) {
  let cv = document.createElement('canvas');
  cv.width = cv.height = n;
  let ctx = cv.getContext('2d'),
    data = ctx.createImageData(n, n);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      let [r, g, b] = fn(i, j),
        k = (i * n + j) * 4;
      data.data[k] = r;
      data.data[k + 1] = g;
      data.data[k + 2] = b;
      data.data[k + 3] = 255;
    }
  ctx.putImageData(data, 0, 0);
  return `<image x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" style="image-rendering:${sharp ? 'pixelated' : 'auto'}" href="${cv.toDataURL()}"/>`;
}
const photo = (title, a, over = '', sharp = false, s = 220) =>
  panel(title, bitmap(a, (260 - s) / 2, 3, s, s, sqrt(a.length), sharp) + over, 260, s + 8);
const tabHtml = (heads, rows, pick = -1, cls = 'calctab') =>
  `<div class="scrolltable"><table class="${cls}"><thead><tr>${heads
    .split('|')
    .map((t) => `<th>${typeof subHtml === 'function' ? subHtml(t) : t}</th>`)
    .join('')}</tr></thead><tbody>${rows
    .map((r, i) => `<tr class="${i === pick ? 'lit' : ''}">${r.map((v) => `<td>${typeof subHtml === 'function' ? subHtml(v) : v}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div>`;
