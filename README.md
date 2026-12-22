# Kastel for desktop

Desktop app for [Kastel](https://github.com/iagolirapasssos/kastel), the free, open-source screen recording and streaming studio that runs in the browser, for **Windows, macOS and Linux**.

The app opens the published Kastel (kastel.web.app) in its own window. Everything works exactly like the website, and every change to the website reaches the app without a new download. The interface follows the language chosen in Kastel (English, Portuguese or Spanish); the app's own dialogs follow the system language.

## Download

| System | File |
|---|---|
| Windows (installer) | [Kastel-Windows-Setup.exe](https://github.com/iagolirapasssos/kastel-desktop/releases/latest/download/Kastel-Windows-Setup.exe) |
| Windows (no install) | [Kastel-Windows-Portable.exe](https://github.com/iagolirapasssos/kastel-desktop/releases/latest/download/Kastel-Windows-Portable.exe) |
| macOS (Intel and Apple Silicon) | [Kastel-macOS.dmg](https://github.com/iagolirapasssos/kastel-desktop/releases/latest/download/Kastel-macOS.dmg) |
| Linux (any distribution) | [Kastel-Linux.AppImage](https://github.com/iagolirapasssos/kastel-desktop/releases/latest/download/Kastel-Linux.AppImage) |
| Linux (Ubuntu, Debian, Mint) | [Kastel-Linux.deb](https://github.com/iagolirapasssos/kastel-desktop/releases/latest/download/Kastel-Linux.deb) |

The links above always point to the newest version. Every release also includes `SHA256SUMS.txt` so you can check the files.

**First run:**

- **Windows:** the app has no code-signing certificate, so SmartScreen may warn you. Click "More info" and then "Run anyway".
- **macOS:** the app has an *ad hoc* signature (not an Apple Developer ID). Right-click the app > Open > Open. To record the screen, allow Kastel in System Settings > Privacy & Security > Screen Recording and reopen the app.
- **Linux (AppImage):** make it executable (`chmod +x Kastel-Linux.AppImage`) and open it.

## What the app adds to the website

- **Screen and window picker** for "Screen, window or tab" (on macOS 15 or newer, the system's own picker). On Windows, the entire screen can include the computer's audio.
- **Permissions for Kastel only:** camera, microphone, screen capture and fullscreen are granted only to kastel.web.app. Other websites open in the default browser.
- **Teleprompter in another window**, for a second monitor.
- **Shortcuts:** F5 or Ctrl+R reloads, F11 toggles fullscreen, Ctrl + = − 0 zooms, F1 opens the app menu (Windows and Linux; on the Mac it is in the menu bar). Windows and Linux show no menu bar because Kastel uses Alt+letter shortcuts (Alt+R records).
- **New-version notice** at startup (checks this repository's latest release).
- **No internet:** shows a page with "Try again".
- **Google sign-in** in a small window, kept only for older versions of the website that still ask for it. The current Kastel has no sign-in.

## How a new version is published

1. Bump the version: `npm version patch` (or `minor`, `major`).
2. Push to `main`.
3. The **Build desktop apps and release** workflow opens the real app on Linux (it checks the bridge with the website, the browser user agent, Google sign-in when the website has it, and the screen picker), builds the three systems and publishes the `vX.Y.Z` release with its tag. The test runs on every push; the build only runs when the version hasn't been published yet.

You can also run it by hand in Actions > Build desktop apps and release > Run workflow.

## Development

Requires Node.js 22 or newer.

```bash
npm install
npm start          # opens the app
npm run smoke      # automatic test (the same one GitHub Actions runs)
npm run dist       # builds the installer for the current system into release/
```

Files:

```
main.cjs             Window, navigation safety, permissions, screen picker, menu, update check, smoke test
preload.cjs          Tells the website it runs inside the app (exposes window.kastelDesktop)
picker.html/.js      Screen/window picker (picker-preload.cjs is its bridge)
offline.html/.js     Page shown when there is no internet
adhoc-sign.cjs       Ad hoc signature for the universal macOS build
build/icon.png       App icon
.github/workflows/   Test, build and release
```

To point the app at another copy of Kastel (for example your own deployment), change `START` and `KASTEL_HOSTS` at the top of `main.cjs`.

## Security

- The Kastel window runs isolated (`sandbox`, `contextIsolation`, no Node.js in the page). The website only receives `window.kastelDesktop` with the app version and the operating system.
- Only kastel.web.app, kastel.firebaseapp.com and Google's sign-in pages open inside the app; everything else goes to the default browser.
- The app identifies itself to websites as Chrome of the same version (without the word "Electron"), because Google refuses sign-in in browsers that announce themselves as embedded.
- Window names in the screen picker come from other apps and are shown with `textContent` only, never as HTML.

Report security problems privately, as explained in the [main Kastel repository](https://github.com/iagolirapasssos/kastel/blob/main/SECURITY.md).

## License

[PolyForm Noncommercial 1.0.0](LICENSE), the same as Kastel. Commercial use needs a separate license; see the main Kastel repository.
