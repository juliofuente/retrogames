/* Maquinitas LCD (pwa/lcd.js): motor común de los juegos inspirados en las maquinitas de cristal líquido de los 80.
   Cada juego (herramientas/src/<id>.js con «// @lcd» en la segunda línea) usa Arcade.game({ ...Arcade.lcd(G), … }) y G dice:
     segs(S)          crea los segmentos con S(id, x, y, emoji, tamaño, opciones) en una pantalla virtual de 200×120.
                      Opciones: { flip, rot, draw(ctx, x, y, k, color, hd) para dibujarlo a mano, hd: emoji distinto en la vista moderna }
     decor(V, hd, s)  lo impreso fijo de la pantalla (edificios, suelo…), con V.line / V.rect / V.emoji / V.text en coordenadas virtuales
     scene(V, s)      fondo de la vista moderna (cielo, mar…) · buttons: [{ id: 'L'|'R'|'A'|'UL'…, side: 'l'|'r', label }]
     init(s, g)       estado del nivel · beat(g) segundos por paso · tick(s, g) un paso (todo avanza a la vez, a saltos)
     press(s, g, id)  botón pulsado · lit(s) → lista de ids de segmentos encendidos · goal(g) puntos para pasar el nivel
     ai(s, g)         botón que pulsaría la demo ahora (o null)
   El motor pone: la máquina clásica (cristal verdoso, segmentos fantasma, marcador de 7 segmentos, botones redondos) y la vista
   moderna (consola con mandos a los lados y gráficos de colores), el interruptor LCD ⇄ HD para cambiar de una a otra (se recuerda),
   los pitidos, los fallos (el segmento parpadea), los niveles y la demo. En los vídeos (?rec=1) cambia de vista cada pocos segundos.
   Ayudas desde los juegos: L.score(s, g, n, x, y) suma puntos · L.miss(s, g, ids) fallo · L.beep(n) pitido. */
