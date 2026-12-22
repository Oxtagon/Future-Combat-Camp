export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Error internal Next.js saat prerender berhenti karena akses data request-time. */
export function isNextPrerenderInterruption(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    (error as { digest?: unknown }).digest === "NEXT_PRERENDER_INTERRUPTED"
  );
}
