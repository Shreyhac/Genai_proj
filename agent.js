import Anthropic from '@anthropic-ai/sdk';
import { SYSTEM_PROMPT } from './system-prompt.js';
import { TOOL_MAP } from './tools.js';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const MAX_ITERATIONS = 40;

function extractFirstJSON(text) {
  let depth = 0;
  let start = -1;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (text[i] === '}') {
      depth--;
      if (depth === 0 && start !== -1) {
        const candidate = text.slice(start, i + 1);
        try {
          return JSON.parse(candidate);
        } catch {
          start = -1;
        }
      }
    }
  }
  return null;
}

function parseAgentResponse(text) {
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const parsed = extractFirstJSON(cleaned);
    if (parsed) return parsed;
    return { step: 'OUTPUT', content: text };
  }
}

export async function runAgent(userMessage, conversationHistory, callbacks = {}) {
  const { onStep } = callbacks;

  const messages = [
    ...conversationHistory,
    { role: 'user', content: userMessage },
  ];

  let agentMessages = [...messages];
  let iterations = 0;
  let toolCallCount = 0;

  while (iterations < MAX_ITERATIONS) {
    iterations++;

    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      system: [
        {
          type: 'text',
          text: SYSTEM_PROMPT,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: agentMessages,
    });

    if (callbacks.onUsage && response.usage) {
      callbacks.onUsage(response.usage);
    }

    const textContent = response.content.find(b => b.type === 'text');
    if (!textContent) break;

    const rawText = textContent.text;
    const parsed = parseAgentResponse(rawText);

    if (onStep) onStep(parsed);

    agentMessages.push({ role: 'assistant', content: rawText });

    const step = parsed.step?.toUpperCase();

    if (step === 'OUTPUT') {
      if (toolCallCount === 0) {
        agentMessages.push({
          role: 'user',
          content: JSON.stringify({
            step: 'CONTINUE',
            content: 'You have not called any tools yet. You must follow the loop: THINK → TOOL → OBSERVE. Start with a THINK step to plan your approach.',
          }),
        });
        continue;
      }
      return {
        finalMessage: parsed.content || rawText,
        updatedHistory: [...messages, { role: 'assistant', content: parsed.content || rawText }],
      };
    }

    if (!parsed.step) {
      return {
        finalMessage: rawText,
        updatedHistory: [...messages, { role: 'assistant', content: rawText }],
      };
    }

    if (step === 'TOOL') {
      toolCallCount++;
      const toolFn = TOOL_MAP[parsed.tool_name];
      let toolResult;

      if (!toolFn) {
        toolResult = { error: `Unknown tool: ${parsed.tool_name}` };
      } else {
        try {
          toolResult = await toolFn(parsed.tool_args || {});
        } catch (err) {
          toolResult = { error: err.message };
        }
      }

      agentMessages.push({
        role: 'user',
        content: JSON.stringify({
          step: 'OBSERVE',
          content: `Tool "${parsed.tool_name}" returned: ${JSON.stringify(toolResult)}`,
        }),
      });
      continue;
    }

    agentMessages.push({
      role: 'user',
      content: JSON.stringify({ step: 'CONTINUE', content: 'Continue to the next step.' }),
    });
  }

  return {
    finalMessage: 'Agent reached maximum iterations without completing the task.',
    updatedHistory: messages,
  };
}
