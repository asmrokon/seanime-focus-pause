# FocusPause

Automatically pause Seanime's built-in video player when the application loses focus, and resume playback when you return.

**Praise the Fool!**

## Features

- Automatically pauses playback when Seanime loses window focus.
- Resumes playback when Seanime regains focus.
- Detects window focus, blur, and visibility changes.
- Supports Seanime's built-in NativePlayer and WebPlayer.
- Works with local videos, torrent playback, and online streams.
- Does not interfere with external media players.
- Avoids resuming videos that you manually paused.
- Detects independent playback changes and avoids resuming a different video.
- Uses a short debounce period to prevent unnecessary pause/resume events.

## Installation

1. Open Seanime.
2. Navigate to **Extensions**.
3. Select **Add extensions**.
4. Paste the manifest URL below into **Install from URL**.
5. Select **Find**, then install FocusPause.
6. Review and grant the requested permissions.

### Manifest URL

```text
https://raw.githubusercontent.com/asmrokon/seanime-focus-pause/main/focus-pause.json
```

## How it works

FocusPause monitors whether the Seanime application is focused or in the background.

When Seanime loses focus, it pauses the current built-in playback session. When focus returns, it resumes playback only if FocusPause was responsible for pausing that same session.

Manual playback actions take priority. If you manually pause or resume playback while away, FocusPause will not override that action.

## Permissions

FocusPause requests the following permissions:

| Permission | Purpose |
|---|---|
| `playback` | Read playback state and control pause/resume. |
| `dom-script-manipulation` | Inject a small browser-side script to detect window focus and visibility changes. |

The DOM script permission is required because the extension needs to observe browser window events that are not directly exposed through the playback API.

## Compatibility

Designed for Seanime's built-in NativePlayer and WebPlayer.

External media players are not controlled by FocusPause.

## Troubleshooting

If FocusPause does not work:

1. Make sure the extension is installed and enabled.
2. Confirm that you granted its requested permissions.
3. Restart Seanime and try again.
4. Check the developer console for messages prefixed with `[FocusPause]`.
