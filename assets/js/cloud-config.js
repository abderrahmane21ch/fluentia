/* ==========================================================================
   Fluentia: cloud database settings (Supabase)

   Leave both values empty and the site runs fully in the browser
   (localStorage), exactly as before. Fill them in to save students'
   accounts, progress and bookings in your Supabase project.

   Where to find them: Supabase dashboard > Project Settings > API Keys.
   - url: the Project URL, e.g. 'https://abcdefghijklmnop.supabase.co'
   - key: the *publishable* key ('sb_publishable_...') or the legacy
          'anon' public key ('eyJ...').

   Both are designed to be public and are safe to commit: access is
   controlled by the Row Level Security rules in supabase/schema.sql.
   NEVER put the secret / service_role key here.
   ========================================================================== */
window.FL = window.FL || {};

FL.cloudConfig = {
  url: '',
  key: ''
};
