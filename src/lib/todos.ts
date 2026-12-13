import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { LIST_NAME_MAX, TASK_TITLE_MAX, cleanText } from "@/lib/text";

export type TaskList = { id: string; name: string; outstanding: number };
export type Task = { id: string; title: string; completed: boolean };

function requireListName(value: string): string {
  const name = cleanText(value, LIST_NAME_MAX);
  if (!name) throw new Error(`List names need 1 to ${LIST_NAME_MAX} characters.`);
  return name;
}

function requireTaskTitle(value: string): string {
  const title = cleanText(value, TASK_TITLE_MAX);
  if (!title) throw new Error(`Tasks need 1 to ${TASK_TITLE_MAX} characters.`);
  return title;
}

export const listsQueryOptions = () =>
  queryOptions({
    queryKey: ["lists"],
    queryFn: async (): Promise<TaskList[]> => {
      // The embedded count only includes tasks that are still open.
      const { data, error } = await supabase
        .from("task_lists")
        .select("id, name, tasks(count)")
        .eq("tasks.completed", false)
        .order("created_at", { ascending: true });
      if (error) throw new Error(error.message);
      return data.map((row) => ({
        id: row.id,
        name: row.name,
        outstanding: row.tasks[0]?.count ?? 0,
      }));
    },
  });

export const tasksQueryOptions = (listId: string) =>
  queryOptions({
    queryKey: ["tasks", listId],
    queryFn: async (): Promise<Task[]> => {
      const { data, error } = await supabase
        .from("tasks")
        .select("id, title, completed")
        .eq("list_id", listId)
        .order("created_at", { ascending: true })
        .limit(1000);
      if (error) throw new Error(error.message);
      return data;
    },
  });

export const profileQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["profile", userId],
    queryFn: async (): Promise<{ displayName: string }> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return { displayName: data?.display_name ?? "" };
    },
  });

// Ownership is enforced by the database: user_id defaults to the signed-in user and
// every policy compares it with that user, so these calls never send a user id.

export async function createList(name: string): Promise<string> {
  const { data, error } = await supabase
    .from("task_lists")
    .insert({ name: requireListName(name) })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id;
}

export async function renameList(input: { id: string; name: string }): Promise<void> {
  const { error } = await supabase
    .from("task_lists")
    .update({ name: requireListName(input.name) })
    .eq("id", input.id);
  if (error) throw new Error(error.message);
}

export async function deleteList(id: string): Promise<void> {
  const { error } = await supabase.from("task_lists").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function createTask(input: { listId: string; title: string }): Promise<void> {
  const { error } = await supabase
    .from("tasks")
    .insert({ list_id: input.listId, title: requireTaskTitle(input.title) });
  if (error) throw new Error(error.message);
}

export async function renameTask(input: { id: string; title: string }): Promise<void> {
  const { error } = await supabase
    .from("tasks")
    .update({ title: requireTaskTitle(input.title) })
    .eq("id", input.id);
  if (error) throw new Error(error.message);
}

export async function setTaskCompleted(input: { id: string; completed: boolean }): Promise<void> {
  const { error } = await supabase
    .from("tasks")
    .update({
      completed: input.completed,
      completed_at: input.completed ? new Date().toISOString() : null,
    })
    .eq("id", input.id);
  if (error) throw new Error(error.message);
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
