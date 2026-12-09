import React from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, ShieldAlert, Cpu, User, Sun, Moon } from 'lucide-react';

export default function Navbar({ stpeStatus, onToggleStpe, activeTab, setActiveTab, theme, onToggleTheme }) {
  const { user, logout, switchUser } = useAuth();

  const demoUsers = [
    { id: 'user-admin', name: 'Admin', role: 'ADMIN', accountId: 'ACC1001' },
    { id: 'user-krish', name: 'Krish (ACC1001)', role: 'CUSTOMER', accountId: 'ACC1001' },
    { id: 'user-neel', name: 'Neel (ACC1002)', role: 'CUSTOMER', accountId: 'ACC1002' },
    { id: 'user-naushad', name: 'Naushad (ACC1003)', role: 'CUSTOMER', accountId: 'ACC1003' },
  ];

  return (
    <header className="bg-slate-900/90 backdrop-blur border-b border-slate-800 sticky top-0 z-40 px-6 py-3.5 flex items-center justify-between">
      {/* Brand */}
      <div className="flex items-center space-x-3">
        <div className="bg-gradient-to-tr from-sky-500 to-indigo-600 p-2 rounded-xl text-white shadow-lg shadow-sky-500/20">
          <Cpu className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <span className="font-bold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-indigo-300">
              SmartBFT Banking
            </span>
            <span className="text-[10px] uppercase tracking-wider font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2 py-0.5 rounded-full">
              Fabric v2.5
            </span>
          </div>
          <p className="text-xs text-slate-400">Hyperledger Fabric BFT Consensus Engine</p>
        </div>
      </div>

      {/* Center Nav Switcher */}
      <div className="flex items-center bg-slate-950/80 p-1 rounded-xl border border-slate-800/80 space-x-1">
        <button
          onClick={() => setActiveTab('customer')}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'customer'
              ? 'bg-sky-500 text-white shadow-md shadow-sky-500/25'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Customer Banking
        </button>
        <button
          onClick={() => setActiveTab('admin')}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'admin'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Admin & STPE Monitor
        </button>
        <button
          onClick={() => setActiveTab('simulator')}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'simulator'
              ? 'bg-red-500/90 text-white shadow-md shadow-red-500/25'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Attack Simulator
        </button>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-3">
        {/* Theme Toggle (Dark / White Projector Mode) */}
        <button
          onClick={onToggleTheme}
          title={theme === 'light' ? 'Switch to Dark Blue Theme' : 'Switch to White Projector Theme'}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-700/70 bg-slate-800/80 text-slate-200 hover:bg-slate-700/80 transition-all"
        >
          {theme === 'light' ? (
            <>
              <Moon className="w-4 h-4 text-slate-900" />
              <span>Dark</span>
            </>
          ) : (
            <>
              <Sun className="w-4 h-4 text-amber-400" />
              <span>Light</span>
            </>
          )}
        </button>

        {/* STPE Global Badge / Quick Toggle */}
        <button
          onClick={onToggleStpe}
          className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
            stpeStatus
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
          }`}
        >
          {stpeStatus ? (
            <>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>STPE Active</span>
            </>
          ) : (
            <>
              <ShieldAlert className="w-4 h-4 text-amber-400 animate-pulse" />
              <span>STPE Disabled</span>
            </>
          )}
        </button>

        {/* User Switcher Dropdown */}
        <div className="flex items-center space-x-2 bg-slate-800/80 px-3 py-1 rounded-xl border border-slate-700/60">
          <User className="w-3.5 h-3.5 text-sky-400" />
          <select
            value={user?.id || ''}
            onChange={(e) => {
              const selected = demoUsers.find((u) => u.id === e.target.value);
              if (selected) switchUser(selected);
            }}
            className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
          >
            {demoUsers.map((u) => (
              <option key={u.id} value={u.id} className="bg-slate-900 text-slate-200">
                {u.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}
