// Everything the bar might want to change without touching the rest of the site.
// Leave a value empty ('') and the page simply doesn't show it.
window.PLONK = {
  address: '',            // e.g. 'Várkerület 1'
  phone: '',
  hours: [],              // e.g. [['Mon to Thu', '16:00–00:00'], ['Fri', '16:00–02:00']]
  plonkHour: { time: '5–7pm', days: '', offer: '' },

  // Beat the Ball: what a win is worth, and how well the Ball throws
  // (average miss in mm: 20 is about an even game, lower is harder)
  discount: 10,           // percent
  ballMiss: 20,

  holes: [['Várkerület', 2], ['Tűztorony', 3], ['Hűségkapu', 2], ['Lővérek', 3], ['Fertő tó', 3], ['Kékfrankos', 2], ['Storno-ház', 4], ['Határ', 3], ['Az utolsó lyuk', 2]],

  // [name, what's in it, price in Ft]
  drinks: {
    'Cocktails': [
      ['Hole in One', 'Kékfrankos spritz, blood orange, soda', ''],
      ['Bullseye', 'Apricot pálinka sour, lemon, honey', ''],
      ['Black Ball', 'Unicum, ginger beer, lime', ''],
      ['Birdie', 'Elderflower gin and tonic, cucumber', ''],
      ['The Mulligan', 'Espresso martini, vanilla', ''],
    ],
    'Beer + wine': [['Draught lager', '', ''], ['Local craft IPA', '', ''], ['Soproni Kékfrankos', '', ''], ['Fröccs, your way', '', '']],
    'Soft': [['House lemonade', '', ''], ['Elderflower soda', '', ''], ['Coffee, all kinds', '', ''], ['Alcohol-free beer', '', '']],
  },
};
