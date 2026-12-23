---
name: upload
description: Upload photos and videos from a folder on disk into a Lightbox album with a script, or build uploading into an app with the Lightbox SDK. Use when someone wants to send files to their Lightbox account from code, import a shoot, or automate uploads.
---

# Uploading to Lightbox

Uploading changes the account, so it needs the token of an app with **edit** access, which the owner makes in Lightbox under Settings → Apps. This plugin's connector cannot upload. Read the `api` skill in this plugin first for the API's conventions.

## Before running anything

1. Ask the user to put the app's token in the `LIGHTBOX_TOKEN` environment variable, in their own shell or an ignored `.env` file. Do not ask them to paste it into the conversation, and never write it into a file that is committed.
2. Find out where the files should go: an existing album (get its `album_id` with the `albums` tool) or a new one (a title).
3. Do a dry run and show the user the list before the real upload.

## A folder of files

`${CLAUDE_SKILL_DIR}/upload.mjs` uploads every photo and video in one folder to one album. Copy it into the user's project, then:

```bash
npm install @lightboxco/sdk
node upload.mjs ./shoot --title "Smith wedding" --dry-run
node upload.mjs ./shoot --title "Smith wedding"
```

Use `--album <album_id>` in place of `--title` to add to an existing album. `--title` creates a new album each time, so after a failed run, carry on with `--album` and the id the script printed.

What it does, and what to keep if you adapt it:

- **Skips what is already there.** It lists the album first and leaves out any file whose name is already in it, so a failed run can simply be run again.
- **Leaves out hidden files**, including the `._` files macOS writes beside photos on some drives. Those are not images and should never be uploaded.
- **Uploads one file at a time.** The SDK already sends a large file in parallel parts and retries a failed request.
- **Stops early** on an error every other file would hit too: `account_full`, `account_expired`, `invalid_token` or `token_scope`. Any other failure is reported and the run carries on.
- **Waits when it is told to slow down.** An app's token can make 120 changes a minute. On a `429` the script waits a minute and tries that file once more.
- It does not go into sub-folders. For a folder tree, create a Lightbox folder (`album_folder: true`), then an album inside it for each sub-folder with `album_parent` set to the folder's `album_id`, and run the same upload for each.

## Uploading from an app

The whole flow is one call, whatever the file's size:

```js
const file = await client.files.upload( blob, { album_id }, {
	onProgress: ( { loaded, total } ) => showProgress( loaded / total ),
	wait: true
} )
```

- `blob` is a `File` from an `<input type="file">`, a `Blob`, or in Node a `Buffer` or the result of `fs.openAsBlob( path )`. Pass `file_filename` when it is not a `File`.
- The filename must have an extension: the API works out the file's type from it.
- Without `wait`, the result has a `file_id` but no `file_url` until processing finishes. With `wait`, it resolves to the processed file.
- If an error arrives after the file was registered, it carries the file as `e.file`. Check that before uploading the same file again, or the account gets a duplicate.
- Plan limits arrive as error codes: `account_full`, `account_expired`, `file_type` (the plan does not take that kind of file) and `file_size`.
- Never put an app's token in code that runs in a browser. A web app that uploads to the owner's account needs a server of its own to hold the token.
