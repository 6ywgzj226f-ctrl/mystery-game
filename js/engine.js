// ノベルの進行（文字送り・選択肢・手帳・セーブ・エンディング）
(() => {
  const $ = (s) => document.querySelector(s);
  const CH = window.SCENARIOS[0]; // 第2章を足すときは、ここを章選びにする
  const SAVE_KEY = 'tbm_save_' + CH.id;
  const END_KEY = 'tbm_endings';
  const SET_KEY = 'tbm_settings';

  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  const settings = Object.assign({ sound: true, fast: false }, load(SET_KEY, {}));
  Sound.set(settings.sound);

  let st = null;        // 進行状況
  let lines = [];       // 今の場面の行
  let li = -1;          // 今の行
  let typing = false, timer = null, fullText = '';
  let mode = 'title';   // title / read / choice / modal / end
  let curSpeaker = null;

  // ---------- 表示 ----------
  function setBg(id) {
    if (!id) return;
    st.bg = id;
    $('#bg').innerHTML = Art.bg(id);
  }

  function setShow(ids) {
    st.show = ids.slice();
    const stage = $('#stage');
    const now = [...stage.children].map((e) => e.dataset.id);
    if (now.join() === ids.join()) return;
    stage.innerHTML = '';
    ids.forEach((id) => {
      const d = document.createElement('div');
      d.className = 'ch';
      d.dataset.id = id;
      d.style.setProperty('--scale', Art.scale(id));
      d.innerHTML = Art.person(id);
      stage.appendChild(d);
    });
  }

  function highlight(id) {
    document.querySelectorAll('.ch').forEach((e) => e.classList.toggle('talk', e.dataset.id === id));
  }

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 2200);
  }

  function showText(s, t) {
    $('#textbox').hidden = false;
    $('#choices').hidden = true;
    curSpeaker = s || null;
    $('#name').textContent = s ? (CH.people[s]?.name || s) : '';
    highlight(s);
    fullText = t;
    const el = $('#text');
    el.textContent = '';
    $('#next').classList.remove('on');
    typing = true;
    let i = 0;
    const speed = settings.fast ? 14 : 38;
    clearInterval(timer);
    timer = setInterval(() => {
      i++;
      el.textContent = fullText.slice(0, i);
      if (i >= fullText.length) finishTyping();
    }, speed);
  }

  function finishTyping() {
    clearInterval(timer);
    typing = false;
    $('#text').textContent = fullText;
    $('#next').classList.add('on');
  }

  // ---------- 進行 ----------
  function startScene(id) {
    const sc = CH.scenes[id];
    if (!sc) { console.error('場面がありません:', id); return; }
    st.scene = id;
    if (sc.bg) setBg(sc.bg);
    if (sc.show) setShow(sc.show);
    store(SAVE_KEY, st);
    lines = (sc.lines || []).map(Logic.norm);
    li = -1;
    mode = 'read';
    nextLine();
  }

  function nextLine() {
    for (li++; li < lines.length; li++) {
      const l = lines[li];
      if (!Logic.test(l.when, st)) continue;
      if (l.bg) setBg(l.bg);
      if (l.show) setShow(l.show);
      if (l.sfx) Sound.play(l.sfx);
      if (l.clue && !st.clues.includes(l.clue)) {
        Logic.applyLine(l, st);
        Sound.play('clue');
        toast('手帳に記録：' + CH.clues[l.clue].name);
      } else Logic.applyLine(l, st);
      if (l.t) { showText(l.s, l.t); return; }
    }
    endOfScene();
  }

  function endOfScene() {
    const sc = CH.scenes[st.scene];
    if (sc.next) return startScene(sc.next);
    if (sc.route) return startScene(Logic.route(sc, st));
    if (sc.choices) return showChoices(sc);
    if (sc.present) return openPresent(sc.present);
    if (sc.ending) return showEnding(sc.ending);
    console.error('行き止まり:', st.scene);
  }

  function showChoices(sc) {
    mode = 'choice';
    highlight(null);
    const box = $('#choices');
    box.innerHTML = '';
    if (sc.ask) {
      const a = document.createElement('div');
      a.className = 'ask';
      a.textContent = sc.ask;
      box.appendChild(a);
    }
    Logic.visibleChoices(sc, st).forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = c.t;
      b.onclick = (e) => {
        e.stopPropagation();
        Sound.play('choice');
        startScene(Logic.applyChoice(c, st));
      };
      box.appendChild(b);
    });
    $('#textbox').hidden = true;
    box.hidden = false;
    box.scrollTop = 0;
  }

  // ---------- 証拠を突きつける ----------
  function openPresent(p) {
    mode = 'modal';
    const list = st.clues
      .map((id) => `<button type="button" data-id="${id}">${CH.clues[id].name}<small>${CH.clues[id].desc}</small></button>`)
      .join('');
    openModal(`<h2>証拠を突きつける</h2><p class="sub">${p.prompt}</p><div class="pick">${list}</div>`, false);
    $('#modalBody').querySelectorAll('.pick button').forEach((b) => {
      b.onclick = () => {
        Sound.play('choice');
        closeModal();
        startScene(p.answers.includes(b.dataset.id) ? p.right : p.wrong);
      };
    });
  }

  // ---------- エンディング ----------
  function showEnding(id) {
    mode = 'end';
    Sound.play('ending');
    const seen = load(END_KEY, {});
    seen[id] = true;
    store(END_KEY, seen);
    localStorage.removeItem(SAVE_KEY);
    const e = CH.endings[id];
    const n = Object.keys(CH.endings).filter((k) => seen[k]).length;
    const total = Object.keys(CH.endings).length;
    $('#textbox').hidden = true;
    $('#choices').hidden = true;
    $('#topbar').hidden = true;
    openModal(
      `<div class="endcard"><div class="end">― END ―</div><h2>${e.title}</h2><p>${e.desc}</p>
       <div class="count">エンディング ${n} / ${total}</div>
       <div class="menu-list"><button type="button" id="eList">エンディング一覧</button>
       <button type="button" id="eTitle">タイトルへ</button></div></div>`,
      false
    );
    $('#eList').onclick = () => showEndingList(() => showEnding(id));
    $('#eTitle').onclick = () => { closeModal(); toTitle(); };
  }

  function showEndingList(back) {
    const seen = load(END_KEY, {});
    const ids = Object.keys(CH.endings);
    const n = ids.filter((k) => seen[k]).length;
    const items = ids.map((k) => {
      const e = CH.endings[k];
      return seen[k]
        ? `<div class="item"><div class="t">${e.title}</div><div class="d">${e.desc}</div></div>`
        : `<div class="item locked"><div class="t">？？？</div><div class="d">ヒント：${e.hint}</div></div>`;
    }).join('');
    openModal(`<h2>エンディング一覧</h2><p class="sub">${CH.title}　${n} / ${ids.length}</p>${items}`, true, back);
  }

  // ---------- 手帳 ----------
  function showNote(tab = 'clue') {
    const prev = mode;
    mode = 'modal';
    const clues = st.clues.length
      ? st.clues.map((id) => `<div class="item"><div class="t">${CH.clues[id].name}</div><div class="d">${CH.clues[id].desc}</div></div>`).join('')
      : '<p class="sub">まだ何も書かれていない。</p>';
    const people = Object.values(CH.people)
      .filter((p) => p.note)
      .map((p) => `<div class="item"><div class="t">${p.name}</div><div class="d">${p.note}</div></div>`).join('');
    openModal(
      `<h2>凛の手帳</h2><div class="tabs"><button type="button" data-tab="clue" class="${tab === 'clue' ? 'on' : ''}">手がかり（${st.clues.length}）</button>
       <button type="button" data-tab="people" class="${tab === 'people' ? 'on' : ''}">人物</button></div>
       ${tab === 'clue' ? clues : people}`,
      true,
      () => { mode = prev; }
    );
    $('#modalBody').querySelectorAll('.tabs button').forEach((b) => {
      b.onclick = () => { closeModal(true); showNote(b.dataset.tab); mode = 'modal'; };
    });
  }

  // ---------- メニュー ----------
  function showMenu() {
    const prev = mode;
    mode = 'modal';
    openModal(
      `<h2>メニュー</h2><div class="menu-list">
        <button type="button" id="mEnd">エンディング一覧</button>
        <button type="button" id="mSound">音：${settings.sound ? 'ON' : 'OFF'}</button>
        <button type="button" id="mSpeed">文字の速さ：${settings.fast ? 'はやい' : 'ふつう'}</button>
        <button type="button" id="mRestart">最初からやり直す</button>
        <button type="button" id="mTitle">タイトルへ戻る（自動セーブ済み）</button></div>`,
      true,
      () => { mode = prev; }
    );
    $('#mEnd').onclick = () => { closeModal(true); showEndingList(() => { mode = prev; }); mode = 'modal'; };
    $('#mSound').onclick = () => { toggleSound(); $('#mSound').textContent = '音：' + (settings.sound ? 'ON' : 'OFF'); };
    $('#mSpeed').onclick = () => {
      settings.fast = !settings.fast; store(SET_KEY, settings);
      $('#mSpeed').textContent = '文字の速さ：' + (settings.fast ? 'はやい' : 'ふつう');
    };
    $('#mRestart').onclick = () => {
      if (confirm('最初からやり直しますか？（今の進み具合は消えます。見たエンディングは残ります）')) {
        closeModal(true); newGame();
      }
    };
    $('#mTitle').onclick = () => { closeModal(true); toTitle(); };
  }

  // ---------- 小窓 ----------
  let onClose = null;
  function openModal(html, closable, cb) {
    $('#modalBody').innerHTML = html;
    $('#modalBody').scrollTop = 0;
    $('#modalClose').hidden = !closable;
    onClose = cb || null;
    $('#modal').hidden = false;
  }
  function closeModal(silent) {
    $('#modal').hidden = true;
    const cb = onClose; onClose = null;
    if (!silent && cb) cb();
  }
  $('#modalClose').onclick = (e) => { e.stopPropagation(); closeModal(); };
  $('#modal').addEventListener('click', (e) => e.stopPropagation());

  // ---------- タイトル ----------
  function toTitle() {
    mode = 'title';
    clearInterval(timer);
    $('#topbar').hidden = true;
    $('#textbox').hidden = true;
    $('#choices').hidden = true;
    $('#stage').innerHTML = '';
    $('#bg').innerHTML = Art.bg('lounge');
    $('#chTitle').innerHTML = CH.title.split('　').map((s, i) => (i ? `<span class="sub">${s}</span>` : `<small>${s}</small>`)).join('<br>');
    $('#btnContinue').disabled = !load(SAVE_KEY, null);
    $('#btnSound').textContent = '音：' + (settings.sound ? 'ON' : 'OFF');
    const seen = load(END_KEY, {});
    const n = Object.keys(CH.endings).filter((k) => seen[k]).length;
    $('#btnEndings').textContent = `エンディング一覧（${n} / ${Object.keys(CH.endings).length}）`;
    $('#title').hidden = false;
  }

  function begin() {
    $('#title').hidden = true;
    $('#topbar').hidden = false;
    $('#stage').innerHTML = '';
    if (st.bg) setBg(st.bg);
    if (st.show) setShow(st.show);
    startScene(st.scene);
  }

  function newGame() {
    st = Logic.newState(CH);
    localStorage.removeItem(SAVE_KEY);
    begin();
  }

  function toggleSound() {
    settings.sound = !settings.sound;
    Sound.set(settings.sound);
    store(SET_KEY, settings);
  }

  $('#btnNew').onclick = (e) => {
    e.stopPropagation(); Sound.init();
    if (load(SAVE_KEY, null) && !confirm('最初から始めますか？（つづきのデータは消えます）')) return;
    newGame();
  };
  $('#btnContinue').onclick = (e) => {
    e.stopPropagation(); Sound.init();
    st = load(SAVE_KEY, null);
    if (st) begin();
  };
  $('#btnEndings').onclick = (e) => { e.stopPropagation(); showEndingList(toTitle); };
  $('#btnSound').onclick = (e) => {
    e.stopPropagation(); Sound.init(); toggleSound();
    $('#btnSound').textContent = '音：' + (settings.sound ? 'ON' : 'OFF');
  };
  $('#btnNote').onclick = (e) => { e.stopPropagation(); showNote(); };
  $('#btnMenu').onclick = (e) => { e.stopPropagation(); showMenu(); };

  // 画面タップで文字送り
  $('#app').addEventListener('click', () => {
    Sound.init();
    if (mode !== 'read') return;
    if (typing) finishTyping();
    else nextLine();
  });

  toTitle();
})();
