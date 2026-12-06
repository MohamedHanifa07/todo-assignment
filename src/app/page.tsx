"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import {
  CheckSquare,
  ListTodo,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  createTodo,
  deleteTodo,
  fetchTodos,
  updateTodo,
  type Todo,
} from "@/lib/api";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FilterMode = "all" | "active" | "completed";

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export default function TodoDashboardPage() {
  const router = useRouter();
  const [session, setSession] = React.useState<Session | null>(null);
  const [authLoading, setAuthLoading] = React.useState(true);

  const [todos, setTodos] = React.useState<Todo[]>([]);
  const [todosLoading, setTodosLoading] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState("");
  const [adding, setAdding] = React.useState(false);
  const [busyIds, setBusyIds] = React.useState<Record<string, boolean>>({});
  const [filter, setFilter] = React.useState<FilterMode>("all");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const loadTodos = React.useCallback(async (accessToken: string) => {
    setTodosLoading(true);
    setErrorMessage(null);
    try {
      const items = await fetchTodos(accessToken);
      setTodos(items);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to load your todos."
      );
    } finally {
      setTodosLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (!data.session) {
        router.replace("/login");
        return;
      }
      setSession(data.session);
      setAuthLoading(false);
      void loadTodos(data.session.access_token);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      if (!nextSession) {
        setSession(null);
        router.replace("/login");
        return;
      }
      setSession(nextSession);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router, loadTodos]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
  };

  const handleAddTodo = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!session) return;

    const trimmed = newTitle.trim();
    if (!trimmed) return;

    setAdding(true);
    setErrorMessage(null);
    try {
      const created = await createTodo(session.access_token, { title: trimmed });
      setTodos((prev) => [created, ...prev]);
      setNewTitle("");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to create todo."
      );
    } finally {
      setAdding(false);
    }
  };

  const handleToggleTodo = async (todo: Todo) => {
    if (!session || busyIds[todo.id]) return;

    const nextComplete = !todo.is_complete;
    setBusyIds((prev) => ({ ...prev, [todo.id]: true }));
    setErrorMessage(null);

    // Optimistic update
    setTodos((prev) =>
      prev.map((item) =>
        item.id === todo.id ? { ...item, is_complete: nextComplete } : item
      )
    );

    try {
      const updated = await updateTodo(session.access_token, todo.id, {
        is_complete: nextComplete,
      });
      setTodos((prev) =>
        prev.map((item) => (item.id === todo.id ? updated : item))
      );
    } catch (err) {
      // Revert optimistic update on failure
      setTodos((prev) =>
        prev.map((item) =>
          item.id === todo.id ? { ...item, is_complete: todo.is_complete } : item
        )
      );
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to update todo."
      );
    } finally {
      setBusyIds((prev) => {
        const next = { ...prev };
        delete next[todo.id];
        return next;
      });
    }
  };

  const handleDeleteTodo = async (todo: Todo) => {
    if (!session || busyIds[todo.id]) return;

    setBusyIds((prev) => ({ ...prev, [todo.id]: true }));
    setErrorMessage(null);

    const previousTodos = todos;
    setTodos((prev) => prev.filter((item) => item.id !== todo.id));

    try {
      await deleteTodo(session.access_token, todo.id);
    } catch (err) {
      setTodos(previousTodos);
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to delete todo."
      );
    } finally {
      setBusyIds((prev) => {
        const next = { ...prev };
        delete next[todo.id];
        return next;
      });
    }
  };

  const totalCount = todos.length;
  const completedCount = todos.filter((t) => t.is_complete).length;
  const activeCount = totalCount - completedCount;

  const filteredTodos = React.useMemo(() => {
    if (filter === "active") return todos.filter((t) => !t.is_complete);
    if (filter === "completed") return todos.filter((t) => t.is_complete);
    return todos;
  }, [todos, filter]);

  if (authLoading || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
          <p className="text-sm">Verifying session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <CheckSquare className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold leading-tight tracking-tight">
                Taskflow
              </h1>
              <p className="hidden text-xs text-muted-foreground sm:block">
                Personal Todo Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Badge
              variant="secondary"
              className="hidden max-w-[220px] truncate px-3 py-1 text-xs sm:inline-flex"
              title={session.user.email ?? undefined}
            >
              {session.user.email}
            </Badge>
            <ThemeToggle />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="h-9"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">My Tasks</h2>
            <p className="text-sm text-muted-foreground sm:hidden">
              Signed in as {session.user.email}
            </p>
            <p className="hidden text-sm text-muted-foreground sm:block">
              Keep track of your work and check off items as you go.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">Total: {totalCount}</Badge>
            <Badge variant="secondary">Active: {activeCount}</Badge>
            <Badge variant="default">Completed: {completedCount}</Badge>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Add a new task</CardTitle>
            <CardDescription>
              Tasks are persisted via FastAPI and scoped privately to your
              account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleAddTodo}
              className="flex flex-col gap-3 sm:flex-row"
            >
              <div className="flex-1">
                <Label htmlFor="new-todo" className="sr-only">
                  Task title
                </Label>
                <Input
                  id="new-todo"
                  placeholder="What needs to be done?"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  disabled={adding}
                  maxLength={280}
                />
              </div>
              <Button
                type="submit"
                disabled={adding || newTitle.trim().length === 0}
                className="sm:w-auto"
              >
                {adding ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                <span>Add Task</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <span>{errorMessage}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void loadTodos(session.access_token)}
              className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              Retry
            </Button>
          </div>
        )}

        <Card>
          <CardHeader className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex rounded-lg bg-muted p-1">
              {(["all", "active", "completed"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-all ${
                    filter === tab
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void loadTodos(session.access_token)}
              disabled={todosLoading}
              className="self-start sm:self-auto"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${todosLoading ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </Button>
          </CardHeader>

          <CardContent className="p-0">
            {todosLoading && todos.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-14 text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin" />
                <p className="text-sm">Loading your tasks...</p>
              </div>
            ) : filteredTodos.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <ListTodo className="h-5 w-5" />
                </div>
                <p className="text-sm font-medium">
                  {filter === "all"
                    ? "No tasks yet"
                    : filter === "active"
                      ? "No active tasks"
                      : "No completed tasks"}
                </p>
                <p className="max-w-xs text-xs text-muted-foreground">
                  {filter === "all"
                    ? "Add your first task above to start tracking your work."
                    : "Switch filters or add a new task to see items here."}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {filteredTodos.map((todo) => {
                  const isBusy = Boolean(busyIds[todo.id]);
                  return (
                    <li
                      key={todo.id}
                      className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-muted/40"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <Checkbox
                          id={`todo-${todo.id}`}
                          checked={todo.is_complete}
                          disabled={isBusy}
                          onCheckedChange={() => void handleToggleTodo(todo)}
                          className="mt-0.5"
                        />
                        <div className="min-w-0 flex-1">
                          <Label
                            htmlFor={`todo-${todo.id}`}
                            className={`block cursor-pointer break-words text-sm leading-snug ${
                              todo.is_complete
                                ? "text-muted-foreground line-through"
                                : "text-foreground"
                            }`}
                          >
                            {todo.title}
                          </Label>
                          {todo.created_at && (
                            <p className="mt-1 text-xs text-muted-foreground">
                              {formatDate(todo.created_at)}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Badge
                          variant={todo.is_complete ? "secondary" : "outline"}
                          className="hidden sm:inline-flex"
                        >
                          {todo.is_complete ? "Done" : "Pending"}
                        </Badge>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete "${todo.title}"`}
                          disabled={isBusy}
                          onClick={() => void handleDeleteTodo(todo)}
                          className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          {isBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
