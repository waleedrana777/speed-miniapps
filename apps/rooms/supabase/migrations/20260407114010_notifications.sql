-- ─────────────────────────────────────────────────────────────
-- Notifications infrastructure for rooms app
--
-- rm_subscriptions: tracks which users are "subscribed" to a room.
--   A subscription is created the first time a user enters a room.
--
-- rm_notifications: fan-out destination for events targeted at a user.
--   type is a free-form string (e.g., 'user_joined', 'note_added',
--   'invite_received'). payload is jsonb for event-specific data.
--
-- notify_room_join(p_room_id): SECURITY DEFINER RPC that upserts the
--   caller's subscription and fans out a 'user_joined' notification to
--   all OTHER subscribers of that room. Clients cannot insert into
--   rm_notifications directly — all fan-out happens through RPCs, which
--   prevents forged notifications.
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.rm_subscriptions (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  room_id uuid NOT NULL REFERENCES public.rm_items(id) ON DELETE CASCADE,
  ts timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, room_id)
);

CREATE INDEX IF NOT EXISTS rm_subscriptions_room_idx
  ON public.rm_subscriptions (room_id);

CREATE TABLE IF NOT EXISTS public.rm_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  room_id uuid REFERENCES public.rm_items(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  type text NOT NULL,
  payload jsonb,
  read_at timestamptz,
  ts timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS rm_notifications_recipient_ts_idx
  ON public.rm_notifications (recipient_id, ts DESC);

CREATE INDEX IF NOT EXISTS rm_notifications_unread_idx
  ON public.rm_notifications (recipient_id)
  WHERE read_at IS NULL;

-- ── Row Level Security ─────────────────────────────────────

ALTER TABLE public.rm_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rm_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users manage own subscriptions" ON public.rm_subscriptions;
CREATE POLICY "users manage own subscriptions"
  ON public.rm_subscriptions
  FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "recipients read own notifications" ON public.rm_notifications;
CREATE POLICY "recipients read own notifications"
  ON public.rm_notifications
  FOR SELECT
  USING (recipient_id = auth.uid());

DROP POLICY IF EXISTS "recipients update own notifications" ON public.rm_notifications;
CREATE POLICY "recipients update own notifications"
  ON public.rm_notifications
  FOR UPDATE
  USING (recipient_id = auth.uid())
  WITH CHECK (recipient_id = auth.uid());

-- No INSERT policy on rm_notifications. All inserts must go through
-- SECURITY DEFINER functions (e.g., notify_room_join) so the server
-- controls who can send notifications to whom.

-- ── Fan-out RPC ────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.notify_room_join(p_room_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_count integer;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  -- Ensure the caller is subscribed to this room
  INSERT INTO public.rm_subscriptions (user_id, room_id)
  VALUES (v_actor, p_room_id)
  ON CONFLICT (user_id, room_id) DO NOTHING;

  -- Fan out 'user_joined' to every OTHER subscriber
  INSERT INTO public.rm_notifications (recipient_id, room_id, actor_id, type, payload)
  SELECT s.user_id,
         p_room_id,
         v_actor,
         'user_joined',
         jsonb_build_object('actor_id', v_actor, 'room_id', p_room_id)
  FROM public.rm_subscriptions s
  WHERE s.room_id = p_room_id
    AND s.user_id <> v_actor;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.notify_room_join(uuid) TO authenticated;

-- ── Realtime publication ──────────────────────────────────

-- Include rm_notifications in supabase_realtime so clients can stream
-- new inserts filtered by recipient_id. Wrapped in DO block so re-runs
-- are idempotent if already added.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'rm_notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.rm_notifications;
  END IF;
END $$;
