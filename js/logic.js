// 条件判定などの「ルール」部分。ブラウザと自動チェック（tools/check.mjs）の両方で使う
(function (root) {
  const Logic = {
    // cond の書き方：
    //   has:[手がかり…] すべて持っている / hasAny:[…] どれか持っている / lacksAny:[…] どれか持っていない
    //   flags:[…] すべて立っている / not:[…] どれも立っていない
    //   gte:{変数:数} 以上 / lt:{変数:数} 未満
    test(cond, st) {
      if (!cond) return true;
      const has = (id) => st.clues.includes(id);
      const flag = (f) => !!st.flags[f];
      if (cond.has && !cond.has.every(has)) return false;
      if (cond.hasAny && !cond.hasAny.some(has)) return false;
      if (cond.lacksAny && cond.lacksAny.every(has)) return false;
      if (cond.flags && !cond.flags.every(flag)) return false;
      if (cond.not && cond.not.some(flag)) return false;
      if (cond.gte) for (const k in cond.gte) if ((st.vars[k] || 0) < cond.gte[k]) return false;
      if (cond.lt) for (const k in cond.lt) if ((st.vars[k] || 0) >= cond.lt[k]) return false;
      return true;
    },

    newState(ch) {
      return { ch: ch.id, scene: ch.start, clues: [], flags: {}, vars: {}, bg: null, show: [] };
    },

    // 1行を {s, t, ...} の形にそろえる
    norm(l) {
      if (typeof l === 'string') return { t: l };
      if (Array.isArray(l)) return { s: l[0], t: l[1] };
      return l;
    },

    // 行に書かれた「手がかり入手」「フラグ」を反映する
    applyLine(l, st) {
      if (l.clue && !st.clues.includes(l.clue)) st.clues.push(l.clue);
      if (l.set) [].concat(l.set).forEach((f) => (st.flags[f] = true));
    },

    visibleChoices(scene, st) {
      return (scene.choices || []).filter(
        (c) => this.test(c.when, st) && !(c.once && st.flags['once:' + c.to])
      );
    },

    applyChoice(c, st) {
      if (c.once) st.flags['once:' + c.to] = true;
      if (c.set) [].concat(c.set).forEach((f) => (st.flags[f] = true));
      if (c.inc) st.vars[c.inc] = (st.vars[c.inc] || 0) + 1;
      if (c.add) for (const k in c.add) st.vars[k] = (st.vars[k] || 0) + c.add[k]; // 例：時間を5分進める
      return c.to;
    },

    route(scene, st) {
      for (const r of scene.route) if (this.test(r.when, st)) return r.to;
      return null;
    },
  };
  root.Logic = Logic;
  if (typeof module !== 'undefined') module.exports = Logic;
})(typeof window !== 'undefined' ? window : globalThis);
