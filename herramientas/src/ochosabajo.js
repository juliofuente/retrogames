// Ochos abajo|#2a1a0c
// @cartas
// Generado desde solitaire.db (eightsdown) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    decks: 2,
    supermove: true,
    found: {"base": 1, "step": -1, "suit": "suit", "wrap": true},
    tab: {"build": "suit", "move": "one", "empty": "any"},
    stock: { to: "waste", n: 1, redeals: 1 },
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 8], ["tab", 6]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["U", "U", "U", "U", "U", "U"], "aces": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#5c3d1e", "#2a1a0c"], back: ["#1b5e3a", "#0b2e1c"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Dos barajas y todo del mismo palo", deco: ["🃏", "8️⃣", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#5c3d1e", "#2a1a0c"],
    music: { mode: 'dorian', bpm: 78, wave: 'sine', style: 'chill', root: 52 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Eights Down", tag: "Two decks and all in suit", help: "It is played with <b>two decks</b>. Build the <b>8 foundations</b> from K down to A, one per suit. The aces start on the foundations. On the table, a card goes on another one one rank <b>higher</b> of the <b>same suit</b>. You move one card at a time, but you can move several together if there are free cells or empty columns. An empty column takes any card. Tap the stock to draw cards one at a time; you can turn it over once. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'ochosabajo', title: "Ochos abajo", emoji: '8️⃣', color: '#f783ac', origin: "Eights Down",
    help: "Se juega con <b>dos barajas</b>. Completa las <b>8 bases</b> de la K al A, una por palo. Los ases ya empiezan en las bases. En la mesa, una carta va sobre otra de <b>un número más</b> y del <b>mismo palo</b>. Se mueve una carta cada vez, pero puedes llevar varias juntas si hay celdas libres o columnas vacías. Una columna vacía admite cualquier carta. Toca el mazo para sacar cartas de una en una; puedes darle la vuelta una vez. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
