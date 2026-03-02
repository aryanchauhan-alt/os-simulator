'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { OSSimulatorState } from '@/lib/types';
import { Disc, Play, Pause, RotateCcw, SkipForward, Plus, ArrowRight, ArrowLeft, HardDrive, Clock, BarChart2 } from 'lucide-react';

interface DiskSchedulingTabProps {
  state: OSSimulatorState;
}

type DiskAlgorithm = 'FCFS' | 'SSTF' | 'SCAN' | 'C-SCAN' | 'LOOK' | 'C-LOOK';

interface DiskRequest {
  cylinder: number;
  order: number;
}

interface SimulationStep {
  from: number;
  to: number;
  seekDistance: number;
  waitTime: number;
}

export default function DiskSchedulingTab({ state }: DiskSchedulingTabProps) {
  const [algorithm, setAlgorithm] = useState<DiskAlgorithm>('FCFS');
  const [headPosition, setHeadPosition] = useState(50);
  const [requestQueue, setRequestQueue] = useState('45, 21, 76, 150, 92, 130, 180, 20, 67');
  const [direction, setDirection] = useState<'left' | 'right'>('right');
  const [diskSize, setDiskSize] = useState(200);
  const [showAlgorithmPanel, setShowAlgorithmPanel] = useState(true);
  
  const [simulationSteps, setSimulationSteps] = useState<SimulationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [totalSeekTime, setTotalSeekTime] = useState(0);

  const algorithms: DiskAlgorithm[] = ['FCFS', 'SSTF', 'SCAN', 'C-SCAN', 'LOOK', 'C-LOOK'];

  const runSimulation = () => {
    const requests = requestQueue
      .split(',')
      .map(r => parseInt(r.trim()))
      .filter(r => !isNaN(r) && r >= 0 && r < diskSize);

    if (requests.length === 0) return;

    const steps: SimulationStep[] = [];
    let currentPos = headPosition;
    let totalSeek = 0;
    let unserviced = [...requests];
    let currentDir = direction;

    switch (algorithm) {
      case 'FCFS':
        unserviced.forEach((req, idx) => {
          const seekDist = Math.abs(currentPos - req);
          steps.push({
            from: currentPos,
            to: req,
            seekDistance: seekDist,
            waitTime: totalSeek
          });
          totalSeek += seekDist;
          currentPos = req;
        });
        break;

      case 'SSTF':
        while (unserviced.length > 0) {
          let nearest = 0;
          let minDist = Math.abs(currentPos - unserviced[0]);
          
          for (let i = 1; i < unserviced.length; i++) {
            const dist = Math.abs(currentPos - unserviced[i]);
            if (dist < minDist) {
              minDist = dist;
              nearest = i;
            }
          }
          
          const next = unserviced[nearest];
          steps.push({
            from: currentPos,
            to: next,
            seekDistance: minDist,
            waitTime: totalSeek
          });
          totalSeek += minDist;
          currentPos = next;
          unserviced.splice(nearest, 1);
        }
        break;

      case 'SCAN':
        const scanRequests = [...unserviced].sort((a, b) => a - b);
        const scanRight: number[] = [];
        const scanLeft: number[] = [];
        
        scanRequests.forEach(req => {
          if (req >= currentPos) scanRight.push(req);
          else scanLeft.push(req);
        });
        
        if (currentDir === 'right') {
          scanRight.forEach(req => {
            const seekDist = Math.abs(currentPos - req);
            steps.push({ from: currentPos, to: req, seekDistance: seekDist, waitTime: totalSeek });
            totalSeek += seekDist;
            currentPos = req;
          });
          
          if (scanRight.length > 0) {
            const seekToEnd = (diskSize - 1) - currentPos;
            steps.push({ from: currentPos, to: diskSize - 1, seekDistance: seekToEnd, waitTime: totalSeek });
            totalSeek += seekToEnd;
            currentPos = diskSize - 1;
          }
          
          scanLeft.reverse().forEach(req => {
            const seekDist = Math.abs(currentPos - req);
            steps.push({ from: currentPos, to: req, seekDistance: seekDist, waitTime: totalSeek });
            totalSeek += seekDist;
            currentPos = req;
          });
        } else {
          scanLeft.reverse().forEach(req => {
            const seekDist = Math.abs(currentPos - req);
            steps.push({ from: currentPos, to: req, seekDistance: seekDist, waitTime: totalSeek });
            totalSeek += seekDist;
            currentPos = req;
          });
          
          if (scanLeft.length > 0) {
            steps.push({ from: currentPos, to: 0, seekDistance: currentPos, waitTime: totalSeek });
            totalSeek += currentPos;
            currentPos = 0;
          }
          
          scanRight.forEach(req => {
            const seekDist = Math.abs(currentPos - req);
            steps.push({ from: currentPos, to: req, seekDistance: seekDist, waitTime: totalSeek });
            totalSeek += seekDist;
            currentPos = req;
          });
        }
        break;

      case 'C-SCAN':
        const cscanRequests = [...unserviced].sort((a, b) => a - b);
        const cscanRight: number[] = [];
        const cscanLeft: number[] = [];
        
        cscanRequests.forEach(req => {
          if (req >= currentPos) cscanRight.push(req);
          else cscanLeft.push(req);
        });
        
        cscanRight.forEach(req => {
          const seekDist = Math.abs(currentPos - req);
          steps.push({ from: currentPos, to: req, seekDistance: seekDist, waitTime: totalSeek });
          totalSeek += seekDist;
          currentPos = req;
        });
        
        if (cscanRight.length > 0) {
          const seekToEnd = (diskSize - 1) - currentPos;
          steps.push({ from: currentPos, to: diskSize - 1, seekDistance: seekToEnd, waitTime: totalSeek });
          totalSeek += seekToEnd;
          currentPos = diskSize - 1;
          
          steps.push({ from: currentPos, to: 0, seekDistance: diskSize - 1, waitTime: totalSeek });
          totalSeek += diskSize - 1;
          currentPos = 0;
        }
        
        cscanLeft.forEach(req => {
          const seekDist = Math.abs(currentPos - req);
          steps.push({ from: currentPos, to: req, seekDistance: seekDist, waitTime: totalSeek });
          totalSeek += seekDist;
          currentPos = req;
        });
        break;

      case 'LOOK':
        const lookRequests = [...unserviced].sort((a, b) => a - b);
        const lookRight: number[] = [];
        const lookLeft: number[] = [];
        
        lookRequests.forEach(req => {
          if (req >= currentPos) lookRight.push(req);
          else lookLeft.push(req);
        });
        
        if (currentDir === 'right') {
          lookRight.forEach(req => {
            const seekDist = Math.abs(currentPos - req);
            steps.push({ from: currentPos, to: req, seekDistance: seekDist, waitTime: totalSeek });
            totalSeek += seekDist;
            currentPos = req;
          });
          
          lookLeft.reverse().forEach(req => {
            const seekDist = Math.abs(currentPos - req);
            steps.push({ from: currentPos, to: req, seekDistance: seekDist, waitTime: totalSeek });
            totalSeek += seekDist;
            currentPos = req;
          });
        } else {
          lookLeft.reverse().forEach(req => {
            const seekDist = Math.abs(currentPos - req);
            steps.push({ from: currentPos, to: req, seekDistance: seekDist, waitTime: totalSeek });
            totalSeek += seekDist;
            currentPos = req;
          });
          
          lookRight.forEach(req => {
            const seekDist = Math.abs(currentPos - req);
            steps.push({ from: currentPos, to: req, seekDistance: seekDist, waitTime: totalSeek });
            totalSeek += seekDist;
            currentPos = req;
          });
        }
        break;

      case 'C-LOOK':
        const clookRequests = [...unserviced].sort((a, b) => a - b);
        const clookRight: number[] = [];
        const clookLeft: number[] = [];
        
        clookRequests.forEach(req => {
          if (req >= currentPos) clookRight.push(req);
          else clookLeft.push(req);
        });
        
        clookRight.forEach(req => {
          const seekDist = Math.abs(currentPos - req);
          steps.push({ from: currentPos, to: req, seekDistance: seekDist, waitTime: totalSeek });
          totalSeek += seekDist;
          currentPos = req;
        });
        
        if (clookRight.length > 0 && clookLeft.length > 0) {
          const jumpDist = Math.abs(currentPos - clookLeft[0]);
          steps.push({ from: currentPos, to: clookLeft[0], seekDistance: jumpDist, waitTime: totalSeek });
          totalSeek += jumpDist;
          currentPos = clookLeft[0];
          clookLeft.shift();
        }
        
        clookLeft.forEach(req => {
          const seekDist = Math.abs(currentPos - req);
          steps.push({ from: currentPos, to: req, seekDistance: seekDist, waitTime: totalSeek });
          totalSeek += seekDist;
          currentPos = req;
        });
        break;
    }

    setSimulationSteps(steps);
    setTotalSeekTime(totalSeek);
    setCurrentStep(0);
  };

  const handleReset = () => {
    setSimulationSteps([]);
    setCurrentStep(0);
    setIsPlaying(false);
    setTotalSeekTime(0);
  };

  const handleStep = () => {
    if (currentStep < simulationSteps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      setIsPlaying(false);
    }
  };

  useEffect(() => {
    if (isPlaying && currentStep < simulationSteps.length - 1) {
      const timer = setTimeout(() => {
        setCurrentStep(prev => prev + 1);
      }, 2500);
      return () => clearTimeout(timer);
    } else if (currentStep >= simulationSteps.length - 1) {
      setIsPlaying(false);
    }
  }, [isPlaying, currentStep, simulationSteps.length]);

  const currentHeadPos = currentStep < simulationSteps.length 
    ? simulationSteps[currentStep].to 
    : headPosition;

  const requests = requestQueue
    .split(',')
    .map(r => parseInt(r.trim()))
    .filter(r => !isNaN(r) && r >= 0 && r < diskSize);

  return (
    <div className="h-full flex gap-4">
      {/* Main Content */}
      <div className="flex-1 flex flex-col gap-6 min-w-0">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-zinc-900/50 p-5 rounded-2xl border border-zinc-800 backdrop-blur-sm shadow-lg">
        <div className="flex items-center gap-4 flex-wrap">
          <button
            onClick={() => setShowAlgorithmPanel(!showAlgorithmPanel)}
            className="p-2 rounded-lg bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 transition-colors"
            title="Toggle algorithm panel"
          >
            {showAlgorithmPanel ? '→' : '←'}
          </button>
          <div className="flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-purple-400" />
            <span className="font-semibold text-white text-lg">Algorithm</span>
          </div>
          <div className="flex bg-zinc-800 rounded-xl p-1">
            {algorithms.map(algo => (
              <button
                key={algo}
                onClick={() => setAlgorithm(algo)}
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition-all ${
                  algorithm === algo
                    ? 'bg-purple-600 text-white shadow-lg'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700/50'
                }`}
              >
                {algo}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={runSimulation}
            disabled={isPlaying}
            className={`px-5 py-2.5 rounded-xl font-semibold transition-all shadow-lg flex items-center gap-2 ${ 
              isPlaying 
                ? 'bg-zinc-700 text-zinc-500 cursor-not-allowed'
                : 'bg-emerald-600 text-white hover:bg-emerald-500'
            }`}
          >
            <Play className="w-4 h-4" />
            Simulate
          </button>
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            disabled={simulationSteps.length === 0}
            className={`px-5 py-2.5 rounded-xl font-semibold transition-all shadow-lg flex items-center gap-2 ${
              simulationSteps.length === 0
                ? 'bg-zinc-700 text-zinc-500 cursor-not-allowed'
                : isPlaying
                ? 'bg-amber-600 text-white hover:bg-amber-500'
                : 'bg-blue-600 text-white hover:bg-blue-500'
            }`}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            onClick={handleStep}
            disabled={simulationSteps.length === 0 || currentStep >= simulationSteps.length - 1}
            className="px-5 py-2.5 rounded-xl bg-zinc-800 text-white font-semibold hover:bg-zinc-700 transition-colors flex items-center gap-2 disabled:bg-zinc-900 disabled:text-zinc-600 disabled:cursor-not-allowed"
          >
            <SkipForward className="w-4 h-4" />
            Step
          </button>
          <button
            onClick={handleReset}
            className="px-5 py-2.5 rounded-xl bg-red-500 text-white font-semibold hover:bg-red-400 transition-colors flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>
      </div>

      {/* Configuration */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-zinc-900/30 rounded-2xl border border-zinc-800/50 p-4">
          <label className="text-sm text-zinc-400 font-semibold mb-2 block">Initial Head Position</label>
          <input
            type="number"
            min="0"
            max={diskSize - 1}
            value={headPosition}
            onChange={(e) => setHeadPosition(parseInt(e.target.value) || 0)}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
          />
        </div>
        <div className="bg-zinc-900/30 rounded-2xl border border-zinc-800/50 p-4">
          <label className="text-sm text-zinc-400 font-semibold mb-2 block">Initial Direction</label>
          <select
            value={direction}
            onChange={(e) => setDirection(e.target.value as 'left' | 'right')}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
          >
            <option value="right">Right →</option>
            <option value="left">Left ←</option>
          </select>
        </div>
        <div className="bg-zinc-900/30 rounded-2xl border border-zinc-800/50 p-4">
          <label className="text-sm text-zinc-400 font-semibold mb-2 block">Disk Size (Cylinders)</label>
          <input
            type="number"
            min="50"
            max="500"
            value={diskSize}
            onChange={(e) => setDiskSize(parseInt(e.target.value) || 200)}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
          />
        </div>
      </div>

      {/* Request Queue Input */}
      <div className="bg-zinc-900/30 rounded-2xl border border-zinc-800/50 p-6">
        <label className="text-sm text-zinc-400 font-semibold mb-2 block">Request Queue (comma-separated cylinder numbers)</label>
        <input
          type="text"
          value={requestQueue}
          onChange={(e) => setRequestQueue(e.target.value)}
          placeholder="e.g., 45, 21, 76, 150, 92, 130, 180, 20, 67"
          className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard 
          label="Total Seek Time" 
          value={totalSeekTime} 
          icon={Clock}
          color="purple"
        />
        <StatCard 
          label="Current Step" 
          value={`${currentStep + 1}/${simulationSteps.length || 0}`} 
          icon={BarChart2}
          color="blue"
        />
        <StatCard 
          label="Requests" 
          value={requests.length} 
          icon={Disc}
          color="emerald"
        />
        <StatCard 
          label="Avg Seek" 
          value={simulationSteps.length > 0 ? (totalSeekTime / simulationSteps.length).toFixed(1) : 0} 
          icon={BarChart2}
          color="amber"
        />
      </div>

      {/* Disk Track Visualization */}
      <div className="flex-1 bg-zinc-900/30 rounded-2xl border border-zinc-800/50 p-4 flex flex-col justify-center overflow-x-auto min-h-[180px]">
        <h3 className="text-zinc-200 font-semibold mb-4 text-sm flex items-center gap-2">
          <Disc className="w-4 h-4 text-purple-400" />
          Disk Arm Movement ({algorithm})
          {(algorithm === 'SCAN' || algorithm === 'C-SCAN') && (
            <span className="text-xs text-purple-400 ml-2">
              {direction === 'right' ? '→' : '←'} {direction}
            </span>
          )}
        </h3>
        
        <div className="relative min-w-[600px]">
          {/* Track Line */}
          <div className="relative h-1.5 bg-gradient-to-r from-zinc-700 via-zinc-600 to-zinc-700 rounded-full shadow-inner border border-zinc-700">
            {/* Cylinder Markers - Only show 5 to prevent overlap */}
            {Array.from({ length: 5 }, (_, i) => {
              const cylinder = Math.floor((i / 4) * (diskSize - 1));
              return (
                <div 
                  key={cylinder} 
                  className="absolute -top-5 -translate-x-1/2 flex flex-col items-center" 
                  style={{ left: `${(cylinder / (diskSize - 1)) * 100}%` }}
                >
                  <span className="text-[11px] text-zinc-400 font-mono font-semibold mb-0.5">{cylinder}</span>
                  <div className="h-3 w-px bg-zinc-600" />
                </div>
              );
            })}

            {/* Request Markers */}
            {requests.map((req, i) => {
              const isServiced = simulationSteps.slice(0, currentStep + 1).some(s => s.to === req);
              return (
                <motion.div
                  key={`${req}-${i}`}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border-2 z-10 transition-colors shadow-md ${
                    isServiced 
                      ? 'bg-emerald-400 border-emerald-300' 
                      : 'bg-blue-400 border-blue-300'
                  }`}
                  style={{ left: `${(req / (diskSize - 1)) * 100}%` }}
                >
                  <div className="absolute top-3 left-1/2 -translate-x-1/2 text-[10px] font-mono font-semibold text-zinc-400 whitespace-nowrap bg-zinc-900/80 px-1 rounded">
                    {req}
                  </div>
                </motion.div>
              );
            })}

            {/* Disk Head */}
            <motion.div
              animate={{ left: `${(currentHeadPos / (diskSize - 1)) * 100}%` }}
              transition={{ duration: 1.8, ease: "easeInOut" }}
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20"
            >
              <div className="relative">
                <div className="w-5 h-5 bg-purple-500 rounded-full border-2 border-white shadow-[0_0_20px_rgba(168,85,247,0.8)] flex items-center justify-center">
                  <div className="w-1.5 h-1.5 bg-white rounded-full" />
                </div>
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 text-xs font-bold text-purple-300 whitespace-nowrap bg-purple-900/70 px-2 py-0.5 rounded border border-purple-500">
                  {currentHeadPos}
                </div>
              </div>
            </motion.div>

            {/* Movement Path */}
            {currentStep < simulationSteps.length && (
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.5 }}
                className="absolute top-1/2 -translate-y-1/2 h-2 bg-gradient-to-r from-purple-500/50 to-purple-400/50 origin-left rounded-full"
                style={{
                  left: `${(simulationSteps[currentStep].from / (diskSize - 1)) * 100}%`,
                  width: `${Math.abs(simulationSteps[currentStep].to - simulationSteps[currentStep].from) / (diskSize - 1) * 100}%`
                }}
              />
            )}
          </div>
        </div>

        {/* Current Movement Info */}
        {currentStep < simulationSteps.length && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 bg-zinc-800/50 rounded-xl p-4 border border-zinc-700/50"
          >
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-6">
                <div className="text-sm">
                  <span className="text-zinc-500">From:</span>
                  <span className="text-white font-bold font-mono ml-2">{simulationSteps[currentStep].from}</span>
                </div>
                <ArrowRight className="w-5 h-5 text-purple-400" />
                <div className="text-sm">
                  <span className="text-zinc-500">To:</span>
                  <span className="text-white font-bold font-mono ml-2">{simulationSteps[currentStep].to}</span>
                </div>
                <div className="text-sm">
                  <span className="text-zinc-500">Seek Distance:</span>
                  <span className="text-emerald-400 font-bold font-mono ml-2">{simulationSteps[currentStep].seekDistance}</span>
                </div>
                <div className="text-sm">
                  <span className="text-zinc-500">Wait Time:</span>
                  <span className="text-amber-400 font-bold font-mono ml-2">{simulationSteps[currentStep].waitTime}</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Execution Timeline Table */}
      {simulationSteps.length > 0 && (
        <div className="bg-zinc-900/40 rounded-2xl border border-zinc-800/60 p-6">
          <h3 className="text-lg font-semibold text-zinc-200 mb-4 flex items-center gap-2">
            <BarChart2 className="w-5 h-5" /> Execution Timeline
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-zinc-400 border-b border-zinc-800">
                <tr className="text-left">
                  <th className="py-3 px-4 font-semibold">Step</th>
                  <th className="py-3 px-4 font-semibold">From</th>
                  <th className="py-3 px-4 font-semibold">To</th>
                  <th className="py-3 px-4 font-semibold">Seek Distance</th>
                  <th className="py-3 px-4 font-semibold">Cumulative Seek</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50 text-zinc-200">
                {simulationSteps.map((step, idx) => {
                  const cumulativeSeek = simulationSteps.slice(0, idx + 1).reduce((sum, s) => sum + s.seekDistance, 0);
                  const isActive = idx === currentStep;
                  const isPast = idx < currentStep;
                  
                  return (
                    <tr key={idx} className={`${isActive ? 'bg-purple-500/10 text-white' : isPast ? 'text-zinc-400' : ''} hover:bg-zinc-800/30 transition-colors`}>
                      <td className="py-3 px-4 font-bold font-mono">{idx + 1}</td>
                      <td className="py-3 px-4 font-mono">{step.from}</td>
                      <td className="py-3 px-4 font-mono">{step.to}</td>
                      <td className="py-3 px-4 font-mono">{step.seekDistance}</td>
                      <td className="py-3 px-4 font-mono">{cumulativeSeek}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded-md text-xs font-semibold ${
                          isActive ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' :
                          isPast ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                          'bg-zinc-700/20 text-zinc-500 border border-zinc-700/30'
                        }`}>
                          {isActive ? 'ACTIVE' : isPast ? 'DONE' : 'PENDING'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </div>

      {/* Algorithm Info Sidebar */}
      <AnimatePresence>
      {showAlgorithmPanel && (
        <motion.div
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 300, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-zinc-900/50 rounded-2xl border border-zinc-800 p-4 overflow-hidden flex-shrink-0"
        >
          <h3 className="text-zinc-200 font-bold mb-4 text-sm flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-purple-400" />
            Algorithms Guide
          </h3>
          <div className="space-y-3 overflow-y-auto max-h-full">
            <div className={`p-3 rounded-lg border transition-all cursor-pointer ${
              algorithm === 'FCFS' 
                ? 'bg-blue-500/20 border-blue-500/50' 
                : 'bg-zinc-800/50 border-zinc-700/50 hover:bg-zinc-800'
            }`} onClick={() => setAlgorithm('FCFS')}>
              <div className="font-bold text-blue-400 mb-1 text-sm">FCFS</div>
              <div className="text-xs text-zinc-400 leading-relaxed">
                First Come First Served. Processes requests in arrival order. Simple but may cause long seeks.
              </div>
            </div>
            
            <div className={`p-3 rounded-lg border transition-all cursor-pointer ${
              algorithm === 'SSTF' 
                ? 'bg-emerald-500/20 border-emerald-500/50' 
                : 'bg-zinc-800/50 border-zinc-700/50 hover:bg-zinc-800'
            }`} onClick={() => setAlgorithm('SSTF')}>
              <div className="font-bold text-emerald-400 mb-1 text-sm">SSTF</div>
              <div className="text-xs text-zinc-400 leading-relaxed">
                Shortest Seek Time First. Picks nearest request. Efficient but can starve distant requests.
              </div>
            </div>
            
            <div className={`p-3 rounded-lg border transition-all cursor-pointer ${
              algorithm === 'SCAN' 
                ? 'bg-amber-500/20 border-amber-500/50' 
                : 'bg-zinc-800/50 border-zinc-700/50 hover:bg-zinc-800'
            }`} onClick={() => setAlgorithm('SCAN')}>
              <div className="font-bold text-amber-400 mb-1 text-sm">SCAN</div>
              <div className="text-xs text-zinc-400 leading-relaxed">
                Elevator algorithm. Moves to disk end, then reverses direction. Prevents starvation.
              </div>
            </div>
            
            <div className={`p-3 rounded-lg border transition-all cursor-pointer ${
              algorithm === 'C-SCAN' 
                ? 'bg-purple-500/20 border-purple-500/50' 
                : 'bg-zinc-800/50 border-zinc-700/50 hover:bg-zinc-800'
            }`} onClick={() => setAlgorithm('C-SCAN')}>
              <div className="font-bold text-purple-400 mb-1 text-sm">C-SCAN</div>
              <div className="text-xs text-zinc-400 leading-relaxed">
                Circular SCAN. Moves to end, jumps to start, repeats one direction. More uniform wait time.
              </div>
            </div>
            
            <div className={`p-3 rounded-lg border transition-all cursor-pointer ${
              algorithm === 'LOOK' 
                ? 'bg-pink-500/20 border-pink-500/50' 
                : 'bg-zinc-800/50 border-zinc-700/50 hover:bg-zinc-800'
            }`} onClick={() => setAlgorithm('LOOK')}>
              <div className="font-bold text-pink-400 mb-1 text-sm">LOOK</div>
              <div className="text-xs text-zinc-400 leading-relaxed">
                Like SCAN but reverses at last request, not disk end. More efficient than SCAN.
              </div>
            </div>
            
            <div className={`p-3 rounded-lg border transition-all cursor-pointer ${
              algorithm === 'C-LOOK' 
                ? 'bg-cyan-500/20 border-cyan-500/50' 
                : 'bg-zinc-800/50 border-zinc-700/50 hover:bg-zinc-800'
            }`} onClick={() => setAlgorithm('C-LOOK')}>
              <div className="font-bold text-cyan-400 mb-1 text-sm">C-LOOK</div>
              <div className="text-xs text-zinc-400 leading-relaxed">
                Circular LOOK. Services one direction, jumps back to nearest. Best for heavy loads.
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
  );
}

function StatCard({ label, value, icon: Icon, color }: { label: string, value: string | number, icon: any, color: string }) {
  const colors: Record<string, string> = {
    purple: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
    blue: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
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
