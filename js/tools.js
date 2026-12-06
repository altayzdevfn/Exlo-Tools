/* Exlo Tools — tool catalog.
   Every entry: id, tab, name, desc, icon, color, fn (host function), base (fixed args), options (editable). */

window.EXLO_ICONS = {
  glass: '<rect x="3" y="5" width="18" height="14" rx="4"/><path d="M7 9.5c1.2-1.4 2.8-2 4.5-2"/>',
  frost: '<rect x="3" y="5" width="18" height="14" rx="4"/><path d="M12 8v8M8.5 10l7 4M15.5 10l-7 4"/>',
  pill: '<rect x="2.5" y="8" width="19" height="8" rx="4"/><path d="M6.5 11h4"/>',
  gradient: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M3 15 15 3M8 21 21 8"/>',
  vignette: '<rect x="3" y="4" width="18" height="16" rx="3"/><ellipse cx="12" cy="12" rx="5.5" ry="4.5"/>',
  grain: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r=".6"/><circle cx="14" cy="7" r=".6"/><circle cx="11" cy="12" r=".6"/><circle cx="16" cy="13" r=".6"/><circle cx="7" cy="15" r=".6"/><circle cx="13" cy="17" r=".6"/>',
  shake: '<path d="M4 8 2 12l2 4M20 8l2 4-2 4"/><rect x="7" y="6" width="10" height="12" rx="2"/><circle cx="12" cy="12" r="2.2"/>',
  type: '<path d="M4 7V5h16v2M12 5v14M9 19h6"/><path d="M18 14v6" class="blink"/>',
  layer: '<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 13 9 5 9-5"/>',
  neon: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
  shadow: '<rect x="4" y="4" width="12" height="12" rx="3"/><path d="M20 9v8a3 3 0 0 1-3 3H9"/>',
  rgb: '<circle cx="9" cy="10" r="5"/><circle cx="15" cy="10" r="5"/><circle cx="12" cy="15" r="5"/>',
  blur: '<path d="M5 12h.01M9 8h.01M9 12h.01M9 16h.01M13 6h.01M13 10h.01M13 14h.01M13 18h.01M17 8h.01M17 12h.01M17 16h.01M21 12h.01"/>',
  motion: '<path d="M3 8h8M2 12h10M3 16h8"/><circle cx="17" cy="12" r="4"/>',
  pop: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  fade: '<circle cx="12" cy="12" r="9" stroke-dasharray="2 3"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
  slide: '<path d="M12 20V6M6 11l6-6 6 6"/><path d="M5 21h14" opacity=".5"/>',
  popout: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3" opacity=".5"/><path d="M7 7 5 5M17 17l2 2M7 17l-2 2M17 7l2-2"/>',
  ease: '<path d="M3 20C10 20 14 4 21 4"/><circle cx="3" cy="20" r="1.5"/><circle cx="21" cy="4" r="1.5"/>',
  snappy: '<path d="M3 20c2-12 6-16 18-16"/><circle cx="3" cy="20" r="1.5"/><circle cx="21" cy="4" r="1.5"/>',
  linear: '<path d="M3 20 21 4"/><circle cx="3" cy="20" r="1.5"/><circle cx="21" cy="4" r="1.5"/>',
  bounce: '<path d="M2 18c2 0 3-14 6-14s3 14 5 14 2-7 4-7 2 7 3 7h2"/>',
  loop: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  wiggle: '<path d="M2 12c2-4 3-4 5 0s3 4 5 0 3-4 5 0 3 4 5 0"/>',
  spin: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  pulse: '<path d="M2 12h4l3-8 4 16 3-8h6"/>',
  eraser: '<path d="m7 21-4-4L14 6l7 7-8 8H7zM21 21H10"/>',
  anchor: '<circle cx="12" cy="12" r="2.5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  nullobj: '<rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="3 2"/><path d="M12 9v6M9 12h6"/>',
  stagger: '<path d="M3 5h8M6 10h8M9 15h8M12 20h8"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><rect x="8" y="8" width="8" height="8" rx="1.5"/>',
  trim: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
  rename: '<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3z"/>',
  wand: '<path d="m15 4 5 5L9 20l-5-5L15 4z"/><path d="M13 6l5 5M5 3v3M3.5 4.5h3M19 15v3M17.5 16.5h3"/>',
  textglass: '<rect x="2.5" y="4" width="19" height="16" rx="4"/><path d="M8 9h8M12 9v7"/>',
  circle: '<circle cx="12" cy="12" r="8.5"/><path d="M8 9.5a5 5 0 0 1 4-2.5"/>',
  edges: '<rect x="4" y="4" width="16" height="16" rx="4"/><rect x="7" y="7" width="10" height="10" rx="2" opacity=".5"/>',
  sun: '<circle cx="12" cy="12" r="3.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  sweep: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M9 19 15 5" stroke-width="3" opacity=".6"/>',
  plug: '<path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0V7zM12 17v5"/>',
  zoom: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M5 19l3-3M16 8l3-3"/>',
  whip: '<path d="M3 12h18M15 6l6 6-6 6M3 8h6M3 16h6"/>',
  flash: '<path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/><circle cx="12" cy="12" r="2"/>',
  glitch: '<path d="M3 6h10M7 10h14M3 14h8M9 18h12"/>',
  box: '<rect x="3" y="7" width="18" height="10" rx="5"/><path d="M3 12h2M19 12h2" opacity=".5"/><circle cx="17" cy="7" r="1.6" fill="currentColor"/>',
  chip: '<rect x="2.5" y="8" width="19" height="8" rx="4"/><path d="M7 12h10"/>',
  brackets: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  trail: '<path d="M2 15c4-8 7 4 11-3s6-4 9-6"/>',
  callout: '<circle cx="5" cy="18" r="2"/><path d="M6.5 16.5 11 9h10"/>',
  cursor: '<path d="M5 3v15l4-4 3 7 3-1.5-3-6.5h6L5 3z"/>',
  accent: '<path d="M4 18h6M7 18V6M4 6h6"/><path d="M14 18h6M17 18V10M14 10h6" stroke="#ff6ef5"/>',
  grid3d: '<path d="M2 20 7 9h10l5 11H2zM9.5 9 8 20M14.5 9 16 20M4.5 14.5h15"/>',
  cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12v9M12 12l8-4.5M12 12 4 7.5"/>',
  camera: '<rect x="2" y="7" width="14" height="10" rx="2"/><path d="m16 11 6-3v8l-6-3"/>',
  lens: '<rect x="3" y="7" width="18" height="10" rx="5"/><path d="M7 12h10" opacity=".4"/><circle cx="12" cy="12" r="2.5"/>',
  beat: '<path d="M3 12h3l2-6 3 12 3-9 2 3h5"/>',
  cc: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M10 10a2 2 0 1 0 0 4M16.5 10a2 2 0 1 0 0 4"/>',
  snap: '<path d="M4 4v16M10 4v16M16 4v16"/><rect x="4" y="9" width="6" height="6" rx="1" fill="currentColor"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.8.7-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.4-4-7.8-9-7.8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/>',
  hash: '<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>',
  crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M2 6h14a2 2 0 0 1 2 2v14"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10 18.5h4"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
  lower: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M6 13v4M9 14h7M9 16.5h4"/>',
  chapter: '<path d="M4 5h16M4 19h16"/><path d="M8 9.5h8M10 13.5h4"/>',
  bar: '<rect x="3" y="10" width="18" height="5" rx="2.5"/><path d="M5.5 12.5h8"/>'
};

window.EXLO_TABS = [
  { id: 'glass', name: 'Glass' },
  { id: 'text', name: 'Text' },
  { id: 'motion', name: 'Motion' },
  { id: 'edit', name: 'Edit' },
  { id: 'curves', name: 'Curves' },
  { id: 'elements', name: 'Elements' },
  { id: 'trans', name: 'Transitions' },
  { id: 'fx', name: 'Glow & FX' },
  { id: 'create', name: 'Backgrounds' },
  { id: 'sync', name: 'Sync' },
  { id: 'expr', name: 'Expressions' },
  { id: 'utility', name: 'Utility' },
  { id: 'plugins', name: 'Plugins' },
  { id: 'favs', name: 'Favorites' }
];

