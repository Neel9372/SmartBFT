import { submitTransaction } from '../fabric/gateway.js';
import { stpe } from '../stpe/stpeEngine.js';

let simulationState = {
  active: false,
  mode: 'IDLE', // 'NORMAL', 'FLOOD', 'IDLE'
  targetRate: 0,
  sentRequests: 0,
  accepted: 0,
  rejected: 0,
  intervalHandle: null,
};

// 1. Start Normal Legitimate Traffic Simulation
export function startNormalSimulation(req, res) {
  if (simulationState.active) {
    stopSimulationInternal();
  }

  const ratePerSec = parseInt(req.body.rate, 10) || 2; // default 2 req/sec
  simulationState = {
    active: true,
    mode: 'NORMAL_TRAFFIC',
    targetRate: ratePerSec,
    sentRequests: 0,
    accepted: 0,
    rejected: 0,
    intervalHandle: null,
  };

  const delayMs = Math.floor(1000 / ratePerSec);

  simulationState.intervalHandle = setInterval(async () => {
    if (!simulationState.active) return;
    simulationState.sentRequests++;

    const clientId = `client-user-${Math.floor(1 + Math.random() * 3)}`;
    const accounts = ['ACC1001', 'ACC1002', 'ACC1003'];
    const from = accounts[Math.floor(Math.random() * accounts.length)];
    let to = accounts[Math.floor(Math.random() * accounts.length)];
    while (to === from) {
      to = accounts[Math.floor(Math.random() * accounts.length)];
    }

    try {
      await stpe.executeProtectedTransaction(clientId, async () => {
        return await submitTransaction('Transfer', from, to, '10', 'Simulated Normal Transfer');
      });
      simulationState.accepted++;
    } catch (err) {
      simulationState.rejected++;
    }
  }, delayMs);

  return res.json({
    success: true,
    message: `Normal traffic simulation started at ${ratePerSec} requests/second`,
    state: getStatusData(),
  });
}

// 2. Start Flooding / Burst Attack Simulation
export function startFloodSimulation(req, res) {
  if (simulationState.active) {
    stopSimulationInternal();
  }

  const ratePerSec = parseInt(req.body.rate, 10) || 25; // default 25 req/sec high-volume flood
  const attackerClientId = req.body.attackerId || 'attacker-botnet-01';

  simulationState = {
    active: true,
    mode: 'ATTACK_FLOOD',
    targetRate: ratePerSec,
    sentRequests: 0,
    accepted: 0,
    rejected: 0,
    intervalHandle: null,
  };

  const delayMs = Math.max(20, Math.floor(1000 / ratePerSec));

  simulationState.intervalHandle = setInterval(async () => {
    if (!simulationState.active) return;
    simulationState.sentRequests++;

    try {
      await stpe.executeProtectedTransaction(attackerClientId, async () => {
        return await submitTransaction('Deposit', 'ACC1001', '1', 'Flooding Spam Deposit');
      });
      simulationState.accepted++;
    } catch (err) {
      simulationState.rejected++;
    }
  }, delayMs);

  return res.json({
    success: true,
    message: `Flooding simulation started at ${ratePerSec} requests/sec from ${attackerClientId}`,
    state: getStatusData(),
  });
}

// 3. Stop Simulation
export function stopSimulation(req, res) {
  stopSimulationInternal();
  return res.json({
    success: true,
    message: 'Traffic simulation stopped',
    state: getStatusData(),
  });
}

function stopSimulationInternal() {
  if (simulationState.intervalHandle) {
    clearInterval(simulationState.intervalHandle);
    simulationState.intervalHandle = null;
  }
  simulationState.active = false;
  simulationState.mode = 'IDLE';
}

// 4. Get Simulation Status
export function getSimulationStatus(req, res) {
  return res.json({
    success: true,
    state: getStatusData(),
  });
}

function getStatusData() {
  return {
    active: simulationState.active,
    mode: simulationState.mode,
    targetRate: simulationState.targetRate,
    sentRequests: simulationState.sentRequests,
    accepted: simulationState.accepted,
    rejected: simulationState.rejected,
  };
}
