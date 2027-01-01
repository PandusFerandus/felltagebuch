/** Prüft das Lebenszeichen (GitHub Action "Server wachhalten") an einer echten PostgreSQL-Datenbank. */
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Client } from 'pg';

const ADMIN_URL = process.env.DATABASE_URL;
const DB = `ft_leben_${process.pid}`;
const sql = (file: string) => readFileSync(join(__dirname, '..', file), 'utf8');
const d = ADMIN_URL ? describe : describe.skip;

d('Lebenszeichen', () => {
  let admin: Client;
  let db: Client;

  beforeAll(async () => {
    admin = new Client({ connectionString: ADMIN_URL });
    await admin.connect();
    await admin.query(`drop database if exists ${DB}`);
    await admin.query(`create database ${DB}`);
    const url = new URL(ADMIN_URL!);
    url.pathname = `/${DB}`;
    db = new Client({ connectionString: url.toString() });
    await db.connect();
    await db.query(sql('tests/auth-mock.sql'));
    await db.query(sql('migrations/20270101000000_lebenszeichen.sql'));
  });

  afterAll(async () => {
    await db?.end();
    await admin?.query(`drop database if exists ${DB}`);
    await admin?.end();
  });

  it('schreibt ohne Anmeldung den Zeitpunkt und behält immer nur eine Zeile', async () => {
    await db.query('set role anon');
    const first = (await db.query('select public.lebenszeichen_senden() as t')).rows[0].t as Date;
    const second = (await db.query('select public.lebenszeichen_senden() as t')).rows[0].t as Date;
    await db.query('reset role');
    expect(second.getTime()).toBeGreaterThanOrEqual(first.getTime());
    const { rows } = await db.query('select zuletzt from public.lebenszeichen');
    expect(rows).toEqual([{ zuletzt: second }]);
  });

  it('gibt keinen direkten Zugriff auf die Tabelle', async () => {
    await db.query('set role anon');
    await expect(db.query('select * from public.lebenszeichen')).rejects.toThrow(/permission denied/);
    await expect(db.query('delete from public.lebenszeichen')).rejects.toThrow(/permission denied/);
    await db.query('reset role');
  });
});
