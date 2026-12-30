#!/usr/bin/env python3
"""Solitarios de parejas y pirámides (familia «Pyramid & Pair Removal» de solitaire.db).

La base de datos describe mal estos juegos (formas de pirámide, reglas de parejas con códigos), así que aquí las reglas
van escritas a mano, juego a juego, sobre el motor de cartas (pwa/cartas.js: V.pair, montones 'grid' con cov, 'disc').
Tres tipos:
  piramide  pirámide (o triángulo al revés) de cartas que se tapan unas a otras, con mazo y descarte
  rejilla   N cartas boca arriba; al quitar una pareja, los huecos se rellenan solos con el mazo
  columnas  columnas repartidas; se quitan parejas de las cartas de arriba, sin mazo
Uso:  python3 herramientas/solitarios_parejas.py   → herramientas/src/<id>.js y herramientas/solitarios_parejas.json
Después, la primera vez:  php herramientas/arcade.php nuevo <id> coleccion=soli categoria=soli-golf control=tocar tv=cursor …
"""
import json, os, hashlib, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# reglas de pareja: (código JS de pair(a, b), código JS de single(c) o None, texto es, texto en)
RULES = {
    'sum13': ("R(a) + R(b) === 13", "R(c) === 13", 'quitando <b>parejas que sumen 13</b> (A vale 1, J 11, Q 12 y K 13; la K se va sola)', 'by removing <b>pairs that add up to 13</b> (A is 1, J 11, Q 12 and K 13; a K goes by itself)'),
    'sum11': ("R(a) + R(b) === 11", "R(c) > 10", 'quitando <b>parejas que sumen 11</b> (A vale 1); las <b>figuras</b> (J, Q, K) se van solas', 'by removing <b>pairs that add up to 11</b> (A is 1); <b>face cards</b> (J, Q, K) go by themselves'),
    'sum14': ("R(a) + R(b) === 14", None, 'quitando <b>parejas que sumen 14</b> (A vale 1, J 11, Q 12 y K 13)', 'by removing <b>pairs that add up to 14</b> (A is 1, J 11, Q 12 and K 13)'),
    'sum10': ("R(a) + R(b) === 10 || (R(a) >= 10 && R(a) === R(b))", None, 'quitando <b>parejas que sumen 10</b> (A vale 1) o <b>parejas iguales</b> de dieces, J, Q o K', 'by removing <b>pairs that add up to 10</b> (A is 1) or <b>matching pairs</b> of tens, Js, Qs or Ks'),
    'sum9': ("R(a) + R(b) === 9 || (R(a) >= 9 && R(a) === R(b))", None, 'quitando <b>parejas que sumen 9</b> (A vale 1) o <b>parejas iguales</b> del 9 al K', 'by removing <b>pairs that add up to 9</b> (A is 1) or <b>matching pairs</b> from 9 to K'),
    'same': ("R(a) === R(b)", None, 'quitando <b>parejas del mismo número</b>', 'by removing <b>pairs of the same rank</b>'),
    'next': ("Math.abs(R(a) - R(b)) === 1 || Math.abs(R(a) - R(b)) === 12", None, 'quitando <b>parejas de números seguidos</b>, de un número más o menos (la K y el A también van juntos)', 'by removing <b>pairs of consecutive ranks</b>, one higher or lower (K and A also go together)'),
    'suit11': ("S(a) === S(b) && R(a) + R(b) === 11", "R(c) > 10", 'quitando <b>parejas del mismo palo que sumen 11</b> (A vale 1); las <b>figuras</b> se van solas', 'by removing <b>same-suit pairs that add up to 11</b> (A is 1); <b>face cards</b> go by themselves'),
}

