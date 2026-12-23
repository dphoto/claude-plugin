---
name: api
description: How to write code against the Lightbox photo hosting API (api.lightbox.co) and its JavaScript SDK (@lightboxco/sdk). Covers which token to use, requests and responses, paging, image URLs, errors and rate limits. Use before writing or debugging any code that reads or changes a Lightbox account or gallery.
---

# Writing code against the Lightbox API

Lightbox hosts photographers' photos and videos in albums and folders, and publishes them as galleries. Everything the Lightbox apps do goes through one JSON API.

## Read the reference first

Do not guess endpoint or parameter names. Fetch the reference and work from it:

- `https://developers.lightbox.co/llms-full.txt` is the whole reference as one markdown file: conventions, then every endpoint with its parameters and the token it needs. Read it before writing calls.
- `https://developers.lightbox.co/openapi.json` is the same contract as OpenAPI 3.1, for generating types or clients.

In JavaScript or TypeScript, use the SDK (`npm install @lightboxco/sdk`) and not hand-written requests. It handles tokens, paging, image sizes and uploads. Its guide is the README at `https://www.npmjs.com/package/@lightboxco/sdk`.

## Pick the right token

| The code will | Use | How to get it |
|---|---|---|
| Show a gallery's photos to visitors (a web page) | An `app_key` plus a read token for that gallery | `POST /apps` once for the key, then `POST /auths` with `auth_type: "read"` and the gallery hostname as `auth_domain` |
| Read the owner's whole account (a script, a build step) | The token of an app with read access | The owner makes an app for the script in Lightbox, under Settings → Apps. It comes with its token |
| Change the account (create albums, upload, edit) | The token of an app with edit access | The same, choosing "View and edit" |
| Delete from the account | The token of an app with write access | Lightbox gives an app write access on request. The owner cannot choose it |

Rules that keep accounts safe:

- An app's token (`pat_…`) is the owner's access to the account. Make one app for each script or tool: every request is recorded under its app, so the owner can see what each one did. It belongs in an environment variable (`LIGHTBOX_TOKEN`) or a secrets store. Never write it into source, commit it, log it, or put it in code that runs in a browser.
- Do not ask the user to paste a token into the conversation. Ask them to set `LIGHTBOX_TOKEN` in their shell or in an ignored `.env` file, and read it from there.
- An `app_key` is not a secret and may ship in a web page. A gallery read token sees only what a visitor to that gallery can see, so it is the right choice for anything public.
- Bulk edits are real. Say what a script will change and get a yes before running it against the account. Offer a dry run for anything that touches many records.
- A token with edit access gets `403 token_scope` on any delete, and on more than 120 changes a minute a `429`. Do not work around either: plan the script to stay inside them.
- Do not use the `app_key` of a Lightbox app (the Lightroom plugin's, Director's) or ask for the owner's password. Password sign-in is for Lightbox's own apps.

## Requests

- Base URL: `https://api.lightbox.co/v3`.
- Resources are `/{resource}` and `/{resource}/{id}`. GET lists or gets, POST creates, PATCH updates, DELETE deletes.
- Send the token in the `Auth-Token` header. `Authorization: Bearer <token>` also works.
- Send a `User-Agent` that names the app. A request without one is refused with a `403` before it reaches the API.
- Parameters go in the query string or a JSON body.
- Most get, update and delete calls accept several comma-separated ids in one request.

## Responses

Every response is an envelope: `{ "version": 3, "method": "albums.list", "status": 200, "result": … }`. The SDK returns `result` alone.

- An error has `message` and a machine-readable `error` such as `parameter_missing`, `invalid_token` or `account_full`. Branch on `error` (the SDK's `e.code`), not on the message.
- Timestamps are Unix seconds, not milliseconds. `album_date` is free text the owner typed.
- Deletes are soft: the record stops appearing, and support can restore it for a while.

## Albums, folders and files

- An album (`album_folder: false`) holds files. A folder (`album_folder: true`) holds albums and other folders, and no files of its own.
- `album_id` is a short string key such as `4b8abj`. `file_id` is a number.
- A file belongs to the account and can be in several albums.
- `GET /albums` lists the top level. `GET /albums?album_parent=<key>` lists what a folder holds. With an app's token, `GET /albums?flat=true` returns every album in the account at once.
- `GET /files?album_id=<key>` lists an album in its own order. Without `album_id` it lists everything the token can see, newest first.

## Image and video URLs

- A file's `file_url` is a ready-to-use image address. Treat it as opaque: never parse or rebuild it.
- Append `?s=<pixels>` for the longest edge you want, for example `?s=640`. The server rounds up to the next size it keeps (400, 640, 960, 1280, 1920, 3840) and stops at the largest that exists, so any value is safe.
- A video's `file_url` is its poster image. Its playable address is `file_video`: an HLS stream (`.m3u8`) or a direct `.mp4`.
- An album's `cover` is a small file record with its own `file_url`.
- `file_dimensions` is the original `width,height`. Use it to reserve space before an image loads.
- In the SDK: `getSrc( file, 640 )`, `getVideoSrc( file )`, `getDimensions( file, size )`, `getBestSize( width, height )`.

## Paging

- Lists take `limit` and `offset`. `albums`, `files` and `suggestions` lists also return a `pagination` block with `total` and `has_next`.
- Walk pages until `has_next` is false. In the SDK, `for await( const file of client.files.iterate( { album_id } ) )` does this.

## Rate limits

- 600 requests a minute per IP address, and 120 changes a minute for one app's token. On a `429`, wait and retry with jitter; `retry-after` says how long when it is present.
- `POST /auths` is much stricter: about ten a minute per IP address and five a minute for one gallery. Keep a gallery token for the visit (it lasts a day) and ask for a new one only after a `401 invalid_token`.

## Looking at the account while you build

This plugin also connects Claude to the user's account, with tools that read it: `albums`, `all_albums`, `files`, `images`, `suggestions`, `favourites`, `stats` and `account`. Use them to find a real `album_id`, check what an album holds, see what visitors favourited and how often they visited, or see the account's plan and storage, so the code you write is tested against real ids. If the user allowed changes when they signed in, there are also tools that create and edit albums and photos' details. Code you write for the user changes the account through the API, with the token of an app the user made.
