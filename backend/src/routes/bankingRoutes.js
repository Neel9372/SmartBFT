import { Router } from 'express';
import {
  getAllAccounts,
  getAccount,
  getBalance,
  createAccount,
  deposit,
  withdraw,
  transfer,
  getAccountHistory,
} from '../controllers/bankingController.js';
import { authenticateToken } from '../controllers/authController.js';

const router = Router();

// Account queries and creation
router.get('/accounts', getAllAccounts);
router.get('/accounts/:id', getAccount);
router.get('/accounts/:id/balance', getBalance);
router.post('/accounts', authenticateToken, createAccount);

// Banking ledger operations
router.post('/transactions/deposit', authenticateToken, deposit);
router.post('/transactions/withdraw', authenticateToken, withdraw);
router.post('/transactions/transfer', authenticateToken, transfer);
router.get('/transactions/:id/history', getAccountHistory);

export default router;