GAMES = [
    # id, título es, título en, emoji, origen, tipo, regla, opciones
    ('piramideoscura', 'Pirámide oscura', 'Dark Pyramid', '🌑', 'Dark Pyramid', 'piramide', 'sum13', {'rows': 7, 'down': True, 'draw': 1, 'redeals': 2}),
    ('reytut', 'El rey Tut', 'King Tut', '🗿', 'King Tut', 'piramide', 'sum13', {'rows': 7, 'draw': 3, 'redeals': 'Infinity'}),
    ('triangulo', 'El triángulo', 'Triangle', '🔻', 'Triangle', 'piramide', 'sum13', {'rows': 7, 'inv': True, 'draw': 1, 'redeals': 1}),
    ('triangulodelonce', 'Triángulo del once', 'Eleven Triangle', '🔽', 'Eleven Triangle', 'piramide', 'sum11', {'rows': 7, 'inv': True, 'draw': 1, 'redeals': 1}),
    ('piramidedoble', 'Pirámide doble', 'Double Pyramid', '🏜️', 'Double Pyramid', 'piramide', 'sum13', {'rows': 9, 'decks': 2, 'draw': 1, 'redeals': 2}),
    ('giza', 'Guiza', 'Giza', '🐪', 'Giza', 'piramide', 'sum13', {'rows': 7, 'cols': 8, 'colcards': 3}),
    ('keops', 'Keops', 'Cheops', '🏺', 'Cheops', 'piramide', 'next', {'rows': 7, 'draw': 1, 'redeals': 1}),
    ('piramidedelonce', 'Pirámide del once', 'Eleven Pyramid', '🔼', 'Pyramid (elevens)', 'piramide', 'sum11', {'rows': 7, 'draw': 1, 'redeals': 2}),
    ('trece', 'Treces', 'Thirteens', '🔢', 'Thirteens', 'rejilla', 'sum13', {'n': 10}),
    ('parejassimples', 'Parejas simples', 'Simple Pairs', '👯', 'Simple Pairs', 'rejilla', 'same', {'n': 9}),
    ('decenas', 'Decenas', 'Tens', '🔟', 'Tens', 'rejilla', 'sum10', {'n': 13}),
    ('bloquediez', 'Bloque diez', 'Block Ten', '🧱', 'Block Ten', 'rejilla', 'sum10', {'n': 9}),
    ('nueves', 'Nueves', 'Nines', '9️⃣', 'Nines', 'rejilla', 'sum9', {'n': 9}),
    ('oncesdelpalo', 'Onces del mismo palo', 'Suit Elevens', '♣️', 'Suit Elevens', 'rejilla', 'suit11', {'n': 15}),
    ('catorcefuera', 'Catorce fuera', 'Fourteen Out', '🎱', 'Fourteen Out', 'columnas', 'sum14', {'cols': 12}),
    ('parejaspacientes', 'Parejas pacientes', 'Patient Pairs', '🧘', 'Patient Pairs', 'columnas', 'same', {'cols': 13}),
    ('isabel', 'Isabel', 'Isabel', '👑', 'Isabel', 'columnas', 'same', {'cols': 13, 'down': True}),
    ('diezfuera', 'Diez fuera', 'Tens Out', '🎳', 'Tens Out', 'columnas', 'sum10', {'cols': 12}),
]
FELT = [('#c27c0e', '#4a2a03'), ('#0b7285', '#06323a'), ('#862e9c', '#3a0f47'), ('#2b8a3e', '#0b3d1a'), ('#a61e4d', '#4a0b22'), ('#364fc7', '#141e55')]
BACK = [('#d9480f', '#7a2304'), ('#1f3a8a', '#0f1f4d'), ('#1b5e3a', '#0b2e1c'), ('#5f3dc4', '#2b1873')]
ACC = ['#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc', '#ff8787']
js = lambda v: json.dumps(v, ensure_ascii=False)

