# Claude Usage for GNOME

A GNOME Shell add-on that shows how much of the Claude limits is used.

- Strict TypeScript, compiled by `tsc` alone to the ES modules that GNOME Shell loads. No bundler and no runtime dependency.
- The rules in `src/limits.ts` know nothing of the desktop, files or clock. Only they have unit tests.
- An inline comment starts with `TODO:`, `NOTE:` or `HACK:`, stands on its own line and says why, not what. No other inline comments, file headers, dividers or commented-out code; prefer a clearer name. `/** */` describes a declaration whose name is not enough.
- Everything made when the add-on is turned on is undone when it is turned off: signals, timers, widgets, shortcuts.
- Delete what a change makes unused, in the same change.
- The repo is public. Never commit secrets or private details; screenshots show made-up data and nothing personal.
- `pnpm test` builds the zip and runs the tests. GNOME loads changed code only after logging out and in, so try a change first in a hidden desktop: `dbus-run-session gnome-shell --headless --wayland --virtual-monitor 1280x800`, with its own `HOME` and `XDG_*` folders.
- Keep `README.md` short. Decisions go in `docs/decisions.md`.
- Read only `cachedUsageUtilization` from `~/.claude.json`, and never log the file.
