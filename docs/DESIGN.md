# Reviewer design system

This is the single reference for how Reviewer looks and behaves. Every colour, size and duration below is a CSS
custom property (a "token") defined once in `styles.css`, with light and dark values. UI work uses the tokens and
nothing else.

## Personality

Familiar, neutral and quiet, like a pull request page, with a code editor's neutral greys and one fresh green accent.
The app exists so a person can see clearly what an AI wrote and steer it. The interface stays out of the way:
dense, calm, no decoration, no bold text. Hierarchy comes from size, colour and spacing.

## Colour

Light and dark follow the operating system by default, with a manual override. All pairs below were checked against
WCAG AA (4.5:1 for text, 3:1 for icons and borders that carry meaning).

### Neutrals

| Token | Role | Light | Dark |
| --- | --- | --- | --- |
| `--color-bg` | Page and content background | `#ffffff` | `#1e1e1e` |
| `--color-surface` | Sidebar, top bar, panels, comments | `#f3f3f3` | `#252526` |
| `--color-line` | Dividers and panel borders | `#e0e0e0` | `#3c3c3c` |
| `--color-line-strong` | Input borders, comment borders | `#bdbdbd` | `#5a5a5a` |
| `--color-text` | Primary text | `#1b1b1b` | `#d4d4d4` |
| `--color-text-muted` | Secondary text, icons at rest, line numbers | `#616161` | `#9d9d9d` |
| `--color-hover` | Hover fill (8% of text colour over the surface beneath) | `color-mix(in srgb, var(--color-text) 8%, transparent)` | same |
| `--color-pressed` | Pressed fill (14% of text colour) | `color-mix(in srgb, var(--color-text) 14%, transparent)` | same |
| `--color-scrim` | Behind dialogs (defined, used once a dialog exists) | `rgba(0, 0, 0, 0.25)` | `rgba(0, 0, 0, 0.5)` |

### Accent

The user picks the accent in Settings (green, blue, purple or orange). Green is the default; the others override
the five tokens below through `:root[data-accent="…"]` in `styles.css`. The tables show green.

The green accent is `#61d800` in the light theme. In the dark theme it is a muted green, because the bright one is too
loud on dark.

| Token | Role | Light | Dark |
| --- | --- | --- | --- |
| `--color-accent-fill` | Fill of the primary action | `#61d800` | `#2f7d12` |
| `--color-accent-fill-border` | Border of the primary action | `#3a7d00` | `#2f7d12` |
| `--color-on-accent-fill` | Icon on the primary fill | `#1b1b1b` | `#ffffff` |
| `--color-accent-text` | Links, focus ring, selected-row bar, viewed and success marks | `#3a7d00` | `#7fc25a` |
| `--color-selection` | Selected row background | `#edf5e6` | `#22301b` |

Other accents (light / dark):

| Accent | Fill | Border | Text | Selection |
| --- | --- | --- | --- | --- |
| Blue | `#4da3ff` / `#1f6fd1` | `#0b5cb8` / `#1f6fd1` | `#0b5cb8` / `#79b8ff` | `#eaf4ff` / `#1e2d3e` |
| Purple | `#b78cff` / `#7a49d6` | `#6b3fc4` / `#7a49d6` | `#6b3fc4` / `#c4a5ff` | `#f6f1ff` / `#2f263f` |
| Orange | `#ff9a2e` / `#b35a0a` | `#a34a00` / `#b35a0a` | `#a34a00` / `#ffb066` | `#fff3e6` / `#39291a` |

Contrast of the other accents, worst case of the three (light / dark): accent text on bg / surface / selection is
5.9 / 5.4 / 5.4 in light and 8.0 / 7.4 / 6.7 in dark; the icon on the accent fill is 6.6 / 4.8 (the lowest are blue
in light and orange in dark). Warning, danger and info on the selection tints are at least 5.3 in light and 4.5 in
dark. The on-fill icon is `#1b1b1b` in light and `#ffffff` in dark for every accent.

