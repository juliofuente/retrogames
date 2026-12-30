#!/usr/bin/env python3
"""Solitarios nuevos a partir de solitaire.db (reglas de 536 solitarios clásicos).

Convierte las reglas de cada juego (bases, mesa, celdas, reserva, mazo) en una variante del motor de cartas
(pwa/cartas.js: Arcade.paciencia + P.dealStd + P.autoPlace) y escribe herramientas/src/<id>.js con los textos de
«cómo se juega» en español e inglés hechos a partir de las reglas.
Solo se generan los juegos de la lista N (nombre en español, inglés, emoji y origen): son los que el motor puede
representar, no repiten ninguno de los que ya había y el solucionador del motor ha ganado al menos una partida de
prueba (test.json: {clave: {solved, n, ms}}; con solved >= 3 y rápido, el juego reparte solo partidas con solución).

Uso:  python3 herramientas/solitarios_db.py ruta/solitaire.db [test.json]
Luego, la primera vez de cada juego:  php herramientas/arcade.php nuevo <id> coleccion=soli categoria=<cat> control=tocar tv=cursor desc_es=… desc_en=…
(salen en solitarios_db.json) y después  php herramientas/arcade.php todo
"""
import json, sys, re, os, unicodedata, hashlib, sqlite3
DB = sys.argv[1] if len(sys.argv) > 1 else 'solitaire.db'
TEST = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'solitarios_db_test.json')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'solitarios_db.json')

