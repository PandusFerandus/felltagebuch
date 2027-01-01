// Tests für die Datenbank-Regeln. Brauchen eine laufende PostgreSQL-Datenbank (DATABASE_URL).
module.exports = {
  preset: 'jest-expo',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/supabase/tests/**/*.test.ts'],
  // Nacheinander: Alle Dateien legen auf demselben Datenbank-Server dieselben Rollen an.
  maxWorkers: 1,
};
