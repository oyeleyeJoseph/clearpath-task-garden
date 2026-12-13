import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { ArrowLeft, Check, MoreHorizontal, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { LIST_NAME_MAX, TASK_TITLE_MAX } from "@/lib/text";
import {
  createList,
  createTask,
  deleteList,
  deleteTask,
  listsQueryOptions,
  renameList,
  renameTask,
  setTaskCompleted,
  tasksQueryOptions,
  type Task,
  type TaskList,
} from "@/lib/todos";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/lists")({
  validateSearch: (search: Record<string, unknown>): { list?: string } => {
    const list = search["list"];
    return typeof list === "string" && list.length > 0 ? { list } : {};
  },
  loader: ({ context }) => {
    void context.queryClient.ensureQueryData(listsQueryOptions());
  },
  head: () => ({
    meta: [
      { title: "My lists — Tasklane" },
      { name: "description", content: "Your personal task lists." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "My lists — Tasklane" },
      { property: "og:description", content: "Your personal task lists." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  pendingComponent: () => (
    <div className="mx-auto w-full max-w-6xl space-y-3 px-4 py-8 sm:px-6">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-10 w-full max-w-md" />
      <Skeleton className="h-10 w-full max-w-md" />
    </div>
  ),
  errorComponent: ListsError,
  notFoundComponent: () => (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <p className="text-muted-foreground">We could not find that page.</p>
    </div>
  ),
  component: ListsPage,
});

function ListsError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-xl font-bold">Your lists did not load</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Please check your connection and try again.
      </p>
      <Button
        className="mt-6"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </div>
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function ListsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const { data: lists } = useSuspenseQuery(listsQueryOptions());

  const [newName, setNewName] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<TaskList | null>(null);

  // On a phone the lists and the tasks are separate screens; on larger screens the first list opens by default.
  const active = lists.find((list) => list.id === search.list) ?? lists[0];
  const showTasksOnMobile = search.list !== undefined;

  const refreshLists = () => queryClient.invalidateQueries({ queryKey: ["lists"] });

  const createMutation = useMutation({
    mutationFn: createList,
    onSuccess: async (id) => {
      setNewName("");
      await refreshLists();
      await navigate({ to: ".", search: { list: id } });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const renameMutation = useMutation({
    mutationFn: renameList,
    onSuccess: async () => {
      setRenaming(null);
      await refreshLists();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteList,
    onSuccess: async (_data, id) => {
      setDeleting(null);
      queryClient.removeQueries({ queryKey: ["tasks", id] });
      if (search.list === id) await navigate({ to: ".", search: {}, replace: true });
      await refreshLists();
      toast.success("List deleted.");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newName.trim().length === 0) return;
    createMutation.mutate(newName);
  }

  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 sm:px-6 md:grid-cols-[18rem_minmax(0,1fr)] md:py-8">
      <section
        aria-label="Your lists"
        className={cn("min-w-0", showTasksOnMobile ? "hidden md:block" : "block")}
      >
        <h1 className="text-xl font-bold tracking-tight">My lists</h1>

        <form className="mt-4 flex gap-2" onSubmit={handleCreate}>
          <Input
            aria-label="New list name"
            placeholder="New list name"
            maxLength={LIST_NAME_MAX}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <Button
            type="submit"
            className="shrink-0"
            disabled={createMutation.isPending || newName.trim().length === 0}
          >
            <Plus aria-hidden="true" />
            Add list
          </Button>
        </form>

        {lists.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            You have no lists yet. Name your first one above to get started.
          </p>
        ) : (
          <ul className="mt-4 space-y-1.5">
            {lists.map((list) => {
              const isActive = active?.id === list.id;
              return (
                <li
                  key={list.id}
                  className={cn(
                    "grid grid-cols-[minmax(0,1fr)_auto] items-center rounded-lg border bg-card transition-colors",
                    isActive ? "md:border-primary md:bg-accent" : "hover:bg-muted",
                  )}
                >
                  <Link
                    to="/lists"
                    search={{ list: list.id }}
                    aria-current={isActive ? "true" : undefined}
                    className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg py-3 pl-3.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="truncate text-sm font-semibold">{list.name}</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                        list.outstanding > 0
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground",
                      )}
                      aria-label={`${list.outstanding} outstanding`}
                    >
                      {list.outstanding}
                    </span>
                  </Link>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="mx-1 shrink-0"
                        aria-label={`Options for ${list.name}`}
                      >
                        <MoreHorizontal aria-hidden="true" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onSelect={() => setRenaming({ id: list.id, name: list.name })}
                      >
                        <Pencil aria-hidden="true" />
                        Rename
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onSelect={() => setDeleting(list)}
                      >
                        <Trash2 aria-hidden="true" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section
        aria-label="Tasks"
        className={cn("min-w-0", showTasksOnMobile ? "block" : "hidden md:block")}
      >
        {active ? (
          <TaskPanel key={active.id} list={active} />
        ) : (
          <div className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
            Create a list to start adding tasks.
          </div>
        )}
      </section>

      <Dialog open={renaming !== null} onOpenChange={(open) => (open ? null : setRenaming(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename list</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (renaming) renameMutation.mutate(renaming);
            }}
          >
            <Input
              aria-label="List name"
              autoFocus
              maxLength={LIST_NAME_MAX}
              value={renaming?.name ?? ""}
              onChange={(e) =>
                setRenaming((current) => (current ? { ...current, name: e.target.value } : current))
              }
            />
            <DialogFooter className="mt-4 gap-2">
              <Button type="button" variant="outline" onClick={() => setRenaming(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={renameMutation.isPending || (renaming?.name.trim().length ?? 0) === 0}
              >
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting !== null} onOpenChange={(open) => (open ? null : setDeleting(null))}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the list and every task in it. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (deleting) deleteMutation.mutate(deleting.id);
              }}
            >
              Delete list
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}

function TaskPanel({ list }: { list: TaskList }) {
  const queryClient = useQueryClient();
  const tasksKey = tasksQueryOptions(list.id).queryKey;
  const tasks = useQuery(tasksQueryOptions(list.id));
  const [newTitle, setNewTitle] = useState("");

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: tasksKey }),
      queryClient.invalidateQueries({ queryKey: ["lists"] }),
    ]);
  };

  const addMutation = useMutation({
    mutationFn: createTask,
    onSuccess: async () => {
      setNewTitle("");
      await refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const toggleMutation = useMutation({
    mutationFn: setTaskCompleted,
    // Tick immediately; roll back if the save fails.
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: tasksKey });
      const previous = queryClient.getQueryData(tasksKey);
      queryClient.setQueryData(tasksKey, (current) =>
        current?.map((task) =>
          task.id === input.id ? { ...task, completed: input.completed } : task,
        ),
      );
      return { previous };
    },
    onError: (error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(tasksKey, context.previous);
      toast.error(errorMessage(error));
    },
    onSettled: refresh,
  });

  const renameMutation = useMutation({
    mutationFn: renameTask,
    onSuccess: refresh,
    onError: (error) => toast.error(errorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTask,
    onSuccess: refresh,
    onError: (error) => toast.error(errorMessage(error)),
  });

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newTitle.trim().length === 0) return;
    addMutation.mutate({ listId: list.id, title: newTitle });
  }

  const all = tasks.data ?? [];
  const outstanding = all.filter((task) => !task.completed);
  const completed = all.filter((task) => task.completed);

  const renderTask = (task: Task) => (
    <TaskRow
      key={task.id}
      task={task}
      onToggle={(value) => toggleMutation.mutate({ id: task.id, completed: value })}
      onRename={(title) => renameMutation.mutateAsync({ id: task.id, title })}
      onDelete={() => deleteMutation.mutate(task.id)}
    />
  );

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-soft sm:p-6">
      <Link
        to="/lists"
        search={{}}
        className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-primary md:hidden"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All lists
      </Link>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 className="truncate text-2xl font-bold tracking-tight">{list.name}</h2>
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
          {tasks.isSuccess ? outstanding.length : list.outstanding} to do
        </span>
      </div>

      <form className="mt-5 flex gap-2" onSubmit={handleAdd}>
        <Input
          aria-label="New task"
          placeholder="Add a task"
          maxLength={TASK_TITLE_MAX}
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
        />
        <Button
          type="submit"
          className="shrink-0"
          disabled={addMutation.isPending || newTitle.trim().length === 0}
        >
          <Plus aria-hidden="true" />
          Add task
        </Button>
      </form>

      {tasks.isPending ? (
        <div className="mt-5 space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : tasks.isError ? (
        <div className="mt-5 rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
          These tasks did not load.{" "}
          <button type="button" className="font-semibold underline" onClick={() => tasks.refetch()}>
            Try again
          </button>
        </div>
      ) : all.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          Nothing here yet. Add your first task above.
        </p>
      ) : (
        <>
          <h3 className="mt-6 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Outstanding ({outstanding.length})
          </h3>
          {outstanding.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">All done. Nice work.</p>
          ) : (
            <ul className="mt-2 space-y-2" aria-label="Outstanding tasks">
              {outstanding.map(renderTask)}
            </ul>
          )}

          {completed.length > 0 ? (
            <>
              <h3 className="mt-6 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Completed ({completed.length})
              </h3>
              <ul className="mt-2 space-y-2" aria-label="Completed tasks">
                {completed.map(renderTask)}
              </ul>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}

function TaskRow({
  task,
  onToggle,
  onRename,
  onDelete,
}: {
  task: Task;
  onToggle: (completed: boolean) => void;
  onRename: (title: string) => Promise<unknown>;
  onDelete: () => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft === null || draft.trim().length === 0) return;
    if (draft.trim() === task.title) {
      setDraft(null);
      return;
    }
    setSaving(true);
    try {
      await onRename(draft);
      setDraft(null);
    } catch {
      // The failure is already shown as a message; keep the editor open.
    } finally {
      setSaving(false);
    }
  }

  if (draft !== null) {
    return (
      <li className="rounded-lg border border-primary bg-card p-2">
        <form className="flex gap-2" onSubmit={save}>
          <Input
            aria-label="Task title"
            autoFocus
            maxLength={TASK_TITLE_MAX}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setDraft(null);
            }}
          />
          <Button
            type="submit"
            size="icon"
            className="shrink-0"
            aria-label="Save task"
            disabled={saving || draft.trim().length === 0}
          >
            <Check aria-hidden="true" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="shrink-0"
            aria-label="Cancel editing"
            onClick={() => setDraft(null)}
          >
            <X aria-hidden="true" />
          </Button>
        </form>
      </li>
    );
  }

  return (
    <li
      className={cn(
        "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border px-3 py-2",
        task.completed ? "border-transparent bg-muted" : "bg-card",
      )}
    >
      <Checkbox
        className="size-5 rounded-md"
        checked={task.completed}
        onCheckedChange={(value) => onToggle(value === true)}
        aria-label={task.completed ? `Reopen ${task.title}` : `Complete ${task.title}`}
      />
      <span
        className={cn(
          "min-w-0 break-words text-sm",
          task.completed ? "text-muted-foreground line-through" : "font-medium text-foreground",
        )}
      >
        {task.title}
      </span>
      <span className="flex shrink-0 items-center">
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Edit ${task.title}`}
          onClick={() => setDraft(task.title)}
        >
          <Pencil aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-destructive"
          aria-label={`Delete ${task.title}`}
          onClick={onDelete}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </span>
    </li>
  );
}
