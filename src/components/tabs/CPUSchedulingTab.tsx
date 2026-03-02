'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { OSSimulatorState, CPUSchedulingState, SchedulingAlgorithm } from '@/lib/types';
import { Play, RotateCcw, Clock, BarChart2, Layers, Edit2, Check, X as XIcon, Trophy, Info, ArrowDown, ArrowUp, Zap, Shield, Users, Timer } from 'lucide-react';
import { useSimulator } from '@/hooks/useSimulator';
import { SchedulingMetrics } from '@/lib/types';

interface CPUSchedulingTabProps {
  state: OSSimulatorState;
}

export default function CPUSchedulingTab({ state }: CPUSchedulingTabProps) {
  const { cpuScheduling } = state;
  const { setSchedulingAlgorithm, resourceManager } = useSimulator();
  const [isRunning, setIsRunning] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newProcess, setNewProcess] = useState({
    burstTime: 5,
    priority: 1,
    arrivalTime: 0
  });
  const [editingPid, setEditingPid] = useState<number | null>(null);
  const [editValues, setEditValues] = useState<{
    burstTime: number;
    priority: number;
    arrivalTime: number;
  } | null>(null);

  const algorithms: SchedulingAlgorithm[] = ['FCFS', 'SJF', 'SRTF', 'RR', 'Priority'];

  const handleSimulate = () => {
    if (resourceManager) {
      resourceManager.computeCPUSchedulingMetrics();
      setIsRunning(true);
      // Auto-reset the "simulated" indicator after a short delay
      setTimeout(() => setIsRunning(false), 600);
    }
  };

  const handleReset = () => {
    if (resourceManager) {
      resourceManager.reset();
      setIsRunning(false);
    }
  };

  // Find current metrics
  const currentMetrics = cpuScheduling.metrics.find(m => m.algorithm === cpuScheduling.selectedAlgorithm);

  const handleAddProcess = () => {
    const pid = cpuScheduling.processes.length + 1;
    resourceManager?.createProcess(
      `CPU Task ${pid}`, 
      newProcess.burstTime, 
      newProcess.priority,
      newProcess.arrivalTime
    );
    setShowAddForm(false);
    // Reset form
    setNewProcess({
      burstTime: 5,
      priority: 1,
      arrivalTime: 0
    });
  };

  const handleEditProcess = (pid: number, process: any) => {
    setEditingPid(pid);
    setEditValues({
      burstTime: process.burstTime,
      priority: process.priority,
      arrivalTime: process.arrivalTime
    });
  };

  const handleSaveEdit = (pid: number) => {
    if (editValues && resourceManager) {
      // Find the process in the underlying ResourceManager state
      const rmState = resourceManager.getState();
      const process = rmState.processControl.processes.find(p => p.pid === pid);
      if (process) {
        process.burstTime = editValues.burstTime;
        process.priority = editValues.priority;
        process.arrivalTime = editValues.arrivalTime;
        process.remainingTime = editValues.burstTime;
      }
      // Recompute metrics for all algorithms with updated values
      resourceManager.computeCPUSchedulingMetrics();
    }
    setEditingPid(null);
    setEditValues(null);
  };

  const handleCancelEdit = () => {
    setEditingPid(null);
    setEditValues(null);
  };

  return (
    <div className="h-full flex flex-col gap-6">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-zinc-900/50 p-5 rounded-2xl border border-zinc-800 backdrop-blur-sm shadow-lg">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-400" />
            <span className="font-semibold text-white text-lg">Algorithm</span>
          </div>
          <div className="flex bg-zinc-800 rounded-xl p-1">
            {algorithms.map(algo => (
              <button
                key={algo}
                onClick={() => setSchedulingAlgorithm(algo)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                  cpuScheduling.selectedAlgorithm === algo
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700/50'
                }`}
              >
                {algo}
              </button>
            ))}
          </div>
          {cpuScheduling.selectedAlgorithm === 'RR' && (
            <div className="flex items-center gap-2 text-sm text-zinc-200 bg-zinc-800/60 px-3 py-2 rounded-lg border border-zinc-700">
              <Clock className="w-4 h-4" />
              <span>Time Quantum: {cpuScheduling.timeQuantum} ms</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2 rounded-xl bg-white text-black font-semibold hover:bg-zinc-200 transition-colors shadow-lg flex items-center gap-2"
          >
            + Add Process
          </button>
          <button
            onClick={handleSimulate}
            disabled={isRunning || cpuScheduling.processes.length === 0}
            className={`px-5 py-2.5 rounded-xl font-semibold transition-all shadow-lg flex items-center gap-2 ${ 
              isRunning || cpuScheduling.processes.length === 0
                ? 'bg-zinc-700 text-zinc-500 cursor-not-allowed'
                : 'bg-emerald-600 text-white hover:bg-emerald-500'
            }`}
          >
            <Play className="w-4 h-4" />
            {isRunning ? 'Computing...' : 'Simulate All'}
          </button>
          <button
            onClick={handleReset}
            className="px-5 py-2.5 rounded-xl bg-amber-500 text-black font-semibold hover:bg-amber-400 transition-colors flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>
      </div>

      {/* Add Process Form */}
      {showAddForm && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800 backdrop-blur-sm shadow-lg"
        >
          <h3 className="text-white font-semibold mb-4 text-lg">Add New Process</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-zinc-400 font-bold uppercase mb-2 block">Burst Time (ms)</label>
              <input
                type="number"
                min="1"
                max="50"
                value={newProcess.burstTime}
                onChange={(e) => setNewProcess(prev => ({ ...prev, burstTime: parseInt(e.target.value) || 1 }))}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 font-bold uppercase mb-2 block">Priority (1-5)</label>
              <input
                type="number"
                min="1"
                max="5"
                value={newProcess.priority}
                onChange={(e) => setNewProcess(prev => ({ ...prev, priority: parseInt(e.target.value) || 1 }))}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 font-bold uppercase mb-2 block">Arrival Time (ms)</label>
              <input
                type="number"
                min="0"
                value={newProcess.arrivalTime}
                onChange={(e) => setNewProcess(prev => ({ ...prev, arrivalTime: parseInt(e.target.value) || 0 }))}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button
              onClick={handleAddProcess}
              className="px-6 py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-500 transition-colors"
            >
              Create Process
            </button>
            <button
              onClick={() => setShowAddForm(false)}
              className="px-6 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-semibold hover:bg-zinc-700 transition-colors"
            >
              Cancel
            </button>
          </div>
        </motion.div>
      )}

      {/* Gantt Chart */}
      <div className="bg-zinc-900/30 rounded-2xl border border-zinc-800/50 p-6 flex flex-col gap-4 min-h-[200px]">
        <h3 className="text-zinc-300 font-semibold flex items-center gap-2 text-lg">
          <BarChart2 className="w-5 h-5" /> Gantt Chart Timeline - Real-Time Execution
        </h3>
        <div className="flex-1 overflow-x-auto pb-4 custom-scrollbar">
          {currentMetrics?.ganttChart.length === 0 ? (
            <div className="flex items-center justify-center h-24 text-zinc-500 text-sm">
              Start CPU simulation to see process execution timeline
            </div>
          ) : (
            <div className="flex h-24 min-w-full items-center relative pt-6">
              {/* Timeline Base */}
              <div className="absolute left-0 right-0 top-1/2 h-1 bg-zinc-800 rounded-full" />
              
              {/* Gantt Blocks */}
              {currentMetrics?.ganttChart.map((entry, i) => (
                <motion.div
                  key={`${entry.processId}-${entry.startTime}-${i}`}
                  initial={{ opacity: 0, scaleX: 0 }}
                  animate={{ opacity: 1, scaleX: 1 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="relative h-16 mx-1 rounded-lg flex items-center justify-center min-w-[70px] border border-white/10 shadow-lg group hover:z-10 transition-all hover:scale-105"
                  style={{
                    width: Math.max(70, (entry.endTime - entry.startTime) * 22),
                    backgroundColor: getColorForPID(entry.processId),
                  }}
                >
                  <div className="flex flex-col items-center">
                    <span className="text-white font-bold font-mono text-base">P{entry.processId}</span>
                    <span className="text-white/70 text-[10px] font-mono">{(entry.endTime - entry.startTime).toFixed(0)}ms</span>
                  </div>
                  
                  {/* Tooltip */}
                  <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-zinc-900 text-white text-xs px-3 py-2 rounded-lg border border-zinc-700 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-20 pointer-events-none shadow-xl">
                    <div className="font-semibold mb-1">Process {entry.processId}</div>
                    <div className="text-zinc-300">{entry.startTime}ms → {entry.endTime}ms</div>
                    <div className="text-zinc-400">Duration: {(entry.endTime - entry.startTime).toFixed(1)}ms</div>
                  </div>

                  {/* Time Markers */}
                  <div className="absolute -bottom-6 left-0 text-xs text-zinc-500 font-mono">{entry.startTime}</div>
                  {i === currentMetrics.ganttChart.length - 1 && (
                    <div className="absolute -bottom-6 right-0 text-xs text-zinc-500 font-mono">{entry.endTime}</div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Process Table */}
      <div className="bg-zinc-900/40 rounded-2xl border border-zinc-800/60 p-6">
        <h3 className="text-lg font-semibold text-zinc-200 mb-4 flex items-center gap-2">
          <Layers className="w-5 h-5" /> Process Information
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-zinc-400 border-b border-zinc-800">
              <tr className="text-left">
                <th className="py-3 px-4 font-semibold">Process</th>
                <th className="py-3 px-4 font-semibold">State</th>
                <th className="py-3 px-4 font-semibold">Priority</th>
                <th className="py-3 px-4 font-semibold">Burst Time</th>
                <th className="py-3 px-4 font-semibold">Arrival Time</th>
                <th className="py-3 px-4 font-semibold">Remaining</th>
                <th className="py-3 px-4 font-semibold">Waiting</th>
                <th className="py-3 px-4 font-semibold">Turnaround</th>
                <th className="py-3 px-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50 text-zinc-200">
              {cpuScheduling.processes.map(p => {
                const isRunning = cpuScheduling.currentProcess?.pid === p.pid;
                const isInQueue = cpuScheduling.readyQueue.some(qp => qp.pid === p.pid);
                const isEditing = editingPid === p.pid;
                return (
                  <tr key={p.pid} className={`${isRunning ? 'bg-blue-500/10 text-white' : ''} hover:bg-zinc-800/30 transition-colors`}>
                    <td className="py-3 px-4 font-bold font-mono">P{p.pid}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-md text-xs font-semibold ${
                        isRunning ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                        isInQueue ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' :
                        p.state === 'TERMINATED' ? 'bg-zinc-700/20 text-zinc-500 border border-zinc-700/30' :
                        'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      }`}>
                        {isRunning ? 'RUNNING' : isInQueue ? 'READY' : p.state}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono">
                      {isEditing ? (
                        <input
                          type="number"
                          min="1"
                          max="5"
                          value={editValues?.priority}
                          onChange={(e) => setEditValues(prev => prev ? {...prev, priority: parseInt(e.target.value) || 1} : null)}
                          className="w-16 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                        />
                      ) : p.priority}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      {isEditing ? (
                        <input
                          type="number"
                          min="1"
                          max="100"
                          value={editValues?.burstTime}
                          onChange={(e) => setEditValues(prev => prev ? {...prev, burstTime: parseInt(e.target.value) || 1} : null)}
                          className="w-20 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                        />
                      ) : `${p.burstTime} ms`}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      {isEditing ? (
                        <input
                          type="number"
                          min="0"
                          value={editValues?.arrivalTime}
                          onChange={(e) => setEditValues(prev => prev ? {...prev, arrivalTime: parseInt(e.target.value) || 0} : null)}
                          className="w-20 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                        />
                      ) : `${p.arrivalTime} ms`}
                    </td>
                    <td className="py-3 px-4 font-mono">{p.remainingTime} ms</td>
                    <td className="py-3 px-4 font-mono">{p.waitingTime.toFixed(1)} ms</td>
                    <td className="py-3 px-4 font-mono">{p.turnaroundTime > 0 ? `${p.turnaroundTime.toFixed(1)} ms` : '-'}</td>
                    <td className="py-3 px-4">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleSaveEdit(p.pid)}
                            className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 transition-colors"
                            title="Save changes"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="p-1.5 rounded-lg bg-red-600 text-white hover:bg-red-500 transition-colors"
                            title="Cancel editing"
                          >
                            <XIcon className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleEditProcess(p.pid, p)}
                          disabled={isRunning}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isRunning 
                              ? 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                              : 'bg-blue-600 text-white hover:bg-blue-500'
                          }`}
                          title="Edit process"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {cpuScheduling.processes.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-6 text-center text-zinc-600 italic">
                    No processes added yet. Click "Add Process" to begin.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========== Full Algorithm Comparison Section ========== */}
      <AlgorithmComparisonSection metrics={cpuScheduling.metrics} selected={cpuScheduling.selectedAlgorithm} processCount={cpuScheduling.processes.length} />

      <div className="grid lg:grid-cols-2 gap-6 flex-1 min-h-0">
        {/* Ready Queue */}
        <div className="bg-zinc-900/30 rounded-2xl border border-zinc-800/50 p-6 flex flex-col gap-4 overflow-hidden">
          <h3 className="text-zinc-400 font-medium">Ready Queue</h3>
          <div className="flex-1 flex flex-wrap content-start gap-3 overflow-y-auto p-2">
            {cpuScheduling.readyQueue.map(p => (
              <motion.div
                key={p.pid}
                layoutId={`ready-${p.pid}`}
                className="w-16 h-16 rounded-xl bg-zinc-800 border border-zinc-700 flex flex-col items-center justify-center gap-1 shadow-sm"
              >
                <span className="text-blue-400 font-bold">P{p.pid}</span>
                <span className="text-[10px] text-zinc-500">Pri: {p.priority}</span>
              </motion.div>
            ))}
            {cpuScheduling.readyQueue.length === 0 && (
              <div className="w-full h-full flex items-center justify-center text-zinc-600 text-sm italic">
                Queue Empty
              </div>
            )}
          </div>
        </div>

        {/* Metrics */}
        <div className="bg-zinc-900/30 rounded-2xl border border-zinc-800/50 p-6 flex flex-col gap-4">
          <h3 className="text-zinc-400 font-medium">Performance Metrics</h3>
          <div className="grid grid-cols-2 gap-4">
            <MetricCard 
              label="Avg Waiting Time" 
              value={`${currentMetrics?.averageWaitingTime.toFixed(2) ?? 0}ms`} 
              trend="lower is better"
            />
            <MetricCard 
              label="Avg Turnaround" 
              value={`${currentMetrics?.averageTurnaroundTime.toFixed(2) ?? 0}ms`} 
              trend="lower is better"
            />
            <MetricCard 
              label="Context Switches" 
              value={currentMetrics?.contextSwitches ?? 0} 
              trend="overhead"
            />
            <MetricCard 
              label="CPU Utilization" 
              value={`${currentMetrics?.cpuUtilization.toFixed(1) ?? 0}%`} 
              trend="higher is better"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value, trend }: { label: string, value: string | number, trend: string }) {
  return (
    <div className="bg-zinc-800/30 p-4 rounded-xl border border-zinc-700/50 flex flex-col gap-1">
      <span className="text-xs text-zinc-500 uppercase tracking-wider">{label}</span>
      <span className="text-2xl font-mono font-bold text-white">{value}</span>
      <span className="text-[10px] text-zinc-600">{trend}</span>
    </div>
  );
}

/* ============================================================
   ALGORITHM COMPARISON SECTION
   ============================================================ */

const ALGO_INFO: Record<string, {
  fullName: string;
  bestFor: string;
  preemptive: boolean;
  color: string;
  icon: React.ReactNode;
}> = {
  FCFS: {
    fullName: 'First Come First Served',
    bestFor: 'Batch systems, simple workloads with similar burst times',
    preemptive: false,
    color: '#3b82f6',
    icon: <Timer className="w-4 h-4" />,
  },
  SJF: {
    fullName: 'Shortest Job First',
    bestFor: 'Minimizing average waiting time when burst times are known',
    preemptive: false,
    color: '#10b981',
    icon: <Zap className="w-4 h-4" />,
  },
  SRTF: {
    fullName: 'Shortest Remaining Time First',
    bestFor: 'Preemptive systems needing optimal average waiting time',
    preemptive: true,
    color: '#8b5cf6',
    icon: <Zap className="w-4 h-4" />,
  },
  RR: {
    fullName: 'Round Robin',
    bestFor: 'Time-sharing & interactive systems requiring fairness',
    preemptive: true,
    color: '#f59e0b',
    icon: <Users className="w-4 h-4" />,
  },
  Priority: {
    fullName: 'Priority Scheduling',
    bestFor: 'Systems where certain tasks must run before others',
    preemptive: false,
    color: '#ef4444',
    icon: <Shield className="w-4 h-4" />,
  },
};

function AlgorithmComparisonSection({
  metrics,
  selected,
  processCount,
}: {
  metrics: SchedulingMetrics[];
  selected: string;
  processCount: number;
}) {
  if (metrics.length === 0 || processCount === 0) {
    return (
      <div className="bg-zinc-900/40 rounded-2xl border border-zinc-800/60 p-8">
        <h3 className="text-lg font-semibold text-zinc-200 mb-2 flex items-center gap-2">
          <BarChart2 className="w-5 h-5 text-blue-400" /> Algorithm Comparison
        </h3>
        <p className="text-zinc-500 text-sm">Add processes and run the simulation to see a full comparison of all scheduling algorithms on the same workload.</p>
      </div>
    );
  }

  // Determine bests
  const bestAWT = metrics.reduce((best, m) => m.averageWaitingTime < best.averageWaitingTime ? m : best);
  const bestATAT = metrics.reduce((best, m) => m.averageTurnaroundTime < best.averageTurnaroundTime ? m : best);
  const bestCPU = metrics.reduce((best, m) => m.cpuUtilization > best.cpuUtilization ? m : best);
  const leastCS = metrics.reduce((best, m) => m.contextSwitches < best.contextSwitches ? m : best);

  // Determine worst
  const worstAWT = metrics.reduce((w, m) => m.averageWaitingTime > w.averageWaitingTime ? m : w);
  const worstATAT = metrics.reduce((w, m) => m.averageTurnaroundTime > w.averageTurnaroundTime ? m : w);

  // Throughput: processes / total time
  const throughputs = metrics.map(m => {
    const lastEntry = m.ganttChart[m.ganttChart.length - 1];
    const totalTime = lastEntry ? lastEntry.endTime : 1;
    return { algorithm: m.algorithm, throughput: processCount / totalTime };
  });
  const bestThroughput = throughputs.reduce((best, t) => t.throughput > best.throughput ? t : best);

  return (
    <div className="space-y-6">
      {/* Comparison Table */}
      <div className="bg-zinc-900/40 rounded-2xl border border-zinc-800/60 p-6">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <h3 className="text-lg font-semibold text-zinc-200 flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-blue-400" /> Algorithm Performance Comparison
          </h3>
          <span className="text-xs text-zinc-500 bg-zinc-800/60 px-3 py-1.5 rounded-lg border border-zinc-700/50">
            All algorithms evaluated on the same {processCount} process{processCount !== 1 ? 'es' : ''}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-zinc-400 border-b border-zinc-800">
              <tr className="text-left">
                <th className="py-3 px-4 font-semibold">Algorithm</th>
                <th className="py-3 px-4 font-semibold">Avg Waiting Time</th>
                <th className="py-3 px-4 font-semibold">Avg Turnaround Time</th>
                <th className="py-3 px-4 font-semibold">Context Switches</th>
                <th className="py-3 px-4 font-semibold">CPU Utilization</th>
                <th className="py-3 px-4 font-semibold">Throughput</th>
                <th className="py-3 px-4 font-semibold">Preemptive</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50 text-zinc-200">
              {metrics.map(m => {
                const info = ALGO_INFO[m.algorithm] || { fullName: m.algorithm, bestFor: '', preemptive: false, color: '#666', icon: null };
                const lastEntry = m.ganttChart[m.ganttChart.length - 1];
                const totalTime = lastEntry ? lastEntry.endTime : 1;
                const throughput = processCount / totalTime;

                const isBestAWT = m.algorithm === bestAWT.algorithm;
                const isBestATAT = m.algorithm === bestATAT.algorithm;
                const isBestCPU = m.algorithm === bestCPU.algorithm;
                const isLeastCS = m.algorithm === leastCS.algorithm;
                const isBestTP = m.algorithm === bestThroughput.algorithm;

                return (
                  <tr
                    key={m.algorithm}
                    className={`hover:bg-zinc-800/30 transition-colors ${
                      m.algorithm === selected ? 'bg-blue-500/10 ring-1 ring-blue-500/20' : ''
                    }`}
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: info.color }} />
                        <div>
                          <span className="font-bold text-white">{m.algorithm}</span>
                          <span className="block text-[10px] text-zinc-500">{info.fullName}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold">{m.averageWaitingTime.toFixed(2)} ms</span>
                        {isBestAWT && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">BEST</span>}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold">{m.averageTurnaroundTime.toFixed(2)} ms</span>
                        {isBestATAT && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">BEST</span>}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold">{m.contextSwitches}</span>
                        {isLeastCS && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">BEST</span>}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold">{m.cpuUtilization.toFixed(1)}%</span>
                        {isBestCPU && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">BEST</span>}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold">{throughput.toFixed(3)} p/ms</span>
                        {isBestTP && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">BEST</span>}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`text-xs font-semibold px-2 py-1 rounded-md border ${
                        info.preemptive
                          ? 'bg-violet-500/15 text-violet-400 border-violet-500/30'
                          : 'bg-zinc-700/30 text-zinc-400 border-zinc-600/30'
                      }`}>
                        {info.preemptive ? 'Yes' : 'No'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Visual Bar Comparison */}
      <div className="grid lg:grid-cols-2 gap-6">
        <ComparisonBarChart title="Average Waiting Time (AWT)" subtitle="Lower is better" metrics={metrics} getValue={m => m.averageWaitingTime} unit="ms" bestIs="low" />
        <ComparisonBarChart title="Average Turnaround Time (ATAT)" subtitle="Lower is better" metrics={metrics} getValue={m => m.averageTurnaroundTime} unit="ms" bestIs="low" />
        <ComparisonBarChart title="CPU Utilization" subtitle="Higher is better — depends on arrival gaps, not algorithm" metrics={metrics} getValue={m => m.cpuUtilization} unit="%" bestIs="high" />
        <ComparisonBarChart title="Context Switches" subtitle="Lower is better (less overhead)" metrics={metrics} getValue={m => m.contextSwitches} unit="" bestIs="low" />
      </div>

      {/* Which Algorithm Is Best For What */}
      <div className="bg-zinc-900/40 rounded-2xl border border-zinc-800/60 p-6">
        <h3 className="text-lg font-semibold text-zinc-200 mb-5 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-400" /> Which Algorithm to Use When?
        </h3>
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {metrics.map(m => {
            const info = ALGO_INFO[m.algorithm] || { fullName: m.algorithm, bestFor: '', preemptive: false, color: '#666', icon: null };
            const strengths: string[] = [];
            const weaknesses: string[] = [];

            if (m.algorithm === bestAWT.algorithm) strengths.push('Lowest Average Waiting Time');
            if (m.algorithm === bestATAT.algorithm) strengths.push('Lowest Average Turnaround Time');
            if (m.algorithm === bestCPU.algorithm) strengths.push('Highest CPU Utilization');
            if (m.algorithm === leastCS.algorithm) strengths.push('Fewest Context Switches');
            if (m.algorithm === bestThroughput.algorithm) strengths.push('Highest Throughput');

            if (m.algorithm === worstAWT.algorithm && metrics.length > 1) weaknesses.push('Highest Average Waiting Time');
            if (m.algorithm === worstATAT.algorithm && metrics.length > 1) weaknesses.push('Highest Average Turnaround Time');

            const characteristics = getAlgoCharacteristics(m.algorithm);

            return (
              <motion.div
                key={m.algorithm}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-zinc-800/40 rounded-xl border border-zinc-700/50 p-5 flex flex-col gap-3 hover:border-zinc-600/60 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: info.color }}>
                    {info.icon}
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-base">{m.algorithm}</h4>
                    <span className="text-[11px] text-zinc-500">{info.fullName}</span>
                  </div>
                </div>

                {/* Best For */}
                <div className="bg-zinc-900/60 rounded-lg p-3 border border-zinc-700/30">
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Best Used For</span>
                  <p className="text-sm text-zinc-300 mt-1">{info.bestFor}</p>
                </div>

                {/* Performance on current workload */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-zinc-900/40 rounded-lg px-3 py-2">
                    <span className="text-zinc-500 block">AWT</span>
                    <span className="font-mono font-bold text-white">{m.averageWaitingTime.toFixed(2)} ms</span>
                  </div>
                  <div className="bg-zinc-900/40 rounded-lg px-3 py-2">
                    <span className="text-zinc-500 block">ATAT</span>
                    <span className="font-mono font-bold text-white">{m.averageTurnaroundTime.toFixed(2)} ms</span>
                  </div>
                </div>

                {/* Strengths */}
                {strengths.length > 0 && (
                  <div className="space-y-1">
                    {strengths.map((s, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-emerald-400">
                        <ArrowUp className="w-3 h-3 flex-shrink-0" />
                        <span>{s}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Weaknesses */}
                {weaknesses.length > 0 && (
                  <div className="space-y-1">
                    {weaknesses.map((w, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-red-400">
                        <ArrowDown className="w-3 h-3 flex-shrink-0" />
                        <span>{w}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Characteristics */}
                <div className="flex flex-wrap gap-1.5 mt-auto pt-2 border-t border-zinc-700/30">
                  {characteristics.map((c, i) => (
                    <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-700/40 text-zinc-400 border border-zinc-600/30">
                      {c}
                    </span>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Summary Verdict */}
      <div className="bg-zinc-900/40 rounded-2xl border border-zinc-800/60 p-6">
        <h3 className="text-lg font-semibold text-zinc-200 mb-4 flex items-center gap-2">
          <Info className="w-5 h-5 text-blue-400" /> Summary for Current Workload
        </h3>
        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
          <VerdictCard
            label="Best for Minimizing Wait"
            algorithm={bestAWT.algorithm}
            value={`${bestAWT.averageWaitingTime.toFixed(2)} ms AWT`}
            color={ALGO_INFO[bestAWT.algorithm]?.color || '#3b82f6'}
          />
          <VerdictCard
            label="Best for Turnaround"
            algorithm={bestATAT.algorithm}
            value={`${bestATAT.averageTurnaroundTime.toFixed(2)} ms ATAT`}
            color={ALGO_INFO[bestATAT.algorithm]?.color || '#3b82f6'}
          />
          <VerdictCard
            label="Best CPU Utilization"
            algorithm={bestCPU.algorithm}
            value={`${bestCPU.cpuUtilization.toFixed(1)}%`}
            color={ALGO_INFO[bestCPU.algorithm]?.color || '#3b82f6'}
          />
          <VerdictCard
            label="Least Overhead"
            algorithm={leastCS.algorithm}
            value={`${leastCS.contextSwitches} switches`}
            color={ALGO_INFO[leastCS.algorithm]?.color || '#3b82f6'}
          />
        </div>
      </div>
    </div>
  );
}

function ComparisonBarChart({
  title,
  subtitle,
  metrics,
  getValue,
  unit,
  bestIs,
}: {
  title: string;
  subtitle: string;
  metrics: SchedulingMetrics[];
  getValue: (m: SchedulingMetrics) => number;
  unit: string;
  bestIs: 'low' | 'high';
}) {
  const values = metrics.map(m => getValue(m));
  const maxVal = Math.max(...values, 0.01);
  const bestVal = bestIs === 'low' ? Math.min(...values) : Math.max(...values);

  return (
    <div className="bg-zinc-900/40 rounded-2xl border border-zinc-800/60 p-5">
      <div className="mb-4">
        <h4 className="text-sm font-semibold text-zinc-200">{title}</h4>
        <span className="text-[10px] text-zinc-500">{subtitle}</span>
      </div>
      <div className="space-y-3">
        {metrics.map(m => {
          const val = getValue(m);
          const pct = maxVal > 0 ? (val / maxVal) * 100 : 0;
          const isBest = val === bestVal;
          const info = ALGO_INFO[m.algorithm];
          return (
            <div key={m.algorithm} className="flex items-center gap-3">
              <span className="text-xs font-bold text-zinc-400 w-14 text-right flex-shrink-0">{m.algorithm}</span>
              <div className="flex-1 h-7 bg-zinc-800/60 rounded-lg overflow-hidden relative">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(pct, 2)}%` }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  className="h-full rounded-lg flex items-center justify-end px-2"
                  style={{
                    backgroundColor: isBest
                      ? (bestIs === 'low' ? '#10b981' : '#10b981')
                      : (info?.color || '#555'),
                    opacity: isBest ? 1 : 0.7,
                  }}
                >
                  <span className="text-[11px] font-mono font-bold text-white drop-shadow-sm">
                    {val.toFixed(2)}{unit}
                  </span>
                </motion.div>
              </div>
              {isBest && (
                <Trophy className="w-4 h-4 text-amber-400 flex-shrink-0" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function VerdictCard({ label, algorithm, value, color }: { label: string; algorithm: string; value: string; color: string }) {
  return (
    <div className="bg-zinc-800/40 rounded-xl border border-zinc-700/50 p-4 flex flex-col gap-2">
      <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">{label}</span>
      <div className="flex items-center gap-2">
        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
        <span className="text-lg font-bold text-white">{algorithm}</span>
      </div>
      <span className="text-xs font-mono text-zinc-400">{value}</span>
    </div>
  );
}

function getAlgoCharacteristics(algorithm: string): string[] {
  switch (algorithm) {
    case 'FCFS':
      return ['Non-preemptive', 'No starvation', 'Simple', 'Convoy effect possible'];
    case 'SJF':
      return ['Non-preemptive', 'Optimal AWT', 'Starvation risk', 'Needs burst estimate'];
    case 'SRTF':
      return ['Preemptive', 'Optimal AWT', 'High overhead', 'Starvation risk'];
    case 'RR':
      return ['Preemptive', 'Fair', 'Good response time', 'Quantum-dependent'];
    case 'Priority':
      return ['Non-preemptive', 'Flexible', 'Starvation risk', 'Aging can fix'];
    default:
      return [];
  }
}

function getColorForPID(pid: number): string {
  const colors = [
    '#3b82f6', // blue-500
    '#8b5cf6', // violet-500
    '#10b981', // emerald-500
    '#f59e0b', // amber-500
    '#ef4444', // red-500
    '#ec4899', // pink-500
    '#06b6d4', // cyan-500
    '#6366f1', // indigo-500
  ];
  return colors[pid % colors.length];
}
