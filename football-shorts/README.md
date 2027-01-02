# What If Football? shorts

Cartoon football "what if" videos for YouTube Shorts. Each episode is a folder in `episodes/` with two files:

- `script.txt`: the narration, one spoken line per row. The format is explained at the top of `kit/audio.py`.
- `scene.js`: the 3D shots, timed to script lines. `episodes/carlos-wall/scene.js` is the example to copy from. `kit/kit.js` has the people, ball, camera and tag helpers.

`neuer-titanic/` is episode 1, made before the kit existed. Its ship, sea, iceberg and Greenland are worth borrowing.

## Make an episode

    kit/setup.sh                    # once per machine: three.js, free Kokoro voice (George)
    kit/make.sh <episode> audio     # voice, sounds, music, and the timing of every line
    kit/make.sh <episode> preview   # build/preview.jpg, one frame per shot
    kit/make.sh <episode> video     # upload/<episode>.mp4

Needs node, Playwright with Chromium, python3, ffmpeg and the Inter font.

## House rules

- Format: "Could prime <player> have <changed a famous event>?" Then a deadpan case, a twist, and a last line that tops it. 40 to 55 seconds.
- Every joke needs something to look at. Give objects googly eyes and feelings. Cut every 1 to 3 seconds.
- Football facts must be right: preferred foot, position, shirt number, what the player is known for.
- Real players only as obvious cartoons, affectionate jokes about their football. No club badges, sponsors, cloned voices, or jokes about private life, looks, race, religion, injuries or crimes.
- No events where the joke lands on victims: no wars' atrocities, terror attacks, or recent disasters.
- New world, new player and new kind of ending each time. Check `episodes.csv` first.
- Names George says wrong go in `SAY` at the top of the voice part of `kit/audio.py`.
- Check the preview for cropped faces, hidden signs, and things passing through each other.
