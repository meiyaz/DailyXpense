// Makes the tables when they are missing. Runs before every web build.
import { readFile } from 'node:fs/promises';
import { connect } from '../server/database.mjs';

if (!process.env.DATABASE_URL) {
  console.log('DATABASE_URL is not set, so no database was prepared.');
} else {
  const sql = connect(process.env.DATABASE_URL, { max: 1 });
  try {
    await sql.unsafe(await readFile(new URL('../database.sql', import.meta.url), 'utf8'));
    console.log('Database is ready.');
  } finally {
    await sql.end();
  }
}
