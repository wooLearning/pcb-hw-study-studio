export const dbFromRatio = (ratio) => 20 * Math.log10(Math.max(Number.EPSILON, ratio));
export const ratioFromDb = (db) => 10 ** (db / 20);
export const rcStep = (time, tau, initial = 0, final = 1) => final + (initial - final) * Math.exp(-time / tau);
export const reflectionCoefficient = (load, z0) => load === Infinity ? 1 : (load - z0) / (load + z0);
export function aliasFrequency(input, sample) {
  const folded = ((input + sample / 2) % sample + sample) % sample - sample / 2;
  return Math.abs(folded);
}
export function capacitorImpedance({ frequency, capacitance, esr, esl }) {
  const omega = 2 * Math.PI * frequency;
  const reactance = omega * esl - 1 / (omega * capacitance);
  return Math.hypot(esr, reactance);
}
