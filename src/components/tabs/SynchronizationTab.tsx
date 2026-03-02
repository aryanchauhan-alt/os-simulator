'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { OSSimulatorState, ProducerConsumerState, DiningPhilosophersState, ReadersWritersState } from '@/lib/types';
import { Database, User, PenTool, Utensils, AlertTriangle, Package, ArrowRight, Lock, Eye, Plus, Settings } from 'lucide-react';
import { useSimulator } from '@/hooks/useSimulator';

interface SynchronizationTabProps {
  state: OSSimulatorState;
}

export default function SynchronizationTab({ state }: SynchronizationTabProps) {
  const [activeProblem, setActiveProblem] = useState<'producer' | 'dining' | 'readers'>('producer');
  const { producerConsumer, diningPhilosophers, readersWriters } = state.synchronization;
  const { resourceManager } = useSimulator();

  return (
    <div className="space-y-8 h-full flex flex-col">
      {/* Problem Selector */}
      <div className="flex gap-2 p-1 bg-zinc-900/50 rounded-xl border border-zinc-800 w-fit backdrop-blur-sm mx-auto">
        {[
          { id: 'producer', label: 'Producer-Consumer', icon: Package },
          { id: 'dining', label: 'Dining Philosophers', icon: Utensils },
          { id: 'readers', label: 'Readers-Writers', icon: Database },
        ].map((problem) => (
          <button
            key={problem.id}
            onClick={() => setActiveProblem(problem.id as any)}
            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-all ${
              activeProblem === problem.id
                ? 'bg-zinc-800 text-white shadow-lg ring-1 ring-white/10'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
            }`}
          >
            <problem.icon className="w-4 h-4" />
            {problem.label}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="flex-1 relative bg-zinc-900/30 rounded-2xl border border-zinc-800/50 overflow-hidden backdrop-blur-sm">
        <AnimatePresence mode="wait">
          {activeProblem === 'producer' && (
            <ProducerConsumerView key="producer" data={producerConsumer} rm={resourceManager} />
          )}
          {activeProblem === 'dining' && (
            <DiningPhilosophersView key="dining" data={diningPhilosophers} rm={resourceManager} />
          )}
          {activeProblem === 'readers' && (
            <ReadersWritersView key="readers" data={readersWriters} rm={resourceManager} />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function ProducerConsumerView({ data, rm }: { data: ProducerConsumerState, rm: any }) {
  const [isRunning, setIsRunning] = useState(false);
  const [simulationLog, setSimulationLog] = useState<string[]>([]);
  const [blockedProducers, setBlockedProducers] = useState<number[]>([]);
  const [blockedConsumers, setBlockedConsumers] = useState<number[]>([]);
  const runningRef = useState({ current: false })[0];

  const handleStart = () => {
    if (rm && !isRunning) {
      setIsRunning(true);
      runningRef.current = true;
      setSimulationLog([]);
      setBlockedProducers([]);
      setBlockedConsumers([]);
      simulateProducerConsumer();
    }
  };

  const handlePause = () => {
    runningRef.current = false;
    setIsRunning(false);
  };

  const simulateProducerConsumer = async () => {
    if (!rm) return;
    
    let step = 0;
    
    while (runningRef.current && step < 50) {
      // Get fresh state on each iteration
      const currentState = rm.getState().synchronization.producerConsumer;
      const totalActors = currentState.producers.length + currentState.consumers.length;
      
      if (totalActors === 0) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        continue;
      }
      
      const isProducerTurn = Math.random() < 0.5 && currentState.producers.length > 0;
      
      if (isProducerTurn) {
        const producer = currentState.producers[Math.floor(Math.random() * currentState.producers.length)];
        const bufferFull = currentState.buffer.items.length >= currentState.buffer.capacity;
        
        if (bufferFull) {
          setBlockedProducers(prev => [...new Set([...prev, producer.pid])]);
          setSimulationLog(prev => [...prev, `⏸️ Producer P${producer.pid} blocked - Buffer FULL (${currentState.buffer.items.length}/${currentState.buffer.capacity})`]);
          await new Promise(resolve => setTimeout(resolve, 800));
        } else {
          setBlockedProducers(prev => prev.filter(p => p !== producer.pid));
          rm.produceOne();
          // Wait a tick for state to update, then log with actual current buffer state
          await new Promise(resolve => setTimeout(resolve, 50));
          const updatedBuffer = rm.getState().synchronization.producerConsumer.buffer;
          setSimulationLog(prev => [...prev, `✅ Producer P${producer.pid} produced item (Buffer: ${updatedBuffer.items.length}/${updatedBuffer.capacity})`]);
          await new Promise(resolve => setTimeout(resolve, 550));
        }
      } else if (currentState.consumers.length > 0) {
        const consumer = currentState.consumers[Math.floor(Math.random() * currentState.consumers.length)];
        const bufferEmpty = currentState.buffer.items.length === 0;
        
        if (bufferEmpty) {
          setBlockedConsumers(prev => [...new Set([...prev, consumer.pid])]);
          setSimulationLog(prev => [...prev, `⏸️ Consumer C${consumer.pid} blocked - Buffer EMPTY (${currentState.buffer.items.length}/${currentState.buffer.capacity})`]);
          await new Promise(resolve => setTimeout(resolve, 800));
        } else {
          setBlockedConsumers(prev => prev.filter(c => c !== consumer.pid));
          rm.consumeOne();
          // Wait a tick for state to update, then log with actual current buffer state
          await new Promise(resolve => setTimeout(resolve, 50));
          const updatedBuffer = rm.getState().synchronization.producerConsumer.buffer;
          setSimulationLog(prev => [...prev, `✅ Consumer C${consumer.pid} consumed item (Buffer: ${updatedBuffer.items.length}/${updatedBuffer.capacity})`]);
          await new Promise(resolve => setTimeout(resolve, 550));
        }
      }
      
      step++;
      
      // Check if still running (user might have paused)
      if (!runningRef.current) break;
    }
    
    runningRef.current = false;
    setIsRunning(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="p-8 h-full flex flex-col items-center justify-center gap-12"
    >
      <div className="w-full max-w-5xl flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-3 justify-between bg-zinc-900/50 border border-zinc-800 px-4 py-3 rounded-xl">
          <div className="flex flex-wrap gap-2 text-sm">
            <button onClick={() => rm?.addProducer()} className="px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold">Add Producer</button>
            <button onClick={() => rm?.addConsumer()} className="px-3 py-2 rounded-lg bg-purple-600 text-white text-xs font-semibold">Add Consumer</button>
            <button onClick={() => rm?.produceOne()} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold">Produce One</button>
            <button onClick={() => rm?.consumeOne()} className="px-3 py-2 rounded-lg bg-amber-500 text-black text-xs font-semibold">Consume One</button>
          </div>
          <div className="flex flex-wrap gap-2 text-xs text-zinc-300">
            <button 
              onClick={handleStart}
              disabled={isRunning}
              className={`px-4 py-2.5 rounded-lg font-semibold transition-all ${ 
                isRunning 
                  ? 'bg-zinc-700 text-zinc-500 cursor-not-allowed'
                  : 'bg-emerald-500 text-black hover:bg-emerald-400'
              }`}
            >
              {isRunning ? 'Sync Running...' : 'Start Sync'}
            </button>
            <button 
              onClick={handlePause}
              disabled={!isRunning}
              className={`px-4 py-2.5 rounded-lg font-semibold transition-all border ${
                !isRunning
                  ? 'bg-zinc-900 text-zinc-600 border-zinc-800 cursor-not-allowed'
                  : 'bg-zinc-800 text-white border-zinc-700 hover:bg-zinc-700'
              }`}
            >
              Pause
            </button>
            <button onClick={() => rm?.fillBufferScenario()} className="px-3 py-2 rounded-lg bg-white/10 border border-white/20 hover:bg-white/20 transition-colors">Fill Buffer</button>
            <button onClick={() => rm?.drainBufferScenario()} className="px-3 py-2 rounded-lg bg-white/10 border border-white/20 hover:bg-white/20 transition-colors">Drain Buffer</button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-8">
        {/* Producers */}
        <div className="flex flex-col items-center gap-4">
          <div className="bg-blue-500/10 p-4 rounded-xl border border-blue-500/20 min-w-[160px] text-center">
            <h3 className="text-blue-400 font-semibold mb-2 flex items-center justify-center gap-2">
              <Package className="w-4 h-4" /> Producers
            </h3>
            <div className="flex flex-col gap-2 mb-4 min-h-[100px]">
              {data.producers.map(p => {
                const isBlocked = blockedProducers.includes(p.pid);
                return (
                  <motion.div
                    key={p.pid}
                    layoutId={`prod-${p.pid}`}
                    className={`text-white px-3 py-1.5 rounded text-sm font-mono shadow-lg relative ${
                      isBlocked ? 'bg-amber-600 animate-pulse' : 'bg-blue-600 shadow-blue-900/20'
                    }`}
                  >
                    P{p.pid}
                    {isBlocked && (
                      <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-ping" />
                    )}
                  </motion.div>
                );
              })}
              {data.producers.length === 0 && <span className="text-zinc-600 text-sm italic my-auto">Idle</span>}
            </div>
            <button 
              onClick={() => rm?.addProducer()}
              className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-1"
            >
              <Plus className="w-4 h-4" /> Add Producer
            </button>
          </div>
          <div className="text-xs text-zinc-500">Total Produced: {data.totalProduced}</div>
        </div>

        {/* Buffer */}
        <div className="flex-1 flex flex-col items-center gap-4">
          <div className="text-zinc-400 text-sm font-medium">Bounded Buffer ({data.buffer.items.length}/{data.buffer.capacity})</div>
          <div className="flex gap-2 p-4 bg-zinc-950 rounded-2xl border border-zinc-800 shadow-inner w-full justify-center min-h-[100px] items-center">
            {Array.from({ length: data.buffer.capacity }).map((_, i) => {
              const item = data.buffer.items[i];
              return (
                <div
                  key={i}
                  className={`w-12 h-12 rounded-lg border-2 flex items-center justify-center transition-all duration-300 ${
                    item
                      ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                      : 'border-zinc-800 bg-zinc-900/50 text-zinc-700'
                  }`}
                >
                  {item ? <Package className="w-6 h-6" /> : <span className="text-xs">{i}</span>}
                </div>
              );
            })}
          </div>
          <div className="flex gap-8 text-xs text-zinc-500 font-mono">
            <span>IN: {data.buffer.in}</span>
            <span>OUT: {data.buffer.out}</span>
          </div>
        </div>

        {/* Consumers */}
        <div className="flex flex-col items-center gap-4">
          <div className="bg-purple-500/10 p-4 rounded-xl border border-purple-500/20 min-w-[160px] text-center">
            <h3 className="text-purple-400 font-semibold mb-2 flex items-center justify-center gap-2">
              <User className="w-4 h-4" /> Consumers
            </h3>
            <div className="flex flex-col gap-2 mb-4 min-h-[100px]">
              {data.consumers.map(c => {
                const isBlocked = blockedConsumers.includes(c.pid);
                return (
                  <motion.div
                    key={c.pid}
                    layoutId={`cons-${c.pid}`}
                    className={`text-white px-3 py-1.5 rounded text-sm font-mono shadow-lg relative ${
                      isBlocked ? 'bg-amber-600 animate-pulse' : 'bg-purple-600 shadow-purple-900/20'
                    }`}
                  >
                    C{c.pid}
                    {isBlocked && (
                      <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-ping" />
                    )}
                  </motion.div>
                );
              })}
              {data.consumers.length === 0 && <span className="text-zinc-600 text-sm italic my-auto">Idle</span>}
            </div>
            <button 
              onClick={() => rm?.addConsumer()}
              className="w-full py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add Consumer
            </button>
          </div>
          <div className="text-xs text-zinc-500">Total Consumed: {data.totalConsumed}</div>
        </div>
      </div>

      {/* Semaphores */}
      <div className="flex gap-8">
        <SemaphoreBadge label="Mutex" value={data.buffer.mutexBuffer.locked ? 0 : 1} max={1} color="red" />
        <SemaphoreBadge label="Empty" value={data.buffer.semaphoreEmpty.count} max={data.buffer.capacity} color="zinc" />
        <SemaphoreBadge label="Full" value={data.buffer.semaphoreFull.count} max={data.buffer.capacity} color="emerald" />
      </div>

      {/* Simulation Log */}
      {simulationLog.length > 0 && (
        <div className="w-full max-w-5xl bg-zinc-950 rounded-xl border border-zinc-800 p-4">
          <h4 className="text-zinc-400 text-sm font-semibold mb-2 flex items-center gap-2">
            <ArrowRight className="w-4 h-4" /> Simulation Log
          </h4>
          <div className="max-h-48 overflow-y-auto space-y-1 text-xs font-mono">
            {simulationLog.slice(-10).map((log, i) => (
              <div key={i} className={`${log.includes('blocked') ? 'text-amber-400' : 'text-emerald-400'}`}>
                {log}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
    </motion.div>
  );
}

function DiningPhilosophersView({ data, rm }: { data: DiningPhilosophersState, rm: any }) {
  const [isRunning, setIsRunning] = useState(false);
  const radius = 120;
  const center = { x: 200, y: 200 };

  const handleStart = () => {
    if (rm) {
      rm.start();
      setIsRunning(true);
      console.log('Dining Philosophers Started');
    }
  };

  const handlePause = () => {
    if (rm) {
      rm.pause();
      setIsRunning(false);
      console.log('Dining Philosophers Paused');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      className="p-8 h-full flex flex-col items-center justify-center"
    >
      <div className="relative w-[400px] h-[400px]">
        {/* Table */}
        <div className="absolute inset-0 m-auto w-64 h-64 rounded-full bg-zinc-800/50 border border-zinc-700 shadow-2xl" />

        {/* Philosophers */}
        {data.philosophers.map((p, i) => {
          const angle = (i * 72 - 90) * (Math.PI / 180);
          const x = center.x + radius * Math.cos(angle);
          const y = center.y + radius * Math.sin(angle);

          const stateColors = {
            THINKING: 'bg-blue-500 border-blue-400 shadow-blue-500/20',
            HUNGRY: 'bg-yellow-500 border-yellow-400 shadow-yellow-500/20',
            EATING: 'bg-emerald-500 border-emerald-400 shadow-emerald-500/20',
          };

          return (
            <motion.div
              key={p.id}
              className={`absolute w-16 h-16 rounded-full border-4 flex items-center justify-center shadow-lg z-10 transition-colors duration-500 ${stateColors[p.state]}`}
              style={{ left: x - 32, top: y - 32 }}
              animate={{ scale: p.state === 'EATING' ? 1.1 : 1 }}
            >
              <span className="text-white font-bold text-lg">{p.id}</span>
              <div className="absolute -bottom-6 text-xs font-medium text-zinc-400 uppercase tracking-wider bg-black/50 px-2 py-0.5 rounded backdrop-blur-sm">
                {p.state}
              </div>
            </motion.div>
          );
        })}

        {/* Forks */}
        {data.forks.map((available, i) => {
          const angle = ((i * 72) - 54) * (Math.PI / 180); // Between philosophers
          const x = center.x + (radius - 40) * Math.cos(angle);
          const y = center.y + (radius - 40) * Math.sin(angle);

          return (
            <div
              key={i}
              className={`absolute w-8 h-8 flex items-center justify-center transition-all duration-300 ${
                available ? 'opacity-100 scale-100' : 'opacity-30 scale-75 grayscale'
              }`}
              style={{ left: x - 16, top: y - 16 }}
            >
              <Utensils className={`w-5 h-5 ${available ? 'text-zinc-400' : 'text-red-500'}`} />
            </div>
          );
        })}
        
        {/* Deadlock Warning */}
        {data.deadlockDetected && (
          <div className="absolute inset-0 flex items-center justify-center z-20">
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="bg-red-500/90 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-[0_0_50px_rgba(239,68,68,0.5)] backdrop-blur-md border border-red-400"
            >
              <AlertTriangle className="w-6 h-6" />
              DEADLOCK DETECTED
            </motion.div>
          </div>
        )}
      </div>
      
      <div className="mt-8 flex gap-6 text-sm text-zinc-400">
        <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-blue-500" /> Thinking</div>
        <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-yellow-500" /> Hungry</div>
        <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-emerald-500" /> Eating</div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3 text-xs">
        <button 
          onClick={handleStart}
          disabled={isRunning}
          className={`px-4 py-2.5 rounded-lg font-semibold transition-all ${
            isRunning
              ? 'bg-zinc-700 text-zinc-500 cursor-not-allowed'
              : 'bg-emerald-500 text-black hover:bg-emerald-400'
          }`}
        >
          {isRunning ? 'Dining Running...' : 'Start Dining'}
        </button>
        <button 
          onClick={handlePause}
          disabled={!isRunning}
          className={`px-4 py-2.5 rounded-lg font-semibold transition-all border ${
            !isRunning
              ? 'bg-zinc-900 text-zinc-600 border-zinc-800 cursor-not-allowed'
              : 'bg-zinc-800 text-white border-zinc-700 hover:bg-zinc-700'
          }`}
        >
          Pause
        </button>
        <button onClick={() => rm?.philosophersAllHungry()} className="px-3 py-2 rounded-lg bg-amber-500 text-black font-semibold hover:bg-amber-400 transition-colors">All Hungry</button>
        <button onClick={() => rm?.philosophersForceEat()} className="px-3 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-500 transition-colors">Force Eat</button>
        <button onClick={() => rm?.advanceDiningPhilosophers(1000)} className="px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white hover:bg-white/20 transition-colors">Step +1s</button>
      </div>
    </motion.div>
  );
}

function ReadersWritersView({ data, rm }: { data: ReadersWritersState, rm: any }) {
  const [isRunning, setIsRunning] = useState(false);
  const [simulationLog, setSimulationLog] = useState<string[]>([]);
  const [activeReadersList, setActiveReadersList] = useState<number[]>([]);
  const [activeWriterId, setActiveWriterId] = useState<number | null>(null);
  const runningRef = useState({ current: false })[0];

  const handleStart = () => {
    if (rm && !isRunning) {
      setIsRunning(true);
      runningRef.current = true;
      setSimulationLog([]);
      setActiveReadersList([]);
      setActiveWriterId(null);
      simulateReadersWriters();
    }
  };

  const handlePause = () => {
    runningRef.current = false;
    setIsRunning(false);
  };

  const simulateReadersWriters = async () => {
    if (!rm) return;
    
    let step = 0;
    
    while (runningRef.current && step < 50) {
      // Get fresh state on each iteration
      const currentState = rm.getState().synchronization.readersWriters;
      const hasWaitingReaders = currentState.waitingReaders.length > 0;
      const hasWaitingWriters = currentState.waitingWriters.length > 0;
      
      if (!hasWaitingReaders && !hasWaitingWriters) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        continue;
      }
      
      // Process based on mode
      if (currentState.mode === 'reader-preference') {
        // Readers have priority
        if (hasWaitingReaders && currentState.activeWriters === 0) {
          const readerId = currentState.waitingReaders[0];
          // Remove from waiting and update via RM
          currentState.waitingReaders.shift();
          setActiveReadersList(prev => [...prev, readerId]);
          currentState.activeReaders++;
          currentState.readCount++;
          setSimulationLog(prev => [...prev, `👓 Reader R${readerId} started reading (Active: ${currentState.activeReaders})`]);
          await new Promise(resolve => setTimeout(resolve, 800));
          
          // Simulate read duration
          await new Promise(resolve => setTimeout(resolve, 1200));
          
          // Exit - get fresh state again
          const exitState = rm.getState().synchronization.readersWriters;
          setActiveReadersList(prev => prev.filter(r => r !== readerId));
          exitState.activeReaders--;
          setSimulationLog(prev => [...prev, `✅ Reader R${readerId} finished reading (Active: ${exitState.activeReaders})`]);
          await new Promise(resolve => setTimeout(resolve, 600));
        } else if (hasWaitingWriters && currentState.activeReaders === 0) {
          const writerId = currentState.waitingWriters[0];
          currentState.waitingWriters.shift();
          setActiveWriterId(writerId);
          currentState.activeWriters = 1;
          currentState.writeCount++;
          setSimulationLog(prev => [...prev, `✍️ Writer W${writerId} started writing (Blocking all access)`]);
          await new Promise(resolve => setTimeout(resolve, 800));
          
          // Simulate write duration
          await new Promise(resolve => setTimeout(resolve, 1500));
          
          // Exit
          const exitState = rm.getState().synchronization.readersWriters;
          setActiveWriterId(null);
          exitState.activeWriters = 0;
          setSimulationLog(prev => [...prev, `✅ Writer W${writerId} finished writing`]);
          await new Promise(resolve => setTimeout(resolve, 600));
        }
      } else if (currentState.mode === 'writer-preference') {
        // Writers have priority
        if (hasWaitingWriters && currentState.activeReaders === 0 && currentState.activeWriters === 0) {
          const writerId = currentState.waitingWriters[0];
          currentState.waitingWriters.shift();
          setActiveWriterId(writerId);
          currentState.activeWriters = 1;
          currentState.writeCount++;
          setSimulationLog(prev => [...prev, `✍️ Writer W${writerId} started writing (High priority - blocking all)`]);
          await new Promise(resolve => setTimeout(resolve, 800));
          
          // Simulate write duration
          await new Promise(resolve => setTimeout(resolve, 1500));
          
          // Exit
          const exitState = rm.getState().synchronization.readersWriters;
          setActiveWriterId(null);
          exitState.activeWriters = 0;
          setSimulationLog(prev => [...prev, `✅ Writer W${writerId} finished writing`]);
          await new Promise(resolve => setTimeout(resolve, 600));
        } else if (hasWaitingReaders && currentState.activeWriters === 0 && currentState.waitingWriters.length === 0) {
          const readerId = currentState.waitingReaders[0];
          currentState.waitingReaders.shift();
          setActiveReadersList(prev => [...prev, readerId]);
          currentState.activeReaders++;
          currentState.readCount++;
          setSimulationLog(prev => [...prev, `👓 Reader R${readerId} started reading (Active: ${currentState.activeReaders}, No waiting writers)`]);
          await new Promise(resolve => setTimeout(resolve, 800));
          
          // Simulate read duration
          await new Promise(resolve => setTimeout(resolve, 1200));
          
          // Exit
          const exitState = rm.getState().synchronization.readersWriters;
          setActiveReadersList(prev => prev.filter(r => r !== readerId));
          exitState.activeReaders--;
          setSimulationLog(prev => [...prev, `✅ Reader R${readerId} finished reading (Active: ${exitState.activeReaders})`]);
          await new Promise(resolve => setTimeout(resolve, 600));
        } else if (hasWaitingReaders && currentState.activeWriters === 0 && currentState.waitingWriters.length > 0) {
          setSimulationLog(prev => [...prev, `⏸️ Readers blocked - Writers waiting (Writer preference mode)`]);
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      } else {
        // Fair mode - FIFO
        const nextReader = currentState.waitingReaders[0];
        const nextWriter = currentState.waitingWriters[0];
        
        if (nextReader !== undefined && currentState.activeWriters === 0 && (nextWriter === undefined || Math.random() > 0.5)) {
          const readerId = currentState.waitingReaders[0];
          currentState.waitingReaders.shift();
          setActiveReadersList(prev => [...prev, readerId]);
          currentState.activeReaders++;
          currentState.readCount++;
          setSimulationLog(prev => [...prev, `👓 Reader R${readerId} started reading (Fair mode - Active: ${currentState.activeReaders})`]);
          await new Promise(resolve => setTimeout(resolve, 800));
          
          // Simulate read duration
          await new Promise(resolve => setTimeout(resolve, 1200));
          
          // Exit
          const exitState = rm.getState().synchronization.readersWriters;
          setActiveReadersList(prev => prev.filter(r => r !== readerId));
          exitState.activeReaders--;
          setSimulationLog(prev => [...prev, `✅ Reader R${readerId} finished reading`]);
          await new Promise(resolve => setTimeout(resolve, 600));
        } else if (nextWriter !== undefined && currentState.activeReaders === 0 && currentState.activeWriters === 0) {
          const writerId = currentState.waitingWriters[0];
          currentState.waitingWriters.shift();
          setActiveWriterId(writerId);
          currentState.activeWriters = 1;
          currentState.writeCount++;
          setSimulationLog(prev => [...prev, `✍️ Writer W${writerId} started writing (Fair mode)`]);
          await new Promise(resolve => setTimeout(resolve, 800));
          
          // Simulate write duration
          await new Promise(resolve => setTimeout(resolve, 1500));
          
          // Exit
          const exitState = rm.getState().synchronization.readersWriters;
          setActiveWriterId(null);
          exitState.activeWriters = 0;
          setSimulationLog(prev => [...prev, `✅ Writer W${writerId} finished writing`]);
          await new Promise(resolve => setTimeout(resolve, 600));
        }
      }
      
      step++;
      
      // Check if still running
      if (!runningRef.current) break;
    }
    
    runningRef.current = false;
    setIsRunning(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="p-8 h-full flex flex-col items-center justify-center gap-12"
    >
      <div className="flex items-center gap-12 w-full max-w-5xl">
        {/* Waiting Readers */}
        <div className="flex-1 flex flex-col items-end gap-4">
          <h3 className="text-zinc-400 font-medium flex items-center gap-2">
            Waiting Readers <Eye className="w-4 h-4" />
          </h3>
          <div className="flex flex-wrap justify-end gap-2 min-h-[60px] bg-zinc-900/50 p-4 rounded-xl border border-zinc-800 w-full">
            {data.waitingReaders.map(pid => (
              <div key={pid} className="w-8 h-8 rounded bg-blue-900/50 border border-blue-700 flex items-center justify-center text-xs text-blue-300">
                R{pid}
              </div>
            ))}
            {data.waitingReaders.length === 0 && <span className="text-zinc-700 text-sm self-center">Empty Queue</span>}
          </div>
          <button 
            onClick={() => rm?.addReader()}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add Reader
          </button>
        </div>

        {/* Central Resource */}
        <div className="relative w-64 h-64 flex items-center justify-center">
          {/* Active Zone */}
          <div className={`absolute inset-0 rounded-3xl border-2 transition-colors duration-500 ${
            activeWriterId !== null
              ? 'bg-red-500/10 border-red-500/50 shadow-[0_0_50px_rgba(239,68,68,0.2)]' 
              : activeReadersList.length > 0
                ? 'bg-blue-500/10 border-blue-500/50 shadow-[0_0_50px_rgba(59,130,246,0.2)]'
                : 'bg-zinc-800/30 border-zinc-700'
          }`} />
          
          <div className="relative z-10 flex flex-col items-center gap-2">
            <Database className={`w-16 h-16 transition-colors ${
              activeWriterId !== null ? 'text-red-400' : activeReadersList.length > 0 ? 'text-blue-400' : 'text-zinc-600'
            }`} />
            <div className="text-center">
              <div className="font-bold text-white text-lg">Shared Resource</div>
              <div className="text-xs text-zinc-500 uppercase tracking-wider mt-1">
                {activeWriterId !== null ? `Writing (W${activeWriterId})` : activeReadersList.length > 0 ? `${activeReadersList.length} Reading` : 'Idle'}
              </div>
            </div>
          </div>

          {/* Active Users Badges */}
          {activeReadersList.length > 0 && (
            <div className="absolute -top-4 bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-bold shadow-lg">
              {activeReadersList.length} Active Reader{activeReadersList.length > 1 ? 's' : ''}: {activeReadersList.map(r => `R${r}`).join(', ')}
            </div>
          )}
          {activeWriterId !== null && (
            <div className="absolute -bottom-4 bg-red-600 text-white px-3 py-1 rounded-full text-sm font-bold shadow-lg animate-pulse">
              Writer W{activeWriterId} Active 🔒
            </div>
          )}
        </div>

        {/* Waiting Writers */}
        <div className="flex-1 flex flex-col items-start gap-4">
          <h3 className="text-zinc-400 font-medium flex items-center gap-2">
            <PenTool className="w-4 h-4" /> Waiting Writers
          </h3>
          <div className="flex flex-wrap gap-2 min-h-[60px] bg-zinc-900/50 p-4 rounded-xl border border-zinc-800 w-full">
            {data.waitingWriters.map(pid => (
              <div key={pid} className="w-8 h-8 rounded bg-red-900/50 border border-red-700 flex items-center justify-center text-xs text-red-300">
                W{pid}
              </div>
            ))}
            {data.waitingWriters.length === 0 && <span className="text-zinc-700 text-sm self-center">Empty Queue</span>}
          </div>
          <button 
            onClick={() => rm?.addWriter()}
            className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add Writer
          </button>
        </div>
      </div>

      {/* Simulation Log */}
      {simulationLog.length > 0 && (
        <div className="w-full max-w-5xl bg-zinc-950 rounded-xl border border-zinc-800 p-4">
          <h4 className="text-zinc-400 text-sm font-semibold mb-2 flex items-center gap-2">
            <ArrowRight className="w-4 h-4" /> Simulation Log
          </h4>
          <div className="max-h-48 overflow-y-auto space-y-1 text-xs font-mono">
            {simulationLog.slice(-12).map((log, i) => (
              <div key={i} className={`${
                log.includes('blocked') || log.includes('Blocking') ? 'text-amber-400' : 
                log.includes('finished') ? 'text-emerald-400' : 
                'text-blue-400'
              }`}>
                {log}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stats & Controls */}
      <div className="flex flex-col gap-4 border-t border-zinc-800 pt-8 w-full max-w-5xl">
        <div className="flex flex-wrap gap-3 text-xs">
          <button 
            onClick={handleStart}
            disabled={isRunning}
            className={`px-4 py-2.5 rounded-lg font-semibold transition-all ${
              isRunning
                ? 'bg-zinc-700 text-zinc-500 cursor-not-allowed'
                : 'bg-emerald-500 text-black hover:bg-emerald-400'
            }`}
          >
            {isRunning ? 'RW Running...' : 'Start RW'}
          </button>
          <button 
            onClick={handlePause}
            disabled={!isRunning}
            className={`px-4 py-2.5 rounded-lg font-semibold transition-all border ${
              !isRunning
                ? 'bg-zinc-900 text-zinc-600 border-zinc-800 cursor-not-allowed'
                : 'bg-zinc-800 text-white border-zinc-700 hover:bg-zinc-700'
            }`}
          >
            Pause
          </button>
          <button onClick={() => rm?.tickReadersWriters()} className="px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white hover:bg-white/20 transition-colors">Step</button>
          <button onClick={() => rm?.burstReaders(4)} className="px-3 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-500 transition-colors">Burst Readers</button>
          <button onClick={() => rm?.burstWriters(2)} className="px-3 py-2 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-500 transition-colors">Burst Writers</button>
        </div>

        <div className="flex gap-12 items-center flex-wrap">
        <div className="text-center">
          <div className="text-2xl font-bold text-white">{data.readCount}</div>
          <div className="text-xs text-zinc-500 uppercase">Total Reads</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-white">{data.writeCount}</div>
          <div className="text-xs text-zinc-500 uppercase">Total Writes</div>
        </div>
          
          <div className="h-10 w-px bg-zinc-800" />
          
          <div className="flex flex-col gap-2">
            <span className="text-xs text-zinc-500 uppercase font-medium">Priority Mode</span>
            <div className="flex bg-zinc-900 rounded-lg p-1 border border-zinc-800">
              {['reader-preference', 'writer-preference', 'fair'].map(mode => (
                <button
                  key={mode}
                  onClick={() => rm?.setReadersWritersMode(mode)}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                    data.mode === mode 
                      ? 'bg-zinc-700 text-white' 
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {mode.replace('-', ' ')}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function SemaphoreBadge({ label, value, max, color }: { label: string, value: number, max: number, color: string }) {
  const colors: Record<string, string> = {
    red: 'bg-red-500/20 text-red-400 border-red-500/30',
    emerald: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    zinc: 'bg-zinc-700/30 text-zinc-300 border-zinc-600/30',
  };

  return (
    <div className={`flex flex-col items-center p-3 rounded-lg border ${colors[color]} min-w-[100px]`}>
      <span className="text-xs uppercase tracking-wider opacity-70 mb-1">{label}</span>
      <span className="text-2xl font-mono font-bold">{value}</span>
    </div>
  );
}
