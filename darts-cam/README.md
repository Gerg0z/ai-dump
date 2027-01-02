# Darts cam

A free web app that watches your dartboard through a phone camera and scores
each dart automatically. No install: open it in the phone's browser.

**Games**
- **X01**: 301 / 501 / 701, double-out or any finish, first to / best of any number of legs or sets (a set is first to 3 legs), teams of any size that share one score, checkout suggestions, averages.
- **Cricket**: 15–20 and bull, with an optional round limit.
- **Training**: checkout practice (random finishes), Around the World, 121 Checkout.
- **Party**: Shanghai, Halve-It.

During a game it checks the board again whenever it's empty, so a bumped phone is
followed automatically. Up to 12 players, unfinished games can be continued from the home screen or
**My games**, and a caller announces each turn's score and what is left on a checkout (English or Hungarian, by a recorded announcer or one of the phone's voices, see Settings); the route is shown under every player's score.
Everything also works without the camera: tap **+ Dart**.

## Run it

The camera only works over **https**, so host it with GitHub Pages:

1. Make the repository public (or use a GitHub plan that allows Pages on private repos).
2. **Settings → Pages → Deploy from a branch**, pick the branch with this folder and `/ (root)`, **Save**.
3. Open `https://<your-user>.github.io/ai-dump/darts-cam/` on your phone.

Locally: `npx serve .` in the repository and open `http://localhost:3000/darts-cam/`.

## Setting up the camera

1. Fix the phone on a stand to the **left of the board**, about 40° to the side
   (30–55° works), 60–100 cm away, roughly at board height. You throw from the front,
   so you never block it, and darts show as lines instead of end-on.
2. Start a game with **Score with the camera** on. The calibration screen shows a
   square viewfinder and finds the board by itself (by its red and green rings; it
   assumes the 20 is at the top) and works out the perspective of the side view. It
   marks only the bullseye and tells you live how to place the camera: which way to
   turn it, move it to the left of the board, more to the front, closer or further. When the bullseye sits in the middle circle and the banner turns
   green, tap **Play**. (**Adjust by hand** lets you drag four dots instead.)
3. Throw. Once a dart stops moving its score appears; pull your darts and the turn
   passes on. Tap a dart's score to fix it.

## How it works

- `js/vision.js`: board finding (colour mask → ellipse fit of the double ring →
  bullseye → full perspective from the ellipse and the bullseye: the bullseye's polar
  line is the image of the line at infinity, so perpendicular board diameters are
  found as conjugate directions → rotation from the red/green pattern), a 4-point
  homography from picture to board,
  and the dart detector (compare still frames, take the changed pixels as the new
  dart, find its thin end, map it onto the board).
- `js/modes.js`: rules for each game.
- `js/qr.js`: draws the QR code that opens the phone as the camera (`?cam=CODE`).
- `js/jsqr.js`: reads that QR code when the phone scans it inside the app (jsQR, Apache 2.0, loaded only then).
- `js/link.js`: a phone as the camera of a laptop (WebRTC video over the Wi-Fi, found through a room code).
- `js/app.js`: screens, camera, calibration and game flow. Data stays in the
  browser (localStorage).

- **Camera shake**: every time the picture settles it is lined up with the last one first
  (shift, turn, stretch). A nudge moves the calibration along and is never counted as a dart.
- **The point**: a small neural network (`js/tipnet.js`, 150 KB, runs on the phone) looks at a
  flattened close-up of the board before and after the dart and finds where the point goes in,
  using the steel tip and the shadows that meet it. It was trained on simulated darts only
  (`tools/tipnet`). A moment later the app looks again and takes back a dart that isn't there.
- **Grid lock**: after the board is found, the scoring grid is locked onto the colours of the
  segments, to about a millimetre.

### Single or double?

A phone lens bends the picture slightly, so a perfectly straight grid can be 2 mm off at the double ring, which
is only 8 mm wide. While the board is empty, the app therefore measures where the red and green bands really are,
all the way round, and corrects every dart by that (`measureRings` and `unbend` in `js/vision.js`).
`node test/bench.js 7 3 d` throws only at the double ring through such a lens; `d0` does the same without the correction.

## Limits

One camera can't always see the point of the dart, so darts on or near a wire are
sometimes given the neighbouring segment: check the score and tap to fix it. Steady,
even light helps most. In **Settings** you can change the sensitivity, tell it which
end of the dart is the tip in your view, and show what the camera picks up in red.

