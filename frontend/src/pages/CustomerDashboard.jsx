import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Send,
  History,
  ShieldCheck,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Clock,
  Key,
} from 'lucide-react';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [selectedAccountId, setSelectedAccountId] = useState(user?.accountId || 'ACC1001');
  const [account, setAccount] = useState(null);
  const [allAccounts, setAllAccounts] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Form states
  const [activeForm, setActiveForm] = useState('deposit'); // 'deposit' | 'withdraw' | 'transfer'
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [transferRecipient, setTransferRecipient] = useState('ACC1002');

  useEffect(() => {
    if (user?.accountId) {
      setSelectedAccountId(user.accountId);
    }
  }, [user]);

  useEffect(() => {
    fetchAccountData();
    fetchAllAccounts();
  }, [selectedAccountId]);

  const fetchAccountData = async () => {
    setLoading(true);
    try {
      const accRes = await api.get(`/accounts/${selectedAccountId}`);
      setAccount(accRes.data.account);

      const histRes = await api.get(`/transactions/${selectedAccountId}/history`);
      setHistory(histRes.data.history || []);
    } catch (err) {
      console.error('Error fetching account:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllAccounts = async () => {
    try {
      const res = await api.get('/accounts');
      setAllAccounts(res.data.accounts || []);
    } catch (err) {
      console.error('Error fetching all accounts:', err);
    }
  };

  const handleTransaction = async (e) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) {
      setFeedback({ type: 'error', message: 'Please enter a valid positive amount' });
      return;
    }

    setActionLoading(true);
    setFeedback(null);

    try {
      let res;
      if (activeForm === 'deposit') {
        res = await api.post('/transactions/deposit', {
          accountId: selectedAccountId,
          amount: Number(amount),
          description: description || 'Deposit Funds',
        });
      } else if (activeForm === 'withdraw') {
        res = await api.post('/transactions/withdraw', {
          accountId: selectedAccountId,
          amount: Number(amount),
          description: description || 'Withdraw Funds',
        });
      } else if (activeForm === 'transfer') {
        res = await api.post('/transactions/transfer', {
          senderId: selectedAccountId,
          receiverId: transferRecipient,
          amount: Number(amount),
          description: description || 'Fund Transfer',
        });
      }

      setFeedback({
        type: 'success',
        message: res.data.message || 'Transaction committed to blockchain ledger!',
        latency: res.data.latency,
      });

      setAmount('');
      setDescription('');
      fetchAccountData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || err.message,
        isBlocked: err.response?.data?.isStpeBlocked,
      });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Top Banner / Account Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800/40 border border-slate-800 p-4 rounded-2xl">
        <div className="flex items-center space-x-3">
          <div className="bg-sky-500/10 p-2.5 rounded-xl border border-sky-500/20 text-sky-400">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Blockchain Banking Portal</h1>
            <p className="text-xs text-slate-400">SmartBFT Consensus Ledger Verified Transactions</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <label className="text-xs font-medium text-slate-400">Active Account:</label>
          <select
            value={selectedAccountId}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-slate-200 text-xs font-medium rounded-xl px-3 py-2 focus:ring-2 focus:ring-sky-500 focus:outline-none"
          >
            {allAccounts
              .filter((acc) => !acc.id?.startsWith('FLOOD-') && !acc.id?.startsWith('NORM-'))
              .map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.id} — {acc.owner} (₹{Number(acc.balance).toLocaleString('en-IN')})
              </option>
            ))}
          </select>
          <button
            onClick={fetchAccountData}
            className="p-2 text-slate-400 hover:text-white bg-slate-900 border border-slate-700 rounded-xl hover:bg-slate-800 transition"
            title="Refresh Account Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Account Balance & Operation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Account Details Card */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-gradient-to-br from-slate-900 via-slate-850 to-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden">
            {/* Background Glow */}
            <div className="absolute -top-12 -right-12 w-40 h-40 bg-sky-500/10 rounded-full blur-2xl pointer-events-none" />

            <div className="flex justify-between items-start mb-6">
              <div>
                <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase">
                  Current Ledger Balance
                </span>
                <div className="text-3xl font-extrabold text-white mt-1">
                  ₹{account ? Number(account.balance).toLocaleString('en-IN', { minimumFractionDigits: 2 }) : '0.00'}
                </div>
              </div>
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">
                {account?.status || 'ACTIVE'}
              </span>
            </div>

            <div className="space-y-3 border-t border-slate-800/80 pt-4 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Account ID</span>
                <span className="font-mono text-slate-200 font-semibold">{account?.id || selectedAccountId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Owner</span>
                <span className="text-slate-200 font-medium">{account?.owner || 'Loading...'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Email</span>
                <span className="text-slate-200">{account?.email || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Ledger Height</span>
                <span className="font-mono text-sky-400">Channel: bankingchannel</span>
              </div>
            </div>
          </div>

          {/* Smart Protection Status Card */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 text-xs text-slate-300 space-y-2">
            <div className="flex items-center space-x-2 text-sky-400 font-semibold">
              <ShieldCheck className="w-4 h-4" />
              <span>SmartBFT Security Guarantee</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              Every deposit, withdrawal, and transfer undergoes SmartBFT consensus among 4 orderer nodes. Invalid transactions and overdraft attempts are rejected cryptographically at the smart contract level.
            </p>
          </div>
        </div>

        {/* Right Column: Transaction Actions Form */}
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
          {/* Action Tabs */}
          <div className="flex bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
            <button
              onClick={() => { setActiveForm('deposit'); setFeedback(null); }}
              className={`flex-1 flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs font-semibold transition ${
                activeForm === 'deposit'
                  ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              <span>Deposit</span>
            </button>
            <button
              onClick={() => { setActiveForm('withdraw'); setFeedback(null); }}
              className={`flex-1 flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs font-semibold transition ${
                activeForm === 'withdraw'
                  ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>Withdraw</span>
            </button>
            <button
              onClick={() => { setActiveForm('transfer'); setFeedback(null); }}
              className={`flex-1 flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs font-semibold transition ${
                activeForm === 'transfer'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Send className="w-4 h-4" />
              <span>Transfer</span>
            </button>
          </div>

          {/* Feedback Banner */}
          {feedback && (
            <div
              className={`p-4 rounded-2xl text-xs flex items-start space-x-3 border ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-red-500/10 border-red-500/30 text-red-300'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
              )}
              <div className="flex-1">
                <p className="font-semibold">{feedback.message}</p>
                {feedback.latency && (
                  <p className="text-[11px] text-emerald-400/80 mt-0.5">
                    Blockchain Consensus Commit Time: <span className="font-mono font-bold">{feedback.latency} ms</span>
                  </p>
                )}
                {feedback.isBlocked && (
                  <p className="text-[11px] text-red-400 mt-0.5 font-medium">
                    Protected by STPE Rate Limiter / Queue Shield.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleTransaction} className="space-y-4">
            {activeForm === 'transfer' && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Recipient Account ID
                </label>
                <select
                  value={transferRecipient}
                  onChange={(e) => setTransferRecipient(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  {allAccounts
                    .filter((acc) => acc.id !== selectedAccountId)
                    .map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.id} — {acc.owner}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Amount (INR / ₹ demo currency)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-2.5 text-slate-400 font-bold">₹</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-8 pr-4 py-2.5 text-sm text-white font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Description / Memo
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Utility bill, Rent, Savings deposit"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={actionLoading}
              className={`w-full py-3 rounded-xl text-xs font-bold text-white shadow-lg transition flex items-center justify-center space-x-2 ${
                actionLoading ? 'opacity-60 cursor-not-allowed' : ''
              } ${
                activeForm === 'deposit'
                  ? 'bg-sky-500 hover:bg-sky-600 shadow-sky-500/20'
                  : activeForm === 'withdraw'
                  ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20'
                  : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20'
              }`}
            >
              {actionLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Submitting to SmartBFT Orderers...</span>
                </>
              ) : (
                <span>Confirm {activeForm.toUpperCase()}</span>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Blockchain Transaction Audit Trail */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <History className="w-5 h-5 text-sky-400" />
            <h2 className="text-base font-bold text-white">Immutable Ledger Audit Trail</h2>
          </div>
          <span className="text-xs text-slate-400">
            {history.length} Record{history.length === 1 ? '' : 's'} on Fabric State
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Transaction ID (TxID)</th>
                <th className="py-3 px-4">Timestamp (UTC)</th>
                <th className="py-3 px-4">Ledger Balance</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4 text-right">Block Mutation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {history.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-8 text-center text-slate-500">
                    No historical mutations found for {selectedAccountId}
                  </td>
                </tr>
              ) : (
                history.map((record, index) => (
                  <tr key={index} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono text-[11px] text-sky-400 flex items-center space-x-1.5">
                      <Key className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span title={record.txId}>{record.txId.substring(0, 16)}...</span>
                    </td>
                    <td className="py-3 px-4 text-slate-400 flex items-center space-x-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      <span>{new Date(record.timestamp).toLocaleString()}</span>
                    </td>
                    <td className="py-3 px-4 font-bold text-white">
                      ₹{record.value ? Number(record.value.balance).toLocaleString('en-IN', { minimumFractionDigits: 2 }) : '0.00'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded text-[10px] font-semibold border border-emerald-500/20">
                        {record.value?.status || 'COMMITTED'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-400">
                      Block #{history.length - index}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
