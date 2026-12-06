"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckSquare, Loader2, LogIn, ShieldCheck, UserPlus } from "lucide-react";
import { supabase } from "@/lib/supabase";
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
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AuthMode = "signin" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const { lang, dir } = useUIPreferences();

  const [mode, setMode] = React.useState<AuthMode>("signin");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [checkingSession, setCheckingSession] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [infoMessage, setInfoMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) {
        router.replace("/");
      } else {
        setCheckingSession(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        router.replace("/");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage(COPY.auth.missingFieldsError[lang]);
      return;
    }

    if (mode === "signup" && password.length < 6) {
      setErrorMessage(COPY.auth.shortPasswordError[lang]);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setErrorMessage(error.message);
          return;
        }
        router.replace("/");
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setErrorMessage(error.message);
          return;
        }
        if (data.session) {
          router.replace("/");
        } else {
          setInfoMessage(COPY.auth.signUpSuccessInfo[lang]);
          setMode("signin");
          setPassword("");
        }
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "An unexpected error occurred."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] dark:bg-[#0B0F17]">
        <Loader2 className="h-6 w-6 animate-spin text-[#6366F1]" />
      </div>
    );
  }

  const headerTitle = bilingual(
    lang,
    mode === "signin" ? COPY.auth.welcomeBack.en : COPY.auth.createAccountTitle.en,
    mode === "signin" ? COPY.auth.welcomeBack.ar : COPY.auth.createAccountTitle.ar
  );
  const emailLabel = bilingual(lang, COPY.auth.emailLabel.en, COPY.auth.emailLabel.ar);
  const passwordLabel = bilingual(
    lang,
    COPY.auth.passwordLabel.en,
    COPY.auth.passwordLabel.ar
  );
  const signInPair = bilingual(lang, COPY.auth.signInTab.en, COPY.auth.signInTab.ar);
  const signUpPair = bilingual(lang, COPY.auth.signUpTab.en, COPY.auth.signUpTab.ar);

  return (
    <div dir={dir} className="flex min-h-screen flex-col">
      {/* Header Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6366F1] text-white shadow-sm">
              <CheckSquare className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-base">
                {COPY.brandTitle[lang]}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
                {COPY.brandSubtitle[lang]}
              </p>
            </div>
          </div>

          <WorkspaceControls />
        </div>
      </header>

      {/* Main Auth Stage */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <Badge variant="default" className="gap-1.5 px-3 py-1 text-[11px]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{COPY.editionBadge[lang]}</span>
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {COPY.brandShort[lang]}
          </h1>
          <p className="max-w-md text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
            {COPY.brandSubtitle[lang]}
          </p>
        </div>

        <Card className="w-full max-w-md">
          <CardHeader className="space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <CardTitle className="text-xl">{headerTitle.primary}</CardTitle>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {headerTitle.secondary}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <CardDescription className="leading-relaxed">
                {mode === "signin"
                  ? COPY.auth.signInDesc[lang]
                  : COPY.auth.signUpDesc[lang]}
              </CardDescription>
              <Badge variant="secondary" className="shrink-0">
                {COPY.auth.badge[lang]}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#0B0F17]">
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
                className={cn(
                  "rounded-md py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] sm:text-sm",
                  mode === "signin"
                    ? "bg-[#6366F1] text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                )}
              >
                {signInPair.primary}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
                className={cn(
                  "rounded-md py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] sm:text-sm",
                  mode === "signup"
                    ? "bg-[#6366F1] text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                )}
              >
                {signUpPair.primary}
              </button>
            </div>
          </CardHeader>

          <form onSubmit={handleSubmit} noValidate>
            <CardContent className="space-y-4">
              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
                >
                  {errorMessage}
                </div>
              )}

              {infoMessage && (
                <div
                  role="status"
                  className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-sm text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-200"
                >
                  {infoMessage}
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="email">{emailLabel.primary}</Label>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {emailLabel.secondary}
                  </span>
                </div>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder={COPY.auth.emailPlaceholder[lang]}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="password">{passwordLabel.primary}</Label>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {passwordLabel.secondary}
                  </span>
                </div>
                <Input
                  id="password"
                  type="password"
                  autoComplete={
                    mode === "signin" ? "current-password" : "new-password"
                  }
                  placeholder={
                    mode === "signin"
                      ? COPY.auth.passwordPlaceholderSignIn[lang]
                      : COPY.auth.passwordPlaceholderSignUp[lang]
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>
            </CardContent>

            <CardFooter className="flex flex-col gap-3.5">
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {mode === "signin"
                      ? COPY.auth.signingIn[lang]
                      : COPY.auth.creatingAccount[lang]}
                  </>
                ) : mode === "signin" ? (
                  <>
                    <LogIn className="h-4 w-4" />
                    <span>{COPY.auth.signInTab[lang]}</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    <span>{COPY.auth.createAccountBtn[lang]}</span>
                  </>
                )}
              </Button>

              <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                {mode === "signin" ? (
                  <>
                    {COPY.auth.noAccountPrompt[lang]}{" "}
                    <button
                      type="button"
                      className="font-semibold text-[#6366F1] underline underline-offset-4 hover:text-[#4F46E5] dark:text-indigo-400 dark:hover:text-indigo-300"
                      onClick={() => {
                        setMode("signup");
                        setErrorMessage(null);
                        setInfoMessage(null);
                      }}
                    >
                      {COPY.auth.signUpTab[lang]}
                    </button>
                  </>
                ) : (
                  <>
                    {COPY.auth.haveAccountPrompt[lang]}{" "}
                    <button
                      type="button"
                      className="font-semibold text-[#6366F1] underline underline-offset-4 hover:text-[#4F46E5] dark:text-indigo-400 dark:hover:text-indigo-300"
                      onClick={() => {
                        setMode("signin");
                        setErrorMessage(null);
                        setInfoMessage(null);
                      }}
                    >
                      {COPY.auth.signInTab[lang]}
                    </button>
                  </>
                )}
              </p>
            </CardFooter>
          </form>
        </Card>
      </main>
    </div>
  );
}