Never use `--color-accent-fill` for text or thin lines in the light theme: `#61d800` on white is only 1.9:1.

### Semantic colours

Used as text, icon or border colour on the page or panel. Tinted backgrounds are 12% of the colour mixed into
`--color-surface` (see Alerts). Success is the accent text colour.

| Token | Light | Dark |
| --- | --- | --- |
| `--color-danger` | `#c4221b` | `#ff7b72` |
| `--color-warning` | `#8a5a00` | `#e3b341` |
| `--color-info` | `#0b62c4` | `#4493f8` |
| `--color-success` | `var(--color-accent-text)` | `var(--color-accent-text)` |

### Diff and code colours

Added lines use a cooler green than the accent, so a diff never looks like a success message.

| Token | Role | Light | Dark |
| --- | --- | --- | --- |
| `--color-diff-added` | `+` marker and added line count | `#1a7f37` | `#3fb950` |
| `--color-diff-added-line` | Added line background | `#e6f6ec` | `#17301f` |
| `--color-diff-added-word` | Added gutter (line-number cells); changed words once the app marks them | `#c2ebd1` | `#1d3d2a` |
| `--color-diff-removed-line` | Removed line background | `#fdeaea` | `#3a1f22` |
| `--color-diff-removed-word` | Removed gutter (line-number cells); changed words once the app marks them | `#f8cdcd` | `#4a2629` |
| `--color-find-match` | Text found by the find bar | `#fff0a8` | `#4a4200` |
| `--color-find-active-match` | The found text the find bar is on | `#ffb347` | `#7a4500` |
| `--color-syntax-keyword` | Keywords | `#6438b6` | `#c8aafa` |
| `--color-syntax-string` | Strings | `#0954a9` | `#81bcff` |
| `--color-syntax-number` | Numbers | `#774d00` | `#e3b341` |
| `--color-syntax-function` | Functions | `#0d5e65` | `#4dcbbe` |
| `--color-syntax-type` | Types | `#8a4000` | `#f4a770` |
| `--color-syntax-comment` | Comments (italic) | `#555555` | `#b8b8b8` |

The removed marker and removed count use `--color-danger`. Line numbers on a tinted gutter use `--color-text`, because
the tone colours are below 4.5:1 on the gutter tints. The `+` and `−` markers are symbols repeated by the line tint, so
they use the tone colours (at least 3.9:1). Plain code uses `--color-text`.
Syntax colours avoid red and green on purpose. Every one has at least 4.5:1 on the page and on every line and word
tint above.

The syntax highlighter (Shiki) uses one theme that only names CSS variables (`--shiki-token-*`). `styles.css` points
those at the `--color-syntax-*` tokens, so light and dark need no second theme and there is no second palette. Do not
add hex values in TypeScript. Types use `--color-syntax-type` directly through an extra theme rule.

### Approved text-on-background pairs

| Pair | Light | Dark |
| --- | --- | --- |
| Text on bg / surface / selection | 17.2 / 15.5 / 14.7 | 11.3 / 10.3 / 9.4 |
| Muted text on bg / surface / selection | 6.2 / 5.6 / 5.3 | 6.2 / 5.7 / 5.1 |
| Muted text on hover over surface | 4.8 | 4.7 |
| Accent text on bg / surface / selection | 5.1 / 4.6 / 4.6 | 7.8 / 7.1 / 6.5 |
| Icon on accent fill | 9.3 | 5.2 |
| Danger on bg / surface | 5.9 / 5.3 | 6.6 / 6.1 |
| Warning on bg / surface | 5.9 / 5.3 | 8.6 / 7.9 |
| Info on bg / surface | 5.9 / 5.3 | 5.4 / 4.9 |
| Success / warning / danger / info on selection | 4.6 / 5.3 / 5.2 / 5.3 | 6.5 / 7.2 / 5.5 / 4.5 |
| Text on find match / active find match | 15.0 / 9.7 | 6.8 / 5.3 |
| Text on alert tints | 12.8 to 13.3 | 8.1 to 8.7 |

