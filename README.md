# Reviewer

Review code changes and discuss them with Claude.

![All changed files on one page](docs/screenshots/changes-overview.png)

## Features

Comment on any line or section of a diff, then send the review to Claude.

![Claude working on a review](docs/screenshots/claude-working.png)

Claude answers every thread and can suggest code, which you accept or reject.

![Claude's replies with a suggestion](docs/screenshots/claude-replies.png)

Open a file in its own tab to see it in full, with your threads in place.

![A file in its own tab](docs/screenshots/file-tab.png)

Look at a file as it was in an earlier commit, or at what that commit changed.

![A file as of an earlier commit](docs/screenshots/file-history.png)

## Install

Download the file for your system from the [latest release](https://github.com/Biodiscus/Reviewer/releases/latest).

| System | File | Install |
| --- | --- | --- |
| Fedora | `reviewer-*.x86_64.rpm` | `sudo dnf install ./reviewer-*.x86_64.rpm` |
| Debian, Ubuntu | `reviewer_*_amd64.deb` | `sudo apt install ./reviewer_*_amd64.deb` |
| Any Linux (AppImage) | `Reviewer-*.AppImage` | `chmod +x Reviewer-*.AppImage`, then run it |
| Any Linux (tarball) | `reviewer-*.tar.gz` | `tar xzf reviewer-*.tar.gz`, then run `reviewer` from the extracted folder |
| macOS | `Reviewer-*.dmg` | Open it and drag Reviewer to Applications |
| Windows | `Reviewer Setup *.exe` | Run the installer |

The macOS app is not notarized by Apple, so the first launch is blocked. On macOS 15 or newer, open System Settings > Privacy & Security and click **Open Anyway**. On older versions, right-click the app and choose Open. Or run `xattr -cr /Applications/Reviewer.app` once. Repeat after each update.

## Build from source

```sh
npm ci
npm start      # build and run
npm run package  # build the installers into release/
```
