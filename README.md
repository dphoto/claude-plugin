# Lightbox plugin for Claude

The official [Lightbox](https://lightbox.co) plugin for Claude: look through your photo account from Claude, and build things with the [Lightbox API](https://developers.lightbox.co). What it does and how to use it is in the [plugin's README](plugins/lightbox/README.md).

## Install

In Claude Code:

```
/plugin marketplace add dphoto/claude-plugin
/plugin install lightbox@lightbox
```

## Developing

```
claude plugin validate .
claude plugin validate ./plugins/lightbox --profile directory
claude --plugin-dir ./plugins/lightbox
```

- The plugin has no `version` in its manifest on purpose: each commit counts as a new version, so a push reaches users without a version bump.
- `plugins/lightbox/icon.png` comes from the brand repo (`node sync.js claude-plugin` there). Do not edit it here.

## License

[MIT](LICENSE)
