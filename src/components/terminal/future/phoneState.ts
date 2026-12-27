export const focusDuration = 25 * 60;

export function secondsLeft(until: number, now: number) {
  return Math.min(focusDuration, Math.max(0, Math.ceil((until - now) / 1000)));
}

// The desk texture and the interactive phone share one clock deadline.
// Each view can refresh its countdown without publishing a new snapshot.
export function createPhoneState() {
  let snapshot = { until: 0, photo: false, flashlight: false };
  const listeners = new Set<() => void>();

  function update(change: Partial<typeof snapshot>) {
    snapshot = { ...snapshot, ...change };
    listeners.forEach((notify) => notify());
  }

  return {
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    toggleTimer: () => {
      update({ until: snapshot.until ? 0 : Date.now() + focusDuration * 1000 });
    },
    togglePhoto: () => {
      update({ photo: !snapshot.photo });
    },
    toggleFlashlight: () => {
      update({ flashlight: !snapshot.flashlight });
    },
  };
}

export type PhoneState = ReturnType<typeof createPhoneState>;
