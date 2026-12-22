// Product pictures: your own photo, else a drawing that looks like it, else an icon.
import { esc } from '../data.js';
import { art } from './art.js';

const BY_NAME = [[/latte/i, '🥛'], [/yogurt/i, '🥣'], [/burro/i, '🧈'], [/acqua/i, '💧'], [/caff|orzo|ginseng/i, '☕'], [/^tè/i, '🍵'], [/cioccolat|ciobar/i, '🍫'],
  [/ananas/i, '🍍'], [/ace$/i, '🧃'], [/succh?[io]|arance/i, '🍊'], [/sciroppo/i, '🍁'], [/donut/i, '🍩'], [/ricotta|mozzarell/i, '🧀'], [/coca|fanta|schweppes|red bull/i, '🥤'], [/birra/i, '🍺'], [/champagne|prosecco|franciacorta|mumm|moët/i, '🍾'], [/pollo/i, '🍗'], [/pesce/i, '🐟'],
  [/carne|bresaola|tacchino/i, '🥩'], [/salame|prosciutto|mortadella|speck/i, '🥓'], [/formagg|philadelphia/i, '🧀'], [/verdure/i, '🥦'], [/patate/i, '🥔'], [/funghi/i, '🍄'],
  [/pasta/i, '🍝'], [/riso/i, '🍚'], [/salse/i, '🥫'], [/surgelat/i, '🧊'], [/zucchero/i, '🍬'], [/bicchier/i, '🥤'], [/crostini/i, '🍞'], [/muffin/i, '🧁'],
  [/pancake/i, '🥞'], [/ciambell|torte|dessert/i, '🍰']];
const BY_CATEGORY = [[/vini/i, '🍷'], [/distillati/i, '🥃']];
export const icon = (name, category = '') => (BY_CATEGORY.find(([r]) => r.test(category)) || BY_NAME.find(([r]) => r.test(name)) || [0, '📦'])[1];
export const picture = (data, p, category) => {
  const own = data.images[p.id];
  return own ? `<img class="pr-pic" src="${esc(own)}" alt="">` : art(p.name_it) || `<span class="pr-pic" aria-hidden="true">${icon(p.name_it, category)}</span>`;
};
// square cut from the middle, small enough to keep in the database (about 15 KB)
export function shrink(file, size = 320) {
  return new Promise((done, fail) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas'); c.width = c.height = Math.min(size, s);
      c.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); done(c.toDataURL('image/jpeg', 0.75));
    };
    img.onerror = () => { URL.revokeObjectURL(url); fail(new Error('Foto non leggibile · Cannot read this photo')); };
    img.src = url;
  });
}
