import 'dotenv/config';
import { createElement as h, useState, useEffect, useCallback } from 'react';
import { render, Box, Text, useApp } from 'ink';
import TextInput from 'ink-text-input';
import { runAgent } from './agent.js';

const PRICE = {
  input: 3.0 / 1_000_000,
  output: 15.0 / 1_000_000,
  cacheRead: 0.3 / 1_000_000,
  cacheCreate: 3.75 / 1_000_000,
};

function calcCost(u) {
  return (
    u.input * PRICE.input +
    u.output * PRICE.output +
    u.cacheRead * PRICE.cacheRead +
    u.cacheCreate * PRICE.cacheCreate
  );
}

const STEP_COLOR = {
  START: 'cyan',
  THINK: '#A78BFA',
  TOOL: '#FB923C',
  OBSERVE: '#4ADE80',
  OUTPUT: '#F9A8D4',
  INFO: '#94A3B8',
  ERROR: 'red',
  COST: '#06B6D4',
  USER: '#4F46E5',
};

const SPINNER_FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

function useSpinner(active) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setFrame(f => (f + 1) % SPINNER_FRAMES.length), 80);
    return () => clearInterval(t);
  }, [active]);
  return SPINNER_FRAMES[frame];
}

function Spinner({ active, label }) {
  const frame = useSpinner(active);
  if (!active) return null;
  return h(Box, null,
    h(Text, { color: '#0055FF' }, frame),
    h(Text, { color: '#94A3B8' }, '  ' + label + '...')
  );
}

function StepMsg({ msg }) {
  const step = (msg.step || msg.type || 'INFO').toUpperCase();
  const color = STEP_COLOR[step] || '#E2E8F0';

  if (step === 'USER') {
    return h(Box, { marginTop: 1 },
      h(Text, { color: '#4F46E5', bold: true }, '▶  '),
      h(Text, { bold: true, color: 'white' }, String(msg.content || ''))
    );
  }

  if (step === 'DIVIDER') {
    return h(Box, { marginTop: 0 },
      h(Text, { color: '#1e293b' }, '─'.repeat(50))
    );
  }

  if (step === 'TOOL') {
    const argsStr = msg.args ? JSON.stringify(msg.args) : '';
    const preview = argsStr.length > 70 ? argsStr.slice(0, 70) + '…' : argsStr;
    return h(Box, null,
      h(Text, { color: color, bold: true }, '[TOOL]'),
      h(Text, { color: 'yellow' }, '  ' + String(msg.toolName || '')),
      h(Text, { color: '#475569' }, '  ' + preview)
    );
  }

  if (step === 'OBSERVE') {
    const text = String(msg.content || '');
    const preview = text.length > 160 ? text.slice(0, 160) + '…' : text;
    return h(Box, null,
      h(Text, { color: color, bold: true }, '[OBSERVE]'),
      h(Text, { color: '#475569' }, '  ' + preview)
    );
  }

  if (step === 'OUTPUT') {
    return h(Box, { flexDirection: 'column', marginTop: 1 },
      h(Text, { color: color, bold: true }, '[OUTPUT]'),
      h(Text, { color: 'white', wrap: 'wrap' }, String(msg.content || ''))
    );
  }

  if (step === 'COST') {
    return h(Box, { flexDirection: 'column' },
      h(Text, { color: color, bold: true }, '[$]  Cost Breakdown'),
      h(Text, { color: '#94A3B8' }, String(msg.content || ''))
    );
  }

  return h(Box, null,
    h(Text, { color: color, bold: true }, '[' + step + ']'),
    h(Text, { color: '#94A3B8' }, '  ' + String(msg.content || ''))
  );
}

function Banner() {
  return h(Box, { flexDirection: 'column', marginBottom: 1 },
    h(Text, { color: '#0055FF', bold: true }, '╔══════════════════════════════════════════════╗'),
    h(Box, null,
      h(Text, { color: '#0055FF', bold: true }, '║'),
      h(Text, { bold: true, color: 'white' }, '   🤖  Website Cloner Agent'),
      h(Text, { color: '#0055FF', bold: true }, '                    ║')
    ),
    h(Box, null,
      h(Text, { color: '#0055FF', bold: true }, '║'),
      h(Text, { color: '#94A3B8' }, '   Powered by claude-sonnet-4-6'),
      h(Text, { color: '#0055FF', bold: true }, '               ║')
    ),
    h(Text, { color: '#0055FF', bold: true }, '╚══════════════════════════════════════════════╝'),
    h(Box, { marginTop: 0 },
      h(Text, { color: '#475569' }, 'Commands: '),
      h(Text, { color: 'cyan' }, '/help'),
      h(Text, { color: '#475569' }, '  '),
      h(Text, { color: 'cyan' }, '/clear'),
      h(Text, { color: '#475569' }, '  '),
      h(Text, { color: 'cyan' }, '/view'),
      h(Text, { color: '#475569' }, '  '),
      h(Text, { color: 'cyan' }, '/cost'),
      h(Text, { color: '#475569' }, '  '),
      h(Text, { color: 'cyan' }, '/exit')
    )
  );
}

