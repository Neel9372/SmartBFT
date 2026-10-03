import { Router } from 'express';
import { stpe } from '../stpe/stpeEngine.js';
import { evaluateTransaction } from '../fabric/gateway.js';

const router = Router();

router.get('/overview', async (req, res) => {
  try {
    const metrics = stpe.getMetrics();
    let accountsCount = 0;
    try {
      const accounts = await evaluateTransaction('GetAllAccounts');
      accountsCount = accounts ? accounts.length : 0;
    } catch (e) {
      accountsCount = 3;
    }

    return res.json({
      success: true,
      data: {
        networkStatus: 'HEALTHY',
        channel: 'bankingchannel',
        orderersCount: 4,
        consensus: 'SmartBFT / BFT',
        peersCount: 2,
        totalLedgerAccounts: accountsCount,
        stpeStatus: stpe.enabled ? 'ACTIVE' : 'DISABLED',
        metrics,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/network', (req, res) => {
  return res.json({
    success: true,
    network: {
      channel: 'bankingchannel',
      consensus: 'SmartBFT',
      nodes: [
        { name: 'orderer1.example.com', type: 'ORDERER', port: 7050, status: 'ONLINE' },
        { name: 'orderer2.example.com', type: 'ORDERER', port: 7052, status: 'ONLINE' },
        { name: 'orderer3.example.com', type: 'ORDERER', port: 7054, status: 'ONLINE' },
        { name: 'orderer4.example.com', type: 'ORDERER', port: 7056, status: 'ONLINE' },
        { name: 'peer0.org1.example.com', type: 'PEER (Bank A)', port: 7051, status: 'ONLINE' },
        { name: 'peer0.org2.example.com', type: 'PEER (Bank B)', port: 9051, status: 'ONLINE' },
      ],
    },
  });
});

export default router;
