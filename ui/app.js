/*
 * Natro Macro - UI revamp (app.js)
 * Unofficial modern WebView2 interface preserving Natro Macro v1.1.2's exact 9-tab structure.
 *
 * This file is part of "Natro Macro - UI revamp", an unofficial fork of Natro Macro
 * (https://github.com/NatroTeam/NatroMacro).
 * Licensed under the GNU General Public License v3.0 (GPL-3.0) or later.
 * See LICENSE.md in the project root for full license terms. Provided WITHOUT ANY WARRANTY.
 */
(() => {
  'use strict';

  const hasWebView = !!(window.chrome && window.chrome.webview);

  let S = null;
  const nav = {
    tab: 'gather',       // gather | collect | boost | quests | planters | status | settings | misc | credits
    collectSub: 'collect', // collect | kill
    manualPage: 1,       // 1 | 2 | 3 (Cycles 1-3, 4-6, 7-9)
    planterLiveOverlay: false,
  };

  let activeModal = null; // track open modal to refresh cleanly on state updates
  let modalSubTab = 0;
  let listeningHotkey = null;
  let clockOffsetSec = 0;

  // ==================== IPC ====================
  function postToHost(obj) {
    if (hasWebView) window.chrome.webview.postMessage(obj);
    else console.log('[Preview IPC]', obj);
  }
  function setCfg(key, value, extra) {
    if (S && S.config) S.config[key] = value;
    postToHost(extra !== undefined ? { cmd: 'set', key, value, extra } : { cmd: 'set', key, value });
  }
  function sendAction(name) {
    postToHost({ cmd: 'action', name });
  }
  function showToast(msg, kind = 'info') {
    const wrap = document.getElementById('toastWrap');
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 2500);
  }

  // ==================== CONSTANTS ====================
  const FIELD_ZONES = [
    { name: 'Starter', fields: [
      ['Dandelion', 'DandelionFieldCheck', 'DandelionBoosterCheck'],
      ['Sunflower', 'SunflowerFieldCheck', 'SunflowerBoosterCheck'],
      ['Mushroom', 'MushroomFieldCheck', 'MushroomBoosterCheck'],
      ['Blue Flower', 'BlueFlowerFieldCheck', 'BlueFlowerBoosterCheck'],
      ['Clover', 'CloverFieldCheck', 'CloverBoosterCheck'],
    ]},
    { name: '5 Bee', fields: [
      ['Spider', 'SpiderFieldCheck', 'SpiderBoosterCheck'],
      ['Strawberry', 'StrawberryFieldCheck', 'StrawberryBoosterCheck'],
      ['Bamboo', 'BambooFieldCheck', 'BambooBoosterCheck'],
    ]},
    { name: '10 Bee', fields: [
      ['Pineapple', 'PineappleFieldCheck', 'PineappleBoosterCheck'],
      ['Stump', 'StumpFieldCheck', 'StumpBoosterCheck'],
    ]},
    { name: '15 Bee', fields: [
      ['Pine Tree', 'PineTreeFieldCheck', 'PineTreeBoosterCheck'],
      ['Pumpkin', 'PumpkinFieldCheck', 'PumpkinBoosterCheck'],
      ['Cactus', 'CactusFieldCheck', 'CactusBoosterCheck'],
      ['Rose', 'RoseFieldCheck', 'RoseBoosterCheck'],
    ]},
    { name: '25 Bee', fields: [
      ['Mountain Top', 'MountainTopFieldCheck', null],
    ]},
    { name: '35 Bee', fields: [
      ['Coconut', 'CoconutFieldCheck', 'CoconutBoosterCheck'],
      ['Pepper', 'PepperFieldCheck', 'PepperBoosterCheck'],
    ]},
  ];

  const PLANTER_CHECKS = [
    ['Plastic', 'PlasticPlanterCheck'],
    ['Candy', 'CandyPlanterCheck'],
    ['Blue Clay', 'BlueClayPlanterCheck'],
    ['Red Clay', 'RedClayPlanterCheck'],
    ['Tacky', 'TackyPlanterCheck'],
    ['Pesticide', 'PesticidePlanterCheck'],
    ['Heat-Treated', 'HeatTreatedPlanterCheck'],
    ['Hydroponic', 'HydroponicPlanterCheck'],
    ['Petal', 'PetalPlanterCheck'],
    ['Planter of Plenty', 'PlanterOfPlentyCheck'],
    ['Paper', 'PaperPlanterCheck'],
    ['Ticket', 'TicketPlanterCheck'],
  ];

  const MANUAL_PLANTER_LIST = [
    '', 'Plastic', 'Candy', 'Blue Clay', 'Red Clay', 'Tacky', 'Pesticide',
    'Heat Treated', 'Hydroponic', 'Petal', 'Planter of Plenty', 'Paper', 'Ticket'
  ];

  const NECTAR_META = [
    { name: 'Comforting', color: '#4dabf7' },
    { name: 'Motivating', color: '#cc5de8' },
    { name: 'Refreshing', color: '#69db7c' },
    { name: 'Satisfying', color: '#f783ac' },
    { name: 'Invigorating', color: '#ff6b6b' },
  ];

  const MM_IGNORE_ITEMS = [
    ['Micro Converter', 'MicroConverterMatchIgnore'], ['Sunflower Seed', 'SunflowerSeedMatchIgnore'],
    ['Jelly Beans', 'JellyBeanMatchIgnore'], ['Royal Jelly', 'RoyalJellyMatchIgnore'],
    ['Ticket', 'TicketMatchIgnore'], ['Cyan Trim', 'CyanTrimMatchIgnore'],
    ['Oil', 'OilMatchIgnore'], ['Strawberry', 'StrawberryMatchIgnore'],
    ['Coconut', 'CoconutMatchIgnore'], ['Tropical Drink', 'TropicalDrinkMatchIgnore'],
    ['Red Extract', 'RedExtractMatchIgnore'], ['Magic Bean', 'MagicBeanMatchIgnore'],
    ['Pineapple', 'PineappleMatchIgnore'], ['Star Jelly', 'StarJellyMatchIgnore'],
    ['Enzymes', 'EnzymeMatchIgnore'], ['Blue Extract', 'BlueExtractMatchIgnore'],
    ['Gumdrops', 'GumdropMatchIgnore'], ['Field Dice', 'FieldDiceMatchIgnore'],
    ['Moon Charm', 'MoonCharmMatchIgnore'], ['Blueberry', 'BlueberryMatchIgnore'],
    ['Glitter', 'GlitterMatchIgnore'], ['Stinger', 'StingerMatchIgnore'],
    ['Treat', 'TreatMatchIgnore'], ['Glue', 'GlueMatchIgnore'],
    ['Cloud Vial', 'CloudVialMatchIgnore'], ['Soft Wax', 'SoftWaxMatchIgnore'],
    ['Hard Wax', 'HardWaxMatchIgnore'], ['Swirled Wax', 'SwirledWaxMatchIgnore'],
    ['Night Bell', 'NightBellMatchIgnore'], ['Honeysuckle', 'HoneysuckleMatchIgnore'],
    ['Super Smoothie', 'SuperSmoothieMatchIgnore'], ['Smooth Dice', 'SmoothDiceMatchIgnore'],
    ['Neonberry', 'NeonberryMatchIgnore'], ['Gingerbread', 'GingerbreadMatchIgnore'],
    ['Silver Egg', 'SilverEggMatchIgnore'], ['Gold Egg', 'GoldEggMatchIgnore'],
    ['Diamond Egg', 'DiamondEggMatchIgnore'],
  ];

  const SPRINKLER_PAD = [
    ['Upper Left', '↖'], ['Upper', '↑'], ['Upper Right', '↗'],
    ['Left', '←'], ['Center', '○'], ['Right', '→'],
    ['Lower Left', '↙'], ['Lower', '↓'], ['Lower Right', '↘'],
  ];

  const PATTERN_SIZES = ['XS', 'S', 'M', 'L', 'XL'];

  const ACCENTS = [
    { id: 'blue', hex: '#228be6' }, { id: 'cyan', hex: '#15aabf' },
    { id: 'teal', hex: '#12b886' }, { id: 'green', hex: '#40c057' },
    { id: 'indigo', hex: '#4c6ef5' }, { id: 'violet', hex: '#7950f2' },
    { id: 'pink', hex: '#e64980' }, { id: 'orange', hex: '#fd7e14' },
    { id: 'red', hex: '#fa5252' },
  ];

  // ==================== HELPERS ====================
  function esc(v) {
    return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function cfg(key, fallback = '') {
    return (S && S.config && S.config[key] !== undefined) ? S.config[key] : fallback;
  }
  function cfgBool(key) { return Number(cfg(key, 0)) === 1; }
  function isLocked() { return !!(S && S.runtime && Number(S.runtime.locked) === 1); }

  function secsToHMS(sec) {
    if (sec <= 0) return 'Ready!';
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function backpackColor(pct) {
    const i = Math.max(0, Math.min(1, pct / 100));
    return `rgb(${Math.round(i * 255)}, ${Math.round((1 - i) * 255)}, 0)`;
  }

  function prettyItemName(raw) {
    return (!raw || raw === 'None') ? 'Empty' : raw.replace(/([a-z])([A-Z])/g, '$1 $2');
  }

  function renderHelp(tip) {
    return tip ? `<span class="help-q" title="${esc(tip)}">?</span>` : '';
  }

  function renderSwitch(key, checked, disabled = false) {
    return `<div class="m-switch${checked ? ' checked' : ''}${disabled || isLocked() ? ' disabled' : ''}" data-toggle="${esc(key)}"></div>`;
  }

  function renderRowSwitch(label, key, tip = '', disabled = false) {
    return `<div class="nm-row"><span class="nm-lbl">${esc(label)}${renderHelp(tip)}</span>${renderSwitch(key, cfgBool(key), disabled)}</div>`;
  }

  function renderSelect(key, options, current, extraClass = '', disabled = false) {
    const dis = (disabled || isLocked()) ? 'disabled' : '';
    const opts = options.map(o => {
      const val = typeof o === 'object' ? o.v : o;
      const lbl = typeof o === 'object' ? o.l : o;
      return `<option value="${esc(val)}" ${String(val) === String(current) ? 'selected' : ''}>${esc(lbl)}</option>`;
    }).join('');
    return `<select class="m-select ${extraClass}" data-select="${esc(key)}" ${dis}>${opts}</select>`;
  }

  function renderStepper(key, value, min, max, step = 1, labels = null, disabled = false) {
    const dis = (disabled || isLocked()) ? 'disabled' : '';
    return `
      <div class="m-stepper">
        ${labels
          ? `<span class="m-stepper-val">${esc(value)}</span>`
          : `<input class="m-stepper-input" type="text" value="${esc(value)}" data-num-input="${esc(key)}" data-min="${min}" data-max="${max}" ${dis}/>`}
        <div class="m-stepper-btns">
          <button class="m-stepper-btn" data-step="${esc(key)}" data-dir="1" data-min="${min}" data-max="${max}" data-inc="${step}" ${labels ? `data-labels="${esc(labels.join(','))}"` : ''} ${dis}>▲</button>
          <button class="m-stepper-btn" data-step="${esc(key)}" data-dir="-1" data-min="${min}" data-max="${max}" data-inc="${step}" ${labels ? `data-labels="${esc(labels.join(','))}"` : ''} ${dis}>▼</button>
        </div>
      </div>`;
  }

  function mapKeyToAHK(e) {
    const k = e.key;
    if (/^F([1-9]|1[0-2])$/.test(k)) return k;
    if (k.length === 1 && /[a-zA-Z0-9]/.test(k)) return k.toUpperCase();
    const sp = { Insert:'Insert', Delete:'Delete', Home:'Home', End:'End', PageUp:'PgUp', PageDown:'PgDn', Pause:'Pause', '[':'[', ']':']', ';':';', "'":"'", '-':'-', '=':'=' };
    return sp[k] || null;
  }

  // ==================== SHELL INIT ====================
  function initShell() {
    document.getElementById('appLogo').innerHTML = Icons.logo;
    document.getElementById('btnTopTheme').innerHTML = Icons.moon;
    document.getElementById('btnTopDiscord').innerHTML = Icons.discord;
    document.getElementById('btnTopGitHub').innerHTML = Icons.github;
    document.getElementById('btnMinimize').innerHTML = Icons.minimize;
    document.getElementById('btnMaximize').innerHTML = Icons.maximize;
    document.getElementById('btnClose').innerHTML = Icons.close;
    document.getElementById('icoPlay').innerHTML = Icons.play;
    document.getElementById('icoPause').innerHTML = Icons.pause;
    document.getElementById('icoStop').innerHTML = Icons.stop;
    document.getElementById('btnFieldPrev').innerHTML = Icons.chevLeft;
    document.getElementById('btnFieldNext').innerHTML = Icons.chevRight;
    document.getElementById('btnPresetPrev').innerHTML = Icons.chevLeft;
    document.getElementById('btnPresetNext').innerHTML = Icons.chevRight;

    const tbDrag = document.getElementById('titlebarDrag');
    tbDrag.addEventListener('mousedown', (e) => {
      if (e.button === 0 && e.detail < 2) postToHost({ type: 'window', action: 'drag' });
    });
    tbDrag.addEventListener('dblclick', () => postToHost({ type: 'window', action: 'toggleMax' }));
    document.getElementById('btnMinimize').onclick = () => postToHost({ type: 'window', action: 'minimize' });
    document.getElementById('btnMaximize').onclick = () => postToHost({ type: 'window', action: 'toggleMax' });
    document.getElementById('btnClose').onclick = () => postToHost({ type: 'window', action: 'close' });

    // Frameless native resize handles (all 8 edges & corners)
    document.querySelectorAll('[data-resize]').forEach(el => {
      el.addEventListener('mousedown', (e) => {
        if (e.button === 0) {
          e.preventDefault();
          postToHost({ type: 'window', action: 'resize', dir: el.dataset.resize });
        }
      });
    });
    document.getElementById('btnTopDiscord').onclick = () => sendAction('openDiscord');
    document.getElementById('btnTopGitHub').onclick = () => sendAction('openGitHub');
    document.getElementById('btnTopTheme').onclick = () => {
      const next = (S && S.ui && S.ui.theme === 'light') ? 'dark' : 'light';
      if (S) { if (!S.ui) S.ui = {}; S.ui.theme = next; }
      applyTheme(next, S && S.ui ? S.ui.accent : 'blue');
      postToHost({ cmd: 'setUI', theme: next });
      renderMain();
    };

    // Natro Macro's exact 9 tabs in the modern outline tab bar
    const tabs = [
      { id: 'gather',   label: 'Gather',       icon: Icons.gather },
      { id: 'collect',  label: 'Collect/Kill', icon: Icons.collect },
      { id: 'boost',    label: 'Boost',        icon: Icons.boost },
      { id: 'quests',   label: 'Quests',       icon: Icons.quests },
      { id: 'planters', label: 'Planters',     icon: Icons.planters },
      { id: 'status',   label: 'Status',       icon: Icons.status },
      { id: 'settings', label: 'Settings',     icon: Icons.settings },
      { id: 'misc',     label: 'Misc',         icon: Icons.misc },
      { id: 'credits',  label: 'Credits',      icon: Icons.credits },
    ];
    const topTabs = document.getElementById('topTabs');
    topTabs.innerHTML = tabs.map(t =>
      `<button class="top-tab ${nav.tab === t.id ? 'active' : ''}" data-tab="${t.id}">${t.icon}<span>${t.label}</span></button>`
    ).join('');
    topTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.top-tab');
      if (!btn) return;
      nav.tab = btn.dataset.tab;
      topTabs.querySelectorAll('.top-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === nav.tab));
      renderMain();
    });

    // Footer buttons
    document.getElementById('btnStart').onclick = () => sendAction('start');
    document.getElementById('btnPause').onclick = () => sendAction('pause');
    document.getElementById('btnStop').onclick  = () => sendAction('stop');
    document.getElementById('btnFieldPrev').onclick  = () => postToHost({ cmd: 'fieldAction', action: 'cycleCurrent', dir: -1 });
    document.getElementById('btnFieldNext').onclick  = () => postToHost({ cmd: 'fieldAction', action: 'cycleCurrent', dir: 1 });
    document.getElementById('btnPresetPrev').onclick = () => postToHost({ cmd: 'preset', action: 'cycle', dir: -1 });
    document.getElementById('btnPresetNext').onclick = () => postToHost({ cmd: 'preset', action: 'cycle', dir: 1 });

    window.addEventListener('keydown', (e) => {
      if (!listeningHotkey) return;
      e.preventDefault(); e.stopPropagation();
      if (e.key === 'Escape') { listeningHotkey = null; refreshActiveModal(); return; }
      const hk = mapKeyToAHK(e);
      if (hk) {
        const keyVar = listeningHotkey;
        listeningHotkey = null;
        postToHost({ cmd: 'setHotkey', key: keyVar, value: hk });
      }
    });
  }

  function applyTheme(theme, accent) {
    const t = theme || 'dark';
    document.documentElement.dataset.theme = t;
    document.documentElement.dataset.accent = accent || 'blue';
    document.getElementById('btnTopTheme').innerHTML = (t === 'light') ? Icons.sun : Icons.moon;
    postToHost({ type: 'window', action: 'setThemeBg', theme: t });
  }

  function updateFooter() {
    if (!S) return;
    const rt = S.runtime;
    const ms = Number(rt.macroState || 0);
    const locked = isLocked();

    document.getElementById('appVersion').textContent = `v${rt.revVersionID || '1.0.0'} (Natro Macro v${rt.versionID || '1.1.2'})`;
    const stText = rt.stateString || 'Ready';
    document.getElementById('statusText').textContent = stText;
    document.getElementById('statusBarBox').title = stText;
    document.getElementById('statusDot').className = 'status-dot' + (ms === 2 ? ' running' : ms === 1 ? ' paused' : '');

    document.getElementById('btnStart').disabled = (ms !== 0 || locked);
    document.getElementById('btnPause').disabled = (ms === 0);
    document.getElementById('btnStop').disabled  = (ms === 0);
    document.getElementById('btnPause').classList.toggle('is-paused', ms === 1);
    document.getElementById('btnPause').querySelector('.ctrl-btn-main span:last-child').textContent = (ms === 1) ? 'Resume' : 'Pause';

    document.getElementById('hkStart').textContent = cfg('StartHotkey', 'F1');
    document.getElementById('hkPause').textContent = cfg('PauseHotkey', 'F2');
    document.getElementById('hkStop').textContent  = cfg('StopHotkey', 'F3');

    document.getElementById('fieldVal').textContent  = rt.currentField || cfg('FieldName1', 'Sunflower');
    document.getElementById('presetVal').textContent = rt.activePreset || 'Default';
    const presetsCount = (rt.presets && rt.presets.length) ? rt.presets.length : 1;
    document.getElementById('btnFieldPrev').disabled  = locked;
    document.getElementById('btnFieldNext').disabled  = locked;
    document.getElementById('btnPresetPrev').disabled = locked || presetsCount <= 1;
    document.getElementById('btnPresetNext').disabled = locked || presetsCount <= 1;
  }

  // ==================== TAB 1: GATHER (Natro 3-Row Structure × Revolution Cards) ====================
  function renderGather() {
    const fields = (S.lists && S.lists.fields) || [];
    const patterns = (S.lists && S.lists.patterns) || ['Squares', 'Lines'];
    const curNum = Number(S.runtime.currentFieldNum || 1);
    const f2Set = cfg('FieldName2', 'None') !== 'None';

    const rows = [1, 2, 3].map(i => {
      const fName = cfg(`FieldName${i}`, i === 1 ? 'Sunflower' : 'None');
      const isNone = fName === 'None';
      const slotDisabled = isNone || (i === 3 && !f2Set);
      const disAll = (slotDisabled || isLocked()) ? 'disabled' : '';
      const disFieldSelect = ((i === 3 && !f2Set) || isLocked()) ? 'disabled' : '';

      const fPat  = cfg(`FieldPattern${i}`, 'Squares');
      const fSize = cfg(`FieldPatternSize${i}`, 'M');
      const fReps = Number(cfg(`FieldPatternReps${i}`, 3));
      const fShift = cfgBool(`FieldPatternShift${i}`);
      const fInvFB = cfgBool(`FieldPatternInvertFB${i}`);
      const fInvLR = cfgBool(`FieldPatternInvertLR${i}`);
      const fRotDir = cfg(`FieldRotateDirection${i}`, 'None');
      const fRotTimes = Number(cfg(`FieldRotateTimes${i}`, 1));
      const fMins = Number(cfg(`FieldUntilMins${i}`, 15));
      const fPack = Number(cfg(`FieldUntilPack${i}`, 95));
      const fRet  = cfg(`FieldReturnType${i}`, 'Walk');
      const fLoc  = cfg(`FieldSprinklerLoc${i}`, 'Center');
      const fDist = Number(cfg(`FieldSprinklerDist${i}`, 10));
      const fDrift = cfgBool(`FieldDriftCheck${i}`);

      const fOpts = (i === 1 ? fields : ['None', ...fields]).map(f =>
        `<option value="${esc(f)}" ${f === fName ? 'selected' : ''}>${esc(f)}</option>`
      ).join('');
      const fIcon = Assets.field(fName);

      return `
        <div class="gather-row-card ${curNum === i && !isNone ? 'is-current' : ''} ${isNone ? 'is-empty' : ''}">
          <!-- Col 1: Field Rotation -->
          <div class="g-col">
            <div class="g-field-head">
              <div class="slot-badge ${curNum === i && !isNone ? 'active' : ''}" data-select-current="${i}" title="Field Rotation Slot ${i}">${i}</div>
              <div class="g-field-box">
                <select data-select="FieldName${i}" ${disFieldSelect}>${fOpts}</select>
                ${fIcon ? `<img src="${fIcon}" alt="${esc(fName)}"/>` : ''}
              </div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
              <div style="display:flex;gap:3px;">
                <button class="m-btn m-btn-default m-btn-xs" data-field-act="saveDefault" data-slot="${i}" title="Save as Field Default" ${disAll}>${Icons.save}</button>
                <button class="m-btn m-btn-default m-btn-xs" data-field-act="copy" data-slot="${i}" title="Copy Gather Settings" ${disAll}>${Icons.copy}</button>
                <button class="m-btn m-btn-default m-btn-xs" data-field-act="paste" data-slot="${i}" title="Paste Gather Settings" ${(i === 3 && !f2Set) || isLocked() ? 'disabled' : ''}>${Icons.paste}</button>
              </div>
              <button class="pill-toggle ${fDrift ? 'active' : ''}" data-toggle="FieldDriftCheck${i}" title="Field Drift Compensation (Requires Supreme Saturator)" ${disAll}>
                ${Icons.drift}<span>Drift</span>
              </button>
            </div>
          </div>

          <!-- Col 2: Pattern -->
          <div class="g-col">
            <div style="display:flex;align-items:center;gap:4px;">
              ${renderSelect(`FieldPattern${i}`, patterns, fPat, 'full', slotDisabled)}
              ${renderStepper(`FieldPatternSize${i}`, fSize, 1, 5, 1, PATTERN_SIZES, slotDisabled)}
              ${renderStepper(`FieldPatternReps${i}`, fReps, 1, 9, 1, null, slotDisabled)}
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:3px;">
              <div style="display:flex;align-items:center;gap:3px;">
                <button class="pill-toggle ${fShift ? 'active' : ''}" data-toggle="FieldPatternShift${i}" title="Gather w/ Shift-Lock" ${disAll}>Shift</button>
                <button class="pill-toggle ${fInvFB ? 'active' : ''}" data-toggle="FieldPatternInvertFB${i}" title="Invert Forward/Back" ${disAll}>F/B</button>
                <button class="pill-toggle ${fInvLR ? 'active' : ''}" data-toggle="FieldPatternInvertLR${i}" title="Invert Left/Right" ${disAll}>L/R</button>
              </div>
              <div style="display:flex;align-items:center;gap:3px;">
                ${renderSelect(`FieldRotateDirection${i}`, ['None', 'Left', 'Right'], fRotDir, '', slotDisabled)}
                ${renderStepper(`FieldRotateTimes${i}`, fRotTimes, 1, 4, 1, null, slotDisabled)}
              </div>
            </div>
          </div>

          <!-- Col 3: Until -->
          <div class="g-col">
            <div style="display:flex;align-items:center;gap:5px;">
              <div style="display:flex;flex-direction:column;gap:1px;width:44px;">
                <span style="font-size:9px;font-weight:700;color:var(--text-dimmed);">Mins</span>
                <input class="m-input" style="width:44px;height:20px;text-align:center;padding:0 2px;" value="${fMins}" data-num-input="FieldUntilMins${i}" data-min="1" data-max="9999" ${disAll}/>
              </div>
              <div class="mini-bp-wrap">
                <div class="mini-bp-head"><span>Pack</span><span id="bpLbl${i}">${fPack}%</span></div>
                <div class="mini-bp-track">
                  <div class="mini-bp-fill" id="bpFill${i}" style="width:${fPack}%;background:${backpackColor(fPack)};"></div>
                  <input class="mini-bp-range" type="range" min="5" max="100" step="5" value="${fPack}" data-backpack="${i}" ${disAll}/>
                </div>
              </div>
            </div>
            <div class="m-segmented" style="width:100%;">
              <button class="m-seg-btn ${fRet === 'Walk' ? 'active' : ''}" data-set-key="FieldReturnType${i}" data-set-val="Walk" ${disAll}>Walk</button>
              <button class="m-seg-btn ${fRet === 'Reset' ? 'active' : ''}" data-set-key="FieldReturnType${i}" data-set-val="Reset" ${disAll}>Reset</button>
            </div>
          </div>

          <!-- Col 4: Sprinkler (Compact Revolution 3x3 Pad + Dist) -->
          <div class="g-col">
            <div class="g-sprinkler-wrap">
              <div class="mini-pad" title="Start Location: ${esc(fLoc)}">
                ${SPRINKLER_PAD.map(([loc, sym]) =>
                  `<button class="pad-cell ${fLoc === loc ? 'active' : ''}" data-set-key="FieldSprinklerLoc${i}" data-set-val="${esc(loc)}" title="${esc(loc)}" ${disAll}>${sym}</button>`
                ).join('')}
              </div>
              <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;flex:1;">
                <span style="font-size:9.5px;font-weight:700;color:var(--text-dimmed);">Dist</span>
                ${renderStepper(`FieldSprinklerDist${i}`, fDist, 1, 10, 1, null, slotDisabled)}
              </div>
            </div>
          </div>
        </div>`;
    }).join('');

    return `
      <div class="gather-header">
        <div class="gather-col-h">Field Rotation</div>
        <div class="gather-col-h">Pattern (Shape / Size / W / Cam)</div>
        <div class="gather-col-h">Until / Return</div>
        <div class="gather-col-h">Sprinkler</div>
      </div>
      <div class="gather-rows">${rows}</div>`;
  }

  // ==================== TAB 2: COLLECT / KILL (Exact Natro Sub-tabs & GroupBoxes) ====================
  function renderCollectKill() {
    const subBar = `
      <div class="m-segmented" style="width:100%;flex-shrink:0;">
        <button class="m-seg-btn ${nav.collectSub === 'collect' ? 'active' : ''}" data-ck-sub="collect">Collect</button>
        <button class="m-seg-btn ${nav.collectSub === 'kill' ? 'active' : ''}" data-ck-sub="kill">Kill</button>
      </div>`;

    const dis = isLocked() ? 'disabled' : '';
    if (nav.collectSub === 'collect') {
      const mAct = cfg('MondoAction', 'Buff');
      const beesmasOn = Number(S.runtime.beesmasActive || 0) === 1;
      return `${subBar}
        <div class="collect-grid">
          <!-- Collect -->
          <div class="nm-card">
            <div class="nm-card-head"><span class="nm-card-title">Collect</span></div>
            <div class="nm-card-body">
              ${renderRowSwitch('Clock (tickets)', 'ClockCheck')}
              <div class="nm-row">
                <span class="nm-lbl">Mondo</span>
                <div style="display:flex;align-items:center;gap:4px;">
                  ${renderSelect('MondoAction', ['Buff', 'Kill'], mAct)}
                  ${renderSwitch('MondoBuffCheck', cfgBool('MondoBuffCheck'))}
                </div>
              </div>
              <div class="nm-row" style="padding-left:8px;">
                ${mAct === 'Buff'
                  ? `<span class="nm-sub">Wait Secs</span>${renderStepper('MondoSecs', Number(cfg('MondoSecs', 120)), 10, 600, 10)}`
                  : `<span class="nm-sub">Loot Dir</span>${renderSelect('MondoLootDirection', ['Left','Right','Random','Ignore'], cfg('MondoLootDirection', 'Random'))}`}
              </div>
              <div class="nm-row">
                <span class="nm-lbl">Ant</span>
                <div style="display:flex;align-items:center;gap:4px;">
                  ${renderSelect('AntPassAction', ['Pass', 'Challenge'], cfg('AntPassAction', 'Pass'))}
                  ${renderSwitch('AntPassCheck', cfgBool('AntPassCheck'))}
                </div>
              </div>
              <div class="nm-row" style="padding-left:8px;">
                <span class="nm-sub">Use Tickets</span>
                ${renderSwitch('AntPassBuyCheck', cfgBool('AntPassBuyCheck'))}
              </div>
              ${renderRowSwitch('Honeystorm', 'HoneystormCheck')}
            </div>
          </div>

          <!-- Dispensers -->
          <div class="nm-card">
            <div class="nm-card-head"><span class="nm-card-title">Dispensers</span></div>
            <div class="nm-card-body" style="display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;align-content:start;">
              ${renderRowSwitch('Honey', 'HoneyDisCheck')}
              ${renderRowSwitch('Royal Jelly', 'RoyalJellyDisCheck')}
              ${renderRowSwitch('Treat', 'TreatDisCheck')}
              ${renderRowSwitch('Glue', 'GlueDisCheck')}
              ${renderRowSwitch('Blueberry', 'BlueberryDisCheck')}
              ${renderRowSwitch('Robo Pass', 'RoboPassCheck')}
              ${renderRowSwitch('Strawberry', 'StrawberryDisCheck')}
              ${renderRowSwitch('Coconut', 'CoconutDisCheck')}
            </div>
          </div>

          <!-- Blender -->
          <div class="nm-card">
            <div class="nm-card-head">
              <span class="nm-card-title">Blender</span>
              ${renderSwitch('BlenderCheck', cfgBool('BlenderCheck'))}
            </div>
            <div class="nm-card-body">
              <div class="slot-mini-grid">
                ${[1, 2, 3].map(slot => {
                  const item = cfg(`BlenderItem${slot}`, 'None');
                  const amt = cfg(`BlenderAmount${slot}`, 0);
                  const idx = cfg(`BlenderIndex${slot}`, 1);
                  const has = item && item !== 'None';
                  return `<div class="slot-mini-card">
                    <span style="font-size:9px;color:var(--text-dimmed);font-weight:700;">(${amt}) [${idx === 'Infinite' ? '∞' : idx}]</span>
                    ${has ? `<img src="${Assets.item(item)}" title="${esc(prettyItemName(item))}"/>` : `<div class="slot-empty-ico">+</div>`}
                    <button class="m-btn ${has ? 'm-btn-danger' : 'm-btn-primary'} m-btn-xs m-btn-full" data-blender-btn="${slot}" data-has="${has ? 1 : 0}" ${dis}>${has ? 'Clear' : 'Add'}</button>
                  </div>`;
                }).join('')}
              </div>
            </div>
          </div>

          <!-- Memory Match -->
          <div class="nm-card">
            <div class="nm-card-head">
              <span class="nm-card-title">Memory Match</span>
              <button class="m-btn m-btn-default m-btn-xs" data-open-modal="mmOptions" ${dis}>Options</button>
            </div>
            <div class="nm-card-body" style="display:grid;grid-template-columns:1fr 1fr;gap:4px 8px;align-content:center;">
              ${renderRowSwitch('Normal', 'NormalMemoryMatchCheck')}
              ${renderRowSwitch('Mega', 'MegaMemoryMatchCheck')}
              ${renderRowSwitch('Night', 'NightMemoryMatchCheck')}
              ${renderRowSwitch('Extreme', 'ExtremeMemoryMatchCheck')}
            </div>
          </div>

          <!-- Beesmas (spans Col 2 + Col 3, exact Natro layout) -->
          <div class="nm-card" style="grid-column: span 2;${beesmasOn ? '' : 'opacity:0.55;'}">
            <div class="nm-card-head">
              <span class="nm-card-title">Beesmas <span class="badge-pill ${beesmasOn ? 'green' : 'gray'}">${beesmasOn ? 'Active' : 'Inactive'}</span></span>
              <div style="display:flex;align-items:center;gap:5px;">
                <span class="nm-sub">Allow Gather Interrupt</span>
                ${renderSwitch('BeesmasGatherInterruptCheck', cfgBool('BeesmasGatherInterruptCheck'), !beesmasOn)}
              </div>
            </div>
            <div class="nm-card-body" style="display:grid;grid-template-columns:repeat(3,1fr);gap:3px 10px;align-content:center;">
              ${renderRowSwitch('Stockings', 'StockingsCheck', '', !beesmasOn)}
              ${renderRowSwitch('Gingerbread', 'GingerbreadCheck', '', !beesmasOn)}
              ${renderRowSwitch('Samovar', 'SamovarCheck', '', !beesmasOn)}
              ${renderRowSwitch('Honey Wreath', 'WreathCheck', '', !beesmasOn)}
              ${renderRowSwitch('Snow Machine', 'SnowMachineCheck', '', !beesmasOn)}
              ${renderRowSwitch('Lid Art', 'LidArtCheck', '', !beesmasOn)}
              ${renderRowSwitch('Feast', 'FeastCheck', '', !beesmasOn)}
              ${renderRowSwitch('Candles', 'CandlesCheck', '', !beesmasOn)}
              ${renderRowSwitch('Gummy Beacon', 'GummyBeaconCheck', '', !beesmasOn)}
              ${renderRowSwitch('RBP De-level', 'RBPDelevelCheck', '', !beesmasOn)}
              ${renderRowSwitch('Winter MM', 'WinterMemoryMatchCheck', '', !beesmasOn)}
            </div>
          </div>
        </div>`;
    }

    // KILL SUB-TAB (exact Natro Bug Run + Stingers + Bosses layout)
    const mobs = [
      ['Ladybugs', 'BugrunLadybugsCheck', 'BugrunLadybugsLoot'],
      ['Rhino Beetles', 'BugrunRhinoBeetlesCheck', 'BugrunRhinoBeetlesLoot'],
      ['Spider', 'BugrunSpiderCheck', 'BugrunSpiderLoot'],
      ['Mantis', 'BugrunMantisCheck', 'BugrunMantisLoot'],
      ['Scorpions', 'BugrunScorpionsCheck', 'BugrunScorpionsLoot'],
      ['Werewolf', 'BugrunWerewolfCheck', 'BugrunWerewolfLoot'],
    ];
    const allMobs = mobs.every(m => cfgBool(m[1]));
    const stingerFields = [
      ['Clover', 'StingerCloverCheck'], ['Spider', 'StingerSpiderCheck'],
      ['Cactus', 'StingerCactusCheck'], ['Rose', 'StingerRoseCheck'],
      ['Mountain Top', 'StingerMountainTopCheck'], ['Pepper', 'StingerPepperCheck'],
    ];

    return `${subBar}
      <div class="kill-grid">
        <!-- Bug Run -->
        <div class="nm-card">
          <div class="nm-card-head">
            <span class="nm-card-title">Bug Run</span>
            <div style="display:flex;align-items:center;gap:4px;"><span class="nm-sub">All</span>${renderSwitch('BugrunSelectAll', allMobs)}</div>
          </div>
          <div class="nm-card-body">
            <div class="nm-row">
              <span class="nm-lbl">Respawn -% ${renderHelp('Monster Respawn Time reduction (Gifted Vicious = 15%)')}</span>
              ${renderStepper('MonsterRespawnTime', Number(cfg('MonsterRespawnTime', 0)), 0, 50, 1)}
            </div>
            ${renderRowSwitch('Allow Gather Interrupt', 'BugrunInterruptCheck')}
            <table class="m-table" style="margin-top:2px;">
              <thead><tr><th>Mob</th><th style="width:42px;text-align:center;">Kill</th><th style="width:42px;text-align:center;">Loot</th></tr></thead>
              <tbody>
                ${mobs.map(([lbl, k, l]) => `<tr>
                  <td style="color:var(--text-primary);font-weight:700;">${lbl}</td>
                  <td style="text-align:center;">${renderSwitch(k, cfgBool(k))}</td>
                  <td style="text-align:center;">${renderSwitch(l, cfgBool(l))}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Right column: Stingers + Bosses -->
        <div class="col-stack">
          <div class="nm-card" style="flex:0 0 auto;">
            <div class="nm-card-head">
              <span class="nm-card-title">Stingers (Vicious Bee)</span>
              <div style="display:flex;align-items:center;gap:8px;">
                <span style="display:flex;align-items:center;gap:4px;"><span class="nm-sub">Daily Only</span>${renderSwitch('StingerDailyBonusCheck', cfgBool('StingerDailyBonusCheck'))}</span>
                <span style="display:flex;align-items:center;gap:4px;"><span class="nm-lbl">Enable</span>${renderSwitch('StingerCheck', cfgBool('StingerCheck'))}</span>
              </div>
            </div>
            <div class="nm-card-body" style="flex-direction:row;align-items:center;justify-content:space-between;gap:5px;">
              <span class="nm-sub">Fields:</span>
              <div style="display:flex;gap:4px;flex:1;justify-content:space-between;">
                ${stingerFields.map(([f, k]) => {
                  const on = cfgBool(k);
                  return `<button class="pill-toggle ${on ? 'active' : ''}" style="height:24px;padding:0 5px;" data-toggle="${k}" ${dis}>
                    <img src="${Assets.field(f)}" style="width:14px;height:14px;object-fit:contain;"/>
                    <span>${f === 'Mountain Top' ? 'Mtn Top' : f}</span>
                  </button>`;
                }).join('')}
              </div>
            </div>
          </div>

          <div class="nm-card" style="flex:1;">
            <div class="nm-card-head"><span class="nm-card-title">Bosses</span></div>
            <div class="nm-card-body" style="padding:0;">
              <table class="m-table">
                <thead><tr><th>Boss</th><th style="width:42px;text-align:center;">Kill</th><th>Options</th><th>HP%</th><th>Time</th></tr></thead>
                <tbody>
                  <tr>
                    <td style="color:var(--text-primary);font-weight:700;">King Beetle</td>
                    <td style="text-align:center;">${renderSwitch('KingBeetleCheck', cfgBool('KingBeetleCheck'))}</td>
                    <td>
                      <div style="display:flex;gap:4px;">
                        <button class="pill-toggle ${cfgBool('KingBeetleBabyCheck') ? 'active' : ''}" data-toggle="KingBeetleBabyCheck" ${dis}>Baby Love</button>
                        <button class="pill-toggle ${cfgBool('KingBeetleAmuletMode') ? 'active' : ''}" data-toggle="KingBeetleAmuletMode" ${dis}>${cfgBool('KingBeetleAmuletMode') ? 'Keep Old' : 'Ignore Amu'}</button>
                      </div>
                    </td>
                    <td>—</td><td>—</td>
                  </tr>
                  <tr>
                    <td style="color:var(--text-primary);font-weight:700;">Tunnel Bear</td>
                    <td style="text-align:center;">${renderSwitch('TunnelBearCheck', cfgBool('TunnelBearCheck'))}</td>
                    <td><button class="pill-toggle ${cfgBool('TunnelBearBabyCheck') ? 'active' : ''}" data-toggle="TunnelBearBabyCheck" ${dis}>Baby Love</button></td>
                    <td>—</td><td>—</td>
                  </tr>
                  <tr>
                    <td style="color:var(--text-primary);font-weight:700;">Coco Crab</td>
                    <td style="text-align:center;">${renderSwitch('CocoCrabCheck', cfgBool('CocoCrabCheck'))}</td>
                    <td class="nm-sub">Coconut Field</td><td>—</td><td>—</td>
                  </tr>
                  <tr>
                    <td style="color:var(--text-primary);font-weight:700;">Stump Snail</td>
                    <td style="text-align:center;">${renderSwitch('StumpSnailCheck', cfgBool('StumpSnailCheck'))}</td>
                    <td><button class="pill-toggle ${cfgBool('ShellAmuletMode') ? 'active' : ''}" data-toggle="ShellAmuletMode" ${dis}>${cfgBool('ShellAmuletMode') ? 'Keep Old' : 'Ignore Amu'}</button></td>
                    <td>${renderStepper('InputSnailHealth', Math.round(Number(cfg('InputSnailHealth', 100))), 1, 100, 5)}</td>
                    <td>${renderSelect('SnailTime', [{v:5,l:'5m'},{v:10,l:'10m'},{v:15,l:'15m'},{v:'Kill',l:'Kill'}], cfg('SnailTime', 15))}</td>
                  </tr>
                  <tr>
                    <td style="color:var(--text-primary);font-weight:700;">Commando</td>
                    <td style="text-align:center;">${renderSwitch('CommandoCheck', cfgBool('CommandoCheck'))}</td>
                    <td><span style="display:flex;align-items:center;gap:4px;"><span class="nm-sub">Lvl</span>${renderStepper('ChickLevel', Number(cfg('ChickLevel', 10)), 3, 25, 1)}</span></td>
                    <td>${renderStepper('InputChickHealth', Math.round(Number(cfg('InputChickHealth', 100))), 1, 100, 5)}</td>
                    <td>${renderSelect('ChickTime', [{v:5,l:'5m'},{v:10,l:'10m'},{v:15,l:'15m'},{v:'Kill',l:'Kill'}], cfg('ChickTime', 15))}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>`;
  }

  // ==================== TAB 3: BOOST (Exact Natro 2x2 GroupBoxes) ====================
  function renderBoost() {
    const dis = isLocked() ? 'disabled' : '';
    const boosterOpts = ['None', 'Blue', 'Red', 'Mountain'];
    const whileList = (S.lists && S.lists.hotbarWhile) || ['Never','Always','At Hive','Gathering','Attacking','Microconverter','Whirligig','Enzymes','GatherStart','Snowflake'];
    const afbOn = cfgBool('AutoFieldBoostActive');
    const ssMode = Number(cfg('StickerStackMode', 0));

    let hotbarRows = '';
    for (let slot = 2; slot <= 7; slot++) {
      const w = cfg(`HotbarWhile${slot}`, 'Never');
      const t = Number(cfg(`HotbarTime${slot}`, 900));
      const m = Number(cfg(`HotbarMax${slot}`, 0));
      const isOff = w === 'Never';
      const showTime = ['Always', 'At Hive', 'Gathering', 'Attacking', 'GatherStart', 'Snowflake'].includes(w);
      const showMax = ['Microconverter', 'Whirligig'].includes(w);
      hotbarRows += `
        <div class="nm-row" style="gap:5px;">
          <span class="nm-lbl" style="width:16px;font-weight:800;">${slot}:</span>
          ${renderSelect(`HotbarWhile${slot}`, whileList, w, '', false)}
          <div style="flex:1;display:flex;align-items:center;justify-content:flex-end;gap:5px;">
            ${isOff ? '<span class="badge-pill red">OFF</span>'
              : showTime ? `<span class="nm-sub">Sec</span>${renderStepper(`HotbarTime${slot}`, t, 1, 99999, 30)}`
              : '<span class="badge-pill">Auto</span>'}
            ${showMax ? `<span class="nm-sub">Max</span>${renderStepper(`HotbarMax${slot}`, m, 0, 100, 5)}` : ''}
          </div>
        </div>`;
    }

    return `
      <div class="boost-grid">
        <!-- Field Boost -->
        <div class="nm-card">
          <div class="nm-card-head"><span class="nm-card-title">Field Boost</span></div>
          <div class="nm-card-body" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;align-items:center;">
            <div style="display:flex;flex-direction:column;gap:4px;">
              <div class="nm-row"><span class="nm-sub">1:</span>${renderSelect('FieldBooster1', boosterOpts, cfg('FieldBooster1', 'None'), 'full')}</div>
              <div class="nm-row"><span class="nm-sub">2:</span>${renderSelect('FieldBooster2', boosterOpts, cfg('FieldBooster2', 'None'), 'full')}</div>
              <div class="nm-row"><span class="nm-sub">3:</span>${renderSelect('FieldBooster3', boosterOpts, cfg('FieldBooster3', 'None'), 'full')}</div>
            </div>
            <div style="display:flex;flex-direction:column;gap:5px;align-items:center;">
              <span class="nm-sub">Separate By (Mins)</span>
              ${renderStepper('FieldBoosterMins', Number(cfg('FieldBoosterMins', 15)), 0, 60, 5)}
              <div class="nm-row" style="gap:5px;"><span class="nm-lbl" style="font-size:10px;">Gather Boosted</span>${renderSwitch('BoostChaserCheck', cfgBool('BoostChaserCheck'))}</div>
            </div>
            <div style="display:flex;flex-direction:column;gap:5px;">
              <button class="m-btn ${afbOn ? 'm-btn-primary' : 'm-btn-default'} m-btn-full" data-open-modal="afb" ${dis}>Auto Field Boost [${afbOn ? 'ON' : 'OFF'}]</button>
              <button class="m-btn m-btn-default m-btn-full" data-open-modal="boostedFields" ${dis}>Select Boosted Fields</button>
            </div>
          </div>
        </div>

        <!-- Wind Shrine -->
        <div class="nm-card">
          <div class="nm-card-head"><span class="nm-card-title">Wind Shrine</span></div>
          <div class="nm-card-body">
            <div class="slot-mini-grid cols-2">
              ${[1, 2].map(slot => {
                const item = cfg(`ShrineItem${slot}`, 'None');
                const amt = cfg(`ShrineAmount${slot}`, 0);
                const idx = cfg(`ShrineIndex${slot}`, 1);
                const has = item && item !== 'None';
                return `<div class="slot-mini-card">
                  <span style="font-size:9.5px;color:var(--text-dimmed);font-weight:700;">(${amt}) [${idx === 'Infinite' ? '∞' : idx}]</span>
                  ${has ? `<img src="${Assets.item(item)}" title="${esc(prettyItemName(item))}"/>` : `<div class="slot-empty-ico">+</div>`}
                  <button class="m-btn ${has ? 'm-btn-danger' : 'm-btn-primary'} m-btn-xs m-btn-full" data-shrine-btn="${slot}" data-has="${has ? 1 : 0}" ${dis}>${has ? 'Clear' : 'Add'}</button>
                </div>`;
              }).join('')}
            </div>
          </div>
        </div>

        <!-- Hotbar Slots -->
        <div class="nm-card">
          <div class="nm-card-head"><span class="nm-card-title">Hotbar Slots (2–7)</span></div>
          <div class="nm-card-body" style="justify-content:space-between;gap:3px;">${hotbarRows}</div>
        </div>

        <!-- Stickers -->
        <div class="nm-card">
          <div class="nm-card-head">
            <span class="nm-card-title">Stickers</span>
          </div>
          <div class="nm-card-body" style="justify-content:space-between;">
            ${renderRowSwitch('Sticker Stack', 'StickerStackCheck')}
            <div class="nm-row">
              <span class="nm-sub">Timer:</span>
              <div style="display:flex;gap:4px;align-items:center;">
                ${renderSelect('StickerStackMode', [{v:0,l:'Detect'},{v:1,l:'Timed'}], ssMode)}
                ${ssMode === 1 ? renderStepper('StickerStackTimer', Number(cfg('StickerStackTimer', 900)), 900, 86400, 300) : ''}
              </div>
            </div>
            <div class="nm-row">
              <span class="nm-sub">Item:</span>
              ${renderSelect('StickerStackItem', ['Tickets','Sticker','Sticker+Tickets'], cfg('StickerStackItem', 'Tickets'))}
            </div>
            <div class="nm-row">
              <span class="nm-sub">Skins:</span>
              <div style="display:flex;gap:3px;">
                <button class="pill-toggle ${cfgBool('StickerStackHive') ? 'active' : ''}" data-toggle="StickerStackHive" ${dis}>Hive</button>
                <button class="pill-toggle ${cfgBool('StickerStackCub') ? 'active' : ''}" data-toggle="StickerStackCub" ${dis}>Cub</button>
                <button class="pill-toggle ${cfgBool('StickerStackVoucher') ? 'active' : ''}" data-toggle="StickerStackVoucher" ${dis}>Voucher</button>
              </div>
            </div>
            <div class="nm-row" style="border-top:1px solid var(--border-subtle);padding-top:4px;">
              <span class="nm-lbl">Sticker Printer</span>
              <div style="display:flex;align-items:center;gap:5px;">
                ${renderSelect('StickerPrinterEgg', ['Basic','Silver','Gold','Diamond','Mythic'], cfg('StickerPrinterEgg', 'Basic'))}
                ${renderSwitch('StickerPrinterCheck', cfgBool('StickerPrinterCheck'))}
              </div>
            </div>
          </div>
        </div>
      </div>`;
  }

  // ==================== TAB 4: QUESTS (Exact Natro 3-Column Layout) ====================
  function renderQuests() {
    const q = S.quests || {};
    const qCard = (title, enableKey, intKey, prog) => `
      <div class="nm-card" style="flex:1;">
        <div class="nm-card-head">
          <span class="nm-card-title">${esc(title)}</span>
          ${renderSwitch(enableKey, cfgBool(enableKey))}
        </div>
        <div class="nm-card-body">
          ${intKey ? renderRowSwitch('Allow Gather Interrupt', intKey) : ''}
          <div class="quest-prog">${esc(prog || 'Unknown')}</div>
        </div>
      </div>`;

    return `
      <div class="quests-grid">
        <!-- Col 1: Polar Bear + Honey Bee + Settings -->
        <div class="col-stack">
          ${qCard('Polar Bear', 'PolarQuestCheck', 'PolarQuestGatherInterruptCheck', q.polar)}
          <div class="nm-card" style="flex:0 0 auto;">
            <div class="nm-card-head">
              <span class="nm-card-title">Honey Bee</span>
              ${renderSwitch('HoneyQuestCheck', cfgBool('HoneyQuestCheck'))}
            </div>
            <div class="nm-card-body" style="padding:4px 7px;">
              <div class="nm-sub" style="font-family:var(--font-mono);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(q.honey || 'Unknown')}</div>
            </div>
          </div>
          <div class="nm-card" style="flex:0 0 auto;">
            <div class="nm-card-head"><span class="nm-card-title">Settings</span></div>
            <div class="nm-card-body">
              <div class="nm-row"><span class="nm-lbl">Gather Limit (Mins)</span>${renderStepper('QuestGatherMins', Number(cfg('QuestGatherMins', 5)), 1, 999, 1)}</div>
              <div class="nm-row"><span class="nm-lbl">To Hive By</span>${renderSelect('QuestGatherReturnBy', ['Walk','Reset'], cfg('QuestGatherReturnBy', 'Walk'))}</div>
              ${renderRowSwitch('Use Boost Tab for Quests', 'QuestBoostCheck')}
            </div>
          </div>
        </div>

        <!-- Col 2: Black Bear + Brown Bear -->
        <div class="col-stack">
          ${qCard('Black Bear', 'BlackQuestCheck', null, q.black)}
          ${qCard('Brown Bear', 'BrownQuestCheck', null, q.brown)}
        </div>

        <!-- Col 3: Bucko Bee + Riley Bee -->
        <div class="col-stack">
          ${qCard('Bucko Bee', 'BuckoQuestCheck', 'BuckoQuestGatherInterruptCheck', q.bucko)}
          ${qCard('Riley Bee', 'RileyQuestCheck', 'RileyQuestGatherInterruptCheck', q.riley)}
        </div>
      </div>`;
  }

  // ==================== TAB 5: PLANTERS (Exact Natro OFF/Manual/+ Structure × Revolution Visuals) ====================
  function renderPlanters() {
    const mode = Number(cfg('PlanterMode', 0)); // 0=OFF, 1=Manual, 2=Planters+
    const dis = isLocked() ? 'disabled' : '';

    const topBar = `
      <div class="planters-top-bar">
        <div style="display:flex;align-items:center;gap:6px;">
          <button class="m-btn m-btn-default m-btn-xs" data-action="openTimers">${Icons.clock}<span>Show Timers (${esc(cfg('TimersHotkey', 'F5'))})</span></button>
          <button class="m-btn ${nav.planterLiveOverlay ? 'm-btn-primary' : 'm-btn-default'} m-btn-xs" id="btnToggleLivePlanters">
            ${nav.planterLiveOverlay ? 'Back to Config' : 'Live Planter Slots'}
          </button>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <span class="nm-sub">Planter Mode:</span>
          <div class="m-segmented" style="width:196px;">
            <button class="m-seg-btn ${mode === 0 ? 'active' : ''}" data-set-key="PlanterMode" data-set-val="0" ${dis}>OFF</button>
            <button class="m-seg-btn ${mode === 1 ? 'active' : ''}" data-set-key="PlanterMode" data-set-val="1" ${dis}>MANUAL</button>
            <button class="m-seg-btn ${mode === 2 ? 'active' : ''}" data-set-key="PlanterMode" data-set-val="2" ${dis}>PLANTERS+</button>
          </div>
        </div>
      </div>`;

    // Live Active Planters + Nectar Rings view (or when mode === 0 OFF)
    if (nav.planterLiveOverlay || mode === 0) {
      const live = S.plantersLive || [];
      const now = Math.floor(Date.now() / 1000) + clockOffsetSec;
      const nectarPct = (name) => {
        const pl = live.find(p => p.nectar === name && p.name !== 'None');
        if (pl && pl.estPercent) return Math.min(100, Number(pl.estPercent));
        for (let i = 1; i <= 5; i++) if (cfg(`n${i}priority`) === name) return Number(cfg(`n${i}minPercent`, 70));
        return 0;
      };
      const renderRing = (nm) => {
        const pct = nectarPct(nm.name), r = 16, circ = 2 * Math.PI * r, off = circ * (1 - pct / 100);
        return `<div class="nectar-ring" title="${nm.name}: ${pct}%">
          <svg viewBox="0 0 40 40" width="40" height="40">
            <circle cx="20" cy="20" r="${r}" fill="none" stroke="var(--border)" stroke-width="3.5"/>
            <circle cx="20" cy="20" r="${r}" fill="none" stroke="${nm.color}" stroke-width="3.5" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" stroke-linecap="round"/>
          </svg>
          <img src="${Assets.nectar(nm.name)}" alt="${nm.name}"/>
        </div>`;
      };

      return `${topBar}
        <div class="live-planters-split">
          <div class="nm-card">
            <div class="nm-card-head">
              <span class="nm-card-title">Active Planters ${mode === 0 ? '<span class="badge-pill red">OFF</span>' : ''}</span>
              <button class="m-btn m-btn-danger m-btn-xs" id="btnClearAllPlanters">${Icons.trash}<span>Clear All</span></button>
            </div>
            <div class="nm-card-body" style="justify-content:space-between;">
              ${live.map(pl => {
                const planted = pl.name && pl.name !== 'None';
                const rem = planted ? Math.max(0, Number(pl.harvestTime) - now) : 0;
                return `<div class="planter-track track-${pl.slot} ${planted ? 'planted' : ''}">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span style="font-weight:800;font-size:12px;">${planted ? `${esc(pl.name)} — ${esc(pl.field)}` : `Slot ${pl.slot} — Empty`}</span>
                    <span style="font-family:var(--font-mono);font-size:11px;font-weight:700;" data-planter-timer="${pl.slot}">
                      ${planted ? (Number(pl.harvestNow) === 1 ? 'Harvesting...' : secsToHMS(rem)) : 'Idle'}
                    </span>
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <div style="display:flex;align-items:center;gap:6px;">
                      ${planted && Assets.planter(pl.name) ? `<img src="${Assets.planter(pl.name)}" style="width:20px;height:20px;"/>` : ''}
                      ${planted && Assets.field(pl.field) ? `<img src="${Assets.field(pl.field)}" style="width:20px;height:20px;"/>` : ''}
                      ${planted && Assets.nectar(pl.nectar) ? `<img src="${Assets.nectar(pl.nectar)}" style="width:18px;height:18px;"/>` : ''}
                      ${planted && pl.estPercent ? `<span style="font-size:11px;font-weight:700;">+${pl.estPercent}%</span>` : ''}
                    </div>
                    <div style="display:flex;gap:4px;">
                      ${planted ? `<button class="track-mini-btn" data-pl-act="harvestNow" data-slot="${pl.slot}">Harvest</button>` : ''}
                      ${planted ? `<button class="track-mini-btn" data-pl-act="clear" data-slot="${pl.slot}">Clear</button>` : ''}
                    </div>
                  </div>
                </div>`;
              }).join('')}
            </div>
          </div>
          <div class="nm-card">
            <div class="nm-card-head"><span class="nm-card-title">Nectar Targets</span></div>
            <div class="nm-card-body" style="align-items:center;">
              <div class="nectar-rings-wrap">
                <div class="nectar-rings-row">${NECTAR_META.slice(0, 3).map(renderRing).join('')}</div>
                <div class="nectar-rings-row">${NECTAR_META.slice(3, 5).map(renderRing).join('')}</div>
              </div>
              <div class="nm-sub" style="text-align:center;">Switch to <b>Manual</b> or <b>Planters+</b> above to configure automated planting.</div>
            </div>
          </div>
        </div>`;
    }

    // PLANTERS+ (Exact Natro 3-column layout: Nectar Priority | Allowed Planters | Allowed Fields)
    if (mode === 2) {
      const nectarOpts = ['None', 'Comforting', 'Motivating', 'Satisfying', 'Refreshing', 'Invigorating'];
      const autoH = cfgBool('AutomaticHarvestInterval');
      const fullH = cfgBool('HarvestFullGrown');
      return `${topBar}
        <div class="planters-plus-grid">
          <!-- Col 1: Presets, Nectar Priority, Harvest Settings -->
          <div class="nm-card">
            <div class="nm-card-head">
              <span class="nm-card-title">Nectar Priority</span>
              ${renderSelect('nPreset', ['Blue', 'Red', 'White', 'Custom'], cfg('nPreset', 'Blue'))}
            </div>
            <div class="nm-card-body" style="gap:3px;">
              ${[1,2,3,4,5].map(idx => {
                const nName = cfg(`n${idx}priority`, 'Comforting');
                const nMin = Number(cfg(`n${idx}minPercent`, 70));
                const nImg = Assets.nectar(nName);
                return `<div class="nm-row" style="gap:3px;">
                  <span style="font-size:10px;font-weight:800;color:var(--text-dimmed);width:10px;">${idx}</span>
                  ${nImg ? `<img src="${nImg}" style="width:14px;height:14px;object-fit:contain;"/>` : ''}
                  ${renderSelect(`n${idx}priority`, nectarOpts, nName, 'full')}
                  ${renderStepper(`n${idx}minPercent`, nMin, 10, 90, 10)}
                </div>`;
              }).join('')}
              <div style="border-top:1px solid var(--border-subtle);padding-top:4px;margin-top:2px;display:flex;flex-direction:column;gap:3px;">
                <div class="nm-row">
                  <span class="nm-lbl">Harvest Every</span>
                  ${autoH ? '<span class="badge-pill">[Auto]</span>' : fullH ? '<span class="badge-pill">[Full]</span>' : `${renderStepper('HarvestInterval', Number(cfg('HarvestInterval', 2)), 1, 24, 1)}<span class="nm-sub">h</span>`}
                </div>
                <div style="display:flex;gap:4px;">
                  <button class="pill-toggle ${autoH ? 'active' : ''}" style="flex:1;justify-content:center;" data-toggle="AutomaticHarvestInterval" ${dis}>Auto</button>
                  <button class="pill-toggle ${fullH ? 'active' : ''}" style="flex:1;justify-content:center;" data-toggle="HarvestFullGrown" ${dis}>Full Grown</button>
                </div>
                ${renderRowSwitch('Only Planter Field', 'GotoPlanterField')}
                ${renderRowSwitch('Nectar Sipping', 'GatherFieldSipping')}
              </div>
            </div>
          </div>

          <!-- Col 2: Allowed Planters + Max Planters -->
          <div class="nm-card">
            <div class="nm-card-head">
              <span class="nm-card-title">Allowed Planters</span>
              <span style="display:flex;align-items:center;gap:4px;"><span class="nm-sub">Max</span>${renderStepper('MaxAllowedPlanters', Number(cfg('MaxAllowedPlanters', 3)), 0, 3, 1)}</span>
            </div>
            <div class="nm-card-body">
              <div class="planter-pick-grid">
                ${PLANTER_CHECKS.map(([name, key]) => {
                  const on = cfgBool(key);
                  return `<button class="planter-chip ${on ? 'active' : ''}" data-toggle="${key}" title="${esc(name)}" ${dis}>
                    <img src="${Assets.planter(name)}" alt="${esc(name)}"/>
                    <span>${esc(name.replace('Planter of ', ''))}</span>
                  </button>`;
                }).join('')}
              </div>
            </div>
          </div>

          <!-- Col 3: Allowed Fields by Zone + Harvest Options -->
          <div class="nm-card">
            <div class="nm-card-head"><span class="nm-card-title">Allowed Fields</span></div>
            <div class="nm-card-body" style="justify-content:space-between;gap:3px;">
              <div style="display:flex;flex-direction:column;gap:2px;">
                ${FIELD_ZONES.map(z => `
                  <div class="zone-row">
                    <span class="zone-title">${esc(z.name)}</span>
                    <div class="zone-fields">
                      ${z.fields.map(([name, plKey]) => {
                        const on = cfgBool(plKey);
                        return `<button class="field-chip ${on ? 'active' : ''}" data-toggle="${plKey}" title="${esc(name)}" ${dis}>
                          <img src="${Assets.field(name)}" alt="${esc(name)}"/>
                        </button>`;
                      }).join('')}
                    </div>
                  </div>`).join('')}
              </div>
              <div style="border-top:1px solid var(--border-subtle);padding-top:3px;display:flex;flex-direction:column;gap:2px;">
                ${renderRowSwitch('Convert Full Bag Harvest', 'ConvertFullBagHarvest')}
                ${renderRowSwitch('Gather Planter Loot', 'GatherPlanterLoot')}
              </div>
            </div>
          </div>
        </div>`;
    }

    // MANUAL PLANTERS (Exact Natro Cycles 1-9 × 3 Slots + Right Controls)
    const startC = (nav.manualPage - 1) * 3 + 1;
    const mp = S.manualPlanters || [[], [], []];
    const fList = ['', ...((S.lists && S.lists.fields) || [])];
    return `${topBar}
      <div class="planters-manual-grid">
        <div class="nm-card">
          <div class="nm-card-head">
            <span class="nm-card-title">Manual Planter Cycles (Page ${nav.manualPage} of 3)</span>
            <div style="display:flex;gap:4px;">
              <button class="m-btn m-btn-default m-btn-xs" data-mpage="-1" ${nav.manualPage <= 1 ? 'disabled' : ''}>◀ Cycles ${Math.max(1, startC-3)}-${Math.max(3, startC-1)}</button>
              <button class="m-btn m-btn-default m-btn-xs" data-mpage="1" ${nav.manualPage >= 3 ? 'disabled' : ''}>Cycles ${Math.min(7, startC+3)}-${Math.min(9, startC+5)} ▶</button>
            </div>
          </div>
          <div class="nm-card-body" style="justify-content:space-between;gap:4px;">
            ${[1, 2, 3].map(slot => `
              <div>
                <div style="font-size:10px;font-weight:800;color:var(--text-dimmed);margin-bottom:2px;">Slot ${slot}</div>
                <div class="m-cyc-grid">
                  ${[0, 1, 2].map(off => {
                    const cyc = startC + off;
                    const cell = (mp[slot - 1] && mp[slot - 1][cyc - 1]) || { planter: '', field: '', glitter: 0, autoFull: 'Timed' };
                    return `<div class="m-cyc-cell">
                      <span style="font-size:9px;font-weight:800;color:var(--accent);">Cycle #${cyc}</span>
                      ${renderSelect(`MSlot${slot}Cycle${cyc}Planter`, MANUAL_PLANTER_LIST.map(x => ({v:x,l:x||'— Planter —'})), cell.planter, 'full')}
                      ${renderSelect(`MSlot${slot}Cycle${cyc}Field`, fList.map(x => ({v:x,l:x||'— Field —'})), cell.field, 'full')}
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:3px;">
                        <label style="display:flex;align-items:center;gap:2px;font-size:9.5px;font-weight:700;">
                          <input type="checkbox" data-mcheck="MSlot${slot}Cycle${cyc}Glitter" ${Number(cell.glitter) ? 'checked' : ''} ${dis}/>Glitter
                        </label>
                        ${renderSelect(`MSlot${slot}Cycle${cyc}AutoFull`, ['Full','Timed'], cell.autoFull || 'Timed')}
                      </div>
                    </div>`;
                  }).join('')}
                </div>
              </div>`).join('')}
          </div>
        </div>

        <!-- Manual Right Settings Panel -->
        <div class="nm-card">
          <div class="nm-card-head"><span class="nm-card-title">Manual Settings</span></div>
          <div class="nm-card-body" style="justify-content:space-between;">
            <div style="display:flex;flex-direction:column;gap:3px;">
              <span class="nm-sub">Current Cycle (Slots 1–3):</span>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;">
                ${[1, 2, 3].map(s => `<div style="display:flex;flex-direction:column;align-items:center;gap:2px;">
                  <span style="font-size:9.5px;font-weight:700;color:var(--text-dimmed);">Slot ${s}</span>
                  ${renderStepper(`PlanterManualCycle${s}`, Number(cfg(`PlanterManualCycle${s}`, 1)), 1, 9, 1)}
                </div>`).join('')}
              </div>
            </div>
            <div style="border-top:1px solid var(--border-subtle);padding-top:4px;display:flex;flex-direction:column;gap:3px;">
              ${renderRowSwitch('Disable Auto-Harvest', 'MPuffModeA')}
              <div style="display:flex;gap:4px;">
                ${[1,2,3].map(s => `<button class="pill-toggle ${cfgBool('MPuffMode'+s) ? 'active' : ''}" style="flex:1;justify-content:center;" data-toggle="MPuffMode${s}" ${dis}>S${s}</button>`).join('')}
              </div>
            </div>
            <div style="border-top:1px solid var(--border-subtle);padding-top:4px;display:flex;flex-direction:column;gap:3px;">
              ${renderRowSwitch('Gather in Planter Field', 'MPlanterGatherA')}
              <div style="display:flex;gap:4px;">
                ${[1,2,3].map(s => `<button class="pill-toggle ${cfgBool('MPlanterGather'+s) ? 'active' : ''}" style="flex:1;justify-content:center;" data-toggle="MPlanterGather${s}" ${dis}>S${s}</button>`).join('')}
              </div>
            </div>
            <div style="border-top:1px solid var(--border-subtle);padding-top:4px;display:flex;flex-direction:column;gap:3px;">
              ${renderRowSwitch('Convert Full Bag', 'MConvertFullBagHarvest')}
              ${renderRowSwitch('Gather Loot', 'MGatherPlanterLoot')}
              <div class="nm-row"><span class="nm-lbl">Harvest</span>${renderSelect('MHarvestInterval', ['30 mins','1 hour','2 hours','3 hours','4 hours','5 hours','6 hours'], cfg('MHarvestInterval', '2 hours'))}</div>
            </div>
          </div>
        </div>
      </div>`;
  }

  // ==================== TAB 6: STATUS (Exact Natro 2-Column Layout) ====================
  function renderStatus() {
    const logs = (S.runtime && S.runtime.statusLog) || [];
    const st = S.stats || { total: {}, session: {} };
    const rows = [
      ['Runtime', st.total.runtime, st.session.runtime],
      ['Gather', st.total.gather, st.session.gather],
      ['Convert', st.total.convert, st.session.convert],
      ['Vicious Kills', st.total.viciousKills, st.session.viciousKills],
      ['Boss Kills', st.total.bossKills, st.session.bossKills],
      ['Bug Kills', st.total.bugKills, st.session.bugKills],
      ['Planters', st.total.plantersCollected, st.session.plantersCollected],
      ['Quests', st.total.questsComplete, st.session.questsComplete],
      ['Disconnects', st.total.disconnects, st.session.disconnects],
    ];
    const discOn = cfgBool('DiscordCheck');
    const discMode = Number(cfg('DiscordMode', 0)) === 1 ? 'Bot' : 'Webhook';
    const dis = isLocked() ? 'disabled' : '';

    return `
      <div class="grid-2">
        <!-- Status Log -->
        <div class="nm-card">
          <div class="nm-card-head">
            <span class="nm-card-title">Status Log</span>
            <div style="display:flex;align-items:center;gap:5px;">
              <span class="nm-sub">Reverse Order</span>
              ${renderSwitch('StatusLogReverse', cfgBool('StatusLogReverse'))}
            </div>
          </div>
          <div class="nm-card-body">
            <div class="term-log" id="termLogBox">
              ${logs.length ? logs.map(formatLogLine).join('') : '<div class="nm-sub">Waiting for activity...</div>'}
            </div>
          </div>
        </div>

        <!-- Right: Stats + Discord Integration -->
        <div class="col-stack">
          <div class="nm-card" style="flex:1;">
            <div class="nm-card-head">
              <span class="nm-card-title">Stats</span>
              <button class="m-btn m-btn-danger m-btn-xs" id="btnResetStats" ${dis}>Reset Total</button>
            </div>
            <div class="nm-card-body" style="padding:0;">
              <table class="m-table">
                <thead><tr><th>Metric</th><th>Total</th><th>Session</th></tr></thead>
                <tbody>
                  ${rows.map(([k, t, s]) => `<tr><td style="color:var(--text-primary);font-weight:700;">${k}</td><td>${esc(t ?? 0)}</td><td>${esc(s ?? 0)}</td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="nm-card" style="flex:0 0 auto;">
            <div class="nm-card-head">
              <span class="nm-card-title">Discord Integration</span>
              <span class="badge-pill ${discOn ? 'green' : 'gray'}">${discOn ? `${discMode} Active` : 'Disabled'}</span>
            </div>
            <div class="nm-card-body">
              <button class="m-btn m-btn-primary m-btn-full" data-open-modal="discord" ${dis}>${Icons.discord}<span>Change Discord Settings</span></button>
            </div>
          </div>
        </div>
      </div>`;
  }

  function formatLogLine(line) {
    const m = line.match(/^(\[\d\d:\d\d:\d\d\])\s*(.*)$/);
    if (!m) return `<div>${esc(line)}</div>`;
    const cls = /Error|Failed|Disconnected|Warning/i.test(m[2]) ? 'term-err' : /Collected|Completed|Begin|Killed/i.test(m[2]) ? 'term-ok' : '';
    return `<div><span class="term-ts">${esc(m[1])}</span><span class="${cls}">${esc(m[2])}</span></div>`;
  }

  // ==================== TAB 7: SETTINGS (Exact Natro 3-Column × 7 GroupBoxes) ====================
  function renderSettings() {
    const dis = isLocked() ? 'disabled' : '';
    const curTheme = (S.ui && S.ui.theme) || 'dark';
    const curAccent = (S.ui && S.ui.accent) || 'blue';

    return `
      <div class="grid-3 settings-grid">
        <!-- Col 1: GUI + Hive + Reset -->
        <div class="col-stack">
          <div class="nm-card">
            <div class="nm-card-head"><span class="nm-card-title">GUI</span></div>
            <div class="nm-card-body">
              <div class="nm-row">
                <span class="nm-lbl">Theme</span>
                <div class="m-segmented" style="width:106px;">
                  <button class="m-seg-btn ${curTheme === 'dark' ? 'active' : ''}" data-set-theme="dark">Dark</button>
                  <button class="m-seg-btn ${curTheme === 'light' ? 'active' : ''}" data-set-theme="light">Light</button>
                </div>
              </div>
              <div class="nm-row">
                <span class="nm-lbl">Accent</span>
                <div class="swatch-row">
                  ${ACCENTS.map(a => `<button class="swatch-dot ${curAccent === a.id ? 'active' : ''}" style="background:${a.hex};" data-accent-pick="${a.id}" title="${a.id}"></button>`).join('')}
                </div>
              </div>
              <div class="nm-row">
                <span class="nm-lbl">Transparency (%)</span>
                ${renderStepper('GuiTransparency', Number(cfg('GuiTransparency', 0)), 0, 70, 5)}
              </div>
              ${renderRowSwitch('Always On Top', 'AlwaysOnTop')}
            </div>
          </div>

          <div class="nm-card">
            <div class="nm-card-head"><span class="nm-card-title">Hive</span></div>
            <div class="nm-card-body">
              <div class="nm-row"><span class="nm-lbl">Hive Slot <span class="nm-sub">(6-1)</span></span>${renderStepper('HiveSlot', Number(cfg('HiveSlot', 6)), 1, 6, 1)}</div>
              <div class="nm-row"><span class="nm-lbl">My Hive Has Bees</span>${renderStepper('HiveBees', Number(cfg('HiveBees', 50)), 1, 50, 1)}</div>
              <div class="nm-row"><span class="nm-lbl">Claim Method</span>${renderSelect('ClaimMethod', ['ToSlot', 'Detect'], cfg('ClaimMethod', 'ToSlot'))}</div>
            </div>
          </div>

          <div class="nm-card" style="flex:1;">
            <div class="nm-card-head"><span class="nm-card-title">Reset & Presets</span></div>
            <div class="nm-card-body" style="justify-content:center;gap:4px;">
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">
                <button class="m-btn m-btn-default m-btn-xs" data-open-modal="presets" ${dis}>Presets</button>
                <button class="m-btn m-btn-default m-btn-xs" data-open-modal="resetFields" ${dis}>Reset Fields</button>
              </div>
              <button class="m-btn m-btn-danger m-btn-xs m-btn-full" id="btnResetAllSettings" ${dis}>Reset All Settings</button>
            </div>
          </div>
        </div>

        <!-- Col 2: Input + Reconnect -->
        <div class="col-stack">
          <div class="nm-card">
            <div class="nm-card-head"><span class="nm-card-title">Input</span></div>
            <div class="nm-card-body">
              <div class="nm-row">
                <span class="nm-lbl">Add Key Delay (ms)</span>
                ${renderStepper('KeyDelay', Number(cfg('KeyDelay', 20)), 0, 9999, 5)}
              </div>
            </div>
          </div>

          <div class="nm-card" style="flex:1;">
            <div class="nm-card-head">
              <span class="nm-card-title">Reconnect</span>
              <button class="m-btn m-btn-primary m-btn-xs" data-action="testReconnect" ${dis}>Test</button>
            </div>
            <div class="nm-card-body" style="justify-content:space-between;">
              <div>
                <div class="nm-sub" style="margin-bottom:2px;">Private Server Link:</div>
                <input class="m-input full" value="${esc(cfg('PrivServer', ''))}" data-text-input="PrivServer" placeholder="roblox.com/games/..." ${dis}/>
              </div>
              <div class="nm-row">
                <span class="nm-lbl">Join Method</span>
                ${renderSelect('ReconnectMethod', ['Deeplink', 'Browser'], cfg('ReconnectMethod', 'Deeplink'))}
              </div>
              <div style="border-top:1px solid var(--border-subtle);padding-top:4px;display:flex;flex-direction:column;gap:4px;">
                <div class="nm-row">
                  <span class="nm-lbl">Every (hrs)</span>
                  <input class="m-input" style="width:46px;text-align:center;" value="${esc(cfg('ReconnectInterval', ''))}" data-text-input="ReconnectInterval" placeholder="Off" ${dis}/>
                </div>
                <div class="nm-row">
                  <span class="nm-lbl">Start (UTC)</span>
                  <div style="display:flex;align-items:center;gap:2px;">
                    <input class="m-input" style="width:32px;text-align:center;" value="${esc(cfg('ReconnectHour', ''))}" data-text-input="ReconnectHour" placeholder="HH" ${dis}/>
                    <span>:</span>
                    <input class="m-input" style="width:32px;text-align:center;" value="${esc(cfg('ReconnectMin', ''))}" data-text-input="ReconnectMin" placeholder="MM" ${dis}/>
                  </div>
                </div>
              </div>
              ${renderRowSwitch('Fallback to Public', 'PublicFallback')}
              <div class="nm-row" style="border-top:1px solid var(--border-subtle);padding-top:4px;">
                <span class="badge-pill">${esc(S.runtime.detectedRoblox || 'Unknown')}</span>
                <button class="m-btn m-btn-default m-btn-xs" data-action="refreshRoblox" ${dis}>Refresh</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Col 3: Character -->
        <div class="col-stack">
          <div class="nm-card" style="flex:1;">
            <div class="nm-card-head"><span class="nm-card-title">Character</span></div>
            <div class="nm-card-body" style="justify-content:space-between;">
              <div class="nm-row">
                <span class="nm-lbl">Move Speed ${renderHelp('Base movement speed WITHOUT Haste')}</span>
                <input class="m-input" style="width:52px;text-align:center;" value="${esc(cfg('MoveSpeedNum', 28))}" data-text-input="MoveSpeedNum" ${dis}/>
              </div>
              ${renderRowSwitch('MoveSpeed Correction', 'NewWalk')}
              <div class="nm-row"><span class="nm-lbl">Move Method</span>${renderSelect('MoveMethod', ['Cannon', 'Walk'], cfg('MoveMethod', 'Cannon'))}</div>
              <div class="nm-row"><span class="nm-lbl">Sprinkler Type</span>${renderSelect('SprinklerType', ['None','Basic','Silver','Golden','Diamond','Supreme'], cfg('SprinklerType', 'Supreme'))}</div>
              <div class="nm-row"><span class="nm-lbl">Convert Balloon</span>${renderSelect('ConvertBalloon', ['Never','Every','Always','Gather'], cfg('ConvertBalloon', 'Gather'))}</div>
              <div class="nm-row">
                <span class="nm-sub" style="padding-left:8px;border-left:2px solid var(--border);margin-left:4px;">Every (Mins)</span>
                ${renderStepper('ConvertMins', Number(cfg('ConvertMins', 30)), 1, 999, 5, null, cfg('ConvertBalloon') !== 'Every')}
              </div>
              ${renderRowSwitch('Disable Tool Use', 'DisableToolUse')}
            </div>
          </div>
        </div>
      </div>`;
  }

  // ==================== TAB 8: MISC (Exact Natro 3-Column × 8 GroupBoxes) ====================
  function renderMisc() {
    const dis = isLocked() ? 'disabled' : '';
    return `
      <div class="grid-3">
        <!-- Col 1: Hive Tools + Other Tools -->
        <div class="col-stack">
          <div class="nm-card" style="flex:1;">
            <div class="nm-card-head"><span class="nm-card-title">Hive Tools</span></div>
            <div class="nm-card-body" style="justify-content:center;gap:7px;">
              <button class="m-btn m-btn-default m-btn-full" style="height:34px;" data-action="openBasicEgg" ${dis}>Gifted Basic Bee Auto-Hatcher</button>
              <button class="m-btn m-btn-default m-btn-full" style="height:34px;" data-action="openBitterberry" ${dis}>Bitterberry Auto-Feeder</button>
              <button class="m-btn m-btn-primary m-btn-full" style="height:34px;" data-action="openAutoJelly" ${dis}>Auto-Jelly</button>
            </div>
          </div>
          <div class="nm-card">
            <div class="nm-card-head"><span class="nm-card-title">Other Tools</span></div>
            <div class="nm-card-body">
              <button class="m-btn m-btn-default m-btn-full" style="height:32px;" data-action="openExportHive" ${dis}>Export Hive Bee List (Hive Builder)</button>
            </div>
          </div>
        </div>

        <!-- Col 2: Calculators + Roblox FPS Editor + AutoClicker -->
        <div class="col-stack">
          <div class="nm-card" style="flex:1;">
            <div class="nm-card-head"><span class="nm-card-title">Calculators</span></div>
            <div class="nm-card-body" style="justify-content:center;">
              <button class="m-btn m-btn-default m-btn-full" style="height:36px;" data-open-modal="calculators" ${dis}>BSS Calculators (Google Sheets)</button>
            </div>
          </div>
          <div class="nm-card" style="flex:1;">
            <div class="nm-card-head"><span class="nm-card-title">Roblox FPS Editor</span></div>
            <div class="nm-card-body" style="justify-content:center;">
              <button class="m-btn m-btn-default m-btn-full" style="height:36px;" data-action="openFpsEditor" ${dis}>Edit FPS</button>
            </div>
          </div>
          <div class="nm-card" style="flex:1;">
            <div class="nm-card-head">
              <span class="nm-card-title">AutoClicker (${esc(cfg('AutoClickerHotkey', 'F4'))})</span>
              <button class="m-btn m-btn-primary m-btn-xs" data-action="toggleAutoClicker">Toggle</button>
            </div>
            <div class="nm-card-body" style="justify-content:center;">
              <button class="m-btn m-btn-default m-btn-full" style="height:34px;" data-open-modal="autoclicker" ${dis}>AutoClicker Settings</button>
            </div>
          </div>
        </div>

        <!-- Col 3: Macro Tools + Discord Tools + Bugs & Suggestions -->
        <div class="col-stack">
          <div class="nm-card" style="flex:1.25;">
            <div class="nm-card-head"><span class="nm-card-title">Macro Tools</span></div>
            <div class="nm-card-body" style="justify-content:center;gap:5px;">
              <button class="m-btn m-btn-default m-btn-full" data-open-modal="hotkeys" ${dis}>Change Hotkeys</button>
              <button class="m-btn m-btn-default m-btn-full" data-open-modal="debug" ${dis}>Debug Options</button>
              <button class="m-btn m-btn-default m-btn-full" data-open-modal="priority" ${dis}>Task Priority Order</button>
              <button class="m-btn m-btn-default m-btn-full" data-action="openAutoStart" ${dis}>Auto-Start Manager</button>
            </div>
          </div>
          <div class="nm-card">
            <div class="nm-card-head"><span class="nm-card-title">Discord Tools</span></div>
            <div class="nm-card-body">
              <button class="m-btn m-btn-default m-btn-full" style="height:30px;" data-open-modal="night" ${dis}>Night Detection Announcement</button>
            </div>
          </div>
          <div class="nm-card">
            <div class="nm-card-head"><span class="nm-card-title">Bugs &amp; Suggestions</span></div>
            <div class="nm-card-body" style="flex-direction:row;gap:5px;">
              <button class="m-btn m-btn-default" style="flex:1;" data-action="openBugs">Report Bugs</button>
              <button class="m-btn m-btn-default" style="flex:1;" data-action="openSuggestions">Suggestions</button>
            </div>
          </div>
        </div>
      </div>`;
  }

  // ==================== TAB 9: CREDITS (Fan-Made Notice + Official Links) ====================
  function renderCredits() {
    return `
      <div class="nm-card" style="flex:0 0 auto;border-left:3px solid var(--accent);">
        <div class="nm-card-body" style="padding:6px 10px;gap:2px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="font-size:11.5px;font-weight:800;color:var(--text-primary);">Fan-Made Project Notice</span>
            <span class="badge-pill">Natro Macro - UI revamp v${esc(S.runtime.revVersionID || '1.0.0')} · GPLv3</span>
          </div>
          <div style="font-size:10px;color:var(--text-secondary);line-height:1.38;">
            This macro is entirely based on <b>Natro Macro</b>, so please join Natro Macro's official Discord server and try it there first, then come back here. Also, I recommend you try <b>Revolution Macro</b> too!
            <div style="margin-top:3px;font-size:9.5px;color:var(--text-dimmed);">
              Unofficial fan-made <b>GPLv3</b> fork (no warranty) with an independently written WebView2 UI (<b>Mantine</b> &amp; <b>Tabler Icons</b>, MIT). Not affiliated with, endorsed by, or maintained by <b>Natro Team</b>, <b>Revolution Software LLC</b>, <b>Roblox Corporation</b>, or <b>Onett</b>.
            </div>
          </div>
        </div>
      </div>
      <div class="grid-2">
        <div class="nm-card">
          <div class="nm-card-head">
            <span class="nm-card-title">Natro Macro (Official)</span>
            <span class="badge-pill">v${esc(S.runtime.versionID || '1.1.2')} · GPLv3</span>
          </div>
          <div class="nm-card-body" style="justify-content:space-between;gap:6px;">
            <div style="font-size:10.5px;color:var(--text-secondary);line-height:1.45;">
              Created and maintained by the <b>Natro Team</b> and Bee Swarm Simulator community contributors. Powers 100% of this macro's paths, patterns, planters, quests, and submacros.
              <div style="margin-top:5px;font-family:var(--font-mono);font-size:9.5px;color:var(--text-dimmed);line-height:1.5;">
                GitHub: github.com/NatroTeam/NatroMacro<br/>
                Discord: discord.gg/natromacro<br/>
                <span style="opacity:0.8;">(Natro Team has no official website)</span>
              </div>
            </div>
            <div style="display:flex;gap:5px;">
              <button class="m-btn m-btn-primary" style="flex:1;" data-action="openDiscord">${Icons.discord}<span>Discord</span></button>
              <button class="m-btn m-btn-default" style="flex:1;" data-action="openGitHub">${Icons.github}<span>GitHub</span></button>
            </div>
          </div>
        </div>

        <div class="nm-card">
          <div class="nm-card-head">
            <span class="nm-card-title">Revolution Macro (Official)</span>
            <span class="badge-pill">UI Inspiration</span>
          </div>
          <div class="nm-card-body" style="justify-content:space-between;gap:6px;">
            <div style="font-size:10.5px;color:var(--text-secondary);line-height:1.45;">
              Created by <b>Liam (nosyliam)</b> / Revolution Software LLC. Visual UI inspiration only — <b>no Revolution Macro code, models, or assets are included</b>. Reference links are for credit &amp; identification only.
              <div style="margin-top:5px;font-family:var(--font-mono);font-size:9.5px;color:var(--text-dimmed);line-height:1.5;">
                Website: revolutionmacro.com<br/>
                GitHub: github.com/nosyliam/revolution-macro<br/>
                Discord: discord.gg/revolutionmacro
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:5px;">
              <button class="m-btn m-btn-primary m-btn-full" data-action="openRevWebsite">${Icons.globe}<span>Official Website (revolutionmacro.com)</span></button>
              <div style="display:flex;gap:5px;">
                <button class="m-btn m-btn-default" style="flex:1;" data-action="openRevDiscord">${Icons.discord}<span>Discord</span></button>
                <button class="m-btn m-btn-default" style="flex:1;" data-action="openRevGitHub">${Icons.github}<span>GitHub</span></button>
              </div>
            </div>
          </div>
        </div>
      </div>`;
  }

  // ==================== MODERN NATRO SUB-MODALS ====================
  function openModalShell(title, bodyHtml, footerHtml) {
    const backdrop = document.getElementById('modalBackdrop');
    const box = document.getElementById('modalBox');
    box.innerHTML = `
      <div class="modal-header">
        <span>${esc(title)}</span>
        <button class="win-btn" id="modalCloseBtn">${Icons.close}</button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
      ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}`;
    backdrop.classList.remove('hidden');
    document.getElementById('modalCloseBtn').onclick = closeModal;
    backdrop.onclick = (e) => { if (e.target === backdrop) closeModal(); };
    bindDynamicEvents(box);
  }

  function closeModal() {
    activeModal = null;
    listeningHotkey = null;
    document.getElementById('modalBackdrop').classList.add('hidden');
  }

  function openConfirmModal(title, message, confirmLabel, onConfirm, danger = false) {
    activeModal = null;
    openModalShell(
      title,
      `<div style="font-size:12px;color:var(--text-secondary);line-height:1.45;">${esc(message)}</div>`,
      `<button class="m-btn m-btn-default" id="cmCancel">Cancel</button>
       <button class="m-btn ${danger ? 'm-btn-danger' : 'm-btn-primary'}" id="cmOk">${esc(confirmLabel)}</button>`
    );
    document.getElementById('cmCancel').onclick = closeModal;
    document.getElementById('cmOk').onclick = () => { closeModal(); onConfirm(); };
  }

  function openNamedModal(name) {
    activeModal = name;
    modalSubTab = 0;
    refreshActiveModal();
  }

  function refreshActiveModal() {
    if (!activeModal || !S) return;
    const dis = isLocked() ? 'disabled' : '';
    const doneBtn = `<button class="m-btn m-btn-primary" id="modDoneBtn">Done</button>`;

    if (activeModal === 'mmOptions') {
      const body = `
        ${renderRowSwitch('Allow Gather Interrupt for Memory Match', 'MemoryMatchInterruptCheck')}
        <div class="nm-sub" style="margin-top:2px;">Ignore Items (toggle ON to ignore during Memory Match):</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;">
          ${MM_IGNORE_ITEMS.map(([l, k]) => renderRowSwitch(l, k)).join('')}
        </div>`;
      openModalShell('Memory Match Options', body, doneBtn);
    } else if (activeModal === 'afb') {
      const refreshOpts = [8,8.5,9,9.5,10,10.5,11,11.5,12,12.5,13,13.5,14,14.5,15];
      const slotOpts = ['None','2','3','4','5','6','7'];
      const body = `
        ${renderRowSwitch('Activate Auto Field Boost', 'AutoFieldBoostActive')}
        <div class="nm-row"><span class="nm-lbl">Re-Buff Every (Mins)</span>${renderSelect('AutoFieldBoostRefresh', refreshOpts, cfg('AutoFieldBoostRefresh', 12.5))}</div>
        <div style="border-top:1px solid var(--border-subtle);padding-top:6px;display:grid;grid-template-columns:1fr 1fr;gap:5px 12px;">
          ${renderRowSwitch('Use Dice', 'AFBDiceEnable')}
          <div class="nm-row"><span class="nm-lbl">Dice Slot</span>${renderSelect('AFBDiceHotbar', slotOpts, cfg('AFBDiceHotbar', 'None'))}</div>
          ${renderRowSwitch('Use Glitter', 'AFBGlitterEnable')}
          <div class="nm-row"><span class="nm-lbl">Glitter Slot</span>${renderSelect('AFBGlitterHotbar', slotOpts, cfg('AFBGlitterHotbar', 'None'))}</div>
          ${renderRowSwitch('Use Field Booster', 'AFBFieldEnable')}
          <div></div>
          ${renderRowSwitch('Limit Dice', 'AFBDiceLimitEnable')}
          <div class="nm-row"><span class="nm-lbl">Max Dice</span>${renderStepper('AFBDiceLimit', Number(cfg('AFBDiceLimit', 1)), 1, 999, 1)}</div>
          ${renderRowSwitch('Limit Glitter', 'AFBGlitterLimitEnable')}
          <div class="nm-row"><span class="nm-lbl">Max Glitter</span>${renderStepper('AFBGlitterLimit', Number(cfg('AFBGlitterLimit', 1)), 1, 999, 1)}</div>
          ${renderRowSwitch('Limit Hours', 'AFBHoursLimitEnable')}
          <div class="nm-row"><span class="nm-lbl">Max Hours</span><input class="m-input" style="width:58px;text-align:center;" value="${esc(cfg('AFBHoursLimit', 0.01))}" data-text-input="AFBHoursLimit" ${dis}/></div>
        </div>`;
      openModalShell('Auto Field Boost Settings', body, doneBtn);
    } else if (activeModal === 'boostedFields') {
      const body = FIELD_ZONES.filter(z => z.fields.some(f => f[2])).map(z => `
        <div class="zone-row">
          <span class="zone-title">${esc(z.name)}</span>
          <div class="zone-fields">
            ${z.fields.filter(f => f[2]).map(([name, _, bKey]) => `
              <button class="field-chip ${cfgBool(bKey) ? 'active' : ''}" data-toggle="${bKey}" title="${esc(name)}" ${dis}>
                <img src="${Assets.field(name)}" alt="${esc(name)}"/>
              </button>`).join('')}
          </div>
        </div>`).join('');
      openModalShell('Select Boosted Gather Fields', body, doneBtn);
    } else if (activeModal === 'discord') {
      const pills = ['Connection', 'Screenshots', 'Pings'].map((p, idx) =>
        `<button class="mod-pill ${modalSubTab === idx ? 'active' : ''}" data-mod-sub="${idx}">${p}</button>`
      ).join('');
      const dMode = Number(cfg('DiscordMode', 0));
      let content = '';
      if (modalSubTab === 0) {
        content = `
          ${renderRowSwitch('Enable Discord Integration', 'DiscordCheck')}
          <div class="nm-row"><span class="nm-lbl">Mode</span>${renderSelect('DiscordMode', [{v:0,l:'Webhook'},{v:1,l:'Discord Bot'}], dMode)}</div>
          ${dMode === 0 ? `
            <div><div class="nm-sub">Webhook URL</div><input class="m-input full" type="password" value="${esc(cfg('Webhook',''))}" data-text-input="Webhook" placeholder="https://discord.com/api/webhooks/..." ${dis}/></div>` : `
            <div><div class="nm-sub">Bot Token</div><input class="m-input full" type="password" value="${esc(cfg('BotToken',''))}" data-text-input="BotToken" ${dis}/></div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
              <div><div class="nm-sub">Main Channel ID</div><input class="m-input full" value="${esc(cfg('MainChannelID',''))}" data-text-input="MainChannelID" ${dis}/></div>
              <div><div class="nm-sub">Report Channel ID</div><input class="m-input full" value="${esc(cfg('ReportChannelID',''))}" data-text-input="ReportChannelID" ${dis}/></div>
            </div>
            ${renderRowSwitch('Use Main Channel', 'MainChannelCheck')}
            ${renderRowSwitch('Use Report Channel', 'ReportChannelCheck')}
            <div class="nm-row"><span class="nm-lbl">Command Prefix</span><input class="m-input" style="width:52px;text-align:center;" value="${esc(cfg('commandPrefix','?'))}" data-text-input="commandPrefix" ${dis}/></div>`}`;
      } else if (modalSubTab === 1) {
        content = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;">
          ${renderRowSwitch('Enable Screenshots', 'ssCheck')}
          ${renderRowSwitch('Hourly Honey Report', 'HoneyUpdateSSCheck')}
          ${renderRowSwitch('Critical Errors', 'CriticalSSCheck')}
          ${renderRowSwitch('Amulets', 'AmuletSSCheck')}
          ${renderRowSwitch('Machines', 'MachineSSCheck')}
          ${renderRowSwitch('Balloons', 'BalloonSSCheck')}
          ${renderRowSwitch('Vicious Bee', 'ViciousSSCheck')}
          ${renderRowSwitch('Deaths', 'DeathSSCheck')}
          ${renderRowSwitch('Planters', 'PlanterSSCheck')}
          ${renderRowSwitch('Debug Screenshots', 'ssDebugging')}
        </div>`;
      } else {
        content = `
          ${renderRowSwitch('Enable Critical Pings', 'criticalCheck')}
          <div class="nm-row"><span class="nm-lbl">Discord User ID</span><input class="m-input" style="width:160px;" value="${esc(cfg('discordUID',''))}" data-text-input="discordUID" ${dis}/></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;">
            ${renderRowSwitch('Critical Error', 'CriticalErrorPingCheck')}
            ${renderRowSwitch('Disconnect', 'DisconnectPingCheck')}
            ${renderRowSwitch('Game Frozen', 'GameFrozenPingCheck')}
            ${renderRowSwitch('Phantom Planter', 'PhantomPingCheck')}
            ${renderRowSwitch('Unexpected Death', 'UnexpectedDeathPingCheck')}
            ${renderRowSwitch('Emergency Balloon', 'EmergencyBalloonPingCheck')}
          </div>`;
      }
      openModalShell('Discord Integration Settings', `<div class="setting-pill-bar">${pills}</div>${content}`, doneBtn);
    } else if (activeModal === 'autoclicker') {
      const body = `
        <div class="nm-row"><span class="nm-lbl">Click Mode</span>${renderSelect('ClickMode', [{v:1,l:'Infinite'},{v:0,l:'Fixed Count'}], Number(cfg('ClickMode', 1)))}</div>
        <div class="nm-row"><span class="nm-lbl">Click Count</span>${renderStepper('ClickCount', Number(cfg('ClickCount', 1000)), 1, 999999, 50)}</div>
        <div class="nm-row"><span class="nm-lbl">Click Delay (ms)</span>${renderStepper('ClickDelay', Number(cfg('ClickDelay', 10)), 1, 5000, 5)}</div>
        <div class="nm-row"><span class="nm-lbl">Click Hold Duration (ms)</span>${renderStepper('ClickDuration', Number(cfg('ClickDuration', 50)), 1, 5000, 10)}</div>`;
      openModalShell(`AutoClicker Settings (${cfg('AutoClickerHotkey', 'F4')})`, body, `<button class="m-btn m-btn-default" data-action="toggleAutoClicker">Toggle Now</button>${doneBtn}`);
    } else if (activeModal === 'hotkeys') {
      const hks = [
        ['Start Macro', 'StartHotkey'], ['Pause / Resume', 'PauseHotkey'], ['Stop Macro', 'StopHotkey'],
        ['AutoClicker', 'AutoClickerHotkey'], ['Planter Timers', 'TimersHotkey'], ['Debug Report', 'DebugHotkey'],
      ];
      const body = `
        ${hks.map(([l, k]) => `<div class="nm-row">
          <span class="nm-lbl">${l}</span>
          <button class="hk-btn ${listeningHotkey === k ? 'listening' : ''}" data-hk-bind="${k}" ${dis}>${listeningHotkey === k ? 'Press key...' : esc(cfg(k,''))}</button>
        </div>`).join('')}
        <div style="border-top:1px solid var(--border-subtle);padding-top:5px;">${renderRowSwitch('Show Macro Window on Pause', 'ShowOnPause')}</div>`;
      openModalShell('Change Hotkeys', body, `<button class="m-btn m-btn-default" data-action="resetHotkeys" ${dis}>Restore Defaults</button>${doneBtn}`);
    } else if (activeModal === 'debug') {
      const body = `
        ${renderRowSwitch('Enable Debug Log', 'DebugLogEnabled')}
        ${renderRowSwitch('Hide Error Popups', 'HideErrors')}
        ${renderRowSwitch('Ignore Incorrect Roblox Settings Warning', 'IgnoreIncorrectRobloxSettings')}
        ${renderRowSwitch('Field Drift Compensation Warning', 'FDCWarn')}
        ${renderRowSwitch('Announce Guiding Star', 'AnnounceGuidingStar')}`;
      openModalShell('Debug Options', body, `<button class="m-btn m-btn-default" data-action="copyDebugLog">Copy Debug Report</button>${doneBtn}`);
    } else if (activeModal === 'night') {
      const body = `
        ${renderRowSwitch('Announce Night Detection', 'NightAnnouncementCheck')}
        <div class="nm-row"><span class="nm-lbl">Name</span><input class="m-input" style="width:190px;" value="${esc(cfg('NightAnnouncementName',''))}" data-text-input="NightAnnouncementName" ${dis}/></div>
        <div class="nm-row"><span class="nm-lbl">Ping Role / User ID</span><input class="m-input" style="width:190px;" value="${esc(cfg('NightAnnouncementPingID',''))}" data-text-input="NightAnnouncementPingID" ${dis}/></div>
        <div><div class="nm-sub">Webhook URL</div><input class="m-input full" type="password" value="${esc(cfg('NightAnnouncementWebhook',''))}" data-text-input="NightAnnouncementWebhook" ${dis}/></div>`;
      openModalShell('Night Detection Announcement', body, doneBtn);
    } else if (activeModal === 'priority') {
      const names = (S.lists && S.lists.priorityNames) || ['Night','Mondo','Planter','Bugrun','Collect','QuestRotate','Boost','GoGather'];
      const order = String(cfg('priorityListNumeric', 12345678)).split('').map(Number);
      const body = order.map((num, idx) => `
        <div class="nm-row" style="background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:5px;padding:4px 8px;">
          <span class="nm-lbl"><span class="badge-pill">${idx + 1}</span> ${esc(names[num - 1] || num)}</span>
          <div style="display:flex;gap:4px;">
            <button class="m-btn m-btn-default m-btn-xs" data-prio-move="${idx}" data-dir="-1" ${idx === 0 || isLocked() ? 'disabled' : ''}>▲</button>
            <button class="m-btn m-btn-default m-btn-xs" data-prio-move="${idx}" data-dir="1" ${idx === order.length - 1 || isLocked() ? 'disabled' : ''}>▼</button>
          </div>
        </div>`).join('');
      openModalShell('Task Priority Order', body, `<button class="m-btn m-btn-default" id="btnResetPriority" ${dis}>Default Order</button>${doneBtn}`);
    } else if (activeModal === 'resetFields') {
      const fields = (S.lists && S.lists.fields) || [];
      const body = `
        <div class="nm-sub">Click any field to restore its standard Natro defaults:</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;">
          ${fields.map(f => `<button class="m-btn m-btn-default" style="justify-content:flex-start;gap:5px;" data-reset-fld="${esc(f)}" ${dis}>
            <img src="${Assets.field(f)}" style="width:16px;height:16px;object-fit:contain;"/><span>${esc(f)}</span>
          </button>`).join('')}
        </div>`;
      openModalShell('Reset Field Defaults', body, `<button class="m-btn m-btn-danger" data-reset-fld="all" ${dis}>Reset All Fields</button>${doneBtn}`);
    } else if (activeModal === 'presets') {
      const presets = (S.runtime && S.runtime.presets) || ['Default'];
      const cur = (S.runtime && S.runtime.activePreset) || 'Default';
      const body = `
        <div style="display:flex;gap:6px;">
          <input class="m-input full" id="newPresetInput" placeholder="New preset name..." ${dis}/>
          <button class="m-btn m-btn-primary" id="btnSavePreset" ${dis}>Save Current</button>
        </div>
        ${presets.map(pn => `
          <div class="nm-row" style="background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:5px;padding:5px 8px;">
            <span class="nm-lbl">${esc(pn)} ${pn === cur ? '<span class="badge-pill green">Active</span>' : ''}</span>
            <div style="display:flex;gap:4px;">
              ${pn !== cur ? `<button class="m-btn m-btn-primary m-btn-xs" data-preset-load="${esc(pn)}" ${dis}>Load</button>` : `<button class="m-btn m-btn-default m-btn-xs" data-preset-save="${esc(pn)}" ${dis}>Overwrite</button>`}
              ${pn !== 'Default' ? `<button class="m-btn m-btn-danger m-btn-xs" data-preset-del="${esc(pn)}" ${dis}>Delete</button>` : ''}
            </div>
          </div>`).join('')}`;
      openModalShell('Config Presets', body, doneBtn);
    } else if (activeModal === 'calculators') {
      const calcs = [
        ['Ticket Shop Calculator', 'calcTicketShop'],
        ['SSA Calculator', 'calcSSA'],
        ['Bond Calculator', 'calcBond'],
        ['Beequip Chances', 'calcBeequip'],
      ];
      const body = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
          ${calcs.map(([label, act]) => `
            <button class="m-btn m-btn-default m-btn-full" style="height:36px;gap:6px;" data-action="${act}">
              ${Icons.globe}<span>${esc(label)}</span>
            </button>`).join('')}
        </div>
        <div class="nm-sub" style="text-align:center;margin-top:4px;font-size:10.5px;">
          Credits to <b>SP</b> and <b>gyhkijffk</b> for these calculators!
        </div>`;
      openModalShell('BSS Calculators (Google Sheets)', body, doneBtn);
    }

    const done = document.getElementById('modDoneBtn');
    if (done) done.onclick = closeModal;
  }

  function openItemSlotModal(kind, slot) {
    activeModal = null;
    const isBlender = kind === 'blender';
    const list = (S.lists && (isBlender ? S.lists.blenderItems : S.lists.shrineItems)) || [];
    const curItem = cfg(`${isBlender ? 'Blender' : 'Shrine'}Item${slot}`, 'None');
    const curAmt = Number(cfg(`${isBlender ? 'Blender' : 'Shrine'}Amount${slot}`, 1)) || 1;
    const curIdx = cfg(`${isBlender ? 'Blender' : 'Shrine'}Index${slot}`, 1);
    const isInf = String(curIdx) === 'Infinite';
    let selItem = (curItem && curItem !== 'None') ? curItem : list[0];

    const body = `
      <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:5px;max-height:155px;overflow-y:auto;">
        ${list.map(it => `<button class="planter-chip ${it === selItem ? 'active' : ''}" data-pick-item="${esc(it)}" title="${esc(prettyItemName(it))}">
          <img src="${Assets.item(it)}" alt="${esc(it)}"/>
          <span>${esc(prettyItemName(it))}</span>
        </button>`).join('')}
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px;">
        <div class="nm-row"><span class="nm-lbl">Amount</span><input class="m-input" id="modItemAmt" type="number" min="1" max="999" value="${curAmt}" style="width:65px;text-align:center;"/></div>
        <div class="nm-row"><span class="nm-lbl">Repeat</span><input class="m-input" id="modItemIdx" type="number" min="1" max="999" value="${isInf ? 1 : curIdx}" style="width:65px;text-align:center;" ${isInf ? 'disabled' : ''}/></div>
      </div>
      <label style="display:flex;align-items:center;gap:6px;font-weight:700;font-size:11px;">
        <input type="checkbox" id="modItemInf" ${isInf ? 'checked' : ''}/> Repeat Infinitely (∞)
      </label>`;

    openModalShell(`${isBlender ? 'Blender' : 'Wind Shrine'} Slot ${slot}`, body, `
      <button class="m-btn m-btn-default" id="modItemCancel">Cancel</button>
      <button class="m-btn m-btn-primary" id="modItemSave">Add to Slot ${slot}</button>`);

    const box = document.getElementById('modalBox');
    box.querySelectorAll('[data-pick-item]').forEach(btn => {
      btn.onclick = () => {
        selItem = btn.dataset.pickItem;
        box.querySelectorAll('[data-pick-item]').forEach(b => b.classList.toggle('active', b.dataset.pickItem === selItem));
      };
    });
    const infCb = document.getElementById('modItemInf');
    const idxIn = document.getElementById('modItemIdx');
    infCb.onchange = () => { idxIn.disabled = infCb.checked; };
    document.getElementById('modItemCancel').onclick = closeModal;
    document.getElementById('modItemSave').onclick = () => {
      const amount = Math.max(1, Math.min(999, parseInt(document.getElementById('modItemAmt').value, 10) || 1));
      const index = infCb.checked ? 'Infinite' : Math.max(1, Math.min(999, parseInt(idxIn.value, 10) || 1));
      postToHost({ cmd: isBlender ? 'setBlender' : 'setShrine', slot, item: selItem, amount, index });
      closeModal();
    };
  }

  // ==================== RENDER & EVENTS ====================
  function renderMain() {
    if (!S) return;
    const mc = document.getElementById('mainContent');
    let html = '';
    if (nav.tab === 'gather') html = renderGather();
    else if (nav.tab === 'collect') html = renderCollectKill();
    else if (nav.tab === 'boost') html = renderBoost();
    else if (nav.tab === 'quests') html = renderQuests();
    else if (nav.tab === 'planters') html = renderPlanters();
    else if (nav.tab === 'status') html = renderStatus();
    else if (nav.tab === 'settings') html = renderSettings();
    else if (nav.tab === 'misc') html = renderMisc();
    else if (nav.tab === 'credits') html = renderCredits();

    mc.innerHTML = html;
    bindDynamicEvents(mc);
  }

  function bindDynamicEvents(root) {
    root.querySelectorAll('[data-toggle]').forEach(el => {
      el.onclick = () => {
        if (isLocked() || el.classList.contains('disabled')) return;
        if (document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-text-input], [data-num-input]')) {
          document.activeElement.blur();
        }
        const key = el.dataset.toggle;
        const next = key === 'BugrunSelectAll' ? (el.classList.contains('checked') ? 0 : 1) : (cfgBool(key) ? 0 : 1);
        setCfg(key, next);
      };
    });

    root.querySelectorAll('[data-set-key]').forEach(el => {
      el.onclick = () => {
        if (isLocked() || el.classList.contains('disabled')) return;
        const raw = el.dataset.setVal;
        setCfg(el.dataset.setKey, /^\d+$/.test(raw) ? Number(raw) : raw);
      };
    });

    root.querySelectorAll('[data-select]').forEach(sel => {
      sel.onchange = () => {
        const key = sel.dataset.select, raw = sel.value;
        const val = (['StickerStackMode','DiscordMode','ClickMode','SnailTime','ChickTime'].includes(key) && /^\d+$/.test(raw)) ? Number(raw) : raw;
        setCfg(key, val);
      };
    });

    root.querySelectorAll('[data-step]').forEach(btn => {
      btn.onclick = () => {
        if (isLocked()) return;
        const key = btn.dataset.step, dir = Number(btn.dataset.dir), min = Number(btn.dataset.min), max = Number(btn.dataset.max), inc = Number(btn.dataset.inc || 1);
        if (btn.dataset.labels) {
          const arr = btn.dataset.labels.split(',');
          let idx = arr.indexOf(String(cfg(key, arr[0])));
          if (idx < 0) idx = 0;
          setCfg(key, arr[Math.max(0, Math.min(arr.length - 1, idx + dir))]);
        } else {
          setCfg(key, Math.max(min, Math.min(max, Number(cfg(key, min)) + dir * inc)));
        }
      };
    });

    root.querySelectorAll('[data-num-input]').forEach(inp => {
      inp.onchange = () => {
        const min = Number(inp.dataset.min), max = Number(inp.dataset.max);
        setCfg(inp.dataset.numInput, Math.max(min, Math.min(max, parseInt(inp.value, 10) || min)));
      };
    });

    root.querySelectorAll('[data-text-input]').forEach(inp => {
      inp.onchange = () => setCfg(inp.dataset.textInput, inp.value.trim());
    });

    root.querySelectorAll('[data-backpack]').forEach(rng => {
      const slot = rng.dataset.backpack;
      rng.oninput = () => {
        const v = Number(rng.value);
        const lbl = document.getElementById(`bpLbl${slot}`);
        const fill = document.getElementById(`bpFill${slot}`);
        if (lbl) lbl.textContent = `${v}%`;
        if (fill) { fill.style.width = `${v}%`; fill.style.background = backpackColor(v); }
      };
      rng.onchange = () => setCfg(`FieldUntilPack${slot}`, Number(rng.value));
    });

    root.querySelectorAll('[data-select-current]').forEach(b => b.onclick = () => {
      if (!isLocked()) setCfg('CurrentFieldNum', Number(b.dataset.selectCurrent));
    });

    root.querySelectorAll('[data-field-act]').forEach(b => b.onclick = () => {
      const act = b.dataset.fieldAct, slot = Number(b.dataset.slot);
      if (act === 'saveDefault') {
        openConfirmModal('Save Field Defaults', `Update default settings for ${cfg(`FieldName${slot}`)} with current slot ${slot} settings?`, 'Save Defaults', () => {
          postToHost({ cmd: 'fieldAction', action: 'saveDefault', slot });
        });
      } else postToHost({ cmd: 'fieldAction', action: act, slot });
    });

    root.querySelectorAll('[data-ck-sub]').forEach(b => b.onclick = () => { nav.collectSub = b.dataset.ckSub; renderMain(); });

    root.querySelectorAll('[data-blender-btn]').forEach(b => b.onclick = () => {
      const slot = Number(b.dataset.blenderBtn);
      if (Number(b.dataset.has)) postToHost({ cmd: 'setBlender', slot, item: 'None', amount: 0, index: 1 });
      else openItemSlotModal('blender', slot);
    });
    root.querySelectorAll('[data-shrine-btn]').forEach(b => b.onclick = () => {
      const slot = Number(b.dataset.shrineBtn);
      if (Number(b.dataset.has)) postToHost({ cmd: 'setShrine', slot, item: 'None', amount: 0, index: 1 });
      else openItemSlotModal('shrine', slot);
    });

    root.querySelectorAll('[data-mpage]').forEach(b => b.onclick = () => {
      nav.manualPage = Math.max(1, Math.min(3, nav.manualPage + Number(b.dataset.mpage)));
      renderMain();
    });
    root.querySelectorAll('[data-mcheck]').forEach(cb => cb.onchange = () => setCfg(cb.dataset.mcheck, cb.checked ? 1 : 0));
    root.querySelectorAll('[data-pl-act]').forEach(b => b.onclick = () => postToHost({ cmd: 'planterAction', action: b.dataset.plAct, slot: Number(b.dataset.slot) }));

    const btnLivePl = root.querySelector('#btnToggleLivePlanters');
    if (btnLivePl) btnLivePl.onclick = () => { nav.planterLiveOverlay = !nav.planterLiveOverlay; renderMain(); };
    const btnClrPl = root.querySelector('#btnClearAllPlanters');
    if (btnClrPl) btnClrPl.onclick = () => openConfirmModal('Clear Active Planters', 'Clear all 3 active planter timers?', 'Clear All', () => postToHost({ cmd: 'planterAction', action: 'clearAll' }), true);

    root.querySelectorAll('[data-open-modal]').forEach(b => b.onclick = () => openNamedModal(b.dataset.openModal));
    root.querySelectorAll('[data-mod-sub]').forEach(b => b.onclick = () => { modalSubTab = Number(b.dataset.modSub); refreshActiveModal(); });
    root.querySelectorAll('[data-action]').forEach(b => b.onclick = () => sendAction(b.dataset.action));

    root.querySelectorAll('[data-set-theme]').forEach(b => b.onclick = () => {
      const th = b.dataset.setTheme;
      if (!S.ui) S.ui = {};
      S.ui.theme = th;
      applyTheme(th, S.ui.accent);
      postToHost({ cmd: 'setUI', theme: th });
      renderMain();
    });
    root.querySelectorAll('[data-accent-pick]').forEach(b => b.onclick = () => {
      const acc = b.dataset.accentPick;
      if (!S.ui) S.ui = {};
      S.ui.accent = acc;
      applyTheme(S.ui.theme, acc);
      postToHost({ cmd: 'setUI', accent: acc });
      renderMain();
    });

    const btnResetStats = root.querySelector('#btnResetStats');
    if (btnResetStats) btnResetStats.onclick = () => openConfirmModal('Reset Total Stats', 'Reset all cumulative Total stats back to zero?', 'Reset', () => sendAction('resetTotalStats'), true);
    const btnResetAll = root.querySelector('#btnResetAllSettings');
    if (btnResetAll) btnResetAll.onclick = () => openConfirmModal('Reset All Settings', 'Reset ALL Natro settings & timers to defaults and reload?', 'Reset All', () => sendAction('resetAllSettings'), true);

    root.querySelectorAll('[data-reset-fld]').forEach(b => b.onclick = () => {
      const fld = b.dataset.resetFld;
      openConfirmModal('Reset Field Defaults', `Reset ${fld === 'all' ? 'ALL fields' : fld} to default pattern settings?`, 'Reset', () => {
        postToHost({ cmd: 'fieldAction', action: 'resetDefault', field: fld });
      }, fld === 'all');
    });

    root.querySelectorAll('[data-hk-bind]').forEach(b => b.onclick = () => {
      listeningHotkey = (listeningHotkey === b.dataset.hkBind) ? null : b.dataset.hkBind;
      refreshActiveModal();
    });

    root.querySelectorAll('[data-prio-move]').forEach(b => b.onclick = () => {
      const idx = Number(b.dataset.prioMove), dir = Number(b.dataset.dir);
      const arr = String(cfg('priorityListNumeric', 12345678)).split('');
      const sw = idx + dir;
      if (sw < 0 || sw >= arr.length) return;
      [arr[idx], arr[sw]] = [arr[sw], arr[idx]];
      postToHost({ cmd: 'setPriority', value: arr.join('') });
    });
    const btnResetPrio = root.querySelector('#btnResetPriority');
    if (btnResetPrio) btnResetPrio.onclick = () => postToHost({ cmd: 'setPriority', value: '12345678' });

    const btnSavePreset = root.querySelector('#btnSavePreset');
    if (btnSavePreset) btnSavePreset.onclick = () => {
      const name = document.getElementById('newPresetInput').value.trim();
      if (!name) return showToast('Enter a preset name.', 'error');
      postToHost({ cmd: 'preset', action: 'save', name });
    };
    root.querySelectorAll('[data-preset-load]').forEach(b => b.onclick = () => postToHost({ cmd: 'preset', action: 'load', name: b.dataset.presetLoad }));
    root.querySelectorAll('[data-preset-save]').forEach(b => b.onclick = () => postToHost({ cmd: 'preset', action: 'save', name: b.dataset.presetSave }));
    root.querySelectorAll('[data-preset-del]').forEach(b => b.onclick = () => openConfirmModal('Delete Preset', `Delete preset "${b.dataset.presetDel}"?`, 'Delete', () => postToHost({ cmd: 'preset', action: 'delete', name: b.dataset.presetDel }), true));
  }

  // ==================== INCOMING HOST MESSAGES ====================
  function handleHostMessage(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'fullState') {
      S = msg;
      if (msg.runtime && msg.runtime.nowUnix) clockOffsetSec = Number(msg.runtime.nowUnix) - Math.floor(Date.now() / 1000);
      if (msg.ui) applyTheme(msg.ui.theme, msg.ui.accent);
      updateFooter();
      const active = document.activeElement;
      const isEditing = active && active.tagName === 'INPUT';
      if (!isEditing) {
        renderMain();
        if (activeModal) refreshActiveModal();
      }
    } else if (msg.type === 'statusUpdate' && S) {
      S.runtime.macroState = msg.macroState;
      S.runtime.locked = msg.locked;
      S.runtime.stateString = msg.stateString;
      S.runtime.statusLog = msg.statusLog;
      if (msg.currentField) S.runtime.currentField = msg.currentField;
      if (msg.currentFieldNum) S.runtime.currentFieldNum = msg.currentFieldNum;
      updateFooter();
      if (nav.tab === 'status') {
        const box = document.getElementById('termLogBox');
        if (box) box.innerHTML = (msg.statusLog || []).map(formatLogLine).join('');
      }
    } else if (msg.type === 'statsUpdate' && S) {
      S.runtime.macroState = msg.macroState;
      S.stats = msg.stats;
      S.plantersLive = msg.plantersLive;
      S.quests = msg.quests;
      if (msg.nowUnix) clockOffsetSec = Number(msg.nowUnix) - Math.floor(Date.now() / 1000);
      updateFooter();
      if (nav.tab === 'status') renderMain();
    } else if (msg.type === 'lockUpdate' && S) {
      S.runtime.locked = msg.locked;
      S.runtime.macroState = msg.macroState;
      updateFooter();
      renderMain();
    } else if (msg.type === 'windowState') {
      const isMax = !!msg.maximized;
      document.body.classList.toggle('is-maximized', isMax);
      const btnMax = document.getElementById('btnMaximize');
      if (btnMax) {
        btnMax.innerHTML = isMax ? Icons.restore : Icons.maximize;
        btnMax.title = isMax ? 'Restore' : 'Maximize';
      }
    } else if (msg.type === 'toast') {
      showToast(msg.msg, msg.kind || 'info');
    } else if (msg.type === 'navigate') {
      if (msg.tab) {
        nav.tab = msg.tab;
        document.querySelectorAll('.top-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === nav.tab));
      }
      if (msg.collectSub) nav.collectSub = msg.collectSub;
      if (msg.planterLiveOverlay !== undefined) nav.planterLiveOverlay = !!msg.planterLiveOverlay;
      if (msg.theme) {
        if (S && S.ui) S.ui.theme = msg.theme;
        applyTheme(msg.theme, S && S.ui ? S.ui.accent : 'blue');
      }
      renderMain();
      if (msg.modal) openNamedModal(msg.modal);
    }
  }

  setInterval(() => {
    if (!S || nav.tab !== 'planters') return;
    const now = Math.floor(Date.now() / 1000) + clockOffsetSec;
    document.querySelectorAll('[data-planter-timer]').forEach(el => {
      const pl = (S.plantersLive || []).find(p => p.slot === Number(el.dataset.planterTimer));
      if (pl && pl.name && pl.name !== 'None' && Number(pl.harvestNow) !== 1) {
        el.textContent = secsToHMS(Math.max(0, Number(pl.harvestTime) - now));
      }
    });
  }, 1000);

  initShell();
  if (hasWebView) {
    window.chrome.webview.addEventListener('message', (e) => handleHostMessage(e.data));
    postToHost({ type: 'window', action: 'ready' });
  }
})();
