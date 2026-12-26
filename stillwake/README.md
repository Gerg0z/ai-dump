# Stillwake

Turns a picture or an idea into a short video. Pick a camera move, preview it free on your own picture, then make the real thing with a video model on OpenRouter. No packages to install.

## Run it on your computer
1. Install Node 20.12 or newer.
2. Copy `.env.example` to `.env`. Fill in `OPENROUTER_API_KEY` (from openrouter.ai/keys; set a spending limit there) and an `APP_PASSCODE` of 12 characters or more.
3. `npm start`, then open http://localhost:3000. Videos are saved in `.data/`.

## Put it online
1. **Supabase:** make a project, open the SQL editor, run `supabase/schema.sql`. From the project settings copy the project URL and the service role (secret) key.
2. **Vercel:** import this repository and set **Root Directory** to `stillwake`. Add `OPENROUTER_API_KEY`, `APP_PASSCODE`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` as environment variables, then deploy.
3. **Phone:** open the site, then Share > Add to Home Screen.

Never put keys in the code or in a chat. They stay on the server; the browser never gets them.

## Good to know
- The app is free, the videos are not: OpenRouter charges for each one.
- It is made for one owner. Everyone with the passcode shares the same videos and spends the same balance. Changing the passcode signs everyone out.
- Models, lengths and prices come live from OpenRouter. The app opens on HappyWan if it is listed, otherwise Wan 3.0. `DEFAULT_MODEL` overrides that.
- A finished video is saved the next time the app is open. OpenRouter keeps its copy for a limited time, so do not leave it for days.
- Supabase's free plan limits file size and total storage.

`npm test` runs against a stand-in for OpenRouter and costs nothing.

Font: Bricolage Grotesque, SIL Open Font License (`public/bricolage-LICENSE.txt`).
