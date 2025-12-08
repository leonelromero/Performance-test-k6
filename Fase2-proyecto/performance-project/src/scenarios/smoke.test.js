
import { cfg, students } from '../config.js';
import { check, sleep } from 'k6';
import http from 'k6/http';
import { Trend, Rate, Counter } from 'k6/metrics';
import { assertStatus, assertJsonContentType, assertJsonField } from '../helpers/assertions.js';

// Métricas personalizadas para el escenario smoke
export const smoke_duration = new Trend('smoke_post_duration', true);
export const smoke_failed   = new Rate('smoke_post_failed');
export const smoke_count    = new Counter('smoke_post_count');

export const options = {
  vus: cfg.vus,
  duration: cfg.duration,
  tags: { scenario: 'smoke' }, // etiqueta a nivel de test
  thresholds: {
    // Abortado temprano: queremos feedback rápido en smoke
    'http_req_duration{scenario:smoke}': [
      { threshold: `p(95)<${cfg.thresholds.p95}`, abortOnFail: true, delayAbortEval: '5s' }
    ],
    'http_req_failed{scenario:smoke}': [
      { threshold: `rate<${cfg.thresholds.errors/100}`, abortOnFail: true, delayAbortEval: '5s' }
    ],
    // Métricas propias del smoke
    'smoke_post_duration': [{ threshold: `p(95)<${cfg.thresholds.p95}` }],
    'smoke_post_failed':   [{ threshold: 'rate<0.02' }],
  },
};

// Reintentos cortos para smoke (rápido y con poco ruido)
function smokePost(url, payload, headers = {}, maxRetries = 2, baseSleep = 0.2) {
  let attempt = 0;
  let res;
  while (attempt <= maxRetries) {
    res = http.post(url, JSON.stringify(payload), {
      headers: { 'Content-Type': 'application/json', ...headers },
      timeout: '15s', // smoke: más agresivo
      tags: { scenario: 'smoke' }, // etiqueta también a nivel de request
    });

    // Éxito si no es 5xx
    if (res.status && res.status < 500) return res;

    // Backoff suave + jitter
    const jitter = Math.random() * 0.15;
    const wait = baseSleep * Math.pow(2, attempt) + jitter;
    sleep(wait);
    attempt += 1;
  }
  return res;
}

export default function () {
  // Selección circular del estudiante (consistentemente determinista)
  const i = (__ITER % students.length);
  const s = students[i];

  const url = `${cfg.baseUrl}${cfg.apiPath}`;
  const payload = {
    firstName: s.first,
    lastName: s.last,
    email: s.email,
    gender: s.gender,
    mobileNumber: s.mobile,
  };

  const res = smokePost(url, payload);

  // Métricas personalizadas del smoke
  smoke_count.add(1);
  if (res?.timings?.duration != null) {
    smoke_duration.add(res.timings.duration);
  }
  smoke_failed.add(!res || res.status >= 400);

  // Asserts (status, JSON y campo clave)
  const okStatus = assertStatus(res);
  const okJsonCT = assertJsonContentType(res);
  const okField  = assertJsonField(res, 'id'); // ajusta si tu response usa otro campo (p. ej. studentId)

  // Check adicional: status 2xx/201
  check(res, {
    'status 2xx/201': (r) => r && r.status >= 200 && r.status < 300,
  });

  sleep(1);
}
