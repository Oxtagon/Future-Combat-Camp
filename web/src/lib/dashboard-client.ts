"use client";

async function apiJson(input: RequestInfo | URL, init?: RequestInit): Promise<unknown> {
  const res = await fetch(input, {
    credentials: "same-origin",
    cache: "no-store",
    headers: { Accept: "application/json", ...(init?.headers || {}) },
    ...init,
  });
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (!res.ok) {
    const message =
      body && typeof body === "object" && "error" in body
        ? String((body as { error?: unknown }).error)
        : `Gagal memuat data (${res.status}).`;
    const err: Error & { status?: number } = new Error(message);
    err.status = res.status;
    throw err;
  }
  return (body as { data?: unknown }).data ?? body;
}

export async function apiGet<T>(url: string): Promise<T> {
  return apiJson(url) as Promise<T>;
}

export async function apiPostJson<T>(url: string, body: unknown): Promise<T> {
  return apiJson(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }) as Promise<T>;
}

export async function apiPatchJson<T>(url: string, body: unknown): Promise<T> {
  return apiJson(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }) as Promise<T>;
}

export async function apiPostForm<T>(url: string, form: FormData): Promise<T> {
  return apiJson(url, { method: "POST", body: form }) as Promise<T>;
}

export type AdminDataState<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
};
