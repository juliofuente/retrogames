// Por los viejos tiempos|#0b2a4a
// @cartas
// Generado desde solitaire.db (auldlangsyne) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    found: {"base": 1, "step": 1, "suit": "any"},
    tab: {"build": "any", "move": "one", "empty": "none"},
    stock: { to: "tab" },
    piles: () => P.mk([["stock", 1], ["found", 4], ["tab", 4]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["U", "U", "U", "U"], "aces": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#1864ab", "#0b2a4a"], back: ["#a61e1e", "#5a0c0c"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "El mazo reparte en la mesa y el palo da igual", deco: ["🃏", "🥂", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#1864ab", "#0b2a4a"],
    music: { mode: 'dorian', bpm: 77, wave: 'sine', style: 'chill', root: 59 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Auld Lang Syne", tag: "The stock deals to the table and suits do not matter", help: "Build the <b>4 foundations</b> from A up to K, any suit. The aces start on the foundations. On the table, a card goes on another one one rank <b>higher</b>, any suit. You move <b>one card at a time</b>. Empty columns <b>cannot be filled again</b>. Tap the stock to deal a new card onto each column. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'porlosviejostiempos', title: "Por los viejos tiempos", emoji: '🥂', color: '#ff922b', origin: "Auld Lang Syne",
    help: "Completa las <b>4 bases</b> del A a la K, sin importar el palo. Los ases ya empiezan en las bases. En la mesa, una carta va sobre otra de <b>un número más</b>, del palo que sea. Se mueve <b>una carta cada vez</b>. Las columnas vacías <b>no se pueden volver a llenar</b>. Toca el mazo para repartir una carta nueva en cada columna. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
