import express, { Router } from 'express';
import { createRequireAdminMiddleware } from '../middleware/requireAdmin.js';
import { createRateLimiter } from '../middleware/rateLimiter.js';
import { createAdminController } from '../controllers/adminController.js';

export function createAdminRouter({
  supabaseClientOverride = null,
  emailSender = undefined,
  rateLimitOptions = undefined,
} = {}) {
  const router = Router();
  const requireAdmin = createRequireAdminMiddleware({ supabaseClientOverride });
  const controller = createAdminController({ emailSender });

  const adminReadLimiter = createRateLimiter(
    rateLimitOptions || { windowMs: 60_000, maxRequests: 120 }
  );
  const adminMutationLimiter = createRateLimiter(
    rateLimitOptions || { windowMs: 60_000, maxRequests: 40 }
  );
  const adminEmailLimiter = createRateLimiter(
    rateLimitOptions || { windowMs: 60_000, maxRequests: 10 }
  );

  router.use(requireAdmin);

  router.get('/me', adminReadLimiter, controller.getMe);
  router.get('/dashboard', adminReadLimiter, controller.getDashboard);
  router.get('/settings', adminReadLimiter, controller.getSettingsStatus);

  // Vehicle CMS
  router.get('/vehicles', adminReadLimiter, controller.listVehicles);
  router.post('/vehicles/import-catalog', adminMutationLimiter, controller.importCatalogVehicles);
  router.get('/vehicles/:id', adminReadLimiter, controller.getVehicleById);
  router.post('/vehicles', adminMutationLimiter, controller.createVehicle);
  router.patch('/vehicles/:id', adminMutationLimiter, controller.updateVehicle);
  router.delete('/vehicles/:id', adminMutationLimiter, controller.deleteVehicle);

  // Manufacturers
  router.get('/manufacturers', adminReadLimiter, controller.listManufacturers);
  router.post('/manufacturers', adminMutationLimiter, controller.createManufacturer);
  router.patch('/manufacturers/:id', adminMutationLimiter, controller.updateManufacturer);
  router.delete('/manufacturers/:id', adminMutationLimiter, controller.deleteManufacturer);

  // Supabase Storage vehicle/manufacturer image & audio uploads
  router.post(
    '/uploads/vehicle-image',
    adminMutationLimiter,
    express.raw({
      type: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
      limit: '5mb',
    }),
    controller.uploadImage
  );
  router.delete('/uploads/vehicle-image', adminMutationLimiter, controller.deleteImage);

  router.post(
    '/uploads/vehicle-audio',
    adminMutationLimiter,
    express.raw({
      type: [
        'audio/mpeg',
        'audio/mp3',
        'audio/wav',
        'audio/wave',
        'audio/x-wav',
        'audio/ogg',
        'audio/webm',
        'audio/mp4',
        'audio/x-m4a',
        'audio/aac',
      ],
      limit: '10mb',
    }),
    controller.uploadAudio
  );
  router.delete('/uploads/vehicle-audio', adminMutationLimiter, controller.deleteAudio);

  // Users
  router.get('/users', adminReadLimiter, controller.listUsers);
  router.patch('/users/:id/status', adminMutationLimiter, controller.updateUserStatus);
  router.delete('/users/:id', adminMutationLimiter, controller.deleteUser);

  // Emails & History
  router.get('/emails/config', adminReadLimiter, controller.getEmailConfig);
  router.post('/emails/preview', adminReadLimiter, controller.previewEmail);
  router.post('/emails/send', adminEmailLimiter, controller.sendEmail);
  router.get('/emails/history', adminReadLimiter, controller.listEmailHistory);

  // Audit Activity Logs
  router.get('/activity', adminReadLimiter, controller.listActivityLogs);

  return router;
}
