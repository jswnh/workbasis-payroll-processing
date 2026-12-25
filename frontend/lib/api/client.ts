import { z } from "zod";

const apiErrorSchema = z.object({
  message: z.union([z.string(), z.array(z.string())]).optional(),
});

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

export async function request<TSchema extends z.ZodType>(options: {
  method: "GET" | "POST";
  path: string;
  schema: TSchema;
  body?: unknown;
  cookie?: string;
  signal?: AbortSignal;
}): Promise<z.infer<TSchema>> {
  if (!apiBaseUrl) throw new Error("NEXT_PUBLIC_API_BASE_URL is required");
  const path = options.path.replace(/^\/+/, "");
  const response = await fetch(new URL(path, `${apiBaseUrl.replace(/\/$/, "")}/`), {
    method: options.method,
    credentials: "include",
    cache: "no-store",
    signal: options.signal,
    headers: {
      Accept: "application/json",
      ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(options.cookie ? { Cookie: options.cookie } : {}),
    },
    ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
  });

  if (!response.ok) {
    let message = "Something went wrong. Please try again.";
    try {
      const parsed = apiErrorSchema.safeParse(await response.json());
      if (parsed.success && typeof parsed.data.message === "string") message = parsed.data.message;
      if (parsed.success && Array.isArray(parsed.data.message)) message = parsed.data.message[0] ?? message;
    } catch {
      // Keep a safe fallback when the backend response is empty or not JSON.
    }
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) return options.schema.parse(undefined);
  const raw: unknown = await response.json();
  return options.schema.parse(raw);
}
