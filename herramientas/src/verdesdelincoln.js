// Verdes de Lincoln|#1b1e21
// @cartas
// Generado desde solitaire.db (lincolngreens) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    decks: 4,
    found: {"mode": "updown", "suit": "any"},
    tab: {"build": "free", "move": "one", "empty": "none"},
    stock: { to: "found" },
    piles: () => P.mk([["stock", 1], ["found", 1], ["tab", 12]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["UUUUUUUUUUUU", "UUUUUUUUUUUU", "UUUUUUUUUUUU", "UUUUUUUUUUUU", "UUUUUUUUUUUU", "UUUUUUUUUUUU", "UUUUUUUUUUUU", "UUUUUUUUUUUU", "UUUUUUUUUUUU", "UUUUUUUUUUUU", "UUUUUUUUUUUU", "UUUUUUUUUUUU"], "fbFirst": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    won: (st, D) => P.of(D, 'tab').every((i) => !st.p[i].length) && P.of(D, 'cell').every((i) => !st.p[i].length),
    felt: ["#495057", "#1b1e21"], back: ["#212529", "#000000"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Cualquier carta vale y sin huecos nuevos", deco: ["🃏", "🏹", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#495057", "#1b1e21"],
    music: { mode: 'dorian', bpm: 75, wave: 'sine', style: 'chill', root: 57 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Lincoln Greens", tag: "Any card goes and no refilling gaps", help: "Move every card on the table to the <b>foundation</b>: a card can go there if it is <b>one rank higher or lower</b> than the top card, any suit. You win when the <b>table is empty</b>. On the table, <b>any card</b> can go on any other. You move <b>one card at a time</b>. Empty columns <b>cannot be filled again</b>. Tap the stock to put a new card on the foundation. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'verdesdelincoln', title: "Verdes de Lincoln", emoji: '🏹', color: '#ff6b6b', origin: "Lincoln Greens",
    help: "Lleva todas las cartas de la mesa a la <b>base</b>: vale una carta de <b>un número más o uno menos</b> que la de arriba, del palo que sea. Ganas al dejar la <b>mesa vacía</b>. En la mesa, <b>cualquier carta</b> puede ir sobre cualquier otra. Se mueve <b>una carta cada vez</b>. Las columnas vacías <b>no se pueden volver a llenar</b>. Toca el mazo para poner una carta nueva en la base. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
