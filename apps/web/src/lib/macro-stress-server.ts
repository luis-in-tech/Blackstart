import { runDeterministicMacroStress } from "@/lib/domain-engines";
import { getServerEnv } from "@/lib/env";
import {
  MacroStressResponseSchema,
  type MacroStressRequest,
  type MacroStressResponse,
} from "@/lib/schemas";

/**
 * Execute macro stress modeling against the FastAPI Monte Carlo engine with
 * automatic fallback to the deterministic TypeScript simulator when offline or timed out.
 */
export async function runMacroStressServer(
  input: MacroStressRequest,
): Promise<MacroStressResponse> {
  const env = getServerEnv();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1800);

  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (env.BLACKSTART_INTERNAL_API_KEY !== undefined) {
      headers["x-blackstart-internal-key"] = env.BLACKSTART_INTERNAL_API_KEY;
    }

    const upstream = await fetch(`${env.ANALYTICS_SERVICE_URL}/simulate/macro-stress`, {
      method: "POST",
      headers,
      body: JSON.stringify(input),
      signal: controller.signal,
    });

    if (upstream.ok) {
      const upstreamJson: unknown = await upstream.json();
      const validated = MacroStressResponseSchema.safeParse(upstreamJson);
      if (validated.success) {
        return { ...validated.data, engine_source: "fastapi-monte-carlo" };
      }
    }
  } catch {
    // Fall back cleanly to deterministic TypeScript simulator when Python engine is offline
  } finally {
    clearTimeout(timeout);
  }

  return runDeterministicMacroStress(input);
}
