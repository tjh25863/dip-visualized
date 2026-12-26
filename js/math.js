'use strict';
// Arrays are row-major. Image coordinates (x, y) follow course convention: x down (row), y right (col).
const N = 128,
  PI = Math.PI,
  TAU = 2 * PI,
  { sin, cos, exp, sqrt, abs, round, floor, hypot, min, max } = Math;
const seq = (n, f = (i) => i) => Array.from({ length: n }, (_, i) => f(i)),
  sum = (a) => a.reduce((s, x) => s + x, 0),
  mean = (a) => sum(a) / a.length,
  clamp = (x, l = 0, h = 255) => min(h, max(l, x)),
  fix = (x, d = 2) => Number(x.toFixed(d)),
  idx = (x, y, n = N) => clamp(x, 0, n - 1) * n + clamp(y, 0, n - 1),
  raster = (f, n = N) => seq(n * n, (i) => f(floor(i / n), i % n, i)),
  med = (a) => a.slice().sort((a, b) => a - b)[a.length >> 1],
  windowAt = (a, x, y, w, n = N) => raster((i, j) => a[idx(x + i - (w >> 1), y + j - (w >> 1), n)], w),
  stats = (a) => {
    let m = mean(a);
    return [m, sqrt(mean(a.map((x) => (x - m) ** 2)))];
  },
  dot = (a, b) => sum(a.map((x, i) => x * b[i])),
  mse = (x, y) => mean(x.map((v, i) => (v - y[i]) ** 2)),
  rng =
    (s = 8317) =>
    () =>
      (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;

function hist(a, n = 256) {
  let h = Array(n).fill(0);
  for (let v of a) h[clamp(floor((v * n) / 256), 0, n - 1)]++;
  return h;
}
function cdf(a) {
  let s = 0,
    t = sum(a);
  return a.map((x) => (s += x) / (t || 1));
}
function matching(a, b, group) {
  const s = cdf(a),
    v = cdf(b),
    non = seq(b.length).filter((i) => b[i] > 0);
  const near = (l, f) => l.reduce((i, j) => (f(i) <= f(j) + 1e-10 ? i : j));
  const bounds = non.map((i) => near(seq(a.length), (k) => abs(s[k] - v[i])));
  const map = s.map((x, i) =>
    group ? (non[bounds.findIndex((j) => j >= i)] ?? non.at(-1)) : near(non, (j) => abs(v[j] - x)),
  );
  let out = b.map(() => 0);
  map.forEach((m, k) => (out[m] += a[k] / sum(a)));
  return { map, out, err: sum(out.map((v, i) => abs(v - b[i] / sum(b)))), s, v, bounds, non };
}
const _runtime = new WeakMap();
function rt(s) {
  let o = _runtime.get(s);
  if (!o) {
    o = {};
    _runtime.set(s, o);
  }
  return o;
}

function otsu(h) {
  let w = 0,
    m = 0,
    n = sum(h),
    avg = sum(h.map((v, i) => v * i)) / n,
    total = sum(h.map((v, i) => v * (i - avg) ** 2)) / n;
  const between = h.map((v, i) => {
    w += v;
    m += v * i;
    return w && w < n ? (m - w * avg) ** 2 / (w * (n - w)) : 0;
  });
  const maxVal = max(...between),
    bestMin = between.findIndex((v) => v >= maxVal - 1e-9);
  let bestMax = bestMin;
  for (let i = between.length - 1; i >= bestMin; i--) {
    if (between[i] >= maxVal - 1e-9) {
      bestMax = i;
      break;
    }
  }
  return {
    between,
    within: between.map((v) => max(0, total - v)),
    best: bestMin,
    bestMin,
    bestMax,
    maxVal,
    total,
  };
}
const kernels = {
  均值: [1, 1, 1, 1, 1, 1, 1, 1, 1].map((x) => x / 9),
  高斯: [1, 2, 1, 2, 4, 2, 1, 2, 1].map((x) => x / 16),
  拉普拉斯: [0, 1, 0, 1, -4, 1, 0, 1, 0],
  拉普拉斯8: [1, 1, 1, 1, -8, 1, 1, 1, 1],
  Sobel: [-1, -2, -1, 0, 0, 0, 1, 2, 1],
  Prewitt: [-1, -1, -1, 0, 0, 0, 1, 1, 1],
  锐化: [0, -1, 0, -1, 5, -1, 0, -1, 0],
};
const transpose = (k) => raster((x, y) => k[y * 3 + x], 3);
function convolve(a, k, n = N) {
  return raster((x, y) => {
    let s = 0;
    for (let j = 0; j < 9; j++)
      s += k[j] * a[((x + 1 - floor(j / 3) + n) % n) * n + ((y + 1 - (j % 3) + n) % n)];
    return s;
  }, n);
}
function kernelImage(k, n = N) {
  let a = Array(n * n).fill(0);
  k.forEach((v, i) => (a[((floor(i / 3) - 1 + n) % n) * n + (((i % 3) - 1 + n) % n)] = v));
  return a;
}
function adapt(a, x, y, limit, n = N) {
  let trace = [];
  for (let w = 3; w <= limit; w += 2) {
    let values = windowAt(a, x, y, w, n),
      lo = min(...values),
      hi = max(...values),
      m = med(values),
      v = a[x * n + y],
      ok = m > lo && m < hi,
      keep = ok && v > lo && v < hi;
    trace.push({ lo, hi, m, v, w, ok, keep, out: keep ? v : m });
    if (ok) break;
  }
  return trace;
}
// Iterative radix-2 FFT. Inverse is scaled by 1/n per transformed axis.
function fft(r, i, inv = false, start = 0, step = 1, n = r.length) {
  for (let a = 1, b = 0; a < n; a++) {
    let t = n >> 1;
    while (b & t) {
      b ^= t;
      t >>= 1;
    }
    b |= t;
    if (a < b) {
      let u = start + a * step,
        v = start + b * step;
      [r[u], r[v]] = [r[v], r[u]];
      [i[u], i[v]] = [i[v], i[u]];
    }
  }
  for (let len = 2; len <= n; len *= 2) {
    let angle = (TAU / len) * (inv ? 1 : -1),
      c = cos(angle),
      s = sin(angle);
    for (let j = 0; j < n; j += len) {
      let re = 1,
        im = 0;
      for (let k = 0; k < len / 2; k++) {
        let u = start + (j + k) * step,
          v = u + (len >> 1) * step,
          vr = r[v] * re - i[v] * im,
          vi = r[v] * im + i[v] * re;
        r[v] = r[u] - vr;
        i[v] = i[u] - vi;
        r[u] += vr;
        i[u] += vi;
        let tmp = re * c - im * s;
        im = re * s + im * c;
        re = tmp;
      }
    }
  }
  if (inv)
    for (let j = 0; j < n; j++) {
      r[start + j * step] /= n;
      i[start + j * step] /= n;
    }
}
function fft2(a, b, inv = false) {
  let n = sqrt(a.length),
    r = a.slice(),
    i = b ? b.slice() : Array(a.length).fill(0);
  for (let j = 0; j < n; j++) fft(r, i, inv, j * n, 1, n);
  for (let j = 0; j < n; j++) fft(r, i, inv, j, n, n);
  return [r, i];
}
const inverse = ([r, i]) => fft2(r, i, true)[0],
  mul = ([a, b], [c, d]) => [
    a.map((v, i) => v * c[i] - b[i] * d[i]),
    b.map((v, i) => v * c[i] + a[i] * d[i]),
  ],
  amp = ([a, b]) => a.map((v, i) => hypot(v, b[i])),
  norm = (a) => {
    let l = min(...a),
      h = max(...a);
    return a.map((v) => ((v - l) * 255) / (h - l || 1));
  },
  shift = (a, n = N) => raster((x, y) => a[((x + n / 2) % n) * n + ((y + n / 2) % n)], n),
  spec = (f, center = true) => {
    let a = norm(amp(f).map((v) => Math.log1p(v)));
    return center ? shift(a) : a;
  },
  freq = (i, n = N) => (i < n / 2 ? i : i - n),
  transfer = (f, n = N) => raster((x, y) => f(hypot(freq(x, n), freq(y, n)), freq(x, n), freq(y, n)), n),
  filtered = (f, h) => inverse(f.map((b) => b.map((v, i) => v * h[i]))),
  low = (d, c, k, n) =>
    k === '理想' ? +(d <= c) : k === '高斯' ? exp(-0.5 * (d / c) ** 2) : 1 / (1 + (d / c) ** (2 * n));

// Centered geometric shape with exact pixel width/height (centered at 63.5 on 0..127 grid).
function rotShape(shape, angleDeg, w, h) {
  let th = (angleDeg * PI) / 180,
    c = cos(th),
    s = sin(th),
    eps = 1e-9;
  return raster((x, y) => {
    let dx = x - 63.5,
      dy = y - 63.5,
      rx = c * dx + s * dy,
      ry = -s * dx + c * dy;
    if (shape === '双条纹')
      return abs(rx) <= h / 2 - eps && abs(abs(ry) - w * 0.45) <= max(1.5, w * 0.18) - eps ? 240 : 12;
    if (shape === '十字架')
      return (abs(rx) <= max(2, h * 0.25) - eps && abs(ry) <= w / 2 - eps) ||
        (abs(ry) <= max(2, w * 0.25) - eps && abs(rx) <= h / 2 - eps)
        ? 240
        : 12;
    return abs(rx) <= h / 2 - eps && abs(ry) <= w / 2 - eps ? 240 : 12;
  });
}

// Measure central main-lobe half-width (first local minimum from DC) on a 1D linear amplitude slice centered at centerIdx.
function measureMainLobe(slice, centerIdx) {
  let dc = slice[centerIdx] || 1,
    right = slice.length - 1 - centerIdx;
  for (let k = 1; k < slice.length - 1 - centerIdx; k++) {
    let cur = slice[centerIdx + k],
      prev = slice[centerIdx + k - 1],
      next = slice[centerIdx + k + 1];
    if (cur <= prev && (cur <= next + 1e-9 || cur < dc * 0.015)) {
      right = k;
      break;
    }
  }
  return { half: right, width: 2 * right };
}

// Explicit 3-layer HOG gradient angle decomposition.
function hogAngles(gx, gy) {
  let raw = (Math.atan2(gy, gx) * 180) / PI,
    deg360 = ((raw % 360) + 360) % 360,
    deg180 = deg360 % 180;
  return { raw, deg360, deg180, mag: hypot(gx, gy) };
}

const ring = [0, 1, 2, 5, 8, 7, 6, 3],
  lbp = (a) => parseInt(ring.map((i) => +(a[i] >= a[4])).join(''), 2);
function alphaTrim(values, d) {
  let s = values.slice().sort((a, b) => a - b),
    k = min((s.length - 1) >> 1, d >> 1);
  return mean(s.slice(k, s.length - k));
}
const outSize = (w, k, p, s) => floor((w - k + 2 * p) / s) + 1;
