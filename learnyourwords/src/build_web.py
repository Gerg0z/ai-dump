# Builds the standalone website / installable app (PWA) into tudtad-web/ and zips it.
import json, shutil, zipfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).parent
OUT = HERE / "urgeneralquiz-web"
shutil.rmtree(OUT, ignore_errors=True); OUT.mkdir()
v = json.loads((HERE / "bank.json").read_text())["v"]

page = (HERE / "index.html").read_text()
assert page.count("const WEB = false;") == 1 and page.startswith('<meta charset="utf-8">')
page = page.replace("const WEB = false;", "const WEB = true;")
head = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="Learn words in 10 languages, from B1 to C2: a learning path, spaced review, listening and matching. In English, Hungarian and German.">
<meta property="og:type" content="website">
<meta property="og:title" content="learnyourwords – learn languages">
<meta property="og:description" content="Learn words in 10 languages, from B1 to C2: a learning path, spaced review, listening and matching. In English, Hungarian and German.">
<meta property="og:url" content="https://gerg0z.github.io/ai-dump/learnyourwords/">
<meta property="og:image" content="https://gerg0z.github.io/ai-dump/learnyourwords/icon-512.png">
<meta name="theme-color" content="#7c3aed">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes">
"""
page = head + page[len('<meta charset="utf-8">\n'):]
page = page.replace("</style>", "</style>\n</head>\n<body>", 1)
page += """
<script>if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js"));</script>
</body>
</html>
"""
(OUT / "index.html").write_text(page)
shutil.copy(HERE / "bank.json", OUT / "bank.json")

(OUT / "manifest.webmanifest").write_text(json.dumps({
    "name": "learnyourwords – learn languages", "short_name": "learnyourwords", "start_url": "./", "scope": "./",
    "display": "standalone", "background_color": "#ffffff", "theme_color": "#7c3aed", "lang": "en",
    "icons": [{"src": f"icon-{n}.png", "sizes": f"{n}x{n}", "type": "image/png", "purpose": "any maskable"} for n in (192, 512)],
}, ensure_ascii=False, indent=1))

# network first so new questions arrive, cache as the offline fallback
(OUT / "sw.js").write_text(f"""const C = "urgeneralquiz-v{v}";
const FILES = ["./", "index.html", "bank.json", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("urgeneralquiz") && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {{
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;   // Google sign-in traffic goes straight to the network
  const net = fetch(e.request).then(r => {{ if (r.ok) {{ const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); }} return r; }});
  const saved = () => caches.match(e.request, {{ignoreSearch: true}});
  const slow = new Promise(ok => setTimeout(() => saved().then(r => r && ok(r)), 3000));   // weak signal: after 3 s the saved copy opens, the fresh one is kept for next time
  e.respondWith(Promise.race([net.catch(() => saved().then(r => r || Response.error())), slow]));
}});
""")

font = next((p for p in ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"] if Path(p).exists()), None)
for n in (192, 512):
    im = Image.new("RGB", (n, n), "#7c3aed"); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(font, int(n * .62)) if font else ImageFont.load_default()
    d.text((n / 2, n / 2), "L", font=f, fill="white", anchor="mm")    # glyph stays inside the maskable safe zone
    im.save(OUT / f"icon-{n}.png")

z = HERE / "urgeneralquiz-web.zip"
with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as zf:
    for p in sorted(OUT.iterdir()):
        zf.write(p, p.name)
print("built", [p.name for p in sorted(OUT.iterdir())], "| zip", z.stat().st_size // 1024, "KB")
