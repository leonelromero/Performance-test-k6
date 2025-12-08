

import { check } from 'k6';
import { Trend, Rate } from 'k6/metrics';
import { cfg } from '../config.js';

// Métricas opcionales para trazabilidad en reportes
export const assert_status_duration = new Trend('assert_status_duration', true);
export const assert_status_failed   = new Rate('assert_status_failed');

/**
 * Convierte una cadena de rangos "min-max" separados por coma en una lista de tuplas [min, max].
 * Ejemplo: "200-299,400-499" => [[200,299],[400,499]]
 * Si el formato es inválido, vuelve al rango por defecto [200,499].
 */
function parseRanges(rangeStr) {
  const fallback = [[200, 499]];
  if (!rangeStr || typeof rangeStr !== 'string') return fallback;

  const ranges = rangeStr.split(',').map(s => s.trim()).filter(Boolean);
  const parsed = [];

  for (const r of ranges) {
    const [a, b] = String(r).split('-').map(x => Number(String(x).trim()));
    if (Number.isFinite(a) && Number.isFinite(b) && a <= b) {
      parsed.push([a, b]);
    }
  }
  return parsed.length ? parsed : fallback;
}

/**
 * Verifica que el status esté dentro de uno o más rangos esperados.
 * Usa cfg.expectedRange (p.ej. "200-299,400-499"). Si no existe, usa [200-499].
 */
export function assertStatus(res) {
  const ranges = parseRanges(cfg?.expectedRange);
  const label = ranges.map(([min, max]) => `${min}-${max}`).join(',');

  const ok = check(res, {
    [`status in ${label}`]: (r) => {
      if (!r || !r.status) return false;
      return ranges.some(([min, max]) => r.status >= min && r.status <= max);
    },
  });

  // Métricas opcionales para trazabilidad
  if (res?.timings?.duration != null) {
    assert_status_duration.add(res.timings.duration);
  }
  if (!ok) {
    assert_status_failed.add(1);
  }
  return ok;
}

/**
 * Verifica que el Content-Type sea JSON.
 * Útil para asegurar que el backend responda con el formato esperado.
 */
export function assertJsonContentType(res) {
  return check(res, {
    'content-type: application/json': (r) =>
      !!r && !!r.headers && typeof r.headers['Content-Type'] === 'string' &&
      r.headers['Content-Type'].toLowerCase().includes('application/json'),
  });
}

/**
 * Verifica presencia de un campo clave en el cuerpo JSON (ej. "id" o "status").
 */
export function assertJsonField(res, fieldName = 'id') {
  return check(res, {
    [`json has ${fieldName}`]: (r) => {
      try {
        const body = r.json();
        return body && Object.prototype.hasOwnProperty.call(body, fieldName);
      } catch {
        return false;
      }
    },
  });
}
