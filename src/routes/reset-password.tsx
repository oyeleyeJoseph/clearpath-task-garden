import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password — Tasklane" },
      { name: "description", content: "Choose a new password for your Tasklane account." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Choose a new password — Tasklane" },
      { property: "og:description", content: "Choose a new password for your Tasklane account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [state, setState] = useState<"checking" | "ready" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Only a recovery link may open this form; the link's session is read once the client has processed the URL.
    const isRecovery = window.location.hash.includes("type=recovery");
    void supabase.auth.getSession().then(({ data }) => {
      setState(isRecovery && data.session ? "ready" : "invalid");
    });
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.length < 8) {
      setError("Please choose a password with at least 8 characters.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    toast.success("Your password has been updated.");
    await navigate({ to: "/lists", replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col items-center bg-background px-4 py-10">
      <Link to="/" aria-label="Tasklane home">
        <Brand />
      </Link>
      <main className="mt-8 w-full max-w-sm rounded-2xl border bg-card p-6 shadow-soft sm:p-8">
        {state === "checking" ? (
          <p className="text-sm text-muted-foreground">Checking your link…</p>
        ) : state === "invalid" ? (
          <>
            <h1 className="text-xl font-bold">This link is no longer valid</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Password reset links expire and can only be used once. Request a new one from the sign
              in page.
            </p>
            <Button asChild className="mt-6 w-full">
              <Link to="/auth">Back to sign in</Link>
            </Button>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold tracking-tight">Choose a new password</h1>
            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-1.5">
                <Label htmlFor="new-password">New password</Label>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">At least 8 characters.</p>
              </div>
              {error ? (
                <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              ) : null}
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Saving…" : "Save new password"}
              </Button>
            </form>
          </>
        )}
      </main>
    </div>
  );
}
