import { evaluateTransaction, submitTransaction } from '../fabric/gateway.js';
import { stpe } from '../stpe/stpeEngine.js';

const DISPLAY_ACCOUNT_OVERRIDES = {
  ACC1001: { owner: 'Krish', email: 'krish@example.com' },
  ACC1002: { owner: 'Neel', email: 'neel@example.com' },
  ACC1003: { owner: 'Naushad', email: 'naushad@example.com' },
};

function applyDisplayOverrides(account) {
  if (!account || !account.id) return account;
  const override = DISPLAY_ACCOUNT_OVERRIDES[account.id];
  return override ? { ...account, ...override } : account;
}

// 1. Get All Accounts from Ledger
export async function getAllAccounts(req, res) {
  try {
    const accounts = await evaluateTransaction('GetAllAccounts');
    const normalized = (accounts || []).map(applyDisplayOverrides);
    return res.json({ success: true, accounts: normalized });
  } catch (err) {
    console.error('Error in getAllAccounts:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
}

// 2. Get Single Account by ID
export async function getAccount(req, res) {
  try {
    const { id } = req.params;
    const account = await evaluateTransaction('GetAccount', id);
    if (!account) {
      return res.status(404).json({ success: false, error: `Account ${id} not found` });
    }
    return res.json({ success: true, account: applyDisplayOverrides(account) });
  } catch (err) {
    console.error(`Error in getAccount (${req.params.id}):`, err);
    return res.status(500).json({ success: false, error: err.message });
  }
}

// 3. Get Account Balance
export async function getBalance(req, res) {
  try {
    const { id } = req.params;
    const balance = await evaluateTransaction('GetBalance', id);
    return res.json({ success: true, accountId: id, balance });
  } catch (err) {
    console.error(`Error in getBalance (${req.params.id}):`, err);
    return res.status(500).json({ success: false, error: err.message });
  }
}

// 4. Create New Account (Protected by STPE)
export async function createAccount(req, res) {
  const { id, owner, email, initialBalance } = req.body;
  if (!id || !owner || initialBalance === undefined) {
    return res.status(400).json({ success: false, error: 'Account ID, owner name, and initial balance are required' });
  }

  const clientId = req.user?.id || req.ip || 'anonymous-client';

  try {
    const result = await stpe.executeProtectedTransaction(clientId, async () => {
      return await submitTransaction('CreateAccount', id, owner, email || '', String(initialBalance));
    });

    return res.status(201).json({
      success: true,
      message: `Account ${id} created successfully on blockchain`,
      account: result.data,
      latency: result.latency,
    });
  } catch (err) {
    const statusCode = err.statusCode || (err.isStpeBlocked ? 429 : 500);
    return res.status(statusCode).json({
      success: false,
      error: err.message,
      isStpeBlocked: Boolean(err.isStpeBlocked),
    });
  }
}

// 5. Deposit Funds (Protected by STPE)
export async function deposit(req, res) {
  const { accountId, amount, description } = req.body;
  if (!accountId || !amount || Number(amount) <= 0) {
    return res.status(400).json({ success: false, error: 'Valid account ID and positive amount required' });
  }

  const clientId = req.user?.id || req.ip || 'anonymous-client';

  try {
    const result = await stpe.executeProtectedTransaction(clientId, async () => {
      return await submitTransaction('Deposit', accountId, String(amount), description || 'Deposit');
    });

    return res.json({
      success: true,
      message: `Deposit of ₹${amount} to ${accountId} successful`,
      account: applyDisplayOverrides(result.data),
      latency: result.latency,
    });
  } catch (err) {
    const statusCode = err.statusCode || (err.isStpeBlocked ? 429 : 500);
    return res.status(statusCode).json({
      success: false,
      error: err.message,
      isStpeBlocked: Boolean(err.isStpeBlocked),
    });
  }
}

// 6. Withdraw Funds (Protected by STPE)
export async function withdraw(req, res) {
  const { accountId, amount, description } = req.body;
  if (!accountId || !amount || Number(amount) <= 0) {
    return res.status(400).json({ success: false, error: 'Valid account ID and positive amount required' });
  }

  const clientId = req.user?.id || req.ip || 'anonymous-client';

  try {
    const result = await stpe.executeProtectedTransaction(clientId, async () => {
      return await submitTransaction('Withdraw', accountId, String(amount), description || 'Withdrawal');
    });

    return res.json({
      success: true,
      message: `Withdrawal of ₹${amount} from ${accountId} successful`,
      account: applyDisplayOverrides(result.data),
      latency: result.latency,
    });
  } catch (err) {
    const statusCode = err.statusCode || (err.isStpeBlocked ? 429 : 500);
    return res.status(statusCode).json({
      success: false,
      error: err.message,
      isStpeBlocked: Boolean(err.isStpeBlocked),
    });
  }
}

// 7. Transfer Funds (Protected by STPE)
export async function transfer(req, res) {
  const { senderId, receiverId, amount, description } = req.body;
  if (!senderId || !receiverId || !amount || Number(amount) <= 0) {
    return res.status(400).json({ success: false, error: 'Sender ID, Receiver ID, and positive amount are required' });
  }

  const clientId = req.user?.id || req.ip || 'anonymous-client';

  try {
    const result = await stpe.executeProtectedTransaction(clientId, async () => {
      return await submitTransaction('Transfer', senderId, receiverId, String(amount), description || 'Fund Transfer');
    });

    return res.json({
      success: true,
      message: `Transfer of ₹${amount} from ${senderId} to ${receiverId} successful`,
      senderAccount: applyDisplayOverrides(result.data),
      latency: result.latency,
    });
  } catch (err) {
    const statusCode = err.statusCode || (err.isStpeBlocked ? 429 : 500);
    return res.status(statusCode).json({
      success: false,
      error: err.message,
      isStpeBlocked: Boolean(err.isStpeBlocked),
    });
  }
}

// 8. Get Account Audit History
export async function getAccountHistory(req, res) {
  try {
    const { id } = req.params;
    const history = await evaluateTransaction('GetAccountHistory', id);
    return res.json({ success: true, accountId: id, history: history || [] });
  } catch (err) {
    console.error(`Error in getAccountHistory (${req.params.id}):`, err);
    return res.status(500).json({ success: false, error: err.message });
  }
}
