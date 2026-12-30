// Tréboles de cuatro hojas|#06323a
// @cartas
// Generado desde solitaire.db (fourleafclovers) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    found: {"base": 1, "step": 1, "suit": "any"},
    tab: {"build": "any", "updown": true, "move": "one", "empty": "none"},
    piles: () => P.mk([["found", 4], ["tab", 13, {"fan": "right"}]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU"]}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, { fans: true }),
    status: P.autoStatus,
    felt: ["#0b7285", "#06323a"], back: ["#7a4a12", "#3d2306"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "El palo da igual y sin huecos nuevos", deco: ["🃏", "🍀", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#0b7285", "#06323a"],
    music: { mode: 'dorian', bpm: 83, wave: 'sine', style: 'chill', root: 57 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Four Leaf Clovers", tag: "Suits do not matter and no refilling gaps", help: "Build the <b>4 foundations</b> from A up to K, any suit. On the table, a card goes on another one one rank <b>higher or lower</b>, any suit. You move <b>one card at a time</b>. Empty columns <b>cannot be filled again</b>. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'trebolesdecuatrohojas', title: "Tréboles de cuatro hojas", emoji: '🍀', color: '#f783ac', origin: "Four Leaf Clovers",
    help: "Completa las <b>4 bases</b> del A a la K, sin importar el palo. En la mesa, una carta va sobre otra de <b>un número más o uno menos</b>, del palo que sea. Se mueve <b>una carta cada vez</b>. Las columnas vacías <b>no se pueden volver a llenar</b>. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
