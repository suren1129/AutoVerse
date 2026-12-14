-- 012_storage_vehicle_images.sql
-- Configures the `vehicle-images` Supabase Storage bucket and strict admin-only
-- write/delete policies for catalog and manufacturer photography.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'vehicle-images',
  'vehicle-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can view vehicle images" ON storage.objects;
CREATE POLICY "Public can view vehicle images"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'vehicle-images');

DROP POLICY IF EXISTS "Admins can upload vehicle images" ON storage.objects;
CREATE POLICY "Admins can upload vehicle images"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'vehicle-images'
    AND public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "Admins can update vehicle images" ON storage.objects;
CREATE POLICY "Admins can update vehicle images"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'vehicle-images'
    AND public.is_admin(auth.uid())
  )
  WITH CHECK (
    bucket_id = 'vehicle-images'
    AND public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "Admins can delete vehicle images" ON storage.objects;
CREATE POLICY "Admins can delete vehicle images"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'vehicle-images'
    AND public.is_admin(auth.uid())
  );
