import {
  OSSimulatorState,
  ProcessControlBlock,
  ProcessState,
  SchedulingAlgorithm,
  SystemCall,
  SystemCallType,
  AllocationStrategy,
  DiskSchedulingAlgorithm,
  ReadersWritersMode,
  ResourceRequest,
} from './types';
import { CPUScheduler } from './cpuScheduler';
import { DiskScheduler } from './diskScheduler';
import { MemoryManager } from './memoryManager';
import { SynchronizationEngine } from './synchronizationEngine';
import { DeadlockEngine } from './deadlockEngine';

export class ResourceManager {
  private state: OSSimulatorState;
  private listeners: ((state: OSSimulatorState) => void)[] = [];
  private animationFrameId: number | null = null;
  private lastUpdateTime: number = 0;
  private cpuScheduler: CPUScheduler;
  private diskScheduler: DiskScheduler;
  private memoryManager: MemoryManager;
  private syncEngine: SynchronizationEngine;
  private deadlockEngine: DeadlockEngine;

  constructor() {
    this.state = this.initializeState();
    this.cpuScheduler = new CPUScheduler();
    this.diskScheduler = new DiskScheduler();
    this.memoryManager = new MemoryManager(this.state.memory);
    this.syncEngine = new SynchronizationEngine(this);
    this.deadlockEngine = new DeadlockEngine();
    this.seedDemoData();
  }

  private initializeState(): OSSimulatorState {
    return {
      processes: new Map(),
      processCounter: 0,
      currentTime: 0,
      paused: true,
      speed: 1,
      
      processControl: {
        processes: [],
        systemCalls: [],
      },
      
      synchronization: {
        producerConsumer: {
          buffer: {
            items: [],
            capacity: 5,
            in: 0,
            out: 0,
            semaphoreEmpty: { id: 'empty', count: 5, waitingQueue: [] },
            semaphoreFull: { id: 'full', count: 0, waitingQueue: [] },
            mutexBuffer: { id: 'mutex', locked: false, owner: null, waitingQueue: [] },
          },
          producers: [],
          consumers: [],
          totalProduced: 0,
          totalConsumed: 0,
          history: [],
        },
        diningPhilosophers: {
          philosophers: Array.from({ length: 5 }, (_, i) => ({
            id: i,
            state: 'THINKING',
            leftFork: i,
            rightFork: (i + 1) % 5,
            timeSinceStateChange: 0,
            mealsEaten: 0,
          })),
          forks: Array(5).fill(true),
          deadlockDetected: false,
        },
        readersWriters: {
          mode: 'reader-preference',
          activeReaders: 0,
          activeWriters: 0,
          waitingReaders: [],
          waitingWriters: [],
          resourceMutex: { id: 'res-mutex', locked: false, owner: null, waitingQueue: [] },
          readMutex: { id: 'read-mutex', locked: false, owner: null, waitingQueue: [] },
          writeMutex: { id: 'write-mutex', locked: false, owner: null, waitingQueue: [] },
          readCount: 0,
          writeCount: 0,
        },
      },
      
      deadlock: {
        processes: [],
        resourceTypes: new Map([
          ['R1', 10],
          ['R2', 8],
          ['R3', 12],
          ['R4', 6]
        ]),
        allocated: new Map(),
        maximum: new Map(),
        available: new Map([
          ['R1', 10],
          ['R2', 8],
          ['R3', 12],
          ['R4', 6]
        ]),
      },
      
      cpuScheduling: {
        processes: [],
        currentProcess: null,
        readyQueue: [],
        timeQuantum: 3,
        currentTime: 0,
        metrics: [],
        selectedAlgorithm: 'FCFS',
      },
      
      memory: {
        strategy: 'paging',
        totalMemory: 1024,
        frames: Array.from({ length: 64 }, (_, i) => ({
          frameNumber: i,
          occupied: false,
          processId: null,
          pageNumber: null,
          dirty: false,
        })),
        segments: [],
        pageFaults: [],
        pageReplacements: 0,
        swapSpace: new Map(),
        tlbHits: 0,
        tlbMisses: 0,
      },
      
      diskScheduling: {
        algorithm: 'FCFS',
        requests: [],
        currentHead: 0,
        direction: 'UP',
        totalSeeks: 0,
        maxTrack: 200,
        seekSequence: [],
        movementAnimation: [],
      }
    };
  }

