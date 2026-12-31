'use strict';

// =========================================================================
// 10.1 信息熵与哈夫曼编码（自顶向下标准教材二叉树，严格对齐《第6章》图7-2/7-3）
// =========================================================================
function huffmanExample(step, selected) {
  const leaves = [7, 40, 3, 6, 19, 11, 5, 9].map((w, i) => ({ w, id: i + 1, step: 0 }));
  const queue = leaves.slice(),
    joins = [];
  while (queue.length > 1) {
    queue.sort((a, b) => a.w - b.w);
    const a = queue.shift(),
      b = queue.shift();
    // Matches PPT Fig 7-2/7-3 branch assignment: x1=0100, x2=1, x3=00011, x4=0101, x5=001, x6=011, x7=00010, x8=0000
    const parent = { w: a.w + b.w, children: joins.length === 4 ? [a, b] : [b, a], step: joins.length + 1 };
    joins.push(parent);
    queue.push(parent);
  }
  // Top-down textbook binary tree coordinates (root at top, leaves ordered cleanly in-order at bottom)
  let nextLeaf = 0;
  function visit(node, code, depth) {
    node.code = code;
    node.depth = depth;
    if (node.children) {
      node.children.forEach((c, i) => visit(c, code + i, depth + 1));
      node.x = mean(node.children.map((c) => c.x));
      node.y = 26 + depth * 45;
    } else {
      node.x = 34 + nextLeaf++ * 52;
      node.y = 26 + depth * 45;
    }
  }
  visit(queue[0], '', 0);

  const focus = leaves[selected - 1],
    join = joins[step - 1],
    circled = ['①', '②', '③', '④', '⑤', '⑥', '⑦'];
  let lines = '',
    nodes = '';
  const allNodes = [...leaves, ...joins];

  // Draw only active nodes (all leaves + joins created up to `step`) — zero empty ghost boxes!
  for (const node of allNodes) {
    if (node.step > step) continue;
    const isPath = step === 7 && focus.code.startsWith(node.code);
    const isCurrent = node === join || join.children.includes(node);
    const lit = isPath || isCurrent;
    const stroke = isPath ? blue : isCurrent ? blue : '#94a3b8';
    if (node.children) {
      node.children.forEach((c, i) => {
        const edgePath = step === 7 && focus.code.startsWith(c.code);
        const edgeLit = edgePath || node === join;
        const ec = edgeLit ? blue : '#94a3b8';
        lines +=
          line(node.x, node.y + 12, c.x, c.y - 12, ec, edgeLit ? 2.1 : 1.2) +
          pillTxt((node.x + c.x) / 2 + (i ? 9 : -9), (node.y + c.y) / 2 - 2, i, edgeLit ? blue : gray, 11.5, 'middle', mono);
      });
    }
    const fill = isPath ? pale : node === join ? pale : isCurrent ? lemon : white;
    const col = isPath || node === join ? blue : isCurrent ? amber : ink;
    if (node.id) {
      nodes +=
        box(node.x - 19, node.y - 12, 38, 24, fill, lit ? col : '#94a3b8', lit ? 1.8 : 1.1, 12) +
        txt(node.x, node.y, node.w + '%', col, 11.5, 'middle', mono) +
        txt(node.x, node.y + 21, 'x' + node.id, lit ? col : gray, 12, 'middle', mono, lit ? 'font-weight="700"' : '');
    } else {
      nodes +=
        box(node.x - 20, node.y - 12, 40, 24, fill, stroke, lit ? 1.8 : 1.2, 4) +
        txt(node.x, node.y, node.w + '%', col, 11.5, 'middle', mono) +
        txt(node.x + 25, node.y - 9, circled[node.step - 1], node === join ? blue : gray, 11, 'start');
    }
  }
  const rate = sum(leaves.map((n) => n.w * n.code.length)) / 100;
  const entropy = -sum(leaves.map((n) => n.w * Math.log2(n.w / 100))) / 100;
  return { join, focus, leaves, lines, nodes, rate, entropy };
}

