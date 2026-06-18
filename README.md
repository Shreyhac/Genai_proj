# 🤖 Website Cloner Agent

A conversational, agentic CLI that clones websites from plain-English instructions. It runs a **THINK → TOOL → OBSERVE** reasoning loop on top of Claude (`claude-sonnet-4-6`), writes real HTML/CSS/JS to disk, and opens the result in your browser — all from a polished terminal UI with live token-cost tracking.

> Built for **Assignment 02 — Website Cloner Agent**.

---

## ✨ Features

- **Natural-language control** — "Clone the Scaler Academy website", "make the hero bigger", "change the CTA to orange".
- **Agentic reasoning loop** — the model plans, calls tools, observes results, and iterates until the task is done (up to 40 steps).
- **6 built-in tools** — fetch live HTML, read/write files, list files, run shell commands, and open the result in a browser.
- **Rich terminal UI** — built with [Ink](https://github.com/vadimdemedes/ink) (React for the CLI): color-coded steps, spinner, and a live status bar.
- **Live cost tracking** — every request's input/output/cache tokens are tallied and priced in real time. Type `/cost` for a full breakdown.
- **Prompt caching** — the system prompt is sent with `cache_control: ephemeral` for large token savings on multi-turn sessions.

---

## 🚀 Setup

Requires **Node.js ≥ 18**.

```bash
# 1. Install dependencies
npm install

# 2. Add your Anthropic API key
echo "ANTHROPIC_API_KEY=your_key_here" > .env

# 3. Launch the agent
npm start
```

For live-reload during development:

```bash
npm run dev
```

---

## 💬 Usage

Type instructions in plain English at the `▶` prompt:

```
▶ Clone the Scaler Academy website
▶ Make the hero section larger with a bigger headline
▶ Add scroll animations to the course cards
▶ Change the CTA button color to orange
```

### Slash commands

| Command   | Action                                   |
|-----------|------------------------------------------|
| `/help`   | Show help and an example prompt          |
| `/clear`  | Reset conversation history and cost      |
| `/view`   | Open `scaler_clone/index.html` in browser |
| `/cost`   | Show a detailed token-cost breakdown     |
| `/exit`   | Quit the agent (`/quit` also works)      |

---

## 🧠 How It Works

The agent is driven by a strict JSON-based reasoning loop. Each model turn emits a single step, and the orchestrator feeds the result back as the next input:

```
USER → THINK → TOOL → OBSERVE → (repeat) → OUTPUT
```

1. **THINK** — reasons about what's needed and which tool to use.
2. **TOOL** — calls one of the 6 tools with structured arguments.
3. **OBSERVE** — the tool's result is injected back so the model can analyze it.
4. **OUTPUT** — once at least one tool has run and the task is complete, delivers the final answer.

The loop guards against premature answers (an `OUTPUT` with zero tool calls is rejected) and caps at **40 iterations** to prevent runaways.

### Tools

| Tool             | Purpose                                          |
|------------------|--------------------------------------------------|
| `fetchURL`       | Fetch live website HTML (axios, browser headers) |
| `writeFile`      | Write a file, creating parent dirs as needed     |
| `readFile`       | Read a file from disk                            |
| `listFiles`      | List files under a path                          |
| `executeCommand` | Run a shell command (30s timeout)                |
| `openInBrowser`  | Open a file in the default browser (cross-OS)    |

---

## 📦 Output

Generated files are written to `scaler_clone/`:

- `index.html` — semantic HTML5 with real extracted content
- `styles.css` — custom CSS with theme, animations, and a responsive grid
- `script.js` — Intersection Observer scroll effects, interactive nav, etc.

The browser opens automatically when generation completes (or run `/view` anytime).

---

## 🏗️ Architecture

```
index.js         — Ink/React TUI: banner, step rendering, spinner, cost status bar
agent.js         — Claude API loop with prompt caching + JSON step parsing
tools.js         — 6 tool implementations (fs, shell, axios, browser)
system-prompt.js — Agent instructions, tool schemas, and design directives
```

---

## 🛠️ Tech Stack

- **Claude `claude-sonnet-4-6`** via `@anthropic-ai/sdk`
- **Ink + React** — declarative terminal UI
- **axios** — fetches real website HTML for content extraction
- **dotenv** — API key loading
- **Node.js ES modules** (`"type": "module"`) throughout

---

## 💵 Cost Tracking

Pricing is computed live from per-request usage (rates per million tokens):

| Type         | Rate    |
|--------------|---------|
| Input        | $3.00   |
| Output       | $15.00  |
| Cache read   | $0.30   |
| Cache create | $3.75   |

The status bar shows running totals; `/cost` prints a line-by-line breakdown.
