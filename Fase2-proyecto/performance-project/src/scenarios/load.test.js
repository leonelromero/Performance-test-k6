import { cfg, students } from '../config.js';
import { postStudent } from '../helpers/http.js';
import { check, sleep } from 'k6';
import { Trend, Rate, Counter } from 'k6/metrics';

export const reqDuration = new Trend('student_post_duration', true); // true = agrega p(95), etc.
export const reqFailed   = new Rate('student_post_failed');
export const reqCount    = new Counter('student_post_count');

export const options = {
  scenarios: {
    load: {
      executor: 'ramping-vus',
      startVUs: 1,
      stages: [
        { duration: cfg.rampUp, target: 50 },
        { duration: '10m', target: 50 },
        { duration: '2m',  target: 100 },
        { duration: '10m', target: 100 },
        { duration: '1m',  target: 0 },
      ],
      tags: { scenario: 'load' },
    },
  },
  thresholds: {
    'http_req_duration{scenario:load}': [`p(95)<${cfg.thresholds.p95}`],
    'http_req_failed{scenario:load}': [`rate<${cfg.thresholds.errors/100}`],
    'student_post_duration': [`p(95)<${cfg.thresholds.p95}`],    // métrica propia
    'student_post_failed': ['rate<0.02'],                        // métrica propia (2% máx)
  },
};

export default function () {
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

  const res = postStudent(url, payload);
  reqCount.add(1);
  reqDuration.add(res.timings.duration);
  reqFailed.add(res.status >= 400);

  // Validaciones más explícitas
  const ok = check(res, {
    'status 2xx/201': (r) => r.status >= 200 && r.status < 300,
    'content-type json': (r) => (r.headers['Content-Type'] || '').includes('application/json'),
    'body tiene id': (r) => {
      try {
        const js = r.json();
        return js && js.id;
      } catch (_) { return false; }
    },
  });

  // Si falla la validación, marca error en métrica
  if (!ok) {
    reqFailed.add(1);
  }

  sleep(0.8);
}