function StatusBar({ usage }) {
  const cost = calcCost(usage);
  return h(Box, { borderStyle: 'single', borderColor: '#1e293b', paddingLeft: 1, marginTop: 0 },
    h(Text, { color: '#475569' }, 'sonnet-4-6'),
    h(Text, { color: '#1e293b' }, '  ·  '),
    h(Text, { color: '#475569' }, '↑ '),
    h(Text, { color: '#94A3B8' }, usage.input.toLocaleString()),
    h(Text, { color: '#475569' }, '  ↓ '),
    h(Text, { color: '#94A3B8' }, usage.output.toLocaleString()),
    usage.cacheRead > 0
      ? h(Text, { color: '#4ADE80' }, '  ♻ ' + usage.cacheRead.toLocaleString())
      : null,
    h(Text, { color: '#1e293b' }, '  ·  '),
    h(Text, { color: '#0055FF', bold: true }, '$' + cost.toFixed(4))
  );
}

function App() {
  const { exit } = useApp();
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [spinLabel, setSpinLabel] = useState('Thinking');
  const [history, setHistory] = useState([]);
  const [usage, setUsage] = useState({ input: 0, output: 0, cacheRead: 0, cacheCreate: 0 });

  const push = useCallback(msg => setMsgs(prev => [...prev, msg]), []);

  const handleSubmit = useCallback(async (raw) => {
    const cmd = raw.trim();
    if (!cmd || loading) return;
    setInput('');

    if (cmd.startsWith('/')) {
      const lower = cmd.toLowerCase();
      if (lower === '/exit' || lower === '/quit') { exit(); return; }
      if (lower === '/clear') {
        setMsgs([]);
        setHistory([]);
        setUsage({ input: 0, output: 0, cacheRead: 0, cacheCreate: 0 });
        push({ type: 'INFO', content: 'Session cleared.' });
        return;
      }
      if (lower === '/help') {
        push({ type: 'INFO', content: '/help — commands   /clear — reset   /view — open browser   /cost — pricing   /exit — quit' });
        push({ type: 'INFO', content: 'Try: "Clone the Scaler Academy website"' });
        return;
      }
      if (lower === '/view') {
        const { openInBrowser } = await import('./tools.js');
        await openInBrowser({ path: 'scaler_clone/index.html' });
        push({ type: 'INFO', content: 'Opened scaler_clone/index.html in browser.' });
        return;
      }
      if (lower === '/cost') {
        const u = usage;
        const total = calcCost(u);
        push({
          type: 'COST',
          content: [
            `Total: $${total.toFixed(6)}`,
            `  Input:        ${u.input.toLocaleString()} tok  →  $${(u.input * PRICE.input).toFixed(4)}`,
            `  Output:       ${u.output.toLocaleString()} tok  →  $${(u.output * PRICE.output).toFixed(4)}`,
            `  Cache read:   ${u.cacheRead.toLocaleString()} tok  →  $${(u.cacheRead * PRICE.cacheRead).toFixed(4)}`,
            `  Cache create: ${u.cacheCreate.toLocaleString()} tok  →  $${(u.cacheCreate * PRICE.cacheCreate).toFixed(4)}`,
          ].join('\n'),
        });
        return;
      }
      push({ type: 'ERROR', content: `Unknown command: ${cmd}` });
      return;
    }

    push({ type: 'DIVIDER' });
    push({ type: 'USER', content: cmd });
    setLoading(true);
    setSpinLabel('Thinking');

    try {
      const result = await runAgent(cmd, history, {
        onStep(parsed) {
          const step = (parsed.step || '').toUpperCase();
          if (step === 'TOOL') {
            setSpinLabel('Running tool');
            push({ step: 'TOOL', toolName: parsed.tool_name, args: parsed.tool_args });
          } else if (step === 'OBSERVE') {
            setSpinLabel('Thinking');
            push({ step: 'OBSERVE', content: parsed.content });
          } else if (step === 'OUTPUT') {
            push({ step: 'OUTPUT', content: parsed.content });
          } else {
            push({ step, content: parsed.content });
          }
        },
        onUsage(u) {
          setUsage(prev => ({
            input: prev.input + (u.input_tokens || 0),
            output: prev.output + (u.output_tokens || 0),
            cacheRead: prev.cacheRead + (u.cache_read_input_tokens || 0),
            cacheCreate: prev.cacheCreate + (u.cache_creation_input_tokens || 0),
          }));
        },
      });
      setHistory(result.updatedHistory);
    } catch (err) {
      push({ type: 'ERROR', content: err.message });
    } finally {
      setLoading(false);
      setSpinLabel('Thinking');
    }
  }, [loading, history, usage, push, exit]);

  const visible = msgs.slice(-28);

  return h(Box, { flexDirection: 'column' },
    h(Banner),
    h(Box, { flexDirection: 'column', marginBottom: 0 },
      ...visible.map((msg, i) => h(StepMsg, { key: i, msg }))
    ),
    h(Spinner, { active: loading, label: spinLabel }),
    h(Box, {
      borderStyle: 'round',
      borderColor: loading ? '#334155' : '#0055FF',
      paddingLeft: 1,
      marginTop: 1,
    },
      h(Text, { color: '#4F46E5', bold: true }, '▶  '),
      h(TextInput, {
        value: input,
        onChange: setInput,
        onSubmit: handleSubmit,
        placeholder: 'Ask me to clone a website, or type /help…',
        focus: !loading,
      })
    ),
    h(StatusBar, { usage })
  );
}

async function main() {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('Error: ANTHROPIC_API_KEY not found in .env file');
    process.exit(1);
  }
  render(h(App), { exitOnCtrlC: true });
}

main();
