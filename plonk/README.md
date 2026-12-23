# Plonk social club

One-page site for Plonk, Sopron, built from the brand sheet. Scrolling follows the Ball as it falls through four 3D rooms: the wordmark, crazy golf (hole 02, the fire tower), darts and pool. Below that: nine playable mini golf holes based on places around Sopron, Beat the Ball (a playable darts match that wins a discount code), a working scorecard, the drinks list and a booking request form.

No build step. Serve the folder with any web server (`python3 -m http.server`); opening the file directly won't load the 3D.

- `config.js`: address, hours, Plonk Hour, prices, hole names, discount size and game difficulty. Empty values stay hidden.
- `index.html`, `style.css`: page text and look
- `page.js`: scorecard, drinks, booking form
- `ride.js`: the scroll scenes. Camera positions are in `SHOT`.
- `holes.js`: the nine hole layouts and the ball physics; `course.js`: the landmark models and the golf game
- `game.js`: Beat the Ball
- `models.js`: the Ball, dartboard and darts, shared by both
- `logo.js`: wordmark outlines
- `vendor/three.min.js`: three.js 0.186.1 (MIT); `fonts/`: Bagel Fat One, DM Mono, Instrument Serif (SIL Open Font License)

## Before launch

- The booking form doesn't send anything yet.
- Discount codes are made in the visitor's browser, so anyone technical could fake one, and staff have no list to check against. Real codes need a small server that issues and redeems them.

The Bagel Fat One font file has ő, ű, Ő and Ű added, since the original lacks them.
- The one-try-a-week limit on Beat the Ball is kept in the visitor's browser, so clearing it or using another device gives a new try. The same server could enforce it.

## Golf difficulty

Everything that makes a hole hard is data in `holes.js`: `movers` (`every` is seconds there and back, higher is easier), `sand`, gate widths in `blocks`, and the largest speed that still drops in the cup (in `step`).
