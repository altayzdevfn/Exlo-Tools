/* Exlo Tools — panel logic */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var ICONS = window.EXLO_ICONS, TOOLS = window.EXLO_TOOLS, TABS = window.EXLO_TABS;
  var cep = window.__adobe_cep__;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- storage ---------------- */
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('exlo.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('exlo.' + k, JSON.stringify(v)); } catch (e) { } }
  };
  if (store.get('pro', false)) document.body.classList.add('pro');
  var state = {
    tab: store.get('tab', 'glass'),
    favs: store.get('favs', ['liquidGlass']),
    opts: store.get('opts', {}),
    runs: 0,
    query: ''
  };

  /* ---------------- host bridge ---------------- */
  function evalJSX(code) {
    return new Promise(function (resolve) {
      if (!cep) { setTimeout(function () { resolve(mockHost(code)); }, 380 + Math.random() * 300); return; }
      cep.evalScript(code, function (r) { resolve(r); });
    });
  }
  function mockHost(code) {
    if (code.indexOf('ExloTools.info') === 0) return 'OK|Preview Comp|1920x1080|30.00|1';
    if (code.indexOf('ExloTools.ping') === 0) return 'OK|preview';
    if (code.indexOf('ExloTools.effects') === 0) return 'OK|' + JSON.stringify([['Deep Glow 2', 'PEDG2', 'Plugin Everything'], ['Saber', 'VIDEOCOPILOT Saber', 'Video Copilot'], ['Gaussian Blur', 'ADBE Gaussian Blur 2', 'Blur & Sharpen'], ['S_Glow', 'S_Glow', 'Sapphire Lighting']]);
    return 'OK|Preview mode. Open this panel inside After Effects to create for real.';
  }
  function parse(r) {
    if (typeof r !== 'string') return { ok: false, msg: 'No response from After Effects.' };
    if (r.indexOf('OK|') === 0) return { ok: true, msg: r.slice(3) };
    if (r.indexOf('ERR|') === 0) return { ok: false, msg: r.slice(4) };
    return { ok: false, msg: r === 'EvalScript error.' ? 'Script engine not loaded. Try reopening the panel.' : r };
  }
  function extensionPath() {
    var p = decodeURI(cep.getSystemPath('extension'));
    return /^file:\/\/\/[A-Za-z]:/.test(p) ? p.slice(8) : p.replace(/^file:\/\//, '');
  }
  function connect() {
    return evalJSX('ExloTools.ping()').then(function (r) {
      if (parse(r).ok || !cep) return true;
      // host.jsx didn't auto-load: load it manually
      var path = extensionPath() + '/jsx/host.jsx';
      return evalJSX('$.evalFile(' + JSON.stringify(path) + ')').then(function () {
        return evalJSX('ExloTools.ping()').then(function (r2) { return parse(r2).ok; });
      });
    });
  }

  /* ---------------- helpers ---------------- */
  function svg(name, cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24">' + (ICONS[name] || '') + '</svg>';
  }
  function rgb(h) { h = h.replace('#', ''); return parseInt(h.substr(0, 2), 16) + ',' + parseInt(h.substr(2, 2), 16) + ',' + parseInt(h.substr(4, 2), 16); }
  function cvars(c) { return '--c:' + c + ';--cr:' + rgb(c); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toolById(id) { for (var i = 0; i < TOOLS.length; i++) if (TOOLS[i].id === id) return TOOLS[i]; }
  function optsFor(tool) {
    var o = {}, saved = state.opts[tool.id] || {};
    (tool.options || []).forEach(function (op) { o[op.key] = saved.hasOwnProperty(op.key) ? saved[op.key] : op.value; });
    return o;
  }

  /* ---------------- tabs ---------------- */
  function buildTabs() {
    var nav = $('#tabs');
    TABS.forEach(function (t) {
      var b = document.createElement('button');
      b.className = 'tab'; b.dataset.tab = t.id; b.textContent = t.name; b.setAttribute('role', 'tab');
      b.addEventListener('click', function () { setTab(t.id); });
      nav.appendChild(b);
    });
  }
  function moveIndicator() {
    var active = $('.tab.active'), ind = $('#tabIndicator');
    if (!active) { ind.style.opacity = 0; return; }
    ind.style.opacity = state.query ? 0 : 1;
    ind.style.width = active.offsetWidth + 'px';
    ind.style.transform = 'translateX(' + active.offsetLeft + 'px)';
    var nav = $('#tabs');
    var target = active.offsetLeft - nav.clientWidth / 2 + active.offsetWidth / 2;
    nav.scrollTo ? nav.scrollTo({ left: target, behavior: 'smooth' }) : (nav.scrollLeft = target);
  }
  function setTab(id) {
    var order = window.EXLO_TABS.map(function (t) { return t.id; });
    var dir = order.indexOf(id) > order.indexOf(state.tab) ? 1 : order.indexOf(id) < order.indexOf(state.tab) ? -1 : 0;
    $('#content').style.setProperty('--dir', dir);
    state.tab = id; store.set('tab', id);
    if (state.query) { state.query = ''; $('#search').value = ''; }
    document.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === id); });
    moveIndicator();
    render();
  }

  /* ---------------- render ---------------- */
  function visibleTools() {
    var q = state.query.trim().toLowerCase();
    if (q) return TOOLS.filter(function (t) { return (t.name + ' ' + t.desc + ' ' + t.tab).toLowerCase().indexOf(q) !== -1; });
    if (state.tab === 'favs') return TOOLS.filter(function (t) { return state.favs.indexOf(t.id) !== -1; });
    return TOOLS.filter(function (t) { return t.tab === state.tab; });
  }

  /* ---------- hero stages: one big looping preview for the best tool of a tab ---------- */
  var HERO_STAGES = (function () {
    var wv = '', pins = '', N = 64, beats = [6, 15, 24, 33, 42, 51, 60];
    for (var k = 0; k < N; k++) {
      var beat = beats.indexOf(k) !== -1, h = beat ? 40 + (k % 3) * 4 : 6 + Math.abs(Math.sin(k * 1.7) * 18 + Math.sin(k * .43) * 9);
      wv += '<i class="' + (beat ? 'hw hb2' : 'hw') + '" style="left:' + (8 + k * 5.2).toFixed(1) + 'px;height:' + h.toFixed(1) + 'px;margin-top:' + (-h / 2).toFixed(1) + 'px"></i>';
    }
    beats.forEach(function (k) { pins += '<i class="hpin" style="left:' + (8 + k * 5.2 + 0.5).toFixed(1) + 'px;--d:' + ((8 + k * 5.2) / 340 * 4).toFixed(2) + 's"></i>'; });
    var cards = [0, 1, 2].map(function (k) { return '<b class="hmc" style="--k:' + k + '"><i class="hmc-d"></i><i class="hmc-l"></i><i class="hmc-l s"></i></b>'; }).join('');
    return {
      reframe: ['hsr', '<b class="hr-f"><i class="hr-head"></i><i class="hr-body"></i></b><i class="hr-m l"></i><i class="hr-m r"></i><i class="hr-ph"></i><span class="hr-lb a">16:9</span><span class="hr-lb b">9:16</span>'],
      mo_smoothIn: ['hsm', cards],
      beatMarkers: ['hsb', '<i class="hb-tl"></i>' + wv + pins + '<i class="hb-ph"></i>']
    };
  })();
  function heroStage(t) {
    var H = HERO_STAGES[t.id];
    if (H) return '<div class="hero-stage hs ' + H[0] + '" aria-hidden="true">' + H[1] + '</div>';
    if (t.tab === 'text') {
      var words = ['Think', 'different.'], k = 0;
      return '<div class="hero-stage text-stage" aria-hidden="true"><div class="ts-line">' + words.map(function (w) {
        return '<span class="ts-w" style="--k:' + (k++) + '"><i class="ts-b">' + w + '</i><i class="ts-s">' + w + '</i></span>';
      }).join(' ') + '</div></div>';
    }
    return '<div class="hero-stage" aria-hidden="true">' +
      '<span class="hb hb1"></span><span class="hb hb2"></span><span class="hb hb3"></span>' +
      '<div class="lg-pane"><i class="lg-sheen"></i><b>Liquid Glass</b></div>' +
      '</div>';
  }
  function heroHTML(t) {
    return '<article class="hero card" data-id="' + t.id + '" style="' + cvars(t.color) + '" tabindex="0">' +
      heroStage(t) +
      '<div class="hero-info">' +
      '<div><div class="hero-kicker">' + svg('star', 'mini') + ' Featured · 1-click</div>' +
      '<h3>' + esc(t.name) + '</h3><p>' + esc(t.desc) + '</p></div>' +
      '<div class="hero-actions">' +
      '<button class="primary-btn run-btn"><span>' + (t.tab === 'text' ? 'Apply' : 'Create') + '</span></button>' +
      '<button class="icon-btn opt-btn" title="Options">' + svg('sliders') + '</button>' +
      '</div></div>' + favBtn(t) + '</article>';
  }
  function favBtn(t) {
    var on = state.favs.indexOf(t.id) !== -1;
    return '<button class="fav-btn' + (on ? ' on' : '') + '" title="Favorite" aria-label="Favorite">' + svg('star') + '</button>';
  }
  function cardHTML(t, i) {
    return '<article class="card tool" data-id="' + t.id + '" style="' + cvars(t.color) + ';--i:' + i + '" tabindex="0" title="' + esc(t.desc) + '">' +
      iconHTML(t) +
      '<div class="tool-text"><h3>' + esc(t.name) + (t.badge ? '<em>' + t.badge + '</em>' : '') + '</h3><p>' + esc(t.desc) + '</p></div>' +
      (t.options ? '<button class="opt-btn mini-btn" title="Options">' + svg('sliders') + '</button>' : '') +
      favBtn(t) +
      '<i class="shine"></i></article>';
  }

  function iconHTML(t) {
    if (!t.pv) return '<div class="tool-icon">' + svg(t.icon) + '</div>';
    if (t.pv.text) {
      var word = t.pv.text === 'decode' ? 'C0DE' : (t.pv.text === 'type' ? 'Type' : 'Text');
      return '<div class="tool-icon pv pv-t a-' + t.pv.text + '"><span>' + word.split('').map(function (ch, k) {
        return '<i style="--k:' + k + '">' + ch + '</i>';
      }).join('') + '</span></div>';
    }
    if (t.pv.scene) return '<div class="tool-icon pv pv-s s-' + t.pv.scene + (AUTO[t.pv.scene] ? ' auto' : '') + (t.pv.bg ? ' bg-' + t.pv.bg : '') + '">' + (SCENES[t.pv.scene] || '') + '</div>';
    return '<div class="tool-icon pv pv-b a-' + t.pv.box + '"><span class="pv-bg"></span><b></b></div>';
  }

  /* mini animated scenes shown in each card; they only move while the card is hovered */
  var BLOBS = '<i class="bl b-1"></i><i class="bl b-2"></i><i class="bl b-3"></i>';
  var CUR = '<svg class="cur" viewBox="0 0 24 24"><path d="M5 3v15l4-4 3 7 3-1.5-3-6.5h6L5 3z"/></svg>';
  var AUTO = {}; 'reframe safe punch silence lower3 chapter marker counter progress szoom recolor gfill duotone beats kick cuts captions float3d'.split(' ').forEach(function (k) { AUTO[k] = 1; });
  var SCENES = {
    chapter: '<span class="ch-n">01</span><span class="ch-t">Getting started</span>',
    lower3: '<i class="foot"></i><i class="l3-bar"></i><span class="l3-n">Alex Morgan</span><span class="l3-r">Motion Designer</span>',
    silence: '<b class="sg" style="left:4px"><i class="wv" style="left:0px;top:16.4px;height:5.2px"></i><i class="wv" style="left:2.2px;top:13.6px;height:10.9px"></i><i class="wv" style="left:4.4px;top:17.1px;height:3.9px"></i><i class="wv" style="left:6.6px;top:16.8px;height:4.5px"></i><i class="wv" style="left:8.8px;top:15.5px;height:7px"></i><i class="wv" style="left:11px;top:16.6px;height:4.9px"></i><i class="wv" style="left:13.2px;top:13.8px;height:10.3px"></i><i class="wv" style="left:15.4px;top:14.7px;height:8.7px"></i></b><i class="sgap" style="left:21px;width:8px"></i><b class="sg sg2" style="left:29px"><i class="wv" style="left:0px;top:14.1px;height:9.8px"></i><i class="wv" style="left:2.2px;top:17.4px;height:3.1px"></i><i class="wv" style="left:4.4px;top:13.8px;height:10.5px"></i><i class="wv" style="left:6.6px;top:16.2px;height:5.6px"></i><i class="wv" style="left:8.8px;top:16.7px;height:4.6px"></i><i class="wv" style="left:11px;top:15.8px;height:6.5px"></i></b><i class="sgap" style="left:42px;width:8px"></i><b class="sg sg3" style="left:50px"><i class="wv" style="left:0px;top:16.9px;height:4.2px"></i><i class="wv" style="left:2.2px;top:14.2px;height:9.6px"></i><i class="wv" style="left:4.4px;top:14.4px;height:9.1px"></i><i class="wv" style="left:6.6px;top:15.8px;height:6.3px"></i><i class="wv" style="left:8.8px;top:15.6px;height:6.9px"></i></b>',
    punch: '<b class="pn"><i class="pn-bg"></i><i class="pn-head"></i><i class="pn-body"></i></b><i class="pn-tick"></i>',
    safe: '<b class="ph-f"><i class="ph-z z1"></i><i class="ph-z z2"></i><i class="ph-z z3"></i></b>',
    reframe: '<i class="rf-bg"></i><i class="rf-fg"></i><i class="rf-fr"></i><i class="rf-land"></i>',
    glass: BLOBS + '<b class="gl"></b>',
    lens: '<span class="w">Liquid</span><b class="gl lensp"></b>',
    glassify: BLOBS + '<span class="gtxt">Aa</span>',
    glasstext: BLOBS + '<span class="gtxt sm">Glass</span><i class="sheen"></i>',
    frost: BLOBS + '<b class="gl frosty"></b>',
    gpill: BLOBS + '<b class="gl pillg"></b>',
    orb: BLOBS + '<b class="gl orbg"></b>',
    edges: '<b class="edgebox"></b>',
    glowbox: '<i class="gb-spin"></i><b class="gb-in">Text</b>',
    chip: '<b class="chipb"><span>Pill</span></b>',
    brackets: '<span class="w">Focus</span><i class="br tl"></i><i class="br tr"></i><i class="br bl"></i><i class="br brr"></i>',
    trail: '<svg viewBox="0 0 64 38"><defs><linearGradient id="trg" x1="0" x2="1"><stop offset="0" stop-color="#ff3f5a"/><stop offset="1" stop-color="#ff9a3d"/></linearGradient></defs><path class="trp" d="M-2 26 C10 4, 22 34, 34 18 S 56 6, 66 14"/></svg>',
    callout: '<i class="co-dot"></i><svg viewBox="0 0 64 38"><path class="cop" d="M10 30 L22 16 H52"/></svg><span class="co-t">LABEL</span>',
    cursor: '<b class="cbtn"></b><i class="ring"></i>' + CUR,
    accent: '<span class="w acc">so <em>easy</em></span>',
    recolor: '<i class="rc-logo"></i>',
    gfill: '<span class="gf2">Aa</span>',
    duotone: '<i class="dt2 dt-g"></i><i class="dt2 dt-d"></i>',
    marker: '<i class="mkb"></i><span class="mkt">key point</span>',
    counter: '<span class="cnt2"><span class="reel2"><i>0</i><i>1,204</i><i>2,481</i><i>3,950</i><i>5,137</i><i>6,620</i><i>8,902</i><i>9,731</i><i>10,000</i></span></span><span class="cntl">followers</span>',
    progress: '<span class="pgl">Exporting</span><i class="pg-t"></i><i class="pg-f2"></i>',
    szoom: '<b class="mw"><i class="mw-bar"></i><i class="mw-d" style="left:2px;background:#ff5f57"></i><i class="mw-d" style="left:5px;background:#febc2e"></i><i class="mw-d" style="left:8px;background:#28c840"></i><i class="mw-side"></i><i class="mw-row" style="--k:0"></i><i class="mw-row" style="--k:1"></i><i class="mw-row" style="--k:2"></i><i class="mw-btn"></i><svg class="mcur" viewBox="0 0 24 24"><path d="M5 3v15l4-4 3 7 3-1.5-3-6.5h6L5 3z"/></svg></b>',
    float3d: '<b class="card3d"><i></i><i></i><i></i></b>',
    camera: '<i class="cam-bg"></i><b class="cam-fg"></b>',
    proglow: '<span class="w glo">Glow</span>',
    neon: '<span class="w neo">Neon</span>',
    halo: '<b class="halo"></b>',
    sweep: '<span class="w sw">Shine</span><i class="sheen"></i>',
    shadow: '<b class="shb"></b>',
    rgb: '<span class="w rgbt">RGB</span>',
    mblur: '<b class="mb"></b>',
    gradient: '<i class="gradp"></i>',
    vignette: '<i class="vigp"></i>',
    grain: '<i class="grainp"></i>',
    shake: '<b class="shk"><i></i></b>',
    adjust: '<b class="adj a1"></b><b class="adj a2"></b><b class="adj a3"></b>',
    bg: '<i class="bgp"></i>',
    beats: '<i class="wv" style="left:4px;top:14.9px;height:8.2px"></i><i class="wv" style="left:6.2px;top:12.9px;height:12.1px"></i><i class="wv" style="left:8.4px;top:17.4px;height:3.1px"></i><i class="wv" style="left:10.6px;top:8px;height:22px"></i><i class="wv" style="left:12.8px;top:15.4px;height:7.1px"></i><i class="wv" style="left:15px;top:17.4px;height:3.1px"></i><i class="wv" style="left:17.2px;top:12.8px;height:12.5px"></i><i class="wv" style="left:19.4px;top:14.9px;height:8.1px"></i><i class="wv" style="left:21.6px;top:15.4px;height:7.2px"></i><i class="wv" style="left:23.8px;top:17.1px;height:3.8px"></i><i class="wv" style="left:26px;top:8px;height:22px"></i><i class="wv" style="left:28.2px;top:14.8px;height:8.5px"></i><i class="wv" style="left:30.4px;top:12.9px;height:12.1px"></i><i class="wv" style="left:32.6px;top:16.9px;height:4.2px"></i><i class="wv" style="left:34.8px;top:14.7px;height:8.6px"></i><i class="wv" style="left:37px;top:16.9px;height:4.2px"></i><i class="wv" style="left:39.2px;top:17.4px;height:3.2px"></i><i class="wv" style="left:41.4px;top:8px;height:22px"></i><i class="wv" style="left:43.6px;top:15.4px;height:7.1px"></i><i class="wv" style="left:45.8px;top:14.2px;height:9.6px"></i><i class="wv" style="left:48px;top:15.6px;height:6.9px"></i><i class="wv" style="left:50.2px;top:16.5px;height:5px"></i><i class="wv" style="left:52.4px;top:15.4px;height:7.1px"></i><i class="wv" style="left:54.6px;top:8px;height:22px"></i><i class="wv" style="left:56.8px;top:16px;height:6px"></i><i class="wv" style="left:59px;top:13.3px;height:11.3px"></i><i class="mkr" style="--x:10.6px;--k:0"></i><i class="mkr" style="--x:26px;--k:1"></i><i class="mkr" style="--x:41.4px;--k:2"></i><i class="mkr" style="--x:54.6px;--k:3"></i>',
    kick: '<span class="kk">DROP</span><i class="tl"></i><i class="tk" style="--x:14px"></i><i class="tk" style="--x:30px"></i><i class="tk" style="--x:46px"></i><i class="ph"></i>',
    cuts: '<i class="trk" style="--r:0"></i><i class="trk" style="--r:1"></i><i class="trk" style="--r:2"></i><i class="bl8" style="--x:12px"></i><i class="bl8" style="--x:28px"></i><i class="bl8" style="--x:44px"></i><i class="clp" style="--r:0;--x:12px;--c:#b4a9d6"></i><i class="clp" style="--r:1;--x:28px;--c:#9fc7bc"></i><i class="clp" style="--r:2;--x:44px;--c:#d6bf8c"></i>',
    captions: '<i class="foot"></i><span class="capw"><em style="--k:0">THIS</em> <em style="--k:1">IS</em> <em style="--k:2">HUGE</em></span>',
    bounce: '<b class="ball bnc"></b><i class="floor"></i>',
    loop: '<i class="orbit"></i><b class="ball lp"></b>',
    wiggle: '<b class="ball wg"></b>',
    floaty: '<b class="ball fl"></b>',
    spin: '<b class="sq spn"></b>',
    breathe: '<b class="ball br8"></b>',
    clear: '<span class="w fxw">fx</span><i class="strike"></i>',
    anchor: '<b class="anc-box"></b><i class="anc"></i>',
    null: '<b class="nul"></b><i class="kid k1"></i><i class="kid k2"></i>',
    stagger: '<i class="stg" style="--k:0"></i><i class="stg" style="--k:1"></i><i class="stg" style="--k:2"></i>',
    fill: '<b class="fillr"></b>',
    trim: '<i class="trimbar"></i><i class="tb l"></i><i class="tb r"></i>',
    rename: '<span class="w rn">Layer 1</span>',
    clean: '<i class="cl" style="--k:0"></i><i class="cl gone" style="--k:1"></i><i class="cl" style="--k:2"></i>',
    'ease-smooth': '<i class="track"></i><b class="ball ez" style="--ez:cubic-bezier(.45,0,.55,1)"></b>',
    'ease-expo': '<i class="track"></i><b class="ball ez" style="--ez:cubic-bezier(.87,0,.13,1)"></b>',
    'ease-snappy': '<i class="track"></i><b class="ball ez" style="--ez:cubic-bezier(.2,.9,.1,1)"></b>',
    'ease-linear': '<i class="track"></i><b class="ball ez" style="--ez:linear"></b>'
  };

  /* captions tile: ordinary subtitles */
  SCENES.captions = '<i class="bk"></i><span class="sub s1"><i>so we drove all night</i></span><span class="sub s2"><i>and it was worth it</i></span>'; AUTO.captions = 1;

  function render(quiet) {
    if (state.tab === 'plugins' && !state.query) return renderPlugins();
    if (state.tab === 'curves' && !state.query) return renderCurves();
    var list = visibleTools(), html = '', i = 0;
    var c = $('#content');
    if (!list.length) {
      html = '<div class="empty">' + svg(state.tab === 'favs' && !state.query ? 'star' : 'eraser') + '<p>' +
        (state.tab === 'favs' && !state.query ? 'No favorites yet.<br>Tap the ★ on any tool.' : 'No tools match “' + esc(state.query) + '”') + '</p></div>';
    } else {
      var hero = !state.query && list[0].featured ? list[0] : null;
      if (hero) html += heroHTML(hero);
      var group = null;
      html += '<div class="grid">';
      list.forEach(function (t) {
        if (t === hero) return;
        if (!state.query && t.group && t.group !== group) {
          group = t.group;
          html += '<div class="group-title">' + esc(group) + '</div>';
        }
        html += cardHTML(t, i++);
      });
      html += '</div>';
      if (state.tab === 'motion' && !state.query) html += hint('Select layers, put the playhead where it should start, click. Works on any layer. Hover a card to preview.');
      if (state.tab === 'text' && !state.query) html += hint('Select text layers and click. Every animation is expression-driven: change Duration / Stagger / Start in Effect Controls at any time.');
      if (state.tab === 'trans' && !state.query) html += hint('Put the playhead exactly on your cut, then click. The transition sits centred on the cut.');
      if (state.tab === 'glass' && !state.query) html += hint('Glass needs something behind it to bend. Put footage, a gradient or text underneath.');
      if (state.tab === 'expr' && !state.query) html += hint('Select properties in the timeline (e.g. Position, Rotation) first.');
      if (state.tab === 'edit' && !state.query) html += hint('Short form: Make Vertical works on the open comp. Punch-in Zooms use comp markers, so mark your cuts first (M). Long form: Remove Silences needs one selected clip with audio.');
    }
    if (quiet) { c.innerHTML = html; c.scrollTop = 0; return; }
    c.classList.remove('enter'); void c.offsetWidth; c.classList.add('enter');
    c.innerHTML = html;
    c.scrollTop = 0;
  }
  /* ---------------- curve editor ---------------- */
  var CURVE_PRESETS = [
    ['Apple', [0.32, 0.72, 0, 1]], ['Smooth', [0.45, 0, 0.55, 1]], ['Expo Out', [0.16, 1, 0.3, 1]], ['Expo In-Out', [0.87, 0, 0.13, 1]],
    ['Snappy', [0.2, 0.9, 0.1, 1]], ['Overshoot', [0.34, 1.56, 0.64, 1]], ['Anticipate', [0.68, -0.55, 0.27, 1]], ['Ease In', [0.7, 0, 0.84, 0]],
    ['Ease Out', [0.25, 1, 0.5, 1]], ['Slow Mo', [0.05, 0.95, 0.95, 0.05]], ['Linear', [0, 0, 1, 1]]
  ];
  var curve = store.get('curve', [0.32, 0.72, 0, 1]);
  var Y0 = -0.6, Y1 = 1.6; // visible value range
  function cx(x) { return 20 + x * 220; }
  function cy(y) { return 20 + (Y1 - y) / (Y1 - Y0) * 260; }
  function bezStr(c) { return c.map(function (v) { return String(+(+v).toFixed(2)); }).join(', '); }
  function renderCurves() {
    var c = $('#content');
    c.classList.remove('enter'); void c.offsetWidth; c.classList.add('enter');
    var custom = store.get('customCurves', []);
    var chips = CURVE_PRESETS.concat(custom.map(function (x) { return [x[0], x[1], true]; }));
    c.innerHTML =
      '<div class="section-title">Curve editor <span>drag the handles · applies to selected keyframes</span></div>' +
      '<div class="curve-card">' +
      '<svg id="curveSvg" class="curve-svg" viewBox="0 0 260 300">' +
      '<defs><linearGradient id="cg" x1="0" x2="1"><stop offset="0" stop-color="#ff6ef5"/><stop offset="1" stop-color="#9b5cff"/></linearGradient></defs>' +
      '<g class="cv-grid">' + [0, .25, .5, .75, 1].map(function (v) { return '<line x1="' + cx(v) + '" y1="20" x2="' + cx(v) + '" y2="280"/><line x1="20" y1="' + cy(v) + '" x2="240" y2="' + cy(v) + '"/>'; }).join('') + '</g>' +
      '<rect class="cv-box" x="' + cx(0) + '" y="' + cy(1) + '" width="220" height="' + (cy(0) - cy(1)) + '"/>' +
      '<line id="cvL1" class="cv-arm"/><line id="cvL2" class="cv-arm"/>' +
      '<path id="cvPath" class="cv-path"/>' +
      '<circle class="cv-end" cx="' + cx(0) + '" cy="' + cy(0) + '" r="4"/><circle class="cv-end" cx="' + cx(1) + '" cy="' + cy(1) + '" r="4"/>' +
      '<circle id="cvH1" class="cv-handle" r="8"/><circle id="cvH2" class="cv-handle" r="8"/>' +
      '</svg>' +
      '<div class="curve-side">' +
      '<div class="cv-preview"><span id="cvDot"></span></div>' +
      '<div class="cv-preview cv-scale"><span id="cvBox"></span></div>' +
      '<input id="cvText" class="txt mono" spellcheck="false">' +
      '<button class="ghost-btn" id="cvSave">Save curve</button>' +
      '</div></div>' +
      '<div class="cv-chips">' + chips.map(function (p, i) {
        return '<button class="cv-chip' + (p[2] ? ' mine' : '') + '" data-i="' + i + '" title="cubic-bezier(' + bezStr(p[1]) + ')">' +
          '<svg viewBox="0 0 24 24"><path d="M3 21C' + (3 + p[1][0] * 18) + ' ' + (21 - p[1][1] * 18) + ' ' + (3 + p[1][2] * 18) + ' ' + (21 - p[1][3] * 18) + ' 21 3"/></svg>' + esc(p[0]) + '</button>';
      }).join('') + '</div>' +
      '<button class="primary-btn wide" id="cvApply"><span>Apply to selected keyframes</span></button>' +
      hint('Select 2+ keyframes in the timeline, pick or drag a curve, click Apply. Overshoot / Anticipate push values past the keyframes, like a real spring.');
    var svgEl = $('#curveSvg');
    var draw = function () {
      var h1 = [cx(curve[0]), cy(curve[1])], h2 = [cx(curve[2]), cy(curve[3])];
      $('#cvH1').setAttribute('cx', h1[0]); $('#cvH1').setAttribute('cy', h1[1]);
      $('#cvH2').setAttribute('cx', h2[0]); $('#cvH2').setAttribute('cy', h2[1]);
      var L1 = $('#cvL1'), L2 = $('#cvL2');
      L1.setAttribute('x1', cx(0)); L1.setAttribute('y1', cy(0)); L1.setAttribute('x2', h1[0]); L1.setAttribute('y2', h1[1]);
      L2.setAttribute('x1', cx(1)); L2.setAttribute('y1', cy(1)); L2.setAttribute('x2', h2[0]); L2.setAttribute('y2', h2[1]);
      $('#cvPath').setAttribute('d', 'M' + cx(0) + ' ' + cy(0) + ' C' + h1.join(' ') + ' ' + h2.join(' ') + ' ' + cx(1) + ' ' + cy(1));
      if (document.activeElement !== $('#cvText')) $('#cvText').value = bezStr(curve);
      var ez = 'cubic-bezier(' + curve.join(',') + ')';
      $('#cvDot').style.animationTimingFunction = ez; $('#cvBox').style.animationTimingFunction = ez;
      // restart preview so the new curve shows immediately
      ['#cvDot', '#cvBox'].forEach(function (id) { var n = $(id); n.style.animationName = 'none'; void n.offsetWidth; n.style.animationName = ''; });
      store.set('curve', curve);
    };
    var dragging = null;
    var toVal = function (e) {
      var r = svgEl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 260, y = (e.clientY - r.top) / r.height * 300;
      return [Math.min(1, Math.max(0, (x - 20) / 220)), Math.min(Y1, Math.max(Y0, Y1 - (y - 20) / 260 * (Y1 - Y0)))];
    };
    svgEl.addEventListener('pointerdown', function (e) {
      if (e.target.id === 'cvH1' || e.target.id === 'cvH2') { dragging = e.target.id; svgEl.setPointerCapture(e.pointerId); e.target.classList.add('drag'); }
    });
    svgEl.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var v = toVal(e), o = dragging === 'cvH1' ? 0 : 2;
      curve[o] = +v[0].toFixed(3); curve[o + 1] = +v[1].toFixed(3);
      document.querySelectorAll('.cv-chip').forEach(function (b) { b.classList.remove('on'); });
      draw();
    });
    var end = function () { if (dragging) { $('#' + dragging).classList.remove('drag'); dragging = null; } };
    svgEl.addEventListener('pointerup', end); svgEl.addEventListener('pointercancel', end);
    $('#cvText').addEventListener('change', function (e) {
      var n = (e.target.value.match(/-?\d*\.?\d+/g) || []).map(Number);
      if (n.length === 4) { curve = [Math.min(1, Math.max(0, n[0])), n[1], Math.min(1, Math.max(0, n[2])), n[3]]; draw(); }
      else toast('Curve', 'Use 4 numbers, e.g. 0.32, 0.72, 0, 1', 'err');
    });
    document.querySelectorAll('.cv-chip').forEach(function (b) {
      b.addEventListener('click', function () {
        curve = chips[+b.dataset.i][1].slice();
        document.querySelectorAll('.cv-chip').forEach(function (x) { x.classList.toggle('on', x === b); });
        draw();
      });
      b.addEventListener('contextmenu', function (e) {
        var p = chips[+b.dataset.i]; if (!p[2]) return;
        e.preventDefault();
        store.set('customCurves', store.get('customCurves', []).filter(function (x) { return x[0] !== p[0]; }));
        toast('Curve', '"' + p[0] + '" removed.', 'ok', '#ff6ef5'); renderCurves();
      });
    });
    $('#cvSave').addEventListener('click', function () {
      var list = store.get('customCurves', []);
      list.push(['Mine ' + (list.length + 1), curve.slice()]);
      store.set('customCurves', list);
      toast('Curve saved', 'Right-click a saved curve to delete it.', 'ok', '#ff6ef5'); renderCurves();
    });
    $('#cvApply').addEventListener('click', function (e) {
      ripple($('#cvApply'), e);
      run({ id: 'curve', name: 'Curve', fn: 'applyCurve', color: '#ff6ef5' }, $('.curve-card'), { x1: curve[0], y1: curve[1], x2: curve[2], y2: curve[3] });
    });
    draw();
  }

  /* ---------------- plugin hub ---------------- */
  var effectsCache = null;
  function loadEffects() {
    if (effectsCache) return Promise.resolve(effectsCache);
    return evalJSX('ExloTools.effects()').then(function (raw) {
      var r = parse(raw);
      try { effectsCache = r.ok ? JSON.parse(r.msg) : []; } catch (e) { effectsCache = []; }
      return effectsCache;
    });
  }
  function isThirdParty(e) { return !/^(ADBE|CC |APC |AE\.|Adobe|SYNTHAP|ISL |VISINF)/i.test(e[1]); }
  function openURL(u) {
    if (window.cep && window.cep.util && window.cep.util.openURLInDefaultBrowser) window.cep.util.openURLInDefaultBrowser(u);
    else window.open(u, '_blank');
  }
  function renderPlugins() {
    var c = $('#content');
    c.classList.remove('enter'); void c.offsetWidth; c.classList.add('enter');
    c.innerHTML = '<div class="empty"><div class="spinner"></div><p>Scanning your installed effects…</p></div>';
    loadEffects().then(function (fxs) {
      if (state.tab !== 'plugins' || state.query) return;
      var third = fxs.filter(isThirdParty);
      var html = '<div class="section-title">Plugin Hub <span>' + third.length + ' third-party effects found</span></div><div class="plug-list">';
      (window.EXLO_PLUGINS || []).forEach(function (p, i) {
        var re = new RegExp(p.match, 'i'), hit = null;
        for (var k = 0; k < fxs.length; k++) if (re.test(fxs[k][0])) { hit = fxs[k]; break; }
        html += '<div class="plug card" style="--i:' + i + ';' + cvars(hit ? '#5cffb0' : '#9c93ad') + '" data-plug="' + i + '"' + (hit ? ' data-mn="' + esc(hit[1]) + '" data-name="' + esc(hit[0]) + '"' : '') + '>' +
          '<div class="plug-dot"></div><div class="plug-text"><b>' + esc(p.name) + '</b><span>' + esc(p.by) + ' · ' + esc(p.desc) + '</span></div>' +
          (hit ? '<button class="plug-btn apply">Apply</button>' : '<button class="plug-btn get">Get</button>') + '</div>';
      });
      html += '</div>';
      html += '<div class="section-title">Your effects <span>click to apply to selected layers</span></div>' +
        '<div class="search mini"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="fxFilter" placeholder="Filter installed effects…" spellcheck="false"></div>' +
        '<div class="fx-list" id="fxList"></div>';
      html += hint('Paid plugins have to be bought from their makers. "Get" opens the official page. Once installed, they show up here and apply in one click.');
      c.innerHTML = html;
      var list = third.length ? third : fxs;
      var draw = function (q) {
        q = (q || '').toLowerCase();
        var rows = list.filter(function (e) { return !q || (e[0] + ' ' + e[2]).toLowerCase().indexOf(q) !== -1; }).slice(0, 200);
        $('#fxList').innerHTML = rows.length ? rows.map(function (e) {
          return '<button class="fx-row" data-mn="' + esc(e[1]) + '" data-name="' + esc(e[0]) + '"><b>' + esc(e[0]) + '</b><span>' + esc(e[2] || '') + '</span></button>';
        }).join('') : '<p class="muted-row">No effects match.</p>';
      };
      draw('');
      $('#fxFilter').addEventListener('input', function (e) { draw(e.target.value); });
    });
  }
  function applyEffect(name, mn, el) {
    run({ id: 'plugin', name: name, fn: 'applyEffect', color: '#5cffb0' }, el, { matchName: mn, name: name });
  }

  function hint(t) { return '<div class="hint">' + svg('star', 'mini') + '<span>' + esc(t) + '</span></div>'; }

  /* ---------------- status bar ---------------- */
  var statusTimer = null;
  function setStatus(msg, kind) {
    var s = $('#statusMsg'), box = s && s.parentNode; if (!s) return;
    s.textContent = msg; box.className = 'status-msg flash' + (kind ? ' ' + kind : '');
    clearTimeout(statusTimer);
    statusTimer = setTimeout(function () { box.className = 'status-msg'; }, 6000);
  }

  /* ---------------- run ---------------- */
  function run(tool, el, overrides) {
    if (el && el.classList.contains('busy')) return Promise.resolve();
    var opts = Object.assign({}, optsFor(tool), tool.base || {}, overrides || {});
    var code = 'ExloTools.run(' + JSON.stringify(tool.fn) + ',' + JSON.stringify(opts) + ')';
    if (el) el.classList.add('busy');
    return evalJSX(code).then(function (raw) {
      var r = parse(raw);
      if (el) {
        el.classList.remove('busy');
        el.classList.add(r.ok ? 'done' : 'fail');
        setTimeout(function () { el.classList.remove('done', 'fail'); }, 1100);
      }
      if (r.ok) {
        state.runs++; setStatus(tool.name + ' applied', 'ok');
        if (el) burst(el, tool.color);
        toast(tool.name, r.msg, 'ok', tool.color);
      } else { setStatus(tool.name + ': ' + r.msg, 'err'); toast(tool.name, r.msg, 'err'); }
      refreshInfo();
    });
  }

  /* ---------------- options sheet ---------------- */
  var sheetTool = null;
  function openSheet(tool) {
    sheetTool = tool;
    var o = optsFor(tool);
    $('#sheetIcon').innerHTML = svg(tool.icon);
    $('#sheet').style.setProperty('--c', tool.color); $('#sheet').style.setProperty('--cr', rgb(tool.color));
    $('#sheetTitle').textContent = tool.name;
    $('#sheetDesc').textContent = tool.desc;
    $('#sheetRun span').textContent = tool.tab === 'create' ? 'Create' : 'Apply';
    var body = $('#sheetBody'); body.innerHTML = '';
    (tool.options || []).forEach(function (op, i) { body.appendChild(control(op, o[op.key], i)); });
    $('#sheet').classList.add('open'); $('#sheetBackdrop').classList.add('open');
    $('#sheet').setAttribute('aria-hidden', 'false');
  }
  function closeSheet() {
    $('#sheet').classList.remove('open'); $('#sheetBackdrop').classList.remove('open');
    $('#sheet').setAttribute('aria-hidden', 'true');
  }
  function saveOpt(key, val) {
    var s = state.opts[sheetTool.id] || (state.opts[sheetTool.id] = {});
    s[key] = val; store.set('opts', state.opts);
  }
  function fmt(v, op) {
    var d = op.step < 1 ? (String(op.step).split('.')[1] || '').length : 0;
    return Number(v).toFixed(d) + (op.unit || '');
  }
  var SWATCHES = ['#ffffff', '#000000', '#ff6ef5', '#9b5cff', '#3b82f6', '#5ce1ff', '#7affb0', '#ffe14d', '#ff9a3d', '#ff3f5a'];
  function control(op, val, i) {
    var row = document.createElement('div');
    row.className = 'ctl ctl-' + op.type; row.style.setProperty('--i', i);
    var lab = '<label>' + esc(op.label) + '</label>';
    if (op.type === 'range') {
      row.innerHTML = '<div class="ctl-top">' + lab + '<input class="num" type="text" value="' + fmt(val, op) + '"></div>' +
        '<input type="range" min="' + op.min + '" max="' + op.max + '" step="' + op.step + '" value="' + val + '">';
      var r = row.querySelector('input[type=range]'), n = row.querySelector('.num');
      var paint = function () { r.style.setProperty('--p', ((r.value - op.min) / (op.max - op.min) * 100) + '%'); };
      paint();
      r.addEventListener('input', function () { n.value = fmt(r.value, op); paint(); saveOpt(op.key, parseFloat(r.value)); });
      n.addEventListener('change', function () {
        var v = Math.min(op.max, Math.max(op.min, parseFloat(n.value) || 0));
        r.value = v; n.value = fmt(v, op); paint(); saveOpt(op.key, v);
      });
      n.addEventListener('focus', function () { n.select(); });
    } else if (op.type === 'color') {
      row.innerHTML = lab + '<div class="swatch-wrap"><input class="hexv" type="text" maxlength="7" spellcheck="false" value="' + esc(val) + '"><input type="color" value="' + esc(val) + '"></div>' +
        '<div class="swatches">' + SWATCHES.map(function (h) { return '<button class="sw' + (h.toLowerCase() === String(val).toLowerCase() ? ' on' : '') + '" data-h="' + h + '" style="background:' + h + '" title="' + h + '"></button>'; }).join('') + '</div>';
      var c = row.querySelector('input[type=color]'), hv = row.querySelector('.hexv');
      var setCol = function (h) {
        c.value = h; hv.value = h; saveOpt(op.key, h);
        row.querySelectorAll('.sw').forEach(function (b) { b.classList.toggle('on', b.dataset.h.toLowerCase() === h.toLowerCase()); });
      };
      c.addEventListener('input', function () { setCol(c.value); });
      hv.addEventListener('change', function () {
        var h = hv.value.trim(); if (h.charAt(0) !== '#') h = '#' + h;
        if (/^#[0-9a-f]{3}$/i.test(h)) h = '#' + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2) + h.charAt(3) + h.charAt(3);
        if (/^#[0-9a-f]{6}$/i.test(h)) setCol(h.toLowerCase()); else hv.value = c.value;
      });
      hv.addEventListener('focus', function () { hv.select(); });
      row.querySelector('.swatches').addEventListener('click', function (e) { var b = e.target.closest('.sw'); if (b) setCol(b.dataset.h); });
    } else if (op.type === 'toggle') {
      row.innerHTML = lab + '<button class="switch' + (val ? ' on' : '') + '" role="switch" aria-checked="' + !!val + '"><i></i></button>';
      var sw = row.querySelector('.switch');
      sw.addEventListener('click', function () {
        var on = !sw.classList.contains('on'); sw.classList.toggle('on', on); sw.setAttribute('aria-checked', on); saveOpt(op.key, on);
      });
    } else if (op.type === 'select') {
      row.innerHTML = lab + '<div class="seg">' + op.choices.map(function (ch) {
        return '<button data-v="' + esc(ch[0]) + '" class="' + (ch[0] === val ? 'on' : '') + '">' + esc(ch[1]) + '</button>';
      }).join('') + '</div>';
      row.querySelectorAll('.seg button').forEach(function (b) {
        b.addEventListener('click', function () {
          row.querySelectorAll('.seg button').forEach(function (x) { x.classList.toggle('on', x === b); });
          saveOpt(op.key, b.dataset.v);
        });
      });
    } else if (op.type === 'text') {
      row.innerHTML = lab + '<input class="txt" type="text" value="' + esc(val) + '" spellcheck="false">';
      var t = row.querySelector('input');
      t.addEventListener('input', function () { saveOpt(op.key, t.value); });
    }
    return row;
  }

  /* ---------------- effects: ripple, burst, toast ---------------- */
  function ripple(el, e) {
    if (reduceMotion) return;
    var r = el.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2;
    var d = document.createElement('span');
    d.className = 'ripple';
    d.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + ((e.clientX || r.left + r.width / 2) - r.left - s / 2) + 'px;top:' + ((e.clientY || r.top + r.height / 2) - r.top - s / 2) + 'px';
    el.appendChild(d);
    setTimeout(function () { d.remove(); }, 700);
  }
  function burst(el, color) {
    if (reduceMotion) return;
    var r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (var i = 0; i < 18; i++) {
      var p = document.createElement('i');
      p.className = 'particle';
      var a = Math.random() * Math.PI * 2, dist = 40 + Math.random() * 70, sz = 3 + Math.random() * 5;
      p.style.cssText = 'left:' + cx + 'px;top:' + cy + 'px;width:' + sz + 'px;height:' + sz + 'px;background:' + (i % 3 ? color : '#fff') +
        ';--dx:' + Math.cos(a) * dist + 'px;--dy:' + Math.sin(a) * dist + 'px';
      document.body.appendChild(p);
      (function (n) { setTimeout(function () { n.remove(); }, 900); })(p);
    }
  }
  function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

  function toast(title, msg, kind, color) {
    var box = $('#toasts');
    var t = document.createElement('div');
    t.className = 'toast ' + kind;
    if (color) { t.style.setProperty('--c', color); t.style.setProperty('--cr', rgb(color)); }
    t.innerHTML = '<div class="t-icon">' + (kind === 'ok'
      ? '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M12 8v5M12 16.5v.01"/><circle cx="12" cy="12" r="9"/></svg>') +
      '</div><div class="t-text"><b>' + esc(title) + '</b><span>' + esc(msg) + '</span></div><i class="t-bar"></i>';
    box.appendChild(t);
    while (box.children.length > 3) box.firstChild.remove();
    var life = kind === 'err' ? 5200 : 3400;
    t.style.setProperty('--life', life + 'ms');
    var kill = function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 350); };
    var timer = setTimeout(kill, life);
    t.addEventListener('click', function () { clearTimeout(timer); kill(); });
  }

  /* ---------------- comp info ---------------- */
  var lastInfo = '';
  var panelActive = false;
  document.body.classList.add('live'); // previews play until the mouse first leaves the panel
  document.addEventListener('mouseenter', function () { panelActive = true; document.body.classList.add('live'); refreshInfo(); });
  document.addEventListener('mouseleave', function () { panelActive = false; document.body.classList.remove('live'); });
  function refreshInfo() {
    return evalJSX('ExloTools.info()').then(function (raw) {
      var r = parse(raw), dot = $('#statusDot'), txt = $('#compText');
      if (!r.ok) { dot.className = 'dot bad'; dot.title = 'Engine offline'; txt.textContent = 'Engine offline'; return; }
      var p = r.msg.split('|');
      var label = p[0] ? p[0] + ' · ' + p[1] + ' · ' + parseFloat(p[2]) + 'fps' + (p[3] > 0 ? ' · ' + p[3] + ' selected' : '') : 'No active composition';
      dot.className = 'dot ' + (p[0] ? 'good' : 'idle'); dot.title = label;
      if (label !== lastInfo) { lastInfo = label; txt.textContent = label; bump(txt); }
    });
  }

  /* ---------------- events ---------------- */
  function bind() {
    var content = $('#content');

    content.addEventListener('click', function (e) {
      var row = e.target.closest('.fx-row');
      if (row) { ripple(row, e); applyEffect(row.dataset.name, row.dataset.mn, row); return; }
      var plug = e.target.closest('.plug');
      if (plug) {
        var P = window.EXLO_PLUGINS[+plug.dataset.plug];
        if (plug.dataset.mn) { ripple(plug, e); applyEffect(plug.dataset.name, plug.dataset.mn, plug); }
        else { openURL(P.url); toast(P.name, 'Opening the official page in your browser.', 'ok', '#9c93ad'); }
        return;
      }
      var card = e.target.closest('.card'); if (!card) return;
      var tool = toolById(card.dataset.id);
      var fav = e.target.closest('.fav-btn');
      if (fav) {
        var i = state.favs.indexOf(tool.id);
        if (i === -1) state.favs.push(tool.id); else state.favs.splice(i, 1);
        store.set('favs', state.favs);
        fav.classList.toggle('on', i === -1); bump(fav);
        if (state.tab === 'favs' && !state.query) setTimeout(render, 250);
        return;
      }
      if (e.target.closest('.opt-btn')) { openSheet(tool); return; }
      var target = e.target.closest('.run-btn') || card;
      ripple(target, e);
      run(tool, card);
    });
    content.addEventListener('contextmenu', function (e) {
      var card = e.target.closest('.card'); if (!card || !card.dataset.id) return;
      var tool = toolById(card.dataset.id);
      if (tool.options) { e.preventDefault(); openSheet(tool); }
    });
    content.addEventListener('keydown', function (e) {
      var card = e.target.closest('.card');
      if (card && card.dataset.id && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); run(toolById(card.dataset.id), card); }
    });
    // spotlight follows the pointer: batched to one style write per frame
    var spotCard = null, spotX = 0, spotY = 0, spotQueued = false;
    function spotFlush() {
      spotQueued = false; if (!spotCard) return;
      var r = spotCard.getBoundingClientRect();
      spotCard.style.setProperty('--mx', ((spotX - r.left) / r.width * 100).toFixed(1) + '%');
      spotCard.style.setProperty('--my', ((spotY - r.top) / r.height * 100).toFixed(1) + '%');
    }
    content.addEventListener('pointermove', function (e) {
      if (reduceMotion) return;
      var card = e.target.closest('.tool'); if (!card) return;
      spotCard = card; spotX = e.clientX; spotY = e.clientY;
      if (!spotQueued) { spotQueued = true; requestAnimationFrame(spotFlush); }
    }, { passive: true });

    var searchTimer = 0;
    $('#search').addEventListener('input', function (e) {
      var wasSearching = !!state.query;
      state.query = e.target.value; moveIndicator();
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () { render(wasSearching && !!state.query); }, 70);
    });
    $('#search').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { var first = $('#content .card'); if (first) run(toolById(first.dataset.id), first); }
      if (e.key === 'Escape') { e.target.value = ''; state.query = ''; e.target.blur(); moveIndicator(); render(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); $('#search').focus(); }
      if (e.key === 'Escape') closeSheet();
    });

    $('#sheetBackdrop').addEventListener('click', closeSheet);
    $('#sheetRun').addEventListener('click', function (e) {
      ripple($('#sheetRun'), e);
      var t = sheetTool, card = document.querySelector('.card[data-id="' + t.id + '"]');
      closeSheet();
      setTimeout(function () { run(t, card); }, 180);
    });
    $('#sheetReset').addEventListener('click', function () {
      delete state.opts[sheetTool.id]; store.set('opts', state.opts); openSheet(sheetTool);
      toast(sheetTool.name, 'Options reset to defaults.', 'ok', sheetTool.color);
    });

    $('#undoBtn').addEventListener('click', function (e) {
      ripple($('#undoBtn'), e);
      evalJSX('ExloTools.undo()').then(function () { setStatus('Undone', 'ok'); toast('Undo', 'Last action undone.', 'ok', '#c9c9d9'); refreshInfo(); });
    });

    $('#settingsBtn').innerHTML = svg('gear');
    var menu = $('#setMenu');
    function syncMenu() {
      $('#swPro').classList.toggle('on', document.body.classList.contains('pro'));
      $('#swCalm').classList.toggle('on', document.body.classList.contains('calm'));
    }
    $('#settingsBtn').addEventListener('click', function (e) {
      e.stopPropagation(); syncMenu(); menu.classList.toggle('open');
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('#setMenu')) menu.classList.remove('open'); });
    menu.addEventListener('click', function (e) {
      var row = e.target.closest('[data-set]'); if (!row) return;
      var key = row.dataset.set, on = document.body.classList.toggle(key);
      store.set(key, on); syncMenu();
      if (key === 'pro') { setTimeout(moveIndicator, 30); render(); }
    });
    if (store.get('calm', false)) document.body.classList.add('calm');

    document.addEventListener('mousedown', function (e) {
      if (e.target.closest('button, .card')) e.preventDefault(); // no focus ring / outline on click
    });
    window.addEventListener('resize', moveIndicator);
    window.addEventListener('focus', refreshInfo);
  }

  /* ---------------- boot ---------------- */
  function boot() {
    buildTabs();
    bind();
    if (!TABS.some(function (t) { return t.id === state.tab; })) state.tab = 'glass';
    setTab(state.tab);
    $('#content').classList.remove('enter'); // the card entrance plays at reveal, not hidden behind the splash
    connect().then(function (ok) {
      if (!ok) toast('Exlo Tools', 'Could not load the After Effects script engine.', 'err');
      refreshInfo();
      // keep AE's main thread free: only poll while the pointer is over the panel
      setInterval(function () { if (!document.hidden && panelActive) refreshInfo(); }, 2500);
    });
    // Smooth start: build everything first, then play the splash on an idle thread,
    // reveal the panel, and only then start the ambient background motion.
    var splash = $('#splash'), body = document.body;
    function afterFrames(n, fn) { if (n <= 0) fn(); else requestAnimationFrame(function () { afterFrames(n - 1, fn); }); }
    afterFrames(2, function () {
      body.classList.add('booted');
      setTimeout(function () {
        splash.classList.add('gone'); body.classList.add('ready'); moveIndicator();
        var c = $('#content'); c.classList.remove('enter'); void c.offsetWidth; c.classList.add('enter');
        setTimeout(function () { body.classList.add('amb'); }, reduceMotion ? 0 : 900);
        setTimeout(function () { splash.remove(); }, 800);
      }, reduceMotion ? 0 : 1050);
    });
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot();
})();
