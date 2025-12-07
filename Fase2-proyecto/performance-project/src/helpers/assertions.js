
import { check } from 'k6';
import { cfg } from '../config.js';

function parseRange(rangeStr) {
  const parts = String(rangeStr).split('-').map((x) => Number(x.trim()));
  if (parts.length !== 2 || parts.some((n) => Number.isNaN(n))) {
    return [200, 499];
  }
  return parts;
}

export function assertStatus(res) {
  const [min, max] = parseRange(cfg.expectedRange);
  return check(res, {
    [`status in ${min}-${max}`]: (r) => r && r.status >= min && r.status <= max,
  });
}
