# Darts cam

A free, single-file web app that watches a dartboard through a phone or webcam
camera and scores each dart automatically (301 / 501 / 701, 1–4 players,
double-out, checkout suggestions, voice call-outs).

## Run it

The camera only works over **https**, so host it with GitHub Pages:

1. On GitHub: **Settings → Pages → Build and deployment → Deploy from a branch**.
2. Pick the branch that holds this folder and the `/ (root)` folder, then **Save**.
3. After a minute, open `https://<your-user>.github.io/ai-dump/darts-cam/` on your phone.

(On a laptop you can also open `index.html` from `localhost`, e.g. `npx serve .`)

## Set up

1. **Mount the phone** on a stand beside or above the board, roughly 45° off the
   front, so darts show up as lines. A camera straight in front of the board sees
   darts end-on and can't find the tips.
2. Tap **Start camera**, then **Calibrate**: drag the 4 dots onto the outer edge of
   the double ring where the wires meet (20|1 top, 6|10 right, 3|19 bottom,
   11|14 left) until the drawn rings sit on the real board. Tap **Done**.
3. With the board empty, tap **Board is empty now**.

## Playing

- Throw. When the dart stops moving, its score appears on the screen and on the
  picture.
- Pull your darts; the turn passes to the next player by itself.
- Tap a dart's score to fix it, or **Add dart** for one the camera missed.
- **Voice on** reads out each dart and the score left, handy as the phone is at the board.

## How it works / limits

It compares each still frame with the one before the throw, takes the changed
pixels as the new dart, finds its thin end (the tip), and maps that point onto the
board through the 4-point calibration. One camera can't always see the tip, so
darts close to a wire are sometimes given the neighbouring segment — check and
tap to fix. If darts are often wrong, try **Game & settings → Detection
settings**: change the sensitivity, tell it which end of the dart is the tip in
your camera view, and turn on the red change view to see what it detects.
Steady lighting helps a lot.
