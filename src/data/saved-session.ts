/** Liest aus der gespeicherten Anmeldung, wer angemeldet ist – ohne den Server zu fragen. */
export function accountFromSavedSession(raw: string | null): { id: string; email: string; name: string } | null {
  if (!raw) return null;
  try {
    const session = JSON.parse(raw);
    const user = session?.user;
    if (!session?.refresh_token || typeof user?.id !== 'string' || !user.id) return null;
    const name = user.user_metadata?.display_name;
    return { id: user.id, email: typeof user.email === 'string' ? user.email : '', name: typeof name === 'string' ? name : '' };
  } catch {
    return null;
  }
}
