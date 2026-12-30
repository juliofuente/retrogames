// Filas de cuatro|#0b3d1a
// @cartas
// Generado desde solitaire.db (rowsoffour) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    decks: 2,
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "any", "move": "one", "empty": "any"},
    stock: { to: "waste", n: 1, redeals: 2 },
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 8], ["tab", 8]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU"]}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#2b8a3e", "#0b3d1a"], back: ["#a61e1e", "#5a0c0c"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Dos barajas y el palo da igual", deco: ["🃏", "4️⃣", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#2b8a3e", "#0b3d1a"],
    music: { mode: 'dorian', bpm: 74, wave: 'sine', style: 'chill', root: 56 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Rows of Four", tag: "Two decks and suits do not matter", help: "It is played with <b>two decks</b>. Build the <b>8 foundations</b> from A up to K, one per suit. On the table, a card goes on another one one rank <b>higher</b>, any suit. You move <b>one card at a time</b>. An empty column takes any card. Tap the stock to draw cards one at a time; you can turn it over two times. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'filasdecuatro', title: "Filas de cuatro", emoji: '4️⃣', color: '#b197fc', origin: "Rows of Four",
    help: "Se juega con <b>dos barajas</b>. Completa las <b>8 bases</b> del A a la K, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b>, del palo que sea. Se mueve <b>una carta cada vez</b>. Una columna vacía admite cualquier carta. Toca el mazo para sacar cartas de una en una; puedes darle la vuelta dos veces. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
