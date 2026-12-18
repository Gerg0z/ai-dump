# Darts cam

A free web app that watches your dartboard through a phone camera and scores
each dart automatically. No install: open it in the phone's browser.

**Games**
- **X01**: 301 / 501 / 701, double-out or any finish, 1–5 legs, checkout suggestions, averages.
- **Cricket**: 15–20 and bull, with an optional round limit.
- **Training**: checkout practice (random finishes), Around the World, 121 Checkout.
- **Party**: Shanghai, Halve-It.

During a game it checks the board again whenever it's empty, so a bumped phone is
followed automatically. Up to 4 players, unfinished games can be continued from the home screen or
**My games**, and an optional voice calls out every dart and the score left.
Everything also works without the camera: tap **Enter dart**.

## Run it

The camera only works over **https**, so host it with GitHub Pages:

1. Make the repository public (or use a GitHub plan that allows Pages on private repos).
2. **Settings → Pages → Deploy from a branch**, pick the branch with this folder and `/ (root)`, **Save**.
3. Open `https://<your-user>.github.io/ai-dump/darts-cam/` on your phone.

Locally: `npx serve .` in the repository and open `http://localhost:3000/darts-cam/`.

## Setting up the camera

1. Fix the phone on a stand beside or above the board, about 45° off the front,
   so darts show as lines. Straight in front, darts are seen end-on.
2. Start a game with **Score with the camera** on. The calibration screen shows a
   square viewfinder and finds the board by itself (by its red and green rings; it
   assumes the 20 is at the top). It marks only the bullseye and tells you live how
   to aim the camera: which way to turn it, closer or further, or whether the angle
   is too steep. When the bullseye sits in the middle circle and the banner turns
   green, tap **Play**. (**Adjust by hand** lets you drag four dots instead.)
3. Throw. Once a dart stops moving its score appears; pull your darts and the turn
   passes on. Tap a dart's score to fix it.

## How it works

- `js/vision.js`: board finding (colour mask → ellipse fit of the double ring →
  rotation from the red/green pattern), a 4-point homography from picture to board,
  and the dart detector (compare still frames, take the changed pixels as the new
  dart, find its thin end, map it onto the board).
- `js/modes.js`: rules for each game.
- `js/app.js`: screens, camera, calibration and game flow. Data stays in the
  browser (localStorage).

## Limits

One camera can't always see the point of the dart, so darts on or near a wire are
sometimes given the neighbouring segment: check the score and tap to fix it. Steady,
even light helps most. In **Settings** you can change the sensitivity, tell it which
end of the dart is the tip in your view, and show what the camera picks up in red.