## Statistics, computer opponent and practice games

- `js/stats.js` works out averages, first 9, checkout rate, hits per double, the dart map and the trend from the
  turn log each game keeps (`G.log`). Finished games are also stored apart (`dcam-stats`, up to 400).
- X01 can be played against the computer (ten levels, from about 20 to about 98 a turn).
  Every level is a character, and its aim is steered so that a single game stays near its average.
- More games: Bob's 27, High score and Killer.

## Online play

`js/online.js` keeps one Firestore document per room (`darts/{CODE}`), shared by a six-character code. Each phone
scores its own player. The project's Firestore rules need the block in `firestore.rules`, added next to the
existing ones. To try it locally, run the Firestore emulator and open `index.html?test&emu=PORT`.

## Account

`js/cloud.js` signs in with Google (Firebase Auth) and keeps games, statistics and personal settings in Firestore
under `dartsave/{uid}`, readable only by that player (see `firestore.rules`). Everything also stays on the phone:
changes are remembered and sent when there is a connection, and when two devices have the same game the newer one
wins. Camera and calibration settings stay on each phone. When the app runs from the home screen it goes to Google
and back instead of using a pop-up; for that the page's address must be listed under the web client's
"Authorised redirect URIs" in the Google Cloud console.

## Tests

`node test/app/all.js [seed]` runs everything in about seven minutes: accounts, friends and online play against local
Firebase emulators with the real `firestore.rules`, every screen, the camera on simulated boards, and a random
player (`fuzz.js`) that taps through games on random screen sizes and reports anything broken. Without a seed, each run
is different. It needs Node with Playwright, Java 21 and Python 3; the rest is downloaded the first time.

## Profile and friends

`js/friends.js`. A signed-in player has a profile: name, picture (cut to 192 × 192 on the phone), averages, darts
thrown and 180s. The numbers come from the saved games under the names the player picked as their own
(`profileSums` in `js/stats.js`). Only the last 400 games are kept in full; of older ones the totals stay
(`dcam-old`), so the counters keep growing. Friends find each other by an 8-character code, both have to agree,
and only then can they see each other's profile and send invitations to online games. Invitations show up while
the app is open. The database needs the `dartspro`, `dartscode`, `dartsfr` and `dartsinv` blocks of `firestore.rules`.

## Matches

`matchWinner()` in `js/modes.js` decides when a match is over. "First to" ends at that number, "best of" ends when
nobody can catch the leader any more; if everything is played and the leaders are level it is a draw.
**Who starts** can be the first player on the list, or a **throw for the bull**: everyone throws one dart and
the closest to the middle starts. The camera measures the distance in mm; anyone level with the closest
(within 2 mm) throws again. Without the camera, tap whoever was closest. Not available in online games.

Players take turns at starting legs, and at starting sets. `node test/match.js` checks all of this.

## Announcer voice

`voice/en.bin` holds short MP3 clips one after another and `voice/en.json` says where each one starts
and how long it is. They were made with [ElevenLabs](https://elevenlabs.io) on its free plan, so they are
for non-commercial use with credit. Lines without a clip are spoken by the phone's own voice.

## Hoot and the sketches

Hoot the owl is modelled in code with Blender (`python tools/owl.py 560 48`, needs `bpy`), and the
chalk sketches are drawn by `tools/sketches.py`. The finished pictures are in `art/`.

## A dart behind another

The point of a dart is always its part furthest back, so an earlier dart can hide it.
`behind()` in `js/vision.js` notices this, guesses the point from how long this player's darts
look from the camera, and marks the dart as hidden (blue sticker, Hoot asks to pull the front
one first). While the darts are pulled, `recheck()` looks at every picture, hand in view or not,
and measures the hidden dart again against the empty board as soon as it is free. If the score
changes, the turn is corrected (`onFix` in `js/app.js`). A dart fixed by hand is left alone.

Pulling one dart is enough, the others can stay in: each dart is judged by the part of the picture
that only it covers (`mine()`), as the one behind fills its place. A dart that was never counted is
found then too (`another()`).

`node test/behind.js [seed] [scenarios]` plays exactly this, and with `3` at the end a third dart stays in.

When the scanner starts again in the middle of a turn (a lost phone connection, leaving the game and
coming back) it has no picture of the empty board: `isOut()` uses the turn's own darts to tell a
pulled dart from a new one. `node test/restart.js [seed] [boards]` plays this.