lesson('10-1', '信息熵与哈夫曼编码', {
  stars: 3,
  kind: 'compute',
  calcOpen: true,
  hint: '逐步合并概率最小的两项，建成后点选任意符号读码',
  why: '图像压缩依靠消除编码冗余、像素间冗余与心理视觉冗余；哈夫曼编码通过“高概率配短码、低概率配长码”消除编码冗余。',
  principle: [
    '无损压缩可完全还原原图，有损压缩允许一定失真以换取更高压缩比。衡量统计编码效率的核心指标包括信源信息熵 H、平均码长 R、编码效率 η = H / R 与压缩比 C。',
    '<b>哈夫曼编码构造步骤</b>：统计各符号概率并排序，每次取出概率最小的两个节点相加合并成新节点放回队列，重复 n − 1 次建成二叉树；再对每个分支的左支标 0、右支标 1，从根读到叶子即得码字。',
    '因为所有符号都位于叶节点，没有任何码字是另一码字的前缀（即时码、唯一可译码），解码时无需分隔符。',
  ],
  guide: '按「下一步」观察 ①～⑦ 七次自底向上的合并顺序；第 7 步建成后切换符号编号，沿蓝线从根节点 100% 向下读出该符号的二进制码字。',
  presets: [
    { label: '第 1 次合并', state: { step: 1, id: 2 } },
    { label: '第 4 次合并', state: { step: 4, id: 2 } },
    { label: '读 x₂ 短码（1 位）', state: { step: 7, id: 2 } },
    { label: '读 x₃ 长码（5 位）', state: { step: 7, id: 3 } },
  ],
  controls: [range('step', '合并次数', 1, 7, 1), range('id', '符号编号', 1, 8, 2)],
  disabled: (s, k) => k === 'id' && s.step < 7,
  change: (s, k) => {
    if (k === 'id') s.step = 7;
  },
  play: (s, d) => (s.step = clamp(s.step + d, 1, 7)),
  delay: 1550,
  finished: (s) => s.step === 7,
  params: [
    {
      key: 'step',
      name: '合并次数',
      meaning: '8 个符号共需 7 次合并建成哈夫曼树',
      effect: '每步把当前概率最小的两项合为带编号的新父节点',
      watch: '左图新增蓝框父节点与圆圈序号',
    },
    {
      key: 'id',
      name: '符号编号',
      meaning: '选择课件例题中的信源符号 x₁～x₈',
      effect: '第 7 步建树完成后高亮从根到该叶子的完整读码路径',
      watch: '左图蓝线路径与右表蓝底行',
    },
  ],
  draw(s) {
    const { join, focus, leaves, lines, nodes, rate, entropy } = huffmanExample(s.step, s.id);
    const table = leaves
      .map((n, i) => {
        const y = 44 + 29 * i,
          lit = s.step === 7 ? n === focus : join.children.includes(n);
        return (
          box(6, y - 14, 286, 28, lit ? pale : white, grid) +
          [`x${n.id}`, n.w + '%', s.step === 7 ? n.code : '—', s.step === 7 ? n.code.length : '—']
            .map((v, k) => txt([34, 98, 178, 256][k], y, v, lit ? blue : ink, 14.5, 'middle', mono))
            .join('')
        );
      })
      .join('');
    // Mini bar comparing Fixed 3.00 vs Huffman 2.58 vs Entropy 2.53
    const barY = 276;
    const cmpBar =
      line(8, barY - 12, 290, barY - 12, grid) +
      [
        ['定长码', 3.0, '#94a3b8'],
        ['哈夫曼 R', rate, blue],
        ['信息熵 H', entropy, green],
      ]
        .map(
          ([lbl, val, col], i) =>
            txt(10, barY + i * 19, lbl, gray, 11.5, 'start') +
            box(72, barY + i * 19 - 5, (158 * val) / 3.0, 10, col) +
            txt(290, barY + i * 19, `${fix(val, 2)} bit`, col, 11.5, 'end', mono),
        )
        .join('');
    return (
      row(
        panel('哈夫曼二叉树（圆圈为合并次序 ①～⑦）', lines + nodes, 434, 300),
        panel(
          '各符号概率、码字与码长对比',
          ['符号', '概率', '码字', '位数'].map((v, k) => txt([34, 98, 178, 256][k], 14, v, gray, 13)).join('') + table + cmpBar,
          298,
          330,
        ),
      ) +
      note(
        `第 ${s.step} / 7 次合并`,
        `${join.children[0].w}% + ${join.children[1].w}% = <b>${join.w}%</b>`,
        s.step === 7 ? `x${focus.id} 码字 <b>${focus.code}</b>（${focus.code.length} 位）` : `队列剩余 ${8 - s.step} 项`,
        s.step === 7 ? `平均码长 <b>${rate} bit</b>，效率 <b>${fix((100 * entropy) / rate, 1)}%</b>` : '全部合并后即可从根向下读码',
      )
    );
  },
  narrate(s) {
    const { join, focus, rate, entropy } = huffmanExample(s.step, s.id);
    if (s.step < 7)
      return `第 ${s.step} 步取出当前概率最小的两项 ${join.children[0].w}% 与 ${join.children[1].w}%，合并成节点 ${join.w}% 放回队列（剩余 ${8 - s.step} 项）。`;
    return `从根节点 100% 沿蓝线向下到 x${focus.id}（${focus.w}%）读出码字 <b>${focus.code}</b>（${focus.code.length} 位）。8 个符号的平均码长 R = <b>${rate} 位/符号</b>（定长码需 3 位），信源熵 H ≈ ${fix(entropy, 3)} 位，编码效率 η = H / R ≈ <b>${fix((100 * entropy) / rate, 1)}%</b>。`;
  },
  calcDetail(s) {
    const { leaves, rate, entropy } = huffmanExample(7, s.id);
    return (
      `<div class="calc">平均码长 R = (${leaves.map((n) => n.w + '×' + n.code.length).join(' + ')}) ÷ 100 = <b>${rate} 位/符号</b></div>` +
      `<div class="calc">信息熵 H = −Σ pᵢ log₂ pᵢ ≈ <b>${fix(entropy, 3)}</b>（课件取两位小数 2.53），编码效率 η = H / R ≈ <b>${fix((100 * entropy) / rate, 1)}%</b>，相对 3 位定长码的压缩比 C = 3 / ${rate} ≈ <b>${fix(3 / rate)}</b>。</div>`
    );
  },
  formula: tex`H=-\sum_{i=1}^n p_i\log_2 p_i,\qquad R=\sum_{i=1}^n \beta_i p_i,\qquad \eta=\frac{H}{R},\qquad \xi=(1-\eta)\times 100\%`,
  symbols: 'pᵢ 为符号概率，βᵢ 为第 i 个码字的位数；H 为信息熵，R 为平均编码长度，η 为编码效率，ξ 为冗余度。',
  pitfalls: [
    '合并时同一父节点左右分支的 0、1 标记可以互换，这会改变具体码字但不影响最优平均码长 R；哈夫曼编码需先扫描统计概率再建树编码，符号数极多时构造开销大。',
  ],
});

// =========================================================================
// 10.2 算术编码与区间细分（对齐《第6章》表7-2、图7-3 与 p.50-51 解码步骤）
// =========================================================================
const arithmeticLetters = 'aeiou';
const partitions = [0, 2, 5, 6, 8, 10];
function arithmeticTrace(word) {
  let lo = 0,
    hi = 1,
    scale = 1;
  return Array.from(word, (c) => {
    const k = arithmeticLetters.indexOf(c);
    const cuts = partitions.map((p) => 10 * lo + p * (hi - lo));
    scale *= 10;
    lo = cuts[k];
    hi = cuts[k + 1];
    return { k, ch: c, cuts: cuts.map((x) => x / scale), lo: lo / scale, hi: hi / scale };
  });
}

