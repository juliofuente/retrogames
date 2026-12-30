#!/usr/bin/env python3
"""Una sola vez: categorías con subcategorías en data/arcade.sqlite (columna categories.parent).
Crea las categorías principales (Arcade, Puzles, Mesa y estrategia, Solitarios; Educativos ya existía), cuelga de ellas las
de siempre (sus URLs no cambian), pasa los puzles orientales a su propia subcategoría y crea las subcategorías de los
educativos por asignatura. Se puede volver a ejecutar: no duplica nada."""
import sqlite3, os
db = sqlite3.connect(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data', 'arcade.sqlite'))
cols = [r[1] for r in db.execute('PRAGMA table_info(categories)')]
if 'parent' not in cols: db.execute('ALTER TABLE categories ADD COLUMN parent TEXT')
def upsert(id, slug_es, slug_en, name_es, name_en, emoji, genre, desc_es, desc_en, sort, parent=None):
    if db.execute('SELECT 1 FROM categories WHERE id=?', (id,)).fetchone():
        db.execute('UPDATE categories SET parent=?, sort=? WHERE id=?', (parent, sort, id))
    else:
        db.execute('INSERT INTO categories (id,slug_es,slug_en,name_es,name_en,emoji,genre,desc_es,desc_en,sort,parent) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
                   (id, slug_es, slug_en, name_es, name_en, emoji, genre, desc_es, desc_en, sort, parent))
TOP = [
    ('g-arcade', 'juegos-arcade', 'arcade-games', 'Arcade', 'Arcade', '🕹️', 'Arcade', 'Recreativas de siempre y éxitos de móvil: acción, puntería, un toque, plataformas, laberintos, física y deportes.', 'Classic arcade and mobile hits: action, aiming, one-tap, platformers, mazes, physics and sports.', 100),
    ('g-puzles', 'juegos-de-puzles', 'puzzle-games', 'Puzles', 'Puzzles', '🧩', 'Puzzle', 'Para pensar con calma: lógica, números, combinar piezas, palabras, memoria y los puzles japoneses.', 'Games to think calmly: logic, numbers, matching, words, memory and Japanese puzzles.', 200),
    ('g-mesa', 'juegos-de-mesa-y-estrategia', 'board-and-strategy-games', 'Mesa y estrategia', 'Board & strategy', '♟️', 'Board game', 'Tablero, cartas y estrategia contra la máquina: damas, reversi, brisca, defensa de torres y conquistas.', 'Board, card and strategy games against the computer: draughts, reversi, card classics, tower defence and conquest.', 300),
    ('g-solitarios', 'solitarios', 'solitaire', 'Solitarios', 'Solitaire', '🃏', 'Card game', 'Más de doscientos solitarios con cartas grandes, pistas, deshacer y un tutorial en cada uno, por familias.', 'Over two hundred solitaire games with big cards, hints, undo and a tutorial in each one, by family.', 400),
]
for t in TOP: upsert(*t)
upsert('educativos', '', '', '', '', '', '', '', '', 500)   # ya existe: solo orden y sin padre
KIDS = {'g-arcade': ['accion', 'disparos', 'untoque', 'plataformas', 'laberintos', 'fisica', 'deportes'],
        'g-puzles': ['puzles', 'numeros', 'combinar', 'memoria'],
        'g-mesa': ['tablero', 'cartas', 'estrategia'],
        'g-solitarios': ['soli-klondike', 'soli-yukon', 'soli-cartalibre', 'soli-arana', 'soli-ladrones', 'soli-abanicos', 'soli-castillo', 'soli-canfield', 'soli-golf', 'soli-otros']}
for p, ks in KIDS.items():
    base = [t[9] for t in TOP if t[0] == p][0]
    for i, k in enumerate(ks): db.execute('UPDATE categories SET parent=?, sort=? WHERE id=?', (p, base + 1 + i, k))
# nombres de las subcategorías sin repetir el de su categoría principal
db.execute("UPDATE categories SET name_es='Acción', name_en='Action' WHERE id='accion'")
db.execute("UPDATE categories SET name_es='Lógica', name_en='Logic' WHERE id='puzles'")
db.execute("UPDATE categories SET name_es='Tablero', name_en='Board games' WHERE id='tablero'")
db.execute("UPDATE categories SET name_es='Cartas', name_en='Card games' WHERE id='cartas'")
# puzles orientales (nikoli…): su propia subcategoría
upsert('orientales', 'puzles-japoneses', 'japanese-puzzles', 'Puzles japoneses', 'Japanese puzzles', '🏯', 'Puzzle', 'Sudoku, nonogramas, kakuro y el resto de puzles de lápiz y papel japoneses, con niveles generados sin fin.', 'Sudoku, nonograms, kakuro and the rest of the Japanese pencil puzzles, with endless generated levels.', 205, 'g-puzles')
db.execute("UPDATE games SET category_id='orientales' WHERE collection_id='orientales' AND category_id='puzles'")
# educativos por asignatura
for i, (sid, es, en, emo) in enumerate(db.execute('SELECT id, name_es, name_en, emoji FROM subjects ORDER BY sort').fetchall()):
    se, sn = db.execute('SELECT slug_es, slug_en FROM subjects WHERE id=?', (sid,)).fetchone()
    upsert('edu-' + sid, 'educativos-de-' + se, 'educational-' + sn, es, en, emo, 'Educational', f'Juegos educativos de {es.lower()} para niños de 3 a 16 años.', f'Educational {en.lower()} games for kids aged 3 to 16.', 501 + i, 'educativos')
    db.execute("UPDATE games SET category_id=? WHERE collection_id='edu' AND subject_id=? AND category_id='educativos'", ('edu-' + sid, sid))
db.execute("UPDATE categories SET sort=0, parent=NULL WHERE id='exitos'")
db.commit()
for r in db.execute('SELECT id, parent, name_es, (SELECT COUNT(*) FROM games g WHERE g.category_id=c.id AND deleted_at IS NULL) FROM categories c WHERE deleted_at IS NULL ORDER BY sort'): print(r)
