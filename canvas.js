const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d', {alpha: false});
const COLS = 108, ROWS = 70;
const cellWidth = canvas.width / COLS, cellHeight = canvas.height / ROWS;
const U = x => (x + .5) * 1000 / COLS;
const V = y => (y + .5) * 1000 / ROWS;
const X = u => Math.floor(u * COLS / 1000);
const Y = v => Math.floor(v * ROWS / 1000);
const gridU = Array.from({length: COLS}, (_, x) => U(x));
const gridV = Array.from({length: ROWS}, (_, y) => V(y));
const gridIndex = (u, v) => Y(v) * COLS + X(u);
const clamp = t => Math.min(1, Math.max(0, t));
const ease = t => t * t * (3 - 2 * t);
const sq = t => t * t;
const uAt = px => px * 1000 / canvas.width;
const vAt = py => py * 1000 / canvas.height;
let T = 0;

// Palettes and coordinates reconstructed from the video frames.
const LEAF = ['#91631a', '#b7822a', '#d39f39', '#edbb50'];
const BLOOM = ['#ff6044', '#7e90ff', '#d887ff', '#ffec65', '#fff8e1'];
const GRASS = ['#466e2d', '#5e852f', '#769938', '#93a84c'];
const CLOAK = ['#e9ad29', '#fac83e', '#edb430', '#ffdb5b'];
const BLOCK = ['#130d05', '#e0d2b9', '#928d79'];
const SPARK = '#fff6c7', RIM = '#ffe5a1', GILT = '#ffdc66';

const RECTS = [
  [213, 79, 20, 58, 0], [253, 100, 19, 57, 1], [299, 80, 15, 51, 1],
  [335, 96, 7, 36, 0], [203, 164, 13, 28, 2], [223, 159, 8, 32, 0],
  [262, 197, 14, 31, 1], [292, 157, 9, 42, 2], [302, 154, 11, 55, 1],
  [328, 192, 13, 73, 0], [213, 223, 14, 22, 2], [275, 191, 12, 21, 0],
  [260, 234, 13, 52, 1], [280, 235, 26, 63, 0], [322, 292, 18, 92, 2],
  [233, 295, 8, 30, 0], [200, 302, 21, 54, 2], [260, 321, 20, 19, 0],
  [232, 364, 27, 94, 0], [280, 365, 13, 61, 0], [200, 396, 19, 52, 0],
  [332, 419, 15, 81, 1], [307, 447, 13, 59, 1], [272, 459, 14, 53, 2],
  [248, 477, 12, 42, 2], [207, 492, 15, 35, 1], [319, 396, 7, 14, 1],
  [340, 526, 12, 22, 0], [246, 544, 13, 45, 0], [206, 556, 27, 30, 1],
  [299, 557, 20, 18, 1],
].map(([x, y, w, h, c]) => ({
  x: Math.round(x / cellWidth), y: Math.round(y / cellHeight),
  w: Math.max(1, Math.round(w / cellWidth)),
  h: Math.max(1, Math.round(h / cellHeight)), c,
}));

const RING = ['#f4e2be', '#a37b38', '#523717', '#38220d'];
const RED = ['#f6a044', '#d33829', '#962313', '#ffd171'];
const VIOLET = ['#e0a0fa', '#943dd3', '#562c83', '#f5b7fc'];
const BLUE = ['#8c9ff6', '#465dcc', '#303d8d', '#b5c7ff'];
const DOTS = [
  [369, 213, 14, RED], [397, 195, 15, RED], [402, 243, 26, VIOLET],
  [465, 200, 25, RING], [460, 264, 23, RING], [426, 290, 20, RING],
  [492, 301, 18, RING], [451, 339, 24, RING], [370, 342, 23, BLUE],
  [479, 349, 11, RING], [419, 353, 14, RING], [503, 377, 20, RING],
  [409, 397, 28, VIOLET], [479, 396, 19, RING], [512, 402, 9, RING],
  [505, 458, 28, RING], [441, 447, 23, RING], [383, 463, 29, BLUE],
  [422, 424, 11, RING], [467, 479, 15, RING], [483, 471, 12, RING],
  [448, 503, 19, RING], [488, 519, 13, RING], [520, 518, 25, RING],
  [436, 522, 9, RING], [401, 545, 17, RED], [465, 540, 12, RING],
  [429, 549, 10, RING], [482, 554, 16, RING], [384, 424, 10, VIOLET],
  [496, 544, 12, RING],
].map(([x, y, r, pal]) => [uAt(x), vAt(y), uAt(r), pal]);

