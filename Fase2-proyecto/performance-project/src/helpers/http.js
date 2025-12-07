
import http from 'k6/http';

export function postStudent(url, payload) {
  const headers = { 'Content-Type': 'application/json' };
  return http.post(url, JSON.stringify(payload), { headers, tags: { name: 'create_student' } });
}
