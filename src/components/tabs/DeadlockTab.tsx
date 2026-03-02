'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckCircle, 
  Lock, 
  Play, 
  RotateCcw, 
  XCircle, 
  ArrowRight,
  Database,
  Cpu,
  Shield
} from 'lucide-react';
import { useSimulator } from '@/hooks/useSimulator';
import { OSSimulatorState } from '@/lib/types';

interface DeadlockTabProps {
  state: OSSimulatorState;
}

type SimulationStep = 
  | 'IDLE'
  | 'CHECK_NEED'
  | 'CHECK_AVAILABLE'
  | 'TENTATIVE_ALLOCATION'
  | 'SAFETY_CHECK'
  | 'RESULT';

interface SimulationLog {
  message: string;
  type: 'info' | 'success' | 'error' | 'warning';
  timestamp: number;
}

interface SafetyStep {
  processIndex: number;
  workBefore: number[];
  need: number[];
  canAllocate: boolean;
  workAfter: number[];
}

export default function DeadlockTab({ state }: DeadlockTabProps) {
  const { resourceManager } = useSimulator();
  const { deadlock } = state;
  
  const [selectedPid, setSelectedPid] = useState<string>('');
  const [requestVector, setRequestVector] = useState<Record<string, number>>({});
  
  const [simStep, setSimStep] = useState<SimulationStep>('IDLE');
  const [logs, setLogs] = useState<SimulationLog[]>([]);
  const [safetySteps, setSafetySteps] = useState<SafetyStep[]>([]);
  const [currentSafetyStepIndex, setCurrentSafetyStepIndex] = useState<number>(-1);
  const [simulationResult, setSimulationResult] = useState<{ safe: boolean; sequence: number[] } | null>(null);
  
  const [highlightedRow, setHighlightedRow] = useState<number | null>(null);
  const [highlightedMatrix, setHighlightedMatrix] = useState<string | null>(null);

  const resources = useMemo(() => Array.from(deadlock.resourceTypes.keys()), [deadlock.resourceTypes]);
  const processes = deadlock.processes;

  const getMatrixValue = (matrix: Map<string, number[]>, resource: string, processIndex: number) => {
    return matrix.get(resource)?.[processIndex] || 0;
  };

  const getNeed = (processIndex: number, resource: string) => {
    const max = getMatrixValue(deadlock.maximum, resource, processIndex);
    const alloc = getMatrixValue(deadlock.allocated, resource, processIndex);
    return max - alloc;
  };

  const addLog = (message: string, type: 'info' | 'success' | 'error' | 'warning' = 'info') => {
    setLogs(prev => {
      const newLogs = [...prev, { message, type, timestamp: Date.now() }];
      if (newLogs.length > 50) return newLogs.slice(newLogs.length - 50);
      return newLogs;
    });
  };

  const resetSimulation = () => {
    setSimStep('IDLE');
    setLogs([]);
    setSafetySteps([]);
    setCurrentSafetyStepIndex(-1);
    setSimulationResult(null);
    setHighlightedRow(null);
    setHighlightedMatrix(null);
  };

  const runSimulation = async () => {
    const pid = parseInt(selectedPid);
    if (isNaN(pid)) return;
    
    resetSimulation();
    
    const pIndex = processes.findIndex(p => p.pid === pid);
    if (pIndex === -1) return;

    const request = resources.map(r => requestVector[r] || 0);
    const isRequestEmpty = request.every(v => v === 0);
    
    if (isRequestEmpty) {
      addLog('Request is empty. Please request at least one resource.', 'warning');
      return;
    }

    addLog(`Starting simulation for Process P${pid} Request: [${request.join(', ')}]`, 'info');
    setSimStep('CHECK_NEED');

    // 1. Check if Request <= Need
    await new Promise(r => setTimeout(r, 800));
    let canProceed = true;
    
    for (let i = 0; i < resources.length; i++) {
      const r = resources[i];
      const need = getNeed(pIndex, r);
      if (request[i] > need) {
        addLog(`Error: Request for ${r} (${request[i]}) > Need (${need})`, 'error');
        canProceed = false;
        break;
      }
    }

    if (!canProceed) {
      setSimStep('RESULT');
      return;
    }
    addLog('Check passed: Request <= Need', 'success');
    setSimStep('CHECK_AVAILABLE');

    // 2. Check if Request <= Available
    await new Promise(r => setTimeout(r, 800));
    const available = resources.map(r => deadlock.available.get(r) || 0);
    
    for (let i = 0; i < resources.length; i++) {
      if (request[i] > available[i]) {
        addLog(`Error: Request for ${resources[i]} (${request[i]}) > Available (${available[i]})`, 'error');
        addLog(`Process P${pid} must wait.`, 'warning');
        canProceed = false;
        break;
      }
    }

    if (!canProceed) {
      setSimStep('RESULT');
      return;
    }
    addLog('Check passed: Request <= Available', 'success');
    setSimStep('TENTATIVE_ALLOCATION');

    // 3. Tentative Allocation & Safety Algorithm
    await new Promise(r => setTimeout(r, 800));
    addLog('Simulating allocation to run Safety Algorithm...', 'info');
    setSimStep('SAFETY_CHECK');

    // Run Safety Algorithm (Simulation)
    const work = [...available];
    // Apply tentative allocation - reduce available by request
    for (let i = 0; i < resources.length; i++) {
      work[i] -= request[i];
    }
    
    // Calculate tentative allocation and need matrices
    const finish = new Array(processes.length).fill(false);
    const safeSequence: number[] = [];
    const steps: SafetyStep[] = [];

    // We need to simulate the state AFTER allocation
    // For the requesting process, Allocation += Request, Need -= Request
    
    let found = true;
    let iteration = 0;
    const MAX_ITERATIONS = processes.length * 2; // Prevent infinite loops
    
    while (found && iteration < MAX_ITERATIONS) {
      found = false;
      iteration++;
      
      for (let i = 0; i < processes.length; i++) {
        if (!finish[i]) {
          // Calculate the need for this process
          // If this is the requesting process, need is reduced by the request
          const currentNeed = resources.map((r, rIndex) => {
            let n = getNeed(i, r);
            if (i === pIndex) {
              n -= request[rIndex]; // Adjusted need after allocation
              // Need cannot be negative
              if (n < 0) n = 0;
            }
            return n;
          });

          // Check if this process can complete with current work
          let canAllocate = true;
          for (let j = 0; j < resources.length; j++) {
            if (currentNeed[j] > work[j]) {
              canAllocate = false;
              break;
            }
          }

          if (canAllocate) {
            // Process can finish
            // Calculate total allocation (including the tentative allocation for requesting process)
            const totalAllocation = resources.map((r, rIndex) => {
              let alloc = getMatrixValue(deadlock.allocated, r, i);
              if (i === pIndex) {
                alloc += request[rIndex]; // Add the request to allocation
              }
              return alloc;
            });

            // Work += Allocation (process releases all resources)
            for (let j = 0; j < resources.length; j++) {
              work[j] += totalAllocation[j];
            }
            
            finish[i] = true;
            safeSequence.push(processes[i].pid);
            found = true;
            
            const step: SafetyStep = {
              processIndex: i,
              workBefore: work.map((w, idx) => w - totalAllocation[idx]), // Work before adding allocation
              need: currentNeed,
              canAllocate: true,
              workAfter: [...work]
            };
            steps.push(step);
            addLog(`P${processes[i].pid} can finish. Need: [${currentNeed.join(', ')}] <= Work. New Work: [${work.join(', ')}]`, 'success');
            break; // Found one process, restart the loop
          }
        }
      }
    }

    setSafetySteps(steps);
    const isSafe = finish.every(f => f);
    setSimulationResult({ safe: isSafe, sequence: safeSequence });
    setSimStep('RESULT');

    if (isSafe) {
      addLog(`SAFE STATE! Safe Sequence: < ${safeSequence.map(p => `P${p}`).join(', ')} >`, 'success');
      addLog('Request can be granted immediately.', 'success');
    } else {
      addLog('UNSAFE STATE! Granting request leads to deadlock.', 'error');
    }
  };

  return (
    <div className="h-full flex flex-col gap-6">
      {/* Header / Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-zinc-900/30 p-4 rounded-xl border border-zinc-800/50">
        <div className="flex items-center gap-4">
          <div className="p-2 bg-blue-500/10 rounded-lg border border-blue-500/20">
            <Shield className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <h2 className="font-bold text-lg">Banker's Algorithm</h2>
            <p className="text-sm text-zinc-400">Deadlock Avoidance & Safety Check</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={resetSimulation}
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-medium transition-colors flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>
      </div>

      <div className="flex-1 grid lg:grid-cols-3 gap-6 min-h-0">
        {/* Left Column: Matrices */}
        <div className="lg:col-span-2 space-y-6 overflow-y-auto pr-2">
          
          {/* Available Resources */}
          <div className="bg-zinc-900/30 rounded-xl border border-zinc-800/50 p-6">
            <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-4">Available Resources</h3>
            <div className="flex gap-4">
              {resources.map(r => (
                <div key={r} className="flex-1 bg-zinc-800/50 rounded-lg p-4 border border-zinc-700/50 text-center">
                  <div className="text-2xl font-black text-white mb-1">{deadlock.available.get(r) || 0}</div>
                  <div className="text-xs font-bold text-zinc-500">{r}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Matrices Grid */}
          <div className="grid md:grid-cols-3 gap-4">
            {/* Allocation Matrix */}
            <div className="bg-zinc-900/30 rounded-xl border border-zinc-800/50 p-4">
              <h3 className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Database className="w-3 h-3" /> Allocation
              </h3>
              <div className="space-y-2">
                <div className="grid gap-2 text-xs font-mono text-zinc-500 mb-2 border-b border-zinc-800 pb-2" style={{ gridTemplateColumns: `auto repeat(${resources.length}, 1fr)` }}>
                  <div>PID</div>
                  {resources.map(r => <div key={r} className="text-center">{r}</div>)}
                </div>
                {processes.map((p, i) => (
                  <div key={p.pid} className={`grid gap-2 text-sm font-mono items-center p-1 rounded ${highlightedRow === i ? 'bg-blue-500/20' : ''}`} style={{ gridTemplateColumns: `auto repeat(${resources.length}, 1fr)` }}>
                    <div className="font-bold text-zinc-300">P{p.pid}</div>
                    {resources.map(r => (
                      <div key={r} className="text-center text-zinc-400">
                        {getMatrixValue(deadlock.allocated, r, i)}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Maximum Matrix */}
            <div className="bg-zinc-900/30 rounded-xl border border-zinc-800/50 p-4">
              <h3 className="text-xs font-bold text-purple-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Database className="w-3 h-3" /> Maximum
              </h3>
              <div className="space-y-2">
                <div className="grid gap-2 text-xs font-mono text-zinc-500 mb-2 border-b border-zinc-800 pb-2" style={{ gridTemplateColumns: `auto repeat(${resources.length}, 1fr)` }}>
                  <div>PID</div>
                  {resources.map(r => <div key={r} className="text-center">{r}</div>)}
                </div>
                {processes.map((p, i) => (
                  <div key={p.pid} className="grid gap-2 text-sm font-mono items-center p-1" style={{ gridTemplateColumns: `auto repeat(${resources.length}, 1fr)` }}>
                    <div className="font-bold text-zinc-300">P{p.pid}</div>
                    {resources.map(r => (
                      <div key={r} className="text-center text-zinc-400">
                        {getMatrixValue(deadlock.maximum, r, i)}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Need Matrix */}
            <div className="bg-zinc-900/30 rounded-xl border border-zinc-800/50 p-4">
              <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Database className="w-3 h-3" /> Need
              </h3>
              <div className="space-y-2">
                <div className="grid gap-2 text-xs font-mono text-zinc-500 mb-2 border-b border-zinc-800 pb-2" style={{ gridTemplateColumns: `auto repeat(${resources.length}, 1fr)` }}>
                  <div>PID</div>
                  {resources.map(r => <div key={r} className="text-center">{r}</div>)}
                </div>
                {processes.map((p, i) => (
                  <div key={p.pid} className="grid gap-2 text-sm font-mono items-center p-1" style={{ gridTemplateColumns: `auto repeat(${resources.length}, 1fr)` }}>
                    <div className="font-bold text-zinc-300">P{p.pid}</div>
                    {resources.map(r => (
                      <div key={r} className="text-center text-zinc-400">
                        {getNeed(i, r)}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Controls & Logs */}
        <div className="space-y-6 flex flex-col">
          
          {/* Request Form */}
          <div className="bg-zinc-900/30 rounded-xl border border-zinc-800/50 p-6">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-blue-400" />
              Resource Request
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs text-zinc-500 font-bold uppercase mb-1.5 block">Process</label>
                <select 
                  value={selectedPid}
                  onChange={(e) => setSelectedPid(e.target.value)}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                >
                  <option value="">Select Process...</option>
                  {processes.map(p => (
                    <option key={p.pid} value={p.pid}>Process P{p.pid}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {resources.map(r => (
                  <div key={r}>
                    <label className="text-xs text-zinc-500 font-bold uppercase mb-1.5 block">{r}</label>
                    <input
                      type="number"
                      min="0"
                      value={requestVector[r] || 0}
                      onChange={(e) => setRequestVector(prev => ({ ...prev, [r]: parseInt(e.target.value) || 0 }))}
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    />
                  </div>
                ))}
              </div>

              <button
                onClick={runSimulation}
                disabled={!selectedPid || simStep !== 'IDLE'}
                className={`w-full py-3 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                  !selectedPid || simStep !== 'IDLE'
                    ? 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20'
                }`}
              >
                {simStep === 'IDLE' ? (
                  <>
                    <Play className="w-4 h-4" /> Run Safety Check
                  </>
                ) : (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Simulating...
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Simulation Log */}
          <div className="flex-1 bg-zinc-900/30 rounded-xl border border-zinc-800/50 p-4 flex flex-col min-h-[200px]">
            <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-3">Simulation Log</h3>
            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-2">
              <AnimatePresence mode="popLayout">
                {logs.map((log, i) => (
                  <motion.div
                    key={log.timestamp + i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`text-xs p-2 rounded border ${
                      log.type === 'error' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
                      log.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                      log.type === 'warning' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
                      'bg-zinc-800/50 border-zinc-700/50 text-zinc-300'
                    }`}
                  >
                    {log.message}
                  </motion.div>
                ))}
                {logs.length === 0 && (
                  <div className="text-zinc-600 text-xs italic text-center py-8">
                    Ready to simulate...
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