lesson('10-2', '算术编码与区间细分', {
  stars: 2,
  kind: 'compute',
  calcOpen: true,
  hint: '按步骤读入课件示例序列 e、o、i、u，观察区间逐层放大细分',
  why: '算术编码属于非块码，不给单个符号分配固定码字，而是把整条消息映射到 [0, 1) 内的一个窄实数区间。',
  principle: [
    '先按信源概率把初始区间 [0, 1) 划分为若干子区间（如 a: [0, 0.2)、e: [0.2, 0.5)、i: [0.5, 0.6)、o: [0.6, 0.8)、u: [0.8, 1.0)）。每读入一个符号，就取出该符号对应的子区间作为新的当前区间，并按同样比例继续细分。',
    '全部符号编完后，在最终区间内任取一个数（课件通常取区间下界，如 0.4148）转为二进制即可代表整条序列。解码时反向查找该数落入的子区间并做归一化即可依次还原。',
  ],
  guide: '每一步的蓝色浅梯形把上一行选中子区间放大到等宽，核对左右两端数值如何按概率比例收窄；第 4 步可对照下方解码还原表。',
  presets: [
    { label: '读入 e（第 1 步）', state: { step: 1 } },
    { label: '读入 eo（第 2 步）', state: { step: 2 } },
    { label: '完整序列 eoiu', state: { step: 4 } },
  ],
  controls: [range('step', '已读符号数', 1, 4, 1)],
  play: (s, d) => (s.step = clamp(s.step + d, 1, 4)),
  finished: (s) => s.step === 4,
  delay: 1700,
  params: [
    {
      key: 'step',
      name: '已读符号数',
      meaning: '当前已编码的前缀长度（1～4）',
      effect: '每多读 1 个符号，当前区间按该符号概率缩小',
      watch: '左图放大梯形与右图端点长度',
    },
  ],
  draw(s) {
    const trace = arithmeticTrace('eoiu');
    const ruler =
      partitions
        .map((p) => {
          let rx = 34 + 32 * p;
          return line(rx, 8, rx, 14, gray, 0.9) + txt(rx, 2, p / 10, gray, 10, 'middle', mono);
        })
        .join('') + line(34, 11, 354, 11, grid, 0.9);
    const g =
      ruler +
      trace
        .map(({ k, cuts }, i) => {
          const y = i * 86 + 34,
            active = i < s.step,
            op = active ? '' : ' opacity="0.24"';
          const trap =
            i + 1 < s.step
              ? path(
                  [
                    [34 + 32 * partitions[k], y + 32],
                    [34 + 32 * partitions[k + 1], y + 32],
                    [354, y + 86],
                    [34, y + 86],
                    [34 + 32 * partitions[k], y + 32],
                  ],
                  'none',
                  0,
                  '#dbeafe75',
                ) +
                line(34 + 32 * partitions[k], y + 32, 34, y + 86, blue, 1.1, '4 3') +
                line(34 + 32 * partitions[k + 1], y + 32, 354, y + 86, blue, 1.1, '4 3')
              : '';
          return (
            trap +
            `<g${op}>` +
            txt(12, y + 16, i + 1, active ? blue : gray, 14, 'start', mono) +
            repeat(5, (j) => {
              const x = 34 + 32 * partitions[j],
                w = 32 * (partitions[j + 1] - partitions[j]);
              return (
                box(x, y, w, 32, active && j === k ? blue : white, active && j === k ? blue : grid, active && j === k ? 1.4 : 1) +
                txt(x + w / 2, y + 16, arithmeticLetters[j], active && j === k ? white : ink, 15.5)
              );
            }) +
            (active ? pillTxt(34, y - 10, cuts[0], ink, 12.5, 'start', mono) + pillTxt(354, y - 10, cuts[5], ink, 12.5, 'end', mono) : '') +
            `</g>`
          );
        })
        .join('');
    return row(
      panel('每步放大选中的子区间（比例不变）', g, 384, 348),
      panel(
        '各步区间端点与宽度',
        trace
          .map(({ lo, hi }, i) => {
            const y = 44 + 80 * i,
              on = i < s.step;
            return (
              txt(18, y - 10, 'eoiu'.slice(0, i + 1), on ? blue : '#94a3b8', 16, 'start', mono, on ? 'font-weight="700"' : '') +
              txt(90, y - 10, on ? `[${lo}, ${hi})` : '—', on ? ink : '#94a3b8', 15, 'start', mono) +
              txt(90, y + 14, on ? '区间长度 ' + fix(hi - lo, 5) : '', gray, 13, 'start', mono) +
              line(18, y + 34, 284, y + 34, grid)
            );
          })
          .join(''),
        300,
        348,
      ),
    );
  },
  narrate(s) {
    const { lo, hi, k, cuts } = arithmeticTrace('eoiu')[s.step - 1],
      w = fix(cuts[5] - cuts[0], 5);
    return (
      `第 ${s.step} 步读入 <b>${'eoiu'[s.step - 1]}</b>：原区间左端 ${cuts[0]}、长度 ${w}，新下界 = ${cuts[0]} + ${w}×${partitions[k] / 10} = <b>${lo}</b>，新上界 = ${cuts[0]} + ${w}×${partitions[k + 1] / 10} = <b>${hi}</b>。` +
      (s.step === 4 ? '课件取区间下界 <b>0.4148</b>（二进制 0.0110101000110000）代表整个字符串 eoiu。' : '')
    );
  },
  calcDetail(s) {
    if (s.step < 4) return '<div class="calc">推进到第 4 步（完整序列 eoiu）可查看课件 p.50 的反向解码还原过程。</div>';
    return tabHtml('解码步|当前数值 v|落入子区间|译出符号|归一化更新 (v − L) / 宽度', [
      ['1', '0.4148', '[0.2, 0.5)', '<b>e</b>', '(0.4148 − 0.2) / 0.3 = 0.716'],
      ['2', '0.716', '[0.6, 0.8)', '<b>o</b>', '(0.716 − 0.6) / 0.2 = 0.58'],
      ['3', '0.58', '[0.5, 0.6)', '<b>i</b>', '(0.58 − 0.5) / 0.1 = 0.8'],
      ['4', '0.8', '[0.8, 1.0)', '<b>u</b>', '(0.8 − 0.8) / 0.2 = 0（结束）'],
    ]);
  },
  formula: tex`\mathrm{low}(i+1)=\mathrm{low}(i)+\mathrm{range}(i)\cdot c_k,\qquad \mathrm{high}(i+1)=\mathrm{low}(i)+\mathrm{range}(i)\cdot c_{k+1}`,
  symbols: 'low(i) 与 range(i) 为当前区间下界与宽度，c_k 与 c_{k+1} 为当前符号在 [0, 1) 中的初始概率边界。',
  pitfalls: ['算术编码对误码敏感（一位出错可能导致后续整段译错），且受有限字长精度限制，解码端通常需收到全部比特位并约定序列长度或结束符。'],
});

// =========================================================================
// 10.3 行程编码与 LZW 字典编码（对齐《第6章》表7-3 与 表7-4/7-5/7-6）
// =========================================================================
const rlcRow = [50, 50, 50, 50, 50, 250, 250, 250, 250, 0, 0, 0, 0, 0, 0, 0, 0, 87, 87, 87, 87, 87, 96, 96, 87, 87, 87, 87];
function encodeRlc(arr, lenBits) {
  const maxRun = (1 << lenBits) - 1,
    runs = [];
  let i = 0;
  while (i < arr.length) {
    let val = arr[i],
      start = i;
    while (i < arr.length && arr[i] === val) i++;
    let total = i - start,
      pos = start;
    while (total > 0) {
      let chunk = min(total, maxRun);
      runs.push({ val, len: chunk, start: pos, split: i - start > maxRun });
      pos += chunk;
      total -= chunk;
    }
  }
  const rawBits = arr.length * 8,
    encBits = runs.length * (8 + lenBits);
  return { runs, rawBits, encBits, ratio: rawBits / encBits, pct: (100 * encBits) / rawBits, maxRun };
}

function lzwTrace(str = 'ABBABABAC') {
  const dict = ['A', 'B', 'C'],
    steps = [];
  let p = '',
    pos = 0;
  for (let i = 0; i < str.length; i++) {
    let c = str[i],
      pc = p + c;
    if (dict.includes(pc)) {
      p = pc;
    } else {
      let outCode = dict.indexOf(p);
      let newIdx = dict.length;
      dict.push(pc);
      steps.push({
        p,
        c,
        pc,
        outCode,
        newIdx,
        newEntry: pc,
        pStart: i - p.length,
        pLen: p.length,
        cPos: i,
        dictSnap: dict.slice(),
      });
      p = c;
    }
    pos = i;
  }
  // Emit final prefix
  steps.push({
    p,
    c: '#',
    pc: p,
    outCode: dict.indexOf(p),
    newIdx: -1,
    newEntry: '',
    pStart: str.length - p.length,
    pLen: p.length,
    cPos: -1,
    dictSnap: dict.slice(),
  });
  return { str, steps, codes: steps.map((x) => x.outCode) };
}