Any new pair must be checked before use. Disabled controls are exempt, but are never the only way to read something.

### Inside VS Code

The VS Code extension loads `vscode-theme.css` after `styles.css`. It only points tokens at the active theme's
`--vscode-*` variables, so every screen follows the theme with no other change:

| Token | VS Code variable |
| --- | --- |
| `--color-bg`, `--color-text`, `--color-text-muted` | `editor-background`, `editor-foreground`, `descriptionForeground` |
| `--color-surface`, `--color-line` | `sideBar-background`, `panel-border` |
| `--color-hover`, `--color-selection` | `list-hoverBackground`, `list-activeSelectionBackground` |
| `--color-accent-fill`, `--color-on-accent-fill`, `--color-accent-text` | `button-background`, `button-foreground`, `textLink-foreground` |
| `--color-danger`, `--color-warning`, `--color-info`, `--color-success` | `errorForeground`, `editorWarning-foreground`, `editorInfo-foreground`, `charts-green` |
| `--color-diff-*` | `diffEditor-inserted*` and `diffEditor-removed*`, `charts-green` |
| `--font-ui`, `--font-mono` | `font-family`, `editor-font-family` |

`color-scheme` follows the theme kind (light or dark) instead of the operating system. The code colours
(`--color-syntax-*`) stay as they are, because VS Code does not hand token colours to webviews. The pairs above are
not guaranteed for a theme, since the theme decides the colours.

## Typography

- **UI font:** the system font, `--font-ui: system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", Cantarell,
  sans-serif`. Nothing is bundled.
- **Monospace in the interface** (file paths, hunk headers, commit hashes, line numbers):
  `--font-mono: ui-monospace, "SF Mono", "Cascadia Mono", "DejaVu Sans Mono", monospace`.
- **Code in diffs:** the user's own settings (font family, size from 8 to 32, ligatures). The default is the generic
  `monospace` at 13px. Never hard-code a code font or size.
- **Weight:** always 400. No bold anywhere. Do not add `font-weight`, `<b>` or `<strong>`.
- Comments in code are italic. Nothing else is italic.

| Token | Size | Use |
| --- | --- | --- |
| `--font-size-caption` | 12px | Uppercase labels (with letter-spacing `.04em`) |
| `--font-size-small` | 13px | Metadata, counts, paths |
| `--font-size-body` | 14px | Interface text, comments, rows |
| `--font-size-title` | 16px | Dialog titles, screen titles |
| `--font-size-heading` | 22px | Welcome and empty-state headings |
| `--line-height-body` | 1.5 | All interface text |
| `--line-height-diff` | 1.4 | Multiplied by the user's diff font size |

Use `font-variant-numeric: tabular-nums` wherever digits line up (counts, line numbers, times).

## Spacing, density and layout

Density is tight. One 4px scale:

| Token | Value |
| --- | --- |
| `--space-1` | 4px |
| `--space-2` | 8px |
| `--space-3` | 12px |
| `--space-4` | 16px |
| `--space-5` | 24px |
| `--space-6` | 32px |

| Token | Value | Use |
| --- | --- | --- |
| `--size-row` | 26px | File rows, menu items, list rows |
| `--size-control` | 28px | Icon buttons, inputs |
| `--size-control-small` | 24px | Icon buttons inside comments and file headers |
| `--size-topbar` | 40px | Top bar |
| `--size-file-header` | 48px | Sticky header above each file |
| `--size-sidebar-default` | 260px | Sidebar and review pane start width |
| `--size-sidebar-min` / `--size-sidebar-max` | 180px / 480px | Limits applied with `clamp()` while dragging, for the sidebar and the review pane |
| `--size-splitter` | 5px | Splitter grab area |
| `--size-dialog-width` / `--size-dialog-height` | 1000px / 720px | Settings dialog; it shrinks to fit the window |
| `--size-icon` | 16px | Icon size |
| `--size-avatar` | 24px | Round avatar before the author in a comment header |

