#!/usr/bin/env python3
"""Solitarios de mesa en dos partes (solitaire.db: juegos con dos «tableaus» de reglas distintas).

Cada parte de la mesa son montones 'tab' con reglas propias (d.tb en pwa/cartas.js: build, move, empty, max, accept)
y su texto para el tutorial (d.tbSay). Las reglas van escritas a mano, juego a juego, a partir de la base de datos.
Uso:  python3 herramientas/solitarios_dosmesas.py   → herramientas/src/<id>.js y herramientas/solitarios_dosmesas.json
Después, la primera vez:  php herramientas/arcade.php nuevo <id> coleccion=soli categoria=… control=tocar tv=cursor …
"""
import json, os, hashlib
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
js = lambda v: json.dumps(v, ensure_ascii=False)
FELT = [('#1c8f52', '#08381f'), ('#0b7285', '#06323a'), ('#862e9c', '#3a0f47'), ('#c27c0e', '#4a2a03'), ('#a61e4d', '#4a0b22'), ('#364fc7', '#141e55')]
BACK = [('#1f3a8a', '#0f1f4d'), ('#d9480f', '#7a2304'), ('#1b5e3a', '#0b2e1c'), ('#5f3dc4', '#2b1873')]
ACC = ['#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc', '#ff8787']
T = lambda es, en: f"Arcade.T({js(es)}, {js(en)})"
TRI = lambda n, down=True: [('D' * k if down else 'U' * k) + 'U' for k in range(n)]
HEUR_WAVE = "heur: (st, D) => { const C = Arcade.cartas; let h = 0; D.forEach((d, i) => { const p = st.p[i]; if (d.tb) { h += p.length * 6; return; } let k = p.length - 1; while (k > 0 && C.S(p[k]) === C.S(p[k - 1]) && C.R(p[k]) === C.R(p[k - 1]) - 1) k--; h += k * 4 + (p.length && C.R(p[0]) !== 13 ? 3 : 0); }); return h; },"
WON_WAVE = "won: (st, D) => D.every((d, i) => d.k !== 'tab' || (d.tb ? !st.p[i].length : !st.p[i].length || st.p[i].length === 13)),"
STATUS_WAVE = "status: (st, D) => Arcade.T('Por colocar: ', 'Left to place: ') + D.reduce((a, d, i) => a + (d.tb ? st.p[i].length : 0), 0),"

def batsford(redeals):
    return dict(
        v=f"""decks: 2,
    found: {{"base": 1, "step": 1, "suit": "suit"}},
    tab: {{"build": "alt", "move": "seq", "empty": "K"}},
    stock: {{ to: "waste", n: 1, redeals: {redeals} }},
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 8], ["tab", 10], ["tab", 1, {{ tb: {{ build: 'free', move: 'one', empty: 'K', max: 3, accept: (cs) => cs.length === 1 && Arcade.cartas.R(cs[0]) === 13 }}, tbSay: {T('El almacén de reyes: aquí puedes guardar hasta 3 K para sacarlas cuando haya un hueco en la mesa.', 'The king store: you can keep up to 3 Ks here and bring them out when a column is empty.')}, label: 'K' }}]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {js({'ds': TRI(10) + ['']})}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {{ topTab: 1 }}),
    status: P.autoStatus,""",
        es=['Se juega con <b>dos barajas</b>. Completa las <b>8 bases</b> del A a la K, una por palo.',
            'En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>, y puedes mover juntas las que ya están en orden. En un hueco solo cabe una <b>K</b>.',
            'Arriba tienes un <b>almacén</b> donde guardar hasta <b>3 reyes</b> para sacarlos cuando quede un hueco.',
            'Toca el mazo para sacar las cartas de una en una' + ('; puedes darle la vuelta una vez.' if redeals else '; solo se pasa una vez.')],
        en=['It is played with <b>two decks</b>. Build the <b>8 foundations</b> from A to K, one per suit.',
            'On the table, a card goes on one <b>one rank higher</b> of the <b>opposite colour</b>, and you can move cards that are already in order together. Only a <b>K</b> fits in an empty column.',
            'At the top there is a <b>store</b> where you can keep up to <b>3 kings</b> and bring them out when a column is empty.',
            'Tap the stock to draw cards one at a time' + ('; you can turn it over once.' if redeals else '; it only goes through once.')])

