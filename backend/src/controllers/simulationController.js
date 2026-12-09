import { submitTransaction } from '../fabric/gateway.js';
import { stpe } from '../stpe/stpeEngine.js';

let normalState = {
  active: false,
  targetRate: 0,
  sentRequests: 0,
  accepted: 0,
  rejected: 0,
  intervalHandle: null,
};

let floodState = {
  active: false,
  targetRate: 0,
  sentRequests: 0,
  accepted: 0,
  rejected: 0,
  intervalHandle: null,
};

// 1. Start Normal Legitimate Traffic Simulation (independent of flood)
export function startNormalSimulation(req, res) {
  if (normalState.active) {
    stopNormalInternal();
  }

  const ratePerSec = parseInt(req.body.rate, 10) || 2; // default 2 req/sec
  normalState = {
    active: true,
    targetRate: ratePerSec,
    sentRequests: 0,
    accepted: 0,
    rejected: 0,
    intervalHandle: null,
  };

  const delayMs = Math.floor(1000 / ratePerSec);

  normalState.intervalHandle = setInterval(async () => {
    if (!normalState.active) return;
    normalState.sentRequests++;

    const clientId = `client-user-${Math.floor(1 + Math.random() * 3)}`;
    const txSeq = normalState.sentRequests;
    const uniqueAccId = `NORM-${Date.now()}-${txSeq}`;

    try {
      await stpe.executeProtectedTransaction(clientId, async () => {
        try {
          return await submitTransaction('CreateAccount', uniqueAccId, `User ${clientId}`, `${clientId}@example.com`, '100');
        } catch (err) {
          // Retry once on transient Fabric endorsement abort (gRPC code 10)
          if (err?.code === 10 || String(err?.message).includes('failed to collect enough transaction endorsements')) {
            await new Promise((r) => setTimeout(r, 150));
            return await submitTransaction('CreateAccount', uniqueAccId, `User ${clientId}`, `${clientId}@example.com`, '100');
          }
          throw err;
        }
      });
      normalState.accepted++;
    } catch (err) {
      normalState.rejected++;
    }
  }, delayMs);

  return res.json({
    success: true,
    message: `Normal traffic simulation started at ${ratePerSec} requests/second`,
    state: getStatusData(),
  });
}

// 2. Start Flooding / Burst Attack Simulation (can run alongside normal traffic)
export function startFloodSimulation(req, res) {
  if (floodState.active) {
    stopFloodInternal();
  }

  const ratePerSec = parseInt(req.body.rate, 10) || 25; // default 25 req/sec high-volume flood
  const attackerClientId = req.body.attackerId || 'attacker-botnet-01';

  floodState = {
    active: true,
    targetRate: ratePerSec,
    sentRequests: 0,
    accepted: 0,
    rejected: 0,
    intervalHandle: null,
  };

  const delayMs = Math.max(10, Math.floor(1000 / ratePerSec));

  floodState.intervalHandle = setInterval(async () => {
    if (!floodState.active) return;
    floodState.sentRequests++;

    const txSeq = floodState.sentRequests;
    const spamAccId = `FLOOD-${Date.now()}-${txSeq}`;

    try {
      await stpe.executeProtectedTransaction(attackerClientId, async () => {
        return await submitTransaction('CreateAccount', spamAccId, 'Spam Bot', 'bot@flood.local', '1');
      });
      floodState.accepted++;
    } catch (err) {
      floodState.rejected++;
    }
  }, delayMs);

  return res.json({
    success: true,
    message: `Flooding simulation started at ${ratePerSec} requests/sec from ${attackerClientId}`,
    state: getStatusData(),
  });
}

// 3. Stop Simulation ('normal' | 'flood' | 'all')
export function stopSimulation(req, res) {
  const mode = req.body?.mode || 'all';
  if (mode === 'normal') {
    stopNormalInternal();
  } else if (mode === 'flood') {
    stopFloodInternal();
  } else {
    stopNormalInternal();
    stopFloodInternal();
  }

  return res.json({
    success: true,
    message: `Traffic simulation stopped (${mode})`,
    state: getStatusData(),
  });
}

function stopNormalInternal() {
  if (normalState.intervalHandle) {
    clearInterval(normalState.intervalHandle);
    normalState.intervalHandle = null;
  }
  normalState.active = false;
}

function stopFloodInternal() {
  if (floodState.intervalHandle) {
    clearInterval(floodState.intervalHandle);
    floodState.intervalHandle = null;
  }
  floodState.active = false;
}

// 4. Get Simulation Status
export function getSimulationStatus(req, res) {
  return res.json({
    success: true,
    state: getStatusData(),
  });
}

function getStatusData() {
  const bothActive = normalState.active && floodState.active;
  const mode = bothActive
    ? 'NORMAL + ATTACK_FLOOD'
    : normalState.active
    ? 'NORMAL_TRAFFIC'
    : floodState.active
    ? 'ATTACK_FLOOD'
    : 'IDLE';

  return {
    active: normalState.active || floodState.active,
    mode,
    targetRate: (normalState.active ? normalState.targetRate : 0) + (floodState.active ? floodState.targetRate : 0),
    sentRequests: normalState.sentRequests + floodState.sentRequests,
    accepted: normalState.accepted + floodState.accepted,
    rejected: normalState.rejected + floodState.rejected,
    normal: {
      active: normalState.active,
      targetRate: normalState.targetRate,
      sentRequests: normalState.sentRequests,
      accepted: normalState.accepted,
      rejected: normalState.rejected,
    },
    flood: {
      active: floodState.active,
      targetRate: floodState.targetRate,
      sentRequests: floodState.sentRequests,
      accepted: floodState.accepted,
      rejected: floodState.rejected,
    },
  };
}
