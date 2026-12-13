import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Tasklane" },
      { name: "description", content: "Sign in or create your Tasklane account." },
      { property: "og:title", content: "Sign in — Tasklane" },
      { property: "og:description", content: "Sign in or create your Tasklane account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "sign-in" | "sign-up" | "forgot";

const copy: Record<Mode, { title: string; subtitle: string; submit: string }> = {
  "sign-in": {
    title: "Welcome back",
    subtitle: "Sign in to see your lists.",
    submit: "Sign in",
  },
  "sign-up": {
    title: "Create your account",
    subtitle: "It takes less than a minute.",
    submit: "Create account",
  },
  forgot: {
    title: "Reset your password",
    subtitle: "We will email you a link to choose a new one.",
    submit: "Send reset link",
  },
};

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<{ kind: "confirm" | "reset"; email: string } | null>(null);

  // Already signed in (including arriving from an email confirmation link): go straight to the lists.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/lists", replace: true });
    });
  }, [navigate]);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setSentTo(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const cleanEmail = email.trim();
    setBusy(true);
    try {
      if (mode === "sign-in") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInError) {
          setError(
            signInError.message === "Email not confirmed"
              ? "Please confirm your email first. Check your inbox for the link we sent."
              : "That email and password do not match. Please try again.",
          );
          return;
        }
        await navigate({ to: "/lists", replace: true });
      } else if (mode === "sign-up") {
        const name = displayName.replace(/\s+/g, " ").trim();
        if (name.length === 0 || name.length > 60) {
          setError("Please enter a display name of up to 60 characters.");
          return;
        }
        if (password.length < 8) {
          setError("Please choose a password with at least 8 characters.");
          return;
        }
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth`,
            data: { display_name: name },
          },
        });
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        if (data.session) {
          await navigate({ to: "/lists", replace: true });
        } else {
          setPassword("");
          setSentTo({ kind: "confirm", email: cleanEmail });
        }
      } else {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (resetError) {
          setError(resetError.message);
          return;
        }
        setSentTo({ kind: "reset", email: cleanEmail });
      }
    } finally {
      setBusy(false);
    }
  }

  const text = copy[mode];

  return (
    <div className="flex min-h-screen flex-col items-center bg-background px-4 py-10">
      <Link to="/" aria-label="Tasklane home">
        <Brand />
      </Link>

      <main className="mt-8 w-full max-w-sm rounded-2xl border bg-card p-6 shadow-soft sm:p-8">
        {sentTo ? (
          <div className="text-center">
            <MailCheck className="mx-auto size-10 text-primary" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-bold">Check your email</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {sentTo.kind === "confirm"
                ? `We sent a confirmation link to ${sentTo.email}. Open it to finish creating your account.`
                : `If an account exists for ${sentTo.email}, a link to reset your password is on its way.`}
            </p>
            <Button className="mt-6 w-full" variant="outline" onClick={() => switchMode("sign-in")}>
              Back to sign in
            </Button>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold tracking-tight">{text.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{text.subtitle}</p>

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              {mode === "sign-up" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="display-name">Display name</Label>
                  <Input
                    id="display-name"
                    autoComplete="name"
                    required
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>
              ) : null}
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              {mode !== "forgot" ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    {mode === "sign-in" ? (
                      <button
                        type="button"
                        className="text-xs font-medium text-primary hover:underline"
                        onClick={() => switchMode("forgot")}
                      >
                        Forgot password?
                      </button>
                    ) : null}
                  </div>
                  <Input
                    id="password"
                    type="password"
                    autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
                    required
                    minLength={mode === "sign-up" ? 8 : undefined}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  {mode === "sign-up" ? (
                    <p className="text-xs text-muted-foreground">At least 8 characters.</p>
                  ) : null}
                </div>
              ) : null}

              {error ? (
                <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              ) : null}

              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Please wait…" : text.submit}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              {mode === "sign-in" ? (
                <>
                  New here?{" "}
                  <button
                    type="button"
                    className="font-semibold text-primary hover:underline"
                    onClick={() => switchMode("sign-up")}
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    className="font-semibold text-primary hover:underline"
                    onClick={() => switchMode("sign-in")}
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          </>
        )}
      </main>
    </div>
  );
}
