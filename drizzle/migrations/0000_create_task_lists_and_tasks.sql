CREATE TABLE public.task_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX task_lists_user_id_created_at_idx ON public.task_lists (user_id, created_at);

CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id uuid NOT NULL REFERENCES public.task_lists(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 300),
  completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tasks_list_id_created_at_idx ON public.tasks (list_id, created_at);
CREATE INDEX tasks_user_id_idx ON public.tasks (user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_lists, public.tasks TO authenticated;
GRANT ALL ON public.task_lists, public.tasks TO service_role;

ALTER TABLE public.task_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners read their lists" ON public.task_lists FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));
CREATE POLICY "Owners create their lists" ON public.task_lists FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners update their lists" ON public.task_lists FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners delete their lists" ON public.task_lists FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "Owners read their tasks" ON public.tasks FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));
CREATE POLICY "Owners create tasks in their lists" ON public.tasks FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND list_id IN (SELECT id FROM public.task_lists WHERE user_id = (select auth.uid()))
  );
CREATE POLICY "Owners update their tasks" ON public.tasks FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (
    user_id = (select auth.uid())
    AND list_id IN (SELECT id FROM public.task_lists WHERE user_id = (select auth.uid()))
  );
CREATE POLICY "Owners delete their tasks" ON public.tasks FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));