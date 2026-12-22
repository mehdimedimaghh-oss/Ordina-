import { getLang } from '../i18n.js';
export const L = (en, it) => (getLang() === 'it' ? it : en);