const SKIN = ['#eaca9e', '#fce6be', '#bc9972', '#f6d9ab'];
const SHADOW = ['#a47b57', '#d7ac85', '#c49971', '#f2cea2'];
const CURLS = ['#23462c', '#211912', '#27271a', '#71a076'];
const COPPER = ['#b35328', '#dd752f', '#5f79da', '#f0e0c1', '#914020', '#c45727'];
const PARTS = [
  [[266, 29, 55, 13, .08], SKIN, '%=%*'],
  [[307, 43, 22, 11, .55], SHADOW, '%:%='],
  [[346, 98, 18, 45, -.12], SHADOW, '%:|%'],
  [[375, 134, 27, 14, .26], SKIN, '%-=%'],
  [[403, 108, 49, 34, .11], SKIN, '%=%*'],
  [[382, 33, 63, 44, .08], CURLS, '@##@'],
  [[356, 12, 27, 17, -.18], CURLS, '@##@'],
  [[444, 100, 19, 27, .34], COPPER, '@@*@%%'],
  [[472, 90, 29, 46, .12], COPPER, '@@*@%%'],
  [[452, 136, 25, 24, .55], COPPER, '@@*@%%'],
  [[351, 234, 18, 55, .1], SHADOW, ')||%'],
  [[343, 215, 12, 32, .15], SKIN, ')||%'],
  [[549, 512, 21, 17, .5], SHADOW, ')):|'],
  [[552, 537, 23, 29, -.3], SKIN, ')):%'],
].map(([shape, pal, chs]) => [shape, pal, chs]);

const FACE = [
  [353, 94, '|', '#f2d6a4'], [356, 104, '|', '#e6ba92'],
  [358, 115, ':', '#aa7c5f'], [367, 128, '-', '#a73831'],
  [376, 131, '-', '#ae3f3b'], [384, 133, '.', '#ca6562'],
  [387, 104, '-', '#94674e'], [395, 106, '-', '#94674e'],
  [404, 109, '.', '#97634d'], [412, 109, '%', '#f3cdad'],
  [407, 119, '%', '#edb696'], [416, 119, '.', '#d89e83'],
  [423, 113, '+', '#f7d7a6'], [430, 125, '%', '#f2c49f'],
].map(([x, y, ch, color]) => [uAt(x), vAt(y), ch, color]);

function hash(x, y) {
  let n = Math.imul(x + 187, 0x9e3779b1) ^ Math.imul(y + 311, 0x85ebca77);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

const groundHeight = gridU.map(u => 724 - .078 * u + 9 * Math.sin(u / 49) + 7 * Math.sin(u / 27));
const cliffWidth = gridV.map(v => 837 - .12 * Math.max(0, v - 665) - .0009 * sq(Math.max(0, v - 742)));
const ground = u => groundHeight[X(u)];
const cliff = v => cliffWidth[Y(v)];

function trace(points, value) {
  for (let i = 1; i < points.length; i++) {
    const [a, start] = points[i - 1];
    const [b, end] = points[i];
    if (value <= b) return start + clamp((value - a) / (b - a)) * (end - start);
  }
  return points[points.length - 1][1];
}

const leftEdge = [[12, 259], [23, 235], [46, 208], [71, 199], [608, 195]];
const rightEdge = [[12, 429], [25, 455], [54, 483], [87, 492], [241, 496],
  [316, 511], [380, 520], [470, 546], [547, 567], [608, 570]];
const hem = [[197, 608], [371, 608], [424, 594], [490, 576], [567, 551]];

function bellDistance(u, v) {
  const x = u * canvas.width / 1000, y = v * canvas.height / 1000;
  return Math.min(x - trace(leftEdge, y), trace(rightEdge, y) - x,
    y - 10, trace(hem, x) - y) * 1.55;
}

const dressEdge = [[157, 406], [193, 355], [290, 350], [365, 349],
  [439, 350], [509, 368], [540, 380], [588, 391]];

function dressAt(u, v) {
  const x = u * canvas.width / 1000, y = v * canvas.height / 1000;
  return y > 155 && x > trace(dressEdge, y) && bell(u, v) > 6;
}

function cacheGrid(sample) {
  const values = new Float64Array(COLS * ROWS);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) values[y * COLS + x] = sample(gridU[x], gridV[y]);
  }
  return values;
}

