
import { cfg, students } from '../config.js';
import { postStudent } from '../helpers/http.js';
import { assertStatus } from '../helpers/assertions.js';
import { sleep } from 'k6';

export const options = {
  vus: cfg.vus,
  duration: cfg.duration,
  thresholds: {
    'http_req_duration{scenario:smoke}': [`p(95)<${cfg.thresholds.p95}`],
    'http_req_failed{scenario:smoke}': [`rate<${cfg.thresholds.errors/100}`],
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
  sleep(1);
}
