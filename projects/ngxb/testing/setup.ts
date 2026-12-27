import 'bootstrap/dist/css/bootstrap.css';
import { parkMouse } from './dom';

// A busy WebKit sometimes draws nothing for seconds, and Vitest waits for one only. This file runs
// again for each file with tests, in the same page.
const { waitFor } = vi;
if (waitFor.name !== 'waitLonger') {
  vi.waitFor = function waitLonger(check, options) {
    const given = typeof options === 'number' ? { timeout: options } : options;
    return waitFor(check, { timeout: 10_000, ...given });
  };
}

beforeEach(parkMouse);