`--sidebar-width` and `--review-pane-width` are set at runtime by their splitters on `.project-body`; double-click removes them.

Panels pad 8px on every side (`--space-2`), so top, bottom, left and right match. Group things with gaps, not margins.
Radius: `--radius` 3px for controls, rows and comments; `--radius-window` 4px for dialogs; `--radius-pill` 999px for badges.

## Window chrome

- **Integrated top bar**, 40px, on `--color-surface`, with a 1px `--color-line` bottom border that runs under the
  OS window buttons. The OS draws only the window buttons: left on macOS, right on Windows and Linux. The top bar
  holds the app icon and the File, Edit and View menu labels, which are text because they are menu names, not action
  buttons. The renderer reads the top bar's computed background and text colours and sends them to the main process
  for the window buttons (`setTitleBarColors`), so the overlay always matches the theme and there is no second copy.
- **Pane toggles:** two icon buttons at the right end of the top bar, just left of the OS window buttons, that show
  or hide the sidebar and the review pane.
- **Project header:** a row under the top bar with the project path in `--font-mono`.
- **Sidebar:** `--color-surface`, collapsible, resizable between 180px and 480px, default 260px.
- **Splitter:** a 1px `--color-line` line with a `--size-splitter` grab area. While hovered or dragged it becomes a 3px
  `--color-accent-text` line. Double-click resets the width.
- Every view is a `Screen` shown through the `ScreenNavigator` (see CLAUDE.md).

## Components

Action buttons are icons with a `title` and an `aria-label`, never text. Components below that no screen uses yet
(dialogs, toasts, alerts, spinners and skeletons) are specified here but have no CSS until a screen needs them; build
them from these rules and the tokens. All controls share these rules: focus is
a 2px `--color-accent-text` outline with a 2px offset (inset on rows and inputs); disabled is 40% opacity and not
focusable; transitions use the motion tokens.

### Icon buttons

28px square (24px small), `--radius`, ghost style: no border or fill at rest.

| State | Look |
| --- | --- |
| Default | Muted icon, transparent, no border |
| Hover | `--color-hover` fill, text-coloured icon, 1px `--color-line` border |
| Pressed | `--color-pressed` fill |
| Focus | Focus outline |
| Disabled | 40% opacity |

**Primary** (one per view at most, for the main action such as finishing a review): `--color-accent-fill` with
`--color-accent-fill-border` border and a `--color-on-accent-fill` icon. Hover mixes 12% of the text colour into
the fill. Other states as above.

### Inputs

28px tall, 1px `--color-line-strong` border, `--radius`, `--color-bg` fill, 12px horizontal padding (`--space-3`). Placeholder text
uses `--color-text-muted`.

| State | Look |
| --- | --- |
| Default | Strong line border |
| Hover | Same as default (no change) |
| Focus | `--color-accent-text` border plus a 2px ring at 35% of the same colour |
| Error | `--color-danger` border and a 12px hint line below in `--color-danger` |
| Disabled | 40% opacity |

### Menus and popovers

`--color-bg`, 1px `--color-line` border, `--radius`, `--shadow-menu`, 4px padding. Items are 26px with 8px padding;
shortcuts are right-aligned in muted caption text. Hover uses `--color-hover`. Separators are 1px `--color-line`.
They fade in over `--duration-base` with a `--distance-slide` slide.

Suggestion buttons in the review pane and in Claude's message headers are ghost icon buttons: Apply (check,
`--color-accent-text`) and Reject (x, `--color-danger`).

The row menu (`.context-menu`) looks like the message menu, with text items.

### Lists and trees (file rows)

26px rows, 12px side padding, 16px indentation per level, muted text at rest.

| State | Look |
| --- | --- |
| Default | Muted text |
| Hover | `--color-hover` fill, primary text |
| Selected | `--color-selection` fill, primary text, 2px inset `--color-accent-text` bar on the left |
| Focus | Inset focus outline |
| Viewed | Eye icon (`.viewed-marker`) in `--color-success`, after the file name |
| Has pending comments | Warning badge with the count |