/* Plugin hub: popular third-party plugins. Detected from the effects installed in AE. */
window.EXLO_PLUGINS = [
  { name: 'Deep Glow 2', match: 'deep glow', by: 'Plugin Everything', desc: 'Physically accurate, buttery glow.', url: 'https://aescripts.com/deep-glow-2/' },
  { name: 'Deep Glow', match: '^deep glow$', by: 'Plugin Everything', desc: 'The classic version of Deep Glow.', url: 'https://aescripts.com/deep-glow/' },
  { name: 'Saber', match: '^saber', by: 'Video Copilot', desc: 'Energy beams, neon & light outlines. Free.', url: 'https://www.videocopilot.net/' },
  { name: 'Optical Flares', match: 'optical flares', by: 'Video Copilot', desc: 'Realistic lens flares.', url: 'https://www.videocopilot.net/' },
  { name: 'Element 3D', match: '^element', by: 'Video Copilot', desc: 'Real 3D objects inside AE.', url: 'https://www.videocopilot.net/' },
  { name: 'Twitch', match: '^twitch', by: 'Video Copilot', desc: 'Glitchy, energetic jitter.', url: 'https://www.videocopilot.net/' },
  { name: 'Trapcode Particular', match: 'particular', by: 'Maxon · Red Giant', desc: 'Particle systems.', url: 'https://www.maxon.net/en/red-giant' },
  { name: 'Trapcode Shine', match: '^shine', by: 'Maxon · Red Giant', desc: 'Volumetric light rays.', url: 'https://www.maxon.net/en/red-giant' },
  { name: 'Starglow', match: 'starglow', by: 'Maxon · Red Giant', desc: 'Star-shaped glints.', url: 'https://www.maxon.net/en/red-giant' },
  { name: 'Universe', match: '^uni\\.', by: 'Maxon · Red Giant', desc: 'Transitions, glows, stylize.', url: 'https://www.maxon.net/en/red-giant' },
  { name: 'Magic Bullet Looks', match: '^looks', by: 'Maxon · Red Giant', desc: 'Color grading.', url: 'https://www.maxon.net/en/red-giant' },
  { name: 'Sapphire Glow', match: '^s_glow$', by: 'Boris FX', desc: 'Industry-standard glow.', url: 'https://borisfx.com/products/sapphire/' },
  { name: 'BCC', match: '^bcc', by: 'Boris FX', desc: 'Boris Continuum effects.', url: 'https://borisfx.com/products/continuum/' },
  { name: 'RSMB', match: 'rsmb', by: 'RE:Vision FX', desc: 'Real smart motion blur.', url: 'https://revisionfx.com/products/rsmb/' },
  { name: 'Twixtor', match: 'twixtor', by: 'RE:Vision FX', desc: 'Super smooth slow motion.', url: 'https://revisionfx.com/products/twixtor/' }
];

