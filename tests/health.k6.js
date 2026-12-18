import { check } from 'k6';
import http from 'k6/http';

export const options = {
  vus: 1,
  iterations: 10,
  thresholds: { checks: ['rate==1'], http_req_failed: ['rate==0'] },
};

export default function () {
  const response = http.get('http://127.0.0.1:3000/api/health');
  check(response, {
    'health memberi HTTP 200 dan status ok': (result) => result.status === 200 && result.json('status') === 'ok',
  });
}
