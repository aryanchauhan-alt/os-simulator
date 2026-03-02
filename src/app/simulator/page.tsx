'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { useSimulator } from '@/hooks/useSimulator';

// Tab components
import ProcessControlTab from '@/components/tabs/ProcessControlTab';
import SynchronizationTab from '@/components/tabs/SynchronizationTab';
import DeadlockTab from '@/components/tabs/DeadlockTab';
import CPUSchedulingTab from '@/components/tabs/CPUSchedulingTab';
import MemoryManagementTab from '@/components/tabs/MemoryManagementTab';
import DiskSchedulingTab from '@/components/tabs/DiskSchedulingTab';

const tabs = [
  { id: 'process', name: 'Process Control' },
  { id: 'sync', name: 'Synchronization' },
  { id: 'deadlock', name: 'Deadlock' },
  { id: 'cpu', name: 'CPU Scheduling' },
  { id: 'memory', name: 'Memory' },
  { id: 'disk', name: 'Disk' },
];

export default function SimulatorPage() {
  const [activeTab, setActiveTab] = useState('process');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const {
    initResourceManager,
    state,
    setSpeed,
  } = useSimulator();

  useEffect(() => {
    initResourceManager();
  }, [initResourceManager]);

  if (!state) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 mx-auto mb-4 animate-pulse" />
          <p className="text-zinc-400">Initializing Simulator...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white flex overflow-hidden font-sans selection:bg-white/20">
      {/* Sidebar */}
      <motion.aside
        initial={{ x: -300 }}
        animate={{ x: sidebarOpen ? 0 : -300 }}
        transition={{ duration: 0.3 }}
        className="w-72 bg-zinc-900/40 backdrop-blur-xl border-r border-zinc-800/60 p-8 overflow-y-auto shadow-2xl"
        style={{ position: sidebarOpen ? 'static' : 'absolute', zIndex: sidebarOpen ? 40 : 50 }}
      >
        <h2 className="text-3xl font-bold mb-8 tracking-tighter">OSim</h2>

        <div className="space-y-2 mb-8">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
              }}
              className={`w-full text-left px-4 py-3 rounded-xl transition-all duration-200 flex items-center gap-3 text-lg font-medium ${
                activeTab === tab.id
                  ? 'bg-white text-black font-bold shadow-lg'
                  : 'text-zinc-300 hover:bg-zinc-800/60 hover:text-white'
              }`}
            >
              <span>{tab.name}</span>
            </button>
          ))}
        </div>
      </motion.aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col relative">
        {/* Background Elements */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
           <div className="absolute top-0 right-0 w-[60vw] h-[60vw] bg-white/5 rounded-full blur-[150px] opacity-10" />
        </div>

        {/* Top Control Bar */}
        <div className="border-b border-zinc-800/60 bg-black/60 backdrop-blur-xl p-6 z-10 shadow-lg">
          <div className="flex items-center justify-between gap-6 flex-wrap">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-zinc-900 rounded-xl transition-colors md:hidden"
            >
              {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>

            <div className="flex items-center gap-4 ml-auto flex-wrap">

              <div className="flex items-center gap-3 bg-zinc-900/60 px-4 py-2 rounded-xl border border-zinc-800/60">
                <span className="text-sm text-zinc-400 font-medium">Speed</span>
                <select
                  value={state.speed}
                  onChange={e => setSpeed(parseFloat(e.target.value))}
                  className="px-3 py-1 bg-zinc-800/60 border border-zinc-700 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-white/20"
                >
                  <option value="0.5">0.5x</option>
                  <option value="1">1x</option>
                  <option value="1.5">1.5x</option>
                  <option value="2">2x</option>
                  <option value="5">5x</option>
                </select>
              </div>

              <div className="w-px h-8 bg-zinc-800 mx-2" />

              <div className="text-sm font-mono text-zinc-400 bg-zinc-900/60 px-4 py-2 rounded-xl border border-zinc-800/60">
                <span>Time: </span><span className="text-white font-bold text-base">{state.currentTime.toFixed(2)}ms</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-auto relative z-0">
          <div className="p-8 max-w-full">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              {activeTab === 'process' && <ProcessControlTab state={state} />}
              {activeTab === 'sync' && <SynchronizationTab state={state} />}
              {activeTab === 'deadlock' && <DeadlockTab state={state} />}
              {activeTab === 'cpu' && <CPUSchedulingTab state={state} />}
              {activeTab === 'memory' && <MemoryManagementTab state={state} />}
              {activeTab === 'disk' && <DiskSchedulingTab state={state} />}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
