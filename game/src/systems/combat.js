// Cálculo de dano puro (independente de efeitos visuais).
export function mitigate(raw, def) { return raw * 60 / (60 + Math.max(0, def)); }

export function computeDamage({ power, mult = 1, def = 0, crit = 0, critDmg = 1.5, forceCrit = false, bonus = 1, rng = Math.random }) {
  const variance = 0.92 + rng() * 0.16;
  let raw = Math.max(0, power) * mult * variance * bonus;
  const isCrit = forceCrit || rng() < crit;
  if (isCrit) raw *= critDmg;
  return { dmg: Math.max(1, Math.round(mitigate(raw, def))), crit: isCrit };
}
