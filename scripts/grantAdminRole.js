import dotenv from 'dotenv';
import { resolve } from 'node:path';
import { createClient } from '@supabase/supabase-js';

dotenv.config({ path: resolve(process.cwd(), 'server/.env'), quiet: true });
dotenv.config({ path: resolve(process.cwd(), '.env'), quiet: true });

function parseArgs(argv) {
  const args = { email: '', revoke: false };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--email' && argv[i + 1]) {
      args.email = argv[i + 1].trim().toLowerCase();
      i += 1;
    } else if (token.startsWith('--email=')) {
      args.email = token.slice('--email='.length).trim().toLowerCase();
    } else if (token === '--revoke') {
      args.revoke = true;
    }
  }
  return args;
}

async function main() {
  const { email, revoke } = parseArgs(process.argv.slice(2));

  if (!email || !email.includes('@')) {
    console.error(
      'Usage: npm run admin:grant -- --email user@example.com [--revoke]'
    );
    process.exit(1);
  }

  const url = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceRoleKey) {
    console.error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in server/.env.'
    );
    process.exit(1);
  }

  const admin = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Paginate auth.admin.listUsers cleanly to locate exact account by email
  let targetUser = null;
  let page = 1;
  while (!targetUser) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 100,
    });
    if (error) {
      throw new Error(`Failed to list users: ${error.message}`);
    }
    const users = data?.users ?? [];
    targetUser =
      users.find((u) => String(u.email || '').toLowerCase() === email) || null;
    if (users.length < 100) break;
    page += 1;
  }

  if (!targetUser) {
    console.error(`No registered Supabase Auth user found with email: ${email}`);
    process.exit(1);
  }

  const nextAppMetadata = { ...(targetUser.app_metadata || {}) };
  if (revoke) {
    delete nextAppMetadata.role;
  } else {
    nextAppMetadata.role = 'admin';
  }

  const { error: authUpdateErr } = await admin.auth.admin.updateUserById(
    targetUser.id,
    { app_metadata: nextAppMetadata }
  );

  if (authUpdateErr) {
    throw new Error(`Failed to update auth app_metadata: ${authUpdateErr.message}`);
  }

  // Synchronize with dedicated public.admin_roles table (if migration 010 has been applied)
  let adminRolesSynced = false;
  const { error: roleErr } = await admin
    .from('admin_roles')
    .upsert(
      {
        user_id: targetUser.id,
        role: 'admin',
        is_active: !revoke,
        notes: revoke
          ? 'Revoked via trusted CLI'
          : 'Granted via trusted CLI (grantAdminRole.js)',
      },
      { onConflict: 'user_id' }
    );

  if (!roleErr) {
    adminRolesSynced = true;
  } else {
    console.warn(
      `[Notice] public.admin_roles sync skipped (${roleErr.message}). Apply migration 010_admin_roles_and_cms.sql if not yet executed.`
    );
  }

  // Record audit entry if migration 011 exists
  await admin
    .from('admin_audit_logs')
    .insert({
      actor_user_id: null,
      actor_email: 'trusted-cli',
      action: revoke ? 'admin.role_revoked' : 'admin.role_granted',
      entity_type: 'user',
      entity_id: targetUser.id,
      entity_label: targetUser.email,
      metadata: {
        role: revoke ? 'customer' : 'admin',
        adminRolesSynced,
      },
    })
    .then(() => {})
    .catch(() => {});

  console.log(
    JSON.stringify(
      {
        status: 'ok',
        userId: targetUser.id,
        email: targetUser.email,
        role: revoke ? 'customer' : 'admin',
        adminRolesSynced,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error('[admin:grant error]', err.message);
  process.exit(1);
});