(function () {
  var glassOpts = function (o) {
    return [
      { key: 'width', label: 'Width', type: 'range', min: 40, max: 3000, step: 1, value: o.width, unit: 'px' },
      o.square ? null : { key: 'height', label: 'Height', type: 'range', min: 40, max: 3000, step: 1, value: o.height, unit: 'px' },
      o.noRadius ? null : { key: 'radius', label: 'Corner radius', type: 'range', min: 0, max: 600, step: 1, value: o.radius, unit: 'px' },
      { key: 'blur', label: 'Frost blur', type: 'range', min: 0, max: 200, step: 1, value: o.blur },
      { key: 'refraction', label: 'Refraction', type: 'range', min: 0, max: 120, step: 1, value: o.refraction },
      { key: 'tint', label: 'Tint', type: 'color', value: o.tint },
      { key: 'tintOpacity', label: 'Tint opacity', type: 'range', min: 0, max: 100, step: 1, value: o.tintOpacity, unit: '%' },
      { key: 'rim', label: 'Rim light', type: 'range', min: 0, max: 100, step: 1, value: 80, unit: '%' },
      { key: 'shadow', label: 'Shadow', type: 'range', min: 0, max: 100, step: 1, value: o.shadow, unit: '%' },
      { key: 'shy', label: 'Hide helper layers (shy)', type: 'toggle', value: false }
    ].filter(Boolean);
  };
  var glassifyOpts = [
    { key: 'blur', label: 'Frost blur', type: 'range', min: 0, max: 100, step: 1, value: 14 },
    { key: 'refraction', label: 'Refraction', type: 'range', min: 0, max: 120, step: 1, value: 40 },
    { key: 'tint', label: 'Glass color', type: 'color', value: '#ffffff' },
    { key: 'tintOpacity', label: 'Body opacity', type: 'range', min: 0, max: 100, step: 1, value: 12, unit: '%' },
    { key: 'edge', label: 'Edge size', type: 'range', min: 1, max: 60, step: 1, value: 14, unit: 'px' },
    { key: 'innerGlow', label: 'Inner glow', type: 'range', min: 0, max: 100, step: 1, value: 65, unit: '%' },
    { key: 'highlight', label: 'Highlight', type: 'range', min: 0, max: 100, step: 1, value: 85, unit: '%' },
    { key: 'rim', label: 'Rim stroke', type: 'range', min: 0, max: 100, step: 1, value: 45, unit: '%' },
    { key: 'shadow', label: 'Shadow', type: 'range', min: 0, max: 100, step: 1, value: 25, unit: '%' },
    { key: 'lightColor', label: 'Edge light color', type: 'color', value: '#ffffff' },
    { key: 'shadowColor', label: 'Shadow color', type: 'color', value: '#000000' }
  ];
  function clone(a) { return JSON.parse(JSON.stringify(a)); }

  /* ---- text presets ---- */
  function textOpts(d) {
    return [
      { key: 'mode', label: 'Direction', type: 'select', value: 'in', choices: [['in', 'Animate in'], ['out', 'Animate out']] },
      { key: 'duration', label: 'Duration per unit', type: 'range', min: 0.1, max: 4, step: 0.05, value: d.dur, unit: 's' },
      { key: 'stagger', label: 'Stagger', type: 'range', min: 0, max: 0.5, step: 0.005, value: d.stag, unit: 's' },
      { key: 'ease', label: 'Easing', type: 'select', value: d.ease, choices: [['expo', 'Expo'], ['quint', 'Quint'], ['smooth', 'Smooth'], ['back', 'Back'], ['elastic', 'Elastic']] },
      { key: 'based', label: 'Animate by', type: 'select', value: d.based, choices: [['chars', 'Letters'], ['words', 'Words'], ['lines', 'Lines']] },
      { key: 'order', label: 'Order', type: 'select', value: 'forward', choices: [['forward', '→'], ['reverse', '←'], ['center', 'Center'], ['random', 'Random']] },
      { key: 'layerStagger', label: 'Offset between layers', type: 'range', min: 0, max: 30, step: 1, value: 0, unit: 'f' },
      { key: 'recolor', label: 'Change text color', type: 'toggle', value: false },
      { key: 'textColor', label: 'Text color', type: 'color', value: '#ffffff' }
    ];
  }
  function T(id, name, desc, color, pv, d, extra) {
    return Object.assign({ id: 'tx_' + id, tab: 'text', name: name, desc: desc, icon: 'type', color: color, pv: { text: pv }, fn: 'textAnim', base: { preset: id }, options: textOpts(d) }, extra || {});
  }

  /* ---- motion presets ---- */
  function motionOpts(dur, extra) {
    return [
      { key: 'duration', label: 'Duration', type: 'range', min: 0.1, max: 4, step: 0.05, value: dur, unit: 's' },
      { key: 'stagger', label: 'Offset between layers', type: 'range', min: 0, max: 30, step: 1, value: 3, unit: 'f' }
    ].concat(extra || []);
  }
  var DIR = { key: 'direction', label: 'Direction', type: 'select', value: 'left', choices: [['left', '←'], ['right', '→'], ['up', '↑'], ['down', '↓']] };
  function M(id, name, desc, color, group, pv, dur, extra) {
    return { id: 'mo_' + id, tab: 'motion', group: group, name: name, desc: desc, icon: 'pop', color: color, pv: { box: pv }, fn: 'motion', base: { preset: id }, options: motionOpts(dur, extra) };
  }
  function TR(id, name, desc, color, icon, pv, frames, extra) {
    return { id: 'tr_' + id, tab: 'trans', name: name, desc: desc, icon: icon, color: color, pv: { box: pv }, fn: 'transition', base: { preset: id },
      options: [{ key: 'frames', label: 'Length', type: 'range', min: 4, max: 60, step: 1, value: frames, unit: 'f' }].concat(extra || []) };
  }

  window.EXLO_TOOLS = [
    /* ---------- GLASS ---------- */
    { id: 'liquidGlass', tab: 'glass', featured: true, badge: 'HOT', name: 'Liquid Glass', icon: 'glass', color: '#ff6ef5',
      desc: 'Apple-style liquid glass panel: refraction, frost, bevel edges, inner glow, rim light & shadow, all on one controller.',
      fn: 'liquidGlass', options: glassOpts({ width: 600, height: 360, radius: 64, blur: 18, refraction: 45, tint: '#ffffff', tintOpacity: 8, shadow: 30 }) },
    { id: 'glassify', tab: 'glass', name: 'Glassify Selected', icon: 'wand', color: '#ff6ef5', badge: 'NEW',
      desc: 'Turn any selected layer (text, logo, shape) into liquid glass.', fn: 'glassify', options: glassifyOpts },
    { id: 'glassText', tab: 'glass', name: 'Glass Text', icon: 'textglass', color: '#7ad7ff', desc: 'New text layer made of liquid glass.',
      fn: 'glassText', options: [{ key: 'text', label: 'Text', type: 'text', value: 'Liquid Glass' }, { key: 'size', label: 'Font size', type: 'range', min: 20, max: 600, step: 1, value: 220, unit: 'px' }, { key: 'bold', label: 'Faux bold', type: 'toggle', value: true }].concat(clone(glassifyOpts).filter(function (o) { return o.key !== 'edge'; })) },
    { id: 'frostedGlass', tab: 'glass', name: 'Frosted Glass', icon: 'frost', color: '#7ad7ff', desc: 'Heavy frosted card for UI and titles.',
      fn: 'frostedGlass', options: glassOpts({ width: 700, height: 420, radius: 40, blur: 60, refraction: 0, tint: '#ffffff', tintOpacity: 14, shadow: 35 }) },
    { id: 'glassPill', tab: 'glass', name: 'Glass Pill', icon: 'pill', color: '#b18cff', desc: 'Capsule glass button, iOS style.',
      fn: 'glassPill', options: glassOpts({ width: 420, height: 120, noRadius: true, blur: 22, refraction: 30, tint: '#ffffff', tintOpacity: 10, shadow: 25 }) },
    { id: 'glassCircle', tab: 'glass', name: 'Glass Orb', icon: 'circle', color: '#5ce1ff', desc: 'Round glass lens / bubble.',
      fn: 'glassCircle', options: glassOpts({ width: 360, square: true, noRadius: true, blur: 10, refraction: 70, tint: '#ffffff', tintOpacity: 6, shadow: 25 }) },
    { id: 'glassEdges', tab: 'glass', name: 'Glass Edges', icon: 'edges', color: '#c9c9d9', desc: 'Only the glass lighting (bevel, glow, stroke) on selection.',
      fn: 'glassEdges', options: glassifyOpts.filter(function (o) { return ['edge', 'innerGlow', 'highlight', 'rim', 'shadow', 'lightColor', 'shadowColor'].indexOf(o.key) !== -1; }) },

    /* ---------- TEXT ---------- */
    T('appleFadeUp', 'Fade Up', 'Apple keynote: words drift up out of a soft blur.', '#ff6ef5', 'fadeUp', { dur: 1.0, stag: 0.08, ease: 'expo', based: 'words' }, { featured: true, badge: 'APPLE' }),
    T('appleBlurIn', 'Blur In', 'Letters resolve out of a big soft blur.', '#b18cff', 'blurIn', { dur: 0.9, stag: 0.03, ease: 'quint', based: 'chars' }, { badge: 'APPLE' }),
    T('appleRise', 'Rise', 'Lines rise smoothly into place.', '#7ad7ff', 'rise', { dur: 1.2, stag: 0.12, ease: 'expo', based: 'lines' }, { badge: 'APPLE' }),
    T('appleZoom', 'Keynote Zoom', 'Words scale down from big & blurry.', '#5ce1ff', 'zoom', { dur: 1.2, stag: 0.06, ease: 'expo', based: 'words' }, { badge: 'APPLE' }),
    T('appleTracking', 'Tracking In', 'Wide letter-spacing that settles in.', '#7affb0', 'track', { dur: 1.8, stag: 0.1, ease: 'expo', based: 'lines' }, { badge: 'APPLE' }),
    T('appleSlide', 'Soft Slide', 'Words slide in from the left with blur.', '#ffd35c', 'slide', { dur: 0.9, stag: 0.07, ease: 'quint', based: 'words' }),
    T('cascade', 'Cascade', 'Letters tumble up with a little overshoot.', '#ff8a5c', 'cascade', { dur: 0.7, stag: 0.035, ease: 'back', based: 'chars' }),
    T('scalePop', 'Scale Pop', 'Each letter pops in with bounce.', '#ff5c7a', 'pop', { dur: 0.6, stag: 0.035, ease: 'back', based: 'chars' }),
    T('dropIn', 'Drop In', 'Letters fall in and settle elastically.', '#ff6ef5', 'drop', { dur: 1.1, stag: 0.04, ease: 'elastic', based: 'chars' }),
    T('flip3D', '3D Flip', 'Letters flip toward the camera.', '#9b5cff', 'flip', { dur: 1.0, stag: 0.04, ease: 'expo', based: 'chars' }),
    T('spinIn', 'Spin In', 'Letters spin and grow into place.', '#5ce1ff', 'spin', { dur: 0.8, stag: 0.03, ease: 'back', based: 'chars' }),
    T('glowIn', 'Light Up', 'Letters glow on one by one.', '#ffd35c', 'glow', { dur: 0.8, stag: 0.04, ease: 'smooth', based: 'chars' }),
    { id: 'tx_decode', tab: 'text', name: 'Decode', icon: 'glitch', color: '#7affb0', pv: { text: 'decode' }, desc: 'Hacker-style scramble that resolves.', fn: 'textDecode',
      options: [{ key: 'duration', label: 'Scramble time', type: 'range', min: 0.1, max: 3, step: 0.05, value: 0.6, unit: 's' }, { key: 'stagger', label: 'Stagger', type: 'range', min: 0, max: 0.3, step: 0.005, value: 0.04, unit: 's' }, { key: 'recolor', label: 'Change text color', type: 'toggle', value: false }, { key: 'textColor', label: 'Text color', type: 'color', value: '#ffffff' }] },
    { id: 'tx_wave', tab: 'text', name: 'Wave Loop', icon: 'wiggle', color: '#5ce1ff', pv: { text: 'wave' }, desc: 'Endless smooth wave through the letters.', fn: 'textWave',
      options: [{ key: 'speed', label: 'Period', type: 'range', min: 0.2, max: 5, step: 0.05, value: 1.2, unit: 's' }, { key: 'spread', label: 'Spread', type: 'range', min: 0, max: 0.5, step: 0.01, value: 0.08 }, { key: 'height', label: 'Height', type: 'range', min: 0.02, max: 1, step: 0.01, value: 0.15, unit: 'em' }, { key: 'rotate', label: 'Add rotation', type: 'toggle', value: false }, { key: 'recolor', label: 'Change text color', type: 'toggle', value: false }, { key: 'textColor', label: 'Text color', type: 'color', value: '#ffffff' }] },
    { id: 'typewriter', tab: 'text', name: 'Typewriter', icon: 'type', color: '#c9c9d9', pv: { text: 'type' }, desc: 'New text that types itself with a cursor.',
      fn: 'typewriter', options: [
        { key: 'text', label: 'Text', type: 'text', value: 'Made with Exlo Tools' },
        { key: 'size', label: 'Font size', type: 'range', min: 8, max: 400, step: 1, value: 80, unit: 'px' },
        { key: 'color', label: 'Color', type: 'color', value: '#ffffff' },
        { key: 'speed', label: 'Chars / second', type: 'range', min: 1, max: 60, step: 1, value: 15 },
        { key: 'cursor', label: 'Blinking cursor', type: 'toggle', value: true }
      ] },

    /* ---------- MOTION (any selected layer) ---------- */
    M('smoothIn', 'Smooth In', 'Apple-smooth scale, rise, fade & blur.', '#ff6ef5', 'In', 'smoothIn', 0.9, [{ key: 'blur', label: 'Blur', type: 'toggle', value: true }]),
    M('popIn', 'Pop In', 'Scale up with overshoot & settle.', '#ff5c7a', 'In', 'pop', 0.7),
    M('zoomIn', 'Zoom In', 'From huge & blurry to sharp.', '#b18cff', 'In', 'zoom', 0.8),
    M('slideIn', 'Slide In', 'Slide with motion blur.', '#5ce1ff', 'In', 'slide', 0.8, [DIR, { key: 'distance', label: 'Distance', type: 'range', min: 10, max: 2000, step: 5, value: 400, unit: 'px' }]),
    M('riseIn', 'Rise In', 'Glide up into place.', '#7ad7ff', 'In', 'rise', 0.9),
    M('blurIn', 'Blur In', 'Focus-pull reveal.', '#7affb0', 'In', 'blur', 0.8),
    M('rotateIn', 'Rotate In', 'Spin and grow into place.', '#ffd35c', 'In', 'rotate', 0.8),
    M('swingIn', 'Swing In', 'Pendulum swing that settles.', '#ff8a5c', 'In', 'swing', 1.0),
    M('dropIn', 'Drop & Bounce', 'Falls in and bounces.', '#ff6ef5', 'In', 'drop', 1.0),
    M('wipeIn', 'Wipe Reveal', 'Soft feathered wipe.', '#9aa4ff', 'In', 'wipe', 0.8, [DIR, { key: 'feather', label: 'Feather', type: 'range', min: 0, max: 400, step: 1, value: 80, unit: 'px' }]),
    M('irisIn', 'Iris Reveal', 'Circular reveal from the centre.', '#5ce1ff', 'In', 'iris', 0.8, [{ key: 'feather', label: 'Feather', type: 'range', min: 0, max: 300, step: 1, value: 40, unit: 'px' }]),
    M('flipIn', '3D Flip In', 'Flips in on the Y axis.', '#9b5cff', 'In', 'flip', 0.9),
    M('smoothOut', 'Smooth Out', 'Gentle scale-down fade out.', '#ff6ef5', 'Out', 'smoothOut', 0.7, [{ key: 'blur', label: 'Blur', type: 'toggle', value: true }]),
    M('popOut', 'Pop Out', 'Anticipate, then vanish.', '#ff5c7a', 'Out', 'popOut', 0.6),
    M('zoomOut', 'Zoom Out', 'Blow up towards camera.', '#b18cff', 'Out', 'zoomOut', 0.7),
    M('slideOut', 'Slide Out', 'Exit with motion blur.', '#5ce1ff', 'Out', 'slideOut', 0.7, [DIR, { key: 'distance', label: 'Distance', type: 'range', min: 10, max: 2000, step: 5, value: 400, unit: 'px' }]),
    M('blurOut', 'Blur Out', 'Dissolve into blur.', '#7affb0', 'Out', 'blurOut', 0.7),
    M('fadeOut', 'Fade Out', 'Simple, smooth fade.', '#c9c9d9', 'Out', 'fadeOut', 0.6),
    M('pulse', 'Pulse', 'Quick attention pulse.', '#ff6ef5', 'Emphasis', 'pulse', 0.5),
    M('heartbeat', 'Heartbeat', 'Double beat.', '#ff5c7a', 'Emphasis', 'beat', 0.8),
    M('jelly', 'Jelly', 'Squash & stretch wobble.', '#7affb0', 'Emphasis', 'jelly', 0.9),
    M('wobble', 'Wobble', 'Rotational wiggle.', '#ffd35c', 'Emphasis', 'wobble', 0.9),
    M('hitShake', 'Impact Shake', 'Hard hit that decays.', '#ff8a5c', 'Emphasis', 'shake', 0.5, [{ key: 'distance', label: 'Strength', type: 'range', min: 2, max: 200, step: 1, value: 30, unit: 'px' }]),
    M('spinOnce', 'Spin 360', 'One smooth full turn.', '#5ce1ff', 'Emphasis', 'spin', 1.0),
    { id: 'easeSmooth', tab: 'motion', group: 'Keyframes', name: 'Smooth Ease', icon: 'ease', color: '#ff6ef5', desc: '75% ease on selected keyframes.', fn: 'easeKeys', base: { style: 'smooth' } },
    { id: 'easeExpo', tab: 'motion', group: 'Keyframes', name: 'Expo Ease', icon: 'ease', color: '#9b5cff', desc: 'Ultra-smooth 95% influence.', fn: 'easeKeys', base: { style: 'expo' } },
    { id: 'easeSnappy', tab: 'motion', group: 'Keyframes', name: 'Snappy', icon: 'snappy', color: '#ffd35c', desc: 'Fast start, long settle.', fn: 'easeKeys', base: { style: 'snappy' } },
    { id: 'easeLinear', tab: 'motion', group: 'Keyframes', name: 'Linear', icon: 'linear', color: '#c9c9d9', desc: 'Reset keys to linear.', fn: 'easeKeys', base: { style: 'linear' } },

    /* ---------- TRANSITIONS ---------- */
    TR('zoom', 'Zoom', 'Punch-in zoom through the cut.', '#ff6ef5', 'zoom', 'tZoom', 16),
    TR('whip', 'Whip Pan', 'Fast blurred pan across the cut.', '#5ce1ff', 'whip', 'tWhip', 12, [{ key: 'direction', label: 'Direction', type: 'select', value: 'left', choices: [['left', '←'], ['right', '→']] }]),
    TR('spin', 'Spin', 'Rotational spin transition.', '#b18cff', 'spin', 'tSpin', 16, [{ key: 'direction', label: 'Direction', type: 'select', value: 'left', choices: [['left', '↺'], ['right', '↻']] }]),
    TR('blur', 'Blur Dissolve', 'Dreamy blur + bloom.', '#7affb0', 'blur', 'tBlur', 14, [{ key: 'amount', label: 'Blur', type: 'range', min: 10, max: 400, step: 1, value: 120 }]),
    TR('flash', 'Flash', 'Light flash on the cut.', '#ffd35c', 'flash', 'tFlash', 10, [{ key: 'color', label: 'Color', type: 'color', value: '#ffffff' }]),
    TR('glitch', 'Glitch', 'Digital jitter hit.', '#ff5c7a', 'glitch', 'tGlitch', 10),

    /* ---------- GLOW & FX ---------- */
    { id: 'proGlow', tab: 'fx', featured: false, name: 'Pro Glow', icon: 'sun', color: '#ffd35c', badge: 'PRO', desc: '5-pass exponential glow. Deep Glow look, using only built-in effects.',
      fn: 'proGlow', options: [
        { key: 'radius', label: 'Radius', type: 'range', min: 2, max: 300, step: 1, value: 40 },
        { key: 'intensity', label: 'Intensity', type: 'range', min: 0.1, max: 4, step: 0.05, value: 1 },
        { key: 'threshold', label: 'Threshold', type: 'range', min: 0, max: 100, step: 1, value: 25, unit: '%' },
        { key: 'tint', label: 'Tint the glow', type: 'toggle', value: false },
        { key: 'color', label: 'Glow color', type: 'color', value: '#ff6ef5' }
      ] },
    { id: 'neonGlow', tab: 'fx', name: 'Neon Glow', icon: 'neon', color: '#ff6ef5', desc: 'Recolour + three-layer neon glow.',
      fn: 'neonGlow', options: [
        { key: 'color', label: 'Neon color', type: 'color', value: '#ff6ef5' },
        { key: 'radius', label: 'Radius', type: 'range', min: 2, max: 150, step: 1, value: 30 },
        { key: 'intensity', label: 'Intensity', type: 'range', min: 0.1, max: 4, step: 0.1, value: 1.2 }
      ] },
    { id: 'softOuterGlow', tab: 'fx', name: 'Outer Glow', icon: 'sun', color: '#b18cff', desc: 'Clean soft halo (layer style).',
      fn: 'softOuterGlow', options: [
        { key: 'color', label: 'Color', type: 'color', value: '#ff6ef5' },
        { key: 'size', label: 'Size', type: 'range', min: 1, max: 250, step: 1, value: 40 },
        { key: 'spread', label: 'Spread', type: 'range', min: 0, max: 100, step: 1, value: 0, unit: '%' },
        { key: 'opacity', label: 'Opacity', type: 'range', min: 0, max: 100, step: 1, value: 75, unit: '%' }
      ] },
    { id: 'lightSweep', tab: 'fx', name: 'Light Sweep', icon: 'sweep', color: '#ffffff', desc: 'Premium shine across text or logos.',
      fn: 'lightSweep', options: [
        { key: 'color', label: 'Light color', type: 'color', value: '#ffffff' },
        { key: 'duration', label: 'Duration', type: 'range', min: 0.2, max: 5, step: 0.05, value: 1.2, unit: 's' },
        { key: 'angle', label: 'Angle', type: 'range', min: -90, max: 90, step: 1, value: -25, unit: '°' },
        { key: 'width', label: 'Width', type: 'range', min: 5, max: 300, step: 1, value: 60 },
        { key: 'intensity', label: 'Intensity', type: 'range', min: 0, max: 100, step: 1, value: 60 }
      ] },
    { id: 'proShadow', tab: 'fx', name: 'Pro Shadow', icon: 'shadow', color: '#8f9bb3', badge: 'PRO', desc: 'Realistic contact + ambient shadow.',
      fn: 'proShadow', options: [
        { key: 'color', label: 'Shadow color', type: 'color', value: '#000000' },
        { key: 'opacity', label: 'Opacity', type: 'range', min: 0, max: 100, step: 1, value: 45, unit: '%' },
        { key: 'distance', label: 'Distance', type: 'range', min: 0, max: 300, step: 1, value: 30, unit: 'px' },
        { key: 'softness', label: 'Softness', type: 'range', min: 0, max: 250, step: 1, value: 80 },
        { key: 'angle', label: 'Light angle', type: 'range', min: 0, max: 360, step: 1, value: 90, unit: '°' }
      ] },
    { id: 'softShadow', tab: 'fx', name: 'Soft Shadow', icon: 'shadow', color: '#c9c9d9', desc: 'Single large soft drop shadow.',
      fn: 'softShadow', options: [
        { key: 'color', label: 'Shadow color', type: 'color', value: '#000000' },
        { key: 'opacity', label: 'Opacity', type: 'range', min: 0, max: 100, step: 1, value: 40, unit: '%' },
        { key: 'distance', label: 'Distance', type: 'range', min: 0, max: 200, step: 1, value: 20, unit: 'px' },
        { key: 'softness', label: 'Softness', type: 'range', min: 0, max: 250, step: 1, value: 60 }
      ] },
    { id: 'chromatic', tab: 'fx', name: 'RGB Split', icon: 'rgb', color: '#5ce1ff', desc: 'Chromatic aberration with a live slider.',
      fn: 'chromatic', options: [{ key: 'amount', label: 'Offset', type: 'range', min: 0, max: 60, step: 0.5, value: 6, unit: 'px' }] },
    { id: 'motionBlurAll', tab: 'fx', name: 'Motion Blur', icon: 'motion', color: '#ffd35c', desc: 'Toggle motion blur on every layer.', fn: 'motionBlurAll' },

    /* ---------- CREATE ---------- */
    { id: 'gradientBg', tab: 'create', name: 'Gradient BG', icon: 'gradient', color: '#ff8a5c', desc: 'Animated two-tone gradient background.',
      fn: 'gradientBg', options: [
        { key: 'colorA', label: 'Color A', type: 'color', value: '#ff6ef5' },
        { key: 'colorB', label: 'Color B', type: 'color', value: '#3a1a8a' },
        { key: 'angle', label: 'Angle', type: 'range', min: 0, max: 360, step: 1, value: 135, unit: '°' },
        { key: 'animate', label: 'Rotate over time', type: 'toggle', value: true },
        { key: 'speed', label: 'Rotation speed', type: 'range', min: 0, max: 180, step: 1, value: 20, unit: '°/s' }
      ] },
    { id: 'vignette', tab: 'create', name: 'Vignette', icon: 'vignette', color: '#9aa4ff', desc: 'Soft cinematic edge darkening.',
      fn: 'vignette', options: [
        { key: 'color', label: 'Color', type: 'color', value: '#000000' },
        { key: 'strength', label: 'Strength', type: 'range', min: 0, max: 100, step: 1, value: 60, unit: '%' },
        { key: 'softness', label: 'Softness', type: 'range', min: 5, max: 100, step: 1, value: 40, unit: '%' }
      ] },
    { id: 'filmGrain', tab: 'create', name: 'Film Grain', icon: 'grain', color: '#e2c08d', desc: 'Organic grain adjustment layer.',
      fn: 'filmGrain', options: [
        { key: 'amount', label: 'Amount', type: 'range', min: 0, max: 40, step: 0.5, value: 8, unit: '%' },
        { key: 'size', label: 'Grain softness', type: 'range', min: 0, max: 4, step: 0.1, value: 0.6 },
        { key: 'color', label: 'Color noise', type: 'toggle', value: false }
      ] },
    { id: 'cameraShake', tab: 'create', name: 'Camera Shake', icon: 'shake', color: '#ff5c7a', desc: 'Handheld shake rig with sliders.',
      fn: 'cameraShake', options: [
        { key: 'frequency', label: 'Frequency', type: 'range', min: 0.1, max: 20, step: 0.1, value: 3 },
        { key: 'amplitude', label: 'Amplitude', type: 'range', min: 0, max: 200, step: 1, value: 25, unit: 'px' },
        { key: 'rotation', label: 'Rotation', type: 'range', min: 0, max: 20, step: 0.1, value: 1.5, unit: '°' }
      ] },
    { id: 'adjustmentLayer', tab: 'create', name: 'Adjustment', icon: 'layer', color: '#c9c9d9', desc: 'Full-comp adjustment layer.', fn: 'adjustmentLayer' },

    /* ---------- EXPRESSIONS ---------- */
    { id: 'exBounce', tab: 'expr', name: 'Bounce', icon: 'bounce', color: '#ff6ef5', badge: 'PRO', desc: 'Inertial overshoot after keyframes.', fn: 'expression', base: { kind: 'bounce' },
      options: [
        { key: 'amp', label: 'Amplitude', type: 'range', min: 0.01, max: 0.3, step: 0.01, value: 0.06 },
        { key: 'freq', label: 'Frequency', type: 'range', min: 0.5, max: 8, step: 0.1, value: 3 },
        { key: 'decay', label: 'Decay', type: 'range', min: 1, max: 15, step: 0.5, value: 6 }
      ] },
    { id: 'exLoop', tab: 'expr', name: 'Loop', icon: 'loop', color: '#5ce1ff', desc: 'loopOut on selected properties.', fn: 'expression', base: { kind: 'loop' },
      options: [{ key: 'type', label: 'Type', type: 'select', value: 'cycle', choices: [['cycle', 'Cycle'], ['pingpong', 'Ping-pong'], ['offset', 'Offset'], ['continue', 'Continue']] }] },
    { id: 'exWiggle', tab: 'expr', name: 'Wiggle', icon: 'wiggle', color: '#7affb0', desc: 'Organic random motion.', fn: 'expression', base: { kind: 'wiggle' },
      options: [
        { key: 'freq', label: 'Frequency', type: 'range', min: 0.1, max: 20, step: 0.1, value: 2 },
        { key: 'amp', label: 'Amount', type: 'range', min: 0, max: 500, step: 1, value: 30 }
      ] },
    { id: 'exFloat', tab: 'expr', name: 'Float', icon: 'wiggle', color: '#7ad7ff', desc: 'Smooth hovering loop (Position).', fn: 'expression', base: { kind: 'hover' },
      options: [
        { key: 'speed', label: 'Period', type: 'range', min: 0.5, max: 10, step: 0.1, value: 3, unit: 's' },
        { key: 'amount', label: 'Distance', type: 'range', min: 1, max: 200, step: 1, value: 15, unit: 'px' }
      ] },
    { id: 'exSpin', tab: 'expr', name: 'Auto Spin', icon: 'spin', color: '#ffd35c', desc: 'Constant rotation (use on Rotation).', fn: 'expression', base: { kind: 'spin' },
      options: [{ key: 'speed', label: 'Degrees / sec', type: 'range', min: -720, max: 720, step: 5, value: 90 }] },
    { id: 'exPulse', tab: 'expr', name: 'Breathe', icon: 'pulse', color: '#ff5c7a', desc: 'Gentle scale/opacity breathing.', fn: 'expression', base: { kind: 'pulse' },
      options: [
        { key: 'speed', label: 'Speed', type: 'range', min: 0.5, max: 20, step: 0.5, value: 4 },
        { key: 'amount', label: 'Amount', type: 'range', min: 1, max: 50, step: 1, value: 5, unit: '%' }
      ] },
    { id: 'clearExpr', tab: 'expr', name: 'Clear', icon: 'eraser', color: '#c9c9d9', desc: 'Remove expressions from selection.', fn: 'clearExpressions' },

    /* ---------- UTILITY ---------- */
    { id: 'centerAnchor', tab: 'utility', name: 'Center Anchor', icon: 'anchor', color: '#5ce1ff', desc: 'Anchor to layer centre, no jump.', fn: 'centerAnchor' },
    { id: 'parentNull', tab: 'utility', name: 'Null Parent', icon: 'nullobj', color: '#ff6ef5', desc: 'Controller null for selection.', fn: 'parentNull' },
    { id: 'stagger', tab: 'utility', name: 'Stagger', icon: 'stagger', color: '#b18cff', desc: 'Offset selected layers in time.', fn: 'stagger',
      options: [
        { key: 'frames', label: 'Frames between', type: 'range', min: 1, max: 60, step: 1, value: 3, unit: 'f' },
        { key: 'reverse', label: 'Reverse order', type: 'toggle', value: false }
      ] },
    { id: 'fitToComp', tab: 'utility', name: 'Fill Comp', icon: 'fit', color: '#7affb0', desc: 'Scale & centre to fill the comp.', fn: 'fitToComp' },
    { id: 'trimComp', tab: 'utility', name: 'Trim Comp', icon: 'trim', color: '#ffd35c', desc: 'Trim comp to the work area.', fn: 'trimComp' },
    { id: 'renameLayers', tab: 'utility', name: 'Rename', icon: 'rename', color: '#ff8a5c', desc: 'Batch-rename selected layers.', fn: 'renameLayers',
      options: [{ key: 'name', label: 'Base name', type: 'text', value: 'Layer' }] },
    { id: 'deleteHidden', tab: 'utility', name: 'Clean Up', icon: 'trash', color: '#ff5c7a', desc: 'Delete hidden, unused layers.', fn: 'deleteHidden' }
  ];

  var R = function (key, label, min, max, step, value, unit) { return { key: key, label: label, type: 'range', min: min, max: max, step: step, value: value, unit: unit }; };
  var C = function (key, label, value) { return { key: key, label: label, type: 'color', value: value }; };
  var B = function (key, label, value) { return { key: key, label: label, type: 'toggle', value: value }; };
  var S = function (key, label, value, choices) { return { key: key, label: label, type: 'select', value: value, choices: choices }; };
  var X = function (key, label, value) { return { key: key, label: label, type: 'text', value: value }; };
  var add = [
    /* glass lens (Pillow-style) — placed right after Liquid Glass */
    { id: 'glassLens', tab: 'glass', after: 'liquidGlass', name: 'Glass Lens', icon: 'lens', color: '#7ad7ff', badge: 'NEW',
      desc: 'Liquid glass pill glides over the selected text and magnifies it.', fn: 'glassLens',
      options: [S('path', 'Motion', 'across', [['across', 'Glide across'], ['settle', 'Slide & settle']]), R('duration', 'Duration', 0.3, 6, 0.05, 2.2, 's'),
        R('size', 'Pill height (× text)', 0.8, 3, 0.05, 1.35), R('ratio', 'Pill width (× height)', 1, 6, 0.1, 2.3), R('magnify', 'Magnify', 0, 3, 0.05, 1.1),
        R('refraction', 'Edge refraction', 0, 120, 1, 28), R('blur', 'Frost', 0, 40, 0.5, 1.5)] },

    /* ---------- ELEMENTS ---------- */
    { id: 'glowBox', tab: 'elements', group: 'Frames & boxes', name: 'Glow Box', badge: 'HOT', icon: 'box', color: '#ffb547',
      desc: 'Neon gradient outline with light running around it. Auto-fits the selected text.', fn: 'glowBox',
      options: [C('colorA', 'Color A', '#ffb547'), C('colorB', 'Color B', '#ff4d2e'), R('padding', 'Padding', 0, 300, 1, 40, 'px'), R('radius', 'Roundness', 0, 300, 1, 36, 'px'),
        R('width', 'Line width', 0.5, 12, 0.5, 2, 'px'), R('length', 'Light length', 2, 100, 1, 28, '%'), R('speed', 'Light speed', 0, 3, 0.05, 0.35), B('animate', 'Animate in', true), R('duration', 'Reveal time', 0.1, 3, 0.05, 0.9, 's')] },
    { id: 'textPill', tab: 'elements', group: 'Frames & boxes', name: 'Text Pill', icon: 'chip', color: '#ffffff',
      desc: 'Rounded chip behind text that resizes as the text changes.', fn: 'textPill',
      options: [S('style', 'Style', 'outline', [['outline', 'Outline'], ['dark', 'Dark'], ['light', 'Light']]), C('color', 'Color', '#ffffff'), C('fillColor', 'Dark fill color', '#141418'), R('padX', 'Padding X', 0, 200, 1, 34, 'px'), R('padY', 'Padding Y', 0, 120, 1, 18, 'px'),
        R('stroke', 'Stroke', 0, 10, 0.5, 2, 'px'), B('glass', 'Glass edges', false), B('animate', 'Expand in', true), R('duration', 'Expand time', 0.1, 3, 0.05, 0.8, 's')] },
    { id: 'focusBrackets', tab: 'elements', group: 'Frames & boxes', name: 'Focus Brackets', icon: 'brackets', color: '#ffffff',
      desc: 'Corner brackets snap around the selected word or layer.', fn: 'focusBrackets',
      options: [C('color', 'Color', '#ffffff'), R('padding', 'Padding', 0, 200, 1, 22, 'px'), R('length', 'Corner length', 4, 150, 1, 26, 'px'), R('width', 'Line width', 0.5, 12, 0.5, 3, 'px'), B('animate', 'Animate in', true), R('duration', 'Duration', 0.1, 3, 0.05, 0.6, 's')] },
    { id: 'lightTrail', tab: 'elements', group: 'Lines & pointers', name: 'Light Trail', icon: 'trail', color: '#ff4d6d',
      desc: 'Neon wave that draws itself across the frame.', fn: 'lightTrail',
      options: [C('colorA', 'Color A', '#ff3f5a'), C('colorB', 'Color B', '#ff9a3d'), R('width', 'Width', 1, 30, 0.5, 4, 'px'), R('amplitude', 'Wave height', 0, 0.5, 0.01, 0.12), R('waves', 'Waves', 0.5, 5, 0.25, 1.5),
        R('height', 'Vertical position', 0, 1, 0.01, 0.5), R('angle', 'Angle', -45, 45, 1, -6, '°'), R('duration', 'Draw time', 0.2, 5, 0.05, 1.6, 's')] },
    { id: 'callout', tab: 'elements', group: 'Lines & pointers', name: 'Callout', icon: 'callout', color: '#a8ff3e',
      desc: 'Dot, line and label pointing at the selected layer.', fn: 'callout',
      options: [X('text', 'Label', 'AUTO CAPTIONS'), C('color', 'Color', '#ffffff'), S('direction', 'Side', 'right', [['right', 'Right'], ['left', 'Left']]), S('direction2', 'Angle', 'up', [['up', 'Up'], ['down', 'Down']]),
        R('diagonal', 'Diagonal length', 0, 600, 1, 120, 'px'), R('length', 'Line length', 20, 1200, 1, 240, 'px'), R('size', 'Font size', 8, 200, 1, 34, 'px')] },
    { id: 'cursorClick', tab: 'elements', group: 'Lines & pointers', name: 'Cursor Click', icon: 'cursor', color: '#ffffff',
      desc: 'Mouse cursor glides to the selected layer and clicks it.', fn: 'cursorClick',
      options: [C('color', 'Cursor color', '#ffffff'), R('scale', 'Size', 40, 400, 1, 140, '%'), R('duration', 'Travel time', 0.2, 3, 0.05, 0.8, 's'), B('press', 'Target squish on click', true)] },
    { id: 'accentWords', tab: 'elements', group: 'Text styling', name: 'Accent Words', icon: 'accent', color: '#ff3f5a',
      desc: 'Color specific words, e.g. the last word red.', fn: 'accentWords',
      options: [C('color', 'Accent color', '#ff3f5a'), R('first', 'First word (0 = last words)', 0, 50, 1, 0), R('count', 'Number of words', 1, 20, 1, 1)] },
    { id: 'float3D', tab: 'elements', group: '3D', name: '3D Float', icon: 'cube', color: '#a8ff3e',
      desc: 'Tilts selected layers in 3D and lets them float, like UI promo shots.', fn: 'float3D',
      options: [R('tiltX', 'Tilt X', -60, 60, 1, 12, '°'), R('tiltY', 'Tilt Y', -60, 60, 1, -22, '°'), R('duration', 'Settle time', 0.2, 5, 0.05, 1.4, 's'), B('drifting', 'Keep floating', true), R('drift', 'Float amount', 0, 20, 0.5, 3)] },
    { id: 'cameraRig', tab: 'elements', group: '3D', name: 'Camera Move', icon: 'camera', color: '#5ce1ff',
      desc: 'Cinematic 3D camera: push, pull, orbit or dutch, with handheld feel.', fn: 'cameraRig',
      options: [S('style', 'Move', 'push', [['push', 'Push in'], ['pull', 'Pull out'], ['orbit', 'Orbit'], ['dutch', 'Dutch']]), R('duration', 'Duration', 0.5, 20, 0.1, 4, 's'), R('amount', 'Strength', 0.1, 4, 0.05, 1), B('handheld', 'Handheld feel', true), R('shake', 'Handheld amount', 0, 10, 0.1, 1.2), B('dof', 'Depth of field', false)] },

    /* ---------- SYNC ---------- */
    { id: 'beatMarkers', tab: 'sync', group: 'Music', name: 'Beat Markers', icon: 'beat', color: '#ff6ef5', badge: 'PRO',
      desc: 'Select your music layer: detects beats and drops comp markers on them.', fn: 'beatMarkers',
      options: [R('threshold', 'Threshold', 5, 100, 1, 55, '%'), R('sensitivity', 'Hit sensitivity', 0, 50, 0.5, 8, '%'), R('minGap', 'Min. gap', 0.05, 2, 0.01, 0.25, 's'), B('keepAmp', 'Keep amplitude layer', false)] },
    { id: 'beatPulse', tab: 'sync', group: 'Music', name: 'Beat Pulse', icon: 'pulse', color: '#ff5c7a',
      desc: 'Selected property (e.g. Scale) kicks on every comp marker.', fn: 'beatPulse',
      options: [R('amount', 'Kick amount', 1, 50, 1, 8, '%'), R('decay', 'Decay', 1, 30, 0.5, 9)] },
    { id: 'snapToBeats', tab: 'sync', group: 'Music', name: 'Cut to Beats', icon: 'snap', color: '#b18cff',
      desc: 'Places selected clips one after another on the beat markers.', fn: 'snapToBeats',
      options: [R('every', 'Every N beats', 1, 16, 1, 1), B('trim', 'Trim clips to the next beat', true)] },
    { id: 'srtCaptions', tab: 'sync', group: 'Captions', name: 'Captions (SRT)', icon: 'cc', color: '#ffd35c',
      desc: 'Import an .srt file as one animated caption layer with pop-in.', fn: 'srtCaptions',
      options: [R('size', 'Font size', 10, 200, 1, 64, 'px'), C('color', 'Color', '#ffffff'), R('height', 'Vertical position', 5, 95, 1, 78, '%'), B('outline', 'Outline', true), B('caps', 'ALL CAPS', false)] }
  ];
  add.push.apply(add, [
    /* ---------- EDIT: short form ---------- */
    { id: 'reframe', tab: 'edit', group: 'Short form', name: 'Make Vertical', icon: 'crop', color: '#ff6ef5', badge: 'NEW',
      desc: 'Turns the open comp into a 9:16 (or 4:5, 1:1) comp with a blurred fill behind.', fn: 'reframe',
      options: [S('ratio', 'Format', '9:16', [['9:16', '9:16'], ['4:5', '4:5'], ['1:1', '1:1']]), S('fit', 'Framing', 'fit', [['fit', 'Fit + blurred fill'], ['fill', 'Crop to fill']]),
        R('zoom', 'Foreground size', 50, 250, 1, 100, '%'), S('background', 'Background', 'blur', [['blur', 'Blurred copy'], ['black', 'Black']]), R('blur', 'Background blur', 0, 300, 1, 80), R('darken', 'Darken background', 0, 100, 1, 25, '%')] },
    { id: 'safeZones', tab: 'edit', group: 'Short form', name: 'Safe Zones', icon: 'phone', color: '#ff3f5a',
      desc: 'Shows where TikTok, Reels or Shorts buttons and captions cover your video. Never renders.', fn: 'safeZones',
      options: [S('platform', 'Platform', 'tiktok', [['tiktok', 'TikTok'], ['reels', 'Reels'], ['shorts', 'Shorts']]), C('color', 'Color', '#ff3f5a'), R('opacity', 'Opacity', 5, 80, 1, 28, '%')] },
    { id: 'punchIn', tab: 'edit', group: 'Short form', name: 'Punch-in Zooms', icon: 'zoom', color: '#5ce1ff', badge: 'NEW',
      desc: 'Talking-head jump zooms: zooms in on every other cut, so a single camera feels edited.', fn: 'punchIn',
      options: [S('mode', 'Where', 'markers', [['markers', 'On comp markers'], ['playhead', 'At playhead']]), R('zoom', 'Zoom', 101, 200, 1, 115, '%'), S('style', 'Style', 'cut', [['cut', 'Hard cut'], ['smooth', 'Quick push']]),
        R('ramp', 'Push time', 0.05, 1.5, 0.01, 0.25, 's'), R('hold', 'Hold (playhead mode)', 0.2, 10, 0.1, 1.5, 's')] },
    /* ---------- EDIT: long form ---------- */
    { id: 'removeSilences', tab: 'edit', group: 'Long form', name: 'Remove Silences', icon: 'scissors', color: '#7affb0', badge: 'PRO',
      desc: 'Cuts the quiet parts out of a voice clip and closes the gaps. Great for podcasts and vlogs.', fn: 'removeSilences',
      options: [R('threshold', 'Silence level', 1, 50, 0.5, 10, '%'), R('minSilence', 'Shortest pause to cut', 0.1, 3, 0.05, 0.4, 's'), R('padding', 'Keep around words', 0, 0.5, 0.01, 0.08, 's'), B('ripple', 'Close the gaps', true)] },
    { id: 'lowerThird', tab: 'edit', group: 'Long form', name: 'Lower Third', icon: 'lower', color: '#ffffff', badge: 'NEW',
      desc: 'Name and role with an accent bar. Slides in, holds, slides out.', fn: 'lowerThird',
      options: [X('name', 'Name', 'Alex Morgan'), X('role', 'Role', 'Motion Designer'), C('accent', 'Accent', '#ff6ef5'), C('textColor', 'Name color', '#ffffff'), C('roleColor', 'Role color', '#c7c7cc'),
        R('size', 'Size', 40, 250, 1, 100, '%'), R('x', 'Left margin', 0, 50, 0.5, 6, '%'), R('y', 'Height', 10, 95, 0.5, 82, '%'), R('duration', 'Animation time', 0.2, 2, 0.05, 0.6, 's'), R('hold', 'Hold', 0.5, 20, 0.1, 4, 's'),
        B('out', 'Animate out', true), X('font', 'Font (PostScript name, optional)', '')] },
    { id: 'chapterTitle', tab: 'edit', group: 'Long form', name: 'Chapter Title', icon: 'chapter', color: '#ffffff',
      desc: 'Number and title card between sections of a long video.', fn: 'chapterTitle',
      options: [X('number', 'Number', '01'), X('title', 'Title', 'Getting started'), C('accent', 'Number color', '#ff6ef5'), C('textColor', 'Title color', '#ffffff'), B('backdrop', 'Dark backdrop', true), C('bgColor', 'Backdrop color', '#0a0a0d'),
        R('bgOpacity', 'Backdrop opacity', 0, 100, 1, 80, '%'), R('size', 'Size', 40, 250, 1, 100, '%'), R('duration', 'Animation time', 0.2, 2, 0.05, 0.8, 's'), R('hold', 'Hold', 0.5, 20, 0.1, 2.5, 's'), B('blur', 'Soft blur-in', true), X('font', 'Font (PostScript name, optional)', '')] },

    /* ---------- V6: colour, data & screen tools ---------- */
    { id: 'recolor', tab: 'fx', group: 'Colour', name: 'Recolor', icon: 'palette', color: '#ff6ef5', badge: 'NEW',
      desc: 'Turn any layer (logo, text, shape, icon) into one colour.', fn: 'recolor',
      options: [C('color', 'Color', '#ff6ef5'), R('amount', 'Amount', 0, 100, 1, 100, '%')] },
    { id: 'gradientFill', tab: 'fx', group: 'Colour', name: 'Gradient Fill', icon: 'gradient', color: '#5ce1ff', badge: 'NEW',
      desc: 'Two-colour gradient inside the layer. Can slowly rotate.', fn: 'gradientFill',
      options: [C('colorA', 'Color A', '#ff6ef5'), C('colorB', 'Color B', '#5ce1ff'), S('direction', 'Direction', 'horizontal', [['horizontal', 'Across'], ['vertical', 'Down'], ['diagonal', 'Diagonal']]),
        B('animate', 'Rotate slowly', false), R('speed', 'Rotation speed', 0, 360, 1, 40, '°/s')] },
    { id: 'duotone', tab: 'fx', group: 'Colour', name: 'Duotone', icon: 'palette', color: '#b18cff',
      desc: 'Map footage to your own colours. Works on layers or as an adjustment layer.', fn: 'duotone',
      options: [C('highlights', 'Highlights', '#ffe6f8'), C('midtones', 'Midtones', '#ff6ef5'), C('shadows', 'Shadows', '#1a0833'), R('amount', 'Amount', 0, 100, 1, 100, '%')] },
    { id: 'highlighter', tab: 'elements', group: 'Text styling', after: 'accentWords', name: 'Highlighter', icon: 'accent', color: '#ffe14d', badge: 'NEW',
      desc: 'Marker swipe behind the selected text. Follows the text.', fn: 'highlighter',
      options: [C('color', 'Color', '#ffe14d'), R('opacity', 'Opacity', 0, 100, 1, 100, '%'), R('height', 'Height', 10, 140, 1, 50, '%'), R('offset', 'Offset down', -60, 60, 1, 20, '%'),
        R('padding', 'Padding', 0, 80, 1, 12, 'px'), R('radius', 'Roundness', 0, 60, 1, 6, 'px'), S('blend', 'Blend', 'normal', [['normal', 'Normal'], ['multiply', 'Marker (multiply)']]),
        B('animate', 'Swipe in', true), R('duration', 'Swipe time', 0.1, 3, 0.05, 0.6, 's')] },
    { id: 'numberCounter', tab: 'elements', group: 'Data', name: 'Number Counter', icon: 'hash', color: '#7affb0', badge: 'NEW',
      desc: 'Counts up to any number, like 0 \u2192 10,000 users.', fn: 'numberCounter',
      options: [R('from', 'From', -100000, 1000000, 1, 0), R('to', 'To', -100000, 1000000, 1, 10000), R('duration', 'Duration', 0.2, 10, 0.1, 2, 's'), R('decimals', 'Decimals', 0, 4, 1, 0),
        X('prefix', 'Prefix', ''), X('suffix', 'Suffix', '+'), B('commas', 'Thousands separator', true), X('separator', 'Separator', ','),
        C('color', 'Color', '#ffffff'), R('size', 'Font size', 10, 600, 1, 160, 'px'), B('pop', 'Pop at the end', true)] },
    { id: 'progressBar', tab: 'elements', group: 'Data', name: 'Progress Bar', icon: 'bar', color: '#ff6ef5', badge: 'NEW',
      desc: 'Rounded bar that fills up. Retime it with one keyframe pair.', fn: 'progressBar',
      options: [C('color', 'Bar color', '#ff6ef5'), C('trackColor', 'Track color', '#ffffff'), R('trackOpacity', 'Track opacity', 0, 100, 1, 18, '%'), R('to', 'Fill to', 0, 100, 1, 100, '%'),
        R('duration', 'Duration', 0.2, 10, 0.1, 2, 's'), R('width', 'Width', 50, 3000, 1, 900, 'px'), R('height', 'Height', 2, 200, 1, 22, 'px'), R('y', 'Vertical position', 0, 1, 0.01, 0.5), B('rounded', 'Rounded', true)] },
    { id: 'smoothZoom', tab: 'elements', group: 'Screen recordings', name: 'Smooth Zoom', icon: 'zoom', color: '#5ce1ff', badge: 'PRO',
      desc: 'Zooms into a spot of a screen recording and back out. Drag the focus point to aim.', fn: 'smoothZoom',
      options: [R('zoom', 'Zoom', 105, 400, 1, 160, '%'), R('focusX', 'Focus X', 0, 100, 1, 50, '%'), R('focusY', 'Focus Y', 0, 100, 1, 50, '%'), R('inTime', 'Zoom in time', 0.1, 3, 0.05, 0.7, 's'),
        B('back', 'Zoom back out', true), R('hold', 'Hold', 0, 10, 0.1, 1.5, 's'), R('outTime', 'Zoom out time', 0.1, 3, 0.05, 0.7, 's'), B('blur', 'Motion blur', true)] }
  ]);
  var bgs = [['ember', 'Ember', 'Warm orange glow from below.', '#ff6a00'], ['neon', 'Neon', 'Green light from above.', '#8cff33'], ['ocean', 'Ocean', 'Blue & violet mesh, great behind glass.', '#3b5bff'],
    ['sunset', 'Sunset', 'Pink, orange and violet.', '#ff3d7f'], ['studioLight', 'Studio Light', 'Clean bright grey studio.', '#e6e6e6'], ['studioDark', 'Studio Dark', 'Minimal black with soft centre.', '#5a5a64']];
  bgs.slice().reverse().forEach(function (b) {
    add.push({ id: 'bg_' + b[0], tab: 'create', group: 'Glow backgrounds', name: b[1], icon: 'gradient', color: b[3], desc: b[2], fn: 'glowBg', base: { style: b[0] },
      options: [B('custom', 'Use my colors', false), C('colorA', 'Glow color 1', b[3]), C('colorB', 'Glow color 2', '#6a2bff'), C('colorC', 'Glow color 3', '#00a6ff'), B('grain', 'Moving texture', true), B('precomp', 'Pre-compose', true)] });
  });
  add.forEach(function (t) {
    var list = window.EXLO_TOOLS, at = -1;
    if (t.after) for (var i = 0; i < list.length; i++) if (list[i].id === t.after) at = i + 1;
    if (at === -1 && t.tab === 'create') { for (var j = 0; j < list.length; j++) if (list[j].tab === 'create') { at = j; break; } }
    if (at === -1) list.push(t); else list.splice(at, 0, t);
  });
  var HERO = { reframe: 1, mo_smoothIn: 1, beatMarkers: 1 };
  window.EXLO_TOOLS.forEach(function (t) { if (HERO[t.id]) t.featured = true; if (t.tab === 'create' && !t.group) t.group = 'Scene'; if (t.tab === 'fx' && !t.group) t.group = 'Glow & shadow'; });
})();

