// Everything the bar might want to change without touching the rest of the site.
// Leave a value empty ('') and the page simply doesn't show it.
window.PLONK = {
  address: '',            // e.g. 'Várkerület 1'
  phone: '',
  hours: [],              // e.g. [['Mon to Thu', '16:00–00:00'], ['Fri', '16:00–02:00']]
  plonkHour: { time: '5–7pm', days: '', offer: '' },

  // [name, par, what it is]
  holes: [
    ['Várkerület', 2, 'The ring road round the old town'],
    ['Tűztorony', 3, 'Through the gate of the fire tower'],
    ['Hűségkapu', 2, 'The Gate of Loyalty, for the 1921 vote'],
    ['Lővérek', 3, 'Forest, hills and the Károly lookout'],
    ['Fertő tó', 3, 'Across the lake by the jetty'],
    ['Kékfrankos', 2, 'Vine rows and wine barrels'],
    ['Storno-ház', 4, 'The corner house and the Trinity column'],
    ['Határ', 3, 'The Pan-European Picnic gate, 1989'],
    ['Az utolsó lyuk', 2, 'The Esterházy palace at Fertőd'],
  ],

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
