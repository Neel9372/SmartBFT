import React, { useState, useEffect } from 'react';
import api from '../api/client';
import {
  Zap,
  ShieldCheck,
  ShieldAlert,
  Play,
  Square,
  RotateCcw,
  Flame,
  Activity,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
} from 'lucide-react';

export default function AttackSimulator({ stpeStatus, onToggleStpe }) {
  const [simulationState, setSimulationState] = useState({
    active: false,
    mode: 'IDLE',
    targetRate: 0,
    sentRequests: 0,
    accepted: 0,
    rejected: 0,
    normal: { active: false, targetRate: 0, sentRequests: 0, accepted: 0, rejected: 0 },
    flood: { active: false, targetRate: 0, sentRequests: 0, accepted: 0, rejected: 0 },
  });

  const [metrics, setMetrics] = useState(null);
  const [floodRate, setFloodRate] = useState(25);
  const [normalRate, setNormalRate] = useState(2);
  const [loadingAction, setLoadingAction] = useState(false);

  useEffect(() => {
    fetchSimulationStatus();
    fetchMetrics();

    const interval = setInterval(() => {
      fetchSimulationStatus();
      fetchMetrics();
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const fetchSimulationStatus = async () => {
    try {
      const res = await api.get('/simulation/status');
      if (res.data.success) {
        setSimulationState(res.data.state);
      }
    } catch (err) {
      console.error('Error fetching simulation status:', err);
    }
  };

  const fetchMetrics = async () => {
    try {
      const res = await api.get('/stpe/metrics');
      if (res.data.success) {
        setMetrics(res.data.metrics);
      }
    } catch (err) {
      console.error('Error fetching metrics:', err);
    }
  };

  const handleStartNormal = async () => {
    setLoadingAction(true);
    try {
      await api.post('/simulation/start-normal', { rate: normalRate });
      fetchSimulationStatus();
    } catch (err) {
      console.error('Error starting normal simulation:', err);
    } finally {
      setLoadingAction(false);
    }
  };

  const handleStartFlood = async () => {
    setLoadingAction(true);
    try {
      await api.post('/simulation/start-flood', { rate: floodRate, attackerId: 'attacker-bot-01' });
      fetchSimulationStatus();
    } catch (err) {
      console.error('Error starting flood simulation:', err);
    } finally {
      setLoadingAction(false);
    }
  };

  const handleStop = async (mode = 'all') => {
    setLoadingAction(true);
    try {
      await api.post('/simulation/stop', { mode });
      fetchSimulationStatus();
    } catch (err) {
      console.error('Error stopping simulation:', err);
    } finally {
      setLoadingAction(false);
    }
  };

  const handleReset = async () => {
    try {
      await api.post('/stpe/reset');
      fetchMetrics();
      fetchSimulationStatus();
    } catch (err) {
      console.error('Error resetting:', err);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Simulator Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800/40 border border-slate-800 p-4 rounded-2xl">
        <div className="flex items-center space-x-3">
          <div className="bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/20 text-rose-400">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Controlled Attack & Flooding Simulator</h1>
            <p className="text-xs text-slate-400">Evaluate SmartBFT Consensus Resilience & STPE Middleware Protection</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={onToggleStpe}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 border shadow-lg ${
              stpeStatus
                ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-400/40 shadow-emerald-500/20'
                : 'bg-amber-500 hover:bg-amber-600 text-slate-950 border-amber-400/40 shadow-amber-500/20'
            }`}
          >
            {stpeStatus ? <ShieldCheck className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
            <span>{stpeStatus ? 'STPE ENABLED' : 'STPE DISABLED'}</span>
          </button>
          <button
            onClick={handleReset}
            className="p-2.5 text-slate-400 hover:text-white bg-slate-900 border border-slate-700 rounded-xl hover:bg-slate-800 transition"
            title="Reset Simulation & Telemetry Metrics"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Live Simulation Status Monitor */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <span
              className={`w-3.5 h-3.5 rounded-full ${
                simulationState.active ? 'bg-emerald-400 animate-ping' : 'bg-slate-600'
              }`}
            />
            <div>
              <div className="text-sm font-bold text-white flex items-center space-x-2">
                <span>Simulation Status:</span>
                <span
                  className={`font-mono ${
                    simulationState.mode.includes('ATTACK_FLOOD')
                      ? 'text-rose-400'
                      : simulationState.mode === 'NORMAL_TRAFFIC'
                      ? 'text-sky-400'
                      : 'text-slate-400'
                  }`}
                >
                  {simulationState.mode}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Target Rate: <span className="font-bold text-white font-mono">{simulationState.targetRate} req/s</span>
              </p>
            </div>
          </div>

          {simulationState.active && (
            <button
              onClick={() => handleStop('all')}
              disabled={loadingAction}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-rose-600/20 transition flex items-center space-x-1.5"
            >
              <Square className="w-4 h-4 fill-current" />
              <span>STOP ALL</span>
            </button>
          )}
        </div>

        {/* Live Counters */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
            <span className="text-[11px] font-semibold text-slate-400 uppercase">Requests Generated</span>
            <div className="text-2xl font-black text-white mt-1 font-mono">{simulationState.sentRequests}</div>
          </div>
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
            <span className="text-[11px] font-semibold text-slate-400 uppercase">Accepted Transactions</span>
            <div className="text-2xl font-black text-emerald-400 mt-1 font-mono">{simulationState.accepted}</div>
          </div>
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
            <span className="text-[11px] font-semibold text-slate-400 uppercase">Rejected / Blocked</span>
            <div className="text-2xl font-black text-rose-400 mt-1 font-mono">{simulationState.rejected}</div>
          </div>
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
            <span className="text-[11px] font-semibold text-slate-400 uppercase">Current Avg Latency</span>
            <div className="text-2xl font-black text-indigo-400 mt-1 font-mono">
              {metrics?.averageLatencyMs || 0} ms
            </div>
          </div>
        </div>
      </div>

      {/* Attack Scenario Execution Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Scenario 1: Normal Traffic Generator */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center space-x-3">
            <div className="bg-sky-500/10 p-2.5 rounded-xl border border-sky-500/20 text-sky-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Scenario 1: Legitimate Traffic</h2>
              <p className="text-xs text-slate-400">Simulates normal customer banking transfers</p>
            </div>
          </div>

          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 space-y-2 text-xs text-slate-300">
            <div className="flex justify-between font-semibold">
              <span>Traffic Rate</span>
              <span className="text-sky-400 font-mono">{normalRate} req/sec</span>
            </div>
            <input
              type="range"
              min="1"
              max="5"
              step="1"
              value={normalRate}
              onChange={(e) => setNormalRate(Number(e.target.value))}
              className="w-full accent-sky-500"
            />
            <p className="text-[11px] text-slate-500 pt-1">
              Legitimate user rate within STPE limits (can run simultaneously with Flood Attack).
            </p>
            <div className="flex items-center justify-between pt-1 text-[11px] font-mono">
              <span className="text-emerald-400">Accepted: {simulationState.normal?.accepted || 0}</span>
              <span className="text-rose-400">Rejected: {simulationState.normal?.rejected || 0}</span>
            </div>
          </div>

          {simulationState.normal?.active ? (
            <button
              onClick={() => handleStop('normal')}
              disabled={loadingAction}
              className="w-full py-3 rounded-xl text-xs font-bold text-white shadow-lg transition flex items-center justify-center space-x-2 bg-rose-600 hover:bg-rose-700 shadow-rose-600/20"
            >
              <Square className="w-4 h-4 fill-current" />
              <span>Stop Normal Traffic</span>
            </button>
          ) : (
            <button
              onClick={handleStartNormal}
              disabled={loadingAction}
              className="w-full py-3 rounded-xl text-xs font-bold text-white shadow-lg transition flex items-center justify-center space-x-2 bg-sky-500 hover:bg-sky-600 shadow-sky-500/20"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Launch Normal Traffic</span>
            </button>
          )}
        </div>

        {/* Scenario 2 & 3: Flooding Attack Generator */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center space-x-3">
            <div className="bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/20 text-rose-400">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Scenario 2 & 3: Flooding Burst Attack</h2>
              <p className="text-xs text-slate-400">Test queue poisoning & flooding resistance</p>
            </div>
          </div>

          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 space-y-2 text-xs text-slate-300">
            <div className="flex justify-between font-semibold">
              <span>Attack Burst Rate</span>
              <span className="text-rose-400 font-mono">{floodRate} req/sec</span>
            </div>
            <input
              type="range"
              min="10"
              max="100"
              step="5"
              value={floodRate}
              onChange={(e) => setFloodRate(Number(e.target.value))}
              className="w-full accent-rose-500"
            />
            <p className="text-[11px] text-slate-500 pt-1">
              Spams transactions to test STPE rate-limiting and BFT consensus (can run alongside Normal Traffic).
            </p>
            <div className="flex items-center justify-between pt-1 text-[11px] font-mono">
              <span className="text-emerald-400">Accepted: {simulationState.flood?.accepted || 0}</span>
              <span className="text-rose-400">Blocked: {simulationState.flood?.rejected || 0}</span>
            </div>
          </div>

          {simulationState.flood?.active ? (
            <button
              onClick={() => handleStop('flood')}
              disabled={loadingAction}
              className="w-full py-3 rounded-xl text-xs font-bold text-white shadow-lg transition flex items-center justify-center space-x-2 bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-amber-500/20"
            >
              <Square className="w-4 h-4 fill-current" />
              <span>Stop Flooding Attack</span>
            </button>
          ) : (
            <button
              onClick={handleStartFlood}
              disabled={loadingAction}
              className="w-full py-3 rounded-xl text-xs font-bold text-white shadow-lg transition flex items-center justify-center space-x-2 bg-rose-600 hover:bg-rose-700 shadow-rose-600/20"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Launch Flooding Attack ({floodRate} req/s)</span>
            </button>
          )}
        </div>
      </div>

      {/* Experimental Comparison Matrix Card */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <h2 className="text-sm font-bold text-white flex items-center space-x-2">
          <TrendingUp className="w-4 h-4 text-sky-400" />
          <span>Experimental Comparison Framework</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
            <h3 className="font-bold text-sky-400">Scenario 1: Normal Traffic</h3>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              - Rate: 2 req/s (Legitimate)<br />
              - Result: Low latency, 100% accepted, 0 rejected requests.
            </p>
          </div>

          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
            <h3 className="font-bold text-rose-400">Scenario 2: Flooding (STPE OFF)</h3>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              - Rate: 25+ req/s without protection<br />
              - Result: High latency spike, unbounded request build-up, consensus strain.
            </p>
          </div>

          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
            <h3 className="font-bold text-emerald-400">Scenario 3: Flooding (STPE ON)</h3>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              - Rate: 25+ req/s with STPE protection<br />
              - Result: Rate-limiting kicks in, bounded queue prevents DoS, legitimate users protected.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
