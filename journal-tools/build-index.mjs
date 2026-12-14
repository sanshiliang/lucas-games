// 扫描 journal/<spotId>/*.json（侧车文件），生成 journal/index.json。无共享写入，所以不会冲突。
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const root = process.argv[2] || 'journal';
const spots = {};
if (existsSync(root)) for (const sid of readdirSync(root, { withFileTypes: true })) {
  if (!sid.isDirectory()) continue;
  const bat = {};
  for (const f of readdirSync(join(root, sid.name))) {
    if (!f.endsWith('.json')) continue;
    let m; try { m = JSON.parse(readFileSync(join(root, sid.name, f), 'utf8')); } catch { continue; }
    if (!m.photo || !existsSync(join(root, sid.name, m.photo))) continue;
    const k = m.batch || m.photo;
    const e = bat[k] ||= { batch: k, date: m.date, uploader: m.uploader, note: m.note || '', photos: [] };
    if (m.legacy) e.legacy = true;
    e.photos.push({ f: m.photo, t: m.thumb && existsSync(join(root, sid.name, m.thumb)) ? m.thumb : m.photo, w: m.w, h: m.h });
  }
  const L = Object.values(bat);
  for (const e of L) e.photos.sort((a, b) => (a.f < b.f ? -1 : 1));
  L.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.batch < b.batch ? 1 : -1));
  if (L.length) spots[sid.name] = L;
}
// updated 取最新条目的时间，内容不变时不会产生新提交
const all = Object.values(spots).flat();
const updated = all.map((e) => e.batch).sort().pop() || '';
writeFileSync(join(root, 'index.json'), JSON.stringify({ updated, spots }));
console.log('journal/index.json:', all.length, 'entries,', Object.keys(spots).length, 'spots');