// Wrap only between runs so a line break cannot change the encoded pairs.
function compactRlc(rlc) {
  const rows = [
    [0, 9],
    [9, 17],
    [17, 28],
  ];
  const cw = 26;
  const blocks = rows
    .map(([start, end], i) => {
      const x0 = (308 - (end - start) * cw) / 2,
        y = 36 + i * 87;
      const pixels = rlcRow
        .slice(start, end)
        .map(
          (v, j) =>
            box(x0 + j * cw, y, cw, 26, `rgb(${v},${v},${v})`, '#94a3b8') +
            txt(x0 + (j + 0.5) * cw, y + 13, v, v < 110 ? white : ink, 13, 'middle', mono),
        )
        .join('');
      const runs = rlc.runs
        .filter((r) => r.start >= start && r.start < end)
        .map((r) => {
          const x = x0 + (r.start - start) * cw,
            width = r.len * cw,
            col = r.split ? amber : blue;
          return (
            path(
              [
                [x + 2, y + 30],
                [x + 2, y + 37],
                [x + width - 2, y + 37],
                [x + width - 2, y + 30],
              ],
              col,
              1.5,
            ) + txt(x + width / 2, y + 49, `(${r.val},${r.len})`, col, 13, 'middle', mono)
          );
        })
        .join('');
      return txt(154, y - 11, `第 ${start + 1}～${end} 个像素`, gray, 13) + pixels + runs;
    })
    .join('');
  const bars = [
    ['原始', rlc.rawBits],
    ['行程编码', rlc.encBits],
  ]
    .map(
      ([name, bits], i) =>
        txt(6, 283 + 25 * i, name, ink, 13, 'start') +
        box(68, 277 + 25 * i, (158 * bits) / rlc.rawBits, 12, i ? blue : '#aabbd0') +
        txt(301, 283 + 25 * i, `${bits} bit`, ink, 14, 'end', mono),
    )
    .join('');
  return svg(308, 326, blocks + bars, '同一行 28 个像素，按原顺序分三段显示');
}

