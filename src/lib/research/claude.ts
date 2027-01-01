import "server-only";
import { config } from "../config";

export interface Tool {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

/**
 * Calls Claude with one tool it must use, and returns the tool's input (unvalidated).
 * Returns null on any failure; callers fall back to defaults.
 */
export async function callTool(opts: { system: string; user: string | unknown[]; tool: Tool; maxTokens: number; timeoutMs: number; model?: string; autoTool?: boolean }): Promise<unknown | null> {
  const model = opts.model || config.anthropicModel;
  try {
    const first = await request(opts, model, Boolean(opts.autoTool));
    if (first.ok || opts.autoTool) return await toolInput(first, opts.tool.name);
    // Some models refuse a forced tool choice. Retry once with automatic choice instead of failing.
    const body = await first.text();
    if (first.status === 400 && body.includes("tool_choice")) {
      console.warn(`claude: ${model} refused a forced tool choice; retrying with automatic choice`);
      return await toolInput(await request(opts, model, true), opts.tool.name);
    }
    console.error("claude:", first.status, body.slice(0, 300));
    return null;
  } catch (err) {
    console.error("claude: failed", err);
    return null;
  }
}

function request(opts: Parameters<typeof callTool>[0], model: string, auto: boolean): Promise<Response> {
  return fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": config.anthropicKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model,
      max_tokens: opts.maxTokens,
      // With automatic tool choice the model decides whether to use the tool, so ask for it plainly.
      system: auto ? `${opts.system}\n\nAnswer by calling the ${opts.tool.name} tool.` : opts.system,
      tools: [opts.tool],
      tool_choice: auto ? { type: "auto" } : { type: "tool", name: opts.tool.name },
      messages: [{ role: "user", content: opts.user }],
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(opts.timeoutMs),
  });
}

async function toolInput(res: Response, toolName: string): Promise<unknown | null> {
  if (!res.ok) {
    console.error("claude:", res.status, (await res.text()).slice(0, 300));
    return null;
  }
  const data = (await res.json()) as { content?: { type: string; name?: string; input?: unknown }[] };
  return data.content?.find((c) => c.type === "tool_use" && c.name === toolName)?.input ?? null;
}
