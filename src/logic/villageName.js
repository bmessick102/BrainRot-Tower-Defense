// A village's name with its owner in front, for the visit screen's title ("Kim's Farm"), v0.15.7.
// Default village names usually start with the owner ("Kim's Village", defaultVillageName below), so those are shown as they are:
// no "Kim's Kim's Village". The check ignores capitals and takes either apostrophe (' or ’).

/** "Owner's name", unless the name already starts with "Owner's"; with no name, "Owner's village". */
export function ownedVillageName(owner, name) {
  const who = String(owner || '').trim();
  const what = String(name || '').trim();
  if (!who) return what || 'Village';
  if (!what) return `${who}'s village`;
  const lower = what.toLowerCase(), key = who.toLowerCase();
  if (lower.startsWith(`${key}'s`) || lower.startsWith(`${key}’s`)) return what;
  return `${who}'s ${what}`;
}

/**
 * The name a new account's first village is offered (v0.15.8): "<username>'s Village" when it fits in `max`
 * characters (BASE_NAME_MAX, 20), else "Home Village", never a cut word ("BrainrotBoss's Villa" before). Visited, a
 * "Home Village" reads "BrainrotBoss's Home Village" (ownedVillageName).
 */
export function defaultVillageName(username, max = 20) {
  const who = String(username || '').trim();
  const full = `${who}'s Village`;
  return who && full.length <= max ? full : 'Home Village';
}
