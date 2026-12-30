import { createHash, randomBytes } from 'node:crypto';
import { connect } from './database.mjs';

const SESSION_DAYS = 90;

let connection;
export function database() {
  if (!process.env.DATABASE_URL) throw new Problem(503, 'No database is connected yet.');
  connection ??= connect(process.env.DATABASE_URL, { max: 3, idle_timeout: 20 });
  return connection;
}

// An answer the person may see, with its HTTP status
export class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const answer = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export const route = (work) => async (request) => {
  try {
    return answer(await work(request, database()));
  } catch (error) {
    if (error instanceof Problem) return answer({ message: error.message }, error.status);
    console.error(error);
    return answer({ message: 'Something went wrong on our side. Try again in a minute.' }, 500);
  }
};

export async function readBody(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') throw new Problem(400, 'The request was empty.');
  return body;
}

export const hash = (value) => createHash('sha256').update(value).digest('hex');

const tokenOf = (request) => request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];

export async function openSession(sql, userId) {
  const token = randomBytes(32).toString('base64url');
  await sql`delete from sessions where expires_at < now()`;
  await sql`insert into sessions (token_hash, user_id, expires_at) values (${hash(token)}, ${userId}, now() + ${`${SESSION_DAYS} days`}::interval)`;
  return token;
}

export async function closeSession(sql, request) {
  const token = tokenOf(request);
  if (token) await sql`delete from sessions where token_hash = ${hash(token)}`;
}

export async function personOf(request, sql) {
  const token = tokenOf(request);
  const [person] = token
    ? await sql`select u.id, u.email, s.expires_at < now() + ${`${SESSION_DAYS - 1} days`}::interval as stale
        from sessions s join users u on u.id = s.user_id where s.token_hash = ${hash(token)} and s.expires_at > now()`
    : [];
  if (!person) throw new Problem(401, 'Please sign in again.');
  // Using the app keeps you signed in
  if (person.stale) await sql`update sessions set expires_at = now() + ${`${SESSION_DAYS} days`}::interval where token_hash = ${hash(token)}`;
  return { id: person.id, email: person.email };
}
