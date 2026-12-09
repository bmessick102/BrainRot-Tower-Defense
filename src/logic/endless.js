import { CONFIG } from '../config.js';

export const emptyEndless = () => ({ start: 0, checkpoint: 0, best: 0 });
export function endlessHealth(n, start, linear) {
  if (!start || n <= start) return linear;
  const anchor = 1 + CONFIG.rules.waveRamp.hpPerWave * (start - 1);
  // Keep extreme imported wave numbers finite when the stage and pack multipliers are applied.
  return Math.min(1e200, anchor * CONFIG.rules.endless.hpGrowth ** (n - start));
}
export function rewardRate(state, n) {
  return state.finaleBeaten && n <= state.endless.best ? CONFIG.rules.endless.repeatPay : 1;
}
export function repeatBitcoin(wave, amount) {
  if (!wave || !(wave.rewardRate < 1)) return amount;
  const total = (wave.bitcoinRemainder || 0) + amount * wave.rewardRate;
  wave.bitcoinRemainder = total % 1;
  return Math.floor(total);
}
export function recordLateClear(state, wave) {
  if (wave.special === 'finale' && !state.finaleBeaten) {
    state.finaleBeaten = true;
    state.endless = { start: wave.number, checkpoint: wave.number, best: wave.number };
    return true;
  }
  if (state.finaleBeaten) {
    const e = state.endless;
    e.best = Math.max(e.best, wave.number);
    if ((wave.number - e.start) % CONFIG.rules.endless.checkpointEvery === 0) e.checkpoint = wave.number;
  }
  return false;
}
export function validEndless(save) {
  const e = save.endless;
  if (typeof save.finaleBeaten !== 'boolean' || !e || ![e.start, e.checkpoint, e.best].every(Number.isSafeInteger)) return false;
  if (!save.finaleBeaten) return e.start === 0 && e.best === 0 && e.checkpoint === 0;
  const every = CONFIG.rules.endless.checkpointEvery;
  return e.start >= CONFIG.rules.finale.wave && e.checkpoint >= e.start && (e.checkpoint - e.start) % every === 0
    && e.checkpoint <= save.wavesCleared && save.wavesCleared <= e.best && e.best < e.checkpoint + every;
}
