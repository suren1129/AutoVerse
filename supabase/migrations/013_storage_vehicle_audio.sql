-- 013_storage_vehicle_audio.sql
-- Configures the `vehicle-audio` Supabase Storage bucket and strict admin-only
-- write/delete policies for per-vehicle Sound Studio recordings.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'vehicle-audio',
  'vehicle-audio',
  true,
  10485760,
  ARRAY[
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/wave',
    'audio/x-wav',
    'audio/ogg',
    'audio/webm',
    'audio/mp4',
    'audio/x-m4a',
    'audio/aac'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can play vehicle audio" ON storage.objects;
CREATE POLICY "Public can play vehicle audio"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'vehicle-audio');

DROP POLICY IF EXISTS "Admins can upload vehicle audio" ON storage.objects;
CREATE POLICY "Admins can upload vehicle audio"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'vehicle-audio'
    AND public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "Admins can update vehicle audio" ON storage.objects;
CREATE POLICY "Admins can update vehicle audio"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'vehicle-audio'
    AND public.is_admin(auth.uid())
  )
  WITH CHECK (
    bucket_id = 'vehicle-audio'
    AND public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "Admins can delete vehicle audio" ON storage.objects;
CREATE POLICY "Admins can delete vehicle audio"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'vehicle-audio'
    AND public.is_admin(auth.uid())
  );
