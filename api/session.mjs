// Sign in with a 6-digit code. Neon makes, sends and checks the code. The session is our own.
import { closeSession, hash, openSession, personOf, Problem, readBody, route } from '../server/route.mjs';

const CODES_PER_EMAIL = 5;
const CODES_PER_ADDRESS = 30;

const readEmail = (value) => {
  const email = String(value ?? '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Problem(400, 'Enter a valid email address.');
  return email;
};

const MESSAGES = {
  INVALID_OTP: 'This code is not right. Check the newest email.',
  OTP_EXPIRED: 'This code is too old. Send a new one.',
  TOO_MANY_ATTEMPTS: 'Too many wrong codes. Send a new one.',
};

async function neon(request, path, body) {
  const base = process.env.NEON_AUTH_BASE_URL?.replace(/\/$/, '');
  if (!base) throw new Problem(503, 'Sign in is not connected yet.');
  const host = request.headers.get('host');
  const response = await fetch(`${base}${path}`, {
    method: 'POST',
    // Neon only answers sites on its list of trusted domains
    headers: { 'content-type': 'application/json', origin: `${host.startsWith('localhost') ? 'http' : 'https'}://${host}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const result = await response.json().catch(() => null);
  if (response.ok) return result;
  if (response.status === 429) throw new Problem(429, 'Too many tries. Wait a few minutes and try again.');
  if (MESSAGES[result?.code]) throw new Problem(400, MESSAGES[result.code]);
  throw new Error(`Neon answered ${response.status} ${result?.code ?? ''} to ${path}`);
}

// Who am I?
export const GET = route(async (request, sql) => ({ user: await personOf(request, sql) }));

// Send a code
export const POST = route(async (request, sql) => {
  const email = readEmail((await readBody(request)).email);
  const address = hash(request.headers.get('x-real-ip') ?? 'unknown');
  await sql`delete from code_requests where created_at < now() - interval '1 hour'`;
  const [{ forEmail, forAddress }] = await sql`
    select count(*) filter (where email = ${email})::int as "forEmail", count(*) filter (where address_hash = ${address})::int as "forAddress" from code_requests`;
  if (forEmail >= CODES_PER_EMAIL || forAddress >= CODES_PER_ADDRESS) throw new Problem(429, 'Too many codes were sent. Try again in an hour.');
  await sql`insert into code_requests (email, address_hash) values (${email}, ${address})`;
  await neon(request, '/email-otp/send-verification-otp', { email, type: 'sign-in' });
  return { sent: true };
});

// Check the code and sign in
export const PUT = route(async (request, sql) => {
  const body = await readBody(request);
  const email = readEmail(body.email);
  if (!/^\d{6}$/.test(String(body.code ?? ''))) throw new Problem(400, 'Enter the 6-digit code from the email.');
  const { user } = await neon(request, '/sign-in/email-otp', { email, otp: String(body.code) });
  const [person] = await sql`
    insert into users (id, email) values (${user.id}, ${email})
    on conflict (email) do update set email = excluded.email returning id, email`;
  return { token: await openSession(sql, person.id), user: person };
});

export const DELETE = route(async (request, sql) => {
  await closeSession(sql, request);
  return { done: true };
});
