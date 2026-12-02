-- Run after storing the same random CRON_SECRET in Supabase Vault under
-- the name komal_cron_secret and Vercel Production as CRON_SECRET.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

select cron.unschedule(jobid)
from cron.job
where jobname = 'komal-call-reminders';

select cron.schedule(
  'komal-call-reminders',
  '* * * * *',
  $job$
    select net.http_get(
      url := 'https://komal-eosin.vercel.app/api/cron/reminders',
      headers := jsonb_build_object(
        'Authorization',
        'Bearer ' || (
          select decrypted_secret
          from vault.decrypted_secrets
          where name = 'komal_cron_secret'
        )
      ),
      timeout_milliseconds := 10000
    );
  $job$
);
