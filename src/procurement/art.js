// Small drawings that look like the things on the shelf. A product's own photo always wins over these.
const svg = body => `<svg class="pr-pic pr-art" viewBox="0 0 100 100" aria-hidden="true">${body}</svg>`;
const r = (x, y, w, h, fill, rx = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${more}/>`;
const t = (x, y, text, size, fill, more = '') => `<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-weight="700" font-size="${size}" fill="${fill}" text-anchor="middle" ${more}>${text}</text>`;
const c = (x, y, radius, fill) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}"/>`;
const line = 'stroke="#b9c0c7" stroke-width="1.2"';

// 5-litre can with a handle on the right
const can = (liquid, cap, label) => svg(
  `<path d="M22 30 Q22 20 34 19 L60 17 Q82 17 82 40 L81 90 Q81 96 74 96 L29 96 Q22 96 22 90 Z" fill="#f1f3ef" ${line}/>` +
  `<path d="M22 46 L82 46 L81 90 Q81 96 74 96 L29 96 Q22 96 22 90 Z" fill="${liquid}"/>` +
  r(54, 23, 20, 12, '#fff', 6, line) + r(29, 8, 18, 12, cap, 2) + label);
// trigger spray bottle
const spray = (head, liquid, label) => svg(
  `<path d="M38 36 Q38 30 45 30 L57 30 Q64 30 64 36 L70 60 L72 92 Q72 96 66 96 L36 96 Q30 96 30 92 L32 58 Z" fill="${liquid}" ${line}/>` +
  r(45, 21, 12, 10, '#eceff1', 1, line) + `<path d="M36 8 L60 6 Q72 8 74 18 L62 17 L60 22 L42 22 L40 17 L36 16 Z" fill="#fafafa" ${line}/>` +
  `<path d="M42 18 L32 33 L37 34 L48 20 Z" fill="${head}"/>` + label);
// juice bottle: dark blue label with a burst of the fruit's colour
const juice = (liquid, burst, fruit, name, size) => svg(
  `<path d="M42 12 L58 12 L58 18 Q70 26 70 40 L68 48 L70 54 L70 92 Q70 97 63 97 L37 97 Q30 97 30 92 L30 54 L32 48 L30 40 Q30 26 42 18 Z" fill="${liquid}"/>` +
  r(42, 4, 16, 8, '#1c3f7c', 2) + r(30, 52, 40, 37, '#152a57') +
  `<path d="M50 87 L32 66 L42 70 L38 56 L48 66 L50 53 L53 66 L63 56 L58 70 L68 66 Z" fill="${burst}"/>` + c(50, 83, 6, fruit) +
  `<ellipse cx="50" cy="59" rx="14" ry="6" fill="#1e88d6" stroke="#fff" stroke-width="1"/>` + t(50, 62, 'Derby', 8, '#fff') + t(50, 76, name, size, '#fff', 'stroke="#152a57" stroke-width="2.5" paint-order="stroke"'));
// long box of a roll, seen at a slant
const roll = body => svg(`<g transform="rotate(-32 50 50)">${body}</g>`);
const tea = (paper, ink, a, b) => svg(
  r(22, 14, 56, 72, paper, 3) + r(28, 22, 44, 14, '#d9b978', 2) + t(50, 32, 'TWININGS', 7.6, '#1b1b1b') + t(50, 54, a, 11, ink) + t(50, 68, b, 11, ink) + r(34, 75, 32, 2, ink, 1));
const rusk = (band, note) => svg(
  r(14, 18, 72, 66, '#f6ead6', 7, line) + `<path d="M14 26 Q50 40 86 22 L86 34 Q50 52 14 38 Z" fill="${band}"/>` +
  r(31, 46, 38, 30, '#d9953f', 10) + r(35, 50, 30, 22, '#eab566', 7) + t(50, 25, 'FETTE', 9, '#a3282a') + t(50, 83, note, 8, '#4b2e1b'));

// food on a wooden board, as it sits on the buffet
const board = body => svg(r(4, 14, 92, 72, '#a8743f', 8) + r(9, 19, 82, 62, '#bd8a52', 5) + body);
const dots = (list, fill, radius = 1.6) => list.map(([x, y]) => c(x, y, radius, fill)).join('');
const dashes = (list, fill) => list.map(([x, y, a]) => r(x, y, 5.5, 2, fill, 1, `transform="rotate(${a} ${x} ${y})"`)).join('');
const disc = (x, y, rx, ry, fill, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const SPOTS = [[34, 34], [52, 28], [66, 38], [42, 46], [58, 52], [30, 56], [70, 60], [46, 66], [62, 70], [38, 70], [50, 40], [72, 48]];
const SUGAR = SPOTS.map(([x, y], i) => [x, y, i * 47 % 180]);
const cake = (top, extra) => svg(c(50, 50, 45, '#3b2a22') + c(50, 50, 39, top) + extra +
  `<path d="M50 50 L86 34 L89 50 Z" fill="#3b2a22"/><path d="M50 50 L50 11 M50 50 L18 28 M50 50 L20 74 M50 50 L56 88" stroke="#8a5a26" stroke-width="1.2"/>`);
const muffin = (x, y, radius, fill, chips) => c(x, y, radius, fill) + dots([[x - radius / 3, y - radius / 4], [x + radius / 4, y + radius / 5], [x, y + radius / 2]], chips, radius / 8);
const ring = (x, y, glaze, sprinkles, shift) => c(x, y, 21, '#d99a52') + c(x, y, 18.5, glaze) + c(x, y, 6, '#bd8a52') +
  dashes([[-12, -8], [-3, -15], [8, -11], [11, 3], [3, 11], [-10, 8], [-15, -1], [5, -5]].map(([a, b], i) => [x + a, y + b, i * 61 % 180]), sprinkles[shift]);
const bun = (x, y) => r(x, y, 34, 48, '#9c5220', 12) + r(x + 33, y + 10, 5, 9, '#3a1c10', 2) + r(x + 33, y + 28, 5, 9, '#3a1c10', 2) +
  dots([[8, 9], [17, 7], [25, 12], [12, 19], [22, 23], [7, 30], [17, 33], [27, 31], [13, 40], [23, 41]].map(([a, b]) => [x + a, y + b]), '#fbeed6', 1.8);
const croissant = (x, y) => `<g transform="translate(${x} ${y}) rotate(-18)">` + `<path d="M-30 6 Q-20 -16 0 -15 Q22 -16 30 8 Q14 2 0 10 Q-14 2 -30 6 Z" fill="#c4762c"/><path d="M-13 -11 L-6 6 M3 -14 L5 7 M17 -9 L14 5" stroke="#8f4d17" stroke-width="2" fill="none"/>` + dots([[-8, -6], [1, -8], [9, -3], [-2, 0], [13, -8]], '#fbeed6', 1.2) + '</g>';
const cup = (w, h) => {
  const x = 50 - w / 2, y = 92 - h;
  return svg(`<path d="M${x} ${y} L${x + w} ${y} L${x + w - 7} 92 L${x + 7} 92 Z" fill="#161414"/>` + disc(50, y, w / 2 + 2, 4.5, '#fbfbf7', line) +
    disc(46, y + h * 0.24, w * 0.3, h * 0.09, '#77767a') + disc(54, y + h * 0.19, w * 0.18, h * 0.09, '#77767a') +
    dots([[40, y + h * 0.42], [52, y + h * 0.5], [61, y + h * 0.4]], '#fff', 1.2) +
    `<path d="M${x + 5} ${y + h * 0.72} l6 -5 4 4 5 -8 4 8 7 -3 4 -13 3 13 8 -6 5 5 6 -4 L${x + w - 7} 92 L${x + 7} 92 Z" fill="#f4f1e8"/>`);
};
const pots = (band, word, extra) => svg(c(27, 36, 19, '#f4f4f0') + c(27, 66, 19, '#f4f4f0') + r(14, 8, 72, 84, '#fbf9f5', 6, line) +
  `<path d="M14 26 Q50 12 86 34 L86 62 Q50 46 14 66 Z" fill="${band}"/>` + c(36, 30, 17, '#d8262c') + t(36, 28, 'LATTE', 8, '#fff') + t(36, 37, 'SANO', 8, '#fff') + t(58, 60, 'Yogurt', 13, '#1d3f86', 'stroke="#fff" stroke-width="3" paint-order="stroke"') + extra + t(50, 87, word, 10, '#4a2b3f'));

// a FAIC tray: the sliced meat under film, with the round label
const tray = (meat, specks, name) => svg(r(14, 4, 72, 92, '#f7f7f5', 7, line) + r(20, 10, 60, 80, '#e9eaec', 12) +
  [68, 54, 40].map(y => disc(50, y, 26, 19, meat, 'stroke="#fff" stroke-opacity=".7" stroke-width="1.5"')).join('') + specks +
  (name ? r(41, 42, 18, 52, '#fff') + c(50, 50, 20, '#fff', line) + t(50, 55, 'FAIC', 13, '#222') + r(22, 10, 56, 14, '#fff', 2, line) + t(50, 20, name, name.length > 9 ? 7.5 : 9, '#222') : ''));

// frozen dishes: what is on the plate, then the two kinds of lid
const nest = (x, y, bits) => [13, 9, 5].map((radius, i) => `<ellipse cx="${x}" cy="${y - i * 3}" rx="${radius * 1.5}" ry="${radius}" fill="#f2cf63" stroke="#c99a2a" stroke-width="2"/>`).join('') +
  dots([[x - 9, y - 4], [x + 8, y + 2], [x, y - 8], [x + 3, y + 6]], bits, 2.4);
const fiordi = (title, sub, food) => svg(c(50, 50, 47, '#e6d9c4') + c(50, 50, 40, '#6d4652') + disc(50, 22, 19, 8, '#17285a') + t(50, 25, 'fiordiprimi', 7, '#fff') +
  t(50, 42, title, title.length > 8 ? 10 : 12, '#fff') + t(50, 51, sub, 6.5, '#fff') + food);
const fatti = (title, sub, food) => svg(r(6, 10, 88, 82, '#fbf9f3', 16, line) + r(14, 10, 5, 17, '#2f8f4e') + r(19, 10, 5, 17, '#fff') + r(24, 10, 5, 17, '#c62a3a') +
  `<path d="M42 24 Q44 13 54 13 Q64 13 66 24 Z" fill="#e89a2c"/>` + t(50, 37, 'Fatti per te', 12, '#4a2030', 'font-style="italic"') + t(50, 48, title, 9, '#8c2440') + t(50, 56, sub, 7, '#8c2440') + food);

const ART = [
  [/^crostata di fragole/i, svg(c(50, 50, 45, '#c98c3e') + c(50, 50, 38, '#b3202c') + `<path d="M20 28 L72 82 M34 16 L86 68 M14 48 L52 86 M52 13 L88 48 M80 28 L28 82 M66 16 L14 68 M48 13 L12 48 M86 52 L52 86" stroke="#eab866" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="50" r="41.5" fill="none" stroke="#c98c3e" stroke-width="7" stroke-dasharray="7 2"/>`)],
  [/^crostata di albicocche/i, svg(c(50, 50, 45, '#c98c3e') + c(50, 50, 38, '#e8891c') + `<path d="M20 28 L72 82 M34 16 L86 68 M14 48 L52 86 M52 13 L88 48 M80 28 L28 82 M66 16 L14 68 M48 13 L12 48 M86 52 L52 86" stroke="#eab866" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="50" r="41.5" fill="none" stroke="#c98c3e" stroke-width="7" stroke-dasharray="7 2"/>`)],
  [/^ciambellone/i, svg(c(50, 50, 45, '#c8883a') + c(50, 50, 38, '#dfa552') + c(50, 50, 13, '#8a5a26') + c(50, 50, 10, '#f3f5f9') +
    dashes([[30, 26, 20], [52, 18, 70], [68, 30, 130], [78, 50, 10], [68, 70, 60], [48, 80, 100], [28, 68, 150], [20, 48, 40]], '#fbf3e2'))],
  [/avena/i, svg(r(28, 8, 44, 88, '#fbf9f4', 3, line) + disc(56, 22, 14, 10, '#f2a12c') + t(56, 25, 'BONTÀ', 7, '#fff') +
    `<g transform="rotate(-90 40 56)">` + t(40, 58, 'AVENA&GUSTO', 9.5, '#8c2440') + '</g>' + `<path d="M50 50 L68 50 L65 68 L53 68 Z" fill="#fff" stroke="#c4532c" stroke-width="1.5"/>` + c(50, 83, 10, '#d8262c') + t(50, 82, 'LATTE', 5.5, '#fff') + t(50, 88, 'SANO', 5.5, '#fff'))],
  [/latte intero uht/i, svg(r(28, 12, 44, 84, '#3db3a6', 3) + r(28, 12, 44, 7, '#f4f4f0') + r(42, 4, 16, 9, '#fff', 2, line) + t(50, 36, 'GRANAROLO', 7.2, '#fff') +
    t(50, 52, 'INTERO', 11, '#fff') + t(50, 62, 'UHT 1 L', 7, '#fff') + r(28, 76, 44, 20, '#f4f4f0') + `<path d="M34 92 v-8 h10 l3 -4 h3 v4 h-2 v8 h-2 v-5 h-8 v5 Z M60 92 v-10 l6 -5 6 5 v10 Z" fill="#14605a"/>`)],
  [/corn ?flakes/i, svg(r(20, 6, 60, 90, '#8b8fd0', 3) + `<path d="M20 6 L80 6 L80 46 Q50 62 20 40 Z" fill="#f6f1e2"/>` + r(41, 10, 18, 17, '#1f2a5a', 2) + t(50, 18, 'NUTRI', 5.5, '#fff') + t(50, 24, 'FREE', 6, '#fff') +
    t(50, 41, 'CornFlakes', 11, '#1f2a5a') + disc(48, 72, 24, 18, '#fff', 'stroke="#e9a21c" stroke-width="2"') + dots([[36, 68], [46, 62], [58, 66], [42, 76], [54, 77], [64, 74], [50, 70], [32, 75]], '#e9a640', 5.5))],
  [/muesli/i, svg(`<path d="M22 16 L78 16 L84 90 Q50 98 16 90 Z" fill="#7a3f22"/>` + r(30, 8, 40, 9, '#3f8f52', 2) + disc(50, 56, 27, 27, '#e8e4dc') +
    dots([[38, 46], [52, 40], [62, 50], [44, 58], [58, 62], [36, 66], [50, 72], [66, 66], [54, 52]], '#d3a25a', 6) + dots([[46, 48], [60, 70], [40, 56]], '#4a2314', 3.5) + t(50, 27, 'MUESLI', 10, '#f6e2c4'))],
  [/^camomilla/i, svg(r(24, 8, 52, 86, '#fbeea0', 4) + r(30, 22, 40, 14, '#d9b878', 3) + t(50, 32, 'TWININGS', 7.5, '#1d1d1d') + t(50, 50, 'Camomilla', 10.5, '#1f7a44') +
    [[38, 68], [62, 76], [58, 14]].map(([x, y]) => [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<ellipse cx="${x}" cy="${y - 6}" rx="2.6" ry="6" fill="#fff" transform="rotate(${a} ${x} ${y})"/>`).join('') + c(x, y, 4, '#f0941c')).join(''))],
  [/^olio extra/i, svg(r(18, 18, 64, 76, '#fbfaf7', 3, line) + disc(50, 40, 21, 17, '#1f7a44') + `<path d="M50 25 q7 9 0 12 q-7 -3 0 -12 Z" fill="#f2c62c"/>` + t(50, 45, 'CONDI', 8, '#fff') + t(50, 52, '&CONDÌ', 8, '#fff') +
    r(27, 56, 46, 7, '#f2c62c', 2) + t(50, 75, 'olio extra', 11, '#10402a') + t(50, 86, 'vergine di oliva', 8, '#10402a'))],
  [/^carta forno/i, roll(r(6, 36, 88, 28, '#fbfaf6', 2, line) + `<path d="M60 36 L94 36 L94 64 L46 64 Z" fill="#c2621f"/><path d="M60 36 L72 64 L80 36 L94 64" stroke="#e8913c" stroke-width="3" fill="none"/>` + t(32, 54, 'carta forno', 10, '#a04a1c'))],
  [/ichnusa/i, svg(`<path d="M41 8 L59 8 L59 24 Q76 34 76 48 L76 90 Q76 96 70 96 L30 96 Q24 96 24 90 L24 48 Q24 34 41 24 Z" fill="#5a2a0c"/>` + r(40, 3, 20, 7, '#d8382a', 2) +
    r(24, 50, 52, 34, '#eee6bd') + r(42, 50, 16, 10, '#d8382a') + r(42, 75, 16, 9, '#d8382a') + dots([[31, 56], [69, 56], [31, 79], [69, 79]], '#222', 4) +
    t(50, 70, 'ichnusa', 13, '#141414') + t(50, 75, 'NON FILTRATA', 5, '#141414'))],
  [/edam/i, svg(r(27, 3, 46, 94, '#f8f1dd', 4, line) + `<path d="M27 26 Q50 16 73 26 L73 56 Q50 46 27 58 Z" fill="#86b34a"/><path d="M27 26 L40 18 L52 25 L62 19 L73 26 Q50 16 27 26 Z" fill="#6c86ad"/>` +
    t(50, 13, 'Bayernland', 8, '#1673c4') + disc(50, 39, 14, 6, '#a52a2a') + disc(50, 35, 10, 5, '#fff') + c(56, 32, 3.5, '#222') +
    t(50, 68, 'edam', 17, '#1f2f66', 'font-style="italic"') + t(50, 76, 'A FETTE', 6.5, '#1f2f66') + r(31, 80, 38, 4, '#f2cf4e', 2) + r(31, 85, 38, 3, '#c9412f', 1) + r(31, 89, 38, 4, '#f2cf4e', 2))],
  [/^ricotta$/i, svg(c(28, 50, 22, '#fbfbf8', line) + c(72, 50, 22, '#fbfbf8', line) + r(4, 26, 92, 48, '#3db3a6', 3) + t(33, 40, 'GRANAROLO', 8.5, '#fff') +
    t(33, 55, 'Ricottine', 11.5, '#fff') + t(33, 66, 'Fresche', 11.5, '#fff') + `<path d="M62 74 L78 50 L86 56 L72 74 Z" fill="#c98f3e"/>` + c(79, 45, 11, '#f7f3ea') + c(86, 37, 5, '#e9d58a'))],
  [/^tovaglioli/i, svg(r(8, 10, 84, 80, '#96755a', 3, line) + `<path d="M8 13 Q8 10 11 10 L89 10 Q92 10 92 13 L92 53 q-7 8 -14 1 q-6 9 -14 1 q-7 9 -14 0 q-7 9 -14 0 q-7 8 -14 0 q-7 7 -14 -2 Z" fill="#7db8ea"/>` +
    [[36, 29, 14], [50, 24, 16], [64, 29, 14], [42, 38, 13], [58, 38, 13]].map(([x, y, radius]) => c(x, y, radius, '#f8f1dc')).join('') + t(50, 37, 'Nuvolì', 17, '#1f2f7a') +
    t(50, 67, 'TOVAGLIOLI SOFT', 7.5, '#fff') + t(50, 78, '38×38 cm · 40 pz', 7, '#fff'))],
  [/^lasagne/i, fatti('Lasagne', 'alla bolognese', [62, 69, 76].map(y => r(26, y, 48, 5, '#b4472a', 2) + r(26, y + 4, 48, 3, '#f3ddb0', 1)).join('') + `<path d="M26 63 Q36 55 46 61 Q58 54 74 63 Z" fill="#f6e6c4"/>`)],
  [/^spaghetti alla chitarra/i, fatti('Spaghetti', 'alla carbonara', disc(50, 75, 30, 14, '#fff', line) + nest(50, 76, '#d98a6a'))],
  [/^spaghetti alla carbonara \(/i, fiordi('SPAGHETTI', 'alla carbonara', nest(50, 70, '#b8434a'))],
  [/^ravioli con pomodoro/i, fiordi('RAVIOLI', 'datterino e basilico', [[36, 64], [54, 61], [66, 72], [45, 75]].map(([x, y]) => r(x - 8, y - 7, 16, 14, '#eebf55', 3, 'stroke="#c99230" stroke-width="2" stroke-dasharray="2 1.5"')).join('') + dots([[44, 66], [60, 68], [53, 78]], '#c8332b', 3.6) + dots([[50, 69], [38, 74]], '#3f8f42', 2.6))],
  [/^polpette/i, fiordi('POLPETTE', 'al sugo con piselli', disc(50, 70, 27, 14, '#b03a26') + [[40, 66], [59, 67], [50, 76]].map(([x, y]) => c(x, y, 8, '#8a3b22')).join('') + dots([[31, 72], [68, 73], [49, 62], [62, 78], [37, 77]], '#79a83c', 2.8))],
  [/^filetto di pollo/i, fiordi('FILETTO', 'di pollo, funghi e patate', disc(42, 69, 17, 11, '#dca865') + `<path d="M31 66 l20 -3 M32 72 l21 -3" stroke="#a96f2e" stroke-width="2"/>` + r(58, 61, 10, 10, '#f1c64f', 3) + r(63, 73, 10, 9, '#f1c64f', 3) + dots([[55, 78], [47, 80]], '#8a6a50', 4))],
  [/^speck/i, tray('#8e2f31', `<path d="M32 33 q14 -5 34 4 M30 50 q18 6 38 -2 M34 70 q14 5 30 1" stroke="#f1e4dc" stroke-width="2.5" fill="none"/>`, 'SPECK')],
  [/^patate$/i, svg([[34, 40, -18], [66, 46, 22], [46, 68, 6]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})">` + disc(x, y, 22, 16, '#cfa05e', 'stroke="#a87b3c" stroke-width="2"') + dots([[x - 9, y - 4], [x + 6, y + 5], [x + 10, y - 6]], '#8f6630', 1.5) + '</g>').join(''))],
  [/^funghi$/i, svg([[34, 46, 1], [64, 54, 0.85]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})">` + `<path d="M-10 0 Q-14 34 -8 36 L8 36 Q14 34 10 0 Z" fill="#f1e6d2" ${line}/><path d="M-28 4 Q-26 -28 0 -28 Q26 -28 28 4 Q0 12 -28 4 Z" fill="#8a5a33"/></g>`).join(''))],
  [/^prosciutto crudo/i, tray('#a8383c', `<path d="M27 36 q22 -20 46 0 M27 50 q22 -12 46 4 M28 64 q24 -6 44 6" stroke="#f6e3d6" stroke-width="3.5" fill="none"/>`, 'CRUDO')],
  [/^prosciutto (cotto|affettato)/i, tray('#e79a94', '', 'COTTO')],
  [/^mortadella/i, tray('#dc9295', dots([[32, 62], [68, 68], [40, 76], [62, 80], [29, 45], [72, 50], [55, 70], [34, 33], [68, 34]], '#fbeee9', 2.6), 'MORTADELLA')],
  [/^salame/i, tray('#9b3b3f', dots([[31, 62], [38, 73], [47, 81], [58, 77], [69, 68], [73, 52], [28, 47], [33, 34], [66, 33], [61, 68], [45, 70], [72, 40]], '#f3dcd2', 2), 'SALAME')],
  [/^tacchino/i, tray('#e3b4a4', '', 'TACCHINO')],
  [/^carta mani/i, svg(`<path d="M28 22 L28 82 A28 10 0 0 0 84 82 L84 22 Z" fill="#fbfbfa" ${line}/>` + disc(56, 22, 28, 10, '#fff', line) + disc(56, 22, 9, 3.5, '#a9a9a9') +
    `<path d="M10 36 Q34 34 56 30 L60 88 Q38 90 18 88 Q17 60 10 36 Z" fill="#f4f3f4" ${line}/><path d="M10 36 Q17 60 18 88" stroke="#9aa0a8" stroke-width="1.5" stroke-dasharray="2 2" fill="none"/>`)],
  [/soia/i, svg(r(28, 12, 44, 84, '#f7f3e6', 3, line) + `<path d="M28 12 L72 12 L72 18 L50 24 L28 34 Z" fill="#c5533f"/><path d="M52 12 L72 12 L72 26 Z" fill="#7cb53c"/>` + r(42, 4, 16, 9, '#fff', 2, line) +
    t(50, 34, 'GRANAROLO', 7, '#1d4f72') + t(50, 48, 'SOIA', 15, '#1f7a44') + t(50, 58, 'Barista', 11, '#a03c30', 'font-style="italic"') + c(50, 74, 14, '#fff', line) + c(50, 74, 11, '#b9702f') +
    `<path d="M50 81 C40 74 43 66 50 71 C57 66 60 74 50 81 Z" fill="#f6e6d2"/>` + r(28, 90, 44, 6, '#2f8f4e'))],
  [/muffin grand/i, svg(`<path d="M20 46 L16 66 L30 92 L70 92 L84 66 L80 46 Z" fill="#c99a62"/>` + disc(50, 46, 34, 30, '#3d211a') +
    dots([[34, 30], [42, 25], [50, 33], [44, 38], [66, 44], [70, 52], [30, 52], [56, 62], [62, 30]], '#e8bd6c', 4.5))],
  [/torta.*granella/i, cake('#d99a48', dashes(SUGAR, '#fbf3e2'))],
  [/torta.*velo/i, cake('#e8c58e', dots(SPOTS, '#fbf6ee', 6))],
  [/crostata/i, svg(c(50, 50, 45, '#c98c3e') + c(50, 50, 38, '#6a1a22') +
    `<path d="M20 28 L72 82 M34 16 L86 68 M14 48 L52 86 M52 13 L88 48 M80 28 L28 82 M66 16 L14 68 M48 13 L12 48 M86 52 L52 86" stroke="#eab866" stroke-width="6" stroke-linecap="round"/>` +
    `<circle cx="50" cy="50" r="41.5" fill="none" stroke="#c98c3e" stroke-width="7" stroke-dasharray="7 2"/>`)],
  [/saccottin/i, board(bun(14, 26) + bun(52, 22))],
  [/cornett|croissant/i, board(croissant(48, 38) + croissant(52, 66))],
  [/^muffin$/i, board(muffin(28, 34, 14, '#dc9a44', '#4a2314') + muffin(52, 30, 14, '#47251a', '#6b3a28') + muffin(75, 36, 13, '#dc9a44', '#4a2314') +
    muffin(36, 56, 14, '#47251a', '#6b3a28') + muffin(62, 55, 15, '#dc9a44', '#4a2314') + muffin(26, 71, 11, '#dc9a44', '#4a2314') + muffin(52, 71, 12, '#47251a', '#6b3a28') + muffin(75, 67, 12, '#47251a', '#6b3a28'))],
  [/pancake/i, board([22, 31, 40, 49, 58].map(y => disc(50, y + 8, 31, 16, '#f0c470', 'stroke="#c98a35" stroke-width="1"')).join('') + disc(50, 66, 20, 9, '#c47c2c'))],
  [/donut/i, board(ring(30, 37, '#f2d3a0', ['#d4283a', '#3f8f52', '#e9a21c'], 0) + ring(70, 34, '#e2546a', ['#fff', '#fff'], 0) + ring(50, 64, '#f29aa6', ['#fbe3e6'], 0))],
  [/uova|uovo/i, svg(r(8, 18, 84, 66, '#bfb6a0', 6) + [0, 1, 2].map(row => [0, 1, 2, 3].map(col => disc(21 + col * 19.5, 30 + row * 21, 8, 9.5, '#fdfdfb', 'stroke="#d8d2c0" stroke-width="1"')).join('')).join(''))],
  [/sciroppo/i, svg(`<path d="M42 18 L58 18 L58 34 Q82 46 80 66 L76 90 Q76 95 68 95 L32 95 Q24 95 24 90 L20 66 Q18 46 42 34 Z" fill="#e7eef0" ${line}/>` +
    `<path d="M23 80 L77 80 L76 90 Q76 95 68 95 L32 95 Q24 95 24 90 Z" fill="#6b2d0c"/><path d="M58 22 q14 0 12 10 q-2 6 -12 5" stroke="#b9c6ca" stroke-width="3" fill="none"/>` +
    r(40, 6, 20, 13, '#b8964a', 2) + `<path d="M32 86 L30 62 Q32 44 50 44 Q68 44 70 62 L68 86 Z" fill="#14492f"/>` + t(50, 54, 'VERTMONT', 6, '#fff') +
    `<path d="M50 56 l3 6 6 -3 -2 8 5 1 -7 6 1 3 -6 -2 -6 2 1 -3 -7 -6 5 -1 -2 -8 6 3 Z" fill="#d7303a"/>` + t(50, 84, 'ACERO', 7, '#fff'))],
  [/bicchier.*piccol/i, cup(46, 50)],
  [/bicchier.*grand/i, cup(52, 74)],
  [/kimbo|^caff[eè]$/i, svg(`<path d="M24 10 L76 10 L72 18 L80 92 L20 92 L28 18 Z" fill="#f6f6f4" ${line}/>` + t(50, 34, 'KIMBO', 16, '#c5141c') + t(50, 45, 'Barista Intenso', 7, '#8a6420') +
    `<path d="M24 56 L76 56 L80 92 L20 92 Z" fill="#e8821e"/>` + r(23, 52, 54, 16, '#3a1d10') + `<path d="M36 68 L60 68 L57 82 L39 82 Z" fill="#fff"/>` + disc(48, 69, 12, 3, '#b56a22') + t(50, 90, '1 kg', 7, '#fff'))],
  [/yogurt bianco/i, pots('#bfe0d8', 'Bianco', t(58, 72, 'magro · 0%', 7.5, '#1d3f86'))],
  [/yogurt misto/i, pots('#9c2a6a', 'Ciliegia', c(30, 68, 8, '#8c1235') + c(43, 72, 8, '#a5183f') + `<path d="M30 60 Q36 48 46 50 M43 64 Q44 54 46 50" stroke="#3f7a32" stroke-width="1.6" fill="none"/>`)],
  [/burro/i, svg(r(10, 20, 80, 68, '#fbfaf7', 3, line) + r(42, 12, 16, 10, '#d6b98c', 2) + t(50, 34, 'PORZIONE HOTEL', 7.6, '#b81e2c') +
    [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<ellipse cx="50" cy="44" rx="3.2" ry="8" fill="#2f8f4e" transform="rotate(${a} 50 54)"/>`).join('') + c(50, 54, 3.5, '#d22b2b') + t(50, 75, 'BURRO', 9, '#b81e2c') + t(50, 84, '100 porzioni', 6.5, '#b81e2c'))],
  [/philadelphia/i, svg(r(12, 12, 76, 76, '#d9dde2', 10, line) + r(19, 19, 62, 62, '#eef0f3', 14) + disc(50, 50, 36, 27, '#fbfbfc') +
    `<path d="M22 38 Q50 18 78 38 Q50 27 22 38 Z M22 63 Q50 83 78 63 Q50 74 22 63 Z" fill="#173a8c"/>` + t(50, 44, 'ORIGINAL', 6, '#c5242e') + t(50, 58, 'PHILADELPHIA', 9.2, '#173a8c'))],
  [/ovoline|mozzarell/i, svg(r(7, 22, 86, 56, '#fbfaf7', 9, line) + [14, 80].map(x => [30, 43, 56, 69].map(y => `<path d="M${x} ${y} l3 -5 3 5 -3 5 Z" fill="#b08d4f"/>`).join('')).join('') +
    t(50, 45, 'perla', 17, '#1f3478', 'font-style="italic"') + r(24, 52, 52, 15, '#bfa15f') + t(50, 63, 'Ovoline', 10, '#fff') + t(50, 74, 'di mozzarella', 6, '#555'))],
  [/formaggin/i, svg(c(50, 50, 43, '#f2d23a') + c(50, 50, 40, '#fbfaf5') + `<path d="M11 58 Q40 48 89 70 Q78 90 50 90 Q20 90 11 58 Z" fill="#8dba3c"/>` + t(50, 27, 'Bayernland', 8.5, '#1673c4') +
    t(50, 49, 'formaggini', 15, '#3346a8', 'font-style="italic"') + r(26, 64, 18, 10, '#b02a2a', 4) + r(29, 61, 12, 9, '#fff', 3) + c(33, 64, 2.4, '#222') + t(66, 82, '8 pezzi', 7, '#1d1d1d'))],
  [/neutro|lavar ?chiaro/i, can('#1f7d5c', '#1b3f9a', r(32, 50, 40, 34, '#7fb83f') + r(32, 50, 40, 7, '#18306b') + t(52, 56, 'LAVAR CHIARO', 4.6, '#fff') + t(52, 68, 'PIATTI', 9, '#fff') + t(52, 77, 'NEUTRO', 8, '#fff'))],
  [/k ?2005|paviment/i, can('#efe03a', '#f5f5f5', r(29, 58, 46, 28, '#fff') + r(29, 82, 46, 3, '#7a2250') + t(52, 66, 'negi', 7, '#1d4fa0') + t(52, 78, 'K 2005', 12, '#111'))],
  [/brillantante/i, can('#2377c4', '#c62128', r(32, 48, 40, 38, '#fff', 3) + `<path d="M32 86 L72 64 L72 86 Z" fill="#f2b91f"/>` + t(52, 60, 'Matrix', 12, '#c3162b') + t(52, 69, 'BRILLANTANTE', 5, '#1c4a32') + `<path d="M40 73 q6 8 0 8 q-6 0 0-8 M40 81 v5" stroke="#90a4ae" fill="none"/>`)],
  [/dish ?pro|domina/i, can('#e6e04a', '#1c1c1c', r(31, 48, 42, 40, '#fff', 3) + r(31, 48, 42, 12, '#111', 3) + t(52, 57, 'DOMINA', 8.4, '#fff') + t(52, 69, 'DishPRO', 8.4, '#111') + r(31, 74, 42, 14, '#2e8b3d') + t(52, 84, 'PIATTI', 7.5, '#fff'))],
  [/napisan/i, spray('#e8ecef', '#e3f2f7', r(34, 46, 34, 40, '#dbe94a', 4) + c(51, 61, 12, '#fff') + `<circle cx="51" cy="61" r="12" fill="none" stroke="#1d2f8f" stroke-width="2"/>` + t(51, 64, 'Napisan', 7, '#1d2f8f') + r(34, 76, 34, 8, '#d4283a') + t(51, 82, 'DISINFETTA', 4.8, '#fff'))],
  [/sgrassatore/i, spray('#d62a2f', '#eadff2', r(34, 48, 34, 38, '#fff', 5) + `<path d="M34 86 L68 66 L68 86 Z" fill="#f2b91f"/>` + t(51, 60, 'Matrix', 10, '#c3162b') + t(51, 68, 'SGRASSATORE', 4.3, '#1c4a32') + c(46, 77, 5, '#6a3d9a'))],
  [/pellicola/i, roll(r(6, 36, 88, 28, '#fbfaf6', 2, line) + `<path d="M6 64 L94 50 L94 64 Z" fill="#e2d3a8"/>` + t(34, 50, 'pellicola', 13, '#b79b5b') + t(74, 46, 'CONTITAL', 7.5, '#c8202c') + t(76, 58, '300 m', 6.5, '#444'))],
  [/alluminio/i, roll(r(6, 36, 88, 28, '#c9ced6', 2, line) + r(20, 39, 58, 22, '#fff', 11) + t(49, 54, 'Alluminio', 12.5, '#2a3b8f') + r(8, 39, 11, 12, '#d22b2b') + c(85, 51, 8, '#d22b2b') + t(85, 54, '30m', 6.5, '#fff'))],
  [/nutella/i, svg(`<path d="M30 12 L70 12 L70 24 Q84 30 84 44 L84 86 Q84 92 78 92 L22 92 Q16 92 16 86 L16 44 Q16 30 30 24 Z" fill="#f7f1e6" ${line}/>` + r(34, 14, 32, 9, '#e8e8e8', 2) + `<path d="M26 40 Q28 28 50 28 Q72 28 74 40 L74 82 L26 82 Z" fill="#5a2a14"/>` + r(20, 46, 60, 22, '#fff', 3) + `<text x="50" y="62" font-family="Arial, sans-serif" font-weight="700" font-size="15" text-anchor="middle"><tspan fill="#111">n</tspan><tspan fill="#d7141a">utella</tspan></text>` + t(50, 79, '15 g', 7, '#fff'))],
  [/fette.*integral/i, rusk('#6b4226', 'INTEGRALI')],
  [/fette/i, rusk('#d8452e', 'biscottate')],
  [/dietor/i, svg(r(24, 10, 52, 82, '#152a57', 4) + t(50, 34, 'Dietor', 15, '#f08a24') + r(32, 46, 36, 26, '#fff', 3, 'transform="rotate(-8 50 59)"') + t(50, 61, 'dolce', 9, '#152a57') + t(50, 85, 'dolcificante', 7, '#fff'))],
  [/ciobar/i, svg(r(10, 20, 80, 64, '#1554b8', 3) + r(10, 20, 80, 7, '#d22b2b') + `<ellipse cx="50" cy="31" rx="17" ry="8" fill="#fff" stroke="#d22b2b" stroke-width="2"/>` + t(50, 34, 'cameo', 8.5, '#1c2f7a') + t(50, 56, 'Ciobar', 20, '#fff') + `<ellipse cx="48" cy="71" rx="17" ry="7" fill="#4a2314" stroke="#d7dde6" stroke-width="2"/><path d="M63 68 L80 63" stroke="#d7dde6" stroke-width="3"/>`)],
  [/succo.*ananas/i, juice('#5d5a1e', '#f4c531', '#f7df72', 'ANANAS', 9)],
  [/succo.*ace\b/i, juice('#7a3f10', '#f39a22', '#f8c13a', 'ACE', 13)],
  [/succo.*rossa/i, juice('#4c1023', '#e0442f', '#b3202c', 'ROSSA', 10)],
  [/zucchero monodose/i, svg(r(14, 26, 62, 44, '#f3e6c4', 2, 'transform="rotate(-10 45 48)"') + r(24, 40, 62, 44, '#f8efd2', 2, line) + t(55, 53, 'Italia Zuccheri', 6.6, '#1f4d2b') + t(55, 67, '100%', 12, '#c8202c') + t(55, 77, 'ITALIANO', 8, '#c8202c'))],
  [/tè verde/i, tea('#58735a', '#fff', 'Green', 'Tea')],
  [/earl grey/i, tea('#f0c97c', '#3a2a10', 'Earl', 'Grey')],
  [/tè nero/i, tea('#d92f55', '#fff', 'English', 'Breakfast')]];

export const art = name => ART.find(([re]) => re.test(name))?.[1] || '';