/* ---- live hover previews for every card (scene names map to markup in main.js + CSS) ---- */
(function () {
  var S = {
    liquidGlass: 'glass', glassLens: 'lens', glassify: 'glassify', glassText: 'glasstext', frostedGlass: 'frost', glassPill: 'gpill', glassCircle: 'orb', glassEdges: 'edges',
    glowBox: 'glowbox', textPill: 'chip', focusBrackets: 'brackets', lightTrail: 'trail', callout: 'callout', cursorClick: 'cursor', accentWords: 'accent',
    float3D: 'float3d', cameraRig: 'camera',
    proGlow: 'proglow', neonGlow: 'neon', softOuterGlow: 'halo', lightSweep: 'sweep', proShadow: 'shadow', softShadow: 'shadow', chromatic: 'rgb', motionBlurAll: 'mblur',
    gradientBg: 'gradient', vignette: 'vignette', filmGrain: 'grain', cameraShake: 'shake', adjustmentLayer: 'adjust',
    beatMarkers: 'beats', beatPulse: 'kick', snapToBeats: 'cuts', srtCaptions: 'captions',
    exBounce: 'bounce', exLoop: 'loop', exWiggle: 'wiggle', exFloat: 'floaty', exSpin: 'spin', exPulse: 'breathe', clearExpr: 'clear',
    centerAnchor: 'anchor', parentNull: 'null', stagger: 'stagger', fitToComp: 'fill', trimComp: 'trim', renameLayers: 'rename', deleteHidden: 'clean',
    reframe: 'reframe', safeZones: 'safe', punchIn: 'punch', removeSilences: 'silence', lowerThird: 'lower3', chapterTitle: 'chapter',
    recolor: 'recolor', gradientFill: 'gfill', duotone: 'duotone', highlighter: 'marker', numberCounter: 'counter', progressBar: 'progress', smoothZoom: 'szoom',
    easeSmooth: 'ease-smooth', easeExpo: 'ease-expo', easeSnappy: 'ease-snappy', easeLinear: 'ease-linear'
  };
  window.EXLO_TOOLS.forEach(function (t) {
    if (t.pv) return;
    if (t.id.indexOf('bg_') === 0) t.pv = { scene: 'bg', bg: t.base.style };
    else if (S[t.id]) t.pv = { scene: S[t.id] };
  });
})();

/* ---- v5.7: no Backgrounds tab, no Glow & FX tab ---- */
(function () {
  window.EXLO_TABS = window.EXLO_TABS.filter(function (t) { return t.id !== 'create' && t.id !== 'fx'; });
  window.EXLO_TOOLS = window.EXLO_TOOLS.filter(function (t) {
    if (t.id === 'adjustmentLayer') { t.tab = 'utility'; t.name = 'Adjustment Layer'; delete t.group; return true; }
    return t.tab !== 'create' && t.tab !== 'fx';
  });
})();
