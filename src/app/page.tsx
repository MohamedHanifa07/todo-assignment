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
  Sparkles,
  Trash2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  autocompleteTodo,
  createTodo,
  deleteTodo,
  fetchTodos,
  updateTodo,
  type Todo,
} from "@/lib/api";
import { useUIPreferences } from "@/components/ui-preferences-provider";
import { WorkspaceControls } from "@/components/workspace-controls";
import { bilingual, COPY } from "@/lib/i18n";
import { cn } from "@/lib/utils";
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

function formatDate(iso: string, lang: "en" | "ar"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-AE" : "en-AE", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export default function TodoDashboardPage() {
  const router = useRouter();
  const { lang, dir } = useUIPreferences();

  const [session, setSession] = React.useState<Session | null>(null);
  const [authLoading, setAuthLoading] = React.useState(true);

  const [todos, setTodos] = React.useState<Todo[]>([]);
  const [todosLoading, setTodosLoading] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState("");
  const [newDescription, setNewDescription] = React.useState("");
  const [adding, setAdding] = React.useState(false);
  const [aiLoading, setAiLoading] = React.useState(false);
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

  const handleAIAutocomplete = async () => {
    if (!session || aiLoading) return;

    const prompt = newTitle.trim();
    if (!prompt) {
      setErrorMessage(COPY.dashboard.aiEmptyPromptError[lang]);
      return;
    }

    setAiLoading(true);
    setErrorMessage(null);
    try {
      const result = await autocompleteTodo(session.access_token, prompt, lang);
      if (result.title) {
        setNewTitle(result.title);
      }
      if (result.description) {
        setNewDescription(result.description);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "AI Auto-Complete failed."
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleAddTodo = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!session) return;

    const trimmedTitle = newTitle.trim();
    if (!trimmedTitle) return;

    const trimmedDescription = newDescription.trim();

    setAdding(true);
    setErrorMessage(null);
    try {
      const created = await createTodo(session.access_token, {
        title: trimmedTitle,
        description: trimmedDescription,
      });
      setTodos((prev) => [created, ...prev]);
      setNewTitle("");
      setNewDescription("");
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
      <div
        dir={dir}
        className="flex min-h-screen items-center justify-center bg-[#F8FAFC] dark:bg-[#0B0F17]"
      >
        <div className="flex flex-col items-center gap-3 text-slate-500 dark:text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin text-[#6366F1]" />
          <p className="text-sm">{COPY.dashboard.verifyingSession[lang]}</p>
        </div>
      </div>
    );
  }

  const myTasksHeading = bilingual(
    lang,
    COPY.dashboard.myTasks.en,
    COPY.dashboard.myTasks.ar
  );
  const addTaskHeading = bilingual(
    lang,
    COPY.dashboard.addTaskTitle.en,
    COPY.dashboard.addTaskTitle.ar
  );
  const taskListHeading = bilingual(
    lang,
    COPY.dashboard.taskListTitle.en,
    COPY.dashboard.taskListTitle.ar
  );

  const filterTabs: Array<{
    key: FilterMode;
    label: string;
    secondary: string;
  }> = [
    {
      key: "all",
      label: COPY.dashboard.filterAll[lang],
      secondary:
        lang === "en" ? COPY.dashboard.filterAll.ar : COPY.dashboard.filterAll.en,
    },
    {
      key: "active",
      label: COPY.dashboard.filterActive[lang],
      secondary:
        lang === "en"
          ? COPY.dashboard.filterActive.ar
          : COPY.dashboard.filterActive.en,
    },
    {
      key: "completed",
      label: COPY.dashboard.filterCompleted[lang],
      secondary:
        lang === "en"
          ? COPY.dashboard.filterCompleted.ar
          : COPY.dashboard.filterCompleted.en,
    },
  ];

  const emptyTitle =
    filter === "all"
      ? COPY.dashboard.emptyAllTitle[lang]
      : filter === "active"
        ? COPY.dashboard.emptyActiveTitle[lang]
        : COPY.dashboard.emptyCompletedTitle[lang];

  const emptySecondary =
    lang === "en"
      ? filter === "all"
        ? COPY.dashboard.emptyAllTitle.ar
        : filter === "active"
          ? COPY.dashboard.emptyActiveTitle.ar
          : COPY.dashboard.emptyCompletedTitle.ar
      : filter === "all"
        ? COPY.dashboard.emptyAllTitle.en
        : filter === "active"
          ? COPY.dashboard.emptyActiveTitle.en
          : COPY.dashboard.emptyCompletedTitle.en;

  return (
    <div dir={dir} className="min-h-screen">
      {/* Header Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
        <div className="mx-auto flex max-w-4xl flex-col gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6366F1] text-white shadow-sm">
                <CheckSquare className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-base">
                  {COPY.brandTitle[lang]}
                </h1>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
                  {COPY.brandSubtitle[lang]}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge
                variant="secondary"
                className="hidden max-w-[210px] truncate px-3 py-1 text-xs md:inline-flex"
                title={session.user.email ?? undefined}
              >
                {session.user.email}
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="h-8 px-3 text-xs"
              >
                <LogOut className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                <span>{COPY.dashboard.logout[lang]}</span>
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
            <WorkspaceControls />
            <span className="text-[11px] text-slate-500 dark:text-slate-400 md:hidden">
              {COPY.dashboard.signedInAs[lang]}{" "}
              <strong className="font-medium text-slate-900 dark:text-slate-100">
                {session.user.email}
              </strong>
            </span>
          </div>
        </div>
      </header>

      {/* Main Dashboard Content */}
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        {/* Bilingual Section Header & Summary Stats */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {myTasksHeading.primary}
            </h2>
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400 sm:text-base">
              {myTasksHeading.secondary}
            </span>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {COPY.dashboard.myTasksDesc[lang]}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="gap-1.5 px-3 py-1">
                <span>{COPY.dashboard.total[lang]}:</span>
                <strong className="font-semibold text-slate-900 dark:text-white">
                  {totalCount}
                </strong>
              </Badge>
              <Badge variant="secondary" className="gap-1.5 px-3 py-1">
                <span>{COPY.dashboard.active[lang]}:</span>
                <strong className="font-semibold">{activeCount}</strong>
              </Badge>
              <Badge variant="default" className="gap-1.5 px-3 py-1">
                <span>{COPY.dashboard.completed[lang]}:</span>
                <strong className="font-semibold">{completedCount}</strong>
              </Badge>
            </div>
          </div>
        </section>

        {/* Add Task Card */}
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-baseline justify-between gap-3">
              <CardTitle className="text-base sm:text-lg">
                {addTaskHeading.primary}
              </CardTitle>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
                {addTaskHeading.secondary}
              </span>
            </div>
            <CardDescription>{COPY.dashboard.addTaskDesc[lang]}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddTodo} className="space-y-3">
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <div className="flex-1">
                  <Label htmlFor="new-todo" className="sr-only">
                    {addTaskHeading.primary}
                  </Label>
                  <Input
                    id="new-todo"
                    placeholder={COPY.dashboard.taskInputPlaceholder[lang]}
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    disabled={adding || aiLoading}
                    maxLength={280}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleAIAutocomplete()}
                  disabled={adding || aiLoading || newTitle.trim().length === 0}
                  className="border-[#6366F1]/35 bg-[#6366F1]/5 text-[#4F46E5] hover:bg-[#6366F1]/10 hover:text-[#4338CA] dark:border-[#6366F1]/40 dark:bg-[#6366F1]/15 dark:text-indigo-300 dark:hover:bg-[#6366F1]/25 dark:hover:text-indigo-200 sm:w-auto"
                >
                  {aiLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{COPY.dashboard.aiGenerating[lang]}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>{COPY.dashboard.aiAutocompleteBtn[lang]}</span>
                    </>
                  )}
                </Button>
                <Button
                  type="submit"
                  disabled={adding || aiLoading || newTitle.trim().length === 0}
                  className="sm:w-auto sm:min-w-[130px]"
                >
                  {adding ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{COPY.dashboard.addingTask[lang]}</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      <span>{COPY.dashboard.addTaskBtn[lang]}</span>
                    </>
                  )}
                </Button>
              </div>

              <div>
                <Label htmlFor="new-todo-description" className="sr-only">
                  {COPY.dashboard.descriptionPlaceholder[lang]}
                </Label>
                <textarea
                  id="new-todo-description"
                  rows={2}
                  placeholder={COPY.dashboard.descriptionPlaceholder[lang]}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  disabled={adding || aiLoading}
                  maxLength={1000}
                  className="flex w-full resize-none rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 focus-visible:border-[#6366F1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]/25 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-[#0B0F17] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus-visible:border-[#6366F1] dark:focus-visible:ring-[#6366F1]/30"
                />
              </div>
            </form>
          </CardContent>
        </Card>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
          >
            <span>{errorMessage}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void loadTodos(session.access_token)}
              className="shrink-0 text-red-700 hover:bg-red-100 hover:text-red-800 dark:text-red-300 dark:hover:bg-red-900/40"
            >
              {COPY.dashboard.retry[lang]}
            </Button>
          </div>
        )}

        {/* Task List Card */}
        <Card>
          <CardHeader className="space-y-4 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div className="flex items-baseline justify-between gap-3">
              <CardTitle className="text-base sm:text-lg">
                {taskListHeading.primary}
              </CardTitle>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
                {taskListHeading.secondary}
              </span>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#0B0F17]">
                {filterTabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilter(tab.key)}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]",
                      filter === tab.key
                        ? "bg-[#6366F1] text-white shadow-sm"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                    )}
                  >
                    <span>{tab.label}</span>
                    {lang === "en" && (
                      <span
                        className={cn(
                          "ms-1.5 text-[10px] font-normal",
                          filter === tab.key
                            ? "text-indigo-100"
                            : "text-slate-400 dark:text-slate-500"
                        )}
                      >
                        {tab.secondary}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadTodos(session.access_token)}
                disabled={todosLoading}
                className="self-start sm:self-auto"
              >
                <RefreshCw
                  className={cn(
                    "h-3.5 w-3.5 text-slate-500 dark:text-slate-400",
                    todosLoading && "animate-spin"
                  )}
                />
                <span>{COPY.dashboard.refresh[lang]}</span>
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {todosLoading && todos.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2.5 py-14 text-slate-500 dark:text-slate-400">
                <Loader2 className="h-6 w-6 animate-spin text-[#6366F1]" />
                <p className="text-sm">{COPY.dashboard.loadingTasks[lang]}</p>
              </div>
            ) : filteredTodos.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-14 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-[#1E293B] dark:text-slate-400">
                  <ListTodo className="h-5 w-5" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {emptyTitle}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {emptySecondary}
                  </p>
                </div>
                <p className="max-w-xs text-xs text-slate-500 dark:text-slate-400">
                  {filter === "all"
                    ? COPY.dashboard.emptyAllDesc[lang]
                    : COPY.dashboard.emptyFilteredDesc[lang]}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredTodos.map((todo) => {
                  const isBusy = Boolean(busyIds[todo.id]);
                  const statusLabel = todo.is_complete
                    ? COPY.dashboard.statusDone[lang]
                    : COPY.dashboard.statusPending[lang];

                  return (
                    <li
                      key={todo.id}
                      className="flex items-start justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-slate-50 dark:hover:bg-[#1E293B]/60"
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
                            className={cn(
                              "block cursor-pointer break-words text-sm leading-snug transition-colors",
                              todo.is_complete
                                ? "text-slate-400 line-through dark:text-slate-500"
                                : "text-slate-900 dark:text-slate-100"
                            )}
                          >
                            {todo.title}
                          </Label>
                          {todo.description ? (
                            <p
                              className={cn(
                                "mt-1 break-words text-xs leading-relaxed",
                                todo.is_complete
                                  ? "text-slate-400/80 dark:text-slate-500/80"
                                  : "text-slate-600 dark:text-slate-400"
                              )}
                            >
                              {todo.description}
                            </p>
                          ) : null}
                          {todo.created_at && (
                            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                              {formatDate(todo.created_at, lang)}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Badge
                          variant={todo.is_complete ? "default" : "secondary"}
                          className="hidden sm:inline-flex"
                        >
                          {statusLabel}
                        </Badge>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete "${todo.title}"`}
                          disabled={isBusy}
                          onClick={() => void handleDeleteTodo(todo)}
                          className="h-8 w-8 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:text-slate-500 dark:hover:bg-red-950/50 dark:hover:text-red-400"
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
