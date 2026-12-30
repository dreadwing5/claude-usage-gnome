# Claude Usage for GNOME

Shows how much of your weekly Claude limit you have used, in the GNOME top bar. Hover over it for the current session, the week, and when each one resets.

![The number in the top bar, with the session and the week under it](docs/images/usage.png)

## Set it up

You need GNOME 46, which comes with Ubuntu 24.04, and [Claude Code](https://code.claude.com/docs), signed in with a Claude plan.

1. Download the zip from the [latest release](https://github.com/dreadwing5/claude-usage-gnome/releases/latest).
2. Install it:

   ```sh
   gnome-extensions install --force claude-usage@dreadwing5.shell-extension.zip
   ```

3. Log out and in again, then turn it on:

   ```sh
   gnome-extensions enable claude-usage@dreadwing5
   ```

Type it exactly like that: `claude-usage@dreadwing5` is the name of the add-on, the same for everyone, and not your own user name.

## Where the numbers come from

Claude Code saves them in `~/.claude.json`. The add-on reads only that part of the file, and asks Claude Code to renew the numbers when they are more than ten minutes old. It never sees your login and sends nothing anywhere itself.

## Made with AI

This was my idea, and Claude Opus 5.6 wrote the code. It is tested, but if anything is wrong I take full responsibility. [Open an issue](https://github.com/dreadwing5/claude-usage-gnome/issues) and tell me, or send a pull request: see [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[MIT](LICENSE). Not made by or linked to Anthropic.
