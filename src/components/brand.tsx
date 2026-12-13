import { Check } from "lucide-react";

export function Brand() {
  return (
    <span className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-foreground">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Check className="size-5" strokeWidth={3} aria-hidden="true" />
      </span>
      Tasklane
    </span>
  );
}
