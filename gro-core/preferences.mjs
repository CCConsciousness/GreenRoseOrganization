// GRO-Core local preferences. No network, identity, or implicit persistence.
export const KEY = 'gro.preferences.v1';
export const defaults = Object.freeze({motion:'system'});
export function normalize(value) {
  return {motion: ['system','reduced'].includes(value?.motion) ? value.motion : defaults.motion};
}
export function preferences(storage) {
  let state = {...defaults}, consent = false;
  try {
    const raw = JSON.parse(storage.getItem(KEY));
    if (raw?.version === 1 && raw.consent === true) {
      state = normalize(raw.preferences); consent = true;
    }
  } catch {}
  const snapshot = () => ({consent, preferences:{...state}});
  return {
    snapshot,
    set(value) {
      state = normalize({...state,...value});
      if (consent) persist();
      return snapshot();
    },
    optIn() { consent = true; persist(); return snapshot(); },
    reset() {
      consent = false; state = {...defaults};
      storage.removeItem(KEY);
      return snapshot();
    }
  };
  function persist() {
    try { storage.setItem(KEY, JSON.stringify({version:1,consent:true,preferences:state})); }
    catch { consent = false; }
  }
}
