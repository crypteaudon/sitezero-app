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
export async function callTool(opts: { system: string; user: string | unknown[]; tool: Tool; maxTokens: number; timeoutMs: number; model?: string }): Promise<unknown | null> {
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": config.anthropicKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: opts.model || config.anthropicModel,
        max_tokens: opts.maxTokens,
        system: opts.system,
        tools: [opts.tool],
        tool_choice: { type: "tool", name: opts.tool.name },
        messages: [{ role: "user", content: opts.user }],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(opts.timeoutMs),
    });
    if (!res.ok) {
      console.error("claude:", res.status, (await res.text()).slice(0, 300));
      return null;
    }
    const data = (await res.json()) as { content?: { type: string; name?: string; input?: unknown }[] };
    return data.content?.find((c) => c.type === "tool_use" && c.name === opts.tool.name)?.input ?? null;
  } catch (err) {
    console.error("claude: failed", err);
    return null;
  }
}