  // Seed a small starter workload so the UI has data immediately
  private seedDemoData() {
    // Demo data chosen to highlight algorithm differences:
    // P0 is long (penalizes FCFS), short jobs arrive during it (benefits SRTF)
    const p1 = this.createProcess('P0', 10, 3, 0);
    const p2 = this.createProcess('P1', 2, 1, 1);
    const p3 = this.createProcess('P2', 6, 2, 3);
    const p4 = this.createProcess('P3', 3, 4, 5);
    const p5 = this.createProcess('P4', 4, 1, 28);

    // Memory: allocate a few frames to show utilization
    this.allocateMemory(p1.pid, 2);
    this.allocateMemory(p2.pid, 3);

    // Deadlock maximum / allocated tables
    this.state.deadlock.processes = [p1, p2, p3, p4, p5];
    const resourceTypes = Array.from(this.state.deadlock.resourceTypes.keys());
    
    // Initialize maps
    resourceTypes.forEach(r => {
      this.state.deadlock.allocated.set(r, [0, 0, 0, 0, 0]);
      this.state.deadlock.maximum.set(r, [0, 0, 0, 0, 0]);
    });

    // Set specific scenario (Standard Banker's Algo Example)
    // P0
    this.setProcessResources(0, [0, 1, 0, 0], [7, 5, 3, 2]);
    // P1
    this.setProcessResources(1, [2, 0, 0, 1], [3, 2, 2, 2]);
    // P2
    this.setProcessResources(2, [3, 0, 2, 0], [9, 0, 2, 2]);
    // P3
    this.setProcessResources(3, [2, 1, 1, 0], [2, 2, 2, 2]);
    // P4
    this.setProcessResources(4, [0, 0, 2, 1], [4, 3, 3, 3]);

    // Recalculate available based on allocation
    resourceTypes.forEach((r, rIdx) => {
      const total = this.state.deadlock.resourceTypes.get(r) || 0;
      let allocatedSum = 0;
      const allocArray = this.state.deadlock.allocated.get(r) || [];
      allocArray.forEach(val => allocatedSum += val);
      this.state.deadlock.available.set(r, total - allocatedSum);
    });

    this.recomputeSafeSequence();

    // CPU scheduling metrics
    this.recomputeSchedulingMetrics();
  }

  private setProcessResources(pIdx: number, alloc: number[], max: number[]) {
    const resourceTypes = Array.from(this.state.deadlock.resourceTypes.keys());
    resourceTypes.forEach((r, i) => {
      const allocArr = this.state.deadlock.allocated.get(r) || [];
      allocArr[pIdx] = alloc[i];
      this.state.deadlock.allocated.set(r, allocArr);

      const maxArr = this.state.deadlock.maximum.get(r) || [];
      maxArr[pIdx] = max[i];
      this.state.deadlock.maximum.set(r, maxArr);
    });
  }

  // State Management
  public getState(): OSSimulatorState {
    return this.state;
  }

  public setState(newState: Partial<OSSimulatorState>) {
    this.state = { ...this.state, ...newState };
    this.notifyListeners();
  }

