// Tidebound Duel: a complete original card duel against the Kraken Keeper.
// Spend shells (energy) to play tide creatures, attack with them, use
// Guard / Rush / Rally / heal / draw / blast abilities, and bring the
// enemy hero from 20 life to 0 before they do the same to you.
// Plain DOM rendering, no network, no libraries. Sound is WebAudio synth.
(function () {
  'use strict';
  var CARDS = {};
  window.TIDE_CARDS.forEach(function (c) { CARDS[c.id] = c; });
  var app = document.getElementById('app');
  var overlay = document.getElementById('overlay');
  var params = new URLSearchParams(location.search);
  var shot = params.get('shot');
  var uid = 1;

  // --- tiny synth -------------------------------------------------------
  var audio = null;
  function tone(freq, dur, type) {
    if (shot) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      var o = audio.createOscillator(), g = audio.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.12, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
      o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
    } catch (e) { /* sound is optional */ }
  }

  // --- state ------------------------------------------------------------
  function makeDeck() {
    var deck = window.TIDE_DECK.map(function (id) { return id; });
    for (var i = deck.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = deck[i]; deck[i] = deck[j]; deck[j] = t;
    }
    return deck;
  }
  function side(name, glyph, heroClass) {
    return {
      name: name, glyph: glyph, heroClass: heroClass, life: 20, maxLife: 20,
      shells: 0, maxShells: 0, deck: makeDeck(), hand: [], board: [], fatigue: 0,
    };
  }
  var S = null;
  function newGame() {
    S = {
      player: side('You, the Tidecaller', '☀', ''),
      enemy: side('The Kraken Keeper', '♆', 'enemy'),
      turn: 0, phase: 'title', selected: null, log: '', winner: null,
    };
    for (var i = 0; i < 3; i++) { draw(S.player); draw(S.enemy); }
    draw(S.enemy); // the Keeper starts with one extra card
  }
  function draw(who) {
    if (!who.deck.length) {
      who.fatigue += 1; who.life -= who.fatigue;
      S.log = who.name + ' has no cards left and takes ' + who.fatigue + ' fatigue.';
      return;
    }
    if (who.hand.length < 8) who.hand.push(who.deck.pop());
  }
  function creature(cardId) {
    var c = CARDS[cardId];
    return {
      uid: uid++, card: c, atk: c.atk, hp: c.hp, maxHp: c.hp,
      ready: c.ability === 'rush', guard: c.ability === 'guard',
    };
  }

  // --- rules ------------------------------------------------------------
  function canPlay(who, cardId) {
    var c = CARDS[cardId];
    return who.shells >= c.cost && who.board.length < 5;
  }
  function playCard(who, foe, handIndex) {
    var cardId = who.hand[handIndex];
    var c = CARDS[cardId];
    who.hand.splice(handIndex, 1);
    who.shells -= c.cost;
    var m = creature(cardId);
    who.board.push(m);
    S.log = who.name + ' plays ' + c.name + ' (' + c.atk + '/' + c.hp + ').';
    tone(520, 0.15, 'triangle');
    if (c.ability === 'heal') { who.life = Math.min(who.maxLife, who.life + c.amount); S.log += ' +' + c.amount + ' life.'; }
    if (c.ability === 'draw') { for (var i = 0; i < c.amount; i++) draw(who); S.log += ' Draws ' + c.amount + '.'; }
    if (c.ability === 'blast') { foe.life -= c.amount; S.log += ' ' + c.amount + ' damage to ' + foe.name + '.'; tone(160, 0.25, 'sawtooth'); }
    if (c.ability === 'rally') {
      who.board.forEach(function (o) { if (o !== m) o.atk += 1; });
      S.log += ' The board rallies: +1 attack.';
    }
    checkEnd();
  }
  function guards(who) { return who.board.filter(function (m) { return m.guard; }); }
  function attack(attackerSide, defenderSide, m, target) {
    // target: a creature, or null for the hero
    m.ready = false;
    tone(220, 0.18, 'square');
    if (!target) {
      defenderSide.life -= m.atk;
      S.log = m.card.name + ' strikes ' + defenderSide.name + ' for ' + m.atk + '.';
    } else {
      target.hp -= m.atk;
      m.hp -= target.atk;
      S.log = m.card.name + ' (' + m.atk + '/' + m.hp + ') trades with ' +
        target.card.name + ' (' + target.atk + '/' + target.hp + ').';
    }
    [attackerSide, defenderSide].forEach(function (who) {
      who.board = who.board.filter(function (x) { return x.hp > 0; });
    });
    checkEnd();
  }
  function checkEnd() {
    if (S.winner) return;
    if (S.enemy.life <= 0) { S.winner = 'player'; S.phase = 'over'; tone(880, 0.5, 'triangle'); }
    else if (S.player.life <= 0) { S.winner = 'enemy'; S.phase = 'over'; tone(110, 0.6, 'sawtooth'); }
  }
  function beginTurn(who) {
    who.maxShells = Math.min(10, who.maxShells + 1);
    who.shells = who.maxShells;
    who.board.forEach(function (m) { m.ready = true; });
    draw(who);
  }

  // --- AI ---------------------------------------------------------------
  function aiTurn() {
    var ai = S.enemy, me = S.player;
    beginTurn(ai);
    render();
    var steps = [];
    // Play the most expensive affordable card, repeat while possible.
    var guardLoop = 0;
    while (guardLoop++ < 8) {
      var best = -1, bestCost = -1;
      ai.hand.forEach(function (id, i) {
        if (canPlay(ai, id) && CARDS[id].cost > bestCost) { best = i; bestCost = CARDS[id].cost; }
      });
      if (best < 0) break;
      (function (idx) { steps.push(function () { playCard(ai, me, idx); }); })(best);
      // Apply immediately to a shadow of hand/board is complex; instead
      // play for real now and only animate via the log between renders.
      playCard(ai, me, best);
      if (S.winner) break;
    }
    steps = [];
    // Attack: kill a Guard if forced, else take a favourable trade or face.
    ai.board.slice().forEach(function (m) {
      if (!m.ready || m.atk === 0 || S.winner) return;
      var g = guards(me);
      if (g.length) { attack(ai, me, m, g[0]); return; }
      var killable = me.board.filter(function (t) { return t.hp <= m.atk && t.atk >= 3; });
      if (killable.length && me.life > m.atk) attack(ai, me, m, killable[0]);
      else attack(ai, me, m, null);
    });
    if (!S.winner) {
      S.turn += 1;
      beginTurn(me);
      S.phase = 'player';
      S.log = 'Turn ' + S.turn + '. Your move, Tidecaller — ' + me.shells + ' shells.';
    }
    render();
  }

  // --- rendering ----------------------------------------------------------
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function cardHtml(c, opts) {
    opts = opts || {};
    var atk = opts.atk !== undefined ? opts.atk : c.atk;
    var hp = opts.hp !== undefined ? opts.hp : c.hp;
    return '<div class="card ' + (opts.cls || '') + '"' +
      (opts.data ? ' data-' + opts.data : '') + '>' +
      '<div class="cost">' + c.cost + '</div>' +
      '<div class="cname">' + esc(c.name) + '</div>' +
      '<div class="art" style="background:linear-gradient(150deg,' + c.hue + ',#0d2b3a)">' + c.glyph + '</div>' +
      '<div class="tribe">' + esc(c.tribe) + '</div>' +
      '<div class="text">' + esc(c.text) + '</div>' +
      '<div class="stats"><span class="atk">⚔ ' + atk + '</span>' +
      '<span class="hp' + (hp < c.hp ? ' hurt' : '') + '">♥ ' + hp + '</span></div></div>';
  }
  function heroRow(who, isEnemy) {
    var shells = '';
    for (var i = 0; i < who.maxShells; i++) shells += i < who.shells ? '●' : '○';
    var targetable = isEnemy && S.selected && !guards(S.enemy).length;
    return '<div class="hero-row">' +
      '<div class="portrait ' + who.heroClass + (targetable ? ' targetable' : '') + '"' +
      (isEnemy ? ' data-hero="enemy"' : '') + '>' + who.glyph + '</div>' +
      '<div><div class="hero-name">' + esc(who.name) + '</div>' +
      '<div class="hero-sub">' + who.deck.length + ' cards in deck · ' + who.hand.length + ' in hand</div></div>' +
      '<div class="life"><span class="shells">' + shells + '</span>' +
      '<span class="pill">♥ <b>' + Math.max(0, who.life) + '</b> / ' + who.maxLife + '</span></div></div>';
  }
  function boardHtml(who, isEnemy) {
    if (!who.board.length) {
      return '<div class="board' + (isEnemy ? ' enemy-board' : '') + '">' +
        '<div class="empty-note">' + (isEnemy ? 'The Keeper\'s side of the reef is empty… for now.' : 'Your reef is empty. Play a creature from your hand.') + '</div></div>';
    }
    var g = guards(S.enemy);
    var cards = who.board.map(function (m) {
      var cls = '';
      if (!isEnemy && S.phase === 'player' && m.ready && m.atk > 0) cls += ' ready';
      if (!isEnemy && S.selected === m.uid) cls += ' selected';
      if (!isEnemy && !m.ready) cls += ' sleeping';
      if (isEnemy && S.selected && (!g.length || m.guard)) cls += ' targetable';
      return cardHtml(m.card, { cls: cls, atk: m.atk, hp: m.hp, data: 'board="' + (isEnemy ? 'e' : 'p') + ':' + m.uid + '"' });
    }).join('');
    return '<div class="board' + (isEnemy ? ' enemy-board' : '') + '">' + cards + '</div>';
  }
  function handHtml() {
    var cards = S.player.hand.map(function (id, i) {
      var ok = S.phase === 'player' && canPlay(S.player, id);
      return cardHtml(CARDS[id], { cls: ok ? 'playable' : 'unplayable', data: 'hand="' + i + '"' });
    }).join('');
    return '<div class="hand">' + (cards || '<div class="empty-note">No cards in hand.</div>') + '</div>';
  }
  function render() {
    if (S.phase === 'title') { renderTitle(); return; }
    overlay.classList.add('hidden');
    app.innerHTML =
      heroRow(S.enemy, true) +
      boardHtml(S.enemy, true) +
      '<div class="midbar"><div id="log">' + esc(S.log) + '</div>' +
      (S.phase === 'player'
        ? '<button id="endturn">End turn ⏵</button>'
        : '<button disabled>' + (S.phase === 'over' ? 'Duel over' : 'Keeper is thinking…') + '</button>') +
      '</div>' +
      boardHtml(S.player, false) +
      heroRow(S.player, false) +
      handHtml();
    var btn = document.getElementById('endturn');
    if (btn) btn.onclick = function () {
      S.selected = null; S.phase = 'enemy'; S.log = 'The Kraken Keeper stirs…'; render();
      setTimeout(aiTurn, shot ? 0 : 650);
    };
    app.querySelectorAll('[data-hand]').forEach(function (el) {
      el.onclick = function () {
        if (S.phase !== 'player') return;
        var i = Number(el.getAttribute('data-hand'));
        if (!canPlay(S.player, S.player.hand[i])) { S.log = 'Not enough shells, or your reef is full (5).'; render(); return; }
        S.selected = null;
        playCard(S.player, S.enemy, i);
        render();
      };
    });
    app.querySelectorAll('[data-board]').forEach(function (el) {
      el.onclick = function () {
        if (S.phase !== 'player') return;
        var parts = el.getAttribute('data-board').split(':');
        var uidv = Number(parts[1]);
        if (parts[0] === 'p') {
          var m = S.player.board.filter(function (x) { return x.uid === uidv; })[0];
          if (m && m.ready && m.atk > 0) {
            S.selected = S.selected === uidv ? null : uidv;
            S.log = S.selected ? m.card.name + ' is ready — choose a target.' : 'Deselected.';
            render();
          }
        } else if (S.selected) {
          var atkM = S.player.board.filter(function (x) { return x.uid === S.selected; })[0];
          var defM = S.enemy.board.filter(function (x) { return x.uid === uidv; })[0];
          var g = guards(S.enemy);
          if (g.length && !defM.guard) { S.log = 'A Guard blocks the way — attack it first.'; render(); return; }
          S.selected = null;
          attack(S.player, S.enemy, atkM, defM);
          render();
        }
      };
    });
    var hero = app.querySelector('[data-hero]');
    if (hero) hero.onclick = function () {
      if (S.phase !== 'player' || !S.selected) return;
      if (guards(S.enemy).length) { S.log = 'A Guard blocks the way — attack it first.'; render(); return; }
      var atkM = S.player.board.filter(function (x) { return x.uid === S.selected; })[0];
      S.selected = null;
      attack(S.player, S.enemy, atkM, null);
      render();
    };
    if (S.phase === 'over') renderEnd();
  }
  function fanHtml() {
    return '<div class="fan">' + ['kraken', 'leviathan', 'shark'].map(function (id) {
      return cardHtml(CARDS[id]);
    }).join('') + '</div>';
  }
  function renderTitle() {
    app.innerHTML = '';
    overlay.classList.remove('hidden');
    overlay.innerHTML = '<div><h1>⚓ Tidebound Duel</h1>' +
      '<h2>A card duel on the reef against the Kraken Keeper</h2>' +
      fanHtml() +
      '<p>Spend <b>shells</b> to play tide creatures (cost top-left, ⚔ attack / ♥ health below). ' +
      'Click a ready creature, then a target. <b>Guard</b> must be attacked first, <b>Rush</b> attacks at once, ' +
      '<b>Rally</b> strengthens your board. First hero to 0 life loses — the Keeper starts at 20, same as you.</p>' +
      '<button id="start">Begin the duel</button></div>';
    document.getElementById('start').onclick = startDuel;
  }
  function renderEnd() {
    var won = S.winner === 'player';
    overlay.classList.remove('hidden');
    overlay.innerHTML = '<div><h1>' + (won ? '☀ The Tide Is Yours' : '♆ The Deep Claims You') + '</h1>' +
      '<h2>' + (won ? 'The Kraken Keeper bows and returns to the trench.' : 'The Keeper keeps the reef… this time.') + '</h2>' +
      fanHtml() +
      '<div class="score-line">Final life — You ♥ ' + Math.max(0, S.player.life) +
      ' · Kraken Keeper ♥ ' + Math.max(0, S.enemy.life) + ' · ' + S.turn + ' turns</div>' +
      '<button id="again">Duel again</button></div>';
    document.getElementById('again').onclick = function () { newGame(); startDuel(); };
  }
  function startDuel() {
    S.phase = 'player'; S.turn = 1;
    beginTurn(S.player);
    S.log = 'Turn 1. Play a creature, then click it to attack. End turn when done.';
    render();
  }

  // --- screenshot presets (real game states, for the dossier) -----------
  function preset(kind) {
    newGame();
    S.phase = 'player'; S.turn = 6;
    S.player.maxShells = 6; S.player.shells = 3; S.player.life = 14;
    S.enemy.maxShells = 6; S.enemy.shells = 0; S.enemy.life = 11;
    S.player.hand = ['shark', 'anemone', 'otter', 'crab'];
    S.enemy.hand = ['ray', 'urchin'];
    S.player.board = [creature('turtle'), creature('seal'), creature('squid')];
    S.player.board[1].atk += 1;
    S.enemy.board = [creature('kraken'), creature('mussel'), creature('eel')];
    S.enemy.board[0].hp = 4;
    S.log = 'Turn 6. Your Drum Seal rallied the reef — Ledger Shark waits in hand.';
    if (kind === 'win') { S.enemy.life = 0; S.winner = 'player'; S.phase = 'over'; }
    if (kind === 'loss') { S.player.life = 0; S.winner = 'enemy'; S.phase = 'over'; }
    if (kind === 'title') { S.phase = 'title'; }
    render();
  }

  newGame();
  if (shot) preset(shot);
  else render();
})();
