import type { BackendHealthStatus, GentsProduct } from "@/types/concierge";

const DEFAULT_API_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ||
  "https://gentsdemobackend-production.up.railway.app";
const URL_STORAGE_KEY = "gents-concierge-api-url";
const HEALTH_TIMEOUT_MS = 8_000;
const CHAT_TIMEOUT_MS = 180_000;

export class BackendConnectionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackendConnectionError";
  }
}

export class BackendApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "BackendApiError";
  }
}

function cleanBaseUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("Enter a complete backend URL, including https:// or http://.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Backend URL must begin with http:// or https://.");
  }
  return url.toString().replace(/\/+$/, "");
}

export function getDefaultApiBaseUrl(): string {
  return cleanBaseUrl(DEFAULT_API_URL);
}

export function getActiveApiBaseUrl(): string {
  if (typeof window === "undefined") return getDefaultApiBaseUrl();
  try {
    const saved = window.localStorage.getItem(URL_STORAGE_KEY);
    if (!saved) return getDefaultApiBaseUrl();
    try {
      return cleanBaseUrl(saved);
    } catch {
      window.localStorage.removeItem(URL_STORAGE_KEY);
      return getDefaultApiBaseUrl();
    }
  } catch {
    return getDefaultApiBaseUrl();
  }
}

export function setActiveApiBaseUrl(value: string): string {
  const cleaned = cleanBaseUrl(value);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(URL_STORAGE_KEY, cleaned);
    } catch {
      // Keep using the current endpoint even when browser storage is blocked.
    }
  }
  return cleaned;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const externalSignal = init.signal;
  const onExternalAbort = () => controller.abort();
  if (externalSignal?.aborted) controller.abort();
  else externalSignal?.addEventListener("abort", onExternalAbort, { once: true });

  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted && !externalSignal?.aborted) {
      throw new BackendApiError("The GENTS request took too long. Please try again.", 408);
    }
    if (externalSignal?.aborted) throw new DOMException("Request cancelled.", "AbortError");
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
    externalSignal?.removeEventListener("abort", onExternalAbort);
  }
}

export async function checkBackendHealth(overrideUrl?: string): Promise<BackendHealthStatus> {
  let url = getDefaultApiBaseUrl();
  try {
    url = cleanBaseUrl(overrideUrl || getActiveApiBaseUrl());
    const response = await fetchWithTimeout(
      `${url}/health`,
      { method: "GET", cache: "no-store" },
      HEALTH_TIMEOUT_MS
    );
    if (!response.ok) {
      return { state: "offline", url, message: `Health endpoint returned HTTP ${response.status}.` };
    }
    const payload = (await response.json()) as { ok?: boolean; mode?: string; service?: string; agent_configured?: boolean };
    if (payload.ok !== true || payload.mode !== "direct") {
      return { state: "offline", url, message: "Backend health response is not the expected direct API." };
    }
    if (payload.service && payload.service !== "GENTS AI Concierge") {
      return { state: "offline", url, message: "The configured URL returned a different service." };
    }
    if (payload.agent_configured === false) {
      return { state: "online", url, message: "API is reachable, but a Groq API key is not configured on the backend." };
    }
    return { state: "online", url, message: "Direct API connected." };
  } catch (error) {
    return {
      state: "offline",
      url,
      message: error instanceof Error ? error.message : "Could not contact the backend.",
    };
  }
}

interface ChatOptions {
  baseUrl?: string;
  signal?: AbortSignal;
  onProgress?: (status: string) => void;
}

interface ChatApiResponse {
  Answer?: string;
  Thread_Id?: string;
  Thread_ID?: string;
  Products?: GentsProduct[];
  detail?: string;
}

export async function askGentsConcierge(
  query: string,
  threadId: string | null,
  options: ChatOptions = {}
): Promise<{ answer: string; threadId: string; products: GentsProduct[] }> {
  const url = cleanBaseUrl(options.baseUrl || getActiveApiBaseUrl());
  options.onProgress?.("Generating GENTS answer...");

  let response: Response;
  try {
    response = await fetchWithTimeout(
      `${url}/chat`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: query.trim(), thread_id: threadId }),
        signal: options.signal,
        cache: "no-store",
      },
      CHAT_TIMEOUT_MS
    );
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    if (error instanceof BackendApiError) throw error;
    throw new BackendConnectionError(
      error instanceof Error ? error.message : "Network request failed."
    );
  }

  let payload: ChatApiResponse;
  try {
    payload = (await response.json()) as ChatApiResponse;
  } catch {
    throw new BackendApiError("Backend returned an invalid JSON response.", response.status);
  }

  if (!response.ok) {
    const detail = typeof payload.detail === "string" ? payload.detail : `Backend returned HTTP ${response.status}.`;
    throw new BackendApiError(detail, response.status);
  }
  if (typeof payload.Answer !== "string" || !payload.Answer.trim()) {
    throw new BackendApiError("Backend response is missing the Answer field.", response.status);
  }

  const returnedThreadId = payload.Thread_Id || payload.Thread_ID;
  if (typeof returnedThreadId !== "string" || !returnedThreadId.trim()) {
    throw new BackendApiError("Backend response is missing the Thread_Id field.", response.status);
  }

  return {
    answer: payload.Answer,
    threadId: returnedThreadId,
    products: Array.isArray(payload.Products) ? payload.Products : [],
  };
}
