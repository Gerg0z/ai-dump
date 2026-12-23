# Sinkers sports bar

One-page site for a made-up sports bar with darts, pool and mini golf. Scrolling drives a 3D scene: three darts land a 180, a pool break pots four balls, and a putt goes through a windmill. Below that are a playable dart game, prices, the week's events, the menu and a booking form.

No build step. Serve the folder with any web server (`python3 -m http.server`); opening the file directly won't load the 3D module.

- `index.html`: page text, opening hours, address
- `page.js`: prices, weekly events, menu, dart game, booking form. The form is a demo and sends nothing.
- `ride.js`: the 3D scene. Camera positions are in `SHOT`.
- `style.css`: colours and fonts are at the top
- `vendor/three.min.js`: three.js 0.186.1 (MIT)
- `fonts/`: Bowlby One and Instrument Sans (SIL Open Font License)
