// Motion values are presentation time in milliseconds.
// Preference may be "system", "reduced" or "full".
const workshopMotion = {
  preference: 'system',
  dialogRevealMs: 120,
  gateExitMs: 250,
  freezeFrostInMs: 350,
  freezeThawMs: 480,
  hammerSwingMs: 420,
  hammerImpactMs: 260,
  sandTransferMs: 600,
  restartRewindMs: 550,
  restartStepMs: 100,
  restartMaxMs: 1400,
};

// Gameplay values use whole seconds. Tool values are starting design defaults.
const workshopGameplay = {
  startingTimeSeconds: 40,
  dragAxisThresholdCells: 0.08,
  edgeExitOnRelease: true,
  freezePauseSeconds: 5,
  sandBonusSeconds: 10,
  sandReuseDelayMs: 600, // duplicate-tap guard, independent of motion preference
};

function motionDurationMs(durationMs) {
  const reduce = workshopMotion.preference === 'reduced' ||
    (workshopMotion.preference === 'system' && globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  return reduce ? 0 : durationMs;
}
