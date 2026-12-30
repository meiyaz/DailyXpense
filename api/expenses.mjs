import { personOf, Problem, readBody, route } from '../server/route.mjs';

const MAX_AT_ONCE = 500;

const text = (value, name, max) => {
  const clean = String(value ?? '').trim();
  if (!clean || clean.length > max) throw new Problem(400, `${name} is missing or too long.`);
  return clean;
};
const time = (value) => {
  const date = new Date(value);
  if (value == null || Number.isNaN(date.getTime())) throw new Problem(400, 'A date is not valid.');
  return date;
};
const FIELDS = {
  // Never refused: one odd entry must not stop a phone from sending the others
  description: (value) => String(value ?? '').trim().slice(0, 500),
  amount: (value) => {
    if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) >= 1e12) throw new Problem(400, 'An amount is not valid.');
    return value;
  },
  date: time,
  category: (value) => String(value ?? '').trim().slice(0, 100) || 'Other',
  type: (value) => (value === 'income' ? 'income' : 'expense'),
  deleted: Boolean,
};

// Everything that is not deleted, or with ?since= everything saved after that moment, deleted ones too
export const GET = route(async (request, sql) => {
  const { id } = await personOf(request, sql);
  const since = new URL(request.url, 'http://localhost').searchParams.get('since');
  // A few seconds back, so an entry saved at this very moment is not skipped next time
  const [{ until }] = await sql`select now() - interval '10 seconds' as until`;
  const expenses = await sql`
    select id, description, amount::float8 as amount, date, category, type, deleted, created_at, updated_at from expenses
    where user_id = ${id} and ${since ? sql`saved_at > ${time(since)}` : sql`not deleted`} order by date desc`;
  return { expenses, until };
});

// Adds entries, or replaces the ones that are older than what was sent
export const POST = route(async (request, sql) => {
  const { id: userId } = await personOf(request, sql);
  const { expenses } = await readBody(request);
  if (!Array.isArray(expenses) || expenses.length > MAX_AT_ONCE) throw new Problem(400, `Send up to ${MAX_AT_ONCE} entries at once.`);
  const rows = new Map(expenses.map((entry) => {
    const id = text(entry?.id, 'The id', 100);
    const row = { user_id: userId, id, created_at: time(entry.created_at), updated_at: time(entry.updated_at) };
    for (const [name, read] of Object.entries(FIELDS)) row[name] = read(entry[name]);
    return [id, row];
  }));
  if (rows.size) {
    await sql`
      insert into expenses ${sql([...rows.values()])}
      on conflict (user_id, id) do update set description = excluded.description, amount = excluded.amount, date = excluded.date,
        category = excluded.category, type = excluded.type, deleted = excluded.deleted, updated_at = excluded.updated_at, saved_at = now()
      where excluded.updated_at >= expenses.updated_at`;
  }
  return { saved: rows.size };
});

// { id, changes }, { rename: { from, to } } or { clear: true }
export const PATCH = route(async (request, sql) => {
  const { id: userId } = await personOf(request, sql);
  const body = await readBody(request);
  const stamp = sql`updated_at = now(), saved_at = now()`;
  if (body.clear === true) {
    const { count } = await sql`update expenses set deleted = true, ${stamp} where user_id = ${userId} and not deleted`;
    return { changed: count };
  }
  if (body.rename) {
    const from = FIELDS.category(body.rename.from);
    const to = FIELDS.category(body.rename.to);
    const { count } = await sql`update expenses set category = ${to}, ${stamp} where user_id = ${userId} and category = ${from}`;
    return { changed: count };
  }
  const changes = {};
  for (const [name, read] of Object.entries(FIELDS)) if (body.changes?.[name] !== undefined) changes[name] = read(body.changes[name]);
  if (!Object.keys(changes).length) throw new Problem(400, 'Nothing to change.');
  const { count } = await sql`update expenses set ${sql(changes)}, ${stamp} where user_id = ${userId} and id = ${text(body.id, 'The id', 100)}`;
  if (!count) throw new Problem(404, 'This entry does not exist any more.');
  return { changed: count };
});
