// シナリオの自動チェック
// 使い方：node tools/check.mjs
//  - 場面のつながりに誤りがないか（存在しない場面へのジャンプ、使われていない場面）
//  - 選べる選択肢がなくなる「行き止まり」がないか
//  - すべてのエンディングに到達できるか
//  - 文章のルール（「しおり」「栞」を使わない、全角数字を使わない）
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const Logic = require('../js/logic.js');

import { readdirSync } from 'node:fs';
const dir = new URL('../scenario/', import.meta.url).pathname;
const files = process.argv[2] ? [process.argv[2]] : readdirSync(dir).filter((f) => f.endsWith('.js')).sort().map((f) => dir + f);
const sandbox = { window: {} };
for (const f of files) vm.runInNewContext(readFileSync(f, 'utf8'), sandbox);
let failed = false;
for (const CH of sandbox.window.SCENARIOS) {
console.log(`\n===== ${CH.title} =====`);
const S = CH.scenes;

const errors = [];
const warn = [];

// ---- 1. つながりの確認 ----
const targets = (sc) => [
  sc.next,
  ...(sc.choices || []).map((c) => c.to),
  ...(sc.route || []).map((r) => r.to),
  sc.present?.right,
  sc.present?.wrong,
].filter(Boolean);

for (const [id, sc] of Object.entries(S)) {
  const kinds = ['next', 'choices', 'route', 'present', 'ending'].filter((k) => sc[k]);
  if (kinds.length !== 1) errors.push(`場面 ${id}：終わり方が${kinds.length}個あります（${kinds.join(',')}）`);
  for (const t of targets(sc)) if (!S[t]) errors.push(`場面 ${id}：存在しない場面「${t}」へ進もうとしています`);
  if (sc.ending && !CH.endings[sc.ending]) errors.push(`場面 ${id}：エンディング「${sc.ending}」が定義されていません`);
  for (const raw of sc.lines || []) {
    const l = Logic.norm(raw);
    if (l.clue && !CH.clues[l.clue]) errors.push(`場面 ${id}：手がかり「${l.clue}」が定義されていません`);
    if (l.s && !CH.people[l.s]) errors.push(`場面 ${id}：人物「${l.s}」が定義されていません`);
    for (const p of l.show || []) if (!CH.people[p]) errors.push(`場面 ${id}：人物「${p}」が定義されていません`);
    const text = l.t || '';
    if (/しおり|栞/.test(text)) errors.push(`場面 ${id}：「しおり」が使われています → ${text}`);
    if (/[０-９]/.test(text)) errors.push(`場面 ${id}：全角数字があります → ${text}`);
  }
  for (const c of sc.choices || []) if (/[０-９]/.test(c.t)) errors.push(`場面 ${id}：選択肢に全角数字 → ${c.t}`);
  for (const a of sc.present?.answers || []) if (!CH.clues[a]) errors.push(`場面 ${id}：正解の手がかり「${a}」が定義されていません`);
}
for (const [k, c] of Object.entries(CH.clues))
  if (/しおり|栞|[０-９]/.test(c.name + c.desc)) errors.push(`手がかり ${k}：表記ルール違反`);

// ---- 2. 全部の進み方をためす（状態をすべて調べる） ----
const key = (st) => JSON.stringify([st.scene, [...st.clues].sort(), Object.keys(st.flags).sort(), st.vars]);
const clone = (st) => ({ ...st, clues: [...st.clues], flags: { ...st.flags }, vars: { ...st.vars } });

const start = Logic.newState(CH);
const seen = new Set();
const queue = [start];
const reachedScenes = new Set();
const endingCount = {};
const deadEnds = new Set();
let states = 0;

while (queue.length) {
  const st = queue.pop();
  const k = key(st);
  if (seen.has(k)) continue;
  seen.add(k);
  if (++states > 2_000_000) { errors.push('状態が多すぎて調べきれません'); break; }

  const sc = S[st.scene];
  reachedScenes.add(st.scene);
  const after = clone(st);
  for (const raw of sc.lines || []) {
    const l = Logic.norm(raw);
    if (Logic.test(l.when, after)) Logic.applyLine(l, after);
  }

  const go = (to, mod) => { const n = clone(after); if (mod) mod(n); n.scene = to; queue.push(n); };

  if (sc.ending) { endingCount[sc.ending] = (endingCount[sc.ending] || 0) + 1; continue; }
  if (sc.next) { go(sc.next); continue; }
  if (sc.route) {
    const to = Logic.route(sc, after);
    if (!to) deadEnds.add(`${st.scene}（行き先が決まらない）`); else go(to);
    continue;
  }
  if (sc.choices) {
    const vis = Logic.visibleChoices(sc, after);
    if (!vis.length) { deadEnds.add(`${st.scene}（選べる選択肢がない）`); continue; }
    for (const c of vis) go(c.to, (n) => Logic.applyChoice(c, n));
    continue;
  }
  if (sc.present) {
    if (!after.clues.length) { deadEnds.add(`${st.scene}（手がかりが1つもない）`); continue; }
    const ok = after.clues.some((c) => sc.present.answers.includes(c));
    if (!ok) warn.push(`${st.scene}：正解の証拠を持たずに来られる進み方があります`);
    go(sc.present.right); // 正解したとき
    go(sc.present.wrong); // まちがえたとき
  }
}

for (const id of Object.keys(S)) if (!reachedScenes.has(id)) errors.push(`場面 ${id}：どこからも到達できません`);
for (const d of deadEnds) errors.push(`行き止まり：${d}`);
for (const e of Object.keys(CH.endings)) if (!endingCount[e]) errors.push(`エンディング ${e}（${CH.endings[e].title}）に到達できません`);

// ---- 3. 文字数（遊ぶ時間の目安） ----
let chars = 0;
for (const sc of Object.values(S)) for (const raw of sc.lines || []) chars += (Logic.norm(raw).t || '').length;

console.log(`場面：${Object.keys(S).length}個 / 調べた状態：${states}通り`);
console.log(`エンディング：${Object.keys(CH.endings).map((e) => `${e}${endingCount[e] ? '○' : '×'}`).join(' ')}`);
console.log(`本文の総文字数：${chars}字`);
[...new Set(warn)].forEach((w) => console.log('注意：' + w));
if (errors.length) {
  console.log(`NG：${errors.length}件`);
  errors.forEach((e) => console.log(' - ' + e));
  failed = true;
} else console.log('OK：行き止まりなし、全エンディング到達可能、表記ルール違反なし');
}
process.exit(failed ? 1 : 0);