A file row starts with the icon of its language or file type (`.file-type-icon`, 16px, full colour in both themes,
so the icon is not tinted by the row's text colour). The icons are Material Icon Theme SVGs in `assets/file-icons`;
`getFileIconPath` in `common` picks one from the file name or extension and falls back to a plain file. Folders keep
the Lucide folder. The VS Code extension's changed-files tree is native and keeps the icons of the user's icon theme.

A file row ends with one letter for the kind of change, in a tone colour. The full word is its tooltip and accessible
label. On hover the letter turns to primary text, because success on the hover fill is only 3.9:1 in light and info is
4.1:1 in dark.

| Letter | Change | Colour |
| --- | --- | --- |
| A | Added (also untracked) | `--color-success` |
| M | Modified | `--color-warning` |
| D | Deleted | `--color-danger` |
| U | Conflict | `--color-danger` |
| R | Renamed | `--color-info` |
| C | Copied | `--color-info` |
| T | Any other change | Muted text |

### Tabs and segmented choices

Text tabs, 4px by 12px padding, muted at rest; the current tab uses primary text with a 2px
`--color-accent-text` underline. Hover uses primary text.

The tab pane (`.tab-pane`) fills the middle of the project screen. Its tabs use the text tab look in a bar with a 1px
`--color-line` bottom border. Overview, the diffs of all changed files, is the first tab and cannot be closed.
Clicking the file path in a file header (underlined on hover) opens that file as a
closable tab, labelled with the file name, with a small close icon button after the label. The tab shows the whole file as a diff, and every line can be commented on like in the
Overview. A comment on an unchanged line also shows in the Overview, with the three lines around it, between `@@` rows.

### Settings dialog

The settings open in a dialog (the Dialogs look, but wider and with a fixed size, so switching category never resizes
it). A close icon button sits at the right of the title; Esc closes it.

#### Categories

A 180px list of text buttons on the left of the settings screen, one per category. Rows use the file row look: muted
text at rest, `--color-hover` on hover, `--color-selection` with the 2px accent bar for the open category. The open
category's settings fill the space on the right under an `h2` with its name. Integrations (Claude, Gravatar) sit
below a 1px `--color-line` divider that follows the main categories (General, Diff, Keymap).

### Claude model and effort

The Claude settings list the models as full-width rows, a radio group: the name with a muted description under it. The
chosen row uses the selected file row look (`--color-selection`, 2px accent bar) and a check icon on the right; hover
uses `--color-hover`. Under the list, one row holds "Effort (High)" and a five-step slider with tick marks
(low, medium, high, extra high, max), tinted with `--color-accent-fill`. Both are saved on every change.

### Usage limit rows

One row per Claude limit in Settings: the name on the left and "N% used · resets …" in muted text on the right, over a
bar. The bar is a `--space-2` high pill on `--color-line`, filled with `--color-accent-text` up to the used share.

### Badges

Settings shows account status with the generic `.badge` (neutral) and `.badge-success` classes. Review threads show
what happened to Claude's suggestion: `.badge-info` "Claude replied", `.badge-success` "Accepted" and `.badge-danger`
"Rejected". The badge is on the pane row, in the thread header (also when collapsed) and on Claude's message.

Outline pill: 1px border and text in the tone colour (muted by default), 12px text, 8px side padding, no fill.
Tones: neutral (muted), warning (pending), info (suggestion), success (resolved, viewed), danger (error).
A badge always carries its meaning in words, never colour alone.

### Alerts (inline messages)

Full-width row with a tint of 12% of the tone mixed into `--color-surface`, `--radius`, a tone-coloured icon and
primary-coloured text. No border and no bar on the left. Tones: info, warning, danger, success.

### Dialogs

`--color-bg`, 1px `--color-line` border, `--radius-window`, `--shadow-dialog`, 16px padding, 12px gap, over a
`--color-scrim`. Title in `--font-size-title`, body in muted body text, actions as icon buttons aligned right
(cancel ghost, confirm primary). Fade in with a `--distance-slide` slide.

### Toasts

Like a menu: `--color-bg`, 1px border, `--radius`, `--shadow-menu`, 8px by 12px padding, a leading icon in the tone
colour. Bottom left of the content area. They disappear after 2 seconds and use `role="status"`.

### Empty states

A dashed `--color-line-strong` border, `--radius`, 16px padding, centred. A `--font-size-heading` line and one
muted line saying what to do next.

### Loading states

A 16px spinner (2px ring in `--color-line-strong`, top segment `--color-accent-text`) beside muted text, or
skeleton bars (10px high, `--color-line`, `--radius`) when the layout is known. Spinner speed drops with reduced
motion. `--duration-spinner` (800ms, 2400ms with reduced motion) is one turn. The ring is `--size-icon` wide.
The changes overview uses it centred with "Loading changes…" (`.loading-state`) until the diffs arrive.
Claude's progress in the review pane uses it (`.claude-status`). Beside the spinner it shows Claude's last step on one line; an expand icon button opens a dialog
(`.claude-steps`, the settings dialog look at content height) listing every step, newest first, live. Each step is a `--color-surface` row with a kind icon (message, sparkles for thinking, wrench for a tool call), the tool name as a `.badge` and its target in `--font-mono`; a tool result is the same row with a return arrow, text in `--font-mono`, coloured with the syntax palette when the tool call before it names a file of a known language. The newest step uses `--color-text`, older ones `--color-text-muted`. A row never shrinks; its text is cut at `--lines-step-collapsed` (3) lines until the chevron icon button on the row expands it (chevron-down to expand, chevron-up to collapse again).
The send icon button in the review pane header opens a popover under the header (`.send-popover`, the menu look: `--color-bg`,
1px border, `--radius`, `--shadow-menu`, the full pane width minus a `--space-2` margin). It is part of the pane's flow and pushes the list down, so a short pane scrolls instead of clipping it: a muted
explanation, a textarea for an optional general comment (saved as the "General comment" thread, shown at the top of the
overview) and cancel and send icon buttons, send being the primary one. Escape or a click outside closes it. While the automatic send is counting down, the seconds left show in `--color-text-muted` (`.auto-send-countdown`, `--font-size-small`) to the left of the cancel and send buttons. The "Send the review automatically when inactive" checkbox and the "Seconds of inactivity before sending" number (1 to 300, default 10) in the General settings control it. Typing in the textarea stops the countdown; the review is then only sent with the send button.

### Review components

- **Diff lines:** grid of number, sign and code. Each number column is as wide as the highest line number plus 8px of padding on both sides
  (`--line-number-width`, set per diff). The old-number column is left out when the lines hold no removed
  line. Number cells sit on `--color-surface` so the gutter stands apart from the code. Added and removed lines use the diff line tints. Number and sign
  cells use the word tints, with `--color-diff-added` and `--color-danger` for the signs. Changed words inside a
  line use the word tints with a 2px radius.
- **Hunk header:** `--color-surface` background, muted `--font-mono` text.
- **File header:** 48px, `--color-surface`, path in `--font-mono`, full-size (28px) icon buttons and the Viewed toggle on the right. A file with review threads uses a `--color-selection` fill and `--color-accent-text` text instead (contrast of accent text on selection: see the accent table).
- **File history bar:** sticky bar at the top of an opened file, `--color-surface` with a 1px `--color-line` bottom
  border and 8px / 12px padding. It holds a select with the working tree and every commit that touched the file
  (short id and message), and a "Show changes" toggle (same `.toggle-label` as Viewed) while a commit is selected.
  A commit is shown read-only, without comment buttons.
- **Comment:** `--color-bg` body under a `--color-surface` header, 1px `--color-line-strong` border, `--radius`, 8px padding. A
  header line holds avatar, author, age, badges and small icon buttons. The avatar is a round 24px badge: the
  reviewer's Gravatar (the `user` icon when none is set or found) and the `sparkles` icon in `--color-accent-text` for Claude.
  - Pending: dashed border and a warning "Pending" badge.
  - Suggestion: an info "Suggestion" badge and a bordered block of removed and added lines with a primary "Apply"
    icon button in its header.
  - File edit: the same block of removed and added lines under a first row with the file path (`.file-edit-path`,
    `--color-text-muted` on `--color-surface`, contrast 5.6 in light and dark).
  - Attachments: a wrapping row of `.attachment` chips (file icon, name, and a remove icon button while editing) under
    the comment text or under the editor. `--color-surface` background, 1px `--color-line-strong` border, `--radius`.
  - Outdated: muted text and a neutral "Outdated" badge.
  - Resolved: a success "Resolved" badge.
  - Applied and collapsed: the thread header uses `--color-selection` instead of `--color-surface`
    (`--color-text-muted` on it: contrast 5.5 in light and 5.1 in dark).

## Iconography

Lucide (ISC licence), outline style, drawn on a 24px grid and shown at 16px with a 2px stroke, round caps and
joins. Colour comes from `currentColor`, so icons follow the text colour in both themes. Only the shapes in use are
copied into `src/renderer/icons/lucide.ts`, with the licence text next to it. The one exception is the file type
icons in file rows (see Lists and trees), whose licence (MIT) sits in `assets/file-icons/LICENSE`. Every icon button has a `title` and `aria-label`; an icon
that stands alone for information is paired with words.

## Motion

Motion explains a change; it never decorates. Nothing loops except the spinner.

| Token | Value | Use |
| --- | --- | --- |
| `--duration-fast` | 100ms | Hover, focus and colour changes |
| `--duration-base` | 150ms | Menus, popovers, dialogs, toasts fading |
| `--duration-slow` | 200ms | Sidebar resize, toast slide |
| `--duration-spinner` | 800ms | One turn of a spinner (2400ms with reduced motion) |
| `--easing-out` | `cubic-bezier(0.2, 0, 0, 1)` | All transitions |
| `--distance-slide` | 4px | Slide distance for menus, dialogs and toasts |

When `prefers-reduced-motion: reduce` is set, all durations are 0 (the spinner slows down instead) and the slide distance is 0.

## Elevation and layering

| Token | Value |
| --- | --- |
| `--shadow-menu` (menus, toasts) | Light `0 6px 16px rgba(0, 0, 0, 0.16)`; dark `0 6px 16px rgba(0, 0, 0, 0.5)` |
| `--shadow-dialog` | Light `0 12px 32px rgba(0, 0, 0, 0.2)`; dark `0 12px 32px rgba(0, 0, 0, 0.6)` |

Stacking uses `--z-sticky` (10), `--z-menu` (20), `--z-toast` (30) and `--z-dialog` (40). Do not write other
z-index values.

## App icon

The supplied icon is `build/icon.svg`: a charcoal tile with a removed and an added bar and a blue check badge. It is
the only brand asset. Exports, all rendered from the SVG: `build/icon.png` (512px, used for the window), `build/icon.ico`
(16, 24, 32, 48, 64, 128, 256), `build/icon.icns` (16 to 1024 with 2x variants) and `build/icons/<size>x<size>.png`
(16 to 1024, for Linux packaging). Do not redraw or recolour the icon to match the theme.

## Dos and don'ts

Do:
- Use tokens for every colour, size, radius, duration and shadow.
- Reuse the component patterns above instead of building variants.
- Keep one primary action per view.
- Check any new text-on-background pair for 4.5:1 in both themes.
- Show state with words or icons as well as colour.
- Let the user's diff font settings win over any code style here.

Don't:
- Hard-code colours, fonts, pixel values, shadows, durations or z-index values.
- Use bold, `<b>` or `<strong>`.
- Put text labels on action buttons.
- Use `--color-accent-fill` for text or thin lines in the light theme.
- Add a coloured bar on the left of alerts, comments or badges.
- Load fonts, icons or images from the network.
- Add animation that loops or runs without a user action, other than the spinner.
