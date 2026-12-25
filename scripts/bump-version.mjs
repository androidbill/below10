// Sets the next version in VERSION: year.month.day.number, the number starting again at 01 each day.
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../VERSION', import.meta.url);
const now = new Date();
const two = (n) => String(n).padStart(2, '0');
const today = `${now.getFullYear()}.${two(now.getMonth() + 1)}.${two(now.getDate())}`;

let last = '';
try { last = readFileSync(file, 'utf8').trim(); } catch { /* first time */ }
const number = last.startsWith(`${today}.`) ? Number(last.split('.')[3]) + 1 : 1;
const next = `${today}.${two(number)}`;
writeFileSync(file, next + '\n');
console.log(next);