(function () {
  const A = window.Arcade;
  const VW = 200, VH = 120;
  const REC = !/[?&]shot=1/.test(location.search) && (/[?&]rec=1/.test(location.search) || /ArcadeRecorder/.test(navigator.userAgent));
  const SHOT = /[?&]shot=1/.test(location.search);
  const INK = '#1c2614', GLASS = ['#c9d3a6', '#b4c08e'];
  const sil = new Map();   // siluetas de los emojis (para el cristal líquido)
  function silhouette(e, px, color, flip) {
    const k = e + '|' + px + '|' + color + '|' + (flip ? 1 : 0) + '|' + (A.pixel ? 1 : 0); let c = sil.get(k); if (c) return c;
    const S = Math.ceil(px * 1.5), d = A.dpr || 1; c = document.createElement('canvas'); c.width = c.height = Math.ceil(S * d); c.lw = S; const x = c.getContext('2d'); x.scale(d, d);
    if (A.pixel) { x.imageSmoothingEnabled = false; A.emoji(x, e, S / 2, S / 2, px, flip ? { flip: true } : null); }   // del sprite pixelado: cuadritos, como un cristal de puntos
    else {
      if (flip) { x.translate(S, 0); x.scale(-1, 1); }
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = px + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.fillText(e, S / 2, S / 2 + px * 0.06);
    }
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    if (sil.size > 900) sil.clear(); sil.set(k, c); return c;
  }
  const DIG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', ' ': '' };
  function seg7(ctx, str, x, y, h, on, off) {   // números de 7 segmentos, alineados a la derecha en x
    const w = h * 0.55, t = Math.max(1.5, h * 0.13), gap = h * 0.22; str = String(str);
    for (let i = 0; i < str.length; i++) {
      const cx = x - (str.length - i) * (w + gap), lit = DIG[str[i]] || '';
      const S = { a: [cx + t, y, w - 2 * t, t], d: [cx + t, y + h - t, w - 2 * t, t], g: [cx + t, y + h / 2 - t / 2, w - 2 * t, t],
        f: [cx, y + t, t, h / 2 - t * 1.2], b: [cx + w - t, y + t, t, h / 2 - t * 1.2], e: [cx, y + h / 2 + t * 0.2, t, h / 2 - t * 1.2], c: [cx + w - t, y + h / 2 + t * 0.2, t, h / 2 - t * 1.2] };
      for (const k in S) { ctx.fillStyle = lit.includes(k) ? on : off; ctx.fillRect(...S[k]); }
    }
  }
  function beep(n) {
    if (n === 'tick') A.tone(1760, 0.025, 'square', 0.035);
    else if (n === 'ok') { A.tone(1320, 0.05, 'square', 0.06); A.tone(1760, 0.06, 'square', 0.06, 0, 0.05); }
    else if (n === 'move') A.tone(2200, 0.012, 'square', 0.03);
    else if (n === 'miss') { for (let i = 0; i < 4; i++) A.tone(440, 0.12, 'square', 0.08, 0, i * 0.22); }
    else if (n === 'big') { [0, 4, 7, 12].forEach((k, i) => A.tone(880 * Math.pow(2, k / 12), 0.08, 'square', 0.06, 0, i * 0.07)); }
    else if (n === 'switch') { A.noise(0.5, 0.16, 0); A.tone(60, 0.5, 'sawtooth', 0.04); A.tone(15600 / 4, 0.4, 'sine', 0.015); }
  }

  A.lcd = function (G) {
    const L = A.lcd.L;
    function view(g) { return g.s.vw; }   // 0 = clásica (LCD), 1 = moderna (HD)
    function geo(g) {
      const s = g.s, W = g.W, top = g.top + 46, bot = g.bot - 6, aw = W - 16, ah = bot - top, land = aw > ah * 1.25;
      const D = {}; s.D = D; D.land = land;
      if (land) {   // apaisada: botones a los lados de la pantalla, como las de pantalla ancha
        let sw = Math.min(aw * 0.64, ah * 0.86 * VW / VH); const sh = sw * VH / VW; const dw = Math.min(aw, sw / 0.64), dh = Math.min(ah, sh * 1.22);
        D.x = (W - dw) / 2; D.y = top + (ah - dh) / 2; D.w = dw; D.h = dh;
        D.sx = D.x + (dw - sw) / 2; D.sy = D.y + (dh - sh) / 2; D.sw = sw; D.sh = sh;
        D.zone = { l: [D.x, D.sx], r: [D.sx + sw, D.x + dw], y: [D.sy, D.sy + sh] };
      } else {      // vertical: pantalla arriba y los botones debajo, cerca de los pulgares
        // la maquinita ocupa todo el alto: pantalla arriba, rótulo y rejilla del altavoz en medio, botones abajo
        const dw = Math.min(aw, ah * 0.75); let sw = dw * 0.9, sh = sw * VH / VW; if (sh > ah * 0.5) { sh = ah * 0.5; sw = sh * VW / VH; }
        const dh = ah;
        D.x = (W - dw) / 2; D.w = dw; D.h = dh; D.y = bot - dh; D.sx = (W - sw) / 2; D.sy = D.y + Math.max(18, (dh - sh) * 0.09); D.sw = sw; D.sh = sh;
        const by = D.sy + sh + Math.max(60, (D.y + dh - D.sy - sh) * 0.34);
        D.zone = { l: [D.x, W / 2], r: [W / 2, D.x + dw], y: [by, D.y + dh - 14] }; D.mid = D.sy + sh + Math.max(62, (by - D.sy - sh) * 0.66);
      }
      // botones
      const bt = G.buttons || [{ id: 'L', side: 'l', label: '◀' }, { id: 'R', side: 'r', label: '▶' }]; D.btn = [];
      for (const side of ['l', 'r']) {
        const list = bt.filter((b) => b.side === side); if (!list.length) continue;
        let [x0, x1] = D.zone[side]; const [y0, y1] = D.zone.y, n = list.length, stack = G.stack;
        if (land) { if (side === 'r') { /* deja sitio al interruptor */ } }
        const r = Math.min((x1 - x0) / (stack ? 2.6 : n * 2.4 + 0.4), (y1 - y0) / (stack ? n * 2.4 + 0.4 : 2.6), D.land ? 46 : 62);
        list.forEach((b, i) => { const cx = stack ? (x0 + x1) / 2 : x0 + (x1 - x0) * (i + 0.5) / n, cy = stack ? y0 + (y1 - y0) * (i + 0.5) / n : (y0 + y1) / 2; D.btn.push({ ...b, x: cx, y: cy, r }); });
      }
      // el interruptor LCD ⇄ HD, en la propia maquinita: entre los botones (vertical) o encima del botón derecho (apaisada)
      const swW = 92, swH = 28;
      D.sw0 = land ? { x: (D.zone.r[0] + D.zone.r[1]) / 2 - swW / 2, y: D.sy + 4, w: swW, h: swH } : { x: W / 2 - swW / 2, y: D.mid - swH / 2, w: swW, h: swH };
    }
    const vx = (s, x) => s.D.sx + x * s.D.sw / VW, vy = (s, y) => s.D.sy + y * s.D.sh / VH, vk = (s) => s.D.sw / VW;
    function makeV(ctx, s, color, hd) {
      const k = vk(s);
      return {
        k, ctx, hd,
        line(x1, y1, x2, y2, w = 1, c) { ctx.strokeStyle = c || color; ctx.lineWidth = w * k; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(vx(s, x1), vy(s, y1)); ctx.lineTo(vx(s, x2), vy(s, y2)); ctx.stroke(); },
        rect(x, y, w, h, c, r = 0) { ctx.fillStyle = c || color; if (r) { A.rr(ctx, vx(s, x), vy(s, y), w * k, h * k, r * k); ctx.fill(); } else ctx.fillRect(vx(s, x), vy(s, y), w * k, h * k); },
        emoji(e, x, y, size, alpha = 1, o) { ctx.globalAlpha = alpha; if (hd) A.emoji(ctx, e, vx(s, x), vy(s, y), size * k, o || null); else { const im = silhouette(e, Math.round(size * k), color, o && o.flip); ctx.drawImage(im, vx(s, x) - im.lw / 2, vy(s, y) - im.lw / 2, im.lw, im.lw); } ctx.globalAlpha = 1; },
        text(t, x, y, size, c, al = 'center') { A.txt(ctx, A.L(t), vx(s, x), vy(s, y), size * k, c || color, al, 900); },
        grad(c1, c2, y0 = 0, y1 = VH) { const gr = ctx.createLinearGradient(0, vy(s, y0), 0, vy(s, y1)); gr.addColorStop(0, c1); gr.addColorStop(1, c2); return gr; },
      };
    }
    function drawSeg(ctx, s, sg, on, hd) {
      const k = vk(s), x = vx(s, sg.x), y = vy(s, sg.y), px = Math.round(sg.size * k);
      if (hd) {
        if (!on) return;
        const pop = s.pop.get(sg.id); let sc = 1; if (pop != null) { const a = (s.rt - pop) / 0.14; if (a < 1) sc = 1 + 0.16 * (1 - a); }
        if (sg.draw) { ctx.save(); sg.draw(ctx, x, y, k * sc, null, true); ctx.restore(); return; }
        ctx.save(); if (sg.rot) { ctx.translate(x, y); ctx.rotate(sg.rot); ctx.translate(-x, -y); }
        A.emoji(ctx, sg.hd || sg.e, x, y, px * sc, { flip: sg.flip }); ctx.restore(); return;
      }
      const col = on ? INK : 'rgba(28,38,20,.075)';
      if (sg.draw) { ctx.save(); if (on) { ctx.globalAlpha = 0.16; sg.draw(ctx, x + 1.6, y + 2, k, INK, false); ctx.globalAlpha = 1; } sg.draw(ctx, x, y, k, col, false); ctx.restore(); return; }
      const im = silhouette(sg.e, px, on ? INK : '#1c2614', sg.flip);
      ctx.save(); if (sg.rot) { ctx.translate(x, y); ctx.rotate(sg.rot); ctx.translate(-x, -y); }
      if (on) { ctx.globalAlpha = 0.16; ctx.drawImage(im, x - im.lw / 2 + 1.6, y - im.lw / 2 + 2, im.lw, im.lw); ctx.globalAlpha = 0.93; }   // la sombra del cristal líquido
      else ctx.globalAlpha = 0.075;
      ctx.drawImage(im, x - im.lw / 2, y - im.lw / 2, im.lw, im.lw); ctx.restore();
    }
    function press(g, id, real) {
      const s = g.s; if (g.state !== 'play' || s.freeze > 0) return;
      s.flash[id] = 0.14; beep('move');
      const before = new Set(G.lit(s));
      G.press(s, g, id);
      for (const x of G.lit(s)) if (!before.has(x)) s.pop.set(x, s.rt);
    }
    L.score = (s, g, n, x, y) => { s.pts += n; g.addScore(n * 10, x != null ? vx(s, x) : undefined, y != null ? vy(s, y) : undefined); beep(n >= 5 ? 'big' : 'ok'); };
    L.miss = (s, g, ids) => { if (s.freeze > 0) return; s.freeze = 1.6; s.missIds = ids || []; s.misses++; beep('miss'); };
    function newLevel(g) { const s = g.s; s.pts = 0; s.misses = 0; s.freeze = 0; s.acc = 0; s.missIds = []; s.won = false; G.init(s, g); }
    const def = {
      pad: false, lives: 3, levels: 0, cap: G.cap || 30, font: 'mono',
      setup(g) {
        let vw = 0; try { vw = +localStorage.getItem('lcd_view') || 0; } catch (e) {}
        g.s = { vw: SHOT ? 0 : vw, flip: 0, rt: 0, segs: [], byId: {}, flash: {}, pop: new Map(), lastLit: '' };
        G.segs((id, x, y, e, size, o) => { const sg = Object.assign({ id, x, y, e, size }, o || {}); g.s.segs.push(sg); g.s.byId[id] = sg; return sg; });
        geo(g); newLevel(g);
      },
      layout(g) { if (g.s.segs) geo(g); },
      update(g, dt) {
        const s = g.s; s.rt += dt;
        if (REC) { const want = Math.floor(s.rt / 7) % 2; if (want !== s.vw && !s.flip) { s.flip = 0.0001; s.flipTo = want; beep('switch'); } }   // los vídeos: una vista y otra
        if (s.flip) { s.flip += dt / 0.55; if (s.flip >= 0.5 && s.vw !== s.flipTo) s.vw = s.flipTo; if (s.flip >= 1) s.flip = 0; }
        for (const k in s.flash) if ((s.flash[k] -= dt) <= 0) delete s.flash[k];
        if (s.won) return;
        if (s.freeze > 0) {
          s.freeze -= dt;
          if (s.freeze <= 0) { s.freeze = 0; s.missIds = []; if (g.die()) { if (G.afterMiss) G.afterMiss(s, g); } }
          return;
        }
        s.acc += dt; const b = G.beat(g);
        while (s.acc >= b && !s.freeze) { s.acc -= b; const before = new Set(G.lit(s)); G.tick(s, g); beep('tick'); for (const x of G.lit(s)) if (!before.has(x)) s.pop.set(x, s.rt); }
        if (!s.won && s.pts >= G.goal(g)) { s.won = true; setTimeout(() => { if (g.state === 'play') g.win(s.misses === 0 ? 3 : s.misses === 1 ? 2 : 1); }, 600); }
      },
      down(g, p) {
        const s = g.s, D = s.D; if (!D) return;
        const w = D.sw0; if (p.x >= w.x - 6 && p.x <= w.x + w.w + 6 && p.y >= w.y - 6 && p.y <= w.y + w.h + 6) { if (!s.flip) { s.flip = 0.0001; s.flipTo = 1 - s.vw; beep('switch'); try { localStorage.setItem('lcd_view', String(s.flipTo)); } catch (e) {} } return; }
        let best = null, bd = 1e9; for (const b of D.btn) { const d = Math.hypot(p.x - b.x, p.y - b.y); if (d < b.r * 1.5 && d < bd) { bd = d; best = b; } }
        if (!best) {   // fuera de los botones: la mitad de la pantalla por la que se toca
          const bt = D.btn; const near = bt.filter((b) => (p.x < g.W / 2) === (b.side === 'l'));
          if (near.length === 1) best = near[0]; else if (near.length > 1) { near.sort((a, b2) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(p.x - b2.x, p.y - b2.y)); best = near[0]; }
        }
        if (best) press(g, best.id, true);
      },
      key(g, k, on) {
        if (!on) return; const ids = (G.buttons || [{ id: 'L' }, { id: 'R' }]).map((b) => b.id);
        const m = G.keys ? G.keys(k, g.s) : ({ ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D', ' ': 'A', Enter: 'A' })[k];
        if (k === 'v' || k === 'V') { const s = g.s; if (!s.flip) { s.flip = 0.0001; s.flipTo = 1 - s.vw; beep('switch'); } return; }
        if (m && ids.includes(m)) press(g, m, true);
      },
      demo(g) {
        const s = g.s; if (!s.D || s.freeze > 0) return { wait: 0.1 };
        const id = G.ai ? G.ai(s, g) : null; if (!id) return { wait: 0.08 };
        const b = s.D.btn.find((x) => x.id === id); if (!b) return { wait: 0.1 };
        const k = { L: 'ArrowLeft', R: 'ArrowRight', U: 'ArrowUp', D: 'ArrowDown', A: ' ' }[id];
        if (!k) { press(g, id); return { wait: 0.1 }; }   // los botones de cuatro (Alcantarillas): directo
        return { key: k, dur: 0.05, after: 0.06 };
      },
      draw(g, ctx) {
        const s = g.s, D = s.D; if (!D) return;
        const hd = s.vw === 1, fl = 1;
        // fondo de la habitación
        const bg = ctx.createLinearGradient(0, 0, 0, g.H); bg.addColorStop(0, hd ? '#1b1f3a' : '#3a2f28'); bg.addColorStop(1, hd ? '#0b0d1c' : '#1d1612'); ctx.fillStyle = bg; ctx.fillRect(0, 0, g.W, g.H);
        ctx.save(); ctx.translate(g.W / 2, D.y + D.h / 2); ctx.scale(Math.max(0.02, fl), 1); ctx.translate(-g.W / 2, -(D.y + D.h / 2));
        if (hd) drawHD(g, ctx, s, D); else drawClassic(g, ctx, s, D);
        ctx.restore();
        drawSwitch(ctx, s, D.sw0, hd);
        if (s.flip) staticFx(g, ctx, s, D);
      },
    };
    function litSet(s) { const on = new Set(G.lit(s)); if (s.freeze > 0 && s.missIds.length && Math.floor(s.freeze * 5) % 2 === 0) for (const id of s.missIds) on.delete(id); else if (s.freeze > 0) for (const id of s.missIds) on.add(id); return on; }
    function drawButtons(ctx, s, D, hd) {
      for (const b of D.btn) {
        const pr = s.flash[b.id] > 0, yy = b.y + (pr ? 2 : 0);
        if (hd) {
          ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(b.x, b.y + 4, b.r, 0, 7); ctx.fill();
          ctx.fillStyle = pr ? '#3b3f4a' : '#24272f'; ctx.beginPath(); ctx.arc(b.x, yy, b.r, 0, 7); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2; ctx.stroke();
          A.txt(ctx, b.label || b.id, b.x, yy + 1, b.r * 0.7, '#e9ecf5', 'center', 900);
        } else {
          ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.arc(b.x, b.y + 4, b.r, 0, 7); ctx.fill();
          const gr = ctx.createRadialGradient(b.x - b.r * 0.3, yy - b.r * 0.35, b.r * 0.1, b.x, yy, b.r); gr.addColorStop(0, pr ? '#e0624f' : '#ff8a6b'); gr.addColorStop(1, pr ? '#8c2416' : '#b8321f');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(b.x, yy, b.r, 0, 7); ctx.fill();
          ctx.strokeStyle = 'rgba(40,10,5,.6)'; ctx.lineWidth = 2; ctx.stroke();
          if (b.label) A.txt(ctx, b.label, b.x, b.y + b.r + 14, 11, 'rgba(60,45,30,.85)', 'center', 900);
        }
      }
    }
    function drawClassic(g, ctx, s, D) {
      // la carcasa: placa metalizada con marco de color y el nombre impreso
      ctx.fillStyle = 'rgba(0,0,0,.45)'; A.rr(ctx, D.x + 3, D.y + 6, D.w, D.h, 22); ctx.fill();
      ctx.fillStyle = G.shell || '#9e2b25'; A.rr(ctx, D.x, D.y, D.w, D.h, 22); ctx.fill();
      const pl = ctx.createLinearGradient(D.x, D.y, D.x + D.w, D.y + D.h); pl.addColorStop(0, '#e6e2d6'); pl.addColorStop(0.5, '#c9c4b4'); pl.addColorStop(1, '#dcd7c8');
      ctx.fillStyle = pl; A.rr(ctx, D.x + 8, D.y + 8, D.w - 16, D.h - 16, 16); ctx.fill();
      // marco de la pantalla
      const m = 10; ctx.fillStyle = '#2b2a2a'; A.rr(ctx, D.sx - m, D.sy - m, D.sw + 2 * m, D.sh + 2 * m, 8); ctx.fill();
      const gl = ctx.createLinearGradient(0, D.sy, 0, D.sy + D.sh); gl.addColorStop(0, GLASS[0]); gl.addColorStop(1, GLASS[1]); ctx.fillStyle = gl; ctx.fillRect(D.sx, D.sy, D.sw, D.sh);
      ctx.save(); ctx.beginPath(); ctx.rect(D.sx, D.sy, D.sw, D.sh); ctx.clip();
      const V = makeV(ctx, s, 'rgba(28,38,20,.34)', false);
      if (G.decor) G.decor(V, false, s);
      const on = litSet(s); for (const sg of s.segs) drawSeg(ctx, s, sg, on.has(sg.id), false);
      // marcador y fallos, como en las de verdad
      const k = vk(s); seg7(ctx, String(g.score % 10000).padStart(4, ' '), D.sx + D.sw - 6 * k, D.sy + 4 * k, 13 * k, INK, 'rgba(28,38,20,.07)');
      A.txt(ctx, 'MISS', D.sx + 6 * k, D.sy + 7 * k, 5 * k, s.misses ? INK : 'rgba(28,38,20,.1)', 'left', 900);
      for (let i = 0; i < 3; i++) A.txt(ctx, '✕', D.sx + (24 + i * 7) * k, D.sy + 7.4 * k, 6 * k, i < 3 - g.lives ? INK : 'rgba(28,38,20,.08)', 'center', 900);
      A.txt(ctx, g.mode === 'hard' ? 'GAME B' : 'GAME A', D.sx + 6 * k, D.sy + 14 * k, 4.5 * k, INK, 'left', 900);
      const rf = ctx.createLinearGradient(D.sx, D.sy, D.sx + D.sw, D.sy + D.sh); rf.addColorStop(0, 'rgba(255,255,255,.22)'); rf.addColorStop(0.35, 'rgba(255,255,255,0)'); ctx.fillStyle = rf; ctx.fillRect(D.sx, D.sy, D.sw, D.sh);
      ctx.restore();
      // rótulos impresos
      const lab = A.L(G.label || ''), ly = D.land ? D.sy - 22 : D.sy + D.sh + 26;
      if (D.land && !G.stack) { const lx = (D.zone.l[0] + D.zone.l[1]) / 2; A.txt(ctx, lab, lx, D.sy + 16, Math.min(13, (D.zone.l[1] - D.zone.l[0]) / Math.max(6, lab.length) * 1.5), G.shell || '#9e2b25', 'center', 900); A.txt(ctx, 'LCD GAME', lx, D.sy + 32, 9, '#5a5246', 'center', 900); }
      else if (!D.land) {
        A.txt(ctx, lab, g.W / 2, D.sy + D.sh + 24, 15, G.shell || '#9e2b25', 'center', 900);
        A.txt(ctx, 'LCD GAME & TIME', g.W / 2, D.sy + D.sh + 42, 10, '#6d6456', 'center', 900);
        ctx.fillStyle = 'rgba(60,50,40,.35)'; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(D.x + D.w - 34 + j * 9 - 9, D.mid - 18 + i * 9, 2.2, 0, 7); ctx.fill(); }
      }
      drawButtons(ctx, s, D, false);
    }
    function drawHD(g, ctx, s, D) {
      // la consola moderna: dos mandos de color a los lados y la pantalla en el centro
      const r = Math.min(D.h, D.w) * 0.16;
      ctx.fillStyle = 'rgba(0,0,0,.5)'; A.rr(ctx, D.x + 3, D.y + 8, D.w, D.h, r); ctx.fill();
      if (D.land) {
        const gw = (D.w - D.sw) / 2 - 6;
        ctx.fillStyle = '#00a6e0'; A.rr(ctx, D.x, D.y, gw + r, D.h, r); ctx.fill();
        ctx.fillStyle = '#ff3d4f'; A.rr(ctx, D.x + D.w - gw - r, D.y, gw + r, D.h, r); ctx.fill();
        ctx.fillStyle = '#2a2d36'; A.rr(ctx, D.x + gw, D.y, D.w - 2 * gw, D.h, 10); ctx.fill();
      } else {
        ctx.fillStyle = '#2a2d36'; A.rr(ctx, D.x, D.y, D.w, D.h, r * 0.6); ctx.fill();
        const zy = D.zone.y[0] - 6, zh = D.y + D.h - zy;
        ctx.fillStyle = '#00a6e0'; A.rr(ctx, D.x, zy, D.w / 2 - 3, zh, r * 0.6); ctx.fill();
        ctx.fillStyle = '#ff3d4f'; A.rr(ctx, D.x + D.w / 2 + 3, zy, D.w / 2 - 3, zh, r * 0.6); ctx.fill();
      }
      ctx.fillStyle = '#0d0f14'; A.rr(ctx, D.sx - 6, D.sy - 6, D.sw + 12, D.sh + 12, 10); ctx.fill();
      if (!D.land) { A.txt(ctx, A.L(G.label || ''), g.W / 2, D.sy + D.sh + 26, 16, '#ffffff', 'center', 900); A.txt(ctx, '★ HD EDITION ★', g.W / 2, D.sy + D.sh + 44, 10, '#ffe066', 'center', 900); }
      ctx.save(); ctx.beginPath(); A.rr(ctx, D.sx, D.sy, D.sw, D.sh, 6); ctx.clip();
      const V = makeV(ctx, s, '#fff', true);
      if (G.scene) G.scene(V, s); else { ctx.fillStyle = V.grad('#7ec8ff', '#d6f0ff'); ctx.fillRect(D.sx, D.sy, D.sw, D.sh); }
      if (G.decor) G.decor(V, true, s);
      const on = litSet(s); for (const sg of s.segs) drawSeg(ctx, s, sg, on.has(sg.id), true);
      const k = vk(s);
      ctx.fillStyle = 'rgba(0,0,0,.4)'; A.rr(ctx, D.sx + D.sw - 46 * k, D.sy + 3 * k, 43 * k, 12 * k, 6 * k); ctx.fill();
      A.txt(ctx, String(g.score), D.sx + D.sw - 6 * k, D.sy + 9.5 * k, 7.5 * k, '#ffe066', 'right', 900);
      A.txt(ctx, '❤️'.repeat(Math.max(0, g.lives)), D.sx + D.sw - 49 * k, D.sy + 9.5 * k, 6 * k, '#fff', 'right', 900);
      const bar = Math.min(1, s.pts / G.goal(g)); ctx.fillStyle = 'rgba(0,0,0,.35)'; A.rr(ctx, D.sx + 5 * k, D.sy + D.sh - 6 * k, D.sw - 10 * k, 3 * k, 1.5 * k); ctx.fill();
      ctx.fillStyle = '#69db7c'; A.rr(ctx, D.sx + 5 * k, D.sy + D.sh - 6 * k, (D.sw - 10 * k) * bar, 3 * k, 1.5 * k); ctx.fill();
      if (s.freeze > 0) { ctx.fillStyle = 'rgba(255,40,60,' + (0.18 + 0.12 * Math.sin(s.rt * 20)) + ')'; ctx.fillRect(D.sx, D.sy, D.sw, D.sh); }
      ctx.restore();
      drawButtons(ctx, s, D, true);
    }
    /* el cambio de vista: interferencia de tele vieja (nieve, franjas que se desplazan, una barra que baja y algo de color) */
    const NOISE = [];
    function noiseTile() {
      if (NOISE.length < 4) { const c = document.createElement('canvas'); c.width = 160; c.height = 120; const x = c.getContext('2d'), im = x.createImageData(160, 120);
        for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255 | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
        x.putImageData(im, 0, 0); NOISE.push(c); }
      return NOISE[Math.floor(Math.random() * NOISE.length)];
    }
    function staticFx(g, ctx, s, D) {
      const a = Math.sin(Math.PI * Math.min(1, s.flip)), cv = ctx.canvas, dpr = A.dpr;
      const x0 = D.x - 6, y0 = D.y - 6, w = D.w + 12, h = D.h + 12;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      // franjas horizontales desplazadas (la imagen «se rompe»)
      const n = 3 + Math.floor(a * 9);
      for (let i = 0; i < n; i++) { const sy = (y0 + Math.random() * h) * dpr, sh = (4 + Math.random() * 26) * dpr, off = (Math.random() - 0.5) * 70 * a * dpr; try { ctx.drawImage(cv, x0 * dpr, sy, w * dpr, sh, x0 * dpr + off, sy, w * dpr, sh); } catch (e) {} }
      ctx.restore();
      ctx.save(); ctx.beginPath(); A.rr(ctx, x0, y0, w, h, 22); ctx.clip();
      // nieve
      ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 0.15 + 0.75 * a; ctx.drawImage(noiseTile(), x0, y0, w, h);
      // barra clara que baja y líneas de barrido
      ctx.globalAlpha = 0.35 * a; const by = y0 + ((s.flip * 2.3) % 1) * h; const gr = ctx.createLinearGradient(0, by - 40, 0, by + 40); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gr; ctx.fillRect(x0, by - 40, w, 80);
      ctx.globalAlpha = 0.25 * a; ctx.fillStyle = '#000'; for (let yy = y0; yy < y0 + h; yy += 3) ctx.fillRect(x0, yy, w, 1);
      ctx.globalAlpha = 0.18 * a; ctx.fillStyle = Math.random() < 0.5 ? '#ff2d6f' : '#2de1ff'; ctx.fillRect(x0, y0, w, h);
      ctx.restore();
    }
    function drawSwitch(ctx, s, w, hd) {
      const t = s.flip ? (s.flipTo ? s.flip : 1 - s.flip) : s.vw, r = w.h / 2;
      ctx.fillStyle = 'rgba(0,0,0,.45)'; A.rr(ctx, w.x, w.y, w.w, w.h, r); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1.5; A.rr(ctx, w.x, w.y, w.w, w.h, r); ctx.stroke();
      const kx = w.x + r + (w.w - 2 * r) * t;
      A.txt(ctx, 'LCD', w.x + w.w * 0.27, w.y + r + 1, 12, t < 0.5 ? '#c9d3a6' : 'rgba(255,255,255,.45)', 'center', 900);
      A.txt(ctx, 'HD', w.x + w.w * 0.75, w.y + r + 1, 12, t >= 0.5 ? '#ffe066' : 'rgba(255,255,255,.45)', 'center', 900);
      ctx.fillStyle = t >= 0.5 ? 'rgba(255,61,79,.55)' : 'rgba(201,211,166,.35)'; ctx.beginPath(); ctx.arc(kx, w.y + r, r - 4, 0, 7); ctx.fill();
    }
    return def;
  };
  const L0 = A.lcd.L = {};
  L0.beep = beep; L0.VW = VW; L0.VH = VH;
  /* un emoji dentro de un segmento dibujado a mano: silueta en la clásica, a color en la moderna */
  L0.icon = (ctx, e, x, y, px, color, hd, flip) => { px = Math.max(4, Math.round(px)); if (hd) A.emoji(ctx, e, x, y, px, { flip }); else { const im = silhouette(e, px, color, flip); ctx.drawImage(im, x - im.lw / 2, y - im.lw / 2, im.lw, im.lw); } };
  /* puntos de una trayectoria en arco (de a a b, con la cima en «peak»): n pasos */
  L0.arc = (ax, ay, bx, by, peak, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n; o.push([ax + (bx - ax) * t, ay + (by - ay) * t - 4 * (Math.min(ay, by) - peak) * t * (1 - t)]); } return o; };
})();
