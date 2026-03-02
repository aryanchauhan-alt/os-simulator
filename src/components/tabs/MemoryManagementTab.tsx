'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { OSSimulatorState } from '@/lib/types';
import { HardDrive, Play, RotateCcw, AlertCircle, CheckCircle2, Layers, Plus } from 'lucide-react';

interface MemoryManagementTabProps {
  state: OSSimulatorState;
}

type PageReplacementAlgorithm = 'FIFO' | 'LRU' | 'Optimal';

interface SimulationStep {
  pageReference: number;
  frames: (number | null)[];
  isPageFault: boolean;
  replacedPage?: number;
  replacedFrameIndex?: number;
}

export default function MemoryManagementTab({ state }: MemoryManagementTabProps) {
  const [algorithm, setAlgorithm] = useState<PageReplacementAlgorithm>('FIFO');
  const [numFrames, setNumFrames] = useState(3);
  const [referenceString, setReferenceString] = useState('7,0,1,2,0,3,0,4,2,3,0,3,2');
  const [simulationSteps, setSimulationSteps] = useState<SimulationStep[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  
  const pageFaults = simulationSteps.filter(s => s.isPageFault).length;
  const pageHits = simulationSteps.length - pageFaults;
  const hitRatio = simulationSteps.length > 0 ? ((pageHits / simulationSteps.length) * 100).toFixed(1) : '0.0';

  const runSimulation = () => {
    const pages = referenceString.split(',').map(p => parseInt(p.trim())).filter(p => !isNaN(p));
    if (pages.length === 0) return;

    const steps: SimulationStep[] = [];
    const frames: (number | null)[] = new Array(numFrames).fill(null);
    let nextFrameToReplace = 0; // For FIFO
    const accessOrder: number[] = []; // For LRU

    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      const pageInFrames = frames.indexOf(page);

      if (pageInFrames !== -1) {
        // Page hit
        if (algorithm === 'LRU') {
          const idx = accessOrder.indexOf(pageInFrames);
          if (idx !== -1) accessOrder.splice(idx, 1);
          accessOrder.push(pageInFrames);
        }
        steps.push({
          pageReference: page,
          frames: [...frames],
          isPageFault: false
        });
      } else {
        // Page fault
        const emptyFrameIndex = frames.indexOf(null);
        let replacedPage: number | undefined;
        let replacedFrameIndex: number;

        if (emptyFrameIndex !== -1) {
          // Empty frame available
          frames[emptyFrameIndex] = page;
          replacedFrameIndex = emptyFrameIndex;
          if (algorithm === 'LRU') {
            accessOrder.push(emptyFrameIndex);
          }
        } else {
          // Need to replace a page
          switch (algorithm) {
            case 'FIFO':
              replacedFrameIndex = nextFrameToReplace;
              replacedPage = frames[replacedFrameIndex] ?? undefined;
              frames[replacedFrameIndex] = page;
              nextFrameToReplace = (nextFrameToReplace + 1) % numFrames;
              break;

            case 'LRU':
              replacedFrameIndex = accessOrder.shift() ?? 0;
              replacedPage = frames[replacedFrameIndex] ?? undefined;
              frames[replacedFrameIndex] = page;
              accessOrder.push(replacedFrameIndex);
              break;

            case 'Optimal':
              // Find the page that will not be used for the longest time
              let farthest = -1;
              replacedFrameIndex = 0;
              
              for (let j = 0; j < numFrames; j++) {
                let nextUse = -1;
                for (let k = i + 1; k < pages.length; k++) {
                  if (pages[k] === frames[j]) {
                    nextUse = k;
                    break;
                  }
                }
                if (nextUse === -1) {
                  // This page will never be used again
                  replacedFrameIndex = j;
                  break;
                }
                if (nextUse > farthest) {
                  farthest = nextUse;
                  replacedFrameIndex = j;
                }
              }
              
              replacedPage = frames[replacedFrameIndex] ?? undefined;
              frames[replacedFrameIndex] = page;
              break;
          }
        }

        steps.push({
          pageReference: page,
          frames: [...frames],
          isPageFault: true,
          replacedPage,
          replacedFrameIndex
        });
      }
    }

    setSimulationSteps(steps);
    setCurrentStep(0);
    setIsSimulating(true);
  };

  const handleReset = () => {
    setSimulationSteps([]);
    setCurrentStep(0);
    setIsSimulating(false);
  };

  const handleAddSample = () => {
    const samples = [
      '7,0,1,2,0,3,0,4,2,3,0,3,2',
      '1,2,3,4,1,2,5,1,2,3,4,5',
      '0,1,2,3,0,1,4,0,1,2,3,4',
      '7,0,1,2,0,3,0,4,2,3,0,3,2,1,2,0,1,7,0,1'
    ];
    const randomSample = samples[Math.floor(Math.random() * samples.length)];
    setReferenceString(randomSample);
  };

  useEffect(() => {
    if (isSimulating && currentStep < simulationSteps.length) {
      const timer = setTimeout(() => {
        setCurrentStep(prev => prev + 1);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [isSimulating, currentStep, simulationSteps.length]);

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
            {(['FIFO', 'LRU', 'Optimal'] as PageReplacementAlgorithm[]).map(algo => (
              <button
                key={algo}
                onClick={() => setAlgorithm(algo)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                  algorithm === algo
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700/50'
                }`}
              >
                {algo}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-zinc-400">Frames:</label>
            <input
              type="number"
              min="1"
              max="8"
              value={numFrames}
              onChange={(e) => setNumFrames(parseInt(e.target.value) || 1)}
              className="w-16 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleAddSample}
            className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 font-semibold hover:bg-zinc-700 transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Sample
          </button>
          <button
            onClick={runSimulation}
            disabled={isSimulating}
            className={`px-5 py-2.5 rounded-xl font-semibold transition-all shadow-lg flex items-center gap-2 ${ 
              isSimulating 
                ? 'bg-zinc-700 text-zinc-500 cursor-not-allowed'
                : 'bg-emerald-600 text-white hover:bg-emerald-500'
            }`}
          >
            <Play className="w-4 h-4" />
            Simulate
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

      {/* Reference String Input */}
      <div className="bg-zinc-900/30 rounded-2xl border border-zinc-800/50 p-6">
        <label className="text-sm text-zinc-400 font-semibold mb-2 block">Page Reference String (comma-separated)</label>
        <input
          type="text"
          value={referenceString}
          onChange={(e) => setReferenceString(e.target.value)}
          placeholder="e.g., 7,0,1,2,0,3,0,4,2,3,0,3,2"
          className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard 
          label="Total References" 
          value={simulationSteps.length} 
          icon={HardDrive}
          color="blue"
        />
        <StatCard 
          label="Page Faults" 
          value={pageFaults} 
          icon={AlertCircle}
          color="red"
        />
        <StatCard 
          label="Page Hits" 
          value={pageHits} 
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard 
          label="Hit Ratio" 
          value={`${hitRatio}%`} 
          icon={CheckCircle2}
          color="amber"
        />
      </div>

      {/* Simulation Visualization */}
      <div className="flex-1 bg-zinc-900/30 rounded-2xl border border-zinc-800/50 p-6 overflow-auto">
        <h3 className="text-zinc-300 font-semibold mb-4 text-lg flex items-center gap-2">
          <Layers className="w-5 h-5 text-blue-400" />
          Page Replacement Simulation
        </h3>
        
        {simulationSteps.length === 0 ? (
          <div className="flex items-center justify-center h-48 text-zinc-500">
            Configure settings and click Simulate to begin
          </div>
        ) : (
          <div className="space-y-1">
            {/* Header */}
            <div className="grid gap-2 mb-3 pb-2 border-b border-zinc-800" style={{ gridTemplateColumns: `120px repeat(${simulationSteps.length}, 60px)` }}>
              <div className="text-xs text-zinc-500 font-bold">Frames</div>
              {simulationSteps.map((step, i) => (
                <div key={i} className={`text-xs text-center font-bold transition-all ${i < currentStep ? 'text-blue-400' : 'text-zinc-600'}`}>
                  {step.pageReference}
                </div>
              ))}
            </div>

            {/* Frame Rows */}
            {Array.from({ length: numFrames }).map((_, frameIdx) => (
              <div key={frameIdx} className="grid gap-2 items-center" style={{ gridTemplateColumns: `120px repeat(${simulationSteps.length}, 60px)` }}>
                <div className="text-sm text-zinc-400 font-mono">Frame {frameIdx}</div>
                {simulationSteps.map((step, stepIdx) => {
                  const page = step.frames[frameIdx];
                  const isActive = stepIdx < currentStep;
                  const isNewPage = step.isPageFault && step.replacedFrameIndex === frameIdx && stepIdx < currentStep;
                  
                  return (
                    <motion.div
                      key={stepIdx}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ 
                        scale: isActive ? 1 : 0.8, 
                        opacity: isActive ? 1 : 0.3 
                      }}
                      className={`h-12 rounded-lg border-2 flex items-center justify-center font-bold text-sm transition-all ${
                        !isActive ? 'bg-zinc-800/30 border-zinc-700/30 text-zinc-600' :
                        isNewPage ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' :
                        page !== null ? 'bg-blue-500/20 border-blue-500/50 text-blue-400' :
                        'bg-zinc-800/50 border-zinc-700/50 text-zinc-600'
                      }`}
                    >
                      {page !== null ? page : '-'}
                    </motion.div>
                  );
                })}
              </div>
            ))}

            {/* Fault Indicator */}
            <div className="grid gap-2 mt-3 pt-2 border-t border-zinc-800" style={{ gridTemplateColumns: `120px repeat(${simulationSteps.length}, 60px)` }}>
              <div className="text-xs text-zinc-500 font-bold">Fault?</div>
              {simulationSteps.map((step, i) => (
                <div key={i} className={`text-xs text-center font-bold ${i < currentStep ? (step.isPageFault ? 'text-red-400' : 'text-emerald-400') : 'text-zinc-600'}`}>
                  {i < currentStep ? (step.isPageFault ? 'F' : 'H') : '-'}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color }: { label: string, value: string | number, icon: any, color: string }) {
  const colors: Record<string, string> = {
    blue: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
    red: 'text-red-400 bg-red-500/10 border-red-500/20',
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  };

  return (
    <div className={`p-4 rounded-xl border ${colors[color]} flex items-center gap-4`}>
      <div className={`p-2 rounded-lg bg-black/20`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <div className="text-xs opacity-70 uppercase tracking-wider">{label}</div>
        <div className="text-xl font-bold font-mono">{value}</div>
      </div>
    </div>
  );
}
