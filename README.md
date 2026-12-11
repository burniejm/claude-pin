# pin

**[Watch the infomercial →](https://john-macy.github.io/claude-pin/)**

A Claude Code mod that keeps Claude's responses in a side pane, so a long review stays on screen while you keep working instead of getting lost in the scrollback.

## Commands

| Command | What it does |
| --- | --- |
| `/pin` | Pin Claude's last response to the **Pins** pane |
| `/pin <text>` | Pin a note of your own |
| `/pin checklist` | Turn the numbered lists in Claude's last response into a checklist you can tick off |
| `/pin open` | Show the pane |
| `/pin clear` | Remove every pin |

Each pin has its own **✕ Remove** button. Checklist items toggle when clicked (or with Enter when focused); the pin's header shows progress like `checklist 3/13`. Closing the pane clears it. Pins are kept with the conversation, so `claude --resume` brings them back.

The pane docks beside the chat when the terminal is about 110 columns or wider, and sits above the prompt when it is narrower. It works in any terminal Claude Code runs in.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install pin --marketplace john-macy/claude-pin
```

Answer `y` to add the marketplace, then pick a scope (user scope makes it available in every session).

From a shell:

```
claude plugin install pin --marketplace john-macy/claude-pin
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `john-macy/claude-pin`, then Add plugin.

Requires a recent Claude Code version: the mod API it uses is in early access.

## Developing

```
claude plugin validate .
claude plugin test .
```