lesson('10-3', '行程编码与 LZW 字典编码', {
  stars: 2,
  kind: 'compute',
  hideDisabled: true,
  calcOpen: true,
  hint: '切换行程编码与 LZW 字典编码，逐步查看课件算例',
  why: '同一行里有 8 个连续的 0，可以只记一次灰度值，再记下重复次数。如果重复出现的是一串不同的字符，就可以给整串字符编个号。',
  principle: [
    '<b>行程编码（游程编码）</b>把连续出现的相同灰度记录为「(灰度值, 行程长度)」数对，特别适合大片平坦区域或二值图像。若行程长度用固定 k 位二进制表示，超过 2ᵏ − 1 的长段需拆分为多对。',
    '<b>LZW 编码</b>基于动态字典与贪婪最长前缀匹配：初始字典仅含单字符，扫描数据流时若「当前前缀 P + 下个字符 C」已在字典中则继续扩展 P；否则输出 P 的索引，并把 P + C 加入字典供后续复用（常用于 GIF、TIFF 等格式）。',
  ],
  guide:
    '看第 10～17 个像素。同样是 8 个 0，长度字段由 3 位改成 4 位，为什么总位数反而减少了？切到 LZW，按“下一步”看刚存入字典的条目何时第一次派上用场。',
  presets: [
    { label: 'RLC · 3 位行程（拆 7+1）', state: { view: '行程编码 (RLC)', lenBits: '3', step: 1 } },
    { label: 'RLC · 4 位行程', state: { view: '行程编码 (RLC)', lenBits: '4', step: 1 } },
    { label: 'LZW · 第 1 步（插 AB）', state: { view: 'LZW 字典编码', step: 1 } },
    { label: 'LZW · 第 5 步（输出 6）', state: { view: 'LZW 字典编码', step: 5 } },
    { label: 'LZW · 编码完成', state: { view: 'LZW 字典编码', step: 6 } },
  ],
  controls: [
    choice('view', '编码方法', '行程编码 (RLC)|LZW 字典编码'),
    choice('lenBits', '行程长度位数', '3|4'),
    range('step', 'LZW 编码步数', 1, 6, 1),
  ],
  disabled: (s, k) => (s.view === '行程编码 (RLC)' ? k === 'step' : k === 'lenBits'),
  play: (s, d) => {
    if (s.view === 'LZW 字典编码') s.step = clamp(s.step + d, 1, 6);
  },
  canPlay: (s) => s.view === 'LZW 字典编码',
  finished: (s) => s.view === 'LZW 字典编码' && s.step === 6,
  delay: 1650,
  params: [
    {
      key: 'view',
      name: '编码方法',
      meaning: '切换 LZW 动态字典编码或一维行程编码',
      effect: '分别演示课件表 7-5 与表 7-3 例题',
      watch: '整个画布与下表',
    },
    {
      key: 'lenBits',
      name: '行程长度位数',
      meaning: '表示连续像素个数所用的二进制位数',
      effect: '3 位最大记 7（需把 8 个 0 拆成 7+1），4 位最大记 15',
      watch: '0 值段分组括号与总比特数',
    },
    {
      key: 'step',
      name: 'LZW 步数',
      meaning: '逐次触发输出索引与扩充字典的步骤编号',
      effect: '观察前缀 P 变长后如何用单个索引替代多字符',
      watch: '左图输入指针与右图新增字典行',
    },
  ],
  draw(s) {
    if (s.view === '行程编码 (RLC)') {
      const rlc = encodeRlc(rlcRow, +s.lenBits);
      rt(s).rlc = rlc;
      const cw = 26,
        x0 = 26;
      const pixels = rlcRow
        .map((v, i) => {
          const x = x0 + i * cw,
            dark = v < 110;
          return box(x, 22, cw, 34, `rgb(${v},${v},${v})`, '#94a3b8', 0.9) + txt(x + cw / 2, 39, v, dark ? white : ink, 9.5, 'middle', mono);
        })
        .join('');
      const brackets = rlc.runs
        .map((r) => {
          const ax = x0 + r.start * cw + 3,
            bx = x0 + (r.start + r.len) * cw - 3,
            mx = (ax + bx) / 2,
            col = r.split ? amber : blue;
          return (
            path(
              [
                [ax, 62],
                [ax, 72],
                [bx, 72],
                [bx, 62],
              ],
              col,
              1.6,
            ) +
            line(mx, 72, mx, 82, col, 1.3) +
            tagPill(mx, 95, `(${r.val}, ${r.len})`, col, r.split ? lemon : pale, col, 10.5, 'middle', mono)
          );
        })
        .join('');
      const bar =
        txt(26, 134, '原始 8 位编码', gray, 12, 'start') +
        box(126, 126, 520, 16, '#cbd5e1', '#94a3b8', 0.9) +
        txt(656, 134, `${rlc.rawBits} bit (28×8)`, ink, 12, 'start', mono) +
        txt(26, 162, `RLC (${s.lenBits} 位长)`, blue, 12, 'start') +
        box(126, 154, (520 * rlc.encBits) / rlc.rawBits, 16, pale, blue, 1.3) +
        txt(
          126 + (520 * rlc.encBits) / rlc.rawBits + 10,
          162,
          `${rlc.encBits} bit (${rlc.runs.length}×${8 + +s.lenBits})`,
          blue,
          12,
          'start',
          mono,
        );
      return (
        (isNarrowScreen()
          ? compactRlc(rlc)
          : svg(
              780,
              186,
              txt(390, 10, '一维像素行（28 像素）与行程分组', ink, 13, 'middle', sans, 'font-weight="600"') + pixels + brackets + bar,
              '一维行程编码示意',
            )) +
        note(
          `共输出 <b>${rlc.runs.length} 对</b>（每段最多 ${rlc.maxRun} 个像素）`,
          `编码后 <b>${rlc.encBits} bit</b> / 原始 ${rlc.rawBits} bit`,
          `占原数据 <b>${fix(rlc.pct, 3)}%</b>（压缩比 ${fix(rlc.ratio, 2)} : 1）`,
        )
      );
    }

    const lzw = lzwTrace('ABBABABAC'),
      cur = lzw.steps[s.step - 1],
      emitted = lzw.steps.slice(0, s.step).map((x) => x.outCode);
    rt(s).lzw = { lzw, cur, emitted };

    // Left panel: input string + current P / C + decision + output codes
    const strBoxes = Array.from(lzw.str, (ch, i) => {
      const x = 18 + i * 38,
        inP = i >= cur.pStart && i < cur.pStart + cur.pLen,
        isC = i === cur.cPos,
        done = i < cur.pStart;
      return (
        box(x, 26, 36, 36, inP ? pale : isC ? lemon : done ? '#f8fafc' : white, inP ? blue : isC ? amber : grid, inP || isC ? 1.8 : 1, 3) +
        txt(x + 18, 44, ch, inP ? blue : isC ? amber : done ? '#94a3b8' : ink, 17, 'middle', mono, 'font-weight="700"') +
        txt(x + 18, 14, i, gray, 10, 'middle', mono)
      );
    }).join('');
    const pMid = 18 + (cur.pStart + cur.pLen / 2) * 38;
    const pcInfo =
      cur.c === '#'
        ? txt(190, 86, `扫描结束，输出末尾前缀 P = "${cur.p}" → 编码 ${cur.outCode}`, blue, 13, 'middle', sans, 'font-weight="600"')
        : txt(190, 84, `当前前缀 P = "${cur.p}"（蓝）　下个字符 C = "${cur.c}"（黄）`, ink, 12.5) +
          box(24, 102, 332, 58, '#f8fafc', '#cbd5e1', 1, 4) +
          txt(190, 120, `P + C = "${cur.pc}" 不在当前字典中`, amber, 13, 'middle', sans, 'font-weight="600"') +
          txt(190, 143, `① 输出 P 的索引 ${cur.outCode}　② 字典新增 ${cur.newIdx}: "${cur.newEntry}"`, blue, 12.5, 'middle', mono);
    const outStrip =
      txt(24, 186, '已输出码流：', gray, 12.5, 'start') +
      emitted
        .map((code, i) => {
          const x = 104 + i * 40,
            isNew = i === emitted.length - 1;
          return (
            box(x, 171, 32, 30, isNew ? pale : white, isNew ? blue : grid, isNew ? 1.8 : 1, 4) +
            txt(x + 16, 186, code, isNew ? blue : ink, 15, 'middle', mono, 'font-weight="700"')
          );
        })
        .join('') +
      txt(190, 224, `字符串 "ABBABABAC" 编码中（共 6 步）`, gray, 11.5);

    // Right panel: dynamic dictionary table (0..7)
    const dictRows = cur.dictSnap
      .map((entry, idx) => {
        const y = 36 + idx * 25,
          isNew = idx === cur.newIdx,
          isOut = idx === cur.outCode;
        return (
          box(18, y - 12, 264, 24, isNew ? lemon : isOut ? pale : white, isNew ? amber : isOut ? blue : grid, isNew || isOut ? 1.4 : 0.9) +
          txt(66, y, idx, isNew ? amber : isOut ? blue : ink, 13.5, 'middle', mono, isNew || isOut ? 'font-weight="700"' : '') +
          txt(154, y, entry, isNew ? amber : isOut ? blue : ink, 13.5, 'middle', mono, isNew || isOut ? 'font-weight="700"' : '') +
          txt(242, y, idx < 3 ? '初始' : isNew ? '本步新增' : '动态', isNew ? amber : gray, 11)
        );
      })
      .join('');

    return (
      row(
        panel(`贪婪匹配 · 第 ${s.step} / 6 步`, strBoxes + pcInfo + outStrip, 380, 244),
        panel(
          '动态生成的 LZW 字典',
          ['索引', '条目', '来源'].map((t, k) => txt([66, 154, 242][k], 12, t, gray, 12)).join('') + dictRows,
          300,
          244,
        ),
      ) +
      note(
        `当前前缀 P = <b>"${cur.p}"</b>，下个字符 C = <b>"${cur.c}"</b>`,
        `输出索引 <b>${cur.outCode}</b>`,
        cur.newIdx >= 0 ? `写入字典 <b>${cur.newIdx} : ${cur.newEntry}</b>` : '字典不再扩充，编码结束',
        `输出码流 <b>${emitted.join('')}</b>`,
      )
    );
  },
  narrate(s) {
    if (s.view === '行程编码 (RLC)') {
      const rlc = rt(s).rlc;
      return `28 个 8 位像素原始占 ${rlc.rawBits} bit。采用 ${s.lenBits} 位记录行程长度时，单段最长可记 ${rlc.maxRun}${rlc.maxRun < 8 ? '，因此连续 8 个 0 被拆成 (0, 7) 与 (0, 1) 两对' : '，8 个连续 0 可直接记为 (0, 8)'}。共输出 ${rlc.runs.length} 对、合计 <b>${rlc.encBits} bit</b>（占原数据 ${fix(rlc.pct, 3)}%）。`;
    }
    const { cur, emitted } = rt(s).lzw;
    if (cur.c === '#')
      return `数据流已读完，输出最后一个前缀 "${cur.p}" 对应的索引 <b>${cur.outCode}</b>。最终 LZW 编码结果为 <b>${emitted.join('')}</b>（9 个字符变为 6 个索引，实际位数还取决于索引的编码方式）。`;
    return `尝试把当前前缀 "${cur.p}" 与下个字符 "${cur.c}" 拼成 "${cur.pc}"：字典中尚无该串，于是输出 "${cur.p}" 的索引 <b>${cur.outCode}</b>，将 "${cur.newEntry}" 写入索引 <b>${cur.newIdx}</b>，并以 "${cur.c}" 作为新的前缀继续扫描。`;
  },
  calcDetail(s) {
    if (s.view === '行程编码 (RLC)') {
      const rlc = rt(s).rlc;
      return tabHtml(
        '序号|灰度值|行程长度|输出偶对|备注',
        rlc.runs.map((r, i) => [
          i + 1,
          r.val,
          r.len,
          `(${r.val}, ${r.len})`,
          r.split ? `超出 ${s.lenBits} 位上限 ${rlc.maxRun} 拆分` : '直接记录',
        ]),
      );
    }
    const { lzw } = rt(s).lzw;
    return tabHtml(
      '步|当前前缀 P|下个字符 C|输出编码|扩展索引|扩展条目',
      lzw.steps.map((st, i) => [i + 1, st.p, st.c, `<b>${st.outCode}</b>`, st.newIdx >= 0 ? st.newIdx : '—', st.newEntry || '—']),
      s.step - 1,
    );
  },
  formula: tex`\text{RLC}:\ (x_1,\dots,x_N)\to(g_1,l_1),\dots,(g_k,l_k),\qquad \text{LZW}:\ P+C\notin D\Rightarrow\text{输出 }D[P],\ \text{添加 }P+C`,
  symbols: 'gᵢ、lᵢ 为第 i 段相同灰度的灰度值与连续长度；P 为当前最长已匹配前缀，C 为下一个输入字符，D 为动态字典。',
  pitfalls: [
    '一维行程编码只利用同一行内的相关性，二维行程编码还可进一步利用行间相关性；LZW 解码端只需与编码端使用相同初始字典即可边解码边重建出完整字典，无需随文件传输整张扩展字典。',
  ],
});