const bellDistances = cacheGrid(bellDistance);
const bell = (u, v) => bellDistances[gridIndex(u, v)];
const ovalDistances = new Map(PARTS.map(([shape]) => {
  const [x, y, rx, ry, angle] = shape;
  const c = Math.cos(angle), s = Math.sin(angle);
  return [shape, cacheGrid((u, v) => {
    const dx = u * canvas.width / 1000 - x;
    const dy = v * canvas.height / 1000 - y;
    return Math.hypot((dx * c + dy * s) / rx, (dy * c - dx * s) / ry);
  })];
}));
const oval = (u, v, shape) => ovalDistances.get(shape)[gridIndex(u, v)];

const fullGrid = [0, 0, COLS, ROWS];
const portraitGrids = PARTS.map(([[x, y, rx, ry, angle]]) => {
  const s = Math.sin(angle), c = Math.cos(angle);
  const dx = Math.hypot(rx * c, ry * s);
  const dy = Math.hypot(rx * s, ry * c);
  return [
    Math.max(0, X(uAt(x - dx))),
    Math.max(0, Y(vAt(y - dy))),
    Math.min(COLS, X(uAt(x + dx)) + 1),
    Math.min(ROWS, Y(vAt(y + dy)) + 1),
  ];
});
let portraitPart = -1;

function each(draw) {
  const [left, top, right, bottom] = portraitPart < 0 ? fullGrid : portraitGrids[portraitPart++];
  for (let y = top; y < bottom; y++) {
    const v = gridV[y];
    for (let x = left; x < right; x++) draw(x, y, gridU[x], v);
  }
}

function drawLovers(t) {
  // The transcribed function scans once for each shape, in PARTS order.
  portraitPart = 0;
  lovers(t);
  portraitPart = -1;
}

function around(u, v, radius, draw) {
  if (radius <= 0) return;
  for (let y = Math.max(0, Y(v - radius)); y <= Math.min(ROWS - 1, Y(v + radius)); y++) {
    for (let x = Math.max(0, X(u - radius)); x <= Math.min(COLS - 1, X(u + radius)); x++) {
      const d = Math.hypot(gridU[x] - u, gridV[y] - v);
      if (d <= radius) draw(x, y, d);
    }
  }
}

const glyphs = Array(COLS * ROWS);
const colors = Array(COLS * ROWS);
const strengths = new Float32Array(COLS * ROWS);
const glows = new Uint8Array(COLS * ROWS);

function tint(x, y, glyph, color, strength = 1, glow = false) {
  x = Math.floor(x);
  y = Math.floor(y);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return;
  const i = y * COLS + x;
  glyphs[i] = glyph;
  colors[i] = color;
  strengths[i] = strength;
  glows[i] = glow;
}