def build(g):
    gid, tes, ten, emo, origin, kind, rule, o = g
    pr, sg, r_es, r_en = RULES[rule]
    h = int(hashlib.md5(gid.encode()).hexdigest(), 16); felt, back, acc = FELT[h % len(FELT)], BACK[(h >> 3) % len(BACK)], ACC[(h >> 6) % len(ACC)]
    decks = o.get('decks', 1); tot = 52 * decks
    pair = f"pair: (a, b) => {{ const R = Arcade.cartas.R, S = Arcade.cartas.S; return {pr}; }},"
    single = f" single: (c) => {{ const R = Arcade.cartas.R; return {sg}; }}," if sg else ''
    es, en = [], []
    if kind == 'piramide':
        n = o['rows']; inv = o.get('inv'); ncard = n * (n + 1) // 2
        shape = 'triángulo boca abajo' if inv else 'pirámide'; shape_en = 'upside-down triangle' if inv else 'pyramid'
        es.append(f'Desmonta el <b>{shape}</b> de {ncard} cartas {r_es}.'); en.append(f'Take apart the <b>{shape_en}</b> of {ncard} cards {r_en}.')
        es.append('Solo se pueden usar las cartas <b>libres</b>, las que no tienen ninguna encima.'); en.append('Only <b>free</b> cards, with nothing on top, can be used.')
        if o.get('down'): es.append('Están boca abajo salvo la fila de abajo: se dan la vuelta solas al quedar libres.'); en.append('They are face down except the bottom row: they turn over by themselves when they become free.')
        if inv: es.append('Al revés que en la pirámide, aquí la carta libre del principio es la de abajo del todo.'); en.append('Unlike the pyramid, the first free card here is the one right at the bottom.')
        if o.get('cols'):
            es.append(f'Debajo hay {o["cols"]} columnas de {o["colcards"]} cartas a la vista: su carta de arriba también vale para hacer pareja. No hay mazo.'); en.append(f'Below are {o["cols"]} columns of {o["colcards"]} face-up cards: their top card also counts for pairs. There is no stock.')
        else:
            d = o['draw']; rd = o['redeals']
            a_es = 'de una en una' if d == 1 else 'de tres en tres'; a_en = 'one at a time' if d == 1 else 'three at a time'
            v_es = 'las veces que quieras' if rd == 'Infinity' else 'una vez' if rd == 1 else f'{rd} veces'; v_en = 'as often as you like' if rd == 'Infinity' else 'once' if rd == 1 else f'{rd} times'
            es.append(f'La carta de arriba del descarte también vale. Toca el mazo para sacar cartas {a_es}; puedes darle la vuelta {v_es}.'); en.append(f'The top card of the waste also counts. Tap the stock to draw cards {a_en}; you can turn it over {v_en}.')
        if decks == 2: es.insert(0, 'Se juega con <b>dos barajas</b>.'); en.insert(0, 'It is played with <b>two decks</b>.')
        # montones y colocación
        piles = f"""piles: () => {{
        const L = [], N = {n}, INV = {js(bool(inv))}, at = {{}};
        for (let r = 0; r < N; r++) for (let c = 0; c < (INV ? N - r : r + 1); c++) {{ at[r + ',' + c] = L.length; L.push({{ k: 'grid', r, c }}); }}
        L.forEach((d) => {{ d.cov = (INV ? [[d.r + 1, d.c - 1], [d.r + 1, d.c]] : [[d.r + 1, d.c], [d.r + 1, d.c + 1]]).map(([r, c]) => at[r + ',' + c]).filter((j) => j != null); }});
        return L.concat(P.mk([{"['tab', " + str(o['cols']) + "]" if o.get('cols') else "['stock', 1], ['waste', 1]"}, ['disc', 1, {{ hide: true }}]]));
      }},"""
        deal = f"""deal(st, D, deck) {{ let k = 0; const N = {n};
        D.forEach((d, i) => {{ if (d.k === 'grid') st.p[i].push({'d.r < N - 1 ? P.down(deck[k++]) : deck[k++]' if o.get('down') else 'deck[k++]'}); }});
        {"P.of(D, 'tab').forEach((i) => { for (let q = 0; q < " + str(o.get('colcards', 0)) + "; q++) st.p[i].push(deck[k++]); });" if o.get('cols') else ''}
        const sk = P.of(D, 'stock')[0]; if (sk != null) while (k < deck.length) st.p[sk].push(P.down(deck[k++])); }},"""
        place = f"""place(g, s, D, y0) {{
        const N = {n}, INV = {js(bool(inv))}, extra = {o.get('cols', 0)}, avail = g.bot - y0 - 12, gap = 0.05;
        const rowsH = 1 + (N - 1) * 0.52 + (extra ? 1.25 + {o.get('colcards', 0)} * 0.28 : 1.25);
        const cw = Math.min((g.W - 16) / Math.max(N + 0.3, extra * 1.08), avail / (1.4 * rowsH), 90); s.cw = cw; const ch = cw * 1.4;
        D.forEach((d) => {{ if (d.k !== 'grid') return; const nr = INV ? N - d.r : d.r + 1; d.x = g.W / 2 - (nr * cw + (nr - 1) * cw * gap) / 2 + d.c * cw * (1 + gap); d.y = y0 + d.r * ch * 0.52; }});
        const yb = y0 + (N - 1) * ch * 0.52 + ch * 1.25;
        P.of(D, 'tab').forEach((i, q) => {{ const d = D[i]; d.x = g.W / 2 - (extra * cw * 1.08) / 2 + q * cw * 1.08; d.y = yb; d.step = 0.28; }});
        D.forEach((d) => {{ if (d.k === 'stock') {{ d.x = g.W / 2 - cw * 1.3; d.y = yb; }} if (d.k === 'waste') {{ d.x = g.W / 2 + cw * 0.1; d.y = yb; }} if (d.k === 'disc') {{ d.x = g.W - cw - 8; d.y = yb; }} }});
      }},"""
        stock = '' if o.get('cols') else f"stock: {{ to: 'waste', n: {o['draw']}, redeals: {o['redeals']} }}, "
        won = "won: (st, D) => D.every((d, i) => d.k !== 'grid' || !st.p[i].length),"
        status = "status: (st, D) => Arcade.T('Quedan: ', 'Left: ') + D.filter((d, i) => d.k === 'grid' && st.p[i].length).length,"
        goal_es = f'🎯 Objetivo: desmontar el {shape} {r_es}. Toca una carta y luego su pareja. Solo valen las cartas que no tienen otra encima.'
        goal_en = f'🎯 Goal: take the {shape_en} apart {r_en}. Tap a card and then its partner. Only cards with nothing on top count.'
        tag_es, tag_en = {'sum13': ('Parejas que suman 13', 'Pairs that add up to 13'), 'sum11': ('Parejas que suman 11', 'Pairs that add up to 11'), 'next': ('Parejas de números seguidos', 'Pairs of consecutive ranks')}[rule]
        if o.get('down'): tag_es, tag_en = tag_es + ' a oscuras', tag_en + ' in the dark'
    elif kind == 'rejilla':
        n = o['n']
        es.append(f'Hay {n} cartas boca arriba. Ve vaciando el mazo {r_es}.'); en.append(f'There are {n} cards face up. Work through the whole deck {r_en}.')
        es.append('Cada hueco que dejas se <b>rellena solo</b> con una carta del mazo. Ganas cuando no queda ninguna carta.'); en.append('Every gap you leave <b>refills itself</b> with a card from the stock. You win when no cards are left.')
        piles = f"piles: () => P.mk([['stock', 1], ['tab', {n}, {{ fan: 'none' }}], ['disc', 1, {{ hide: true }}]]),"
        deal = f"deal(st, D, deck) {{ const t = P.of(D, 'tab'); let k = 0; t.forEach((i) => st.p[i].push(deck[k++])); const sk = P.of(D, 'stock')[0]; while (k < deck.length) st.p[sk].push(P.down(deck[k++])); }},"
        place = f"""place(g, s, D, y0) {{
        const n = {n}, land = g.W > g.H * 1.1, cols = land ? Math.min(n, 8) : (n <= 10 ? 5 : n <= 13 ? 5 : 5), rows = Math.ceil(n / cols), avail = g.bot - y0 - 12;
        const cw = Math.min((g.W - 20) / (cols + 0.6), avail / (1.4 * (rows + 1.3)), 96); s.cw = cw; const ch = cw * 1.4, gx = cw * 1.12, gy = ch * 1.08;
        D.forEach((d) => {{ if (d.k === 'stock') {{ d.x = g.W / 2 - cw / 2; d.y = y0; }} if (d.k === 'disc') {{ d.x = g.W - cw - 8; d.y = y0; }} }});
        P.of(D, 'tab').forEach((i, q) => {{ const d = D[i], r = Math.floor(q / cols), inRow = Math.min(cols, n - r * cols), c = q % cols; d.x = g.W / 2 - (inRow * gx - (gx - cw)) / 2 + c * gx; d.y = y0 + ch * 1.25 + r * gy; }});
      }},"""
        stock = "tab: { build: 'none', move: 'one', empty: 'none', autoFill: 'stock' }, onStock() {}, canStock: () => false, "
        won = f"won: (st, D) => st.p[P.of(D, 'disc')[0]].length >= {tot},"
        status = "status: (st, D) => Arcade.T('Mazo: ', 'Stock: ') + st.p[P.of(D, 'stock')[0]].length,"
        goal_es = f'🎯 Objetivo: quedarte sin cartas {r_es}. Toca una carta y luego su pareja; los huecos se rellenan solos con el mazo.'
        goal_en = f'🎯 Goal: run out of cards {r_en}. Tap a card and then its partner; gaps refill themselves from the stock.'
        tag_es, tag_en = {'sum13': ('Parejas que suman 13', 'Pairs that add up to 13'), 'same': ('Parejas iguales', 'Matching pairs'), 'sum10': ('Parejas que suman 10', 'Pairs that add up to 10'), 'sum9': ('Parejas que suman 9', 'Pairs that add up to 9'), 'suit11': ('Once del mismo palo', 'Eleven in one suit')}[rule]
        tag_es += f' con {n} cartas'; tag_en += f' with {n} cards'
    else:   # columnas
        n = o['cols']; per = [tot // n + (1 if i < tot % n else 0) for i in range(n)]
        es.append(f'Las cartas se reparten en {n} columnas. Déjalas vacías {r_es}.'); en.append(f'The cards are dealt into {n} columns. Clear them all {r_en}.')
        es.append('Solo vale la <b>carta de arriba</b> de cada columna.' + (' Las de debajo están boca abajo y se dan la vuelta solas.' if o.get('down') else '')); en.append('Only the <b>top card</b> of each column counts.' + (' The ones underneath are face down and turn over by themselves.' if o.get('down') else ''))
        piles = f"piles: () => P.mk([['tab', {n}], ['disc', 1, {{ hide: true }}]]),"
        ds = [('D' * (p - 1) + 'U') if o.get('down') else 'U' * p for p in per]
        deal = f"deal: (st, D, deck) => P.dealStd(st, D, deck, {js({'ds': ds})}),"
        place = "place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),"
        stock = "tab: { build: 'none', move: 'one', empty: 'none' }, "
        won = "won: (st, D) => P.of(D, 'tab').every((i) => !st.p[i].length),"
        status = "status: (st, D) => Arcade.T('En la mesa: ', 'On the table: ') + P.of(D, 'tab').reduce((a, i) => a + st.p[i].length, 0),"
        goal_es = f'🎯 Objetivo: vaciar todas las columnas {r_es}. Toca una carta y luego su pareja. Solo valen las cartas de arriba.'
        goal_en = f'🎯 Goal: clear every column {r_en}. Tap a card and then its partner. Only top cards count.'
        tag_es, tag_en = {'sum14': ('Parejas que suman 14', 'Pairs that add up to 14'), 'same': ('Parejas iguales', 'Matching pairs'), 'sum10': ('Parejas que suman 10', 'Pairs that add up to 10')}[rule]
        tag_es += f' en {n} columnas'; tag_en += f' in {n} columns'
    es.append('<b>Toca</b> una carta y luego su pareja, o arrastra una encima de la otra. 💡 te da una pista y ↩️ deshace.'); en.append('<b>Tap</b> a card and then its partner, or drag one onto the other. 💡 gives a hint and ↩️ undoes.')
    src = f"""// {tes}|{felt[1]}
// @cartas
// Generado con herramientas/solitarios_parejas.py
(function () {{
  const P = Arcade.paciencia;
  const V = {{
    {('decks: ' + str(decks) + ', ') if decks > 1 else ''}{stock}autoSafe: false, autoFinish: false, planHint: true, demoBudget: 3000, solvable: true, solveTries: 6, solveBudget: 3000,
    {pair}{single}
    {piles}
    {deal}
    {won}
    {place}
    {status}
    tutGoal: Arcade.T({js(re.sub('</?b>', '', goal_es))}, {js(re.sub('</?b>', '', goal_en))}),
    demoSay: Arcade.T({js(tag_es)}, {js(tag_en)}), felt: {js(list(felt))}, back: {js(list(back))},
  }};
  Arcade.game({{
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: {js(tag_es)}, deco: {js(['🃏', emo, '♠️', '♥️', '♦️', '♣️'])}, font: 'serif', bg: {js(list(felt))},
    music: {{ mode: 'major', bpm: {72 + h % 14}, wave: 'sine', style: 'chill', root: {55 + h % 8} }}, voice: {{ wave: 'sine', mul: 1.2, echo: 0.4 }},
    /*EN*/ en: {{ title: {js(ten)}, tag: {js(tag_en)}, help: {js(' '.join(en))}, tvHelp: 'D-pad to a card · OK moves it.', dict: {{ 'Quedan: ': 'Left: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ' }} }},
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: '{gid}', title: {js(tes)}, emoji: '{emo}', color: '{acc}', origin: {js(origin)},
    help: {js(' '.join(es))},
    lives: 0, levels: 0, cap: 20,
  }});
}})();
"""
    open(f'{R}/herramientas/src/{gid}.js', 'w').write(src)
    return {'id': gid, 'cat': 'soli-golf', 'desc_es': f'Solitario de parejas: {tag_es[0].lower() + tag_es[1:]}.', 'desc_en': f'Pairs solitaire: {tag_en[0].lower() + tag_en[1:]}.'}

if __name__ == '__main__':
    out = [build(g) for g in GAMES]
    json.dump(out, open(os.path.join(R, 'herramientas', 'solitarios_parejas.json'), 'w'), ensure_ascii=False, indent=0)
    print(len(out), 'solitarios de parejas')
