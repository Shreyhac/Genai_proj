# Website Cloner Agent

A conversational CLI agent powered by Claude claude-sonnet-4-6 that clones websites from natural language instructions. Built for Assignment 02.

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Add your API key to .env
echo "ANTHROPIC_API_KEY=your_key_here" > .env

# 3. Run the agent
npm start
```

## Usage

```
▶ Clone the Scaler Academy website
▶ Make the hero section larger with a bigger headline
▶ Add scroll animations to the course cards
▶ Change the CTA button color to orange
```

### Commands

| Command  | Action                        |
|----------|-------------------------------|
| `/help`  | Show help and example prompts |
| `/clear` | Reset conversation history    |
| `/exit`  | Quit the agent                |

## How It Works

The agent follows a strict reasoning loop:

```
START → THINK → TOOL → OBSERVE → (repeat) → OUTPUT
```

1. **START** — Acknowledges the task and plans the approach
2. **THINK** — Reasons about what information is needed and which tool to use
3. **TOOL** — Executes one of 6 tools (fetchURL, writeFile, executeCommand, etc.)
4. **OBSERVE** — Analyzes the tool result and decides the next step
5. **OUTPUT** — Delivers the final result to the user

## Output

Files are saved to `scaler_clone/`:
- `index.html` — Semantic HTML5 with real Scaler content
- `styles.css` — Custom CSS with dark theme, animations, responsive grid
- `script.js` — Intersection Observer, scroll effects, hamburger menu

The browser opens automatically when generation is complete.

## Architecture

```
index.js        — readline REPL, chalk-colored output, slash commands
agent.js        — Claude API loop with prompt caching + adaptive thinking
tools.js        — 6 tool implementations (fs, shell, axios, browser)
system-prompt.js — Agent instructions, tool schemas, design directives
```

## Tech Stack

- **Claude claude-sonnet-4-6** via `@anthropic-ai/sdk`
- **Prompt caching** — `cache_control: ephemeral` on system prompt (~90% token savings)
- **Adaptive thinking** — `thinking: {type: "adaptive"}` for smarter reasoning
- **Node.js ES modules** — `type: "module"` throughout
- **chalk** — color-coded terminal output per agent step
- **axios** — fetches real website HTML for content extraction
