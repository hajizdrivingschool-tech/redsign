// The quiz. Reads window.CATEGORIES, which the files in /data fill.
(function () {
  var BRAND = 'HijaziSchool'; // the name in the header (set '' to hide)
  var PART_SIZE = 30; // questions in each part: 1-30, 31-60, ...
  var CATEGORIES = window.CATEGORIES || [];
  var T = {
    title: 'أسئلة السياقة',
    headline: 'تمرّن على أسئلة السواقة قبل الامتحان',
    lead: 'سؤال. اختر قسماً، جاوب، واعرف الجواب الصحيح فوراً.',
    skip: 'انتقل إلى الأسئلة',
    dark: 'ليلي',
    light: 'نهاري',
    kept: 'نتائجك محفوظة على جهازك فقط.',
    resume: 'أكمل من حيث توقفت',
    home: 'كل الأقسام',
    question: 'سؤال',
    best: 'أفضل نتيجة',
    right: 'صح',
    wrong: 'خطأ',
    answered: 'جاوبت على',
    of: 'من',
    parts: 'أجزاء الأسئلة',
    sign: 'إشارة السير المطلوبة في السؤال',
    correct: 'الجواب الصحيح',
    yours: 'جوابك خطأ',
    result: 'نتيجتك',
    perfect: 'ممتاز! كل الأجوبة صحيحة.',
    mistakes: 'راجع أخطاءك ثم جرّب مرة ثانية.',
    left: 'أسئلة بلا جواب',
    fix: 'أعد الأسئلة الخطأ',
    retry: 'أعد هذا الجزء',
    next: 'ابدأ الأسئلة',
    review: 'أسئلتك الخطأ',
    flip: 'اقلبها',
    another: 'إشارة ثانية',
    guess: 'شو معنى هالإشارة؟',
    pause: 'أوقف الحركة',
    play: 'شغّل الحركة',
    sound: 'الصوت',
    luck: 'بالتوفيق في الامتحان!'
  };

  var root = document.getElementById('app');
  var homeScroll = 0;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var S = null; // the part that is open: { cat, part, only, items }

  // ---------- small helpers
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), x = a[i];
      a[i] = a[j]; a[j] = x;
    }
    return a;
  }
  // The browser may refuse to keep things. The quiz works without it
  function read(store, key) { try { return window[store].getItem(key); } catch (e) { return null; } }
  function keep(store, key, value) { try { window[store].setItem(key, value); } catch (e) {} }

  function slug(cat) { return cat.title.en.toLowerCase().replace(/[^a-z0-9]+/g, '-'); }
  function link(cat, part) { return '#/' + slug(cat) + '/' + (part + 1); }
  function partCount(cat) { return Math.ceil(cat.questions.length / PART_SIZE); }
  function partSize(cat, part) { return Math.min(PART_SIZE, cat.questions.length - part * PART_SIZE); }
  function partName(cat, part) { return (part * PART_SIZE + 1) + ' - ' + (part * PART_SIZE + partSize(cat, part)); }

  // The same key as the first design, so nobody loses a result
  function bestKey(cat, part) { return 'dq-best:' + cat.title.en + ':' + part; }
  function best(cat, part) { return Math.min(+read('localStorage', bestKey(cat, part)) || 0, partSize(cat, part)); }
  function bestOf(cat) {
    var sum = 0;
    for (var i = 0; i < partCount(cat); i++) sum += best(cat, i);
    return sum;
  }

  // ---------- day and night. js/theme.js sets it before the page is drawn
  function isDark() { return document.documentElement.dataset.theme === 'dark'; }
  function themeHTML() {
    return '<button type="button" class="chip theme" data-act="theme"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="' +
      (isDark() ? 'M10 5.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM9 0h2v3.5H9zM9 16.5h2V20H9zM0 9h3.5v2H0zM16.5 9H20v2h-3.5z' : 'M8 1a9 9 0 1 0 11 11A8 8 0 0 1 8 1Z') + '"/></svg>' + (isDark() ? T.light : T.dark) + '</button>';
  }

  // ---------- the road and the sign on the home page
  var moving = read('localStorage', 'dq-moving') !== 'no';
  var hero = null;
  // All the signs of the site, with the meaning from their own question. The first one is the stop sign
  var signs = [];
  CATEGORIES.forEach(function (c) {
    c.questions.forEach(function (q) { if (q.image) signs.push({ image: q.image, meaning: q.options[q.answer] }); });
  });
  shuffle(signs);
  signs.sort(function (a, b) { return /124 - /.test(b.image) - /124 - /.test(a.image); });

  function sceneHTML() {
    if (!signs.length) return '';
    return '<div class="scene' + (moving ? '' : ' still') + '"><i class="hills far"></i><i class="hills"></i>' +
      '<div class="stand"><img src="' + esc(signs[0].image) + '" alt=""></div>' +
      ['practical', 'small-bus', 'motorcycles', 'trucks'].map(function (name) { return '<img class="vehicle" src="images/categories/' + name + '.svg" alt="">'; }).join('') +
      '</div><div class="wrap controls"><p role="status">' + T.guess + '</p><button type="button" class="chip" data-act="flip">' + T.flip + '</button><button type="button" class="chip" data-act="another">' + T.another + '</button>' +
      (calm.matches ? '' : '<button type="button" class="chip" data-act="move">' + (moving ? T.pause : T.play) + '</button>') + '</div>';
  }
  function startHero() {
    var box = root.querySelector('.stand');
    if (!box) return;
    var my = hero = { at: 0, back: false, model: null };
    // The picture is there at once. The 3D sign takes its place only when it comes quickly
    var net = navigator.connection || {};
    if (calm.matches || net.saveData || /2g/.test(net.effectiveType || '')) return;
    var since = Date.now();
    import('./sign3d.js').then(function (m) {
      if (hero !== my || Date.now() - since > 8000) return;
      var model = m.start(box, { onSide: function (back) { my.back = back; sayMeaning(); } });
      return model.show(signs[my.at], true).then(function () {
        if (hero !== my) return model.stop();
        my.model = model;
        model.move(moving);
        box.classList.add('ready');
      }, function () { model.stop(); });
    }).catch(function () {}); // no WebGL: the picture stays
  }
  function stopHero() {
    if (hero && hero.model) hero.model.stop();
    hero = null;
  }
  function sayMeaning() {
    var line = root.querySelector('.controls p');
    if (line) line.textContent = hero.back ? signs[hero.at].meaning : T.guess;
  }
  function heroAct(name) {
    if (name === 'move') {
      moving = !moving;
      keep('localStorage', 'dq-moving', moving ? 'yes' : 'no');
      root.querySelector('.scene').classList.toggle('still', !moving);
      root.querySelector('[data-act=move]').textContent = moving ? T.pause : T.play;
      if (hero.model) hero.model.move(moving);
    } else if (name === 'flip') {
      if (hero.model) return hero.model.flip();
      hero.back = !hero.back;
      sayMeaning();
    } else {
      hero.at = (hero.at + 1) % signs.length;
      hero.back = false;
      sayMeaning();
      root.querySelector('.stand img').src = signs[hero.at].image;
      if (hero.model) hero.model.show(signs[hero.at]);
    }
  }

  // ---------- home
  function drawHome() {
    var last = parse(read('localStorage', 'dq-last') || '');
    var total = CATEGORIES.reduce(function (sum, c) { return sum + c.questions.length; }, 0);
    document.title = T.title;
    root.innerHTML =
      '<button type="button" class="button yellow skip" data-act="skip">' + T.skip + '</button><header class="road"><div class="wrap">' +
      '<div class="bar"><p class="brand" dir="ltr">' + esc(BRAND) + '</p>' + themeHTML() + '</div>' +
      '<h1 tabindex="-1">' + T.headline + '</h1><p class="lead">' + total + ' ' + T.lead + '</p>' +
      (last ? '<a class="button yellow" href="' + link(last.cat, last.part) + '">' + T.resume + '<span>' + esc(last.cat.title.ar) + '، <bdi dir="ltr">' + partName(last.cat, last.part) + '</bdi></span></a>' : '') +
      '</div>' + sceneHTML() + '</header><main class="wrap home" id="main"><ul class="signs">' +
      CATEGORIES.map(function (cat) {
        var n = cat.questions.length, done = bestOf(cat);
        return '<li><a class="sign" href="' + link(cat, 0) + '"><span class="plate">' + (cat.image ? '<img src="' + esc(cat.image) + '" alt="" width="240" height="140">' : '') +
          '</span><span class="words"><b>' + esc(cat.title.ar) + '</b><span>' + n + ' سؤال</span>' +
          (done ? '<span class="done"><i style="--w:' + (done / n * 100) + '%"></i>' + T.right + ' ' + done + ' ' + T.of + ' ' + n + '</span>' : '') +
          '</span></a></li>';
      }).join('') +
      '</ul></main><footer class="road foot"><p class="wrap">' + T.luck + '<br>' + T.kept + '</p></footer>';
    startHero();
  }

  // ---------- one part
  function parse(hash) {
    var m = /^#\/([a-z0-9-]+)\/(\d+)$/.exec(hash);
    if (!m) return null;
    var cat = CATEGORIES.filter(function (c) { return slug(c) === m[1]; })[0], part = m[2] - 1;
    return cat && part >= 0 && part < partCount(cat) ? { cat: cat, part: part } : null;
  }
  // Answers stay after a refresh, until the browser tab is closed
  function stateKey() { return 'dq-now:' + S.cat.title.en + ':' + S.part; }
  function saveState() {
    if (!S.only) keep('sessionStorage', stateKey(), JSON.stringify(S.items));
  }
  function fresh(indexes) {
    return indexes.map(function (i) {
      return { i: i, order: shuffle(S.cat.questions[i].options.map(function (_, k) { return k; })), pick: null };
    });
  }
  function allOf(cat, part) {
    var out = [];
    for (var i = 0; i < partSize(cat, part); i++) out.push(part * PART_SIZE + i);
    return out;
  }
  function start(cat, part, again) {
    S = { cat: cat, part: part, only: false, items: null };
    var saved = null, all = allOf(cat, part);
    if (!again) try { saved = JSON.parse(read('sessionStorage', stateKey())); } catch (e) {}
    // Kept answers only count when the list of questions is still the same
    var fits = Array.isArray(saved) && saved.length === all.length && saved.every(function (x, k) {
      return x && x.i === all[k] && Array.isArray(x.order) && x.order.length === cat.questions[x.i].options.length;
    });
    S.items = fits ? saved : fresh(all);
    keep('localStorage', 'dq-last', link(cat, part));
    saveState();
  }
  function isRight(x) { return x.pick === S.cat.questions[x.i].answer; }
  function count() {
    var c = { right: 0, wrong: 0, all: S.items.length };
    S.items.forEach(function (x) { if (x.pick !== null) c[isRight(x) ? 'right' : 'wrong']++; });
    c.done = c.right + c.wrong;
    return c;
  }

  // Red, yellow and green. Yellow waits for an answer
  function lightHTML(x) {
    var on = x.pick === null ? 'wait' : isRight(x) ? 'go' : 'stop';
    return '<svg class="light ' + on + '" viewBox="0 0 26 62" aria-hidden="true"><rect width="26" height="62" rx="8"/><circle cx="13" cy="13" r="7.5"/><circle cx="13" cy="31" r="7.5"/><circle cx="13" cy="49" r="7.5"/></svg>';
  }

  // A short happy sound or a buzz. Android phones shake a little too
  var sound = read('localStorage', 'dq-sound') !== 'off';
  var audio = null;
  function tone(wave, from, start, long, loud) {
    var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + start;
    o.type = wave;
    o.frequency.value = from;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(loud, t + 0.01);
    g.gain.setValueAtTime(loud, t + long * 0.6);
    g.gain.linearRampToValueAtTime(0, t + long);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + long);
  }
  function buzz(right) {
    if (navigator.vibrate) navigator.vibrate(right ? 30 : [70, 50, 70]);
    if (!sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      if (right) { tone('sine', 660, 0, 0.1, 0.08); tone('sine', 880, 0.09, 0.16, 0.08); }
      else { tone('sawtooth', 130, 0, 0.13, 0.05); tone('sawtooth', 110, 0.17, 0.2, 0.05); }
    } catch (e) {}
  }

  function optionHTML(x, k) {
    var q = S.cat.questions[x.i], done = x.pick !== null, cls = '', mark = '';
    if (done && k === q.answer) { cls = ' ok'; mark = '<span class="mark">✓<span class="sr"> ' + T.correct + '</span></span>'; }
    else if (done && k === x.pick) { cls = ' bad'; mark = '<span class="mark">✕<span class="sr"> ' + T.yours + '</span></span>'; }
    // Answered buttons stay in the page, so the keyboard does not lose its place
    return '<button type="button" class="option' + cls + '" data-pick="' + k + '"' + (done ? ' aria-disabled="true"' : '') + '><span>' + esc(q.options[k]) + '</span>' + mark + '</button>';
  }
  function questionHTML(x, at) {
    var q = S.cat.questions[x.i];
    return '<li class="question" data-at="' + at + '"><h2 id="q' + x.i + '"><span class="number">' + (x.i + 1) + '</span><span><span class="sr">' + T.question + ': </span>' + esc(q.q) + '</span>' + lightHTML(x) + '</h2>' +
      (q.image ? '<img class="picture" loading="lazy" src="' + esc(q.image) + '" alt="' + T.sign + '">' : '') +
      '<div class="options" role="group" aria-labelledby="q' + x.i + '">' + x.order.map(function (k) { return optionHTML(x, k); }).join('') + '</div></li>';
  }
  function progressHTML() {
    var c = count();
    return '<div class="lane" aria-hidden="true"><i style="--w:' + (c.done / c.all * 100) + '%"></i></div><p role="status"><span>' + T.answered + ' ' + c.done + ' ' + T.of + ' ' + c.all +
      '</span><span class="tally"><b class="g">' + T.right + ' ' + c.right + '</b><b class="r">' + T.wrong + ' ' + c.wrong + '</b></span></p>';
  }
  function endHTML() {
    var c = count(), left = c.all - c.done, next = S.part + 1 < partCount(S.cat);
    return '<h2>' + (left ? T.left + ': ' + left : T.result + ': ' + c.right + ' ' + T.of + ' ' + c.all) + '</h2>' +
      (left ? '' : '<p>' + (c.wrong ? T.mistakes : T.perfect) + '</p>') + '<div class="actions">' +
      (c.wrong ? '<button type="button" class="button blue" data-act="fix">' + T.fix + ' (' + c.wrong + ')</button>' : '') +
      (next && !left ? '<a class="button' + (c.wrong ? '' : ' blue') + '" href="' + link(S.cat, S.part + 1) + '">' + T.next + ' <bdi dir="ltr">&nbsp;' + partName(S.cat, S.part + 1) + '</bdi></a>' : '') +
      '<button type="button" class="button" data-act="retry">' + T.retry + '</button><a class="button" href="#/">' + T.home + '</a></div>';
  }
  function drawPart() {
    var cat = S.cat, tabs = '';
    document.title = cat.title.ar + ' ' + partName(cat, S.part) + ' | ' + T.title;
    for (var i = 0; i < partCount(cat); i++)
      tabs += '<li><a href="' + link(cat, i) + '"' + (i === S.part ? ' aria-current="page"' : '') + '><bdi dir="ltr">' + partName(cat, i) + '</bdi><small>' +
        (best(cat, i) ? T.best + ' ' + best(cat, i) : '&nbsp;') + '</small></a></li>';
    root.innerHTML =
      '<button type="button" class="button yellow skip" data-act="skip">' + T.skip + '</button><header class="road small"><div class="wrap"><div class="bar"><a class="back" href="#/"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m8 4 6 6-6 6"/></svg>' + T.home + '</a><span class="tools"><button type="button" class="chip" data-act="sound" aria-pressed="' + sound + '"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 7h4l5-4v14l-5-4H2z"/><path class="waves" d="M13.5 6.5a5 5 0 0 1 0 7M16 4a8.5 8.5 0 0 1 0 12"/><path class="off" d="m13.5 7.5 5 5m0-5-5 5"/></svg>' + T.sound + '</button>' + themeHTML() + '</span></div><h1 tabindex="-1">' + esc(cat.title.ar) + '</h1></div></header>' +
      '<main class="wrap quiz" id="main">' + (partCount(cat) > 1 ? '<nav aria-label="' + T.parts + '"><ul class="parts">' + tabs + '</ul></nav>' : '') +
      (S.only ? '<p class="note">' + T.review + ': ' + S.items.length + '</p>' : '') +
      '<div class="progress">' + progressHTML() + '</div><ol class="questions">' + S.items.map(questionHTML).join('') + '</ol><section class="end">' + endHTML() + '</section></main>';
  }

  function pick(button) {
    var card = button.closest('.question'), x = S.items[+card.dataset.at];
    if (x.pick !== null) return;
    x.pick = +button.dataset.pick;
    var c = count();
    if (!S.only) {
      saveState();
      if (c.right > best(S.cat, S.part)) keep('localStorage', bestKey(S.cat, S.part), c.right);
    }
    var had = button.dataset.pick;
    card.classList.add('fresh', isRight(x) ? 'is-right' : 'is-wrong');
    card.querySelector('.light').outerHTML = lightHTML(x);
    buzz(isRight(x));
    card.querySelector('.options').innerHTML = x.order.map(function (k) { return optionHTML(x, k); }).join('');
    card.querySelector('[data-pick="' + had + '"]').focus({ preventScroll: true });
    root.querySelector('.progress').innerHTML = progressHTML();
    root.querySelector('.end').innerHTML = endHTML();
  }
  function toTop() {
    window.scrollTo(0, 0);
    root.querySelector('h1').focus({ preventScroll: true });
  }

  root.addEventListener('click', function (e) {
    var option = e.target.closest('[data-pick]'), act = e.target.closest('[data-act]');
    if (option) return pick(option);
    if (!act) return;
    if (act.dataset.act === 'skip') {
      root.querySelector('main a, main button').focus();
      return;
    }
    if (/^(flip|another|move)$/.test(act.dataset.act)) return heroAct(act.dataset.act);
    if (act.dataset.act === 'sound') {
      sound = !sound;
      keep('localStorage', 'dq-sound', sound ? 'on' : 'off');
      act.setAttribute('aria-pressed', sound);
      if (sound) buzz(true);
      return;
    }
    if (act.dataset.act === 'theme') {
      document.documentElement.dataset.theme = isDark() ? 'light' : 'dark';
      keep('localStorage', 'dq-theme', document.documentElement.dataset.theme);
      act.outerHTML = themeHTML();
      root.querySelector('.theme').focus({ preventScroll: true });
      return;
    }
    if (act.dataset.act === 'fix') {
      var wrong = S.items.filter(function (x) { return x.pick !== null && !isRight(x); }).map(function (x) { return x.i; });
      S.only = true;
      S.items = fresh(wrong);
    } else start(S.cat, S.part, true);
    drawPart();
    toTop();
  });

  // ---------- each part has its own address, so the phone's Back button works
  function route(first) {
    stopHero();
    var at = parse(location.hash);
    if (at) {
      if (!S) homeScroll = first === true ? 0 : homeScroll;
      start(at.cat, at.part);
      drawPart();
      if (first !== true) toTop();
    } else {
      S = null;
      drawHome();
      if (first !== true) {
        window.scrollTo(0, homeScroll);
        root.querySelector('h1').focus({ preventScroll: true });
      }
    }
  }
  window.addEventListener('scroll', function () { if (!S) homeScroll = window.scrollY; }, { passive: true });
  window.addEventListener('hashchange', route);
  route(true);
})();
