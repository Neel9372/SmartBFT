import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import CustomerDashboard from './pages/CustomerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import AttackSimulator from './pages/AttackSimulator';
import api from './api/client';

export default function App() {
  const [activeTab, setActiveTab] = useState('customer'); // 'customer' | 'admin' | 'simulator'
  const [stpeStatus, setStpeStatus] = useState(true);
  const [theme, setTheme] = useState(() => localStorage.getItem('smartbft-theme') || 'dark');

  useEffect(() => {
    document.documentElement.classList.toggle('light-theme', theme === 'light');
    localStorage.setItem('smartbft-theme', theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    fetchStpeStatus();
  }, []);

  const fetchStpeStatus = async () => {
    try {
      const res = await api.get('/stpe/status');
      if (res.data.success) {
        setStpeStatus(res.data.enabled);
      }
    } catch (err) {
      console.error('Error fetching STPE status:', err);
    }
  };

  const handleToggleStpe = async () => {
    try {
      if (stpeStatus) {
        await api.post('/stpe/disable');
        setStpeStatus(false);
      } else {
        await api.post('/stpe/enable');
        setStpeStatus(true);
      }
    } catch (err) {
      console.error('Error toggling STPE:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col selection:bg-sky-500 selection:text-white">
      {/* Top Navigation */}
      <Navbar
        stpeStatus={stpeStatus}
        onToggleStpe={handleToggleStpe}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {/* Main Page Content */}
      <main className="flex-1 p-6 md:p-8">
        {activeTab === 'customer' && <CustomerDashboard />}
        {activeTab === 'admin' && (
          <AdminDashboard stpeStatus={stpeStatus} onToggleStpe={handleToggleStpe} theme={theme} />
        )}
        {activeTab === 'simulator' && (
          <AttackSimulator stpeStatus={stpeStatus} onToggleStpe={handleToggleStpe} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950/80 px-6 py-4 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between">
        <p>© 2026 SmartBFT Blockchain Banking Application</p>
        <p className="font-mono text-[11px] text-slate-400">
          Hyperledger Fabric v2.5 • SmartBFT Consensus (4 Orderers) • STPE Protection Active
        </p>
      </footer>
    </div>
  );
}
