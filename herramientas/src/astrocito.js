// Astrocito|#0b2a4a
// @cartas
// Generado desde solitaire.db (astrocyte) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    decks: 2,
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "any", "move": "run", "empty": "any"},
    stock: { to: "tab", needAll: true },
    piles: () => P.mk([["stock", 1], ["cell", 4], ["found", 8], ["tab", 8]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["DDDDDDDU", "DDDDDDDU", "DDDDDDDU", "DDDDDDDU", "DDDDDDDU", "DDDDDDDU", "DDDDDDDU", "DDDDDDDU"]}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#1864ab", "#0b2a4a"], back: ["#7a4a12", "#3d2306"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Dos barajas y cuatro celdas", deco: ["🃏", "🔬", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#1864ab", "#0b2a4a"],
    music: { mode: 'dorian', bpm: 73, wave: 'sine', style: 'chill', root: 55 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Astrocyte", tag: "Two decks and four cells", help: "It is played with <b>two decks</b>. Build the <b>8 foundations</b> from A up to K, one per suit. On the table, a card goes on another one one rank <b>higher</b>, any suit. You can move ordered cards <b>of the same suit</b> together. An empty column takes any card. The <b>four cells</b> hold one card each while you make room. Tap the stock to deal a new card onto each column (no column can be empty). As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'astrocito', title: "Astrocito", emoji: '🔬', color: '#ffd43b', origin: "Astrocyte",
    help: "Se juega con <b>dos barajas</b>. Completa las <b>8 bases</b> del A a la K, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b>, del palo que sea. Puedes mover juntas las cartas en orden <b>del mismo palo</b>. Una columna vacía admite cualquier carta. Las <b>cuatro celdas</b> guardan una carta cada una mientras haces sitio. Toca el mazo para repartir una carta nueva en cada columna (no puede haber columnas vacías). Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
