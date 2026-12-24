# Postbarista

A social media autopilot for cafés. The owner types one line ("New pumpkin latte, now on
the menu") and gets a week of posts: captions in the café's voice, hashtags, a fitting photo,
and a version for Instagram, Facebook, Story and TikTok, planned in a queue and calendar.

- **Studio**: write the line, edit any post, swap the photo or upload your own, see the preview.
- **Queue / Calendar**: what goes out when, search, approve, post now.
- **Automations**: posting times, channels, voice, language, and whether posts need your OK.
- **Several cafés**: one login, a separate workspace for each.

## Run it

```
cd postbarista
npm install
cp .env.example .env    # fill in what you have
npm start               # http://127.0.0.1:3000
npm test
```

| Setting | What it turns on |
|---|---|
| `ANTHROPIC_API_KEY` | Claude writes the posts. Without it, simple English templates do. |
| `PUBLIC_URL` + `APP_PASSWORD` | Reaching it from outside, and automatic posting. Sign in as `barista`. |
| `HOST=0.0.0.0` | Needed on a hosting service. |

The server has to stay on to post on time, and `data/` has to be kept on a permanent disk: it
holds the posts, uploads and account tokens.

Opening `public/` on any static host also works, as a try-out version that keeps everything in
the browser and never posts.

## Automatic posting

In **Automations → Accounts**, enter the Facebook Page ID and a long-lived Page access token
from your own Meta app, with permission to publish to the Page and its linked Instagram
business account. Facebook, Instagram and Stories then go out by themselves.

TikTok is always a reminder with the text and picture ready, because TikTok only opens
automatic posting to apps it has reviewed. Channels that aren't connected work the same way.

If the server was off for more than two hours past a post's time, the post becomes a reminder
instead of going out late.

## Files

- `public/core.js`: the rules (planning, time zones, queue), shared by server and browser.
- `public/app.js`, `api.js`: the screens, and the switch between server and browser mode.
- `server.js`: storage, Claude, the posting clock. `meta.js`: Facebook and Instagram.
- `public/photos/`: starter photos from Unsplash (Unsplash License).
