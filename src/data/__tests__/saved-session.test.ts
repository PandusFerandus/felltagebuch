import { describe, expect, it } from '@jest/globals';

import { accountFromSavedSession } from '../saved-session';

const session = {
  access_token: 'a',
  refresh_token: 'r',
  expires_at: 1, // längst abgelaufen
  user: { id: 'u1', email: 'anna@beispiel.de', user_metadata: { display_name: 'Anna' } },
};

describe('gespeicherte Anmeldung', () => {
  it('bleibt gültig, auch wenn der kurzlebige Zugang abgelaufen ist', () => {
    expect(accountFromSavedSession(JSON.stringify(session))).toEqual({ id: 'u1', email: 'anna@beispiel.de', name: 'Anna' });
  });

  it('kommt ohne Name und E-Mail zurecht', () => {
    expect(accountFromSavedSession(JSON.stringify({ refresh_token: 'r', user: { id: 'u1' } }))).toEqual({ id: 'u1', email: '', name: '' });
  });

  it('gilt nicht ohne oder mit unbrauchbaren Daten', () => {
    for (const raw of [null, '', 'kaputt', 'null', '{}', JSON.stringify({ ...session, refresh_token: '' }), JSON.stringify({ ...session, user: null })]) {
      expect(accountFromSavedSession(raw)).toBeNull();
    }
  });
});
