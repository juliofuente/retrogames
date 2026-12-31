/* Arcade Perdido · motor común v2
   Arcade.game({ id, title, tag, emoji, color, origin, help, deco, font, bg, music, voice, ambient,
                 levels (n | 0 = infinitos | null = sin niveles), cap, lives,
                 setup(g), layout(g), update(g,dt), draw(g,ctx),
                 down/move/up/tap/swipe/hover(g,...), key(g,k,pressed) })               */
(function () {
  'use strict';
  const A = (window.Arcade = {});
  const TAU = Math.PI * 2;
  const EF = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla","EmojiOne Color",sans-serif';
  A.EF = EF;
  A.FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
  const FONTS = {
    round: '"Arial Rounded MT Bold","SF Pro Rounded",ui-rounded,"Nunito","Varela Round",system-ui,sans-serif',
    serif: 'Georgia,"Palatino Linotype","Book Antiqua",Palatino,serif',
    mono: '"Courier New",ui-monospace,Menlo,Consolas,monospace',
    impact: 'Impact,Haettenschweiler,"Arial Narrow Bold","Arial Black",sans-serif',
    comic: '"Comic Sans MS","Chalkboard SE","Comic Neue",cursive,sans-serif',
    wide: '"Arial Black","Helvetica Neue",Arial,sans-serif',
    fancy: '"Trebuchet MS","Lucida Grande",Tahoma,sans-serif',
  };

  /* ---------- almacenamiento ---------- */
  A.get = (k, d) => { try { const v = localStorage.getItem('arc_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  A.set = (k, v) => { try { localStorage.setItem('arc_' + k, JSON.stringify(v)); } catch (e) {} };

  /* ---------- utilidades ---------- */
  A.rand = (a, b) => a + Math.random() * (b - a);
  A.ri = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  A.pick = (a) => a[Math.floor(Math.random() * a.length)];
  A.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  A.lerp = (a, b, t) => a + (b - a) * t;
  A.dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
  A.shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  A.inPoly = (x, y, pts) => {
    let ins = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x, yi = pts[i].y, xj = pts[j].x, yj = pts[j].y;
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
    }
    return ins;
  };
  A.polyArea = (pts) => { let a = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += (pts[j].x + pts[i].x) * (pts[j].y - pts[i].y); return Math.abs(a / 2); };
  A.segDist = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  };
  A.rr = (ctx, x, y, w, h, r) => {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  };
  // dirección del juego en los vídeos (arriba, siempre a la vista): pastilla amarilla con latido y un brillo que la cruza
  A.urlPill = (ctx, url, cx, cy, size, t, font, maxW) => {
    const label = '🎮 ' + String(url).replace(/^https?:\/\//, '').replace(/\/$/, '');
    ctx.save(); ctx.font = '900 ' + Math.round(size) + 'px ' + (font || 'system-ui, sans-serif');
    const w = Math.min(maxW || 9999, ctx.measureText(label).width + size * 1.6), h = size * 1.75;
    const ph = (t % 1.6) / 1.6, beat = ph < 0.1 ? Math.sin(ph / 0.1 * Math.PI) : ph > 0.16 && ph < 0.26 ? 0.6 * Math.sin((ph - 0.16) / 0.1 * Math.PI) : 0, sc = 1 + 0.06 * beat;
    ctx.translate(cx, cy); ctx.scale(sc, sc);
    ctx.shadowColor = 'rgba(255,212,59,' + (0.35 + 0.4 * beat) + ')'; ctx.shadowBlur = size * (0.6 + beat);
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#ffe066'); g.addColorStop(1, '#fab005'); ctx.fillStyle = g; A.rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.shadowBlur = 0;
    const sp = ((t % 2.4) / 2.4) * 2.2 - 0.6;
    if (sp > -0.4 && sp < 1.4) { ctx.save(); A.rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.clip(); const sx = -w / 2 + sp * w, sg = ctx.createLinearGradient(sx - h, 0, sx + h, 0);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,.75)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.transform(1, 0, -0.4, 1, 0, 0); ctx.fillRect(sx - h, -h, h * 2, h * 2); ctx.restore(); }
    ctx.fillStyle = '#1b1033'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const tw = ctx.measureText(label).width, k = Math.min(1, (w - size) / tw); ctx.scale(k, k); ctx.fillText(label, 0, size * 0.05);
    ctx.restore();
  };
  A.txt = (ctx, s, x, y, size, color, align, weight, stroke, font) => {
    s = A.L(String(s));
    ctx.font = (weight || 800) + ' ' + Math.round(size) + 'px ' + (font || A.FONT);
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, size / 5); ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
    ctx.fillStyle = color || '#fff'; ctx.fillText(s, x, y);
  };
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- emojis cacheados ---------- */
  // Los emojis nuevos (Unicode 12+, p. ej. 🫐 🪨 🥲 🙂‍↔️) no existen en muchos móviles y PCs: se ven como un cuadrado,
  // dos dibujos pegados o nada. Antes de usar uno se comprueba si el sistema lo pinta en color; si no, se cambia por
  // un parecido más antiguo (FALLBACK) o, si es un círculo/cuadrado de color, se dibuja a mano.
  const SHAPE = { '🟢': ['o', '#40c057'], '🟡': ['o', '#fcc419'], '🟣': ['o', '#9c36b5'], '🟠': ['o', '#fd7e14'], '🟤': ['o', '#8d5524'], '🔴': ['o', '#e03131'], '🔵': ['o', '#1c7ed6'],
    '🟦': ['s', '#1c7ed6'], '🟩': ['s', '#40c057'], '🟥': ['s', '#e03131'], '🟨': ['s', '#fcc419'], '🟪': ['s', '#9c36b5'], '🟧': ['s', '#fd7e14'], '🟫': ['s', '#8d5524'], '🪙': ['o', '#fab005'] };
  A.FALLBACK = { '🪙': '💰', '🪵': '🏏', '🫐': '🍇', '🪨': '🌑', '🫧': '⚪', '🪐': '🌍', '🧊': '💎', '🥲': '😢', '🥹': '🥺', '🥱': '😪', '🪴': '🌱', '🪃': '🔄', '🦩': '🦢', '🪶': '🍃',
    '🤍': '💖', '🪵': '🌰', '🥶': '😨', '🪄': '✨', '🪞': '🔲', '🪀': '🎯', '🪁': '🎈', '🪽': '🕊️', '🪲': '🐞', '🪳': '🐜', '🛻': '🚚', '🪺': '🐣', '🪸': '🌿',
    '🪟': '🔲', '🪷': '🌸', '🪓': '🔨', '🧌': '👹', '🪢': '➰', '🪜': '📶', '🪅': '🎉', '🪱': '🐛', '🛞': '⚙️', '🪼': '🐙', '🪛': '🔧', '🪚': '🔨', '🪦': '⚰️',
    '🧄': '🧅', '🫥': '😶', '🟰': '=', '🧍': '🚶', '🥸': '🤓', '🪖': '⛑️', '🪣': '🥫', '🥏': '💿', '🧃': '🥤', '🪗': '🎹', '🫣': '🙈', '🪑': '💺',
    '🦭': '🐳', '🦨': '🦝', '🦧': '🦍', '🛺': '🚗', '🦼': '♿', '🛼': '⛸️', '🦫': '🐿️', '🦽': '♿', '🦦': '🦝', '🦤': '🦃', '🦯': '🦮' };
  const eok = new Map();
  let etc = null;
  function emojiOK(ch) {
    let v = eok.get(ch);
    if (v !== undefined) return v;
    v = true;
    try {
      if (!etc) { etc = document.createElement('canvas'); etc.width = etc.height = 64; etc = etc.getContext('2d', { willReadFrequently: true }); }
      const x = etc; x.clearRect(0, 0, 64, 64); x.font = '40px ' + EF; x.textBaseline = 'top';
      if (x.measureText(ch).width > x.measureText('😀').width * 1.35) v = false;  // secuencia ZWJ no soportada: salen dos dibujos
      else {
        x.fillStyle = '#f00'; x.fillText(ch, 4, 4);
        const d = x.getImageData(0, 0, 64, 64).data; let col = false, ink = false;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40) { ink = true; if (d[i + 1] > 30 || d[i + 2] > 30) { col = true; break; } }
        v = ink && col;  // un emoji en color ignora el rojo; un cuadrado «tofu» o nada sale rojo o vacío
      }
    } catch (_) { v = true; }
    eok.set(ch, v);
    return v;
  }
  function emojiFix(ch) {
    if (!A.FALLBACK[ch] && !SHAPE[ch] && ch.indexOf('\u200d') < 0) return ch;
    if (emojiOK(ch)) return ch;
    if (SHAPE[ch]) return SHAPE[ch];
    if (A.FALLBACK[ch]) return A.FALLBACK[ch];
    return ch.split('\u200d')[0];  // 🙂‍↔️ → 🙂
  }
  A.emojiFix = (ch) => { const f = emojiFix(ch); return typeof f === 'string' ? f : ch; };
  const ec = new Map();
  A.dpr = 1;
  // dibuja el emoji (o su sustituto: círculo/cuadrado de color) centrado en un lienzo de lado s, a tamaño px
  function paintGlyph(x2, ch, s, px) {
    const fx = emojiFix(String(ch));
    if (typeof fx !== 'string') {  // círculo o cuadrado de color dibujado a mano
      const r = px * 0.42, m = s / 2;
      const gr = x2.createRadialGradient(m - r * 0.35, m - r * 0.35, r * 0.1, m, m, r * 1.2);
      gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.35, fx[1]); gr.addColorStop(1, fx[1]);
      x2.fillStyle = gr; x2.beginPath();
      if (fx[0] === 'o') x2.arc(m, m, r, 0, TAU); else if (x2.roundRect) x2.roundRect(m - r, m - r, 2 * r, 2 * r, r * 0.25); else x2.rect(m - r, m - r, 2 * r, 2 * r);
      x2.fill(); x2.lineWidth = Math.max(1, r * 0.08); x2.strokeStyle = 'rgba(0,0,0,.25)'; x2.stroke();
    } else {
      x2.font = Math.round(px) + 'px ' + EF;
      x2.textAlign = 'center'; x2.textBaseline = 'middle';
      x2.fillText(fx, s / 2, s / 2 + px * 0.07);
    }
  }

  /* ---------- gráficos pixelados (8 bits) ----------
     En los juegos (no en los educativos) cada emoji se convierte en un sprite pixelado: se reduce a una rejilla de
     ~22 puntos, los colores se llevan a una paleta de consola de 32 colores, se le pone un contorno oscuro y se dibuja
     ampliado sin suavizar. Los bichos, caras y personajes además «botan» un píxel (dos fotogramas, como en las consolas).
     Los sprites hechos a mano de A.SPRITES (pixelart.js) tienen prioridad sobre la conversión.
     El jugador lo cambia en la pausa (👾 Píxel / 😀 Emojis); un juego puede desactivarlo con pixel:false. */
  const PAL = ['#000000', '#1d2b53', '#7e2553', '#008751', '#ab5236', '#5f574f', '#c2c3c7', '#fff1e8', '#ff004d', '#ffa300', '#ffec27', '#00e436',
    '#29adff', '#83769c', '#ff77a8', '#ffccaa', '#291814', '#111d35', '#422136', '#125359', '#742f29', '#49333b', '#a28879', '#f3ef7d', '#be1250',
    '#ff6c24', '#a8e72e', '#00b543', '#065ab5', '#754665', '#ff6e59', '#ff9d81',
    '#6abe30', '#3e8948', '#9b59d0', '#5b3a8c', '#e0a24a', '#8a8f98', '#3a3f4a', '#f4b41b', '#e43b44', '#c42430'].map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  const OUTLINE = [17, 13, 26];
  A.pixel = !window.ARCADE_EDU && !/\/educativos\//.test(location.pathname) && A.get('pixel', true) !== false;
  A.SPRITES = A.SPRITES || {};
  // ¿tiene vida? (caras, animales, monstruos, personajes): esos «botan» un píxel
  const LIVE = /[\u{1F400}-\u{1F43F}\u{1F600}-\u{1F64F}\u{1F910}-\u{1F92F}\u{1F970}-\u{1F97A}\u{1F479}-\u{1F47F}\u{1F480}\u{1F916}\u{1F9D9}-\u{1F9DF}\u{1F980}-\u{1F9AE}\u{1F577}\u{1F54A}\u{1F6B6}\u{1F3C3}\u{1F9CD}\u{1F9CE}]/u;
  const psrc = new Map();
  // tipo de animación de cada sprite (en orden: el primero que encaje)
  const ANIM = {
    spin: '🪙', glint: '⭐🌟✨💎💍👑🏆🔑🗝️🏅🥇💠🔮💰🎁', flip: '🔥🕯️☄️⚡💥🎇🎆🌋🌊💨',
    flap: '🦇🐦🦅🦆🦉🐝🦋🐞🪲🦟🪰🕊️🐤🐥🦜🦩🐓🪽🐉🐲🦚', swim: '🐟🐠🐡🦈🐙🦑🐬🐳🐋🦐🦞🦀🐊', float: '👻🎈🫧☁️🛸🪁',
    sway: '🌲🌳🌴🌵🌻🌸🌷🌹🍀🌿🌱🌾🎋🎄🍄🪴🏁🚩🎏', pulse: '❤️💖💗💓💛💚💙💜🧡🤍🖤💔⭕🎯🚨', rot: '🌀⚙️💫🌪️🎡🥏🪃🎰🛞☯️',
    fuse: '💣🧨', shake: '🚗🚕🚙🚌🏎️🚓🚑🚒🚜🚀🚂🚃🛵🏍️🚲✈️🚁🛶🚤⛵🚢🤖',
  };
  function animKind(ch) { for (const k in ANIM) if (ANIM[k].includes(ch)) return k; return LIVE.test(ch) ? 'bob' : ''; }
  const ANIMSPD = { spin: 110, glint: 160, flip: 140, bob: 380, flap: 120, swim: 260, float: 300, sway: 420, pulse: 140, rot: 150, fuse: 90, shake: 90 };
  // letra pixelada (Press Start 2P, licencia OFL) para textos que salen en el juego: puntos, avisos, carteles
  A.PXFONT = '"PressStart", ui-monospace, monospace';
  let pxFontOk = false;
  try {
    const src = (document.currentScript && document.currentScript.src || '').replace(/[^/?#]*([?#].*)?$/, '');
    if (src && window.FontFace) new FontFace('PressStart', 'url(' + src + 'fonts/press-start-2p.woff2)').load().then((f) => { document.fonts.add(f); pxFontOk = true; }).catch(() => {});
  } catch (e) { /* sin letra pixelada */ }
  A.pxText = () => A.pixel && pxFontOk;
  const near = (r, g, b) => { let bi = 0, bd = 1e9; for (let i = 0; i < PAL.length; i++) { const p = PAL[i], rm = (r + p[0]) / 2, dr = r - p[0], dg = g - p[1], db = b - p[2], dd = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db; if (dd < bd) { bd = dd; bi = i; } } return PAL[bi]; };   // distancia «redmean»: respeta mejor el tono
  // sprite pequeño (G+2 de lado, con contorno): [fotograma normal, fotograma «botando»|null]
  function pixSprite(ch, G) {
    const k = ch + '|' + G; let sp = psrc.get(k); if (sp) return sp;
    const hand = A.SPRITES[ch];
    let base;
    if (hand && hand.frames) base = hand.frames.map((f) => f);
    else {
      const R = 96, big = document.createElement('canvas'); big.width = big.height = R;
      paintGlyph(big.getContext('2d'), ch, R, R / 1.35);
      const sm = document.createElement('canvas'); sm.width = sm.height = G;
      const x = sm.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(big, 0, 0, G, G);
      const img = x.getImageData(0, 0, G, G), d = img.data, op = new Uint8Array((G + 2) * (G + 2));
      const out = document.createElement('canvas'); out.width = out.height = G + 2;
      const ox = out.getContext('2d'), oi = ox.createImageData(G + 2, G + 2), od = oi.data;
      for (let yy = 0; yy < G; yy++) for (let xx = 0; xx < G; xx++) {
        const i = (yy * G + xx) * 4; if (d[i + 3] < 110) continue;
        const c = near(d[i], d[i + 1], d[i + 2]), j = ((yy + 1) * (G + 2) + xx + 1);
        od[j * 4] = c[0]; od[j * 4 + 1] = c[1]; od[j * 4 + 2] = c[2]; od[j * 4 + 3] = 255; op[j] = 1;
      }
      const W2 = G + 2;
      // quita las motas: un píxel rodeado (3 de 4 vecinos) de otro color toma ese color, para que no quede «ruido» de la paleta
      const col = (j) => (od[j * 4] << 16) | (od[j * 4 + 1] << 8) | od[j * 4 + 2];
      for (let pass = 0; pass < 2; pass++) {
        const nd = od.slice();
        for (let yy = 1; yy <= G; yy++) for (let xx = 1; xx <= G; xx++) {
          const j = yy * W2 + xx; if (!op[j]) continue;
          const nb = [j - 1, j + 1, j - W2, j + W2].filter((q) => op[q]).map(col); if (nb.length < 3) continue;
          const me = col(j), cnt = {}; let best = me, bn = 0;
          for (const c of nb) { cnt[c] = (cnt[c] || 0) + 1; if (cnt[c] > bn) { bn = cnt[c]; best = c; } }
          if (best !== me && bn >= 3) { nd[j * 4] = best >> 16; nd[j * 4 + 1] = (best >> 8) & 255; nd[j * 4 + 2] = best & 255; }
        }
        od.set(nd);
      }
      for (let j = 0; j < W2 * W2; j++) {
        if (op[j]) continue; const xx = j % W2;
        if ((xx > 0 && op[j - 1]) || (xx < W2 - 1 && op[j + 1]) || (j >= W2 && op[j - W2]) || (j < W2 * (W2 - 1) && op[j + W2])) { od[j * 4] = OUTLINE[0]; od[j * 4 + 1] = OUTLINE[1]; od[j * 4 + 2] = OUTLINE[2]; od[j * 4 + 3] = 255; }
      }
      ox.putImageData(oi, 0, 0);
      base = [out];
      const mk = (fn) => { const f = document.createElement('canvas'); f.width = f.height = W2; const fx = f.getContext('2d'); fx.imageSmoothingEnabled = false; fn(fx); return f; };
      const kind = animKind(ch);
      if (kind === 'bob') base.push(mk((fx) => fx.drawImage(out, 0, -1)));                                   // bichos y caras: botan un píxel
      else if (kind === 'flip') base.push(mk((fx) => { fx.translate(W2, 0); fx.scale(-1, 1); fx.drawImage(out, 0, 0); }));   // fuego, rayos: parpadean
      else if (kind === 'spin') {                                                                              // monedas: giran
        for (const w of [0.66, 0.25, 0.66]) base.push(mk((fx) => { const ww = Math.max(2, Math.round(W2 * w)); fx.drawImage(out, Math.round((W2 - ww) / 2), 0, ww, W2); }));
      } else if (kind === 'flap') {                                                                            // alas: se aplasta y estira
        base.push(mk((fx) => fx.drawImage(out, 0, Math.round(W2 * 0.15), W2, Math.round(W2 * 0.7))), out, mk((fx) => fx.drawImage(out, 0, -1)));
      } else if (kind === 'swim') {                                                                            // nadar: se mece a los lados
        base.push(mk((fx) => fx.drawImage(out, 1, 0)), out, mk((fx) => fx.drawImage(out, -1, 0)));
      } else if (kind === 'float') {                                                                           // flotar: sube y baja despacio
        base.push(mk((fx) => fx.drawImage(out, 0, -1)), mk((fx) => fx.drawImage(out, 0, -2)), mk((fx) => fx.drawImage(out, 0, -1)));
      } else if (kind === 'sway') {                                                                            // plantas y banderas: la mitad de arriba se mece
        const half = Math.round(W2 * 0.55), sw = (d) => mk((fx) => { fx.drawImage(out, 0, half, W2, W2 - half, 0, half, W2, W2 - half); fx.drawImage(out, 0, 0, W2, half, d, 0, W2, half); });
        base.push(sw(1), out, sw(-1));
      } else if (kind === 'pulse') {                                                                           // corazones: laten
        const z = Math.max(2, Math.round(W2 * 0.12));
        base.push(mk((fx) => fx.drawImage(out, -z / 2, -z / 2, W2 + z, W2 + z)), out, out, out);
      } else if (kind === 'rot') {                                                                             // remolinos, engranajes: giran
        for (const a of [1, 2, 3]) base.push(mk((fx) => { fx.translate(W2 / 2, W2 / 2); fx.rotate(a * Math.PI / 2); fx.drawImage(out, -W2 / 2, -W2 / 2); }));
      } else if (kind === 'fuse') {                                                                            // mecha encendida
        let hx = W2 - 3, hy = 2;
        search2: for (let yy = 1; yy < W2 - 1; yy++) for (let xx = W2 - 2; xx > 0; xx--) if (op[yy * W2 + xx]) { hx = xx; hy = yy; break search2; }
        const spark = (cols) => mk((fx) => { fx.drawImage(out, 0, 0); cols.forEach((c, i) => { fx.fillStyle = c; fx.fillRect(hx + [0, 1, -1, 0][i], hy + [-1, 0, 0, -2][i], 1, 1); }); });
        base.length = 0; base.push(spark(['#ffec27', '#ff6c24', '#ffa300']), spark(['#fff1e8', '#ffec27', '#ff004d', '#ffa300']));
      } else if (kind === 'shake') {                                                                           // motores: vibran
        base.push(mk((fx) => fx.drawImage(out, 0, -1)));
      } else if (kind === 'glint') {                                                                           // estrellas, joyas, trofeos: destello
        let hx = W2 - 4, hy = 3;   // el píxel opaco más arriba a la derecha
        search: for (let yy = 1; yy < W2 - 1; yy++) for (let xx = W2 - 2; xx > 0; xx--) if (op[yy * W2 + xx]) { hx = xx; hy = yy + 1; break search; }
        const glint = (fx, r) => { fx.drawImage(out, 0, 0); fx.fillStyle = '#fff1e8'; fx.fillRect(hx, hy, 1, 1); for (let q = 1; q <= r; q++) { fx.fillRect(hx + q, hy, 1, 1); fx.fillRect(hx - q, hy, 1, 1); fx.fillRect(hx, hy + q, 1, 1); fx.fillRect(hx, hy - q, 1, 1); } };
        base.push(out, mk((fx) => glint(fx, 1)), mk((fx) => glint(fx, 2)), mk((fx) => glint(fx, 1)));
      }
    }
    sp = base; psrc.set(k, sp);
    if (psrc.size > 1500) psrc.clear();
    return sp;
  }
  A.pixelFrame = () => Math.floor(performance.now() / 380) & 1;

  A.emoji = (ctx, ch, x, y, size, o) => {
    size = Math.max(4, Math.round(size));
    const dpr = A.dpr, pix = A.pixel && size >= 10 && !(o && o.smooth);
    let k, c;
    if (pix) {
      const hand = A.SPRITES[ch];
      const area = size * 1.35, b = Math.max(1, Math.round(area / 22));          // tamaño de cada «píxel» en px de pantalla (1 en los pequeños: si no, pierden los detalles)
      const G = hand && hand.frames ? hand.frames[0].width - 2 : Math.max(8, Math.min(26, Math.round(area / b)));
      const sp = pixSprite(String(ch), G), kd = animKind(String(ch));
      const fr = sp.length > 1 ? (hand && hand.fps ? Math.floor(performance.now() / (1000 / hand.fps)) % sp.length : kd === 'glint' ? Math.max(0, Math.floor(performance.now() / ANIMSPD.glint) % 14 - 8) % sp.length : Math.floor(performance.now() / (ANIMSPD[kd] || 380)) % sp.length) : 0;
      const bb = hand && hand.frames ? area / G : b;
      k = 'p|' + ch + '|' + G + '|' + bb + '|' + dpr + '|' + fr;
      c = ec.get(k);
      if (!c) {
        const s = Math.ceil(bb * (G + 2) * dpr);
        c = document.createElement('canvas'); c.width = c.height = s;
        const x2 = c.getContext('2d'); x2.imageSmoothingEnabled = false;
        x2.drawImage(sp[fr], 0, 0, s, s);
        c.cs = s / dpr;
        if (ec.size > 1400) ec.clear();
        ec.set(k, c);
      }
    } else {
      k = ch + '|' + size + '|' + dpr;
      c = ec.get(k);
      if (!c) {
        c = document.createElement('canvas');
        const s = Math.ceil(size * 1.35 * dpr);
        c.width = c.height = s;
        paintGlyph(c.getContext('2d'), ch, s, size * dpr);
        c.cs = s / dpr;
        if (ec.size > 1400) ec.clear();
        ec.set(k, c);
      }
    }
    const w = c.cs, sm = ctx.imageSmoothingEnabled;
    if (pix) ctx.imageSmoothingEnabled = false;
    if (o) {
      ctx.save(); ctx.translate(x, y);
      if (o.rot) ctx.rotate(o.rot);
      if (o.flip) ctx.scale(-1, 1);
      if (o.sx || o.sy) ctx.scale(o.sx || 1, o.sy || 1);
      if (o.alpha != null) ctx.globalAlpha *= o.alpha;
      ctx.drawImage(c, -w / 2, -w / 2, w, w);
      ctx.restore();
    } else ctx.drawImage(c, x - w / 2, y - w / 2, w, w);
    if (pix) ctx.imageSmoothingEnabled = sm;
  };
  A.setPixel = (on) => { A.pixel = !!on; A.set('pixel', A.pixel); ec.clear(); try { document.documentElement.classList.toggle('pix', A.pixel); } catch (e) { /* nada */ } };

  /* ---------- transiciones de casilla a casilla ---------- */
  // Para juegos de tablero: en vez de dibujar cada pieza en su casilla de golpe, se dibuja donde devuelve
  //   const [x, y, k] = Arcade.glide(pieza, xDestino, yDestino)
  // La pieza (un objeto que se conserva mientras exista) se desliza suavemente hasta su casilla; al aparecer crece con
  // un pequeño rebote (k va de 0 a 1: úsalo como escala). Si un objeto deja de dibujarse un rato y vuelve, salta sin
  // animación. o.speed (opcional) cambia la rapidez (por defecto 16 ≈ 0,15 s).
  A.fdt = 1 / 60; A.fno = 0;
  A.glide = (o, x, y, speed) => {
    if (!o || typeof o !== 'object') return [x, y, 1];
    const gl = o.__gl || (o.__gl = { x, y, a: 0, f: -9 });
    if (A.fno - gl.f > 20) { gl.x = x; gl.y = y; if (gl.f > -9) gl.a = 1; }   // reaparece tras no dibujarse: sin animación
    if (gl.f !== A.fno) {
      const k = 1 - Math.exp(-(speed || o.speed || 16) * A.fdt);
      gl.x += (x - gl.x) * k; gl.y += (y - gl.y) * k;
      if (Math.abs(x - gl.x) < 0.3) gl.x = x; if (Math.abs(y - gl.y) < 0.3) gl.y = y;
      if (gl.a < 1) gl.a = Math.min(1, gl.a + A.fdt * 5.5);
      gl.f = A.fno;
    }
    const t = gl.a, c = 1.70158;
    const sc = t >= 1 ? 1 : 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);   // easeOutBack
    return [gl.x, gl.y, Math.max(0, sc)];
  };
  // Dibuja algo centrado en (x, y) escalado k (para usar con el k de Arcade.glide): Arcade.scaled(ctx, x, y, k, () => {...})
  A.scaled = (ctx, x, y, k, fn) => { if (k === 1) return fn(); ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y); fn(); ctx.restore(); };

  /* ---------- caras del protagonista ---------- */
  // Repertorio de caras por estado de ánimo. g.face() devuelve la cara actual del protagonista;
  // el motor la cambia sola (al azar, al recibir daño, al sumar puntos, al ganar…) y el juego
  // puede forzarla con g.mood('scared'), g.mood('hot'), etc.
  A.FACES = {
    idle: ['😀', '🙂', '😊', '😉', '☺️', '😋', '🤔', '🤨', '🙄', '🙂‍↔️', '🙂‍↕️', '😎', '🤗'],
    happy: ['😀', '😊', '😉', '🥰', '😍', '😘', '😋', '🤗'],
    laugh: ['🤣', '😂', '😀'],
    money: ['🤑', '😍', '🤣'],
    win: ['🥳', '😎', '🥹', '😍'],
    hurt: ['😱', '😭', '😢', '😨', '😥', '🥲'],
    scared: ['😨', '😱', '😳', '😲', '🥺'],
    sad: ['😢', '🥲', '😥', '🥺'],
    angry: ['😡', '😠'],
    sick: ['🤢'], hot: ['🥵'], cold: ['🥶'],
    surprise: ['😲', '😳', '🤨'],
    effort: ['😤', '🥵', '😬'],
  };
  const MOOD_PRI = { idle: 0, happy: 1, money: 1, laugh: 2, surprise: 2, effort: 2, sick: 3, hot: 3, cold: 3, scared: 4, angry: 4, sad: 5, hurt: 6, win: 7 };
  // Enemigos compartidos entre juegos: cosas "malas" (calaveras, bichos, monstruos…).
  A.FOES = ['💀', '🦂', '👻', '🦈', '🧟', '🧛', '👽', '👾', '🕷️', '🐍', '🦇', '👹', '👺', '🤖', '🐊', '🦖', '🧌', '😈', '🦠', '🐀', '☠️', '🐺', '🦑', '🐙'];
  A.FOES_SMALL = ['🕷️', '🦂', '🦠', '🐀', '🦇', '🐍', '🪳', '🦟', '🐜', '🪲'];
  A.FOES_BIG = ['👹', '🧟', '🧛', '👽', '🦖', '🐊', '🦈', '🧌', '😈', '🤖', '👾', '💀', '👻'];
  // Enemigo n de la lista (repite entre juegos). A.foeSet(k, semilla) → k enemigos distintos.
  A.foe = (n, list) => { const l = list || A.FOES; return l[((n % l.length) + l.length) % l.length]; };
  A.foeSet = (k, seed, list) => { const l = (list || A.FOES).slice(), r = rng(hash('foes' + (seed || 0))); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, k); };

  /* ---------- hacia dónde mira cada emoji ---------- */
  // Ángulo (radianes, 0 = derecha, π/2 = abajo) hacia el que "mira" el emoji tal cual se dibuja.
  // Las caras miran hacia abajo (de frente). Los animales y vehículos de perfil suelen mirar a la izquierda.
  // Si un emoji no está aquí, no se gira. Añade los nuevos que uses.
  const L_ = Math.PI, R_ = 0, U_ = -Math.PI / 2, D_ = Math.PI / 2, UR = -Math.PI / 4, UL = -3 * Math.PI / 4;
  A.FACING = {};
  const face = (list, a) => list.split(' ').forEach((e) => { if (e) A.FACING[e] = a; });
  face('😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 😉 😊 😇 🥰 😍 🤩 😘 😗 ☺️ 😚 😙 🥲 😋 😛 😜 🤪 😝 🤑 🤗 🤭 🤫 🤔 🤐 🤨 😐 😑 😶 😏 😒 🙄 😬 😌 😔 😪 🤤 😴 😷 🤒 🤕 🤢 🤮 🤧 🥵 🥶 🥴 😵 🤯 🤠 🥳 😎 🤓 🧐 😕 😟 🙁 ☹️ 😮 😯 😲 😳 🥺 🥹 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 😈 👿 💀 ☠️ 👹 👺 👻 👽 👾 🤖 🙂‍↔️ 🙂‍↕️ 😺 😸 😹 😻 😼 😽 🙀 😿 😾 🧟 🧛 🧌 🧙 🧝 🥷 🦸 🦹 🤴 👸 👑 🐸 🐷 🐮 🐵 🙈 🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐔 🐧 🐥 🐣 🦉 🦇 🐙 🦀 🐞 🕷️ 🦋 🎃 🤡 ⛄ ☃️', D_);
  face('🐟 🐠 🐡 🐬 🐳 🐋 🦈 🐊 🐀 🐁 🐈 🐈‍⬛ 🐕 🐩 🐎 🦖 🦕 🐢 🐌 🐛 🐜 🐝 🪲 🪳 🦗 🦟 🐦 🐦‍⬛ 🕊️ 🦆 🦅 🐓 🐤 🐇 🐿️ 🦔 🐘 🦏 🦛 🐪 🐫 🦒 🦘 🐃 🐂 🐄 🐖 🐏 🐑 🐐 🦌 🐅 🐆 🦓 🦍 🦧 🐒 🦦 🦨 🦡 🦫 🦤 🦚 🦜 🦢 🦩 🐉 🦎 🐍 🦂 🦐 🦞 🦑 🦭 🚗 🚙 🚕 🚌 🚎 🚐 🚑 🚒 🚚 🚛 🚜 🏎️ 🏍️ 🛵 🛺 🚂 🚃 🚋 🚞 🚝 🚄 🚅 🚈 🚁 🚤 🛥️ ⛴️ 🚢 🛳️ 🏃 🚶 🏊 🏄 🚣 🧗 🤸 🏇 ⛷️ 🏂 🚴 🚵 🛹 🛼 🦽 🦼 🛷 🧹 🔫 🪃 🦯 🗡️ 🔪 🪓 🎠 🐲', L_);
  face('🛸 🚀', UR); face('✈️ 🛩️', UR);
  face('👉 ➡️ ▶️ ⏩ 🔜', R_); face('👈 ⬅️ ◀️ ⏪ 🔙', L_); face('👆 ⬆️ 🔼 ☝️ 🔝 🎈 🪁', U_); face('👇 ⬇️ 🔽', D_);
  face('↗️', UR); face('↖️', UL); face('🏹', UR);
  const VS = /[︎️]/g;
  A.facing = (e) => { const f = A.FACING[e]; return f !== undefined ? f : A.FACING[String(e).replace(VS, '')]; };
  // Dibuja el emoji orientado según su movimiento (dx, dy).
  //   o.mode: 'auto' (gira hacia donde va; si es de perfil y va de lado, solo se voltea)
  //           'flip' (solo voltea izquierda/derecha; las caras se inclinan un poco)
  //   El resto de opciones (alpha, sx, sy…) pasan a A.emoji.
  A.emojiTo = (ctx, e, x, y, size, dx, dy, o) => {
    o = Object.assign({}, o || {});
    const base = A.facing(e), sp = Math.hypot(dx || 0, dy || 0);
    if (base === undefined || sp < 1e-6) return A.emoji(ctx, e, x, y, size, o);
    const ang = Math.atan2(dy, dx), mode = o.mode || 'auto', side = Math.abs(Math.cos(base)) > 0.9;
    delete o.mode;
    const horiz = Math.abs(dx) >= Math.abs(dy) * 1.2;
    if (side && (horiz || mode === 'flip')) {
      const goingLeft = dx < 0, lookLeft = Math.cos(base) < 0;
      if (goingLeft !== lookLeft) o.flip = !o.flip;
      if (mode !== 'flip' && !horiz) o.rot = (o.rot || 0) + (dy / sp) * (goingLeft ? -0.5 : 0.5);
    } else if (mode === 'flip') {
      o.rot = (o.rot || 0) + Math.max(-0.35, Math.min(0.35, (dx / sp) * 0.35)) * (Math.sin(base) > 0 ? -1 : 1);
    } else {
      let r = ang - base;
      if (side && Math.cos(ang) * Math.cos(base) < 0) { o.flip = !o.flip; r = ang - (Math.PI - base); } // volteado: ahora mira al lado contrario
      o.rot = (o.rot || 0) + r;
    }
    A.emoji(ctx, e, x, y, size, o);
  };

  /* ---------- audio ---------- */
  let ac = null, master = null, sfxBus = null, musBus = null, noiseBuf = null;
  A.muted = A.get('muted', false);
  A.musicOn = A.get('music', true);
  A.voice = { wave: 'square', mul: 1, echo: 0.18 };
  function actx() {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try {
        ac = new C();
        master = ac.createGain(); master.gain.value = 0.9;
        const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
        master.connect(comp); comp.connect(ac.destination);
        sfxBus = ac.createGain(); sfxBus.connect(master);
        const dl = ac.createDelay(0.5), fb = ac.createGain(), wet = ac.createGain();
        dl.delayTime.value = 0.13; fb.gain.value = 0.28; wet.gain.value = A.voice.echo;
        sfxBus.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(master);
        musBus = ac.createGain(); musBus.gain.value = 0; musBus.connect(master);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      } catch (e) { ac = null; return null; }
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  A.audio = actx;
  /* ---------- sonido de 8 bits (como una consola de los 80) ----------
     En los juegos (no en los educativos), las ondas se cambian por las de un chip: pulsos del 50 %, 25 % y 12,5 %,
     triángulo de 4 bits para los bajos y ruido de registro (LFSR) para golpes y percusión. */
  A.chip = !window.ARCADE_EDU && !/\/educativos\//.test(location.pathname);
  let CW = null, chipNoise = null;
  function chipWaves(c) {
    if (CW) return CW;
    const N = 48, pulse = (d) => { const re = new Float32Array(N), im = new Float32Array(N); for (let n = 1; n < N; n++) re[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * d); return c.createPeriodicWave(re, im); };
    const tri = (() => { const L = 32, w = []; for (let i = 0; i < L; i++) { const st = i < 16 ? 15 - i : i - 16; w.push(st / 7.5 - 1); }   // 16 escalones de bajada y 16 de subida
      const re = new Float32Array(N), im = new Float32Array(N);
      for (let n = 1; n < N; n++) { let a = 0, b = 0; for (let i = 0; i < L; i++) { const ph = 2 * Math.PI * n * i / L; a += w[i] * Math.cos(ph); b += w[i] * Math.sin(ph); } re[n] = 2 * a / L; im[n] = 2 * b / L; }
      return c.createPeriodicWave(re, im); })();
    CW = { square: pulse(0.5), p25: pulse(0.25), sawtooth: pulse(0.125), triangle: tri, sine: tri };
    // ruido de 15 bits como el de la NES (más «metálico» que el ruido blanco)
    chipNoise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = chipNoise.getChannelData(0); let reg = 1, v = 1, hold = 0; const per = Math.max(1, Math.round(c.sampleRate / 22000));
    for (let i = 0; i < d.length; i++) { if (hold-- <= 0) { const bit = (reg ^ (reg >> 1)) & 1; reg = (reg >> 1) | (bit << 14); v = reg & 1 ? 1 : -1; hold = per; } d[i] = v * 0.8; }
    return CW;
  }
  // pone la onda de chip a un oscilador (type: square | p25 | sawtooth | triangle | sine)
  A.chipWave = (o, type) => { if (!A.chip || !ac) { o.type = type === 'p25' ? 'square' : type; return; } const w = chipWaves(ac)[type]; if (w) o.setPeriodicWave(w); else o.type = type; };
  const noiseOf = () => (A.chip && ac ? (chipWaves(ac), chipNoise) : noiseBuf);
  A.tone = (f, d = 0.1, type = 'square', v = 0.1, slide = 0, delay = 0) => {
    if (A.muted) return; const c = actx(); if (!c) return;
    f *= A.voice.mul;
    const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    A.chipWave(o, type); o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide * A.voice.mul), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + d + 0.05);
  };
  A.noise = (d = 0.3, v = 0.2, freq = 0, delay = 0) => {
    if (A.muted) return; const c = actx(); if (!c) return;
    const t = c.currentTime + delay, s = c.createBufferSource(), g = c.createGain();
    s.buffer = noiseOf(); s.loop = true;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    if (freq) { const bq = c.createBiquadFilter(); bq.type = 'bandpass'; bq.Q.value = 1.2; bq.frequency.setValueAtTime(freq, t); bq.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.25), t + d); s.connect(bq); bq.connect(g); }
    else s.connect(g);
    g.connect(sfxBus); s.start(t); s.stop(t + d + 0.05);
  };
  A.sfx = {
    pop() { A.tone(520, 0.08, A.voice.wave, 0.08, 420); },
    coin() { A.tone(988, 0.07, A.voice.wave, 0.07); A.tone(1319, 0.14, A.voice.wave, 0.07, 0, 0.06); },
    hit() { A.tone(200, 0.32, 'sawtooth', 0.12, -140); A.noise(0.18, 0.12, 900); },
    boom() { A.noise(0.5, 0.3, 1200); A.tone(90, 0.45, 'sine', 0.3, -50); },
    win() { [0, 4, 7, 12, 16].forEach((n, i) => A.tone(523 * Math.pow(2, n / 12), 0.18, A.voice.wave, 0.09, 0, i * 0.08)); A.tone(1046, 0.5, 'triangle', 0.08, 0, 0.42); },
    lose() { [7, 5, 3, 0, -5].forEach((n, i) => A.tone(392 * Math.pow(2, n / 12), 0.22, 'sawtooth', 0.07, 0, i * 0.14)); },
    tick() { A.tone(760, 0.03, A.voice.wave, 0.035); },
    move() { A.tone(300, 0.05, 'triangle', 0.08, 60); },
    up() { A.tone(400, 0.16, A.voice.wave, 0.08, 520); A.tone(800, 0.12, 'triangle', 0.05, 400, 0.08); },
    bad() { A.tone(150, 0.12, 'square', 0.07, -30); },
    whoosh() { A.noise(0.25, 0.12, 2400); },
    combo(n) { A.tone(523 * Math.pow(2, Math.min(n, 12) / 12), 0.1, A.voice.wave, 0.08); A.tone(784 * Math.pow(2, Math.min(n, 12) / 12), 0.14, 'triangle', 0.06, 0, 0.05); },
  };
  A.buzz = (ms) => { try { if (!A.muted && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };

  /* ---------- música procedural ---------- */
  const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11],
    mixo: [0, 2, 4, 5, 7, 9, 10], harm: [0, 2, 3, 5, 7, 8, 11], phryg: [0, 1, 3, 5, 7, 8, 10],
    insen: [0, 1, 5, 7, 10], yo: [0, 2, 5, 7, 9], hira: [0, 2, 3, 7, 8] };   // pentatónicas japonesas (Juegos orientales)
  const PROG = { major: [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 4], [5, 3, 0, 4], [0, 3, 0, 4]], minor: [[0, 5, 6, 4], [0, 3, 4, 4], [0, 6, 5, 6], [0, 5, 3, 4]] };
  const M = A.music = { song: null, playing: false, step: 0, nextT: 0, timer: null, rate: 1 };
  function buildSong(cfg, id) {
    const r = rng(hash(id + '|' + (cfg.seed || 0)));
    const mode = cfg.mode || 'major', sc = SCALES[mode] || SCALES.major;
    const minorish = /minor|dorian|harm|phryg|insen|hira/.test(mode);
    const prog = (minorish ? PROG.minor : PROG.major)[Math.floor(r() * 4)];
    const root = cfg.root || 57, style = cfg.style || 'arcade';
    const deg = (d) => root + 12 * Math.floor(d / sc.length) + sc[((d % sc.length) + sc.length) % sc.length];
    const N = 64, lead = new Array(N).fill(null), bass = new Array(N).fill(null), kick = [], snare = [], hat = [];
    const motifs = [0, 1].map(() => { const m = []; let d = Math.floor(r() * 3) * 2; for (let i = 0; i < 16; i++) { const rest = r() < (cfg.sparse || 0.32); d += [-2, -1, -1, 0, 1, 1, 2, 3, -3][Math.floor(r() * 9)]; d = Math.max(-2, Math.min(9, d)); m.push(rest ? null : { d, len: r() < 0.25 ? 2 : 1 }); } return m; });
    for (let bar = 0; bar < 4; bar++) {
      const ch = prog[bar], mot = motifs[bar === 3 ? 1 : bar % 2 === 0 ? 0 : (r() < 0.5 ? 0 : 1)];
      for (let i = 0; i < 16; i++) {
        const s = bar * 16 + i, n = mot[i];
        if (n) { const dd = n.d % 2 === 0 || style === 'chill' ? ch + n.d : ch + n.d; lead[s] = { m: deg(dd) + 12, len: n.len }; }
        const bpat = style === 'march' ? [0, 8] : style === 'chill' ? [0, 10] : style === 'waltz' ? [0, 6, 12] : style === 'drive' ? [0, 2, 4, 6, 8, 10, 12, 14] : [0, 4, 8, 12];
        if (bpat.includes(i)) bass[s] = { m: deg(ch) - 12 + (style === 'drive' && i % 4 === 2 ? 12 : 0), len: style === 'drive' ? 1 : 2 };
        if (style !== 'chill') { if (i === 0 || i === 8 || (style === 'drive' && i % 4 === 0) || (style === 'arcade' && i === 10 && r() < 0.5)) kick.push(s); if (i === 4 || i === 12) snare.push(s); }
        if ((style === 'chill' ? i % 4 === 2 : i % 2 === 1) && style !== 'waltz') hat.push(s);
        if (style === 'waltz' && (i === 4 || i === 8)) hat.push(s);
      }
    }
    // arpegio de acordes (3.ª voz, muy rápido y flojito): el sonido típico de las bandas sonoras de 8 bits
    const arp = style === 'chill' || style === 'waltz' ? null : prog.map((ch) => [deg(ch), deg(ch + 2), deg(ch + 4)]);
    return { bpm: cfg.bpm || 120, wave: cfg.wave || 'square', bwave: cfg.bwave || 'triangle', lead, bass, kick: new Set(kick), snare: new Set(snare), hat: new Set(hat), vol: cfg.vol || 1, arp };
  }
  function note(t, midi, dur, wave, v) {
    const f = 440 * Math.pow(2, (midi - 69) / 12), o = ac.createOscillator(), g = ac.createGain();
    A.chipWave(o, wave); o.frequency.value = f;
    if (A.chip && dur > 0.28 && wave !== 'triangle') {   // vibrato en las notas largas, como en los juegos de 8 bits
      const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + 0.18);
      lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + dur + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(musBus); o.start(t); o.stop(t + dur + 0.05);
  }
  function drum(t, kind) {
    if (kind === 'k') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12); g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); o.connect(g); g.connect(musBus); o.start(t); o.stop(t + 0.2); return; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseOf(); f.type = kind === 's' ? 'bandpass' : 'highpass'; f.frequency.value = kind === 's' ? 1800 : 7000;
    const d = kind === 's' ? 0.12 : 0.04;
    g.gain.setValueAtTime(kind === 's' ? 0.16 : 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(musBus); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  }
  function tick() {
    if (!M.playing || !ac || !M.song) return;
    const S = M.song, stepDur = 60 / (S.bpm * M.rate) / 4;
    while (M.nextT < ac.currentTime + 0.15) {
      const s = M.step % 64, t = M.nextT;
      const l = S.lead[s]; if (l) note(t, l.m, stepDur * l.len * 1.6, S.wave, 0.045 * S.vol);
      const b = S.bass[s]; if (b) note(t, b.m, stepDur * b.len * 1.8, S.bwave, 0.07 * S.vol);
      if (S.kick.has(s)) drum(t, 'k'); if (S.snare.has(s)) drum(t, 's'); if (S.hat.has(s)) drum(t, 'h');
      if (A.chip && S.arp && (M.step >> 6) % 2 === 1) { const ch = S.arp[(s >> 4) % S.arp.length]; for (let q = 0; q < 2; q++) note(t + q * stepDur / 2, ch[(s * 2 + q) % 3] + 12, stepDur / 2 * 0.9, 'sawtooth', 0.016 * S.vol); }   // cada dos vueltas
      M.step++; M.nextT += stepDur;
    }
  }
  M.start = () => {
    if (!M.song || !A.musicOn) return; const c = actx(); if (!c) return;
    musBus.gain.cancelScheduledValues(c.currentTime); musBus.gain.setTargetAtTime(0.55, c.currentTime, 0.2);
    if (M.playing) return;
    M.playing = true; M.nextT = c.currentTime + 0.08;
    if (!M.timer) M.timer = setInterval(tick, 25);
  };
  M.stop = () => {
    if (!M.playing) return; M.playing = false;
    if (ac) { musBus.gain.cancelScheduledValues(ac.currentTime); musBus.gain.setTargetAtTime(0, ac.currentTime, 0.08); }
    clearInterval(M.timer); M.timer = null;
  };

  /* ---------- modo (normal / TV) ---------- */
  A.config = window.ARCADE_CONFIG || { modo: 'automatico', jugadoresMax: 4, rondasMultijugador: 5 };
  A.tv = typeof window.arcadeEsTV === 'function' ? window.arcadeEsTV() : /AFT|Android ?TV|GoogleTV/i.test(navigator.userAgent);
  if (A.tv) document.documentElement.classList.add('tv');

  /* ---------- idioma (es / en) ---------- */
  A.lang = typeof window.arcadeIdioma === 'function' ? window.arcadeIdioma() : (/^(es|ca|gl|eu)/i.test(navigator.language || 'es') ? 'es' : 'en');
  document.documentElement.lang = A.lang;
  const EN = A.lang === 'en';
  const T = (es, en) => (EN ? en : es);
  A.T = T;
  const COMMON_EN = { 'Nivel': 'Level', 'nivel': 'level', 'Oleada': 'Wave', 'oleada': 'wave', 'Ronda': 'Round', 'ronda': 'round', 'Velocidad': 'Speed', 'velocidad': 'speed',
    '¡Vamos!': "Let's go!", 'Quedan ': 'Left: ', 'Siguiente': 'Next', 'Más rápido': 'Faster', '¡Perfecto!': 'Perfect!', 'Jugador ': 'Player ' };
  let FR = []; const tcache = new Map();
  A.setDict = (d) => { FR = Object.entries(Object.assign({}, COMMON_EN, d || {})).sort((a, b) => b[0].length - a[0].length); tcache.clear(); };
  A.setDict({});
  A.L = (s) => {
    if (!EN || typeof s !== 'string') return s;
    let r = tcache.get(s); if (r !== undefined) return r;
    r = s; for (const [a, b] of FR) if (r.indexOf(a) >= 0) r = r.split(a).join(b);
    r = r.replace(/[¡¿]/g, '');
    if (tcache.size > 3000) tcache.clear(); tcache.set(s, r); return r;
  };

  /* ---------- PWA ---------- */
  /* PWA (service worker + manifest) solo si la página pone window.withpwa = true; si no, se quitan (ver arcadePWA en config.js) */
  try { if (typeof window.arcadePWA === 'function') window.arcadePWA(); } catch (e) {}
  /* Por defecto cada juego es parte de la web: 🏠 a la portada, favoritos y tiempo de juego. window.isSingleGame = true
     → el juego va solo (para meterlo en una app Android o como PWA): sin portada, favoritos ni estadísticas. */
  A.single = window.isSingleGame === true;
  /* ?playable=1: el juego dentro del intersticial jugable de bannergames.js (en webs de otros). Empieza directamente
     en el nivel ?lv= (o el 1), sin menú ni enlaces a la portada, sin música, y al ganar o perder se lo dice a la web
     que lo contiene con postMessage({bannergames:'win'|'over'}) para que enseñe su botón de jugar; ella puede
     pedirle 'retry' (volver a jugar el nivel), 'next' (pasar al siguiente) o 'pause'. Abierto suelto (sin web alrededor) se juega normal. */
  A.playable = /[?&]playable=1/.test(location.search);
  A.embedded = A.playable && window.parent !== window;
  A.playLevel = Math.max(1, +(/[?&]lv=(\d+)/.exec(location.search) || [0, 1])[1]);
  A.bgPost = (m) => { if (A.embedded) try { window.parent.postMessage(Object.assign({ bannergames: '' }, m), '*'); } catch (e) { /* nada */ } };
  if (A.playable) A.musicOn = false;

  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* ---------- motor del juego ---------- */
  A.game = function (def) {
    const accent = def.color || '#ffcc33';
    const root = document.documentElement;
    root.style.setProperty('--accent', accent);
    if (def.bg) { root.style.setProperty('--bg1', def.bg[0]); root.style.setProperty('--bg2', def.bg[1]); root.style.setProperty('--bg', def.bg[1]); }
    const TFONT = FONTS[def.font] || FONTS.round;
    root.style.setProperty('--tfont', TFONT);
    A.TFONT = TFONT;
    if (def.voice) Object.assign(A.voice, def.voice);
    const TV = A.tv, rdef = def.tv === false ? null : def.tv || {};
    let tvdef = TV ? rdef : null;   // en táctil se activa con el pad virtual
    const HOME = TV ? (def.home ? 'indextv?sec=pro' : 'indextv') : (def.home || 'index.html').replace(/index\.html$/, './').replace(/\.html$/, '');
    const SITE = A.single ? null : window.ARCADE_SITE || null;   // lo inyecta index.php cuando el juego se sirve en /<id>
    const homeLink = (cls, label) => A.single || A.playable ? '' : `<a class="${cls}" href="${HOMEQ()}">🏠 ${label}</a>`;
    const STAT = { s: 0, p: 0 };               // segundos jugados y partidas empezadas (se envían a SITE.api)
    // 🏠: vuelve a la página de listado de la que se vino (la guardan las portadas en sessionStorage 'arc_back');
    // si no hay, a la portada de la web (index.php) o de la PWA
    const BACK = () => { try { const b = sessionStorage.getItem('arc_back'); return b && b[0] === '/' && b[1] !== '/' ? b : null; } catch (_) { return null; } };
    const HOMEQ = () => BACK() || (SITE ? (TV ? SITE.tv : SITE.home)[A.lang] : HOME);
    M.song = buildSong(def.music || {}, def.id);
    /* niveles finitos (v2.11): los antiguos «infinitos» pasan a 60–120 niveles según su tope de dificultad (cap), y la
       dificultad interna g.lv (1…cap) se reparte de forma homogénea por todos ellos según el modo elegido. */
    const CAP = def.cap || 20;
    // Los juegos de niveles generados (levels: 0) se pueden jugar con niveles limitados o en modo infinito, y las dos
    // cosas se combinan con la dificultad (fácil, normal, difícil). En infinito la dificultad sube igual que en los
    // limitados y, al pasar del último, se queda en el máximo y los niveles siguen sin fin.
    const CANINF = def.levels === 0;
    if (def.levels === 0) def.levels = CAP <= 16 ? 60 : CAP <= 20 ? 80 : CAP <= 25 ? 100 : 120;
    const hasLevels = def.levels != null;
    const MODES = { easy: ['😊', 'Fácil', 'Easy'], normal: ['🙂', 'Normal', 'Normal'], hard: ['😈', 'Difícil', 'Hard'] };
    let MODE = A.get('mode_' + def.id, A.get('mode', 'normal')); if (!MODES[MODE]) MODE = 'normal';
    // gráficos pixelados: en todos los juegos salvo los educativos y los que digan pixel:false
    const PIXOK = !window.ARCADE_EDU && !/\/educativos\//.test(location.pathname) && def.pixel !== false && !A.cartas;   // los de cartas, con su dibujo propio
    if (!PIXOK) A.pixel = false;
    try { document.documentElement.classList.toggle('pix', A.pixel); } catch (e) { /* nada */ }
    let infinite = !A.playable && CANINF && A.get('inf_' + def.id, A.get('inf', false)) === true;
    const KEY = (k) => k + '_' + def.id + (MODE === 'normal' ? '' : '_' + MODE) + (infinite ? '_inf' : '');
    const unlockedOf = () => infinite ? Math.max(1, A.get(KEY('lv'), 1)) : Math.min(A.get(KEY('lv'), 1), def.levels || 1);
    // dificultad interna del nivel n: fácil 1→60 % del tope · normal 1→tope · difícil 30 %→tope (ya al 75 % de los niveles)
    const lvOf = (n) => {
      if (!hasLevels) return Math.min(n, def.cap || 1e9);
      const f = Math.min(1, Math.max(0, (n - 1) / Math.max(1, def.levels - 1)));
      const [a, b, reach] = MODE === 'easy' ? [1, Math.max(2, Math.round(CAP * 0.6)), 1] : MODE === 'hard' ? [Math.max(1, Math.round(CAP * 0.3)), CAP, 0.75] : [1, CAP, 1];
      return Math.round(a + Math.min(1, f / reach) * (b - a));
    };
    // velocidad del juego (escala dt): empieza más lenta y llega a la normal hacia el 30 % de los niveles (o al minuto en los de récord)
    const spdOf = () => {
      const [lo, hi] = MODE === 'easy' ? [0.72, 0.88] : MODE === 'hard' ? [1.04, 1.15] : [0.85, 1];
      const f = hasLevels ? Math.min(1, (g.level - 1) / (def.levels * 0.3)) : Math.min(1, g.t / 60);
      const warm = Math.min(1, 0.45 + 0.55 * (g.lt || 0) / 2.5);   // cada nivel arranca a medio gas y en 2,5 s va a su velocidad
      return (lo + (hi - lo) * f) * warm;
    };
    // los niveles desbloqueados con la versión de niveles infinitos se convierten a la nueva escala (una vez)
    if (hasLevels && !A.get('lvv2_' + def.id, false)) {
      const u = A.get('lv_' + def.id, 1);
      if (u > 1) A.set('lv_' + def.id, Math.max(1, Math.min(def.levels, 1 + Math.round((Math.min(u, CAP) - 1) / Math.max(1, CAP - 1) * (def.levels - 1)))));
      A.set('lvv2_' + def.id, true);
    }
    const FAVK = 'arc_favs';
    const favs = () => { try { const v = JSON.parse(localStorage.getItem(FAVK) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
    const isFav = () => favs().indexOf(def.id) >= 0;
    if (EN && def.en) { def.title = def.en.title || def.title; def.tag = def.en.tag || def.tag; def.help = def.en.help || def.help; if (def.en.tvHelp) def.tvHelp = def.en.tvHelp; A.setDict(def.en.dict); }
    try { document.title = def.title + ' · Arcade Perdido'; } catch (_) {}
    const LV = A.L(def.levelLabel || 'Nivel'), lvl = LV.toLowerCase();
    const langBtn = () => (A.config.idioma || 'auto') === 'auto' ? `<button class="b sm ghost" data-act="lang">${EN ? '🇪🇸 Español' : '🇬🇧 English'}</button>` : '';

    const canvas = el('canvas'); canvas.id = 'c'; document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const probe = el('div', 'safe-probe'); document.body.appendChild(probe);
    const hud = el('div', 'hud',
      '<button class="hb" id="hP" aria-label="' + T('Pausa', 'Pause') + '">⏸️</button>' +
      '<button class="hb" id="hPad" aria-label="' + T('Pad virtual', 'Virtual pad') + '" style="display:none">🎮</button>' +
      '<div class="pill sc"><span class="lbl">' + T('Puntos', 'Score') + '</span><b id="hS">0</b></div>' +
      '<div class="pill" id="hLP"><span class="lbl" id="hLL">' + T('Nivel', 'Level') + '</span><b id="hL">1</b></div>' +
      '<div class="pill lives" id="hV"></div>' +
      '<div class="pill pl" id="hPl" style="display:none"></div>');
    document.body.appendChild(hud);
    const ov = el('div', 'ov'); document.body.appendChild(ov);
    const $ = (id) => document.getElementById(id);

    const g = {
      def, ctx, canvas, W: 0, H: 0, top: 60, bot: 0, t: 0, rt: 0,
      score: 0, level: 1, lives: def.lives ?? 3, state: 'menu', s: {},
      pointers: new Map(), parts: [], floats: [], rings: [], amb: [], shakeT: 0, shakeA: 0, banner: null,
      flashT: 0, flashC: '#fff', iris: 0, lvLives: 0,
      best: A.get(KEY('best'), 0), unlocked: unlockedOf(),
      fc: { e: '😀', kind: 'idle', t: 0, next: 3 },
    };
    /* --- cara del protagonista --- */
    g.face = () => g.fc.e;
    g.mood = (kind, dur = 1.2) => {
      const f = g.fc; if (!A.FACES[kind]) kind = 'idle';
      if (f.t > 0 && (MOOD_PRI[f.kind] || 0) > (MOOD_PRI[kind] || 0)) return;
      let e = A.pick(A.FACES[kind]); if (e === f.e && A.FACES[kind].length > 1) e = A.pick(A.FACES[kind]);
      f.kind = kind; f.e = e; f.t = dur;
    };
    function updFace(dt) {
      const f = g.fc;
      if (f.t > 0) { f.t -= dt; if (f.t <= 0) { f.kind = 'idle'; f.e = A.pick(A.FACES.idle.slice(0, 6)); f.next = A.rand(2, 4); } return; }
      f.next -= dt; if (f.next <= 0) { f.e = A.pick(A.FACES.idle); f.next = A.rand(2.5, 6); }
    }
    Object.defineProperty(g, 'lv', { get() { return lvOf(g.level); } });
    Object.defineProperty(g, 'mode', { get() { return MODE; } });
    Object.defineProperty(g, 'speed', { get() { return g.demoOn ? 1 : spdOf(); } });
    A.current = g;

    /* --- HUD --- */
    let lastScore = 0;
    g.hud = function () {
      const sEl = $('hS');
      sEl.textContent = g.score;
      if (g.score !== lastScore) { sEl.parentNode.classList.remove('bump'); void sEl.offsetWidth; sEl.parentNode.classList.add('bump'); lastScore = g.score; }
      $('hLL').textContent = LV;
      $('hL').textContent = g.level + (hasLevels && !infinite ? '/' + def.levels : '');
      const pe = $('hPl');
      if (g.mp) { const P = g.mp.players[g.mp.cur]; pe.style.display = ''; pe.style.borderColor = P.c; pe.innerHTML = '<span class="lbl">' + T('Turno', 'Turn') + '</span><b>' + P.e + ' ' + T('J', 'P') + (g.mp.cur + 1) + '</b>'; }
      else pe.style.display = 'none';
      const v = $('hV');
      if (def.lives === 0) v.style.display = 'none';
      else { const ic = def.lifeIcon || '❤️'; v.textContent = g.lives <= 5 ? ic.repeat(Math.max(0, g.lives)) || '—' : ic + '×' + g.lives; }
    };

    /* --- efectos --- */
    g.float = (text, x, y, color, size) => g.floats.push({ text: A.L(String(text)), x, y, color: color || '#fff', size: size || 22, life: 1 });
    g.addScore = (n, x, y, color) => {
      g.score += n; g.hud();
      if (n > 0) g.mood(n >= 300 ? 'money' : n >= 50 ? 'laugh' : 'happy', n >= 50 ? 1.1 : 0.7); else if (n < 0) g.mood('sad', 1);
      if (x != null) {
        g.float((n > 0 ? '+' : '') + n, x, y, color || '#ffe066', n >= 500 ? 30 : n >= 100 ? 24 : 20);
        if (n >= 100) g.ring(x, y, n >= 500 ? '#ffd43b' : accent, 36 + Math.min(n, 1500) / 18, n >= 500 ? 6 : 4);
        if (n >= 500) g.burst(x, y, { n: 10, emoji: '✨', size: 14, speed: 180, grav: 40 });
      }
    };
    const scCache = new Map();
    g.scenery = (list, n, o = {}) => {
      const y0 = o.y0 ?? g.top, y1 = o.y1 ?? g.bot, key = list.join('') + '|' + n + '|' + Math.round(g.W) + '|' + Math.round(y0) + '|' + Math.round(y1);
      let pts = scCache.get(key);
      if (!pts) {
        const r = rng(hash(def.id + key)), sz = o.size || [16, 30]; pts = [];
        for (let i = 0; i < n; i++) pts.push({ x: r() * g.W, y: y0 + r() * (y1 - y0), e: list[Math.floor(r() * list.length)], s: sz[0] + r() * (sz[1] - sz[0]), rot: (r() - 0.5) * (o.rot ?? 0.5), ph: r() * TAU });
        if (scCache.size > 24) scCache.clear(); scCache.set(key, pts);
      }
      for (const p of pts) A.emoji(ctx, p.e, p.x, p.y + (o.bob ? Math.sin(g.rt * 1.5 + p.ph) * o.bob : 0), p.s, { alpha: o.alpha ?? 0.25, rot: p.rot });
    };
    g.burst = (x, y, o = {}) => {
      const n = o.n || 12;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, sp = (o.speed || 180) * (0.4 + Math.random() * 0.8);
        g.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0), life: o.life || 0.7, max: o.life || 0.7,
          color: o.color ? (Array.isArray(o.color) ? A.pick(o.color) : o.color) : null, emoji: o.emoji || null,
          size: o.size || 4, grav: o.grav ?? 300, rot: Math.random() * 6, sq: o.square });
      }
    };
    g.ring = (x, y, color, r = 60, w = 4) => g.rings.push({ x, y, color: color || '#fff', r, w, t: 0 });
    g.flash = (color = '#fff', t = 0.18) => { g.flashC = color; g.flashT = t; g.flashMax = t; };
    g.confetti = (n = 60) => {
      const cols = ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#da77f2', '#ff922b', accent];
      for (let i = 0; i < n; i++) g.parts.push({ x: Math.random() * g.W, y: g.top - 20 - Math.random() * 80, vx: A.rand(-60, 60), vy: A.rand(60, 220), life: 2.4, max: 2.4, color: A.pick(cols), size: A.rand(3, 6), grav: 60, rot: Math.random() * 6, sq: true });
    };
    g.shake = (t = 0.3, a = 8) => { g.shakeT = t; g.shakeA = a; };
    g.message = (text, dur = 1.4, sub) => { g.banner = { text: A.L(String(text)), sub: sub ? A.L(String(sub)) : sub, t: dur, max: dur }; };

    /* --- ambiente --- */
    function initAmbient() {
      g.amb = [];
      const a = def.ambient; if (!a) return;
      const n = a.n || 12;
      for (let i = 0; i < n; i++) g.amb.push({ x: Math.random() * g.W, y: Math.random() * g.H, s: A.rand(a.size ? a.size[0] : 10, a.size ? a.size[1] : 22), e: A.pick(a.e), ph: Math.random() * TAU, sp: A.rand(0.6, 1.4) });
    }
    function updAmbient(dt) {
      const a = def.ambient; if (!a) return;
      for (const p of g.amb) {
        p.ph += dt * p.sp;
        const vy = (a.vy ?? 25) * p.sp, vx = (a.vx ?? 0) * p.sp;
        p.y += vy * dt; p.x += vx * dt + Math.sin(p.ph) * (a.sway ?? 12) * dt;
        if (p.y > g.H + 30) { p.y = -20; p.x = Math.random() * g.W; }
        if (p.y < -30) { p.y = g.H + 20; p.x = Math.random() * g.W; }
        if (p.x > g.W + 30) p.x = -20; if (p.x < -30) p.x = g.W + 20;
      }
    }
    function drawAmbient() {
      const a = def.ambient; if (!a) return;
      const al = a.alpha ?? 0.22;
      for (const p of g.amb) A.emoji(ctx, p.e, p.x, p.y, p.s, { alpha: a.twinkle ? al * (0.5 + 0.5 * Math.sin(p.ph * 3)) : al, rot: a.spin ? p.ph : 0 });
    }

    /* --- vidas y fin --- */
    g.die = function () {
      if (g.state !== 'play') return false;
      if (g.demoOn) { A.sfx.hit(); g.mood('hurt', 1.8); g.shake(0.35, 10); g.flash('#ff3b3b', 0.25); return true; } // en la demo no se pierden vidas
      g.lives--; g.hud(); A.sfx.hit(); g.mood('hurt', 1.8); A.buzz(180); g.shake(0.35, 10); g.flash('#ff3b3b', 0.25);
      if (g.lives <= 0) { g.state = 'dying'; M.stop(); setTimeout(g.over, 900); return false; }
      return true;
    };
    function saveBest() {
      if (g.demoOn) return false;
      if (g.score > g.best) { g.best = g.score; A.set(KEY('best'), g.best); return true; }
      return false;
    }
    const starsHtml = (stars) => '<div class="stars">' + [1, 2, 3].map((i) => `<span class="${i <= stars ? 'on' : ''}" style="animation-delay:${0.15 + i * 0.18}s">⭐</span>`).join('') + '</div>';
    g.over = function () {
      if (g.state === 'over' || g.state === 'menu') return;
      g.state = 'over'; M.stop(); A.sfx.lose(); g.fc.t = 0; g.mood('sad', 99);
      if (g.mp) return mpOver();
      if (g.demoOn) { setTimeout(() => endDemo(), 1600); return; }
      const rec = saveBest();
      if (A.embedded) return A.bgPost({ bannergames: 'over', score: g.score, level: g.level, record: rec });
      show(`<div class="big">💥</div><h2>${T('Fin de la partida', 'Game over')}</h2>
        <div class="score">${g.score}</div>${rec ? `<div class="rec">🏆 ${T('¡Nuevo récord!', 'New record!')}</div>` : `<p class="sub">${T('Récord', 'Best')}: <b>${g.best}</b></p>`}
        ${hasLevels ? `<p class="sub">${T('Llegaste al', 'You reached')} ${lvl} <b>${g.level}</b></p>` : ''}
        <div class="row"><button class="b pri" data-act="restart">🔄 ${hasLevels ? T('Reintentar', 'Retry') + ' ' + lvl + ' ' + g.level : T('Reintentar', 'Retry')}</button><button class="b" data-act="menu">☰ ${T('Menú', 'Menu')}</button></div>${adBox('panel')}`, 'bad'); adFill();
    };
    g.win = function (stars) {
      if (g.state !== 'play') return;
      g.state = 'win'; M.stop(); A.sfx.win(); A.buzz([40, 60, 40]); g.fc.t = 0; g.mood('win', 99);
      if (stars == null) { const lost = g.lvLives - g.lives; stars = def.lives === 0 ? 3 : lost <= 0 ? 3 : lost === 1 ? 2 : 1; }
      const total = infinite ? Infinity : def.levels;
      if (g.demoOn) { g.confetti(70); if (REC && (!hasLevels || g.level < def.levels) && g.level < (def.levels || 12) * 0.45) { setTimeout(() => { if (g.demoOn) { g.state = 'play'; g.level = Math.min(def.levels || 1e9, g.level + Math.max(1, Math.round((def.levels || 12) / 12))); begin(); } }, 1200); return; } setTimeout(() => endDemo(), 2200); return; }   // en los vídeos la demo sigue al nivel siguiente: se ve cómo se complica
      if (g.level + 1 > g.unlocked && g.level < total) { g.unlocked = g.level + 1; A.set(KEY('lv'), g.unlocked); }
      saveBest();
      g.confetti(70); g.flash('#ffffff', 0.25);
      if (A.embedded) return A.bgPost({ bannergames: 'win', stars, score: g.score, level: g.level });
      if (g.mp) return mpWin(stars);
      const st = starsHtml(stars);
      if (g.level >= total) {
        A.set(KEY('done'), true);
        show(`<div class="big">🏆</div><h2>${T('¡Juego completado!', 'Game complete!')}</h2>${st}<div class="score">${g.score}</div>
          <p class="sub">${T('Has superado los ' + total + ' niveles.', 'You beat all ' + total + ' levels.')}</p>
          <div class="row"><button class="b pri" data-act="play" data-lv="1">🔄 ${T('Otra vez', 'Play again')}</button><button class="b" data-act="menu">☰ ${T('Menú', 'Menu')}</button></div>${adBox('panel')}`, 'good'); adFill();
      } else {
        show(`<div class="big">🎉</div><h2>${T('¡' + LV + ' ' + g.level + ' superado!', LV + ' ' + g.level + ' cleared!')}</h2>${st}<div class="score">${g.score}</div>
          <div class="row"><button class="b pri" data-act="next">${LV} ${g.level + 1} ▶</button><button class="b" data-act="menu">☰ ${T('Menú', 'Menu')}</button></div>${adBox('panel')}`, 'good'); adFill();
      }
    };

    /* --- multijugador por turnos --- */
    const AV = [{ e: '🔴', c: '#ff6b6b' }, { e: '🔵', c: '#4dabf7' }, { e: '🟢', c: '#69db7c' }, { e: '🟡', c: '#ffd43b' }];
    const MAXP = Math.max(1, Math.min(4, (A.config.jugadoresMax || 4)));
    let nPlayers = TV && tvdef ? Math.min(MAXP, A.get('players', 1)) : 1;
    g.mp = null;
    const P = () => g.mp.players[g.mp.cur];
    const pname = (p) => `<span style="color:${p.c}">${p.e} ${p.name}</span>`;
    function mpStart(level) {
      g.mp = { players: AV.slice(0, nPlayers).map((a, i) => ({ name: T('Jugador ', 'Player ') + (i + 1), e: a.e, c: a.c, score: 0, level: level || 1, lives: def.lives ?? 3, out: false, best: level || 1 })),
        cur: 0, round: 1, rounds: hasLevels ? (A.config.rondasMultijugador || 5) : 1, startLevel: level || 1 };
      turnCard();
    }
    function scoreTable() {
      return '<div class="mptable">' + g.mp.players.map((p, i) => `<div class="${i === g.mp.cur ? 'cur' : ''}${p.out ? ' out' : ''}"><span>${p.e} ${p.name}</span><span>${hasLevels ? '🚩' + p.level : ''}</span><b>${p.score}</b></div>`).join('') + '</div>';
    }
    function turnCard() {
      g.state = 'turn'; M.stop();
      const p = P();
      show(`<div class="big">${p.e}</div><h2>${T('¡Te toca, ', 'Your turn, ')}${pname(p)}!</h2>
        <p class="sub">${hasLevels ? `${T('Ronda', 'Round')} <b>${g.mp.round}</b> ${T('de', 'of')} ${g.mp.rounds} · ${LV} <b>${p.level}</b>` : T('Juega hasta perder todas tus vidas', 'Play until you lose all your lives')}</p>
        ${scoreTable()}
        <button class="b pri wide" data-act="turn">▶ ${T('Empezar turno', 'Start turn')}</button>`, 'turn');
      A.sfx.up();
    }
    function loadPlayer() { const p = P(); g.level = p.level; g.score = p.score; g.lives = p.lives; g.t = 0; begin(); }
    function nextTurn() {
      const ps = g.mp.players, n = ps.length;
      for (let k = 1; k <= n; k++) {
        const j = (g.mp.cur + k) % n;
        if (ps[j].out) continue;
        if (j <= g.mp.cur) g.mp.round++;
        if (hasLevels && g.mp.round > g.mp.rounds) return mpFinal();
        g.mp.cur = j; return turnCard();
      }
      mpFinal();
    }
    function mpOver() {
      const p = P(); p.score = g.score; p.out = true; p.lives = 0;
      show(`<div class="big">💥</div><h2>${pname(p)} ${T('se queda sin vidas', 'is out of lives')}</h2><div class="score">${p.score}</div>
        ${scoreTable()}
        <button class="b pri wide" data-act="nextturn">▶ ${T('Seguir', 'Continue')}</button>`, 'bad');
    }
    function mpWin(stars) {
      const p = P(); p.score = g.score; p.lives = g.lives; p.level = g.level + 1;
      show(`<div class="big">🎉</div><h2>${T('¡' + pname(p) + ' supera el ' + lvl + ' ' + g.level + '!', pname(p) + ' clears ' + lvl + ' ' + g.level + '!')}</h2>${starsHtml(stars)}<div class="score">${g.score}</div>
        ${scoreTable()}
        <button class="b pri wide" data-act="nextturn">▶ ${T('Siguiente turno', 'Next turn')}</button>`, 'good');
    }
    function mpFinal() {
      g.state = 'final'; M.stop();
      const rank = g.mp.players.slice().sort((a, b) => b.score - a.score);
      const med = ['🥇', '🥈', '🥉', '🏅'];
      if (rank[0].score > g.best) { g.best = rank[0].score; A.set(KEY('best'), g.best); }
      A.sfx.win(); g.confetti(90);
      show(`<div class="big">🏆</div><h2>${T('¡Gana ', '')}${pname(rank[0])}${T('!', ' wins!')}</h2>
        <div class="mptable final">${rank.map((p, i) => `<div><span>${med[i]} ${p.e} ${p.name}</span><span>${hasLevels ? '🚩' + p.level : ''}</span><b>${p.score}</b></div>`).join('')}</div>
        <div class="row"><button class="b pri" data-act="play" data-lv="${g.mp.startLevel}">🔄 ${T('Revancha', 'Rematch')}</button><button class="b" data-act="menu">☰ ${T('Menú', 'Menu')}</button></div>`, 'good');
      g.mp = null; g.hud();
    }

    /* --- pantallas --- */
    let focusEl = null;
    function show(html, kind) {
      ov.innerHTML = '<div class="card ' + (kind || '') + '">' + html + '</div>'; ov.classList.add('on');
      fitCard(); [400, 1500, 3500].forEach((ms) => setTimeout(() => { if (ov.classList.contains('on')) fitCard(); }, ms));   // las barras de otras webs (Google…) llegan tarde
      if (TV) { focusEl = null; const f = ov.querySelector('.pri') || focusables()[0]; setFocus(f); }
    }
    /* que la tarjeta (menú, ayuda, fin de nivel) quepa entera en la pantalla: si es más alta que la ventana, se encoge
       (hasta un 62 %; más pequeña ya no se lee y entonces se desplaza). Así no sale cortada por arriba ni por abajo,
       también con barras de otras webs encima (avisos de Google, banners). */
    function fitCard() {
      const c = ov.querySelector('.card'); if (!c) return;
      c.style.zoom = ''; ov.style.paddingTop = '';
      try { const el = document.elementFromPoint(innerWidth / 2, 3); if (el && !ov.contains(el) && el !== ov) { let e = el; while (e && e !== document.body && getComputedStyle(e).position !== 'fixed') e = e.parentElement; if (e && e !== document.body) { const b = e.getBoundingClientRect().bottom; if (b > 0 && b < innerHeight * 0.3) ov.style.paddingTop = (b + 10) + 'px'; } } } catch (e) { /* nada */ }
      const cs = getComputedStyle(ov), avail = ov.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 4, h = c.offsetHeight;
      if (h > avail && avail > 120) c.style.zoom = String(Math.max(0.62, avail / h));
    }
    addEventListener('resize', () => { if (ov.classList.contains('on')) fitCard(); });
    ov.addEventListener('click', () => setTimeout(() => { if (ov.classList.contains('on')) fitCard(); }, 40));   // al abrir «Cómo se juega» o cambiar de modo
    function hide() { ov.classList.remove('on'); focusEl = null; }
    const toggles = () => `<button class="b sm" data-act="mute">${A.muted ? '🔇' : '🔊'} ${T('Sonido', 'Sound')}</button><button class="b sm" data-act="music">${A.musicOn ? '🎵' : '🚫'} ${T('Música', 'Music')}</button>${PIXOK ? `<button class="b sm" data-act="pixel">${A.pixel ? T('👾 Píxel', '👾 Pixel') : T('😀 Emojis', '😀 Emoji')}</button>` : ''}`;
    // botón 📱/📺: en 'seleccionable', y también cuando el modo TV viene forzado por la URL en un aparato que no es una tele
    const tvForced = () => TV && !(window.arcadeTVDetectado && window.arcadeTVDetectado());
    const modeBtn = () => A.config.modo === 'seleccionable' || (tvForced() && A.config.modo !== 'modotv') ? `<button class="b sm ghost" data-act="tvmode">${TV ? T('📱 Modo móvil', '📱 Mobile mode') : T('📺 Modo TV', '📺 TV mode')}</button>` : '';
    /* ---------- huecos de anuncio (bloques fijos de AdSense; los configura index.php en window.ARCADE_ADS) ----------
       Solo en la web: nunca en los vídeos, capturas, intersticial jugable, demo, TV ni en las apps. */
    let adPanels = 0;
    function adBox(where) {
      const C = window.ARCADE_ADS; if (!C || !C.slots || !C.slots[where] || REC || SHOT || A.playable || TV || A.single || g.demoOn) return '';
      if (where === 'panel' && (adPanels++ % Math.max(1, C.every || 3)) !== 0) return '';
      return `<div class="adbox"><small>${T('Publicidad', 'Advertisement')}</small><ins class="adsbygoogle" style="display:block" data-ad-client="${C.client}" data-ad-slot="${C.slots[where]}" data-ad-format="${where === 'menu' && innerWidth >= 1000 && innerWidth > innerHeight ? 'auto' : 'horizontal'}" data-full-width-responsive="true"></ins></div>`;
    }
    function adFill() { if (!ov.querySelector('.adbox ins:not([data-adsbygoogle-status])')) return; ov.querySelectorAll('.adbox ins:not([data-adsbygoogle-status])').forEach(() => { try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* bloqueador */ } }); }
    function menu() {
      if (A.playable) { start(A.playLevel); return; }   // jugable: nunca el menú, siempre el nivel
      g.state = 'menu'; M.stop(); g.mp = null; g.demoOn = false; g.hud();
      if (TV && !tvdef) {
        show(`<div class="mcol ml"><div class="logo"><div class="halo"></div><span class="mascot">${def.emoji}</span></div><h1 class="ttl">${def.title}</h1></div>
          <div class="mcol mr"><p class="sub">✋ ${T('Este juego necesita pantalla táctil y no se puede jugar con el mando.', 'This game needs a touch screen and can\'t be played with a remote.')}</p>
          <div class="row">${homeLink('b pri', T('Elegir otro juego', 'Choose another game'))}${modeBtn()}${langBtn()}</div></div>`, 'menu');
        return;
      }
      const deco = (def.deco || []).slice(0, 6).map((e, i) => `<span class="deco d${i}">${e}</span>`).join('');
      let lv = '';
      if (hasLevels && g.unlocked > 1) {
        lv = `<div class="lvhead">${T('Elegir nivel', 'Choose level')} <small>(1–${g.unlocked})</small></div>
          <div class="lvpick"><button class="b sm" data-act="lvstep" data-d="-1" aria-label="−">−</button><input type="range" class="lvr" min="1" max="${g.unlocked}" value="${g.unlocked}" aria-label="${T('Nivel', 'Level')}"><button class="b sm" data-act="lvstep" data-d="1" aria-label="+">+</button>
          <button class="b sm lvgo" data-act="play" data-lv="${g.unlocked}">▶ ${LV} ${g.unlocked}</button></div>`;
      }
      const modes = TV && g.mp ? '' : `<div class="modes">${Object.keys(MODES).map((m) => `<button class="b sm mbtn${m === MODE ? ' on' : ''}" data-act="mode" data-m="${m}">${MODES[m][0]} ${EN ? MODES[m][2] : MODES[m][1]}</button>`).join('')}</div>`
        + (CANINF && !(TV && g.mp) ? `<div class="modes lens"><button class="b sm mbtn${infinite ? '' : ' on'}" data-act="len" data-inf="0">🚩 ${def.levels} ${T('niveles', 'levels')}</button><button class="b sm mbtn${infinite ? ' on' : ''}" data-act="len" data-inf="1">♾️ ${T('Infinito', 'Endless')}</button></div>` : '');
      const favBtn = A.single ? '' : `<button class="b sm fav${isFav() ? ' on' : ''}" data-act="fav">${isFav() ? '❤️ ' + T('En favoritos', 'In favourites') : '🤍 ' + T('Añadir a favoritos', 'Add to favourites')}</button>`;
      const seen = A.get('seen_' + def.id, false); A.set('seen_' + def.id, true);
      const playLabel = hasLevels && g.unlocked > 1 ? T('▶ Continuar · ', '▶ Continue · ') + LV + ' ' + g.unlocked : T('▶ Jugar', '▶ Play');
      const players = TV ? `<div class="lvhead">${T('Jugadores (por turnos)', 'Players (taking turns)')}</div><div class="players">${[1, 2, 3, 4].slice(0, MAXP).map((n) => `<button class="b sm pbtn${n === nPlayers ? ' on' : ''}" data-act="players" data-n="${n}">${n === 1 ? '👤' : AV.slice(0, n).map((a) => a.e).join('')} ${n}</button>`).join('')}</div>` : '';
      const help = TV ? `<div class="tvhelp">🎮 ${def.tvHelp || T('Cruceta para moverte · OK para la acción', 'D-pad to move · OK for the action')}</div><details class="howto"><summary>📖 ${T('Reglas', 'Rules')}</summary><div class="help">${def.help}</div></details>`
        : `<details class="howto"${seen ? '' : ' open'}><summary>📖 ${T('Cómo se juega', 'How to play')}</summary><div class="help">${def.help}</div></details>`;
      show(`<div class="mcol ml"><div class="logo"><div class="halo"></div>${deco}<span class="mascot">${def.emoji}</span></div>
        <h1 class="ttl">${def.title}</h1>
        ${def.tag ? `<div class="tag">${def.tag}</div>` : ''}
        <p class="origin">${T('Mecánica de', 'Based on')} ${def.origin}</p>${help}</div>
        <div class="mcol mr">${modes}<div class="bests"><span>🏆 ${g.best}</span>${hasLevels ? `<span>${infinite ? '♾️' : '🚩'} ${LV} ${g.unlocked}${infinite ? '' : '/' + def.levels}</span>` : `<span>♾️ ${T('Récord', 'High score')}</span>`}</div>
        <button class="b pri wide" data-act="play" data-lv="${hasLevels ? g.unlocked : 1}">${playLabel}</button>
        <button class="b wide" data-act="demo">👀 ${T('Ver demo', 'Watch demo')}</button>
        ${players}${lv}
        <div class="row">${toggles()}${favBtn}</div>
        <div class="row">${homeLink('b sm ghost', T('Todos los juegos', 'All games'))}${modeBtn()}${langBtn()}</div></div>${adBox('menu')}`, 'menu');
      adFill();
      const r = ov.querySelector('.lvr');
      if (r) r.addEventListener('input', () => { const go = ov.querySelector('.lvgo'); go.dataset.lv = r.value; go.textContent = '▶ ' + LV + ' ' + r.value; });
    }
    function pause() {
      if (g.state !== 'play') return;
      g.state = 'pause'; M.stop();
      const acts = (TV && tvdef && tvdef.actions) ? tvdef.actions.map((a, i) => `<button class="b" data-act="gact" data-i="${i}">${a.label}</button>`).join('') : '';
      show(`<div class="big">⏸️</div><h2>${T('Pausa', 'Paused')}</h2>
        <button class="b pri wide" data-act="resume">▶ ${T('Continuar', 'Resume')}</button>
        ${acts ? `<div class="row">${acts}</div>` : ''}
        ${A.single || A.playable ? '' : `<div class="row"><button class="b sm fav${isFav() ? ' on' : ''}" data-act="fav">${isFav() ? '❤️ ' + T('En favoritos', 'In favourites') : '🤍 ' + T('Añadir a favoritos', 'Add to favourites')}</button></div>`}
        <div class="row">${g.mp ? '' : `<button class="b" data-act="restart">🔄 ${T('Reiniciar', 'Restart')}</button>`}${A.playable ? '' : `<button class="b" data-act="menu">☰ ${g.mp ? T('Abandonar partida', 'Quit match') : T('Menú', 'Menu')}</button>`}</div>
        <div class="row">${toggles()}</div>
        ${TV ? `<div class="tvhelp">🎮 ${def.tvHelp || ''}</div>` : `<details class="howto"><summary>📖 ${T('Cómo se juega', 'How to play')}</summary><div class="help">${def.help}</div></details>`}`);
    }
    function resume() { g.state = 'play'; hide(); M.start(); }
    function begin() {
      g.parts = []; g.floats = []; g.rings = []; g.banner = null; g.pointers.clear(); g.lt = 0;
      TVC.x = null; TVC.armed = null;
      g.s = {}; def.setup(g); def.layout && def.layout(g);
      g.state = 'play'; hide(); g.hud(); g.iris = 0.001; g.lvLives = g.lives; g.fc.t = 0; g.mood('happy', 1);
      M.rate = 1 + Math.min(g.level - 1, 20) * 0.012; M.start();
      if (g.mp) g.message(P().e + ' ' + P().name, 1.3, hasLevels ? LV + ' ' + g.level : '');
      else if (hasLevels) g.message(LV + ' ' + g.level, 1.3); else g.message('¡Vamos!', 1);
      A.sfx.whoosh();
    }
    function start(level) {
      if (nPlayers > 1) { mpStart(level); return; }
      g.demoOn = false;
      g.mp = null; g.level = level || 1; g.score = 0; g.lives = def.lives ?? 3; g.t = 0; STAT.p++; begin(); if (def.onStart) def.onStart(g);
    }
    /* --- demo: partida automática con un dedo virtual ---
       Cada juego puede definir demo(g) → paso | [pasos] | null. Pasos:
         { tap: [x, y] }   { drag: [[x, y], …], dur }   { swipe: [x, y, 'left'|'right'|'up'|'down'], len }
         { hold: [x, y], dur }   { key: 'ArrowLeft'|' ', dur }   { wait: s }   y en cualquiera say: 'texto'
       Si no lo define, se usa una demo genérica según sus controles. */
    const SHOT = /[?&]shot=1/.test(location.search);   // herramientas/arcade.php capturas
    /* grabación de vídeo (herramientas/grabador: programa C#): con ?rec=1 o el user agent «ArcadeRecorder» el juego no corre solo;
       el grabador lo avanza fotograma a fotograma con window.arcadeRec.step() y saca una captura de cada uno */
    const REC = !SHOT && (/[?&]rec=1/.test(location.search) || /ArcadeRecorder/.test(navigator.userAgent));
    const DM = { q: [], cur: null, fx: 0, fy: 0, press: 0, say: null, sayT: 0, t: 0, p: null };
    /* demo guiada: primero un texto corto (de la ayuda del juego o del paso de la demo) y «Ver ▶»; la partida se congela
       mientras se lee y luego se juega despacio. «▶▶ Auto» la deja seguir sola y más rápida hasta el final.
       Los juegos con su propia demo guiada (def.demoTap, p. ej. los solitarios) pintan y gestionan sus textos. */
    const CUSTOM = !!def.demoTap;
    Object.defineProperty(g, 'demoAuto', { get() { return DM.auto; }, set(v) { DM.auto = !!v; if (v) DM.pause = null; } });
    function helpSentences() {
      const txt = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      const out = [];
      if (TV && def.tvHelp) out.push(txt(def.tvHelp));
      for (const x of txt(def.help).split(/(?<=[.!?])\s+/)) { if (!x || /[↩💡📖⭐]|nivel|level|estrella|star|record|récord/i.test(x) || x.length > 170) continue; out.push(x); if (out.length >= 4) break; }
      return out;
    }
    function startDemo() {
      g.mp = null; g.level = 1; g.score = 0; g.lives = def.lives ?? 3; g.t = 0; g.demoOn = true;
      Object.assign(DM, { end: false, said: false, q: [], cur: null, fx: g.W / 2, fy: g.bot - 40, press: 0, say: null, sayT: 0, t: 0, p: null, auto: SHOT || REC, pause: null, chunkT: 0, lastPause: null, btns: null });
      if (!SHOT && !REC && !CUSTOM) { DM.sent = helpSentences(); DM.si = 1; DM.pause = { text: DM.sent[0] || T('Mira cómo se juega.', 'Watch how to play.') }; }
      begin(); if (def.onStart) def.onStart(g);
    }
    function endDemo() { if (!g.demoOn) return; g.demoOn = false; if (DM.p) { g.pointers.delete(DM.p.id); DM.p = null; } menu(); }
    g.demoSay = (txt, t = 2.6) => { DM.say = A.L(String(txt)); DM.sayT = t; };
    function genericDemo() {
      const first = !DM.said; DM.said = true;
      const plainHelp = String(def.help || '').replace(/<[^>]+>/g, '').split(/(?<=[.!?])\s/)[0];
      if (padOn && def.key && !(rdef && rdef.targets)) {
        const k = A.pick(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', ' ']);
        return { key: k, dur: A.pick([0.08, 0.15, 0.4, 0.7]), after: A.rand(0.05, 0.35), say: first ? (def.tvHelp || plainHelp) : null };
      }
      if (first) g.demoSay(plainHelp, 4);
      const ts = tvTargets() || (rdef && rdef.targets ? rdef.targets(g) : null);
      if (ts && ts.length) {
        const a = A.pick(ts), c = tc(a), mode = (rdef && rdef.mode) || 'tap';
        if (mode === 'swipe') return { swipe: [c.x, c.y, A.pick(['left', 'right', 'up', 'down'])] };
        if (mode === 'drag') { const b = A.pick(ts), d = tc(b); return { drag: [[c.x, c.y], [d.x, d.y]], dur: 0.6 }; }
        return { tap: [c.x, c.y] };
      }
      const cx = g.W / 2, cy = (g.top + g.bot) / 2, r = Math.min(g.W, g.bot - g.top) * 0.3;
      const k = Math.random();
      if (k < 0.35) return { tap: [cx + A.rand(-r, r), cy + A.rand(-r, r)] };
      if (k < 0.6) return { swipe: [cx + A.rand(-r, r) * 0.5, cy + A.rand(-r, r) * 0.5, A.pick(['left', 'right', 'up', 'down'])] };
      if (k < 0.8) return { drag: [[cx + A.rand(-r, r), cy + A.rand(-r, r)], [cx + A.rand(-r, r), cy + A.rand(-r, r)], [cx + A.rand(-r, r), cy + A.rand(-r, r)]], dur: 1 };
      return { hold: [cx + A.rand(-r, r), cy + A.rand(-r, r)], dur: A.rand(0.3, 1) };
    }
    const dPtr = (x, y) => ({ id: -9, x, y, sx: x, sy: y, t0: performance.now(), type: 'demo' });
    function dDown(x, y) { const p = dPtr(x, y); DM.p = p; g.pointers.set(p.id, p); g.tapFx = { x, y, t: 0.25 }; if (def.down) def.down(g, p); DM.press = 1; }
    function dMove(x, y) { const p = DM.p; if (!p) return; p.x = x; p.y = y; if (def.move && g.state === 'play') def.move(g, p); }
    function dUp(tapOK) {
      const p = DM.p; if (!p) return; DM.p = null; g.pointers.delete(p.id); DM.press = 0;
      if (g.state !== 'play') return;
      if (def.up) def.up(g, p);
      const dx = p.x - p.sx, dy = p.y - p.sy, d = Math.hypot(dx, dy), dt = performance.now() - p.t0;
      if (d < 16 && (dt < 400 || tapOK)) { if (def.tap && g.state === 'play') def.tap(g, p); }
      else if (d > 28 && dt < 700 && def.swipe) { const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); g.swipeFx = { x0: p.sx, y0: p.sy, x1: p.x, y1: p.y, t: 0.2 }; def.swipe(g, dir, p); }
    }
    function padFlash(k) { const b = pad.querySelector(`[data-k="${k === ' ' ? 'OK' : k}"]`); if (b) { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 160); } }
    function demoNext() {
      let st = def.demo ? def.demo(g) : genericDemo();
      if (st === undefined) st = genericDemo();
      if (!st) st = { wait: 0.25 };
      DM.q = Array.isArray(st) ? st.slice() : [st];
    }
    function updDemo(dt) {
      if (g.state !== 'play') return;
      if (DM.pause) return;   // leyendo el texto: todo quieto
      const manual = !DM.auto && !CUSTOM;
      if (manual) { DM.chunkT += dt; dt *= 0.6; }   // guiada: el dedo va más despacio
      DM.press = Math.max(0, DM.press - (DM.p ? 0 : dt * 4)); if (DM.sayT > 0) DM.sayT -= dt;
      DM.t += dt; if (!REC && !DM.end && DM.t > (def.demoTime || 60)) { DM.end = true; if (DM.p) dUp(false); g.message(T('Fin de la demo', 'End of demo'), 1.2); setTimeout(() => endDemo(), 1300); }
      if (DM.end) return;
      if (manual && !DM.cur && DM.chunkT > 5.5) {   // cada pocos segundos, la siguiente regla de la ayuda
        DM.chunkT = 0; const nx = DM.sent && DM.sent[DM.si];
        if (nx) { DM.si++; DM.pause = { text: nx }; return; }
        DM.auto = true; g.demoSay(T('▶▶ Ahora sigue sola', '▶▶ Now it plays by itself'), 2.5);
      }
      if (!DM.cur) { if (!DM.q.length) demoNext(); DM.cur = DM.q.shift(); if (!DM.cur) return; const c = DM.cur; c.ph = 'go'; c.t = 0;
        if (c.say) { const s2 = A.L(String(c.say)); if (manual && s2 !== DM.lastPause && DM.chunkT > 2) { DM.lastPause = s2; DM.pause = { text: s2 }; DM.chunkT = 0; } else g.demoSay(c.say); }
        if (c.swipe) { const [x, y, dir] = c.swipe, L = c.len || 90, D = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir]; c.drag = [[x, y], [x + D[0] * L, y + D[1] * L]]; c.dur = c.dur || 0.16; }
        c.at = c.tap || c.hold || (c.drag && c.drag[0]) || null; }
      const c = DM.cur; c.t += dt;
      if (c.ph === 'go') {
        if (c.until) { if (c.until()) DM.cur = null; return; }   // paso que espera (p. ej. al botón «Siguiente» de una demo guiada)
        if (c.at) { const [tx, ty] = c.at, dx = tx - DM.fx, dy = ty - DM.fy, d = Math.hypot(dx, dy), sp = Math.max(500, d * 4) * dt;
          if (d > sp) { DM.fx += dx / d * sp; DM.fy += dy / d * sp; return; } DM.fx = tx; DM.fy = ty; }
        c.ph = 'act'; c.t = 0;
        if (c.tap) { dDown(c.tap[0], c.tap[1]); dUp(true); c.ph = 'rest'; c.rest = c.after ?? 0.45; DM.press = 1; return; }
        if (c.hold || c.drag) { dDown(c.at[0], c.at[1]); return; }
        if (c.key) { padFlash(c.key); if (def.key) def.key(g, c.key, true); return; }
        c.ph = 'rest'; c.rest = c.wait ?? 0.3; return;
      }
      if (c.ph === 'act') {
        if (c.hold) { if (c.t >= (c.dur || 0.6)) { dUp(false); c.ph = 'rest'; c.rest = c.after ?? 0.35; } return; }
        if (c.drag) { const pts = c.drag, k = Math.min(1, c.t / (c.dur || 0.5)), segs = pts.length - 1, f = k * segs, i = Math.min(segs - 1, Math.floor(f)), u = f - i;
          DM.fx = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u; DM.fy = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u; dMove(DM.fx, DM.fy);
          if (k >= 1) { dUp(false); c.ph = 'rest'; c.rest = c.after ?? 0.4; } return; }
        if (c.key) { if (c.t >= (c.dur || 0.12)) { if (def.key && g.state === 'play') def.key(g, c.key, false); c.ph = 'rest'; c.rest = c.after ?? 0.25; } return; }
      }
      if (c.ph === 'rest' && c.t >= c.rest) DM.cur = null;
    }
    function wrapLines(text, maxW, size) { ctx.font = '700 ' + size + 'px ' + A.FONT; const ws = String(text).split(' '), L = []; let cur = ''; for (const w of ws) { const t2 = cur ? cur + ' ' + w : w; if (ctx.measureText(t2).width > maxW && cur) { L.push(cur); cur = w; } else cur = t2; } if (cur) L.push(cur); return L; }
    function drawPause() {
      const bw = Math.min(g.W - 24, 470), size = g.W < 420 ? 15 : 17, lines = wrapLines(DM.pause.text, bw - 32, size), bh = 40 + lines.length * size * 1.35 + 56;
      const x = (g.W - bw) / 2, y = Math.max(g.top + 8, g.bot - bh - 18);
      ctx.fillStyle = 'rgba(10,8,30,.45)'; ctx.fillRect(0, 0, g.W, g.H);
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 18; ctx.fillStyle = '#fffdf5'; A.rr(ctx, x, y, bw, bh, 16); ctx.fill(); ctx.restore();
      A.txt(ctx, '👀 ' + T('DEMO · así se juega', 'DEMO · how to play'), x + 16, y + 18, 12, '#e8590c', 'left', 900);
      lines.forEach((ln, n) => A.txt(ctx, ln, x + 16, y + 40 + n * size * 1.35 + size * 0.2, size, '#212529', 'left', 700));
      const by = y + bh - 46, bwid = Math.min(130, (bw - 40) / 3);
      DM.btns = { exit: { x: x + 10, y: by, w: bwid * 0.75, h: 36 }, auto: { x: x + bw / 2 - bwid / 2 + 8, y: by, w: bwid, h: 36 }, go: { x: x + bw - bwid - 12, y: by, w: bwid, h: 36 } };
      const B = DM.btns;
      A.txt(ctx, T('Salir', 'Exit'), B.exit.x + B.exit.w / 2, B.exit.y + 18, 14, '#868e96', 'center', 800);
      ctx.strokeStyle = '#ced4da'; ctx.lineWidth = 2; A.rr(ctx, B.auto.x, B.auto.y, B.auto.w, B.auto.h, 18); ctx.stroke(); A.txt(ctx, '▶▶ ' + T('Auto', 'Auto'), B.auto.x + B.auto.w / 2, B.auto.y + 18, 14, '#495057', 'center', 900);
      ctx.fillStyle = '#ffd43b'; A.rr(ctx, B.go.x, B.go.y, B.go.w, B.go.h, 18); ctx.fill(); A.txt(ctx, T('Ver ▶', 'Show me ▶'), B.go.x + B.go.w / 2, B.go.y + 18, 15, '#2a2100', 'center', 900);
    }
    function demoPauseAct(a) { if (a === 'exit') return endDemo(); if (a === 'auto') { DM.auto = true; DM.pause = null; g.demoSay(T('▶▶ Automática · toca para salir', '▶▶ Auto · tap to exit'), 2.5); return; } DM.pause = null; DM.chunkT = 0; }
    function demoPauseTap(px, py) { const B = DM.btns, inR = (r) => r && px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h; demoPauseAct(inR(B && B.exit) ? 'exit' : inR(B && B.auto) ? 'auto' : 'go'); }
    function drawDemo() {
      if (SHOT) return;   // captura para la web: sin dedo ni rótulos
      if (DM.pause && !CUSTOM) return drawPause();
      const sz = 46, pr = DM.press;
      if (def.demoQuiet && def.demoQuiet(g) === 'all') return;   // pausa de una demo guiada: ni dedo ni rótulos
      if (pr > 0) { ctx.globalAlpha = 0.5 * pr; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(DM.fx, DM.fy, 14 + (1 - pr) * 18, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      A.emoji(ctx, '👆', DM.fx + 4, DM.fy + sz * 0.42, sz * (1 - pr * 0.12), { rot: -0.15 });
      if (def.demoQuiet && def.demoQuiet(g)) return;   // el juego pone sus propios textos
      if (REC) { if (!(DM.say && DM.sayT > 0)) return; }   // vídeo: sin «DEMO» ni rótulo fijo, solo los textos de la demo
      const y = g.top + 4, bw = 86, blink = 0.75 + 0.25 * Math.sin(g.rt * 4);
      if (!REC) {
      ctx.globalAlpha = blink; ctx.fillStyle = 'rgba(0,0,0,.6)'; A.rr(ctx, g.W - bw - 8, y, bw, 24, 12); ctx.fill();
      A.txt(ctx, '👀 DEMO', g.W - 8 - bw / 2, y + 12, 13, '#ffd43b', 'center', 900); ctx.globalAlpha = 1;
      }
      const say = DM.say && DM.sayT > 0 ? DM.say : DM.auto ? T('▶▶ Automática · toca para salir', '▶▶ Auto · tap to exit') : T('Mirando… (⏸ para salir)', 'Watching… (⏸ to exit)'), a = DM.say && DM.sayT > 0 ? Math.min(1, DM.sayT * 3) : 0.75;
      ctx.globalAlpha = a; ctx.font = '800 15px ' + A.FONT; const w = Math.min(g.W - 24, ctx.measureText(say).width + 30), yy = g.bot - 54;
      ctx.fillStyle = 'rgba(0,0,0,.72)'; A.rr(ctx, g.W / 2 - w / 2, yy, w, 34, 17); ctx.fill(); A.txt(ctx, say, g.W / 2, yy + 17, 15, '#fff', 'center', 800); ctx.globalAlpha = 1;
    }
    function next() { g.level++; begin(); }
    g.restart = () => start(hasLevels ? g.level : 1);

    ov.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      actx(); A.sfx.tick();
      const act = b.dataset.act;
      if (act === 'play') start(+b.dataset.lv || 1);
      else if (act === 'resume') resume();
      else if (act === 'restart') g.restart();
      else if (act === 'menu') menu();
      else if (act === 'next') next();
      else if (act === 'turn') loadPlayer();
      else if (act === 'demo') startDemo();
      else if (act === 'mode') { MODE = b.dataset.m; A.set('mode_' + def.id, MODE); A.set('mode', MODE); g.best = A.get(KEY('best'), 0); g.unlocked = unlockedOf(); menu(); }
      else if (act === 'len') { infinite = b.dataset.inf === '1'; A.set('inf_' + def.id, infinite); A.set('inf', infinite); g.best = A.get(KEY('best'), 0); g.unlocked = unlockedOf(); menu(); }
      else if (act === 'lvstep') { const r = ov.querySelector('.lvr'); if (r) { r.value = Math.max(1, Math.min(+r.max, +r.value + +b.dataset.d)); r.dispatchEvent(new Event('input')); } }
      else if (act === 'fav') {
        const on = !isFav(), l = favs().filter((x) => x !== def.id); if (on) l.unshift(def.id);
        try { localStorage.setItem(FAVK, JSON.stringify(l)); } catch (_) {}
        b.classList.toggle('on', on); b.textContent = on ? '❤️ ' + T('En favoritos', 'In favourites') : '🤍 ' + T('Añadir a favoritos', 'Add to favourites');
        if (on) { A.sfx.coin && A.sfx.coin(); }
        if (SITE && SITE.fav) { const body = JSON.stringify({ g: SITE.id || def.id, on: on ? 1 : 0, u: statUid() }); try { fetch(SITE.fav, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {}); } catch (_) {} }
      }
      else if (act === 'nextturn') nextTurn();
      else if (act === 'gact') { const a = tvdef.actions[+b.dataset.i]; resume(); a.run(g); }
      else if (act === 'players') { nPlayers = +b.dataset.n; A.set('players', nPlayers); ov.querySelectorAll('.pbtn').forEach((x) => x.classList.toggle('on', x === b)); }
      else if (act === 'tvmode') {
        if (A.config.modo === 'seleccionable' && window.arcadeElegirTV) arcadeElegirTV(!TV);
        let qs = ''; try { const u = new URLSearchParams(location.search); u.delete('tv'); if (A.config.modo !== 'seleccionable' && !TV) u.set('tv', '1'); qs = u.toString(); } catch (_) {}
        location.href = location.pathname + (qs ? '?' + qs : '');
      }
      else if (act === 'mute') { A.muted = !A.muted; A.set('muted', A.muted); b.innerHTML = (A.muted ? '🔇' : '🔊') + ' ' + T('Sonido', 'Sound'); }
      else if (act === 'pixel') { A.setPixel(!A.pixel); b.innerHTML = A.pixel ? T('👾 Píxel', '👾 Pixel') : T('😀 Emojis', '😀 Emoji'); if (def.pixelChange) def.pixelChange(g, A.pixel); }
      else if (act === 'music') { A.musicOn = !A.musicOn; A.set('music', A.musicOn); b.innerHTML = (A.musicOn ? '🎵' : '🚫') + ' ' + T('Música', 'Music'); }
      else if (act === 'lang') { const nl = EN ? 'es' : 'en'; if (window.arcadeElegirIdioma) arcadeElegirIdioma(nl); if (SITE) { location.href = SITE.play + location.search.replace(/([?&])lang=[a-z]+&?/, '$1').replace(/[?&]$/, ''); return; } try { const u = new URLSearchParams(location.search); u.set('lang', nl); location.search = '?' + u.toString(); } catch (_) { location.reload(); } }
    });
    $('hP').addEventListener('click', () => { actx(); if (g.demoOn) { endDemo(); return; } if (g.state === 'play') pause(); else if (g.state === 'pause') resume(); });

    /* --- tamaño --- */
    let vign = null, scanPat = null;
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5); A.dpr = dpr;
      const w = window.innerWidth, h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      g.W = w; g.H = h;
      g.top = Math.round(hud.getBoundingClientRect().bottom + 6);
      g.bot = h - (probe.offsetHeight || 0) - (TV ? Math.round(h * 0.03) : 0) - (padOn && h > 520 ? pad.offsetHeight : 0);
      vign = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
      vign.addColorStop(0, 'rgba(0,0,0,0)'); vign.addColorStop(1, 'rgba(0,0,0,0.38)');
      initAmbient();
      if (def.layout && g.s) def.layout(g);
    }
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', () => setTimeout(resize, 200));

    /* --- entrada táctil --- */
    canvas.addEventListener('pointerdown', (e) => {
      actx(); e.preventDefault();
      if (g.demoOn) {
        if (!CUSTOM && g.state === 'play' && !SHOT) { if (DM.pause) { demoPauseTap(e.clientX, e.clientY); return; } if (!DM.auto) return; }
        if (def.demoTap && g.state === 'play' && def.demoTap(g, e.clientX, e.clientY)) return; endDemo(); return;
      }   // demoTap: demos guiadas con botones
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      const p = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t0: performance.now(), type: e.pointerType };
      g.pointers.set(e.pointerId, p);
      if (g.state === 'play') { g.tapFx = { x: p.x, y: p.y, t: 0.25 }; if (def.down) def.down(g, p); }
    }, { passive: false });
    canvas.addEventListener('pointermove', (e) => {
      const p = g.pointers.get(e.pointerId);
      if (!p) { if (g.state === 'play' && def.hover && !TV) def.hover(g, e.clientX, e.clientY); return; }
      p.x = e.clientX; p.y = e.clientY;
      if (g.state === 'play' && def.move) def.move(g, p);
    });
    function end(e) {
      const p = g.pointers.get(e.pointerId); if (!p) return;
      p.x = e.clientX; p.y = e.clientY; g.pointers.delete(e.pointerId);
      if (g.state !== 'play') return;
      if (def.up) def.up(g, p);
      const dx = p.x - p.sx, dy = p.y - p.sy, d = Math.hypot(dx, dy), dt = performance.now() - p.t0;
      if (d < 16 && dt < 400) { if (def.tap) def.tap(g, p); }
      else if (d > 28 && dt < 700 && def.swipe) {
        const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        g.swipeFx = { x0: p.sx, y0: p.sy, x1: p.x, y1: p.y, t: 0.2 };
        def.swipe(g, dir, p);
      }
    }
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('gesturestart', (e) => e.preventDefault());

    /* --- mando de TV: navegación en menús --- */
    function focusables() { return [...ov.querySelectorAll('[data-act]:not([disabled]), a[href], summary')].filter((e) => e.offsetParent !== null); }
    function setFocus(e) {
      if (focusEl) focusEl.classList.remove('tvf');
      focusEl = e || null;
      if (focusEl) { focusEl.classList.add('tvf'); try { focusEl.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (_) {} }
    }
    const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    function bestInDir(items, from, dir, rectOf) {
      const [dx, dy] = DIRV[dir], cx = from.x, cy = from.y;
      let best = null, bs = 1e18;
      for (const it of items) {
        const r = rectOf(it); const tx = r.x - cx, ty = r.y - cy;
        const along = tx * dx + ty * dy; if (along < 6) continue;
        const ortho = Math.abs(tx * dy - ty * dx);
        const sc = along + ortho * 2.2;
        if (sc < bs) { bs = sc; best = it; }
      }
      return best;
    }
    const center = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    function navFocus(dir) {
      const els = focusables(); if (!els.length) return;
      if (!focusEl || !els.includes(focusEl)) { setFocus(ov.querySelector('.pri') || els[0]); return; }
      const nb = bestInDir(els.filter((e) => e !== focusEl), center(focusEl), dir, center);
      if (nb) { setFocus(nb); A.sfx.tick(); }
    }

    /* --- mando de TV: cursor de casillas dentro del juego --- */
    const TVC = { x: null, y: null, armed: null, last: 0 };
    const tvTargets = () => (tvdef && tvdef.targets ? tvdef.targets(g) || [] : null);
    const tc = (t) => ({ x: t.x + t.w / 2, y: t.y + t.h / 2 });
    function curTarget(ts) {
      if (!ts || !ts.length) return null;
      if (TVC.x == null) { const t0 = tvdef.start ? tvdef.start(g, ts) : ts[Math.floor(ts.length / 2)]; const c = tc(t0); TVC.x = c.x; TVC.y = c.y; }
      let best = null, bd = 1e18;
      for (const t of ts) { const c = tc(t), d = (c.x - TVC.x) ** 2 + (c.y - TVC.y) ** 2; if (d < bd) { bd = d; best = t; } }
      return best;
    }
    function tvMove(dir) {
      const ts = tvTargets(), cur = curTarget(ts); if (!cur) return;
      const nb = bestInDir(ts.filter((t) => t !== cur), tc(cur), dir, tc);
      if (nb) { const c = tc(nb); TVC.x = c.x; TVC.y = c.y; A.sfx.tick(); if (def.hover) def.hover(g, c.x, c.y); }
    }
    const synth = (x, y) => ({ id: -7, x, y, sx: x, sy: y, t0: performance.now(), type: 'tv' });
    function tvTap(t) {
      const c = tc(t), p = synth(c.x, c.y);
      g.pointers.set(p.id, p); g.tapFx = { x: c.x, y: c.y, t: 0.25 };
      if (def.down) def.down(g, p);
      g.pointers.delete(p.id);
      if (g.state !== 'play') return;
      if (def.up) def.up(g, p);
      if (g.state === 'play' && def.tap) def.tap(g, p);
    }
    function tvDrag(a, b) {
      const c0 = tc(a), c1 = tc(b), p = synth(c0.x, c0.y);
      g.pointers.set(p.id, p); if (def.down) def.down(g, p);
      p.x = c1.x; p.y = c1.y; if (def.move) def.move(g, p);
      g.pointers.delete(p.id); if (def.up) def.up(g, p);
      g.swipeFx = { x0: c0.x, y0: c0.y, x1: c1.x, y1: c1.y, t: 0.25 };
    }
    function tvSwipe(a, dir) {
      const [dx, dy] = DIRV[dir], c0 = tc(a), p = synth(c0.x, c0.y);
      g.pointers.set(p.id, p); if (def.down) def.down(g, p);
      p.x = c0.x + dx * a.w; p.y = c0.y + dy * a.h; if (def.move) def.move(g, p);
      g.pointers.delete(p.id); if (def.up) def.up(g, p);
      g.swipeFx = { x0: c0.x, y0: c0.y, x1: p.x, y1: p.y, t: 0.25 };
      if (def.swipe) def.swipe(g, dir, p);
      if (tvdef.follow !== false) { TVC.x = p.x; TVC.y = p.y; }
    }
    function tvOK() {
      const ts = tvTargets(), t = curTarget(ts); if (!t) return;
      const mode = tvdef.mode || 'tap';
      if (TVC.armed) {
        const a = TVC.armed; TVC.armed = null;
        if (mode === 'drag') { if (Math.abs(a.x - t.x) < 1 && Math.abs(a.y - t.y) < 1) tvTap(t); else tvDrag(a, t); }
        else A.sfx.tick();
        return;
      }
      if (t.instant || mode === 'tap' || (tvdef.canArm && !tvdef.canArm(g, t))) { tvTap(t); return; }
      TVC.armed = { x: t.x, y: t.y, w: t.w, h: t.h }; A.sfx.move();
    }
    function drawCursor() {
      const ts = tvTargets(), t = curTarget(ts); if (!t) return;
      const pu = 0.5 + 0.5 * Math.sin(g.rt * 7);
      if (TVC.armed) {
        const a = TVC.armed;
        ctx.save(); ctx.setLineDash([6, 5]); ctx.lineDashOffset = -g.rt * 30; ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 4;
        A.rr(ctx, a.x + 1, a.y + 1, a.w - 2, a.h - 2, Math.min(12, a.w * 0.2)); ctx.stroke(); ctx.restore();
        A.emoji(ctx, '✋', a.x + a.w - 4, a.y + 4, Math.max(18, Math.min(30, a.w * 0.5)));
        if (tvdef.mode === 'swipe') { const c = tc(a); A.txt(ctx, '◀ ▲ ▼ ▶', c.x, a.y - 12, 13, '#ffd43b', 'center', 900, 'rgba(0,0,0,.6)'); }
      }
      ctx.save();
      ctx.shadowColor = accent; ctx.shadowBlur = 14 + pu * 10;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 + pu * 1.5;
      A.rr(ctx, t.x - 2, t.y - 2, t.w + 4, t.h + 4, Math.min(12, t.w * 0.22)); ctx.stroke();
      ctx.shadowBlur = 0; ctx.strokeStyle = accent; ctx.lineWidth = 2;
      A.rr(ctx, t.x + 2, t.y + 2, t.w - 4, t.h - 4, Math.min(10, t.w * 0.18)); ctx.stroke();
      ctx.restore();
    }

    /* --- teclado y mando --- */
    function keyName(e) {
      const k = e.key, c = e.keyCode, raw = !k || k === 'Unidentified';
      if (k === 'ArrowUp' || c === 38 || (raw && c === 19)) return 'ArrowUp';
      if (k === 'ArrowDown' || c === 40 || (raw && c === 20)) return 'ArrowDown';
      if (k === 'ArrowLeft' || c === 37 || (raw && c === 21)) return 'ArrowLeft';
      if (k === 'ArrowRight' || c === 39 || (raw && c === 22)) return 'ArrowRight';
      if (k === 'Enter' || k === 'Select' || c === 13 || (raw && (c === 23 || c === 66))) return 'OK';
      if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || k === 'BrowserBack' || c === 27 || c === 10009 || c === 461 || (raw && (c === 4 || c === 8))) return 'BACK';
      if (k === 'MediaPlayPause' || k === 'MediaPlay' || k === 'MediaPause' || c === 179 || c === 415 || (raw && c === 85)) return 'PLAY';
      if (k === 'MediaRewind' || c === 227 || c === 412 || (raw && c === 89)) return 'REW';
      if (k === 'MediaFastForward' || c === 228 || c === 417 || (raw && c === 90)) return 'FF';
      return k;
    }
    let lastBack = 0;
    function onBack() {
      const now = performance.now(); if (now - lastBack < 300) return; lastBack = now;
      if (g.state === 'play') pause();
      else if (g.state === 'pause') resume();
      else if (g.state === 'menu' && !A.single) location.href = HOMEQ();
      else if (g.state === 'win' || g.state === 'over' || g.state === 'final') menu();
    }
    if (TV) {
      try { history.pushState({ arc: 1 }, ''); window.addEventListener('popstate', () => { onBack(); if (g.state !== 'leaving') history.pushState({ arc: 1 }, ''); }); } catch (_) {}
    }
    const held = new Set();
    window.addEventListener('keydown', (e) => {
      if (g.demoOn && g.state === 'play') { e.preventDefault(); const kn = keyName(e);
        if (!CUSTOM && !SHOT) { if (DM.pause) { demoPauseAct(kn === 'BACK' || kn === 'Escape' || kn === 'Backspace' ? 'exit' : kn === 'ArrowRight' ? 'auto' : 'go'); return; } if (!DM.auto && kn !== 'BACK' && kn !== 'Escape' && kn !== 'Backspace') return; }
        if (def.demoKey && def.demoKey(g, kn)) return; endDemo(); return; }
      const k = keyName(e);
      if (TV) {
        const nav = k.startsWith('Arrow') || k === 'OK' || k === 'BACK' || k === ' ';
        if (nav) e.preventDefault();
        actx();
        if (k === 'BACK') { onBack(); return; }
        if (k === 'PLAY') { if (g.state === 'play') pause(); else if (g.state === 'pause') resume(); return; }
        if (ov.classList.contains('on')) {
          if (e.repeat && k === 'OK') return;
          if (k.startsWith('Arrow')) navFocus(k.slice(5).toLowerCase());
          else if (k === 'OK' || k === ' ') { if (focusEl) focusEl.click(); else navFocus('down'); }
          return;
        }
        if (g.state !== 'play') return;
        const ts = tvTargets();
        if (ts) {
          if (k.startsWith('Arrow')) {
            const now = performance.now(); if (e.repeat && now - TVC.last < 110) return; TVC.last = now;
            const dir = k.slice(5).toLowerCase();
            if (TVC.armed && tvdef.mode === 'swipe') { const a = TVC.armed; TVC.armed = null; tvSwipe(a, dir); }
            else tvMove(dir);
            return;
          }
          if (k === 'OK' || k === ' ') { if (!e.repeat) tvOK(); return; }
        }
        if (e.repeat) return;
        const gk = k === 'OK' ? ' ' : k === 'REW' ? 'r' : k === 'FF' ? 'f' : k;
        held.add(gk);
        if (def.key) def.key(g, gk, true);
        return;
      }
      if (e.repeat) return;
      if (e.key === 'Escape' || e.key === 'p') { if (g.state === 'play') pause(); else if (g.state === 'pause') resume(); return; }
      if (g.state === 'play' && padOn && tvTargets() && (e.key.startsWith('Arrow') || e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); padKey(e.key === ' ' || e.key === 'Enter' ? 'OK' : e.key, true); return; }
      if (g.state === 'play' && def.key) { def.key(g, e.key, true); if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault(); }
    });
    window.addEventListener('keyup', (e) => {
      if (TV) {
        const k = keyName(e), gk = k === 'OK' ? ' ' : k === 'REW' ? 'r' : k === 'FF' ? 'f' : k;
        if (held.has(gk)) { held.delete(gk); if (g.state === 'play' && def.key) def.key(g, gk, false); }
        return;
      }
      if (g.state === 'play' && def.key) def.key(g, e.key, false);
    });
    /* --- pad virtual (táctil): cruceta + OK en pantalla, opcional ---
       En juegos con cursor (tv.targets) mueve el cursor como el mando de la tele; si no, envía flechas y espacio a key(). */
    const padOK = !TV && !!rdef && (!!rdef.targets || !!def.key) && def.pad !== false;
    let padOn = padOK && A.get('pad', !A.playable);   // por defecto visible si el juego puede usarla (en el intersticial jugable, oculta: quita sitio)
    const pad = el('div', 'vpad', '<div class="dpad">' + ['up', 'left', 'right', 'down'].map((d) => `<button data-k="Arrow${d[0].toUpperCase() + d.slice(1)}" class="${d}" aria-label="${d}">${{ up: '▲', down: '▼', left: '◀', right: '▶' }[d]}</button>`).join('') + '</div><button class="ok" data-k="OK" aria-label="OK">●</button>');
    document.body.appendChild(pad);
    function padKey(k, down) {
      if (g.state !== 'play') return;
      const ts = tvTargets();
      if (ts) {
        if (!down) return;
        if (k.startsWith('Arrow')) { const dir = k.slice(5).toLowerCase(); if (TVC.armed && tvdef.mode === 'swipe') { const a = TVC.armed; TVC.armed = null; tvSwipe(a, dir); } else tvMove(dir); }
        else tvOK();
        return;
      }
      if (def.key) def.key(g, k === 'OK' ? ' ' : k, down);
    }
    const padHeld = new Map();
    pad.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-k]'); if (!b) return; e.preventDefault(); actx();
      try { b.setPointerCapture(e.pointerId); } catch (_) {}
      const k = b.dataset.k; b.classList.add('on'); padKey(k, true); A.buzz(8);
      // repetición al mantener (cursor y menús)
      clearInterval(padHeld.get(e.pointerId)); padHeld.set(e.pointerId, setInterval(() => { if (tvTargets() && k.startsWith('Arrow')) padKey(k, true); }, 180));
      b.dataset.p = e.pointerId;
    });
    const padUp = (e) => { const b = e.target.closest('[data-k]'); clearInterval(padHeld.get(e.pointerId)); padHeld.delete(e.pointerId); if (!b) return; b.classList.remove('on'); padKey(b.dataset.k, false); };
    pad.addEventListener('pointerup', padUp); pad.addEventListener('pointercancel', padUp);
    pad.addEventListener('contextmenu', (e) => e.preventDefault());
    function setPad(on) {
      padOn = padOK && on; A.set('pad', padOn);
      pad.classList.toggle('on', padOn); $('hPad').classList.toggle('active', padOn);
      tvdef = TV ? rdef : padOn ? rdef : null;
      if (!padOn) { TVC.x = null; TVC.armed = null; }
      resize();
    }
    if (padOK) { $('hPad').style.display = ''; $('hPad').addEventListener('click', () => { actx(); setPad(!padOn); }); }
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    window.addEventListener('blur', () => pause());

    /* --- tiempo de juego (web PHP: POST a SITE.api; lo guarda data/stats.sqlite) --- */
    const statUid = () => {
      let u = null; try { u = localStorage.getItem('arc_uid'); } catch (_) {}
      if (!/^[a-f0-9]{24}$/.test(u || '')) { u = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''); try { localStorage.setItem('arc_uid', u); } catch (_) {} }
      document.cookie = 'arc_uid=' + u + ';path=/;max-age=63072000;SameSite=Lax'; return u;
    };
    const statFlush = () => {
      if (!SITE || !SITE.api || (STAT.s < 1 && !STAT.p)) return;
      const body = JSON.stringify({ g: SITE.id || def.id, s: Math.round(STAT.s), p: STAT.p, u: statUid() }); STAT.s = 0; STAT.p = 0;
      try { if (!(navigator.sendBeacon && navigator.sendBeacon(SITE.api, new Blob([body], { type: 'application/json' })))) fetch(SITE.api, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {}); } catch (_) {}
    };
    if (SITE) { statUid(); setInterval(statFlush, 60000); window.addEventListener('pagehide', statFlush); document.addEventListener('visibilitychange', () => { if (document.hidden) statFlush(); }); }
    A.playStats = STAT;

    /* --- bucle --- */
    let last = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      let dt = (now - last) / 1000; last = now;
      if (dt > 0.05) dt = 0.05; if (dt < 0) dt = 0;
      if (!SHOT && !REC) step(dt);
    }
    function step(dt) {
      g.rt += dt;
      if (g.state === 'play' && !g.demoOn && !document.hidden) STAT.s += dt;
      if (g.state === 'play') updFace(dt);
      if (g.demoOn) updDemo(dt);
      const live = g.state === 'play' || g.state === 'dying';
      if (g.state === 'play' && !(g.demoOn && DM.pause)) { g.lt = (g.lt || 0) + dt; const sdt = dt * g.speed; g.t += sdt; def.update(g, sdt); }
      updAmbient(dt);
      if (live || g.state === 'win' || g.state === 'over' || g.state === 'final') {
        for (const p of g.parts) { p.life -= dt; p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 4; }
        g.parts = g.parts.filter((p) => p.life > 0);
        for (const f of g.floats) { f.life -= dt * 0.9; f.y -= 40 * dt; }
        g.floats = g.floats.filter((f) => f.life > 0);
        for (const r of g.rings) r.t += dt * 2.2;
        g.rings = g.rings.filter((r) => r.t < 1);
        if (g.banner) { g.banner.t -= dt; if (g.banner.t <= 0) g.banner = null; }
      }
      if (g.flashT > 0) g.flashT -= dt;
      if (g.iris > 0) { g.iris += dt * 2.2; if (g.iris >= 1) g.iris = 0; }
      A.fdt = dt; A.fno++;
      ctx.setTransform(A.dpr, 0, 0, A.dpr, 0, 0);
      ctx.save();
      if (g.shakeT > 0) { g.shakeT -= dt; ctx.translate((Math.random() - 0.5) * g.shakeA, (Math.random() - 0.5) * g.shakeA); }
      def.draw(g, ctx);
      drawAmbient();
      if (tvdef && tvdef.targets && g.state === 'play' && !g.demoOn) drawCursor();
      const PX = A.pixel, q3 = (v) => Math.round(v / 3) * 3, stepA = (a) => Math.ceil(a * 4) / 4;   // en modo píxel: rejilla de 3 px y transparencia a saltos
      for (const r of g.rings) {
        const rr = r.r * (0.2 + r.t * 0.8);
        if (PX) {   // anillo de cuadraditos
          const bs = Math.max(3, Math.round((r.w * (1 - r.t) + 1) / 3) * 3), n = Math.max(8, Math.round(TAU * rr / (bs * 1.7)));
          ctx.globalAlpha = stepA(1 - r.t); ctx.fillStyle = r.color;
          for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.fillRect(q3(r.x + Math.cos(a) * rr) - bs / 2, q3(r.y + Math.sin(a) * rr) - bs / 2, bs, bs); }
        } else { ctx.globalAlpha = 1 - r.t; ctx.strokeStyle = r.color; ctx.lineWidth = r.w * (1 - r.t) + 1; ctx.beginPath(); ctx.arc(r.x, r.y, rr, 0, TAU); ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
      for (const p of g.parts) {
        if (PX && !p.emoji) {   // partículas pixeladas: cuadrados en rejilla, sin girar, que se apagan a saltos
          const al = Math.max(0, p.life / p.max), b = Math.max(3, q3(p.size * (p.sq ? 1.4 : 1.2 * (0.5 + al * 0.5))));
          ctx.globalAlpha = p.sq ? Math.min(1, stepA(al * 2)) : stepA(al); ctx.fillStyle = p.color || '#fff';
          if (p.sq) { const tw = Math.sin(p.rot + p.life * 9) > 0; ctx.fillRect(q3(p.x), q3(p.y), tw ? b * 2 : b, tw ? b : b * 2); }   // confeti que da vueltas
          else ctx.fillRect(q3(p.x) - b / 2, q3(p.y) - b / 2, b, b);
          ctx.globalAlpha = 1; continue;
        }
        const al = Math.max(0, p.life / p.max);
        if (p.emoji) A.emoji(ctx, p.emoji, p.x, p.y, p.size, { alpha: al, rot: p.rot });
        else if (p.sq) { ctx.globalAlpha = Math.min(1, al * 2); ctx.fillStyle = p.color; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size); ctx.restore(); ctx.globalAlpha = 1; }
        else { ctx.globalAlpha = al; ctx.fillStyle = p.color || '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.5 + al * 0.5), 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
      }
      if (g.tapFx && g.state === 'play' && !SHOT) { const f = g.tapFx; f.t -= dt; if (f.t > 0) { ctx.globalAlpha = f.t * 2; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(f.x, f.y, 26 - f.t * 60, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; } }
      if (g.swipeFx) { const f = g.swipeFx; f.t -= dt; if (f.t > 0) { ctx.globalAlpha = f.t * 2.5; ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(f.x0, f.y0); ctx.lineTo(f.x1, f.y1); ctx.stroke(); ctx.globalAlpha = 1; } else g.swipeFx = null; }
      for (const f of g.floats) {
        const pop = 1 + Math.max(0, f.life - 0.82) * 3;
        ctx.globalAlpha = Math.min(1, f.life * 2);
        if (A.pxText()) { const fs = Math.round(f.size * 0.62 * pop); A.txt(ctx, f.text, Math.round(f.x) + 2, Math.round(f.y) + 2, fs, 'rgba(0,0,0,.75)', 'center', 400, null, A.PXFONT); A.txt(ctx, f.text, Math.round(f.x), Math.round(f.y), fs, f.color, 'center', 400, null, A.PXFONT); }
        else A.txt(ctx, f.text, f.x, f.y, f.size * pop, f.color, 'center', 900, 'rgba(0,0,0,.6)', TFONT);
        ctx.globalAlpha = 1;
      }
      if (vign) { ctx.fillStyle = vign; ctx.fillRect(0, 0, g.W, g.H); }
      if (g.banner) {
        const b = g.banner, k = Math.min(1, (b.max - b.t) * 6, b.t * 3), sc = 0.7 + 0.3 * Math.min(1, (b.max - b.t) * 5);
        ctx.globalAlpha = k;
        ctx.save(); ctx.translate(g.W / 2, g.H * 0.42); ctx.scale(sc, sc);
        const PT = A.pxText(), fs = PT ? Math.min(34, g.W / (Math.max(8, A.L(String(b.text)).length) * 1.1)) : Math.min(52, g.W / 8.5);
        if (PT) { A.txt(ctx, b.text, 4, 4, fs, 'rgba(0,0,0,.6)', 'center', 400, null, A.PXFONT); A.txt(ctx, b.text, 0, 0, fs, accent, 'center', 400, null, A.PXFONT); A.txt(ctx, b.text, 0, -3, fs, '#fff', 'center', 400, null, A.PXFONT); }
        else { A.txt(ctx, b.text, 3, 4, fs, 'rgba(0,0,0,.45)', 'center', 900, null, TFONT); A.txt(ctx, b.text, 0, 0, fs, '#fff', 'center', 900, accent, TFONT); }
        if (b.sub) A.txt(ctx, b.sub, 0, fs * 0.95, 18, '#fff', 'center', 800, 'rgba(0,0,0,.6)');
        ctx.restore(); ctx.globalAlpha = 1;
      }
      if (g.demoOn && g.state !== 'menu') drawDemo();
      if (g.flashT > 0) { ctx.globalAlpha = Math.max(0, g.flashT / g.flashMax) * 0.45; ctx.fillStyle = g.flashC; ctx.fillRect(0, 0, g.W, g.H); ctx.globalAlpha = 1; }
      if (g.iris > 0) {
        const r = Math.hypot(g.W, g.H) * 0.6 * Math.pow(g.iris, 1.4);
        ctx.fillStyle = def.bg ? def.bg[1] : '#000'; ctx.beginPath(); ctx.rect(0, 0, g.W, g.H); ctx.arc(g.W / 2, g.H / 2, Math.max(1, r), 0, TAU, true); ctx.fill('evenodd');
      }
      if (A.pixel && !SHOT) {   // líneas de barrido muy suaves, como en una tele de tubo
        if (!scanPat) { const sc = document.createElement('canvas'); sc.width = 1; sc.height = 3; const sx = sc.getContext('2d'); sx.fillStyle = 'rgba(0,0,0,.10)'; sx.fillRect(0, 2, 1, 1); scanPat = ctx.createPattern(sc, 'repeat'); }
        ctx.fillStyle = scanPat; ctx.fillRect(0, 0, g.W, g.H);
      }
      ctx.restore();
    }

    resize();
    if (padOn) setPad(true);
    g.s = {}; def.setup(g); def.layout && def.layout(g);
    g.hud(); menu();
    if (A.embedded) {
      addEventListener('message', (e) => {
        const m = e.data; if (e.source !== window.parent || !m || typeof m.bannergames !== 'string') return;
        if (m.bannergames === 'retry') { hide(); start(g.state === 'win' || !hasLevels ? A.playLevel : g.level); }   // tras perder: el mismo nivel
        else if (m.bannergames === 'next' && g.state === 'win') { hide(); next(); }   // juegoaleatorio.js: varios niveles seguidos
        else if (m.bannergames === 'pause') pause();
      });
      A.bgPost({ bannergames: 'ready', id: def.id, levels: hasLevels && !infinite ? def.levels : 0 });
    }
    if (SHOT) {   // captura: demo sin rótulos ni mandos, avanzando el tiempo a mano (en headless no corre requestAnimationFrame)
      A.muted = true; A.musicOn = false; if (padOn) setPad(false); hud.style.display = "none"; ov.style.display = "none";
      setTimeout(() => { hide(); startDemo(); let n = 0; const ff = () => { for (let i = 0; i < 12; i++) step(1 / 60); if (++n < (+(/[?&]t=(\d+)/.exec(location.search) || [0, 6])[1]) * 5) setTimeout(ff, 0); else document.title = "SHOT_READY"; }; ff(); }, 30);
    }
    /* --- vídeo de reto común (ArcadeRecorder --puzles <id>): /<id>/<idioma>?rec=1&quiz=N&wait=20 ---
       Para los puzles con solucionador que declaran def.quiz = { goal(g) → {es, en}, par(g) → movimientos mínimos,
       moves(g) → movimientos hechos, levels y from (solo si hay pocos niveles fijos: del from al levels), count }. El reto N siempre es el mismo:
       Math.random lleva semilla y los setTimeout del juego van con un reloj virtual que avanza con el vídeo.
       Gancho · objetivo («Saca el coche rojo en 8 movimientos») · cuenta atrás · «TIME'S UP» · la solución la juega la
       demo del propio juego (su solucionador) · «SOLVED ✅» · cierre con la dirección. Antes se hace una pasada en seco
       para saber cuánto dura la solución y dónde caen las jugadas (para los sonidos). */
    function quizScene(Q) {
      const n = Math.max(1, Math.round(+Q.get('quiz') || 1)), WAIT = Math.max(3, +(Q.get('wait') || 20)), host = Q.get('site') || location.host, FPSQ = +(Q.get('fps') || 30);
      const URLQ = Q.get('url') || host + '/' + def.id, title = EN && def.en && def.en.title ? def.en.title : def.title;
      const HOOK = Q.get('hook') || T('SOLO EL 1 % LO RESUELVE 🤯', 'ONLY 1% CAN SOLVE THIS 🤯');
      // textos del cierre (grabador: --final --cta --extra --siguenos)
      const ENDQ = Q.get('end') || '', CTAQ = Q.get('cta') || T('CIENTOS DE RETOS COMO ESTE', 'HUNDREDS OF PUZZLES LIKE THIS'), EXTRAQ = Q.has('extra') ? Q.get('extra') : T('GRATIS • SIN DESCARGAS', 'FREE • NO DOWNLOAD'), FOLLOWQ = Q.has('follow') ? Q.get('follow') : T('SÍGUENOS PARA MÁS RETOS ➕', 'FOLLOW FOR DAILY PUZZLES ➕');
      // reloj virtual para los setTimeout de los juegos
      window.__realSetTimeout = window.setTimeout.bind(window);
      let vt = 0, vq = [], vid = 1;
      window.setTimeout = (fn, ms, ...a) => { const id = vid++; vq.push({ id, at: vt + (+ms || 0), fn, a }); return id; };
      window.clearTimeout = (id) => { vq = vq.filter((x) => x.id !== id); };
      function runTimers() {
        for (let k = 0; k < 200; k++) {
          let i = -1; for (let j = 0; j < vq.length; j++) if (vq[j].at <= vt && (i < 0 || vq[j].at < vq[i].at)) i = j;
          if (i < 0) return; const x = vq.splice(i, 1)[0]; try { x.fn(...x.a); } catch (e) { console.error(e); }
        }
      }
      const fixed = def.quiz.levels, L = def.levels || 60;
      const from = def.quiz.from || 1, level = fixed ? ((n - 1) % (fixed - from + 1)) + from : Math.max(1, Math.min(L, Math.floor(L * (0.12 + (((n - 1) * 0.137) % 0.7))) + 1));
      let goal = '', par = 0;
      function reset() {
        Math.random = rng(hash(def.id + '|reto|' + n)); vt = 0; vq = []; vid = 1;
        Object.assign(g, { level, score: 0, lives: def.lives ?? 3, t: 0, rt: 0, lt: 99, parts: [], floats: [], rings: [], banner: null, flashT: 0, iris: 0, shakeT: 0, demoOn: false, mp: null, tapFx: null, swipeFx: null });
        g.pointers.clear();
        g.top = Math.max(g.top, Math.round(g.H * (g.W > g.H ? 0.2 : 0.19))); g.bot = Math.min(g.bot, Math.round(g.H * (g.W > g.H ? 0.86 : 0.85)));
        g.s = {}; def.setup(g); def.layout && def.layout(g); g.state = 'play';
        const gl = def.quiz.goal(g); goal = typeof gl === 'string' ? gl : EN ? gl.en : gl.es; par = def.quiz.par ? def.quiz.par(g) : 0;
        Object.assign(DM, { end: false, said: true, q: [], cur: null, fx: g.W / 2, fy: g.bot - 40, press: 0, say: null, sayT: 0, t: 0, p: null, auto: true, pause: null, chunkT: 0, lastPause: null, btns: null, sent: null });
      }
      const T1 = 2.4, T2 = 5, T3 = T2 + WAIT, T4 = T3 + 1.4;
      const movesNow = () => { try { return def.quiz.moves ? def.quiz.moves(g) : 0; } catch (_) { return 0; } };
      function advance(t, dt) {
        vt += dt * 1000; runTimers();
        if (t >= T4 && !g.demoOn && g.state === 'play') g.demoOn = true;
        step(dt); DM.say = null; DM.sayT = 0;
      }
      // pasada en seco: cuánto tarda la solución y cuándo cae cada jugada
      reset();
      const moveT = []; let TS = 0, last = movesNow();
      for (let f = 1; f <= Math.round((T4 + 150) * FPSQ); f++) {
        const t = f / FPSQ; advance(t, 1 / FPSQ);
        const mv = movesNow(); if (mv !== last) { if (mv > last) moveT.push(t); last = mv; }
        if (t > T4 && (g.state === 'win' || g.state === 'over' || g.state === 'menu')) { TS = t; break; }
      }
      if (!TS) TS = T4 + 150;
      reset();
      const T5 = TS + 2.2, TO = T5, DUR = TO + 5;
      const cues = [{ t: 0.05, s: 'boom' }];
      [T1, T1 + 0.25, T1 + 0.5, T1 + 0.75].forEach((t) => cues.push({ t, s: 'pop' }));
      for (let t = T2; t < T3 - 0.01; t += 0.5) cues.push({ t, s: Math.round((t - T2) * 2) % 2 ? 'hat' : 'kick' });
      for (let k = 1; k <= Math.min(10, WAIT); k++) cues.push({ t: T3 - k, s: k <= 5 ? 'tock' : 'tick' });
      cues.push({ t: T3, s: 'boom' }, { t: T4 - 0.6, s: 'drum' });
      moveT.forEach((t) => cues.push({ t, s: 'pop' }));
      cues.push({ t: TS, s: 'ding' }, { t: TO + 0.1, s: 'whoosh' }, { t: TO + 0.5, s: 'ding' });
      // dibujo de los rótulos
      const FT = (sz) => '900 ' + Math.round(sz) + 'px ' + (A.TFONT || A.FONT);
      const back = (k) => { k = Math.max(0, Math.min(1, k)); const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
      function caption(words, x, y, size, t0, t, o = {}) {
        ctx.save(); ctx.font = FT(size); ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        const sp = size * 0.28, ws = words.map((w) => ctx.measureText(w).width), maxW = g.W * 0.92, lines = [[]]; let lw = 0;
        words.forEach((w, i) => { if (lw + ws[i] > maxW && lines[lines.length - 1].length) { lines.push([]); lw = 0; } lines[lines.length - 1].push(i); lw += ws[i] + sp; });
        const per = o.per || 0.18, shown = Math.floor((t - t0) / per) + 1;
        lines.forEach((ln, li) => {
          const tw = ln.reduce((a2, i) => a2 + ws[i] + sp, -sp); let cx = x - tw / 2; const cy = y + (li - (lines.length - 1) / 2) * size * 1.15;
          for (const i of ln) {
            if (i < shown) { const k = Math.max(0, Math.min(1, (t - t0 - i * per) / 0.16)), sc = 0.6 + 0.4 * back(k);
              ctx.save(); ctx.translate(cx + ws[i] / 2, cy); ctx.scale(sc, sc); ctx.lineWidth = size * 0.2; ctx.strokeStyle = '#000'; ctx.strokeText(words[i], -ws[i] / 2, 0);
              ctx.fillStyle = o.color ? o.color(i, words[i]) : '#fff'; ctx.fillText(words[i], -ws[i] / 2, 0); ctx.restore(); }
            cx += ws[i] + sp;
          }
        });
        ctx.restore();
      }
      function pillQ(text, x, y, size, bg, fg) { ctx.save(); ctx.font = FT(size); const w = Math.min(g.W * 0.94, ctx.measureText(text).width + size * 1.2); ctx.fillStyle = bg; A.rr(ctx, x - w / 2, y - size * 0.8, w, size * 1.6, size * 0.8); ctx.fill(); ctx.restore(); A.txt(ctx, text, x, y + 1, Math.min(size, size * (g.W * 0.9) / Math.max(1, w)), fg, 'center', 900, null, A.TFONT); }
      const m0 = () => Math.min(g.W, g.H), words = (s2) => String(s2).split(' ').filter(Boolean);
      const URLFULL = /^https?:/.test(URLQ) ? URLQ : 'https://' + URLQ;
      return {
        kind: 'quiz', dur: DUR, cues,
        info: { puzzle: n, level, title, goal, par, url: URLFULL, total: def.quiz.count || 500,
          caption: T('🧩 ' + title + ': ' + goal + '. ¿Lo consigues? 🤔\nLa solución, al final 👀 ¡Comenta la tuya antes!\nJuega gratis a cientos de retos como este: ' + URLFULL + '\n\n#acertijo #retomental #puzzle #logica #' + def.id + ' #fyp\n',
            '🧩 ' + title + ': ' + goal + '. Can you do it? 🤔\nSolution at the end 👀 Comment yours first!\nPlay hundreds of puzzles like this for free: ' + URLFULL + '\n\n#puzzle #brainteaser #logic #riddle #' + def.id + ' #fyp\n') },
        frame(t, dt, c) {
          if (t < TO + 0.6) advance(t, dt);
          const W = g.W, H = g.H, m = m0();
          // franja de arriba para los rótulos
          const gr = ctx.createLinearGradient(0, 0, 0, g.top + 10); gr.addColorStop(0, 'rgba(0,0,0,.72)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, g.top + 10);
          if (t < TO) { const k = back((t - 0.1) / 0.4); ctx.save(); ctx.translate(W / 2, H * 0.035 + 8); ctx.scale(k, k); A.urlPill(ctx, URLFULL, 0, 0, m * 0.034, t, A.TFONT || A.FONT, W * 0.9); ctx.restore(); }
          const capY = H * (W > H ? 0.12 : 0.105), cs = m * (W > H ? 0.06 : 0.068);
          if (t < T1) caption(words(HOOK), W / 2, capY, cs, 0.15, t, { per: 0.2, color: (i, w) => (/\d/.test(w) ? '#ffd43b' : '#fff') });
          else if (t < T3) {
            const left = T3 - t;
            if (t < T2 + 3 || left > 10) caption(words(goal.toUpperCase()), W / 2, capY, cs * 0.82, T1, t, { per: 0.16, color: (i, w) => (/\d/.test(w) ? '#ffd43b' : '#fff') });
            else caption(words(T('ÚLTIMOS 10 SEGUNDOS ⏰', 'LAST 10 SECONDS ⏰')), W / 2, capY, cs, T3 - 10, t, { per: 0.15 });
            if (t >= T2) {   // cuenta atrás abajo
              const wide = W > H, r = wide ? m * 0.07 : Math.min(m * 0.055, (H - g.bot) * 0.42), cy = wide ? H - r * 1.7 : H - Math.min(H * 0.075, (H - g.bot) / 2 + 4), cx = wide ? W - r * 1.9 : W / 2, f = left / WAIT;
              ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.arc(0, 0, r * 1.2, 0, TAU2); ctx.fill();
              ctx.lineCap = 'round'; ctx.lineWidth = r * 0.2; ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU2); ctx.stroke();
              ctx.strokeStyle = left <= 5 ? '#ff6b6b' : '#ffd43b'; ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + TAU2 * f); ctx.stroke(); ctx.restore();
              A.txt(ctx, String(Math.ceil(left)), cx, cy + 2, r * 0.95, '#fff', 'center', 900, '#000', A.TFONT);
              const msgs = [T('PIÉNSALO 🤔', 'PAUSE AND THINK 🤔'), T('COMENTA TU SOLUCIÓN 👇', 'COMMENT YOUR SOLUTION 👇'), T('ETIQUETA A UN GENIO 🧠', 'TAG A GENIUS 🧠')];
              if (left > 10 && W < H) { const idx = Math.floor((t - T2) / 6) % 3; caption(words(msgs[idx]), W / 2, cy - r * 2.1, m * 0.042, T2 + Math.floor((t - T2) / 6) * 6, t, { per: 0.1 }); }
            }
          } else if (t < T4) { const k = back((t - T3) / 0.3); ctx.save(); ctx.translate(W / 2, capY); ctx.scale(k, k); ctx.rotate(-0.05); pillQ(T('⏰ ¡TIEMPO!', "⏰ TIME'S UP!"), 0, 0, cs, '#e03131', '#fff'); ctx.restore(); }
          else if (t < TS) { caption(words(T('¡LA SOLUCIÓN! 👇', "HERE'S THE SOLUTION 👇")), W / 2, capY, cs, T4, t, { per: 0.16 });
            const mv = movesNow(); if (par) pillQ(T('MOVIMIENTO ', 'MOVE ') + Math.min(par, mv + (DM.cur ? 1 : 0)) + '/' + par, W / 2, H - Math.min(H * 0.06, (H - g.bot) / 2), m * 0.04, 'rgba(0,0,0,.6)', '#ffe066'); }
          else if (t < TO) { const k = Math.max(0, Math.min(1, (t - TS) / 0.25)), sc = 2.2 - 1.2 * (1 - Math.pow(1 - k, 3));
            ctx.save(); ctx.globalAlpha = k; ctx.translate(W / 2, capY); ctx.rotate(-0.06); ctx.scale(sc, sc); pillQ(T('¡RESUELTO! ✅', 'SOLVED ✅') + (par ? '  ' + par + ' ' + T('MOV.', 'MOVES') : ''), 0, 0, cs * 0.85, '#2f9e44', '#fff'); ctx.restore();
            if (ENDQ) caption(words(ENDQ), W / 2, capY + cs * 1.6, cs * 0.8, TS + 0.4, t, { per: 0.14 }); }
          if (t >= T3 && t < T3 + 0.35) { ctx.fillStyle = 'rgba(255,80,80,' + (0.55 - (t - T3) * 1.5) + ')'; ctx.fillRect(0, 0, W, H); }
          if (t >= TO) {   // cierre
            const tt = t - TO, k = Math.min(1, tt / 0.4);
            ctx.save(); ctx.globalAlpha = 0.94 * k; const g2 = ctx.createLinearGradient(0, 0, 0, H); g2.addColorStop(0, def.bg ? def.bg[0] : '#2b1a5c'); g2.addColorStop(1, def.bg ? def.bg[1] : '#1a1033'); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H); ctx.restore();
            const e = back((tt - 0.1) / 0.5); ctx.save(); ctx.globalAlpha = k; ctx.translate(W / 2, H * 0.28); ctx.scale(e, e); ctx.rotate(Math.sin(t * 3) * 0.08); A.emoji(ctx, def.emoji || '🧩', 0, 0, m * 0.24); ctx.restore();
            caption(words(CTAQ), W / 2, H * 0.45, m * 0.065, TO + 0.3, t, { per: 0.14 });
            if (tt > 1.1 && EXTRAQ) { const a = Math.min(1, (tt - 1.1) * 3); ctx.save(); ctx.globalAlpha = a; pillQ(EXTRAQ, W / 2, H * 0.55, m * 0.035, 'rgba(255,255,255,.14)', '#ffe8cc'); ctx.restore(); }
            if (tt > 1.5) { const e3 = back((tt - 1.5) / 0.4), bob = 1 + 0.04 * Math.sin(t * 6); ctx.save(); ctx.translate(W / 2, H * 0.66); ctx.scale(e3 * bob, e3 * bob); pillQ(URLQ, 0, 0, m * 0.05, def.color || '#ff922b', '#fff'); ctx.restore(); }
            if (tt > 2.2 && FOLLOWQ) caption(words(FOLLOWQ), W / 2, H * 0.84, m * 0.045, TO + 2.2, t, { per: 0.12 });
          }
        },
      };
    }
    const TAU2 = Math.PI * 2;
    if (REC) {   // grabación: el programa C# llama a arcadeRec.step() por cada fotograma del vídeo
      A.muted = true; A.musicOn = false; if (padOn) setPad(false); for (const k of ['hP', 'hPad']) if ($(k)) $(k).style.visibility = 'hidden';
      const Q = new URLSearchParams(location.search), num = (k, d) => (Q.has(k) && isFinite(+Q.get(k)) ? +Q.get(k) : d);
      const FPS = num('fps', 30), DUR = num('dur', 75), IN = num('intro', 3), OUT = num('outro', 4), HOST = Q.get('site') || location.host;
      const EN = A.lang === 'en', title = EN && def.en && def.en.title ? def.en.title : def.title, tag = EN && def.en && def.en.tag ? def.en.tag : def.tag || '';
      const bg = def.bg || ['#2b1a5c', '#1a1033'];
      const CUST = (def.recScene && def.recScene(g, Q)) || (def.quiz && Q.has('quiz') ? quizScene(Q) : null);   // escena propia (retos de Cerillas…) o la de reto común
      let f = 0, idle = 0; const total = Math.round((CUST ? CUST.dur : DUR) * FPS);
      // reloj virtual para los setTimeout de los juegos también en las demos: así lo que espera «1,1 s» espera 1,1 s del
      // vídeo y no del ordenador (antes, con el ordenador lento, las pausas del juego salían más cortas o no llegaban)
      let recTimers = null;
      if (!CUST && !window.__realSetTimeout) {
        window.__realSetTimeout = window.setTimeout.bind(window);
        let vt = 0, vq = [], vid = 1;
        window.setTimeout = (fn, ms, ...a) => { const id = vid++; if (typeof fn === 'function') vq.push({ id, at: vt + (+ms || 0), fn, a }); return id; };
        window.clearTimeout = (id) => { vq = vq.filter((x) => x.id !== id); };
        recTimers = (ms) => {
          vt += ms;
          for (let k = 0; k < 200; k++) {
            let i = -1; for (let j = 0; j < vq.length; j++) if (vq[j].at <= vt && (i < 0 || vq[j].at < vq[i].at)) i = j;
            if (i < 0) return; const x = vq.splice(i, 1)[0]; try { x.fn(...x.a); } catch (e) { console.error(e); }
          }
        };
      }
      const card = (k, outro) => {   // cartela de entrada y de salida, pintada encima del juego
        ctx.setTransform(A.dpr, 0, 0, A.dpr, 0, 0); ctx.globalAlpha = k;
        const gr = ctx.createLinearGradient(0, 0, 0, g.H); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); ctx.fillStyle = gr; ctx.fillRect(0, 0, g.W, g.H);
        const m = Math.min(g.W, g.H), cy = g.H * (outro ? 0.36 : 0.4), bounce = Math.sin((f / FPS) * 3) * m * 0.015;
        A.emoji(ctx, def.emoji || '🎮', g.W / 2, cy + bounce, m * 0.32);
        A.txt(ctx, title, g.W / 2, cy + m * 0.28, Math.min(m * 0.12, (g.W * 0.9) / Math.max(4, title.length) * 1.7), '#fff', 'center', 900, 'rgba(0,0,0,.5)', TFONT);
        if (!outro) {
          if (tag) A.txt(ctx, tag, g.W / 2, cy + m * 0.39, m * 0.05, 'rgba(255,255,255,.88)', 'center', 800);
          if (def.origin) A.txt(ctx, (EN ? 'Inspired by ' : 'Inspirado en ') + String(def.origin).split(' / ')[0], g.W / 2, cy + m * 0.47, m * 0.04, 'rgba(255,255,255,.7)', 'center', 700);
        } else {
          A.txt(ctx, EN ? 'Play it for free' : 'Juega gratis', g.W / 2, cy + m * 0.4, m * 0.055, 'rgba(255,255,255,.9)', 'center', 800);
          const w = Math.min(g.W * 0.9, m * 0.08 * HOST.length * 0.62 + 60); ctx.fillStyle = accent; A.rr(ctx, g.W / 2 - w / 2, cy + m * 0.48, w, m * 0.13, m * 0.065); ctx.fill();
          A.txt(ctx, HOST + '/' + def.id, g.W / 2, cy + m * 0.545, Math.min(m * 0.065, (w - 30) / (HOST.length + def.id.length + 1) * 1.8), '#fff', 'center', 900, 'rgba(0,0,0,.35)');
        }
        ctx.globalAlpha = 1;
      };
      window.arcadeRec = {
        ready: false, fps: FPS, frames: total,
        info: Object.assign({ id: def.id, title, tag, emoji: def.emoji || '', origin: def.origin || '', url: (/^(127\.|localhost)/.test(HOST) ? location.protocol : 'https:') + '//' + HOST + '/' + def.id, lang: A.lang }, CUST && CUST.info || {}),
        quizCount: def.recCount || (def.quiz ? def.quiz.count || 500 : 0),
        scene: CUST ? CUST.kind || 'scene' : null,   // 'tutorial' en los solitarios (?tut=1); 'scene' en los retos
        cues: CUST && CUST.cues || [],   // sonidos de la escena: [{ t (s), s: 'tick'|'tock'|'pop'|'kick'|'hat'|'boom'|'whoosh'|'ding'|'drum' }]
        step(n = 1) {
          if (CUST) {
            for (let i = 0; i < n && f < total; i++) { f++; ctx.setTransform(A.dpr, 0, 0, A.dpr, 0, 0); ctx.save(); CUST.frame(f / FPS, 1 / FPS, ctx); ctx.restore(); }
            hud.style.visibility = 'hidden'; ov.style.visibility = 'hidden';
            return { frame: f, done: f >= total, state: 'scene' };
          }
          for (let i = 0; i < n && f < total; i++) {
            step(1 / FPS); f++; if (recTimers) recTimers(1000 / FPS);
            // si la demo acaba (fin de partida, menú…), vuelve a empezar al momento
            if (g.state === 'play' && g.demoOn) idle = 0; else if ((idle += 1 / FPS) > 1.5) { idle = 0; hide(); startDemo(); }
          }
          const t = f / FPS, kin = IN > 0 ? Math.min(1, Math.max(0, (IN - t) / 0.5)) : 0, kout = OUT > 0 ? Math.min(1, Math.max(0, (t - (DUR - OUT)) / 0.5)) : 0;
          if (kin > 0) card(kin, false); else if (kout > 0) card(kout, true);
          // la dirección del juego, siempre a la vista durante la partida: debajo del marcador, por encima de la zona
          // que tapan los botones de TikTok/YouTube (derecha y abajo); con latido y brillo como en los retos
          if (kin < 1 && kout < 1 && Q.get('pill') !== '0') {
            const m = Math.min(g.W, g.H), sz = Math.max(16, m * 0.036), hb = (hud.getBoundingClientRect().bottom || 48);
            ctx.setTransform(A.dpr, 0, 0, A.dpr, 0, 0); ctx.globalAlpha = Math.min(1, (1 - kin) * 1.5, (1 - kout) * 1.5);
            A.urlPill(ctx, window.arcadeRec.info.url, g.W / 2, Math.max(hb + sz * 1.3, g.H * 0.11), sz, t, A.TFONT || A.FONT, g.W * 0.8);
            ctx.globalAlpha = 1;
          }
          const cover = kin >= 1 || kout >= 1; hud.style.visibility = cover ? 'hidden' : ''; ov.style.visibility = cover ? 'hidden' : '';
          return { frame: f, done: f >= total, state: g.state };
        },
      };
      (window.__realSetTimeout || setTimeout)(() => { hide(); if (!CUST) startDemo(); window.arcadeRec.ready = true; document.title = 'REC_READY'; }, 30);
    }
    requestAnimationFrame(frame);
    return g;
  };
})();