GAMES = [
    ('batsford', 'Batsford', 'Batsford', '🤴', 'Batsford', 'soli-klondike', ('Dos barajas y un almacén de reyes', 'Two decks and a king store'), batsford(0)),
    ('batsforddevuelta', 'Batsford de vuelta', 'Batsford Again', '🔁', 'Batsford Again', 'soli-klondike', ('Almacén de reyes y otra pasada', 'King store and a second pass'), batsford(1)),
    ('sauce', 'El sauce', 'Willow', '🌳', 'Willow', 'soli-klondike', ('Columnas y abanicos de números iguales', 'Columns and fans of equal ranks'), dict(
        v=f"""found: {{"base": 1, "step": 1, "suit": "suit"}},
    tab: {{"build": "alt", "move": "seq", "empty": "any"}},
    piles: () => P.mk([["found", 4], ["tab", 7], ["tab", 4, {{ tb: {{ build: 'rank', move: 'one', empty: 'none' }}, tbSay: {T('Los abanicos: aquí una carta va sobre otra del mismo número, sea del palo que sea. Si uno se vacía, ya no se vuelve a llenar.', 'The fans: here a card goes on another of the same rank, whatever its suit. Once one is empty it cannot be filled again.')} }}]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {js({'ds': TRI(7, False) + ['UUUUUU'] * 4})}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {{ split: 7, splitH: 0.58 }}),
    status: P.autoStatus,""",
        es=['Completa las <b>4 bases</b> del A a la K, una por palo. Todas las cartas empiezan a la vista y no hay mazo.',
            'En las 7 columnas de arriba, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>, y puedes mover juntas las que ya están en orden. Un hueco se llena con cualquier carta.',
            'En los <b>4 abanicos</b> de abajo una carta va sobre otra del <b>mismo número</b>; un abanico vacío ya no se llena.'],
        en=['Build the <b>4 foundations</b> from A to K, one per suit. Every card starts face up and there is no stock.',
            'In the 7 columns at the top, a card goes on one <b>one rank higher</b> of the <b>opposite colour</b>, and you can move cards that are already in order together. Any card can fill an empty column.',
            'In the <b>4 fans</b> below, a card goes on another of the <b>same rank</b>; an empty fan is not filled again.'])),
    ('demoniosyladrones', 'Demonios y ladrones', 'Demons and Thieves', '👹', 'Demons and Thieves', 'soli-canfield', ('Medio Canfield y medio Cuarenta ladrones', 'Half Canfield, half Forty Thieves'), dict(
        v=f"""decks: 2,
    found: {{"base": 1, "step": 1, "suit": "suit", "wrap": true}},
    tab: {{"build": "alt", "move": "seq", "empty": "any"}},
    stock: {{ to: "waste", n: 1, redeals: 2 }},
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 8], ["tab", 4], ["tab", 5, {{ tb: {{ build: 'suit', move: 'seq', empty: 'any' }}, tbSay: {T('Los ladrones: en estas 5 columnas una carta va sobre otra de un número más y del mismo palo, y puedes mover juntas las que ya están en orden.', 'The thieves: in these 5 columns a card goes on one one rank higher of the same suit, and you can move cards that are already in order together.')} }}]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {js({'ds': ['U'] * 4 + ['UUUUUUUU'] * 5, 'fbFirst': True})}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {{ split: 4, splitH: 0.4 }}),
    status: P.autoStatus,""",
        es=['Se juega con <b>dos barajas</b>. Completa las <b>8 bases</b> empezando por el número de la primera carta que sale y siguiendo en círculo (después de la K va el A), una por palo.',
            'La mesa tiene dos mitades: en las <b>4 columnas de arriba</b> (los demonios) una carta va sobre otra de un número más y de <b>color contrario</b>; en las <b>5 de abajo</b> (los ladrones), de un número más y del <b>mismo palo</b>. En las dos puedes mover juntas las que ya están en orden.',
            'Toca el mazo para sacar las cartas de una en una; puedes darle la vuelta dos veces.'],
        en=['It is played with <b>two decks</b>. Build the <b>8 foundations</b> starting from the rank of the first card dealt and going round (after K comes A), one per suit.',
            'The table has two halves: in the <b>4 columns at the top</b> (the demons) a card goes on one one rank higher of the <b>opposite colour</b>; in the <b>5 below</b> (the thieves), one rank higher of the <b>same suit</b>. In both you can move cards that are already in order together.',
            'Tap the stock to draw cards one at a time; you can turn it over twice.'])),
]
for gid, tes, ten, emo, origin, mx in [('aguja', 'La aguja', 'Needle', '🪡', 'Needle', 18), ('pajar', 'El pajar', 'Haystack', '🌾', 'Haystack', 8)]:
    GAMES.append((gid, tes, ten, emo, origin, 'soli-otros', ('Una reserva donde guardar ' + ('muchas cartas' if mx > 8 else '8 cartas'), 'A reserve to keep ' + ('lots of cards' if mx > 8 else '8 cards')), dict(
        v=f"""found: {{"base": 1, "step": 1, "suit": "suit"}},
    tab: {{"build": "alt", "move": "one", "empty": "any"}},
    piles: () => P.mk([["found", 4], ["tab", 9], ["tab", 1, {{ tb: {{ build: 'free', move: 'one', empty: 'any', max: {mx} }}, fan: 'none', tbSay: {T(f'La reserva: aquí puedes dejar cualquier carta, una encima de otra, hasta {mx}. Solo se juega la de arriba.', f'The reserve: you can put any card here, one on top of another, up to {mx}. Only the top one can be played.')} }}]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {js({'ds': ['UUUUU'] * 8 + ['UUUU'] + ['UUUUUUUU']})}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {{ topTab: 1 }}),
    status: P.autoStatus,""",
        es=['Completa las <b>4 bases</b> del A a la K, una por palo. Todas las cartas empiezan a la vista y no hay mazo.',
            'En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>, y se mueven <b>de una en una</b>. Un hueco se llena con cualquier carta.',
            f'Arriba hay una <b>reserva</b> que empieza con 8 cartas: puedes dejar en ella cualquier carta, una encima de otra, hasta <b>{mx}</b>.'],
        en=['Build the <b>4 foundations</b> from A to K, one per suit. Every card starts face up and there is no stock.',
            'On the table, a card goes on one <b>one rank higher</b> of the <b>opposite colour</b>, and cards move <b>one at a time</b>. Any card can fill an empty column.',
            f'At the top there is a <b>reserve</b> that starts with 8 cards: you can put any card on it, one on top of another, up to <b>{mx}</b>.'])))
