import React, { useState, useEffect } from 'react';
import api from '../api/client';
import {
  Activity,
  ShieldCheck,
  ShieldAlert,
  Server,
  Layers,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Sliders,
  RotateCcw,
  RefreshCw,
  Terminal,
  Cpu,
} from 'lucide-react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

export default function AdminDashboard({ stpeStatus, onToggleStpe, theme = 'dark' }) {
  const isLight = theme === 'light';
  const [metrics, setMetrics] = useState(null);
  const [logs, setLogs] = useState([]);
  const [networkInfo, setNetworkInfo] = useState(null);
  const [config, setConfig] = useState({
    maxQueueSize: 50,
    rateLimitPerSecond: 5,
    burstThreshold: 10,
    queueTimeoutMs: 8000,
  });
  const [savingConfig, setSavingConfig] = useState(false);
  const [configMsg, setConfigMsg] = useState(null);

  useEffect(() => {
    fetchMetrics();
    fetchLogs();
    fetchNetworkInfo();

    // Live polling every 1.5 seconds
    const interval = setInterval(() => {
      fetchMetrics();
      fetchLogs();
    }, 1500);

    return () => clearInterval(interval);
  }, []);

  const fetchMetrics = async () => {
    try {
      const res = await api.get('/stpe/metrics');
      if (res.data.success) {
        setMetrics(res.data.metrics);
        if (res.data.metrics.config) {
          setConfig(res.data.metrics.config);
        }
      }
    } catch (err) {
      console.error('Error fetching metrics:', err);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await api.get('/stpe/logs?limit=40');
      if (res.data.success) {
        setLogs(res.data.logs || []);
      }
    } catch (err) {
      console.error('Error fetching logs:', err);
    }
  };

  const fetchNetworkInfo = async () => {
    try {
      const res = await api.get('/monitor/network');
      if (res.data.success) {
        setNetworkInfo(res.data.network);
      }
    } catch (err) {
      console.error('Error fetching network info:', err);
    }
  };

  const handleUpdateConfig = async (e) => {
    e.preventDefault();
    setSavingConfig(true);
    setConfigMsg(null);
    try {
      const res = await api.post('/stpe/config', config);
      setConfigMsg({ type: 'success', message: 'STPE parameters updated successfully!' });
      fetchMetrics();
    } catch (err) {
      setConfigMsg({ type: 'error', message: err.response?.data?.error || err.message });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleResetMetrics = async () => {
    if (window.confirm('Reset all performance metrics and security audit logs?')) {
      try {
        await api.post('/stpe/reset');
        fetchMetrics();
        fetchLogs();
      } catch (err) {
        console.error('Error resetting metrics:', err);
      }
    }
  };

  const timeSeriesData = metrics?.timeSeries || [];

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Top Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800/40 border border-slate-800 p-4 rounded-2xl">
        <div className="flex items-center space-x-3">
          <div className="bg-indigo-500/10 p-2.5 rounded-xl border border-indigo-500/20 text-indigo-400">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">STPE & SmartBFT Monitoring Console</h1>
            <p className="text-xs text-slate-400">Consensus & Application Protection Telemetry</p>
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
            onClick={handleResetMetrics}
            className="p-2.5 text-slate-400 hover:text-white bg-slate-900 border border-slate-700 rounded-xl hover:bg-slate-800 transition"
            title="Reset Performance Metrics"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* Card 1: Throughput */}
        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl shadow-lg">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Throughput</span>
          <div className="text-2xl font-black text-sky-400 mt-1">
            {metrics?.currentTps || 0} <span className="text-xs font-normal text-slate-400">TPS</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-1">Transactions / second</p>
        </div>

        {/* Card 2: Avg Latency */}
        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl shadow-lg">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Avg Latency</span>
          <div className="text-2xl font-black text-indigo-400 mt-1">
            {metrics?.averageLatencyMs || 0} <span className="text-xs font-normal text-slate-400">ms</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-1">P95: {metrics?.p95LatencyMs || 0} ms</p>
        </div>

        {/* Card 3: Queue Depth */}
        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl shadow-lg">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Queue Depth</span>
          <div className="text-2xl font-black text-amber-400 mt-1">
            {metrics?.queueLength || 0} <span className="text-xs font-normal text-slate-400">/ {config.maxQueueSize}</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-1">Bounded request buffer</p>
        </div>

        {/* Card 4: Accepted */}
        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl shadow-lg">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Accepted</span>
          <div className="text-2xl font-black text-emerald-400 mt-1">
            {metrics?.acceptedRequests || 0}
          </div>
          <p className="text-[10px] text-emerald-500/80 mt-1">Accepted by STPE</p>
        </div>

        {/* Card 5: Rejected */}
        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl shadow-lg">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Rejected</span>
          <div className="text-2xl font-black text-rose-400 mt-1">
            {metrics?.rejectedRequests || 0}
          </div>
          <p className="text-[10px] text-rose-500/80 mt-1">Spam / Overflow blocked</p>
        </div>

        {/* Card 6: SmartBFT Nodes */}
        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl shadow-lg">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Consensus</span>
          <div className="text-2xl font-black text-emerald-400 mt-1 flex items-center space-x-1.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 inline" />
            <span>4 Orderers</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Configured orderers · SmartBFT</p>
        </div>
      </div>

      {/* Real-Time Telemetry Charts (Recharts) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Throughput (TPS) & Queue Depth */}
        <div className="bg-slate-900/90 border border-slate-800 p-6 rounded-3xl shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center space-x-2">
              <Activity className="w-4 h-4 text-sky-400" />
              <span>Throughput (TPS) & Queue Depth Over Time</span>
            </h2>
            <span className="text-[11px] text-slate-400">Live 30s Window</span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeriesData}>
                <defs>
                  <linearGradient id="colorTps" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorQueue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#86efac' : '#1e293b'} />
                <XAxis dataKey="time" stroke={isLight ? '#000000' : '#64748b'} tick={{ fontSize: 10, fill: isLight ? '#000000' : '#94a3b8' }} />
                <YAxis stroke={isLight ? '#000000' : '#64748b'} tick={{ fontSize: 10, fill: isLight ? '#000000' : '#94a3b8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isLight ? '#ffffff' : '#0f172a',
                    borderColor: isLight ? '#16a34a' : '#334155',
                    color: isLight ? '#000000' : '#f1f5f9',
                    fontSize: '11px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px', color: isLight ? '#000000' : '#cbd5e1' }} />
                <Area type="monotone" dataKey="tps" name="TPS" stroke={isLight ? '#16a34a' : '#0ea5e9'} fillOpacity={1} fill="url(#colorTps)" strokeWidth={2} />
                <Area type="monotone" dataKey="queueLength" name="Queue Depth" stroke={isLight ? '#ca8a04' : '#f59e0b'} fillOpacity={1} fill="url(#colorQueue)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Latency (ms) */}
        <div className="bg-slate-900/90 border border-slate-800 p-6 rounded-3xl shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center space-x-2">
              <Clock className="w-4 h-4 text-indigo-400" />
              <span>Consensus & Execution Latency (ms)</span>
            </h2>
            <span className="text-[11px] text-slate-400">Average vs P95</span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeSeriesData}>
                <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#fde047' : '#1e293b'} />
                <XAxis dataKey="time" stroke={isLight ? '#000000' : '#64748b'} tick={{ fontSize: 10, fill: isLight ? '#000000' : '#94a3b8' }} />
                <YAxis stroke={isLight ? '#000000' : '#64748b'} tick={{ fontSize: 10, fill: isLight ? '#000000' : '#94a3b8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isLight ? '#ffffff' : '#0f172a',
                    borderColor: isLight ? '#ca8a04' : '#334155',
                    color: isLight ? '#000000' : '#f1f5f9',
                    fontSize: '11px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px', color: isLight ? '#000000' : '#cbd5e1' }} />
                <Line type="monotone" dataKey="latency" name="Avg Latency (ms)" stroke={isLight ? '#16a34a' : '#818cf8'} strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* STPE Configuration & Network Topology */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* STPE Config Form */}
        <div className="lg:col-span-1 bg-slate-900/90 border border-slate-800 p-6 rounded-3xl shadow-xl space-y-5">
          <div className="flex items-center space-x-2">
            <Sliders className="w-5 h-5 text-sky-400" />
            <h2 className="text-sm font-bold text-white">STPE Engine Thresholds</h2>
          </div>

          {configMsg && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold ${
                configMsg.type === 'success'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-red-500/10 text-red-400 border border-red-500/20'
              }`}
            >
              {configMsg.message}
            </div>
          )}

          <form onSubmit={handleUpdateConfig} className="space-y-4 text-xs">
            <div>
              <div className="flex justify-between text-slate-300 font-semibold mb-1">
                <span>Max Bounded Queue Size</span>
                <span className="text-sky-400 font-mono">{config.maxQueueSize} slots</span>
              </div>
              <input
                type="range"
                min="5"
                max="200"
                step="5"
                value={config.maxQueueSize}
                onChange={(e) => setConfig({ ...config, maxQueueSize: Number(e.target.value) })}
                className="w-full accent-sky-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-300 font-semibold mb-1">
                <span>Rate Limit (per client)</span>
                <span className="text-sky-400 font-mono">{config.rateLimitPerSecond} req/s</span>
              </div>
              <input
                type="range"
                min="1"
                max="50"
                step="1"
                value={config.rateLimitPerSecond}
                onChange={(e) => setConfig({ ...config, rateLimitPerSecond: Number(e.target.value) })}
                className="w-full accent-sky-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-300 font-semibold mb-1">
                <span>Burst Flood Anomaly Threshold</span>
                <span className="text-sky-400 font-mono">{config.burstThreshold} req/s</span>
              </div>
              <input
                type="range"
                min="2"
                max="50"
                step="2"
                value={config.burstThreshold}
                onChange={(e) => setConfig({ ...config, burstThreshold: Number(e.target.value) })}
                className="w-full accent-sky-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingConfig}
              className="w-full py-2.5 bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-xl shadow-lg shadow-sky-500/20 transition"
            >
              {savingConfig ? 'Applying Parameters...' : 'Apply Configuration'}
            </button>
          </form>
        </div>

        {/* Network Nodes Grid */}
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 p-6 rounded-3xl shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Server className="w-5 h-5 text-emerald-400" />
              <h2 className="text-sm font-bold text-white">Hyperledger Fabric Network Nodes</h2>
            </div>
            <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-semibold">
              Channel: bankingchannel
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {networkInfo?.nodes ? (
              networkInfo.nodes.map((node, i) => (
                <div key={i} className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-white flex items-center space-x-1.5">
                      <Cpu className="w-3.5 h-3.5 text-sky-400" />
                      <span>{node.name}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono">{node.type} • Port {node.port}</p>
                  </div>
                  <span className="flex items-center space-x-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>CONFIGURED</span>
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500">Loading node telemetry...</p>
            )}
          </div>
        </div>
      </div>

      {/* Real-time Security & STPE Decision Logs */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Terminal className="w-5 h-5 text-indigo-400" />
            <h2 className="text-sm font-bold text-white">Live STPE Security & Decision Logs</h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">Retaining last 500 events</span>
        </div>

        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px] tracking-wider sticky top-0 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4">Client ID</th>
                <th className="py-2.5 px-4">Event Type</th>
                <th className="py-2.5 px-4">STPE Action</th>
                <th className="py-2.5 px-4">Reason / Policy</th>
                <th className="py-2.5 px-4 text-right">Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-6 text-center text-slate-500 font-sans">
                    No security events logged yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-2 px-4 text-slate-400">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-2 px-4 text-slate-200">{log.clientId}</td>
                    <td className="py-2 px-4">
                      <span className="text-sky-400">{log.type}</span>
                    </td>
                    <td className="py-2 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          log.status === 'SUCCESS' || log.status === 'ACCEPTED'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : log.status === 'BLOCKED' || log.status === 'FAILED'
                            ? 'bg-red-500/10 text-red-400 border-red-500/20'
                            : log.status === 'WARNING'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-2 px-4 text-slate-300 font-sans text-xs">{log.reason}</td>
                    <td className="py-2 px-4 text-right text-slate-400">
                      {log.latency ? `${log.latency}ms` : '—'}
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