const light = document.createElement('canvas');
light.width = COLS;
light.height = ROWS;
const lightCtx = light.getContext('2d');
const softLight = document.createElement('canvas');
softLight.width = COLS;
softLight.height = ROWS;
const softLightCtx = softLight.getContext('2d');
softLightCtx.filter = 'blur(.65px)';
const frameImage = ctx.createImageData(canvas.width, canvas.height);
const lightImage = lightCtx.createImageData(COLS, ROWS);
const framePixels = new Uint32Array(frameImage.data.buffer);
const lightPixels = new Uint32Array(lightImage.data.buffer);
const littleEndian = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
const pack = littleEndian
  ? (rgb, a) => a << 24 | (rgb & 255) << 16 | rgb & 0xff00 | rgb >> 16
  : (rgb, a) => rgb << 8 | a;
const base = 0x120c04;
const basePixel = pack(base, 255);
framePixels.fill(basePixel);

const maskCanvas = document.createElement('canvas');
const maskCtx = maskCanvas.getContext('2d', {willReadFrequently: true});
const formats = new Map();
const cells = Array.from({length: COLS * ROWS}, (_, i) => {
  const col = i % COLS, row = Math.floor(i / COLS);
  const x = Math.round(col * cellWidth), y = Math.round(row * cellHeight);
  const width = Math.round((col + 1) * cellWidth) - x;
  const height = Math.round((row + 1) * cellHeight) - y;
  const key = width * 100 + height;
  if (!formats.has(key)) formats.set(key, {id: formats.size, width, height, masks: []});
  return {
    offset: y * canvas.width + x, format: formats.get(key),
    glyph: undefined, color: undefined, step: 0, glow: 0,
  };
});

function glyphMask(format, glyph) {
  const key = glyph.charCodeAt(0);
  if (format.masks[key]) return format.masks[key];
  const {width, height} = format;
  maskCanvas.width = width;
  maskCanvas.height = height;
  maskCtx.font = 'bold 10px monospace';
  maskCtx.textAlign = 'center';
  maskCtx.textBaseline = 'middle';
  maskCtx.fillText(glyph, width / 2, height * .54);
  const rgba = maskCtx.getImageData(0, 0, width, height).data;
  const alpha = Float32Array.from({length: width * height}, (_, i) => rgba[4 * i + 3] / 255);
  format.masks[key] = alpha;
  return alpha;
}

function blend(a, b, ratio) {
  const ar = a >> 16, ag = (a >> 8) & 255, ab = a & 255;
  const br = b >> 16, bg = (b >> 8) & 255, bb = b & 255;
  return Math.round(ar + (br - ar) * ratio) << 16 |
    Math.round(ag + (bg - ag) * ratio) << 8 |
    Math.round(ab + (bb - ab) * ratio);
}

const styles = new Map();

function tileStyle(color) {
  const rgb = Number.parseInt(color.slice(1), 16);
  const rim = color === RIM;
  const foil = rim || CLOAK.includes(color);
  const leaf = LEAF.includes(color);
  const hair = CURLS.includes(color);
  const skin = SKIN.includes(color) || SHADOW.includes(color);
  const plant = GRASS.includes(color) || BLOOM.includes(color);
  const silver = color === BLOCK[1] || color === BLOCK[2];
  const style = {
    fill: hair ? 0x171207 : rgb,
    ink: rim ? 0xffefbe : foil ? 0xffdf66 : skin ? 0xffe8c7 : rgb,
    solid: hair || color === BLOCK[0],
    weight: leaf ? .30 : foil ? .54 : skin ? .64 : plant || silver ? .44 : .32,
    opacity: leaf ? .78 : 1.08,
    foil, skin, rim,
    tiles: [],
  };
  styles.set(color, style);
  return style;
}

