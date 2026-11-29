import { AppError } from "./errors.js";
import { logger } from "./logger.js";

const ALLOWED_HOSTS = new Set([
  "airquality.googleapis.com",
  "air-quality-api.open-meteo.com",
  "geocoding-api.open-meteo.com",
  "maps.googleapis.com",
]);

export interface FetchJsonOptions {
  method?: "GET" | "POST";
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  retries?: number;
}

/**
 * Resilient JSON fetch utility.
 * - 8s default timeout via AbortSignal.
 * - Enforces fixed allowlist of upstream hosts (SSRF mitigation).
 * - Jittered exponential backoff retry on 429 or 5xx responses.
 */
export async function fetchJson<T>(url: string, options: FetchJsonOptions = {}): Promise<T> {
  const { method = "GET", headers = {}, body, timeoutMs = 8000, retries = 1 } = options;

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw AppError.badRequest(`Invalid URL provided: ${url}`);
  }

  if (!ALLOWED_HOSTS.has(parsedUrl.hostname)) {
    logger.warn({ host: parsedUrl.hostname }, "SSRF prevention blocked external host");
    throw AppError.badRequest(`Forbidden external host: ${parsedUrl.hostname}`);
  }

  let attempt = 0;
  while (attempt <= retries) {
    try {
      const response = await fetch(url, {
        method,
        headers: {
          Accept: "application/json",
          "User-Agent": "BreatheWise/1.0.0",
          ...headers,
        },
        ...(body ? { body } : {}),
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (!response.ok) {
        const status = response.status;
        const text = await response.text();

        // Retry on 429 or 5xx
        if ((status === 429 || status >= 500) && attempt < retries) {
          attempt++;
          const jitter = Math.floor(Math.random() * 300);
          const delay = Math.pow(2, attempt) * 500 + jitter;
          logger.warn(
            { url: parsedUrl.origin + parsedUrl.pathname, status, attempt, delay },
            "Upstream error; retrying request with backoff"
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }

        throw new AppError(
          `Upstream API error (${status}): ${text.slice(0, 150)}`,
          status >= 500 ? 502 : status,
          "UPSTREAM_ERROR",
          true,
          { status, host: parsedUrl.hostname }
        );
      }

      return (await response.json()) as T;
    } catch (err: unknown) {
      if (err instanceof AppError) throw err;

      const isAbort = err instanceof Error && err.name === "TimeoutError";
      if (attempt < retries) {
        attempt++;
        const jitter = Math.floor(Math.random() * 200);
        await new Promise((resolve) => setTimeout(resolve, 500 + jitter));
        continue;
      }

      throw AppError.badGateway(
        isAbort
          ? `Upstream service timed out after ${timeoutMs}ms (${parsedUrl.hostname})`
          : `Network error connecting to ${parsedUrl.hostname}`
      );
    }
  }

  throw AppError.badGateway(`Failed connecting to ${parsedUrl.hostname}`);
}
