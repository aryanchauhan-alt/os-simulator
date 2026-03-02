// Process states
export type ProcessState = 'NEW' | 'READY' | 'RUNNING' | 'WAITING' | 'TERMINATED';

// Process Control Block
export interface ProcessControlBlock {
  pid: number;
  name: string;
  state: ProcessState;
  priority: number;
  arrivalTime: number;
  burstTime: number;
  remainingTime: number;
  waitingTime: number;
  turnaroundTime: number;
  contextSwitches: number;
  cpuAffinity: number;
  pageTable: PageTableEntry[];
  openFiles: number[];
  signals: Signal[];
}

export interface PageTableEntry {
  virtualPage: number;
  physicalPage: number | null;
  valid: boolean;
  dirty: boolean;
  accessed: boolean;
}

export interface Signal {
  type: string;
  handler: string;
}

// Synchronization primitives
export interface Semaphore {
  id: string;
  count: number;
  waitingQueue: number[]; // PIDs waiting
}

export interface Mutex {
  id: string;
  locked: boolean;
  owner: number | null; // PID of owner
  waitingQueue: number[];
}

// Producer-Consumer
export interface BoundedBuffer<T = any> {
  items: T[];
  capacity: number;
  in: number;
  out: number;
  semaphoreEmpty: Semaphore;
  semaphoreFull: Semaphore;
  mutexBuffer: Mutex;
}

export interface ProducerConsumerState {
  buffer: BoundedBuffer;
  producers: ProcessControlBlock[];
  consumers: ProcessControlBlock[];
  totalProduced: number;
  totalConsumed: number;
  history: Array<{
    timestamp: number;
    action: string;
    pid: number;
    bufferSize: number;
  }>;
}

// Dining Philosophers
export interface Philosopher {
  id: number;
  state: 'THINKING' | 'HUNGRY' | 'EATING';
  leftFork: number; // fork ID
  rightFork: number;
  timeSinceStateChange: number;
  mealsEaten: number;
}

export interface DiningPhilosophersState {
  philosophers: Philosopher[];
  forks: boolean[]; // true = available
  deadlockDetected: boolean;
  deadlockDetails?: string;
}

// Readers-Writers
export type ReadersWritersMode = 'reader-preference' | 'writer-preference' | 'fair';

export interface ReadersWritersState {
  mode: ReadersWritersMode;
  activeReaders: number;
  activeWriters: number;
  waitingReaders: number[];
  waitingWriters: number[];
  resourceMutex: Mutex;
  readMutex: Mutex;
  writeMutex: Mutex;
  readCount: number;
  writeCount: number;
}

// Deadlock & Banker's Algorithm
export interface ResourceRequest {
  processId: number;
  resourceType: string;
  quantity: number;
}

export interface SafeSequence {
  sequence: number[];
  isSafe: boolean;
  reason: string;
}

export interface BankersState {
  processes: ProcessControlBlock[];
  resourceTypes: Map<string, number>; // total available
  allocated: Map<string, number[]>; // allocated per process
  maximum: Map<string, number[]>; // max needed per process
  available: Map<string, number>; // currently available
  safeSequence?: SafeSequence;
}

// CPU Scheduling
export type SchedulingAlgorithm = 'FCFS' | 'SJF' | 'SRTF' | 'RR' | 'Priority';

export interface SchedulingMetrics {
  algorithm: SchedulingAlgorithm;
  averageWaitingTime: number;
  averageTurnaroundTime: number;
  contextSwitches: number;
  cpuUtilization: number;
  ganttChart: GanttEntry[];
}

export interface GanttEntry {
  processId: number;
  startTime: number;
  endTime: number;
  order: number;
}

export interface CPUSchedulingState {
  processes: ProcessControlBlock[];
  currentProcess: ProcessControlBlock | null;
  readyQueue: ProcessControlBlock[];
  timeQuantum: number; // for RR
  currentTime: number;
  metrics: SchedulingMetrics[];
  selectedAlgorithm: SchedulingAlgorithm;
}

// Memory Management
export type AllocationStrategy = 'paging' | 'segmentation';

export interface PageFault {
  virtualAddress: number;
  timestamp: number;
  processId: number;
}

export interface MemoryFrame {
  frameNumber: number;
  occupied: boolean;
  processId: number | null;
  pageNumber: number | null;
  dirty: boolean;
}

export interface Segment {
  segmentId: number;
  base: number;
  limit: number;
  processId: number;
}

export interface MemoryState {
  strategy: AllocationStrategy;
  totalMemory: number;
  frames: MemoryFrame[];
  segments: Segment[];
  pageFaults: PageFault[];
  pageReplacements: number;
  swapSpace: Map<number, number>; // processId -> disk address
  tlbHits: number;
  tlbMisses: number;
}

// Disk Scheduling
export type DiskSchedulingAlgorithm = 'FCFS' | 'SSTF' | 'SCAN' | 'C-SCAN';

export interface DiskRequest {
  trackNumber: number;
  timestamp: number;
  processId: number;
  priority: number;
}

export interface DiskSchedulingState {
  algorithm: DiskSchedulingAlgorithm;
  requests: DiskRequest[];
  currentHead: number;
  direction: 'UP' | 'DOWN'; // for SCAN
  totalSeeks: number;
  maxTrack: number;
  seekSequence: number[];
  movementAnimation: Array<{
    headPosition: number;
    timestamp: number;
  }>;
}

// System-wide state
export interface OSSimulatorState {
  processes: Map<number, ProcessControlBlock>;
  processCounter: number;
  currentTime: number;
  paused: boolean;
  speed: number; // 0.1 to 5.0x
  
  // Module states
  processControl: {
    processes: ProcessControlBlock[];
    systemCalls: SystemCall[];
  };
  synchronization: {
    producerConsumer: ProducerConsumerState;
    diningPhilosophers: DiningPhilosophersState;
    readersWriters: ReadersWritersState;
  };
  deadlock: BankersState;
  cpuScheduling: CPUSchedulingState;
  memory: MemoryState;
  diskScheduling: DiskSchedulingState;
}

// System Calls
export type SystemCallType = 'fork' | 'exec' | 'wait' | 'exit' | 'read' | 'write' | 'malloc' | 'free';

export interface SystemCall {
  id: string;
  type: SystemCallType;
  processId: number;
  timestamp: number;
  duration: number;
  result: boolean;
  details: Record<string, any>;
  interruptRequested: boolean;
}

export interface Interrupt {
  id: string;
  type: 'TIMER' | 'IO' | 'EXCEPTION' | 'SYSCALL';
  source: string;
  timestamp: number;
  affectedProcess: number;
  handled: boolean;
}

// Animation frame for visualization
export interface AnimationFrame {
  timestamp: number;
  state: Partial<OSSimulatorState>;
  changes: string[]; // description of what changed
}