# ---------- reglas de la base de datos → variante ----------
# Lee solitaire.db y convierte cada juego en una variante del motor de cartas (V) si se puede.
def rows(c, t, k): return [dict(r) for r in c.execute(f'select * from {t} where game_key=? order by 1', (k,))]
def spec_of(c, g):
    k = g['game_key']; why = lambda m: (None, m)
    if g['ndecks'] not in (1, 2, 3, 4): return why('decks')
    if g['suits_code'] not in (0, None): return why('suits')
    lp = g['lowpip']
    if lp not in (1, -2) and not (isinstance(lp, int) and 2 <= lp <= 13): return why('lowpip')
    if g['has_pair_removal'] or g['gallery_mode'] or g['rotations'] or g['millres']: return why('special')
    if g['victory_code'] not in (0, 3, 4, 5): return why('victory')
    F = rows(c, 'game_foundations', k); T = rows(c, 'game_tableaus', k); RS = rows(c, 'game_reserves', k); CE = rows(c, 'game_cells', k); STK = rows(c, 'game_stock', k)
    st = STK[0] if STK else {'has_stock': 0}
    if len(T) != 1: return why('tabs')
    t = T[0]; V = {'decks': g['ndecks']}; deal = {}
    # ---- bases
    found = {}; nF = 0; bases = []; steps = []; suits = set(); first = False; aces = False
    if g['victory_code'] == 3:
        found = {'mode': 'run'}; nF = 4 * g['ndecks']
    else:
        if not F: return why('nofound')
        for f in F:
            b = f['base_rank_code']; rr = f['rank_rule_code']; n = f['pile_count'] or 0
            if lp == -2 and rr in (128, 32): base = 'first'   # la primera carta que sale marca el número de las bases
            elif lp and lp > 1 and b in (21, None) and rr == 128: base = lp
            elif b == 21 or b is None: base = 1
            elif b == 22: base = 13
            elif b == 20: base = 'first'
            elif isinstance(b, int) and 1 <= b <= 13: base = b
            else: return why('base%s' % b)
            if rr == 128: step = 1
            elif rr == 32: step = -1
            elif rr == 256: step = 2
            elif rr == 160: step = 'ud'
            else: return why('frank%s' % rr)
            sr = f['suit_rule_code']; suits.add('suit' if sr == 1 else 'alt' if sr in (3, 4) else 'any' if sr in (5, None) else 'x')
            if f['initial_cards'] == -1:
                if base == 1: aces = True
                elif base == 2: aces = 'twos'
                else: return why('initK')
            if f['initial_cards'] == 1 and base == 'first': first = True
            elif f['initial_cards'] and f['initial_cards'] > 0 and base != 'first': return why('initN')
            if base == 'first' and not f['initial_cards']: first = True
            for _ in range(n): bases.append(base); steps.append(step)
            nF += n
        if 'x' in suits or len(suits) > 1: return why('fsuit')
        if 'ud' in steps:
            if set(steps) != {'ud'}: return why('mixud')
            found = {'mode': 'updown', 'suit': 'any'}
            if 'first' in bases: first = True
        else:
            if 'first' in bases:
                if set(bases) != {'first'}: return why('mixfirst')
                found = {'base': 1}; first = True
            else: found = {'base': bases[0] if len(set(bases)) == 1 else bases}
            found['step'] = steps[0] if len(set(steps)) == 1 else steps
            found['suit'] = suits.pop()
            if (any(f['wrap_around'] for f in F) and first) or (lp and lp > 1): found['wrap'] = True
        if nF * 13 < 52 * g['ndecks'] and len(set(map(str, bases))) == 1 and len(set(map(str, steps))) == 1 and 'ud' not in steps:   # la base de datos cuenta las bases de una baraja
            k_ = (52 * g['ndecks']) // 13 // max(1, nF); bases = bases * k_; steps = steps * k_; nF = len(bases)
            if isinstance(found.get('base'), list): found['base'] = bases
            if isinstance(found.get('step'), list): found['step'] = steps
        if nF > 16 or nF < 1: return why('nF')
    # ---- mesa
    cols = t['column_count'] or 0
    if cols < 1 or cols > 18: return why('cols')
    sr = t['suit_rule_code']; d = t['direction']
    build = {4: 'alt', 3: 'alt', 1: 'suit', 5: 'any', 0: 'any', 2: 'notsuit'}.get(sr)
    if build is None: return why('tsuit')
    tab = {'build': build}
    if d == 'upward': tab['dir'] = 1
    elif d == 'upward or downward': tab['updown'] = True
    elif d == 'regardless of rank': tab['build'] = 'free'
    elif d != 'downward': return why('tdir')
    sm = t['stackmove_rule'] or ''
    if sm.startswith('only single'): tab['move'] = 'one'
    elif sm.startswith('unlimited'): tab['move'] = 'one'; V['supermove'] = True
    elif 'same-suit' in sm: tab['move'] = 'run'
    elif sm.startswith('any sequence'): tab['move'] = 'any'
    elif 'alternating' in sm or 'different suits' in sm or sm.startswith('stack-move rule: suit=5, rank=32'): tab['move'] = 'seq'
    else: return why('stack')
    fr = t['fill_rule_code']
    tab['empty'] = {0: 'any', 4: 'any', None: 'any', 1: 'K', 5: 'none', 9: 'none', 2: 'none'}.get(fr, 'x')
    if tab['empty'] == 'x': return why('fill')
    if t['max_per_pile']: tab['max'] = t['max_per_pile']
    # ---- celdas, reserva, mazo
    ncell = sum(x['cell_count'] or 0 for x in CE); icell = sum(x['initial_cards'] or 0 for x in CE)
    if ncell > 8: return why('cells')
    if icell: deal['cells'] = icell
    nres = 0; resk = None
    if len(RS) > 1: return why('res2')
    if RS:
        r = RS[0]
        if (r['pile_count'] or 0) == 1: nres = 1; deal['res'] = r['cards_per_pile'] or 0; resk = 'pile'
        elif (r['cards_per_pile'] or 0) == 1 and (r['pile_count'] or 0) <= 8: nres = r['pile_count']; deal['resOpen'] = True; resk = 'open'
        else: return why('resN')
        if r['autofill_code']: pass
    if t['autofill_code'] and nres: tab['autoFill'] = 'res'
    elif t['autofill_code'] and st.get('has_stock'): tab['autoFill'] = 'waste' if st.get('deal_to') == 1 else None
    if tab.get('autoFill') is None: tab.pop('autoFill', None)
    stock = None; waste = False
    if st.get('has_stock'):
        dt = st['deal_to']; md = st['max_deals'] or 0
        if dt == 1:
            if (st['waste_count'] or 1) != 1: return why('waste')
            if (st['deal_chunk'] or 1) not in (1, 2, 3, 4): return why('chunk')
            stock = {'to': 'waste', 'n': st['deal_chunk'] or 1, 'redeals': 'Infinity' if md == 0 else md - 1}; waste = True
        elif dt in (2, 3):
            stock = {'to': 'tab'}
            if dt == 3: stock['needAll'] = True
        elif dt == 6: stock = {'to': 'found'}
        else: return why('dealto%s' % dt)
    if st.get('tableau_redeals'): V['redeal'] = st['tableau_redeals']
    # ---- reparto de la mesa
    total = 52 * g['ndecks'] - (nF if aces else 0) - (1 if first else 0) - deal.get('res', 0) - (nres if resk == 'open' else 0) - icell
    lay = t['deal_layout']; cpc = t['cards_per_column']; fd = t['facedown_pattern'] or 0; fam = g['family']
    ds = None
    if lay == 'triangular': ds = [('D' * i + 'U') if fd else 'U' * (i + 1) for i in range(cols)]
    elif lay == 'rectangular' and cpc and cpc > 0: ds = [('D' * (cpc - 1) + 'U') if fd else 'U' * cpc for _ in range(cols)]
    elif lay == 'rectangular_uneven':
        if stock and stock['to'] != 'found':
            if fam == 'Spider' or stock['to'] == 'tab' and stock.get('needAll'):
                n = total - cols * max(1, (total - cols * 3) // cols // 2)   # la mitad, más o menos, se queda en el mazo
                if g['ndecks'] == 2 and cols == 10: n = 54
                per = [n // cols + (1 if i < n % cols else 0) for i in range(cols)]
                ds = ['D' * (p - 1) + 'U' for p in per]
            elif fam == 'Scorpion':
                per = [(total - 3) // cols + (1 if i < (total - 3) % cols else 0) for i in range(cols)]
                ds = [('DDD' + 'U' * (p - 3)) if i < 4 else 'U' * p for i, p in enumerate(per)]
            else: deal['even'] = True
        elif fam == 'Yukon' and cols == 7 and total == 52:
            ds = ['U'] + ['D' * i + 'UUUUU' for i in range(1, 7)]
        elif fam == 'Scorpion' and cols == 7:
            ds = [('DDD' + 'UUUU') if i < 4 else 'UUUUUUU' for i in range(7)]
        else: deal['even'] = True
    elif lay == 'empty': ds = []
    else: return why('layout')
    if ds is not None:
        n = sum(len(x) for x in ds)
        if n > total: return why('toomany')
        if n < total and not stock and not deal.get('even'):
            if not nres: deal['even'] = True   # lo que sobra, repartido boca arriba
            else: return why('left')
        deal['ds'] = ds
    if aces == 'twos': deal['twos'] = True
    elif aces: deal['aces'] = True
    if first: deal['fbFirst'] = True
    piles = []
    if stock: piles.append(['stock', 1])
    if waste: piles.append(['waste', 1])
    if ncell: piles.append(['cell', ncell])
    piles.append(['found', nF])
    if nres: piles.append(['res', nres] + ([{'fan': 'none'}] if resk == 'pile' else []))
    piles.append(['tab', cols])
    V.update(found=found, tab=tab, piles=piles, deal=deal)
    if stock: V['stock'] = stock
    if g['victory_code'] == 5: V['wonTab'] = True
    V['place'] = 'rows' if fam == 'Beleaguered Castle' and cols >= 6 else 'fans' if cols >= 13 and not stock else ''
    return V, None


# ---------- código de la variante ----------
def js(v):
    if v == 'Infinity': return 'Infinity'
    return json.dumps(v, ensure_ascii=False)
def vcode(V, solvable=True, felt=('#1c8f52', '#08381f'), back=('#1f3a8a', '#0f1f4d')):
    o = []
    if V.get('decks', 1) > 1: o.append(f"decks: {V['decks']},")
    if V.get('supermove'): o.append('supermove: true,')
    if solvable: o.append('solvable: true, solveBudget: 3000,')
    o.append(f"found: {js(V['found'])},")
    o.append(f"tab: {js(V['tab'])},")
    if V.get('stock'): o.append('stock: { ' + ', '.join(f'{k}: {js(v)}' for k, v in V['stock'].items()) + ' },')
    if V.get('redeal'): o.append(f"redeal: P.fanRedeal({V['redeal']}, 3),")
    pls = [p + [{'fan': 'right'}] if V.get('place') in ('rows', 'fans') and p[0] == 'tab' and len(p) == 2 else p for p in V['piles']]   # castillos: las columnas se abren hacia la derecha
    o.append('piles: () => P.mk([' + ', '.join(js(p) for p in pls) + ']),')
    o.append(f"deal: (st, D, deck) => P.dealStd(st, D, deck, {js(V['deal'])}),")
    pl = {'rows': '{ rows: true }', 'fans': '{ fans: true }'}.get(V.get('place'), '{}')
    o.append(f'place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {pl}),')
    o.append('status: P.autoStatus,')
    if V.get('wonTab'): o.append("won: (st, D) => P.of(D, 'tab').every((i) => !st.p[i].length) && P.of(D, 'cell').every((i) => !st.p[i].length),")
    o.append(f'felt: {js(list(felt))}, back: {js(list(back))},')
    return '  const V = {\n    ' + '\n    '.join(o) + '\n  };\n'

# ---------- nombres ----------
# id: (título en español, título en inglés, emoji, origen)
N = {
 'americancanister': ('Lata americana', 'American Canister', '🥫', 'American Canister'),
 'athena': ('Atenea', 'Athena', '🦉', 'Athena'),
 'bigforty': ('Los cuarenta grandes', 'Big Forty', '🏛️', 'Big Forty'),
 'blindalleys': ('Callejones sin salida', 'Blind Alleys', '🧱', 'Blind Alleys'),
 'brigade': ('Brigada', 'Brigade', '🎖️', 'Brigade'),
 'canister': ('La lata', 'Canister', '🥫', 'Canister'),
 'cassim': ('Casim', 'Cassim', '🧞', 'Cassim'),
 'ceilingfan': ('Ventilador de techo', 'Ceiling Fan', '🌀', 'Ceiling Fan'),
 'chinaman': ('Porcelana', 'Chinaman', '🏺', 'Chinaman'),
 'citadel': ('Ciudadela', 'Citadel', '🏯', 'Citadel'),
 'coyote': ('Coyote', 'Coyote', '🐺', 'Coyote'),
 'demonfan': ('Abanico del diablo', 'Demon Fan', '😈', 'Demon Fan'),
 'dnieper': ('Dniéper', 'Dnieper', '🌊', 'Dnieper'),
 'ephemeralfreecell': ('Celda efímera', 'Ephemeral FreeCell', '⏳', 'Ephemeral FreeCell'),
 'golfrush': ('Golf a la carrera', 'Golf Rush', '⛳', 'Golf Rush'),
 'howtheyrun': ('Cómo corren', 'How They Run', '🏃', 'How They Run'),
 'invertedfreecell': ('Carta libre al revés', 'Inverted FreeCell', '🙃', 'Inverted FreeCell'),
 'kingcell': ('Celda del rey', 'KingCell', '🤴', 'KingCell'),
 'littlegiant': ('Pequeño gigante', 'Little Giant', '🗿', 'Little Giant'),
 'littlemilligan': ('Pequeña Milligan', 'Little Milligan', '👒', 'Little Milligan'),
 'luckierthirteen': ('Trece con más suerte', 'Luckier Thirteen', '🍀', 'Luckier Thirteen'),
 'luckyfan': ('Abanico de la suerte', 'Lucky Fan', '🪭', 'Lucky Fan'),
 'luckypiles': ('Montones de la suerte', 'Lucky Piles', '🎲', 'Lucky Piles'),
 'manx': ('Isla de Man', 'Manx', '🐈', 'Manx'),
 'martha': ('Marta', 'Martha', '👵', 'Martha'),
 'midnightclover': ('Trébol de medianoche', 'Midnight Clover', '🌙', 'Midnight Clover'),
 'morehead': ('Morehead', 'Morehead', '🎩', 'Morehead'),
 'muse': ('La musa', 'Muse', '🎭', 'Muse'),
 'preference': ('Preferencia', 'Preference', '⭐', 'Preference'),
 'privatelane': ('Calle privada', 'Private Lane', '🚧', 'Private Lane'),
 'queenvictoria': ('Reina Victoria', 'Queen Victoria', '👑', 'Queen Victoria'),
 'russiancell': ('Celda rusa', 'Russian Cell', '🪆', 'Russian Cell'),
 'scorpionhead': ('Cabeza de escorpión', 'Scorpion Head', '🦂', 'Scorpion Head'),
 'seatowers': ('Torres del mar', 'Sea Towers', '🗼', 'Sea Towers'),
 'sevastopol': ('Sebastopol', 'Sevastopol', '⚓', 'Sevastopol'),
 'sevenbyfour': ('Siete por cuatro', 'Seven by Four', '7️⃣', 'Seven by Four'),
 'simonsays': ('Simón dice', 'Simon Says', '🗣️', 'Simon Says'),
 'singleleft': ('Solo a la izquierda', 'Single Left', '⬅️', 'Single Left'),
 'spidike': ('Arañike', 'Spidike', '🕸️', 'Spidike'),
 'superchallengefreecell': ('Súper reto de celdas', 'Super Challenge FreeCell', '🏆', 'Super Challenge FreeCell'),
 'tenbyone': ('Diez por uno', 'Ten by One', '🔟', 'Ten By One'),
 'thirtyninesteps': ('Treinta y nueve escalones', 'Thirty-Nine Steps', '🪜', 'Thirty Nine Steps'),
 'thirtysix': ('Treinta y seis', 'Thirty-Six', '🎯', 'Thirty Six'),
 'threeblindmice': ('Tres ratones ciegos', 'Three Blind Mice', '🐭', 'Three Blind Mice'),
 'threecell': ('Tres celdas', 'Three Cell', '3️⃣', 'ThreeCell'),
 'threeshufflesandadraw': ('Tres barajadas y un robo', 'Three Shuffles and a Draw', '🔀', 'Three Shuffles and a Draw'),
 'trigonleft': ('Trígono izquierdo', 'Trigon Left', '🔺', 'Trigon Left'),
 'tuxedo': ('Esmoquin', 'Tuxedo', '🤵', 'Tuxedo'),
 'twocell': ('Dos celdas', 'Two Cell', '2️⃣', 'Two Cell'),
 'vineyard': ('El viñedo', 'Vineyard', '🍇', 'Vineyard'),
 'winery': ('La bodega', 'Winery', '🍷', 'Winery'),
 'yakutatbay': ('Bahía de Yakutat', 'Yakutat Bay', '🐋', 'Yakutat Bay'),
 'yukoncells': ('Yukón con celdas', 'Yukon Cells', '❄️', 'Yukon Cells'),
 'yukonicplague': ('Plaga del Yukón', 'Yukonic Plague', '🦟', 'Yukonic Plague'),
}
N2 = {
 'aceofhearts': ('As de corazones', 'Ace of Hearts', '❤️', 'Ace of Hearts'),
 'bakerstwodeck': ('El panadero a dos barajas', "Baker's Two-Deck", '🥖', "Baker's Two-Deck"),
 'blockade': ('Bloqueo', 'Blockade', '🚧', 'Blockade'),
 'bigfreecell': ('Gran carta libre', 'Big FreeCell', '🗽', 'Big FreeCell'),
 'chateau': ('El palacio', 'Chateau', '🏰', 'Chateau'),
 'doublescorpion': ('Escorpión doble', 'Double Scorpion', '🦂', 'Double Scorpion'),
 'endlessharp': ('Arpa sin fin', 'Endless Harp', '🎼', 'Endless Harp'),
 'fourleafclovers': ('Tréboles de cuatro hojas', 'Four Leaf Clovers', '🍀', 'Four Leaf Clovers'),
 'halfcell': ('Media celda', 'HalfCell', '🌓', 'HalfCell'),
 'freecellduplex': ('Carta libre dúplex', 'FreeCell Duplex', '🏢', 'FreeCell Duplex'),
 'minerva': ('Minerva', 'Minerva', '🦉', 'Minerva'),
 'milliganyukon': ('Yukón de Milligan', 'Milligan Yukon', '🏔️', 'Milligan Yukon'),
 'oldcarlton': ('El viejo Carlton', 'Old Carlton', '🎩', 'Old Carlton'),
 'passeul': ('Paso a solas', 'Pas Seul', '💃', 'Pas Seul'),
 'simonjester': ('Simón el bufón', 'Simon Jester', '🃏', 'Simon Jester'),
 'ukrainian': ('Ucraniano', 'Ukrainian', '🌻', 'Ukrainian'),
 'castlesend': ('El fin del castillo', "Castle's End", '🏚️', "Castle's End"),
 'chessboard': ('Tablero de ajedrez', 'Chessboard', '♟️', 'Chessboard'),
 'corners': ('Las esquinas', 'Corners', '📐', 'Corners'),
 'opus': ('Opus', 'Opus', '🎻', 'Opus'),
 'selectivefreecell': ('Carta libre selectiva', 'Selective FreeCell', '🎯', 'Selective FreeCell'),
 'assembly': ('La asamblea', 'Assembly', '🏛️', 'Assembly'),
 'auldlangsyne': ('Por los viejos tiempos', 'Auld Lang Syne', '🥂', 'Auld Lang Syne'),
 'adelaide': ('Adelaida', 'Adelaide', '🦘', 'Adelaide'),
 'backbone': ('Columna vertebral', 'Backbone', '🦴', 'Backbone'),
 'astrocyte': ('Astrocito', 'Astrocyte', '🔬', 'Astrocyte'),
 'bigharp': ('Arpa grande', 'Big Harp', '🎵', 'Big Harp'),
 'bureau': ('El escritorio', 'Bureau', '🗄️', 'Bureau'),
 'courtyard': ('El patio', 'Courtyard', '⛲', 'Courtyard'),
 'cornelius': ('Cornelio', 'Cornelius', '🧔', 'Cornelius'),
 'cornersuite': ('La suite de la esquina', 'Corner Suite', '🛋️', 'Corner Suite'),
 'fortybandits': ('Cuarenta bandidos', 'Forty Bandits', '🦹', 'Forty Bandits'),
 'fortynine': ('Cuarenta y nueve', 'Forty-Nine', '⛏️', 'Forty-Nine'),
 'giant': ('El gigante', 'Giant', '🧌', 'Giant'),
 'goldmine': ('Mina de oro', 'Gold Mine', '💰', 'Gold Mine'),
 'inquisitor': ('El inquisidor', 'Inquisitor', '🔍', 'Inquisitor'),
 'harp': ('El arpa', 'Harp', '🪕', 'Harp'),
 'lanes': ('Los carriles', 'Lanes', '🛣️', 'Lanes'),
 'kingdom': ('El reino', 'Kingdom', '🏰', 'Kingdom'),
 'linus': ('Linus', 'Linus', '🧸', 'Linus'),
 'lower48': ('Los 48 de abajo', 'Lower 48', '🗺️', 'Lower 48'),
 'littlenapoleon': ('Pequeño Napoleón', 'Little Napoleon', '🎖️', 'Little Napoleon'),
 'mamysusan': ('Mamá Susana', 'Mamy Susan', '👩‍🍳', 'Mamy Susan'),
 'mcclellan': ('McClellan', 'McClellan', '🎺', 'McClellan'),
 'lucasleaps': ('Los saltos de Lucas', 'Lucas Leaps', '🦘', 'Lucas Leaps'),
 'midshipman': ('El guardiamarina', 'Midshipman', '⚓', 'Midshipman'),
 'milligancell': ('Celda de Milligan', 'Milligan Cell', '🔐', 'Milligan Cell'),
 'mystique': ('Misterio', 'Mystique', '🔮', 'Mystique'),
 'napoleonsquadrilateral': ('El cuadrilátero de Napoleón', "Napoleon's Quadrilateral", '🗺️', "Napoleon's Quadrilateral"),
 'movingleft': ('Hacia la izquierda', 'Moving Left', '⬅️', 'Moving Left'),
 'outback': ('El outback', 'Outback', '🐨', 'Outback'),
 'napoleonsshoulder': ('El hombro de Napoleón', "Napoleon's Shoulder", '🎖️', "Napoleon's Shoulder"),
 'pantagruel': ('Pantagruel', 'Pantagruel', '🍗', 'Pantagruel'),
 'puttputt': ('Minigolf', 'Putt Putt', '🏌️', 'Putt Putt'),
 'roosevelt': ('Roosevelt', 'Roosevelt', '🧸', 'Roosevelt'),
 'sanjuanhill': ('La colina de San Juan', 'San Juan Hill', '⛰️', 'San Juan Hill'),
 'singlerail': ('Vía única', 'Single Rail', '🛤️', 'Single Rail'),
 'rowsoffour': ('Filas de cuatro', 'Rows of Four', '4️⃣', 'Rows of Four'),
 'squadron': ('El escuadrón', 'Squadron', '✈️', 'Squadron'),
 'suittriangle': ('Triángulo de palos', 'Suit Triangle', '🔻', 'Suit Triangle'),
 'unlimited': ('Sin límite', 'Unlimited', '♾️', 'Unlimited'),
 'variegatedcanfield': ('Canfield variado', 'Variegated Canfield', '🎨', 'Variegated Canfield'),
 'waterloo': ('Waterloo', 'Waterloo', '⚔️', 'Waterloo'),
 'balcony': ('El balcón', 'Balcony', '🌇', 'Balcony'),
 'blondesandbrunettes': ('Rubias y morenas', 'Blondes and Brunettes', '👱‍♀️', 'Blondes and Brunettes'),
 'arabella': ('Arabela', 'Arabella', '🌹', 'Arabella'),
 'castoutnines': ('Fuera los nueves', 'Cast Out Nines', '9️⃣', 'Cast Out Nines'),
 'darwin': ('Darwin', 'Darwin', '🐢', 'Darwin'),
 'colonel': ('El coronel', 'Colonel', '🎖️', 'Colonel'),
 'dimes': ('Las monedas de diez', 'Dimes', '🪙', 'Dimes'),
 'deuces': ('Los doses', 'Deuces', '✌️', 'Deuces'),
 'doublecanfield': ('Canfield doble', 'Double Canfield', '😈', 'Double Canfield'),
 'doublestorehouse': ('Almacén doble', 'Double Storehouse', '📦', 'Double Storehouse'),
 'eightsdown': ('Ochos abajo', 'Eights Down', '8️⃣', 'Eights Down'),
 'fortythieves3': ('Cuarenta ladrones con tres barajas', 'Forty Thieves (3 decks)', '🦹‍♂️', 'Forty Thieves (3 decks)'),
 'fourseasons': ('Las cuatro estaciones', 'Four Seasons', '🍂', 'Four Seasons'),
 'malmaison': ('Malmaison', 'Malmaison', '🏡', 'Malmaison'),
 'lincolngreens': ('Verdes de Lincoln', 'Lincoln Greens', '🏹', 'Lincoln Greens'),
 'quadrangle': ('El cuadrángulo', 'Quadrangle', '⬛', 'Quadrangle'),
 'roman': ('El romano', 'Roman', '🏛️', 'Roman'),
 'rueil': ('Rueil', 'Rueil', '🌳', 'Rueil'),
 'sixtythieves': ('Sesenta ladrones', 'Sixty Thieves', '💼', 'Sixty Thieves'),
 'signora': ('Signora', 'Signora', '👒', 'Signora'),
 'threebears': ('Los tres osos', 'Three Bears', '🐻', 'Three Bears'),
 'triplecanfield': ('Canfield triple', 'Triple Canfield', '👹', 'Triple Canfield'),
 'tripleinterchange': ('Intercambio triple', 'Triple Interchange', '🔁', 'Triple Interchange'),
 'skippy': ('Saltarín', 'Skippy', '🐇', 'Skippy'),
 'wood': ('El bosque', 'Wood', '🌲', 'Wood'),
}

# ---------- textos y ficheros ----------
N = dict(N, **N2)
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
c = sqlite3.connect(DB); c.row_factory = sqlite3.Row
specs = {}
for g in c.execute('select * from games'):
    V, w = spec_of(c, dict(g))
    if V: specs[g['game_key']] = (g['title'], g['family'], V)
test = json.load(open(TEST)) if os.path.exists(TEST) else {}
slug = lambda s: re.sub(r'[^a-z0-9]+', '', unicodedata.normalize('NFKD', s.lower()).encode('ascii', 'ignore').decode())
ex_ids = {r[0] for r in sqlite3.connect(R + '/data/arcade.sqlite').execute('select id from games')}
import os
mine = {f[:-3] for f in os.listdir(R + '/herramientas/src') if f.endswith('.js') and 'Generado desde solitaire.db' in open(R + '/herramientas/src/' + f).read(300)}
ex_ids -= mine   # los que ya generó este programa se reescriben
CAT = {'Klondike': 'soli-klondike', 'Spider': 'soli-arana', 'Canfield': 'soli-canfield', 'FreeCell': 'soli-cartalibre', 'Beleaguered Castle': 'soli-castillo',
       'Forty Thieves': 'soli-ladrones', 'Yukon': 'soli-yukon', 'Fan': 'soli-abanicos', 'Scorpion': 'soli-yukon', 'Gypsy / Miss Milligan': 'soli-ladrones', 'Pyramid & Pair Removal': 'soli-golf'}
FAM = {'Klondike': ('el solitario clásico', 'classic Klondike'), 'Spider': ('la Araña', 'Spider'), 'Canfield': ('Canfield', 'Canfield'), 'FreeCell': ('Carta libre', 'FreeCell'),
       'Beleaguered Castle': ('el Castillo asediado', 'Beleaguered Castle'), 'Forty Thieves': ('los Cuarenta ladrones', 'Forty Thieves'), 'Yukon': ('el Yukón', 'Yukon'), 'Fan': ('los Abanicos', 'the Fans'),
       'Scorpion': ('el Escorpión', 'Scorpion'), 'Gypsy / Miss Milligan': ('la Gitana', 'Gypsy'), 'Pyramid & Pair Removal': ('el Golf', 'Golf'), 'Miscellaneous': ('los solitarios clásicos', 'classic solitaires')}
FELT = [('#1c8f52', '#08381f'), ('#1864ab', '#0b2a4a'), ('#862e9c', '#3a0f47'), ('#a61e4d', '#4a0b22'), ('#2b8a3e', '#0b3d1a'), ('#0b7285', '#06323a'), ('#5c3d1e', '#2a1a0c'), ('#364fc7', '#141e55'), ('#c2410c', '#4a1a05'), ('#495057', '#1b1e21')]
BACK = [('#1f3a8a', '#0f1f4d'), ('#a61e1e', '#5a0c0c'), ('#1b5e3a', '#0b2e1c'), ('#5f3dc4', '#2b1873'), ('#212529', '#000000'), ('#7a4a12', '#3d2306')]
ACC = ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc', '#ff922b', '#63e6be', '#f783ac']
def num_es(n): return ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'][n] if n <= 10 else str(n)
def num_en(n): return ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] if n <= 10 else str(n)
def texts(V, fam):
    es, en = [], []; F = V['found']; Tb = V['tab']; piles = {p[0]: p[1] for p in V['piles']}; nF = piles.get('found', 4); dk = V.get('decks', 1); D = V['deal']; S = V.get('stock')
    if dk == 2: es.append('Se juega con <b>dos barajas</b>.'); en.append('It is played with <b>two decks</b>.')
    if F.get('mode') == 'run':
        es.append(f'Forma en la mesa <b>escaleras completas de la K al A del mismo palo</b>: cada una que termines sube sola a una de las {nF} bases.'); en.append(f'Build <b>complete runs from K down to A in one suit</b> on the table: each one you finish goes up by itself to one of the {nF} foundations.')
    elif F.get('mode') == 'updown':
        es.append('Lleva todas las cartas de la mesa a la <b>base</b>: vale una carta de <b>un número más o uno menos</b> que la de arriba, del palo que sea.'); en.append('Move every card on the table to the <b>foundation</b>: a card can go there if it is <b>one rank higher or lower</b> than the top card, any suit.')
    else:
        b, st, su = F.get('base', 1), F.get('step', 1), F.get('suit', 'suit')
        if D.get('fbFirst'): r_es, r_en = 'empezando por el número de la primera carta que sale y siguiendo en círculo (después de la K va el A)', 'starting from the rank of the first card dealt and going round (after K comes A)'
        elif isinstance(b, list): r_es, r_en = 'unas del A hacia arriba y otras de la K hacia abajo', 'some from A upwards and some from K downwards'
        elif st == 2: r_es, r_en = 'de dos en dos', 'in steps of two'
        elif b == 13 or st == -1: r_es, r_en = 'de la K al A', 'from K down to A'
        elif b == 1: r_es, r_en = 'del A a la K', 'from A up to K'
        else: r_es, r_en = f'empezando por el {b}', f'starting from {b}'
        s_es = {'suit': ', una por palo', 'any': ', sin importar el palo', 'alt': ', alternando colores'}[su]; s_en = {'suit': ', one per suit', 'any': ', any suit', 'alt': ', alternating colours'}[su]
        es.append(f'Completa las <b>{nF} bases</b> {r_es}{s_es}.'); en.append(f'Build the <b>{nF} foundations</b> {r_en}{s_en}.')
        if D.get('aces'): es.append('Los ases ya empiezan en las bases.'); en.append('The aces start on the foundations.')
    if V.get('wonTab'): es.append('Ganas al dejar la <b>mesa vacía</b>.'); en.append('You win when the <b>table is empty</b>.')
    bd = Tb.get('build')
    if bd == 'free': es.append('En la mesa, <b>cualquier carta</b> puede ir sobre cualquier otra.'); en.append('On the table, <b>any card</b> can go on any other.')
    elif bd != 'none':
        if Tb.get('updown'): d_es, d_en = 'de <b>un número más o uno menos</b>', 'one rank <b>higher or lower</b>'
        elif Tb.get('dir') == 1: d_es, d_en = 'de <b>un número menos</b>', 'one rank <b>lower</b>'
        else: d_es, d_en = 'de <b>un número más</b>', 'one rank <b>higher</b>'
        c_es = {'alt': ' y de <b>color contrario</b>', 'suit': ' y del <b>mismo palo</b>', 'any': ', del palo que sea', 'notsuit': ' y de <b>otro palo</b>'}[bd]
        c_en = {'alt': ' of the <b>opposite colour</b>', 'suit': ' of the <b>same suit</b>', 'any': ', any suit', 'notsuit': ' of a <b>different suit</b>'}[bd]
        es.append(f'En la mesa, una carta va sobre otra {d_es}{c_es}.'); en.append(f'On the table, a card goes on another one {d_en}{c_en}.')
    mv = Tb.get('move', 'seq')
    if mv == 'one' and V.get('supermove'): es.append('Se mueve una carta cada vez, pero puedes llevar varias juntas si hay celdas libres o columnas vacías.'); en.append('You move one card at a time, but you can move several together if there are free cells or empty columns.')
    elif mv == 'one': es.append('Se mueve <b>una carta cada vez</b>.'); en.append('You move <b>one card at a time</b>.')
    elif mv == 'seq': es.append('Puedes mover juntas las cartas que ya están en orden.'); en.append('You can move cards that are already in order together.')
    elif mv == 'run': es.append('Puedes mover juntas las cartas en orden <b>del mismo palo</b>.'); en.append('You can move ordered cards <b>of the same suit</b> together.')
    elif mv == 'any': es.append('Puedes mover <b>cualquier carta boca arriba con todas las que tiene encima</b>, aunque no estén en orden.'); en.append('You can move <b>any face-up card together with everything on top of it</b>, even if they are not in order.')
    if Tb.get('autoFill') == 'res': es.append('Las columnas vacías se rellenan solas con la reserva.'); en.append('Empty columns refill themselves from the reserve.')
    elif Tb.get('empty') == 'K': es.append('Una columna vacía solo admite una <b>K</b>.'); en.append('An empty column only takes a <b>K</b>.')
    elif Tb.get('empty') == 'none': es.append('Las columnas vacías <b>no se pueden volver a llenar</b>.'); en.append('Empty columns <b>cannot be filled again</b>.')
    elif 'tab' in piles: es.append('Una columna vacía admite cualquier carta.'); en.append('An empty column takes any card.')
    if piles.get('cell'):
        n = piles['cell']; es.append(f'Las <b>{num_es(n)} celdas</b> guardan una carta cada una mientras haces sitio.' if n > 1 else 'La <b>celda</b> guarda una carta mientras haces sitio.')
        en.append(f'The <b>{num_en(n)} cells</b> hold one card each while you make room.' if n > 1 else 'The <b>cell</b> holds one card while you make room.')
        if D.get('cells'): es.append('Algunas celdas empiezan ocupadas.'); en.append('Some cells start full.')
    if piles.get('res'):
        if D.get('res'): es.append(f'La <b>reserva</b> tiene {D["res"]} cartas: la de arriba se puede jugar cuando quieras.'); en.append(f'The <b>reserve</b> has {D["res"]} cards: its top card can be played at any time.')
        else: es.append('Las cartas de la <b>reserva</b> se pueden jugar en cualquier momento.'); en.append('The <b>reserve</b> cards can be played at any time.')
    if S:
        if S['to'] == 'waste':
            n = S.get('n', 1); rd = S.get('redeals')
            a_es = 'de una en una' if n == 1 else f'de {num_es(n)} en {num_es(n)}'; a_en = 'one at a time' if n == 1 else f'{num_en(n)} at a time'
            r_es = '; cuando se acaba, le das la vuelta las veces que quieras' if rd == 'Infinity' else '; no se le puede dar la vuelta' if rd == 0 else f'; puedes darle la vuelta {num_es(rd)} {"vez" if rd == 1 else "veces"}'
            r_en = '; when it runs out you can turn it over as often as you like' if rd == 'Infinity' else '; it cannot be turned over' if rd == 0 else ("; you can turn it over once" if rd == 1 else f"; you can turn it over {num_en(rd)} times")
            es.append(f'Toca el mazo para sacar cartas {a_es}{r_es}.'); en.append(f'Tap the stock to draw cards {a_en}{r_en}.')
        elif S['to'] == 'tab':
            es.append('Toca el mazo para repartir una carta nueva en cada columna' + (' (no puede haber columnas vacías).' if S.get('needAll') else '.')); en.append('Tap the stock to deal a new card onto each column' + (' (no column can be empty).' if S.get('needAll') else '.'))
        else: es.append('Toca el mazo para poner una carta nueva en la base.'); en.append('Tap the stock to put a new card on the foundation.')
    if V.get('redeal'): es.append(f'Si te atascas, 🔀 recoge la mesa, la baraja y la vuelve a repartir (hasta {num_es(V["redeal"])} veces).'); en.append(f'If you get stuck, 🔀 gathers the table, shuffles it and deals it again (up to {num_en(V["redeal"])} times).')
    es.append('<b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.'); en.append('<b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.')
    return ' '.join(es), ' '.join(en)
def tag(V):
    t = []; Tb = V['tab']; piles = {p[0]: p[1] for p in V['piles']}; S = V.get('stock')
    if V['found'].get('mode') == 'run': t.append(('Escaleras del mismo palo', 'Same-suit runs'))
    if V.get('decks', 1) == 2: t.append(('Dos barajas', 'Two decks'))
    if piles.get('cell'): t.append((f'{num_es(piles["cell"]).capitalize()} celda{"s" if piles["cell"] > 1 else ""}', f'{num_en(piles["cell"]).capitalize()} cell{"s" if piles["cell"] > 1 else ""}'))
    if Tb.get('move') == 'any': t.append(('Mueve montones desordenados', 'Move unordered piles'))
    if piles.get('res'): t.append(('Con reserva', 'With a reserve'))
    if S and S['to'] == 'tab': t.append(('El mazo reparte en la mesa', 'The stock deals to the table'))
    if Tb.get('build') == 'suit': t.append(('Todo del mismo palo', 'All in suit'))
    if Tb.get('build') == 'any': t.append(('El palo da igual', 'Suits do not matter'))
    if Tb.get('build') == 'free': t.append(('Cualquier carta vale', 'Any card goes'))
    if Tb.get('empty') == 'none': t.append(('Sin huecos nuevos', 'No refilling gaps'))
    if piles.get('tab', 0) >= 13: t.append((f'{piles["tab"]} montones', f'{piles["tab"]} piles'))
    if not S and not piles.get('cell'): t.append(('Todas las cartas a la vista', 'Every card in view'))
    t = t[:2] or [('Un clásico de paciencia', 'A patience classic')]
    return ' y '.join(x[0] if i == 0 else x[0][0].lower() + x[0][1:] for i, x in enumerate(t)), ' and '.join(x[1] if i == 0 else x[1][0].lower() + x[1][1:] for i, x in enumerate(t))
out = []
for k in N:
    if k not in N: continue
    t, fam, V = specs[k]; tes, ten, emo, origin = N[k]
    gid = slug(tes)
    if gid in ex_ids: gid = gid + 'sol'
    h = int(hashlib.md5(k.encode()).hexdigest(), 16)
    felt, back, acc = FELT[h % len(FELT)], BACK[(h >> 4) % len(BACK)], ACC[(h >> 8) % len(ACC)]
    r = test.get(k, {}); solvable = r.get('solved', 0) >= 3 and r.get('ms', 1e9) / max(1, r.get('n', 6)) < 900
    hes, hen = texts(V, fam)
    if not solvable: hes = hes.replace('<b>Toca</b> una carta', 'Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta'); hen = hen.replace('<b>Tap</b> a card', 'As in classic solitaire, not every deal can be won. <b>Tap</b> a card')
    tg_es, tg_en = tag(V); fe, fn = FAM.get(fam, FAM['Miscellaneous'])
    desc_es = f'De la familia de {fe}: {tg_es[0].lower() + tg_es[1:]}.'; desc_en = f'From the {fn} family: {tg_en[0].lower() + tg_en[1:]}.'
    deco = ['🃏', emo, '♠️', '♥️', '♦️', '♣️']
    src = f"""// {tes}|{felt[1]}
// @cartas
// Generado desde solitaire.db ({k}) con herramientas/solitarios_db.py
(function () {{
  const P = Arcade.paciencia;
{vcode(V, solvable=solvable, felt=felt, back=back)}  Arcade.game({{
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: {json.dumps(tg_es, ensure_ascii=False)}, deco: {json.dumps(deco, ensure_ascii=False)}, font: 'serif', bg: {json.dumps(list(felt))},
    music: {{ mode: 'dorian', bpm: {70 + h % 16}, wave: 'sine', style: 'chill', root: {52 + h % 8} }}, voice: {{ wave: 'sine', mul: 1.2, echo: 0.4 }},
    /*EN*/ en: {{ title: {json.dumps(ten, ensure_ascii=False)}, tag: {json.dumps(tg_en, ensure_ascii=False)}, help: {json.dumps(hen, ensure_ascii=False)}, tvHelp: 'D-pad to a card · OK moves it.', dict: {{ 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' }} }},
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: '{gid}', title: {json.dumps(tes, ensure_ascii=False)}, emoji: '{emo}', color: '{acc}', origin: {json.dumps(origin, ensure_ascii=False)},
    help: {json.dumps(hes, ensure_ascii=False)},
    lives: 0, levels: 0, cap: 20,
  }});
}})();
"""
    open(f'{R}/herramientas/src/{gid}.js', 'w').write(src)
    out.append({'id': gid, 'key': k, 'cat': CAT.get(fam, 'soli-otros'), 'desc_es': desc_es, 'desc_en': desc_en, 'slug_en': re.sub(r'[^a-z0-9]+', '-', ten.lower()).strip('-'), 'solvable': solvable})
json.dump(out, open(OUT, 'w'), ensure_ascii=False, indent=0)
print(len(out), sum(o['solvable'] for o in out))
