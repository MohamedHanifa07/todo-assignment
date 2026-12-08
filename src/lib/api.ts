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

async function apiRequest<T>(
  path: string,
  accessToken: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...(options.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const errBody = (await response.json()) as {
        detail?: string;
        message?: string;
      };
      if (errBody.detail) {
        message = errBody.detail;
      } else if (errBody.message) {
        message = errBody.message;
      }
    } catch {
      // ignore non-JSON error bodies
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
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
  return apiRequest<Todo>(`/api/todos/${encodeURIComponent(id)}`, accessToken, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteTodo(accessToken: string, id: string): Promise<void> {
  return apiRequest<void>(`/api/todos/${encodeURIComponent(id)}`, accessToken, {
    method: "DELETE",
  });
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
