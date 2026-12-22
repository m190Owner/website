// A dependent floating-point recurrence. Return the final value so the loop is observable.
let value = 0.125,
  loops = 0;
const start = performance.now();
do {
  for (let i = 0; i < 100000; i++) value = 3.94 * value * (1 - value);
  loops += 100000;
} while (performance.now() - start < 1400);
self.postMessage({ speed: loops / (performance.now() - start) / 1000, value });
