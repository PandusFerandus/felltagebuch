import { describe, expect, it } from '@jest/globals';

import { authMessage } from '../auth-messages';

describe('authMessage – zu schwaches Passwort', () => {
  it('nennt die fehlenden Zeichenarten', () => {
    const msg = authMessage({
      code: 'weak_password',
      message:
        'Password should contain at least one character of each: abcdefghijklmnopqrstuvwxyz, ABCDEFGHIJKLMNOPQRSTUVWXYZ, 0123456789',
    });
    expect(msg).toBe('Das Passwort ist zu schwach. Es braucht mindestens 8 Zeichen mit Kleinbuchstaben, Großbuchstaben und einer Zahl.');
  });

  it('nennt Sonderzeichen, wenn der Server sie verlangt', () => {
    const msg = authMessage({
      code: 'weak_password',
      message:
        'Password should contain at least one character of each: abcdefghijklmnopqrstuvwxyz, ABCDEFGHIJKLMNOPQRSTUVWXYZ, 0123456789, !@#$%^&*()_+-=[]{};\':"|<>?,./`~',
    });
    expect(msg).toContain('und einem Sonderzeichen');
  });

  it('erkennt Passwörter aus Datenlecks', () => {
    expect(authMessage({ code: 'weak_password', message: 'Password is known to be weak and easy to guess (pwned)' })).toContain('Datenlecks');
  });

  it('fällt sonst auf einen allgemeinen Hinweis zurück', () => {
    expect(authMessage({ code: 'weak_password', message: 'Password should be at least 8 characters.' })).toContain('mindestens 8 Zeichen');
  });
});
