import { personOf, Problem, readBody, route } from '../server/route.mjs';

const NAMES = ['currency', 'locale', 'name', 'avatar', 'budget', 'notifications_enabled', 'reminder_time', 'app_lock_enabled', 'security_pin',
  'biometrics_enabled', 'theme', 'accent_color', 'categories', 'max_amount', 'is_premium', 'automatic_cloud_sync'];
const MAX_SIZE = 2_000_000; // the profile photo is part of it

export const GET = route(async (request, sql) => {
  const { id } = await personOf(request, sql);
  const [row] = await sql`select data from settings where user_id = ${id}`;
  return { settings: row?.data ?? null };
});

export const PUT = route(async (request, sql) => {
  const { id } = await personOf(request, sql);
  const { settings } = await readBody(request);
  const data = Object.fromEntries(NAMES.filter((name) => settings?.[name] !== undefined).map((name) => [name, settings[name]]));
  if (JSON.stringify(data).length > MAX_SIZE) throw new Problem(413, 'The settings are too large. Choose a smaller photo.');
  await sql`insert into settings (user_id, data) values (${id}, ${sql.json(data)}) on conflict (user_id) do update set data = excluded.data, updated_at = now()`;
  return { saved: true };
});
