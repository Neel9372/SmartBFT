async function runTests() {
  const BASE_URL = 'http://localhost:5000/api';

  console.log('--- 1. Health Check ---');
  let res = await fetch(`${BASE_URL}/health`);
  console.log(await res.json());

  console.log('\n--- 2. Get All Accounts ---');
  res = await fetch(`${BASE_URL}/accounts`);
  console.log(await res.json());

  console.log('\n--- 3. STPE Status ---');
  res = await fetch(`${BASE_URL}/stpe/status`);
  console.log(await res.json());

  console.log('\n--- 4. Deposit $100 to ACC1001 via STPE ---');
  res = await fetch(`${BASE_URL}/transactions/deposit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      accountId: 'ACC1001',
      amount: 100,
      description: 'Test STPE Deposit',
    }),
  });
  console.log(await res.json());

  console.log('\n--- 5. Verify Balance of ACC1001 ---');
  res = await fetch(`${BASE_URL}/accounts/ACC1001/balance`);
  console.log(await res.json());

  console.log('\n--- 6. STPE Live Metrics ---');
  res = await fetch(`${BASE_URL}/stpe/metrics`);
  console.log(await res.json());

  console.log('\n--- 7. Security Logs ---');
  res = await fetch(`${BASE_URL}/stpe/logs?limit=5`);
  console.log(await res.json());
}

runTests().catch(console.error);
