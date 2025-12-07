
    import { SharedArray } from 'k6/data';

    function readJson(path) {
      try { return JSON.parse(open(path)); } catch (_) { return {}; }
    }
    const cfgFile = readJson('../k6.config.json');

    export const cfg = {
      baseUrl: __ENV.BASE_URL || cfgFile.BASE_URL,
      apiPath: __ENV.API_PATH || cfgFile.API_PATH,
      vus: Number(__ENV.VU || cfgFile.VU || 5),
      duration: __ENV.DURATION || cfgFile.DURATION || '60s',
      rampUp: __ENV.RAMP_UP || cfgFile.RAMP_UP || '30s',
      scenario: __ENV.SCENARIO || cfgFile.SCENARIO || 'smoke',
      thresholds: {
        p95: Number(__ENV.THRESH_P95_MS || cfgFile.THRESH_P95_MS || 300),
        errors: Number(__ENV.THRESH_ERRORS || cfgFile.THRESH_ERRORS || 1),
      },
      expectedRange: __ENV.EXPECT_RANGE || cfgFile.EXPECT_RANGE || '200-499',
    };

    export const students = new SharedArray('students', () => {
      try {
        const text = open('../data/students.csv');
        return text.split('').slice(1).filter(Boolean).map((l) => {
          const [first,last,email,gender,mobile] = l.split(',');
          return { first, last, email, gender, mobile };
        });
      } catch (e) {
        return Array.from({ length: 100 }, (_, i) => ({
          first: `Nombre${i}`,
          last: `Apellido${i}`,
          email: `user${i}@mail.test`,
          gender: i % 2 ? 'Male' : 'Female',
          mobile: `3${String(100000000 + i).slice(0,9)}`,
        }));
      }
    });
