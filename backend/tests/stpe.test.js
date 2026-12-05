import test from 'node:test';
import assert from 'node:assert/strict';
import { stpe } from '../src/stpe/stpeEngine.js';

test.after(() => {
  if (stpe.metricsTimer) {
    clearInterval(stpe.metricsTimer);
  }
});

test('STPE blocks requests exceeding the per-client rate limit', async () => {
  const clientId = `test-client-${Date.now()}`;

  // Simulated callbacks only. No Fabric transactions are submitted.
  const simulateRequest = () =>
    stpe.executeProtectedTransaction(clientId, async () => ({
      simulated: true,
    }));

  const results = await Promise.allSettled(
    Array.from({ length: 6 }, () => simulateRequest())
  );

  const admitted = results.filter(
    (result) => result.status === 'fulfilled'
  ).length;

  const blocked = results.filter(
    (result) =>
      result.status === 'rejected' &&
      result.reason?.statusCode === 429
  ).length;

  assert.equal(admitted, 5, 'Expected five admitted requests');
  assert.equal(blocked, 1, 'Expected one rate-limited request');

  console.log(`Admitted: ${admitted}; rate-limited: ${blocked}`);
});
