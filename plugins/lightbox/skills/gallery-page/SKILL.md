---
name: gallery-page
description: Build a web page or site section that shows photos from a Lightbox gallery, such as a portfolio grid, an album index with covers, or an embed in an existing website. Use when someone wants their Lightbox photos displayed on a site they control.
---

# Showing a Lightbox gallery on a web page

The page signs in to one gallery as a visitor, lists its albums, and shows their photos. It needs no server and no account password. Read the `api` skill in this plugin first for the API's conventions.

## What to ask for

1. The gallery's address: its hostname, such as `name.lightbox.co` or a custom domain. No `https://`.
2. Whether the gallery has a password. Individual albums can have one too.
3. Where the page will live: a plain HTML file, or a site with a build step (then install the SDK from npm).

## Steps

1. **Get an app key, once.** It identifies the site and is not a secret. Register with one request, using a name and a contact email the user gives you:

   ```bash
   curl -X POST "https://api.lightbox.co/v3/apps" \
     -H "Content-Type: application/json" \
     -d '{"app_name": "My Portfolio", "developer_email": "you@example.com", "app_type": "web"}'
   ```

   The `result` holds `app_key`. Keep it in the site's config and reuse it. Ask before sending the request: it records the email with Lightbox.

2. **Start from the template.** Copy `${CLAUDE_SKILL_DIR}/gallery.html` into the project and set `APP_KEY` and `GALLERY` at the top of its script. It is one file with no build step: an album index with covers, folders you can open, and a photo grid for each album. Adapt its markup and styles to the site instead of writing the API calls again.

3. **With a bundler**, run `npm install @lightboxco/sdk` and import from `@lightboxco/sdk` in place of the `esm.sh` address.

4. **Try it** by serving the folder locally (`npx serve .`) and opening the page. A `file://` page cannot load modules.

## Rules the page must follow

- **Use a gallery read token, never a personal access token.** A personal access token is the owner's access to the whole account, hidden albums included. Anything in a web page is public.
- **Keep the token for the visit.** Store it in `sessionStorage` and reuse it. Ask for a new one only when a request fails with `invalid_token`. `POST /auths` allows about ten requests a minute per IP address and five a minute per gallery, so a page that signs in on every load will lock visitors out.
- **Size images for their box.** `getSrc( file, getBestSize( width, height ) )` picks the right rendition for the screen. Do not load full-size images into a grid.
- **Reserve space.** Set `width` and `height` from `getDimensions( file, size )`, or use a fixed aspect ratio with `object-fit: cover`, so the page does not jump as images load. Add `loading="lazy"`.
- **Folders hold albums, not photos.** List a folder's contents with `client.albums.list( { album_parent: album.album_id } )`.
- **Protected albums** have `album_protected: true`. Ask the visitor for the password and pass it as `album_password` when listing the album's files.
- **Videos** come back in the same lists. `getSrc( file, size )` is the poster image, and `getVideoSrc( file )` is the playable address. A stream ending in `.m3u8` plays natively in Safari; other browsers need a player such as hls.js.
- **A missing cover** is normal: `getSrc( album.cover, size )` returns `undefined` for an album without one.

## Building the page on a server instead

A static site generator or server can fetch the albums at build time and write plain `<img>` tags, so visitors make no API calls at all. Sign in the same way, with the app key and a gallery read token, so that hidden and protected albums stay out of the output. The addresses in `file_url` are public and are not tied to the token that listed them, so they can be written into the page. Rebuild when the gallery changes.
