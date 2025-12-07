
import { cfg, students } from '../config.js';
import { postStudent } from '../helpers/http.js';
import { assertStatus } from '../helpers/assertions.js';
import { sleep } from 'k6';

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
  assertStatus(res);
  sleep(0.8);
}
