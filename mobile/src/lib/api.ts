export interface Todo {
  id: string;
  user_id: string;
  title: string;
  description: string;
  is_complete: boolean;
  created_at: string;
}

export interface CreateTodoPayload {
  title: string;
  description?: string;
}

export interface UpdateTodoPayload {
  title?: string;
  description?: string;
  is_complete?: boolean;
}

export interface AIAutocompleteResponse {
  title: string;
  description: string;
}

export interface ApiErrorDetails {
  method: string;
  url: string;
  status: number | null;
  message: string;
}

export class ApiRequestError extends Error {
  readonly method: string;
  readonly url: string;
  readonly status: number | null;

  constructor({ method, url, status, message }: ApiErrorDetails) {
    super(message);
    this.name = "ApiRequestError";
    this.method = method;
    this.url = url;
    this.status = status;
  }
}

export function getApiBaseUrl(): string {
  const raw = (process.env.EXPO_PUBLIC_API_BASE_URL ?? "").trim();

  if (!raw || raw.includes("your-vercel-app")) {
    throw new ApiRequestError({
      method: "CONFIG",
      url: raw || "(EXPO_PUBLIC_API_BASE_URL is empty)",
      status: null,
      message:
        "EXPO_PUBLIC_API_BASE_URL is not set to your deployed Vercel URL in mobile/.env. Set it (e.g. https://your-project.vercel.app) and restart Expo with `npx expo start -c`.",
    });
  }

  // Ensure explicit scheme (default to https:// if omitted)
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;

  // Strip trailing slashes and any accidental trailing /api so we never create //api/todos or /api/api/todos
  const normalized = withScheme.replace(/\/+$/, "").replace(/\/api$/i, "");

  return normalized;
}

export function buildApiUrl(path: string): string {
  const baseUrl = getApiBaseUrl();
  const normalizedPath = `/${path.replace(/^\/+/, "")}`;
  return `${baseUrl}${normalizedPath}`;
}

async function apiRequest<T>(
  path: string,
  accessToken: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const url = buildApiUrl(path);

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
        ...(options.headers ?? {}),
      },
    });
  } catch (err) {
    const rawMsg =
      err instanceof Error ? err.message : "Network request failed";
    throw new ApiRequestError({
      method,
      url,
      status: null,
      message: `Network error: ${rawMsg}`,
    });
  }

  if (!response.ok) {
    let detail = response.statusText || `Request failed`;
    try {
      const text = await response.text();
      if (text) {
        try {
          const parsed = JSON.parse(text) as {
            detail?: string;
            message?: string;
            error?: string;
          };
          detail = parsed.detail || parsed.message || parsed.error || text;
        } catch {
          detail = text.slice(0, 200);
        }
      }
    } catch {
      // Ignore unreadable body
    }

    throw new ApiRequestError({
      method,
      url,
      status: response.status,
      message: `HTTP ${response.status}: ${detail}`,
    });
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function formatApiError(err: unknown): ApiErrorDetails {
  if (err instanceof ApiRequestError) {
    return {
      method: err.method,
      url: err.url,
      status: err.status,
      message: err.message,
    };
  }

  let fallbackUrl = "(unknown URL)";
  try {
    fallbackUrl = buildApiUrl("/api/todos");
  } catch (configErr) {
    if (configErr instanceof ApiRequestError) {
      fallbackUrl = configErr.url;
    }
  }

  return {
    method: "REQUEST",
    url: fallbackUrl,
    status: null,
    message: err instanceof Error ? err.message : "Unexpected request error",
  };
}

export function fetchTodos(accessToken: string): Promise<Todo[]> {
  return apiRequest<Todo[]>("/api/todos", accessToken, { method: "GET" });
}

export function createTodo(
  accessToken: string,
  payload: CreateTodoPayload
): Promise<Todo> {
  return apiRequest<Todo>("/api/todos", accessToken, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateTodo(
  accessToken: string,
  id: string,
  payload: UpdateTodoPayload
): Promise<Todo> {
  return apiRequest<Todo>(
    `/api/todos/${encodeURIComponent(id)}`,
    accessToken,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export function deleteTodo(accessToken: string, id: string): Promise<void> {
  return apiRequest<void>(
    `/api/todos/${encodeURIComponent(id)}`,
    accessToken,
    {
      method: "DELETE",
    }
  );
}

export function autocompleteTodo(
  accessToken: string,
  prompt: string,
  lang: "en" | "ar"
): Promise<AIAutocompleteResponse> {
  return apiRequest<AIAutocompleteResponse>("/api/ai/autocomplete", accessToken, {
    method: "POST",
    body: JSON.stringify({ prompt, lang }),
  });
}
