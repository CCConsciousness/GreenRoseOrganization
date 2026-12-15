// GRO-Core local preferences. No network, identity, or implicit persistence.
export const KEY = 'gro.preferences.v1';
export const defaults = Object.freeze({motion:'system'});
export function normalize(value) {
  return {motion: ['system','reduced'].includes(value?.motion) ? value.motion : defaults.motion};
}
export function preferences(storage) {
  let state = {...defaults}, consent = false, storageError = null;
  try {
    const raw = JSON.parse(storage.getItem(KEY));
    if (raw?.version === 1 && raw.consent === true) {
      state = normalize(raw.preferences); consent = true;
    }
  } catch { storageError = 'read-failed'; }
  const snapshot = () => ({consent, preferences:{...state}, storageError});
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
      try { storage.removeItem(KEY); storageError = null; }
      catch { storageError = 'reset-failed'; }
      return snapshot();
    }
  };
  function persist() {
    try { storage.setItem(KEY, JSON.stringify({version:1,consent:true,preferences:state})); storageError = null; }
    catch { consent = false; storageError = 'save-failed'; }
  }
}