function tileFor(format, glyph, color, step, glow) {
  const style = styles.get(color) ?? tileStyle(color);
  const index = (glyph.charCodeAt(0) * formats.size + format.id) * 2 + glow;
  const ramp = style.tiles[index] ??= [];
  // Cache small changes in brightness as part of the tile, with 64 steps per unit.
  if (ramp[step]) return ramp[step];
  const level = step / 64;
  const beam = style.foil ? clamp((level - 1) * 2.5) : 0;
  const lit = glow ? 1 : beam + (style.rim ? .48 : style.skin ? .10 : 0);
  const ink = glow && !style.foil ? 0xfff7c2 : beam > .14 ? 0xfff9b8 : style.ink;
  const fill = style.solid ? style.fill : blend(base, style.fill, clamp(level * style.weight));
  const opacity = clamp(level * style.opacity);
  const mask = glyphMask(format, glyph);
  const pixels = Uint32Array.from(mask, alpha => pack(blend(fill, ink, alpha * opacity), 255));
  const bloom = glow && !style.foil ? 0xfff6b8 : ink;
  const lightAlpha = clamp(lit) * (style.foil || style.skin ? .23 : 1);
  const tile = {pixels, light: lit > .02 ? pack(bloom, Math.round(lightAlpha * 255)) : 0};
  ramp[step] = tile;
  return tile;
}

function paint() {
  const stride = canvas.width;
  for (let i = 0; i < glyphs.length; i++) {
    const cell = cells[i], glyph = glyphs[i];
    if (!glyph && !cell.glyph) continue;
    const color = colors[i], glow = glows[i], step = Math.round(strengths[i] * 64);
    if (cell.glyph === glyph && cell.color === color && cell.step === step && cell.glow === glow) continue;
    cell.glyph = glyph;
    cell.color = color;
    cell.step = step;
    cell.glow = glow;
    const {offset, format} = cell;
    const {width, height} = format;
    if (!glyph) {
      for (let y = 0, target = offset; y < height; y++, target += stride) {
        framePixels.fill(basePixel, target, target + width);
      }
      lightPixels[i] = 0;
      continue;
    }
    const tile = tileFor(format, glyph, color, step, glow);
    const pixels = tile.pixels;
    let source = 0;
    for (let y = 0, target = offset; y < height; y++, target += stride) {
      for (let x = 0; x < width; x++) framePixels[target + x] = pixels[source++];
    }
    lightPixels[i] = tile.light;
  }
  ctx.putImageData(frameImage, 0, 0);
  lightCtx.putImageData(lightImage, 0, 0);
  // Blur the small light map before enlarging it to the canvas.
  softLightCtx.clearRect(0, 0, COLS, ROWS);
  softLightCtx.drawImage(light, 0, 0);
  ctx.globalAlpha = .58;
  ctx.globalCompositeOperation = 'screen';
  ctx.drawImage(softLight, 0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

const layers = [[0, gold], [2.84, meadow], [5.72, aura], [8.61, robe],
  [11.38, dress], [14.15, drawLovers], [17.16, vines]];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let start;
let animationFrame;

function render(time) {
  T = time;
  glyphs.fill(undefined);
  for (const [offset, draw] of layers) {
    if (T >= offset) draw(T - offset);
  }
  if (T < 1.2) {
    for (let i = 0; i < 60; i++) {
      const pulse = Math.sin(T * 3.3 + i * 1.71);
      if (pulse > .5) tint(hash(i, 9) * COLS, hash(i, 10) * ROWS,
        pulse > .9 ? '*' : '+', SPARK, pulse * .72, pulse > .85);
    }
  }
  paint();
}

function frame(now) {
  start ??= now;
  const time = (now - start) / 1000;
  const continuous = !reducedMotion.matches;
  render(continuous ? time : Math.min(time, 23));
  if (continuous || time < 23) animationFrame = requestAnimationFrame(frame);
}

function replay() {
  start = undefined;
  if (reducedMotion.matches) {
    cancelAnimationFrame(animationFrame);
    animationFrame = requestAnimationFrame(frame);
  }
}

document.getElementById('replay').addEventListener('click', replay);
reducedMotion.addEventListener('change', () => {
  cancelAnimationFrame(animationFrame);
  if (reducedMotion.matches) {
    render(23);
  } else {
    start = undefined;
    animationFrame = requestAnimationFrame(frame);
  }
});
if (reducedMotion.matches) render(23);
else animationFrame = requestAnimationFrame(frame);