// =========================================================================
// 10.4 预测编码与重建（升级为《第6章》图7-6/7-7 标准编解码反馈环框图）
// =========================================================================
function predictRow(q) {
  const original = [154, 159, 151, 149, 139, 121, 112, 109, 129],
    restored = original.slice(0, 2);
  return original.slice(2).map((v, i) => {
    const a = restored[i],
      b = restored[i + 1],
      pred = floor((a + b) / 2);
    const residual = v - pred,
      sent = round(residual / q) * q;
    const value = pred + sent;
    restored.push(value);
    return { a, b, pred, v, residual, sent, value };
  });
}

lesson('10-4', '预测编码与重建', {
  stars: 3,
  kind: 'compute',
  calcOpen: true,
  hint: '切换无损与有损步长，观察反馈环中重建值如何参与下一步预测',
  why: '相邻像素灰度往往相近，预测编码只对“实际值与预测值之差（预测误差）”编码，以更小动态范围消除像素间冗余。',
  principle: [
    '<b>无损预测编码</b>不量化预测误差 e_n = f_n − f̂_n，直接送入变长符号编码器；解码端用相同预测器求出 f̂_n 并加回 e_n，可无失真还原原像素。',
    "<b>有损预测编码</b>在误差路径中加入量化器以进一步消除心理视觉冗余，量化后的误差 e'_n 不可逆。为保证编码端与解码端算出的预测值完全一致、防止误差累积漂移，编码端必须把预测器放入<b>反馈环</b>，使用重建值 f'_n = f̂_n + e'_n 来预测下一个像素。",
  ],
  guide:
    '先用步长 1 逐像素核对课件二阶线性预测例题；再把量化步长调到 8，观察右图黄色量化器开启后，第 4 个像素为何改用重建值 148 而非原始值 151。',
  presets: [
    { label: '无损预测 (q=1)', state: { step: 1, q: '1' } },
    { label: '有损反馈环 (q=8)', state: { step: 2, q: '8' } },
    { label: '粗量化 (q=16)', state: { step: 4, q: '16' } },
  ],
  controls: [range('step', '预测步数', 1, 7, 1), choice('q', '量化步长 q', '1|4|8|16')],
  play: (s, d) => (s.step = clamp(s.step + d, 1, 7)),
  finished: (s) => s.step === 7,
  delay: 1600,
  params: [
    {
      key: 'step',
      name: '预测步数',
      meaning: '从第 3 个像素开始的编码步号（前 2 个为初始值）',
      effect: '每步用前两项重建值平均取整预测当前像素',
      watch: '左图蓝色源格与右图框图连线数值',
    },
    {
      key: 'q',
      name: '量化步长 q',
      meaning: 'q = 1 为无损预测；q > 1 对残差做粗量化',
      effect: '步长越大压缩率越高，但重建误差随之增大',
      watch: '右图量化器与重建行偏差',
    },
  ],
  draw(s) {
    const rows = predictRow(+s.q),
      i = s.step - 1,
      r = rows[i],
      lossy = +s.q > 1;
    const cells = (a, y, source) =>
      a
        .map((v, j) => {
          const used = source && (j === i || j === i + 1),
            focus = j === i + 2;
          return (
            box(7 + 40 * j, y, 40, 38, used ? pale : focus ? lemon : white, used ? blue : grid) +
            txt(27 + 40 * j, y + 19, v, used ? blue : ink, 15.5, 'middle', mono)
          );
        })
        .join('');
    const left =
      txt(7, 21, '原始灰度 f', ink, 14.5, 'start') +
      cells([154, 159, ...rows.map((x) => x.v)], 37, false) +
      txt(7, 108, "重建灰度 f'（供预测器使用）", ink, 14.5, 'start') +
      cells([154, 159, ...rows.map((x, j) => (j <= i ? x.value : '·'))], 126, true) +
      path(
        [
          [27 + 40 * i, 164],
          [27 + 40 * i, 180],
          [67 + 40 * i, 180],
          [67 + 40 * i, 164],
        ],
        blue,
      ) +
      arrow(47 + 40 * i, 180, 47 + 40 * i, 201, blue) +
      txt(187, 226, `f̂ = ⌊(${r.a} + ${r.b}) / 2⌋ = ${r.pred}`, blue, 17, 'middle', mono);

    // Textbook Encoder Feedback-Loop Block Diagram (PPT Fig 7-6 / 7-7)
    const diag =
      // Top main path: f_n -> Σ1 -> e_n -> [Q] -> e'_n -> 码流
      txt(26, 46, `f=${r.v}`, ink, 13, 'middle', mono) +
      arrow(50, 46, 82, 46, ink, 1.4, 5) +
      dotAt(96, 46, 14, white, ink, 1.5) +
      txt(96, 46, 'Σ', ink, 15) +
      txt(77, 34, '+', gray, 11) +
      txt(108, 66, '−', red, 12) +
      arrow(110, 46, 154, 46, ink, 1.4, 5) +
      txt(132, 32, `e=${r.residual}`, ink, 11.5, 'middle', mono) +
      // Quantizer box
      box(156, 26, 76, 40, lossy ? lemon : '#f8fafc', lossy ? amber : '#cbd5e1', lossy ? 1.6 : 1.1, 4) +
      txt(194, 40, lossy ? `量化 Q=${s.q}` : '无量化', lossy ? amber : gray, 11.5, 'middle', sans, 'font-weight="600"') +
      txt(194, 56, lossy ? `→ ${r.sent}` : '直通', lossy ? amber : gray, 10.5, 'middle', mono) +
      arrow(232, 46, 294, 46, blue, 1.5, 5) +
      txt(262, 32, `e'=${r.sent}`, blue, 11.5, 'middle', mono) +
      txt(314, 46, '码流', blue, 12.5, 'middle', sans, 'font-weight="600"') +
      // Branch down to feedback junction Σ2
      dotAt(262, 46, 3.2, blue) +
      arrow(262, 46, 262, 122, blue, 1.4, 5) +
      dotAt(262, 136, 14, pale, blue, 1.5) +
      txt(262, 136, 'Σ', blue, 15) +
      txt(274, 118, '+', blue, 11) +
      txt(242, 150, '+', blue, 11) +
      // Predictor box in feedback loop
      arrow(248, 136, 210, 136, blue, 1.4, 5) +
      txt(229, 119, `f'=${r.value}`, blue, 11.5, 'middle', mono) +
      box(126, 116, 82, 40, pale, blue, 1.4, 4) +
      txt(167, 130, '预测器', blue, 12, 'middle', sans, 'font-weight="600"') +
      txt(167, 146, '二阶均值', gray, 10.5) +
      // Predictor output splits UP to Σ1 (-) and RIGHT-DOWN-UP to Σ2 (+)
      path(
        [
          [126, 136],
          [96, 136],
          [96, 62],
        ],
        blue,
        1.4,
      ) +
      arrow(96, 68, 96, 60, blue, 1.4, 5) +
      txt(66, 98, `f̂=${r.pred}`, blue, 12, 'middle', mono) +
      dotAt(96, 136, 3.2, blue) +
      path(
        [
          [96, 136],
          [96, 186],
          [262, 186],
          [262, 152],
        ],
        blue,
        1.2,
        'none',
        '4 3',
      ) +
      arrow(262, 158, 262, 150, blue, 1.2, 5) +
      txt(179, 200, `反馈环重建：f' = f̂ + e' = ${r.pred} + (${r.sent}) = ${r.value}`, blue, 11.5, 'middle', mono) +
      txt(179, 226, lossy ? "编码与解码共用重建值 f'，避免漂移" : "无损模式 f' = f，精确还原原像素", gray, 11.5);

    return row(
      panel('第 ' + (i + 3) + ' 个像素的预测', left, 374, 250),
      panel(lossy ? '有损预测编码器（含反馈环）' : '无损预测编码器', diag, 344, 250),
    );
  },
  narrate(s) {
    const r = predictRow(+s.q)[s.step - 1];
    return `前两个重建值 ${r.a} 与 ${r.b} 算出预测值 f̂ = ${r.pred}，与原灰度 ${r.v} 相减得残差 e = <b>${r.residual}</b>。${s.q === '1' ? '无损模式下残差原样送出，解码还原为 ' + r.value + '，零误差。' : '按步长 ' + s.q + ' 量化残差得 ' + r.sent + "，反馈环内重建值 f' = " + r.pred + ' + (' + r.sent + ') = <b>' + r.value + '</b>（偏差 ' + abs(r.value - r.v) + ' 级），供下一步预测使用。'}`;
  },
  calcDetail: (s) =>
    tabHtml(
      "像素序号|原灰度 f|预测值 f̂|残差 e|量化后 e'|重建值 f'",
      predictRow(+s.q).map((r, i) => [i + 3, r.v, r.pred, r.residual, r.sent, r.value]),
      s.step - 1,
    ),
  formula: tex`e_n=f_n-\hat f_n,\qquad \hat f_n=\left\lfloor\sum_{i=1}^m a_i f'_{n-i}\right\rfloor,\qquad f'_n=\hat f_n+Q(e_n)`,
  symbols: "f_n 为原灰度，f̂_n 为预测值，e_n 为预测误差，Q 表示量化，f'_n 为反馈环重建灰度。",
  pitfalls: [
    "有损预测编码中，预测器必须以重建值 f' 而非原始值 f 为输入，因为解码端只能看到重建值，若两端输入不一致就会产生逐像素累积的漂移误差。",
  ],
});

