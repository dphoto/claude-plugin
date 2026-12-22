# Lightbox plugin for Claude

Connects Claude to your [Lightbox](https://lightbox.co) account and teaches it to build things with the [Lightbox API](https://developers.lightbox.co).

## What you get

- **Your account in Claude.** Six read-only tools (`albums`, `files`, `suggestions`, `favourites`, `stats`, `account`) so Claude can find albums and photos, count what the account holds, see what visitors favourited and how often the gallery was visited, and report its plan and storage. Nothing in the account can be changed through them.
- **Skills for building with the API:**
  - `/lightbox:api`: how the API works, which token to use, image URLs, paging, errors and rate limits.
  - `/lightbox:gallery-page`: put a gallery on your own website, starting from a one-file template with an album index and photo grids.
  - `/lightbox:upload`: upload a folder of photos and videos to an album with a script, or build uploading into an app.

Claude picks the right skill on its own when you describe what you want; the slash commands are there if you want to ask for one by name.

## Install

In Claude Code:

```
/plugin marketplace add dphoto/claude-plugin
/plugin install lightbox@lightbox
```

The first time Claude uses the connector it sends you to Lightbox to sign in and allow it. There is no token to copy.

To get updates as they are published, turn on auto-update for the `lightbox` marketplace in `/plugin`.

## Tokens

- The connector needs no token: you sign in to Lightbox and allow it, and you can disconnect it at any time in your Lightbox account.
- A script works through an app of its own. In Lightbox, under Settings → Apps, make an app for it: the app comes with a token, and everything the script does is recorded under the app's name.
- Scripts that change your account, such as the upload script, need an app with edit access, and read its token from the `LIGHTBOX_TOKEN` environment variable. Set it in your own shell; do not paste it into a conversation.
- An app with edit access can create and change things but cannot delete. You can give an app a new token, or delete the app, at any time.

## License

[MIT](../../LICENSE)
