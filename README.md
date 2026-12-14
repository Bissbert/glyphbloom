# glyphbloom

Flowers made of letters. A static site with no build step and no dependencies.

- `index.html`: build an ASCII bouquet, add a note and send it as a link. The recipient sees it bloom.
- `garden.html`: type, and each letter grows a flower drawn with that letter. Erase one and it wilts.
- Export a looping GIF or a video (mp4 where supported, otherwise webm) from either page.

Everything in a gift link lives in the URL fragment (`#b=` / `#g=`), so nothing is sent to a server.

## Run locally

```sh
cd public && python3 -m http.server 8765
```

## Deploy

`public/` is the whole site. `_headers` sets the security headers on Cloudflare Pages.