// =========================================================================
// 10.5 变换编码与 JPEG 量化（对齐《第6章》§7.4-7.5：正交变换、JPEG 框图与量化表）
// =========================================================================
const basis8 = raster((k, x) => (k === 0 ? 1 / sqrt(8) : 0.5) * cos(((2 * x + 1) * k * PI) / 16), 8);
const jpegLumaQ = [
  16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37,
  56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99,
];

function transformBlock(block, q) {
  const stepAt = typeof q === 'number' ? () => q : (i) => q[i];
  const coeff = raster((u, v) => sum(block.map((z, i) => (z - 128) * basis8[u * 8 + floor(i / 8)] * basis8[v * 8 + (i % 8)])), 8);
  const codes = coeff.map((x, i) => round(x / stepAt(i)));
  const restored = raster(
    (x, y) => clamp(round(128 + sum(codes.map((z, i) => stepAt(i) * z * basis8[floor(i / 8) * 8 + x] * basis8[(i % 8) * 8 + y])))),
    8,
  );
  return { coeff, codes, restored };
}

function jpegOverviewSvg() {
  const nodes = [
    { title: '8×8 分块与减 128', sub: '灰度平移到 −128～127', click: false },
    { title: '二维 FDCT', sub: '去相关与能量集中', click: false },
    { title: '量化器（有损）', sub: '不可逆，大量高频归零', tint: lemon, stroke: amber, click: false },
    { title: '变长编码', sub: 'Z 字扫描与熵编码', click: false },
    { title: '反量化与 IDCT', sub: '重建近似图像', tint: mint, stroke: green, click: false },
  ];
  return pipelineSvg(nodes, '', 'JPEG 变换编码基本系统框图');
}

