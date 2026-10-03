/**
 * SmartBFT Banking & STPE Performance Benchmark Evaluator
 * Tests 3 distinct scenarios:
 *  1. Normal Traffic (STPE Enabled, 2 req/s)
 *  2. Flooding Without STPE (STPE Disabled, 30 req/s)
 *  3. Flooding With STPE (STPE Enabled, 30 req/s)
 */

const BASE_URL = 'http://localhost:5000/api';

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function setStpe(enabled) {
  const endpoint = enabled ? '/stpe/enable' : '/stpe/disable';
  await fetch(`${BASE_URL}${endpoint}`, { method: 'POST' });
}

async function resetMetrics() {
  await fetch(`${BASE_URL}/stpe/reset`, { method: 'POST' });
}

async function fetchMetrics() {
  const res = await fetch(`${BASE_URL}/stpe/metrics`);
  const data = await res.json();
  return data.metrics;
}

async function runScenario({ name, stpeEnabled, durationSec, ratePerSec, clientId }) {
  console.log(`\n======================================================`);
  console.log(`🚀 Starting ${name}`);
  console.log(`🛡️  STPE Protection: ${stpeEnabled ? 'ENABLED' : 'DISABLED'}`);
  console.log(`⏱️  Duration: ${durationSec}s | Rate: ${ratePerSec} req/sec`);
  console.log(`======================================================`);

  await setStpe(stpeEnabled);
  await resetMetrics();
  await sleep(1000);

  const totalRequests = durationSec * ratePerSec;
  const intervalMs = Math.floor(1000 / ratePerSec);

  let sent = 0;
  let accepted = 0;
  let rejected = 0;
  const latencies = [];

  const startTime = Date.now();

  for (let i = 0; i < totalRequests; i++) {
    const reqStart = Date.now();
    sent++;

    // Fire non-blocking / concurrent transaction
    fetch(`${BASE_URL}/transactions/deposit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accountId: 'ACC1001',
        amount: 1,
        description: `Benchmark ${name} - #${i + 1}`,
      }),
    })
      .then(async (res) => {
        const latency = Date.now() - reqStart;
        latencies.push(latency);
        if (res.ok) {
          accepted++;
        } else {
          rejected++;
        }
      })
      .catch(() => {
        rejected++;
      });

    await sleep(intervalMs);
  }

  // Wait for in-flight transactions to drain
  console.log('⏳ Draining in-flight requests and settling ledger...');
  await sleep(4000);

  const totalDurationSec = (Date.now() - startTime) / 1000;
  const metrics = await fetchMetrics();

  const sortedLatencies = [...latencies].sort((a, b) => a - b);
  const avgLatency = sortedLatencies.length ? Math.round(sortedLatencies.reduce((a, b) => a + b, 0) / sortedLatencies.length) : 0;
  const p95Latency = sortedLatencies.length ? sortedLatencies[Math.floor(sortedLatencies.length * 0.95)] : 0;
  const tps = Number((accepted / totalDurationSec).toFixed(2));

  const result = {
    scenario: name,
    stpeEnabled: stpeEnabled ? 'YES' : 'NO',
    sentRequests: sent,
    acceptedTransactions: accepted,
    rejectedRequests: rejected,
    rejectionRate: `${((rejected / (sent || 1)) * 100).toFixed(1)}%`,
    avgLatencyMs: avgLatency,
    p95LatencyMs: p95Latency,
    measuredTps: tps,
    queuePeak: metrics.queueLength,
  };

  console.log(`✅ ${name} Complete:`, result);
  return result;
}

async function runBenchmark() {
  console.log('🏁 INITIALIZING SMARTBFT & STPE PERFORMANCE BENCHMARK 🏁');

  const results = [];

  // Scenario 1: Normal Traffic
  results.push(await runScenario({
    name: 'Scenario 1: Normal Legitimate Traffic',
    stpeEnabled: true,
    durationSec: 10,
    ratePerSec: 2,
    clientId: 'legitimate-user',
  }));

  await sleep(2000);

  // Scenario 2: Flooding Attack WITHOUT STPE
  results.push(await runScenario({
    name: 'Scenario 2: Flooding Attack (STPE Disabled)',
    stpeEnabled: false,
    durationSec: 10,
    ratePerSec: 20,
    clientId: 'attacker-bot',
  }));

  await sleep(2000);

  // Scenario 3: Flooding Attack WITH STPE
  results.push(await runScenario({
    name: 'Scenario 3: Flooding Attack (STPE Protected)',
    stpeEnabled: true,
    durationSec: 10,
    ratePerSec: 20,
    clientId: 'attacker-bot',
  }));

  // Re-enable STPE at end
  await setStpe(true);

  console.log('\n\n========================================================================================');
  console.log('📊 EXPERIMENTAL EVALUATION RESULTS TABLE (FOR REPORT & VIVA) 📊');
  console.log('========================================================================================');
  console.table(results);
}

runBenchmark().catch(console.error);