GAMES += [
    ('riodelos', 'Río de los osos', 'Bear River', '🐻', 'Bear River', 'soli-abanicos', ('Abanicos de tres que suben y bajan', 'Fans of three going up and down'), dict(
        v=f"""found: {{"base": 1, "step": 1, "suit": "suit", "wrap": true}},
    tab: {{"build": "suit", "updown": true, "move": "one", "empty": "none", "max": 3}},
    piles: () => P.mk([["found", 4]].concat([0, 1, 2].flatMap(() => [["tab", 5], ["tab", 1, {{ tb: {{ build: 'suit', updown: true, move: 'one', empty: 'any', max: 3 }}, tbSay: {T('Los huecos del final de cada fila: empiezan con 2 cartas y, si se vacían, cualquier carta puede ocuparlos.', 'The spaces at the end of each row: they start with 2 cards and, if they become empty, any card can take them.')} }}]]))),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {js({'ds': (['UUU'] * 5 + ['UU']) * 3, 'fbFirst': True})}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {{ perRow: 6 }}),
    status: P.autoStatus,""",
        es=['Completa las <b>4 bases</b> empezando por el número de la primera carta que sale y siguiendo en círculo (después de la K va el A), una por palo.',
            'En la mesa una carta va sobre otra <b>del mismo palo</b> y de <b>un número más o uno menos</b>, de una en una, y en cada montón caben como mucho <b>3 cartas</b>.',
            'Los huecos vacíos no se llenan, salvo el <b>último de cada fila</b>, que admite cualquier carta.'],
        en=['Build the <b>4 foundations</b> starting from the rank of the first card dealt and going round (after K comes A), one per suit.',
            'On the table a card goes on one of the <b>same suit</b>, <b>one rank higher or lower</b>, one at a time, and each pile holds <b>3 cards</b> at most.',
            'Empty spaces are not filled, except the <b>last one of each row</b>, which takes any card.'])),
    ('antares', 'Antares', 'Antares', '🌟', 'Antares', 'soli-cartalibre', ('Medio Carta libre y medio Escorpión', 'Half FreeCell, half Scorpion'), dict(
        v=f"""found: {{"base": 1, "step": 1, "suit": "suit"}},
    tab: {{"build": "alt", "move": "seq", "empty": "any"}},
    piles: () => P.mk([["found", 4], ["tab", 4], ["tab", 4, {{ tb: {{ build: 'suit', move: 'any', empty: 'K' }}, tbSay: {T('Las 4 columnas de la derecha van como el Escorpión: una carta va sobre otra de un número más y del mismo palo, y puedes llevarte cualquier carta a la vista con todas las que tiene encima. En un hueco solo cabe una K.', 'The 4 columns on the right work like Scorpion: a card goes on one one rank higher of the same suit, and you can take any face-up card with all the cards on top of it. Only a K fits in an empty column.')} }}]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {js({'ds': ['UUUUUUU'] * 4 + ['UUUUUU'] * 4})}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {{}}),
    status: P.autoStatus,""",
        es=['Completa las <b>4 bases</b> del A a la K, una por palo. Todas las cartas empiezan a la vista.',
            'La mesa tiene dos mitades. En las <b>4 columnas de la izquierda</b> una carta va sobre otra de un número más y de <b>color contrario</b>, y puedes mover juntas las que ya están en orden; un hueco admite cualquier carta.',
            'En las <b>4 de la derecha</b> va sobre una de un número más y del <b>mismo palo</b>, y puedes llevarte cualquier carta a la vista con todas las de encima; en un hueco solo cabe una <b>K</b>.'],
        en=['Build the <b>4 foundations</b> from A to K, one per suit. Every card starts face up.',
            'The table has two halves. In the <b>4 columns on the left</b> a card goes on one one rank higher of the <b>opposite colour</b>, and you can move cards that are already in order together; any card can fill an empty column.',
            'In the <b>4 on the right</b> it goes on one one rank higher of the <b>same suit</b>, and you can take any face-up card with all the cards on top; only a <b>K</b> fits in an empty column.'])),
]
for gid, tes, ten, emo, origin, tag, rtb, say_es, say_en, txt_es, txt_en in [
    ('movimientodeolas', 'Movimiento de olas', 'Wave Motion', '🌊', 'Wave Motion', ('Ordénalo todo en la mesa', 'Sort it all on the table'), "{ build: 'none', move: 'one', empty: 'none' }",
     'La reserva: aquí no se pone una carta sobre otra; solo se juega la de arriba de cada montón.', 'The reserve: you cannot put cards on each other here; only the top card of each pile can be played.',
     'En la reserva no se pone una carta sobre otra.', 'You cannot put cards on each other in the reserve.'),
    ('chapoteo', 'Chapoteo', 'Wading Pool', '🏊', 'Wading Pool', ('Olas con ayuda en la reserva', 'Waves with help in the reserve'), "{ build: 'suit', move: 'one', empty: 'none' }",
     'La reserva: aquí también puedes poner una carta sobre otra de un número más y del mismo palo, de una en una.', 'The reserve: here you can also put a card on one one rank higher of the same suit, one at a time.',
     'En la reserva también puedes poner una carta sobre otra de un número más y del mismo palo; un montón vacío de la reserva ya no se llena.', 'In the reserve you can also put a card on one one rank higher of the same suit; an empty reserve pile is not filled again.'),
    ('corriente', 'La corriente', 'Flow', '💧', 'Flow', ('La versión más fácil de las olas', 'The easiest version of the waves'), "{ build: 'suit', move: 'one', empty: 'any' }",
     'La reserva: aquí también puedes poner una carta sobre otra de un número más y del mismo palo, y un hueco admite cualquier carta.', 'The reserve: here you can also put a card on one one rank higher of the same suit, and any card can fill an empty pile.',
     'En la reserva también puedes poner una carta sobre otra de un número más y del mismo palo, y sus huecos admiten cualquier carta.', 'In the reserve you can also put a card on one one rank higher of the same suit, and any card can fill its empty piles.')]:
    GAMES.append((gid, tes, ten, emo, origin, 'soli-otros', tag, dict(
        v=f"""tab: {{"build": "suit", "move": "one", "empty": "any"}}, autoSafe: false, autoFinish: false,
    piles: () => P.mk([["tab", 8, {{ tb: {rtb}, tbSay: {T(say_es, say_en)} }}], ["tab", 8]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {js({'ds': ['UUUUUUU'] * 4 + ['UUUUUU'] * 4})}),
    {WON_WAVE} {HEUR_WAVE}
    tutGoal: {T('🎯 Objetivo: aquí no hay bases. Hay que dejar las 52 cartas en estas 8 columnas formando 4 escaleras completas, de la K al A y cada una de un palo.', '🎯 Goal: there are no foundations here. Leave all 52 cards in these 8 columns as 4 complete runs, from K down to A, each in one suit.')},
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {{ split: 8, splitH: 0.42 }}),
    {STATUS_WAVE}""",
        es=['Aquí no hay bases: el objetivo es dejar las 52 cartas en las <b>8 columnas de abajo</b> formando <b>4 escaleras completas</b>, de la K al A y cada una de un palo.',
            'Todas las cartas empiezan en la <b>reserva</b> de arriba; solo se juega la de encima de cada montón. Abajo, una carta va sobre otra de <b>un número más</b> y del <b>mismo palo</b>, de una en una, y un hueco admite cualquier carta.',
            txt_es],
        en=['There are no foundations here: the goal is to leave all 52 cards in the <b>8 columns below</b> as <b>4 complete runs</b>, from K down to A, each in one suit.',
            'Every card starts in the <b>reserve</b> at the top; only the top card of each pile can be played. Below, a card goes on one <b>one rank higher</b> of the <b>same suit</b>, one at a time, and any card can fill an empty column.',
            txt_en])))