  public subscribe(listener: (state: OSSimulatorState) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notifyListeners() {
    const pc = this.state.processControl;
    const cpu = this.state.cpuScheduling;
    const disk = this.state.diskScheduling;
    const mem = this.state.memory;
    const sync = this.state.synchronization;
    const dead = this.state.deadlock;

    const stateCopy: OSSimulatorState = {
      ...this.state,
      processControl: {
        ...pc,
        processes: [...pc.processes],
        systemCalls: [...pc.systemCalls],
      },
      cpuScheduling: {
        ...cpu,
        processes: [...cpu.processes],
        readyQueue: [...cpu.readyQueue],
        metrics: [...cpu.metrics],
      },
      diskScheduling: {
        ...disk,
        requests: [...disk.requests],
        seekSequence: [...disk.seekSequence],
        movementAnimation: [...disk.movementAnimation],
      },
      memory: {
        ...mem,
        frames: [...mem.frames],
        segments: [...mem.segments],
        pageFaults: [...mem.pageFaults],
      },
      synchronization: {
        ...sync,
        producerConsumer: {
          ...sync.producerConsumer,
          producers: [...sync.producerConsumer.producers],
          consumers: [...sync.producerConsumer.consumers],
          buffer: {
            ...sync.producerConsumer.buffer,
            items: [...sync.producerConsumer.buffer.items],
            semaphoreEmpty: { ...sync.producerConsumer.buffer.semaphoreEmpty },
            semaphoreFull: { ...sync.producerConsumer.buffer.semaphoreFull },
            mutexBuffer: { ...sync.producerConsumer.buffer.mutexBuffer },
          },
          history: [...sync.producerConsumer.history],
        },
        diningPhilosophers: {
          ...sync.diningPhilosophers,
          philosophers: [...sync.diningPhilosophers.philosophers],
          forks: [...sync.diningPhilosophers.forks],
        },
        readersWriters: {
          ...sync.readersWriters,
          waitingReaders: [...sync.readersWriters.waitingReaders],
          waitingWriters: [...sync.readersWriters.waitingWriters],
          resourceMutex: { ...sync.readersWriters.resourceMutex },
          readMutex: { ...sync.readersWriters.readMutex },
          writeMutex: { ...sync.readersWriters.writeMutex },
        },
      },
      deadlock: {
        ...dead,
        processes: [...dead.processes],
      },
    };

    this.listeners.forEach(listener => listener(stateCopy));
  }

  // Process Management
  public createProcess(
    name: string,
    burstTime: number,
    priority: number = 0,
    arrivalTime: number = this.state.currentTime
  ): ProcessControlBlock {
    const pid = this.state.processCounter++;
    
    const process: ProcessControlBlock = {
      pid,
      name,
      state: 'READY',
      priority,
      arrivalTime,
      burstTime,
      remainingTime: burstTime,
      waitingTime: 0,
      turnaroundTime: 0,
      contextSwitches: 0,
      cpuAffinity: 0,
      pageTable: Array.from({ length: 4 }, (_, i) => ({
        virtualPage: i,
        physicalPage: null,
        valid: false,
        dirty: false,
        accessed: false,
      })),
      openFiles: [],
      signals: [],
    };

    this.state.processes.set(pid, process);
    this.state.processControl.processes.push(process);
    this.recomputeSchedulingMetrics();
    this.notifyListeners();
    return process;
  }

  public changeProcessState(pid: number, newState: ProcessState) {
    const process = this.state.processes.get(pid);
    if (process) {
      process.state = newState;
      this.recomputeSchedulingMetrics();
      this.notifyListeners();
    }
  }

  public terminateProcess(pid: number) {
    const process = this.state.processes.get(pid);
    if (process) {
      process.state = 'TERMINATED';
      process.turnaroundTime = this.state.currentTime - process.arrivalTime;
      this.recomputeSchedulingMetrics();
      this.notifyListeners();
    }
  }

  // System Calls
  public executeSystemCall(
    type: SystemCallType,
    processId: number,
    details: Record<string, any> = {}
  ): SystemCall {
    const syscall: SystemCall = {
      id: `syscall-${Date.now()}-${Math.random()}`,
      type,
      processId,
      timestamp: this.state.currentTime,
      duration: this.getSystemCallDuration(type),
      result: true,
      details,
      interruptRequested: false,
    };

    this.state.processControl.systemCalls.push(syscall);

    switch (type) {
      case 'fork':
        this.handleFork(processId);
        break;
      case 'exec':
        this.handleExec(processId, details);
        break;
      case 'wait':
        this.handleWait(processId, details);
        break;
      case 'exit':
        this.terminateProcess(processId);
        break;
    }

    this.notifyListeners();
    return syscall;
  }

  private handleFork(parentPid: number) {
    const parentProcess = this.state.processes.get(parentPid);
    if (parentProcess) {
      const childName = `${parentProcess.name}-child`;
      this.createProcess(childName, parentProcess.burstTime, parentProcess.priority);
    }
  }

  private handleExec(processId: number, details: Record<string, any>) {
    const process = this.state.processes.get(processId);
    if (process && details.newBurstTime) {
      process.burstTime = details.newBurstTime;
      process.remainingTime = details.newBurstTime;
    }
  }

  private handleWait(parentPid: number, details: Record<string, any>) {
    // Parent waits for child - mark parent as waiting
    const parent = this.state.processes.get(parentPid);
    if (parent) {
      parent.state = 'WAITING';
    }
  }

  private getSystemCallDuration(type: SystemCallType): number {
    const durations: Record<SystemCallType, number> = {
      fork: 10,
      exec: 15,
      wait: 20,
      exit: 5,
      read: 30,
      write: 25,
      malloc: 8,
      free: 5,
    };
    return durations[type];
  }

  // Simulation Control
  public start() {
    if (!this.animationFrameId) {
      this.state.paused = false;
      this.lastUpdateTime = performance.now();
      const tick = (now: number) => {
        const delta = now - this.lastUpdateTime;
        this.lastUpdateTime = now;
        
        if (!this.state.paused && delta > 0) {
          this.update(delta);
        }
        
        // Always schedule next frame to keep loop alive
        this.animationFrameId = requestAnimationFrame(tick);
      };
      this.animationFrameId = requestAnimationFrame(tick);
      this.notifyListeners();
    }
  }

  public pause() {
    this.state.paused = true;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.notifyListeners();
  }

  public reset() {
    this.state = this.initializeState();
    this.cpuScheduler = new CPUScheduler();
    this.diskScheduler = new DiskScheduler();
    this.memoryManager = new MemoryManager(this.state.memory);
    this.syncEngine = new SynchronizationEngine(this);
    this.deadlockEngine = new DeadlockEngine();
    this.seedDemoData();
    this.notifyListeners();
  }

  public setSpeed(speed: number) {
    this.state.speed = Math.max(0.1, Math.min(5.0, speed));
    this.notifyListeners();
  }



  // CPU Scheduling
  public setSchedulingAlgorithm(algorithm: SchedulingAlgorithm) {
    this.state.cpuScheduling.selectedAlgorithm = algorithm;
    this.recomputeSchedulingMetrics();
    this.notifyListeners();
  }

  private recomputeSchedulingMetrics() {
    // Use ALL processes for metric computation (scheduler deep-copies them internally)
    const allProcesses = this.state.processControl.processes;
    if (allProcesses.length === 0) {
      this.state.cpuScheduling.processes = [];
      this.state.cpuScheduling.readyQueue = [];
      this.state.cpuScheduling.metrics = [];
      return;
    }
    const results = [
      this.cpuScheduler.schedule('FCFS', allProcesses, this.state.cpuScheduling.timeQuantum),
      this.cpuScheduler.schedule('SJF', allProcesses, this.state.cpuScheduling.timeQuantum),
      this.cpuScheduler.schedule('SRTF', allProcesses, this.state.cpuScheduling.timeQuantum),
      this.cpuScheduler.schedule('RR', allProcesses, this.state.cpuScheduling.timeQuantum),
      this.cpuScheduler.schedule('Priority', allProcesses, this.state.cpuScheduling.timeQuantum),
    ];
    const metrics = results.map(res => res.metrics);

    // Copy per-process waitingTime / turnaroundTime from the selected algorithm back to originals
    const selectedAlgo = this.state.cpuScheduling.selectedAlgorithm;
    const selectedResult = results.find(r => r.metrics.algorithm === selectedAlgo);
    if (selectedResult) {
      for (const orig of allProcesses) {
        const scheduled = selectedResult.scheduledProcesses.find(sp => sp.pid === orig.pid);
        if (scheduled) {
          orig.waitingTime = scheduled.waitingTime;
          orig.turnaroundTime = scheduled.turnaroundTime;
        }
      }
    }

    this.state.cpuScheduling.processes = allProcesses;
    this.state.cpuScheduling.readyQueue = allProcesses.filter(p => p.state === 'READY');
    this.state.cpuScheduling.metrics = metrics;
  }

  /** One-shot computation: run all CPU scheduling algorithms on the current process set */
  public computeCPUSchedulingMetrics() {
    this.recomputeSchedulingMetrics();
    this.notifyListeners();
  }

  // Memory Management
  public setMemoryStrategy(strategy: AllocationStrategy) {
    this.state.memory.strategy = strategy;
    this.notifyListeners();
  }

  public simulateMemoryAccess(processId: number, virtualAddress: number) {
    const pcb = this.state.processes.get(processId);
    if (!pcb) return;
    const { physicalAddress, pageFault } = this.memoryManager.translateVirtualAddress(
      processId,
      virtualAddress,
      pcb.pageTable
    );

    if (pageFault) {
      const resolved = this.memoryManager.handlePageFault(processId, virtualAddress, pcb.pageTable);
      if (!resolved) return;
    }
    if (physicalAddress !== null) {
      // Mark frame dirty randomly to simulate writes
      const frameIndex = Math.floor(physicalAddress / 16);
      const frame = this.state.memory.frames[frameIndex];
      if (frame) frame.dirty = Math.random() > 0.6;
    }
    this.notifyListeners();
  }

  public allocateMemory(processId: number, pages: number): boolean {
    let allocated = 0;
    for (const frame of this.state.memory.frames) {
      if (!frame.occupied && allocated < pages) {
        frame.occupied = true;
        frame.processId = processId;
        frame.pageNumber = allocated++;
      }
    }
    this.notifyListeners();
    return allocated === pages;
  }

  public deallocateMemory(processId: number) {
    for (const frame of this.state.memory.frames) {
      if (frame.processId === processId) {
        frame.occupied = false;
        frame.processId = null;
        frame.pageNumber = null;
        frame.dirty = false;
      }
    }
    this.notifyListeners();
  }

  // Disk Scheduling
  public setDiskSchedulingAlgorithm(algorithm: DiskSchedulingAlgorithm) {
    this.state.diskScheduling.algorithm = algorithm;
    this.recomputeDiskSchedule();
    this.notifyListeners();
  }

  public addDiskRequest(trackNumber: number, processId: number, priority: number = 0) {
    this.state.diskScheduling.requests.push({
      trackNumber,
      timestamp: this.state.currentTime,
      processId,
      priority,
    });
    this.recomputeDiskSchedule();
    this.notifyListeners();
  }

  public stepDisk() {
    this.recomputeDiskSchedule(true);
  }

  private recomputeDiskSchedule(stepOnly: boolean = false) {
    const state = this.state.diskScheduling;
    if (state.requests.length === 0) return;

    switch (state.algorithm) {
      case 'SSTF':
        this.diskScheduler.scheduleSSTF(state);
        break;
      case 'SCAN':
        this.diskScheduler.scheduleSCAN(state);
        break;
      case 'C-SCAN':
        this.diskScheduler.scheduleC_SCAN(state);
        break;
      default:
        this.diskScheduler.scheduleFCFS(state);
        break;
    }

    if (stepOnly) {
      // Pop one request to simulate a step execution
      state.requests.shift();
    }

    // Force new refs so UI updates immediately
    state.requests = [...state.requests];
    state.seekSequence = [...state.seekSequence];
    state.movementAnimation = [...state.movementAnimation];
    this.notifyListeners();
  }

  // Update simulation time
  public update(deltaTime: number) {
    if (this.state.paused) return;

    const adjustedDelta = deltaTime * this.state.speed;
    this.state.currentTime += adjustedDelta;

    // Promote NEW -> READY
    this.state.processControl.processes.forEach(p => {
      if (p.state === 'NEW') p.state = 'READY';
    });

    // CPU execution - more realistic simulation
    const ready = this.state.processControl.processes.filter(p => p.state === 'READY' && p.remainingTime > 0);
    let active = this.state.cpuScheduling.currentProcess;

    // Select process if none running
    if (!active || active.remainingTime <= 0 || active.state !== 'RUNNING') {
      if (ready.length > 0) {
        // Select based on algorithm
        switch (this.state.cpuScheduling.selectedAlgorithm) {
          case 'SJF':
            active = ready.reduce((min, p) => (p.remainingTime < min.remainingTime ? p : min));
            break;
          case 'Priority':
            active = ready.reduce((min, p) => (p.priority < min.priority ? p : min));
            break;
          case 'SRTF':
            active = ready.reduce((min, p) => (p.remainingTime < min.remainingTime ? p : min));
            break;
          case 'RR':
            // Round robin - pick first in queue
            active = ready[0];
            break;
          default: // FCFS
            active = ready.sort((a, b) => a.arrivalTime - b.arrivalTime)[0];
            break;
        }
        
        if (active) {
          active.state = 'RUNNING';
          active.contextSwitches += 1;
          this.state.cpuScheduling.currentProcess = active;
        }
      } else {
        this.state.cpuScheduling.currentProcess = null;
      }
    }

    // Execute current process
    if (active && active.state === 'RUNNING') {
      const executionTime = Math.min(adjustedDelta / 100, active.remainingTime);
      active.remainingTime = Math.max(0, active.remainingTime - executionTime);
      
      // Process completed
      if (active.remainingTime <= 0.01) {
        active.remainingTime = 0;
        active.state = 'TERMINATED';
        active.turnaroundTime = this.state.currentTime - active.arrivalTime;
        this.state.cpuScheduling.currentProcess = null;
      } else if (this.state.cpuScheduling.selectedAlgorithm === 'RR') {
        // Round Robin preemption check
        const timeInCPU = this.state.currentTime - active.arrivalTime - active.waitingTime;
        if (timeInCPU >= this.state.cpuScheduling.timeQuantum) {
          active.state = 'READY';
          this.state.cpuScheduling.currentProcess = null;
        }
      }
    }

    // Update waiting times
    this.state.processControl.processes.forEach(p => {
      if (p.state === 'READY') {
        p.waitingTime += adjustedDelta / 100;
      }
    });

    // Recompute metrics periodically
    if (Math.floor(this.state.currentTime) % 100 === 0) {
      this.recomputeSchedulingMetrics();
    }

    // Advance dining philosophers
    this.advanceDiningPhilosophers(adjustedDelta);

    this.notifyListeners();
  }

  // Readers/Writers helpers
  public addReader() {
    const rw = this.state.synchronization.readersWriters;
    const pid = this.state.processCounter++;
    rw.waitingReaders = [...rw.waitingReaders, pid];
    this.notifyListeners();
  }

  public addWriter() {
    const rw = this.state.synchronization.readersWriters;
    const pid = this.state.processCounter++;
    rw.waitingWriters = [...rw.waitingWriters, pid];
    this.notifyListeners();
  }

  public setReadersWritersMode(mode: ReadersWritersMode) {
    const rw = this.state.synchronization.readersWriters;
    rw.mode = mode;
    this.notifyListeners();
  }

  // ==================== Synchronization helpers ====================
  public addProducer() {
    const pid = this.state.processCounter++;
    const producer = this.createProcess(`Producer ${pid}`, 4, 1, this.state.currentTime);
    const pc = this.state.synchronization.producerConsumer;
    pc.producers = [...pc.producers, producer];
    this.notifyListeners();
  }

  public addConsumer() {
    const pid = this.state.processCounter++;
    const consumer = this.createProcess(`Consumer ${pid}`, 4, 1, this.state.currentTime);
    const pc = this.state.synchronization.producerConsumer;
    pc.consumers = [...pc.consumers, consumer];
    this.notifyListeners();
  }

  public fillBufferScenario() {
    const pc = this.state.synchronization.producerConsumer;
    if (pc.producers.length === 0) this.addProducer();
    while (pc.buffer.items.length < pc.buffer.capacity) {
      this.produceOne();
    }
    this.notifyListeners();
  }

  public drainBufferScenario() {
    const pc = this.state.synchronization.producerConsumer;
    if (pc.consumers.length === 0) this.addConsumer();
    while (pc.buffer.items.length > 0) {
      this.consumeOne();
    }
    this.notifyListeners();
  }

  public produceOne() {
    const { producerConsumer } = this.state.synchronization;
    const producer = producerConsumer.producers[0];
    if (!producer) return;
    const ok = this.syncEngine.produceItem(producerConsumer.buffer, `I${producerConsumer.totalProduced + 1}`, producer.pid);
    if (ok) {
      producerConsumer.totalProduced += 1;
      producerConsumer.history.push({
        timestamp: this.state.currentTime,
        action: 'produce',
        pid: producer.pid,
        bufferSize: producerConsumer.buffer.items.length,
      });
    }
    producerConsumer.buffer = { ...producerConsumer.buffer, items: [...producerConsumer.buffer.items] };
    producerConsumer.history = [...producerConsumer.history];
    this.notifyListeners();
  }

  public consumeOne() {
    const { producerConsumer } = this.state.synchronization;
    const consumer = producerConsumer.consumers[0];
    if (!consumer) return;
    const item = this.syncEngine.consumeItem(producerConsumer.buffer, consumer.pid);
    if (item !== null) {
      producerConsumer.totalConsumed += 1;
      producerConsumer.history.push({
        timestamp: this.state.currentTime,
        action: 'consume',
        pid: consumer.pid,
        bufferSize: producerConsumer.buffer.items.length,
      });
    }
    producerConsumer.buffer = { ...producerConsumer.buffer, items: [...producerConsumer.buffer.items] };
    producerConsumer.history = [...producerConsumer.history];
    this.notifyListeners();
  }

  public tickReadersWriters(mode?: ReadersWritersMode) {
    const state = this.state.synchronization.readersWriters;
    if (mode) state.mode = mode;

    // Simple simulation: alternate readers/writers respecting mode
    if (state.mode === 'reader-preference') {
      state.waitingReaders.push(this.state.processCounter++);
      if (!state.resourceMutex.locked) {
        state.resourceMutex.locked = true;
        state.activeReaders += 1;
        state.waitingReaders.shift();
      }
    } else if (state.mode === 'writer-preference') {
      state.waitingWriters.push(this.state.processCounter++);
      if (!state.resourceMutex.locked) {
        state.resourceMutex.locked = true;
        state.activeWriters = 1;
        state.waitingWriters.shift();
      }
    } else {
      // fair mode: toggle between reader and writer
      if (Math.random() > 0.5) {
        state.waitingReaders.push(this.state.processCounter++);
        state.activeReaders += 1;
      } else {
        state.waitingWriters.push(this.state.processCounter++);
        state.activeWriters = 1;
      }
    }

    // Release after one turn
    state.resourceMutex.locked = false;
    state.activeReaders = Math.max(0, state.activeReaders - 1);
    state.activeWriters = 0;
    state.readCount += state.activeReaders;
    state.writeCount += state.activeWriters;
    this.notifyListeners();
  }

  public burstReaders(count: number = 3) {
    for (let i = 0; i < count; i++) {
      this.addReader();
    }
    this.tickReadersWriters();
  }

  public burstWriters(count: number = 2) {
    for (let i = 0; i < count; i++) {
      this.addWriter();
    }
    this.tickReadersWriters();
  }

  public advanceDiningPhilosophers(delta: number) {
    const state = this.state.synchronization.diningPhilosophers;
    state.philosophers.forEach((p, i) => {
      p.timeSinceStateChange += delta;
      
      if (p.state === 'THINKING' && p.timeSinceStateChange > 2000) {
        // Philosopher gets hungry after thinking
        p.state = 'HUNGRY';
        p.timeSinceStateChange = 0;
      } else if (p.state === 'HUNGRY' && p.timeSinceStateChange > 500) {
        // Try to pick up both forks
        const leftFree = state.forks[p.leftFork];
        const rightFree = state.forks[p.rightFork];
        
        if (leftFree && rightFree) {
          // Both forks available - start eating
          state.forks[p.leftFork] = false;
          state.forks[p.rightFork] = false;
          p.state = 'EATING';
          p.mealsEaten += 1;
          p.timeSinceStateChange = 0;
        }
        // If forks not available, stay HUNGRY and try again
      } else if (p.state === 'EATING' && p.timeSinceStateChange > 1500) {
        // Finish eating, release forks, go back to thinking
        state.forks[p.leftFork] = true;
        state.forks[p.rightFork] = true;
        p.state = 'THINKING';
        p.timeSinceStateChange = 0;
      }
    });
  }

  public philosophersAllHungry() {
    const state = this.state.synchronization.diningPhilosophers;
    state.philosophers = state.philosophers.map(p => ({ ...p, state: 'HUNGRY', timeSinceStateChange: 0 }));
    this.notifyListeners();
  }

  public philosophersForceEat() {
    const state = this.state.synchronization.diningPhilosophers;
    state.forks = state.forks.map(() => false);
    state.philosophers = state.philosophers.map(p => ({ ...p, state: 'EATING', mealsEaten: p.mealsEaten + 1 }));
    this.notifyListeners();
  }

  // ==================== Deadlock / Banker's ====================
  public recomputeSafeSequence() {
    const result = this.deadlockEngine.isSafeState(this.state.deadlock);
    this.state.deadlock.safeSequence = result;
  }

  public requestResources(requests: ResourceRequest[]) {
    requests.forEach(req => {
      this.deadlockEngine.requestResource(
        this.state.deadlock,
        req.processId,
        req.resourceType,
        req.quantity,
      );
    });
    this.recomputeSafeSequence();
    this.notifyListeners();
  }

  // Utility methods
  public getProcessById(pid: number): ProcessControlBlock | undefined {
    return this.state.processes.get(pid);
  }

  public getAllProcesses(): ProcessControlBlock[] {
    return Array.from(this.state.processes.values());
  }

  public getProcessesByState(state: ProcessState): ProcessControlBlock[] {
    return this.getAllProcesses().filter(p => p.state === state);
  }
}

// Global instance
let resourceManager: ResourceManager | null = null;

export function getResourceManager(): ResourceManager {
  if (!resourceManager) {
    resourceManager = new ResourceManager();
  }
  return resourceManager;
}

export function resetResourceManager() {
  resourceManager = new ResourceManager();
}