lesson('10-5', '变换编码与 JPEG 量化', {
  stars: 3,
  kind: 'compute',
  shared: true,
  ovHint: '正交变换本身不压缩数据，真正的有损压缩发生在量化步骤',
  why: '同样是 8 × 8 的小块，平坦的天空和清晰的轮廓需要保留多少细节？DCT 把小块分解成 64 种明暗图案，每个系数表示对应图案在原块中占多大分量。',
  principle: [
    '<b>离散余弦变换（DCT）</b>用一组固定的余弦基函数表示图像。相邻像素的灰度往往很接近，因此大部分能量常集中在少数低频系数上。对这类图像，DCT 的能量集中效果接近 K-L 变换，计算也更方便。',
    'JPEG 基本系统先将图像划为 8 × 8 子块并减去 128，经二维 FDCT 得到 64 个变换系数（左上角 (0, 0) 为直流系数，越往右下频率越高），再逐项除以量化步长取整。解码端执行逆过程（反量化 → IDCT → 合并），因量化取整不可逆而产生一定失真，常用 RMSE 与峰值信噪比 PSNR 客观衡量。',
  ],
  overview: jpegOverviewSvg,
  guide:
    '先选“均匀细量化”，依次点矩阵里的 (1, 0) 和 (0, 1)，看条纹转向。保持取样块不变，再切换到 JPEG 亮度量化表，比较哪些系数变成了 0，重建块丢掉了哪些细节。',
  presets: [
    { label: '均匀细量化 (q=4)', state: { qmode: '均匀步长', q: 4, scale: 1 } },
    { label: '均匀粗量化 (q=80)', state: { qmode: '均匀步长', q: 80, scale: 1 } },
    { label: 'JPEG 标准量化表', state: { qmode: 'JPEG 亮度量化表', q: 16, scale: 1 } },
    { label: 'JPEG 强压缩 (×3)', state: { qmode: 'JPEG 亮度量化表', q: 16, scale: 3 } },
  ],
  controls: [
    choice('qmode', '量化方式', '均匀步长|JPEG 亮度量化表'),
    range('scale', 'JPEG 量化倍率', 0.5, 4, 1, 0.5, '×'),
    range('q', '均匀量化步长', 1, 128, 4),
    range('u', '行频率 u', 0, 7, 0),
    range('v', '列频率 v', 0, 7, 1),
  ],
  hideDisabled: true,
  disabled: (s, k) => (s.qmode === '均匀步长' ? k === 'scale' : k === 'q'),
  init: { x: 5, y: 7 },
  hit: {
    block: (s, x, y) => {
      s.x = min(15, floor(y * 16));
      s.y = min(15, floor(x * 16));
    },
    coefficient: (s, x, y) => {
      s.u = min(7, floor(y * 8));
      s.v = min(7, floor(x * 8));
    },
  },
  params: [
    {
      key: 'qmode',
      name: '量化方式',
      meaning: '对比全块同一步长与 JPEG 按视觉敏感度设计的亮度量化表',
      effect: 'JPEG 量化表对低频步长小、对人眼不敏感的高频步长大',
      watch: '中图零系数分布与 PSNR',
    },
    {
      key: 'scale',
      name: 'JPEG 量化倍率',
      meaning: '缩放标准 JPEG 亮度量化表的倍率',
      effect: '提高倍率会增大量化步长，更多小系数可能变为 0，细节容易丢失',
      watch: '零系数个数与重建块',
    },
    {
      key: 'q',
      name: '均匀量化步长',
      meaning: '均匀量化模式下所有 64 个系数共用的除数',
      effect: '绝对值小于半个步长的系数直接归零',
      watch: '中图矩阵与重建误差',
    },
    {
      key: 'u',
      name: '行频率 u',
      meaning: '竖直方向余弦基波频率编号（0～7）',
      effect: '沿上下方向变化加快。v = 0 时，水平条纹变密',
      watch: '右下角 8×8 余弦基波图',
    },
    {
      key: 'v',
      name: '列频率 v',
      meaning: '水平方向余弦基波频率编号（0～7）',
      effect: '沿左右方向变化加快。u = 0 时，竖直条纹变密',
      watch: '右下角 8×8 余弦基波图',
    },
  ],
  draw(s) {
    const a = getImage(),
      block = raster((x, y) => a[idx(s.x * 8 + x, s.y * 8 + y)], 8),
      qTable = s.qmode === '均匀步长' ? Array(64).fill(s.q) : jpegLumaQ.map((v) => max(1, round(v * s.scale))),
      result = transformBlock(block, qTable),
      { coeff, codes, restored } = result,
      j = s.u * 8 + s.v,
      err = mse(block, restored),
      rmse = sqrt(err),
      psnr = err ? 10 * Math.log10(255 ** 2 / err) : Infinity;
    rt(s).block = { ...result, qTable, err, rmse, psnr, j };

    // 8x8 DCT cosine basis pattern for selected (u, v)
    const basisImg = raster((x, y) => {
      let val = basis8[s.u * 8 + x] * basis8[s.v * 8 + y];
      return clamp(round(128 + val * 440));
    }, 8);

    const cells = codes
      .map((v, i) => {
        let x = 4 + (i % 8) * 39,
          y = 4 + floor(i / 8) * 36;
        return (
          box(x, y, 39, 36, i === j ? lemon : v ? pale : white, i === j ? amber : grid) +
          txt(x + 19.5, y + 18, v, v ? blue : gray, String(v).length > 4 ? 12 : 14, 'middle', mono)
        );
      })
      .join('');
    return (
      row(
        photo(
          '输入与 8×8 取样块（点击选块）',
          a,
          box(20 + s.y * 13.75, 3 + s.x * 13.75, 13.75, 13.75, 'none', white, 4) +
            box(20 + s.y * 13.75, 3 + s.x * 13.75, 13.75, 13.75, 'none', blue, 2) +
            zone('block', 20, 3, 220, 220),
        ),
        panel('量化后 DCT 系数 · 点击选 (u, v)', cells + zone('coefficient', 4, 4, 312, 288), 320, 296),
        panel(
          '原块 · 重建块 · 选中基波',
          bitmap(block, 24, 6, 92, 92, 8, true) +
            box(24, 6, 92, 92, 'none', '#94a3b8', 0.9) +
            txt(70, 112, '原始 8×8 块', ink, 12.5) +
            bitmap(restored, 134, 6, 92, 92, 8, true) +
            box(134, 6, 92, 92, 'none', '#94a3b8', 0.9) +
            txt(180, 112, '反变换重建块', ink, 12.5) +
            bitmap(basisImg, 79, 140, 92, 92, 8, true) +
            box(79, 140, 92, 92, 'none', amber, 1.4) +
            txt(125, 246, `DCT 余弦基波 (${s.u}, ${s.v})`, amber, 12.5) +
            txt(125, 268, `量化步长 Q = ${qTable[j]}`, gray, 11.5, 'middle', mono),
          250,
          296,
        ),
      ) +
      note(
        `(${s.u}, ${s.v})　${fix(coeff[j])} ÷ ${qTable[j]} → 取整 <b>${codes[j]}</b> → 乘回 ${qTable[j]} 得 <b>${codes[j] * qTable[j]}</b>`,
        `零系数 <b>${codes.filter((v) => !v).length} / 64</b>`,
        `均方根误差 RMSE = ${fix(rmse, 2)}`,
        `峰值信噪比 PSNR = <b>${Number.isFinite(psnr) ? fix(psnr, 2) + ' dB' : '∞'}</b>`,
      )
    );
  },
  narrate(s) {
    const { j, coeff, codes, qTable } = rt(s).block,
      step = qTable[j];
    const wave =
      !s.u && !s.v
        ? '这是直流分量，图案灰度均匀，系数反映该块减去 128 后的平均亮度。'
        : !s.v
          ? '灰度只沿上下方向变化，所以看到水平条纹。'
          : !s.u
            ? '灰度只沿左右方向变化，所以看到竖直条纹。'
            : '两个方向的灰度都在变化，形成交错的明暗块。';
    const rule =
      s.qmode === '均匀步长' ? `64 个位置的步长都是 ${step}。` : `亮度量化表给不同位置指定不同步长，高频区的步长通常较大。这里 Q = ${step}。`;
    const diff = abs(coeff[j] - codes[j] * step);
    return (
      wave +
      rule +
      (codes[j] === 0 && abs(coeff[j]) < step / 2
        ? `当前系数的绝对值 ${fix(abs(coeff[j]), 3)} 小于半个步长 ${step / 2}，取整后为 0，重建时这一项没有贡献。`
        : `反量化只能恢复步长的整数倍。这个系数的绝对误差为 <b>${fix(diff, 3)}</b>。`)
    );
  },
  formula: tex`\mathrm{RMSE}=\sqrt{\frac{1}{MN}\sum_{x,y}(f-\tilde f)^2},\qquad \mathrm{PSNR}=10\log_{10}\frac{255^2}{\mathrm{MSE}}`,
  symbols: 'f 与 f̃ 分别为原始块与重建块（8 位灰度峰值 255）；一般认为 PSNR > 30 dB 时视觉质量可接受（视图像内容而定）。',
  pitfalls: [
    '正交变换本身是可逆的一一映射，并不直接减少数据量；用系数除以量化步长再取整时，余下的精度会丢失。这里演示单个亮度块的变换和重建，零系数数量不能直接换算成 JPEG 文件大小。',
    '在常见正交变换中，能量集中能力由弱到强依次为 DWHT/HT → DFT → ST → DCT → K-L，其中 DCT 兼顾接近最优的能量集中与快速算法。',
  ],
});