def build(g):
    gid, tes, ten, emo, origin, cat, (tag_es, tag_en), d = g
    h = int(hashlib.md5(gid.encode()).hexdigest(), 16); felt, back, acc = FELT[h % len(FELT)], BACK[(h >> 3) % len(BACK)], ACC[(h >> 6) % len(ACC)]
    es = d['es'] + ['<b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.']
    en = d['en'] + ['<b>Tap</b> a card and it goes to its best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.']
    src = f"""// {tes}|{felt[1]}
// @cartas
// Generado con herramientas/solitarios_dosmesas.py
(function () {{
  const P = Arcade.paciencia;
  const V = {{
    {d['v']}
    solvable: true, solveTries: 6, solveBudget: 6000,
    felt: {js(list(felt))}, back: {js(list(back))},
  }};
  Arcade.game({{
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: {js(tag_es)}, deco: {js(['🃏', emo, '♠️', '♥️', '♦️', '♣️'])}, font: 'serif', bg: {js(list(felt))},
    music: {{ mode: 'dorian', bpm: {74 + h % 14}, wave: 'sine', style: 'chill', root: {55 + h % 8} }}, voice: {{ wave: 'sine', mul: 1.2, echo: 0.4 }},
    /*EN*/ en: {{ title: {js(ten)}, tag: {js(tag_en)}, help: {js(' '.join(en))}, tvHelp: 'D-pad to a card · OK moves it.', dict: {{ 'Por colocar: ': 'Left to place: ' }} }},
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: '{gid}', title: {js(tes)}, emoji: '{emo}', color: '{acc}', origin: {js(origin)},
    help: {js(' '.join(es))},
    lives: 0, levels: 0, cap: 20,
  }});
}})();
"""
    open(f'{R}/herramientas/src/{gid}.js', 'w').write(src)
    return {'id': gid, 'cat': cat, 'desc_es': f'Solitario de mesa en dos partes: {tag_es[0].lower() + tag_es[1:]}.', 'desc_en': f'Two-part table solitaire: {tag_en[0].lower() + tag_en[1:]}.'}

if __name__ == '__main__':
    # fuera tras probarlos: el solucionador no gana ninguna mano (Batsford a una pasada, las olas con movimientos de una en una)
    FUERA = {'batsford', 'batsforddevuelta', 'movimientodeolas', 'chapoteo', 'corriente'}
    out = [build(g) for g in GAMES if g[0] not in FUERA]
    json.dump(out, open(os.path.join(R, 'herramientas', 'solitarios_dosmesas.json'), 'w'), ensure_ascii=False, indent=0)
    print(len(out), 'solitarios de mesa en dos partes')
