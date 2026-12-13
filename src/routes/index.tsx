import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ListChecks, Lock, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Tasklane — simple, private to-do lists" },
      {
        name: "description",
        content:
          "Create an account, organise tasks into lists and tick them off from any device. Your lists stay private to you.",
      },
      { property: "og:title", content: "Tasklane — simple, private to-do lists" },
      {
        property: "og:description",
        content:
          "Create an account, organise tasks into lists and tick them off from any device. Your lists stay private to you.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const features = [
  {
    icon: ListChecks,
    title: "Lists that stay tidy",
    text: "Group tasks into as many lists as you need and see what is still open at a glance.",
  },
  {
    icon: Lock,
    title: "Private to you",
    text: "Every list and task is tied to your account. Nobody else can see or change them.",
  },
  {
    icon: Smartphone,
    title: "Works everywhere",
    text: "Pick up where you left off on your phone, tablet or laptop.",
  },
];

const preview = [
  { title: "Confirm team roles", done: true },
  { title: "Draft the project outline", done: true },
  { title: "Review the challenge brief", done: false },
  { title: "Book the kickoff call", done: false },
];

function Index() {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(data.session !== null));
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Brand />
        {signedIn ? (
          <Button asChild>
            <Link to="/lists">Open my lists</Link>
          </Button>
        ) : (
          <Button asChild variant="outline">
            <Link to="/auth">Sign in</Link>
          </Button>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <section className="grid items-center gap-12 pt-10 md:grid-cols-2 md:pt-20">
          <div>
            <p className="inline-flex rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
              ATF AI Challenge 2026 · Team Warm-Up
            </p>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              Get things done, one lane at a time.
            </h1>
            <p className="mt-4 max-w-md text-lg text-muted-foreground">
              Tasklane is a calm place for your to-do lists. Add tasks, tick them off and always
              know what is left.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to={signedIn ? "/lists" : "/auth"}>
                  {signedIn ? "Open my lists" : "Create a free account"}
                </Link>
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-6 shadow-soft" aria-hidden="true">
            <div className="flex items-center justify-between">
              <p className="text-lg font-bold">Warm-up exercise</p>
              <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
                2 to do
              </span>
            </div>
            <ul className="mt-4 space-y-2">
              {preview.map((item) => (
                <li
                  key={item.title}
                  className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm ${
                    item.done ? "bg-muted text-muted-foreground line-through" : "bg-card font-medium"
                  }`}
                >
                  <span
                    className={`flex size-5 shrink-0 items-center justify-center rounded-md border ${
                      item.done ? "border-primary bg-primary text-primary-foreground" : "border-input"
                    }`}
                  >
                    {item.done ? <Check className="size-3.5" strokeWidth={3} /> : null}
                  </span>
                  {item.title}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mt-20 grid gap-6 sm:grid-cols-3">
          {features.map((feature) => (
            <div key={feature.title} className="rounded-xl border bg-card p-6">
              <feature.icon className="size-6 text-primary" aria-hidden="true" />
              <h2 className="mt-4 font-bold">{feature.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{feature.text}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
