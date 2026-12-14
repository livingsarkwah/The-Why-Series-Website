ALTER TABLE public.newsletter_subscribers
  ADD COLUMN IF NOT EXISTS confirmation_token uuid NOT NULL DEFAULT pg_catalog.gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS confirmed_at timestamptz;

CREATE UNIQUE INDEX IF NOT EXISTS newsletter_subscribers_confirmation_token_key
  ON public.newsletter_subscribers (confirmation_token);

UPDATE public.newsletter_subscribers
SET confirmed_at = subscribed_at
WHERE confirmed_at IS NULL
  AND unsubscribed_at IS NULL;

CREATE TABLE IF NOT EXISTS public.newsletter_publication_deliveries (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  publication_id uuid NOT NULL REFERENCES public.publications(id) ON DELETE CASCADE,
  subscriber_email text NOT NULL REFERENCES public.newsletter_subscribers(email) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'sent', 'failed', 'skipped')),
  attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  resend_email_id text,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  sent_at timestamptz,
  UNIQUE (publication_id, subscriber_email)
);

CREATE INDEX IF NOT EXISTS newsletter_publication_deliveries_retry_idx
  ON public.newsletter_publication_deliveries (publication_id, status, created_at);

ALTER TABLE public.newsletter_publication_deliveries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.newsletter_publication_deliveries FROM anon, public;
GRANT SELECT, INSERT, UPDATE ON public.newsletter_publication_deliveries TO authenticated;

DROP POLICY IF EXISTS "Editors manage newsletter publication deliveries"
  ON public.newsletter_publication_deliveries;
CREATE POLICY "Editors manage newsletter publication deliveries"
  ON public.newsletter_publication_deliveries
  FOR ALL
  TO authenticated
  USING (public.is_editor())
  WITH CHECK (public.is_editor());

CREATE OR REPLACE FUNCTION public.request_newsletter_confirmation(p_email text)
RETURNS TABLE(status text, token uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  normalized_email text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_email, '')));
  issued_token uuid;
  subscriber_token uuid;
  subscriber_confirmed_at timestamptz;
  subscriber_unsubscribed_at timestamptz;
BEGIN
  IF pg_catalog.length(normalized_email) > 254
    OR normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  THEN
    RETURN QUERY SELECT 'invalid'::text, NULL::uuid;
    RETURN;
  END IF;

  INSERT INTO public.newsletter_subscribers (email)
  VALUES (normalized_email)
  ON CONFLICT (email) DO NOTHING
  RETURNING confirmation_token INTO issued_token;

  IF FOUND THEN
    RETURN QUERY SELECT 'pending'::text, issued_token;
    RETURN;
  END IF;

  SELECT subscriber.confirmation_token, subscriber.confirmed_at, subscriber.unsubscribed_at
  INTO subscriber_token, subscriber_confirmed_at, subscriber_unsubscribed_at
  FROM public.newsletter_subscribers AS subscriber
  WHERE subscriber.email = normalized_email
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT 'unavailable'::text, NULL::uuid;
    RETURN;
  END IF;

  IF subscriber_unsubscribed_at IS NOT NULL THEN
    UPDATE public.newsletter_subscribers AS subscriber
    SET subscribed_at = pg_catalog.now(),
        unsubscribed_at = NULL,
        confirmed_at = NULL,
        unsubscribe_token = pg_catalog.gen_random_uuid(),
        confirmation_token = pg_catalog.gen_random_uuid()
    WHERE subscriber.email = normalized_email
    RETURNING subscriber.confirmation_token INTO issued_token;

    RETURN QUERY SELECT 'pending'::text, issued_token;
    RETURN;
  END IF;

  IF subscriber_confirmed_at IS NOT NULL THEN
    RETURN QUERY SELECT 'already-subscribed'::text, NULL::uuid;
    RETURN;
  END IF;

  RETURN QUERY SELECT 'pending'::text, subscriber_token;
END;
$$;

CREATE OR REPLACE FUNCTION public.confirm_newsletter_subscription(p_token uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.newsletter_subscribers AS subscriber
  SET confirmed_at = coalesce(subscriber.confirmed_at, pg_catalog.now())
  WHERE subscriber.confirmation_token = p_token
    AND subscriber.unsubscribed_at IS NULL;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.request_newsletter_confirmation(text) FROM public;
GRANT EXECUTE ON FUNCTION public.request_newsletter_confirmation(text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.confirm_newsletter_subscription(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.confirm_newsletter_subscription(uuid) TO anon, authenticated;
