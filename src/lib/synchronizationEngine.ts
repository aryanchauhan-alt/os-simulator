import {
  ProducerConsumerState,
  DiningPhilosophersState,
  ReadersWritersState,
  BoundedBuffer,
  Philosopher,
  ReadersWritersMode,
  ProcessControlBlock,
} from './types';
import { ResourceManager } from './resourceManager';

export class SynchronizationEngine {
  constructor(private resourceManager: ResourceManager) {}

  // ==================== Producer-Consumer ====================
  public produceItem(buffer: BoundedBuffer, item: any, producerId: number): boolean {
    // Wait on empty semaphore (buffer not full)
    if (buffer.semaphoreEmpty.count <= 0) {
      buffer.semaphoreEmpty.waitingQueue.push(producerId);
      return false;
    }

    // Acquire mutex
    if (buffer.mutexBuffer.locked && buffer.mutexBuffer.owner !== producerId) {
      buffer.mutexBuffer.waitingQueue.push(producerId);
      return false;
    }

    buffer.mutexBuffer.locked = true;
    buffer.mutexBuffer.owner = producerId;

    // Add item to buffer
    if (buffer.items.length < buffer.capacity) {
      buffer.items.push(item);
      buffer.in = (buffer.in + 1) % buffer.capacity;

      // Update semaphores
      buffer.semaphoreEmpty.count--;
      buffer.semaphoreFull.count++;

      // Release waiting consumers
      if (buffer.semaphoreFull.waitingQueue.length > 0) {
        buffer.semaphoreFull.waitingQueue.shift();
      }
    }

    // Release mutex
    buffer.mutexBuffer.locked = false;
    buffer.mutexBuffer.owner = null;

    if (buffer.mutexBuffer.waitingQueue.length > 0) {
      buffer.mutexBuffer.waitingQueue.shift();
    }

    return true;
  }

  public consumeItem(buffer: BoundedBuffer, consumerId: number): any | null {
    // Wait on full semaphore (buffer not empty)
    if (buffer.semaphoreFull.count <= 0) {
      buffer.semaphoreFull.waitingQueue.push(consumerId);
      return null;
    }

    // Acquire mutex
    if (buffer.mutexBuffer.locked && buffer.mutexBuffer.owner !== consumerId) {
      buffer.mutexBuffer.waitingQueue.push(consumerId);
      return null;
    }

    buffer.mutexBuffer.locked = true;
    buffer.mutexBuffer.owner = consumerId;

    // Remove item from buffer
    let item = null;
    if (buffer.items.length > 0) {
      item = buffer.items.shift();
      buffer.out = (buffer.out + 1) % buffer.capacity;

      // Update semaphores
      buffer.semaphoreFull.count--;
      buffer.semaphoreEmpty.count++;

      // Release waiting producers
      if (buffer.semaphoreEmpty.waitingQueue.length > 0) {
        buffer.semaphoreEmpty.waitingQueue.shift();
      }
    }

    // Release mutex
    buffer.mutexBuffer.locked = false;
    buffer.mutexBuffer.owner = null;

    if (buffer.mutexBuffer.waitingQueue.length > 0) {
      buffer.mutexBuffer.waitingQueue.shift();
    }

    return item;
  }

  // ==================== Dining Philosophers ====================
  public updateDiningPhilosophers(state: DiningPhilosophersState, deltaTime: number): void {
    for (const philosopher of state.philosophers) {
      philosopher.timeSinceStateChange += deltaTime;

      if (state.deadlockDetected) {
        continue; // Don't update if deadlocked
      }

      switch (philosopher.state) {
        case 'THINKING':
          if (philosopher.timeSinceStateChange > 2000 + Math.random() * 1000) {
            philosopher.state = 'HUNGRY';
            philosopher.timeSinceStateChange = 0;
          }
          break;

        case 'HUNGRY':
          // Try to pick up forks
          const leftForkAvailable = state.forks[philosopher.leftFork];
          const rightForkAvailable = state.forks[philosopher.rightFork];

          if (leftForkAvailable && rightForkAvailable) {
            state.forks[philosopher.leftFork] = false;
            state.forks[philosopher.rightFork] = false;
            philosopher.state = 'EATING';
            philosopher.timeSinceStateChange = 0;
          }
          break;

        case 'EATING':
          if (philosopher.timeSinceStateChange > 1000 + Math.random() * 500) {
            // Release forks
            state.forks[philosopher.leftFork] = true;
            state.forks[philosopher.rightFork] = true;
            philosopher.state = 'THINKING';
            philosopher.mealsEaten++;
            philosopher.timeSinceStateChange = 0;
          }
          break;
      }
    }

    // Check for deadlock
    this.detectDeadlock(state);
  }

  private detectDeadlock(state: DiningPhilosophersState): void {
    // Deadlock detection: all philosophers are hungry and no one can eat
    const allHungryOrThinking = state.philosophers.every(
      p => p.state === 'HUNGRY' || p.state === 'THINKING'
    );
    const allForksUnavailable = state.forks.every(f => !f);

    const hungryPhilosophers = state.philosophers.filter(p => p.state === 'HUNGRY');

    if (hungryPhilosophers.length > 0 && allForksUnavailable && allHungryOrThinking) {
      state.deadlockDetected = true;
      state.deadlockDetails = `${hungryPhilosophers.length} philosophers are hungry but all forks are in use`;
    } else {
      state.deadlockDetected = false;
    }
  }

  public resolvePhilosopherDeadlock(state: DiningPhilosophersState): void {
    // Implement deadlock prevention: philosopher with odd ID puts fork down
    state.philosophers.forEach(philosopher => {
      if (philosopher.id % 2 === 1) {
        if (philosopher.state === 'HUNGRY') {
          philosopher.state = 'THINKING';
          philosopher.timeSinceStateChange = 0;
          state.forks[philosopher.leftFork] = true;
          state.forks[philosopher.rightFork] = true;
        }
      }
    });
    state.deadlockDetected = false;
  }

  // ==================== Readers-Writers ====================
  public readerEnter(state: ReadersWritersState, readerId: number): boolean {
    switch (state.mode) {
      case 'reader-preference':
        return this.readerEnterPreference(state, readerId);
      case 'writer-preference':
        return this.readerEnterWriterPref(state, readerId);
      case 'fair':
        return this.readerEnterFair(state, readerId);
      default:
        return false;
    }
  }

  public readerExit(state: ReadersWritersState, readerId: number): void {
    state.activeReaders--;

    if (state.activeReaders === 0) {
      // Release write lock if no more readers
      state.resourceMutex.locked = false;
    }
  }

  public writerEnter(state: ReadersWritersState, writerId: number): boolean {
    switch (state.mode) {
      case 'reader-preference':
        return this.writerEnterPreference(state, writerId);
      case 'writer-preference':
        return this.writerEnterWriterPref(state, writerId);
      case 'fair':
        return this.writerEnterFair(state, writerId);
      default:
        return false;
    }
  }

  public writerExit(state: ReadersWritersState, writerId: number): void {
    state.activeWriters--;
    state.resourceMutex.locked = false;
  }

  private readerEnterPreference(state: ReadersWritersState, readerId: number): boolean {
    // Readers have preference
    if (state.activeWriters > 0 || state.waitingWriters.length > 0) {
      state.waitingReaders.push(readerId);
      return false;
    }

    state.activeReaders++;
    if (state.activeReaders === 1) {
      state.resourceMutex.locked = true;
    }
    return true;
  }

  private readerEnterWriterPref(state: ReadersWritersState, readerId: number): boolean {
    // Writers have preference
    if (state.activeWriters > 0 || state.writeCount > 0) {
      state.waitingReaders.push(readerId);
      return false;
    }

    if (state.readMutex.locked && state.readMutex.owner !== readerId) {
      return false;
    }

    state.readMutex.locked = true;
    state.activeReaders++;
    if (state.activeReaders === 1) {
      state.resourceMutex.locked = true;
    }
    return true;
  }

  private readerEnterFair(state: ReadersWritersState, readerId: number): boolean {
    // Fair access
    if (state.activeWriters > 0 || state.waitingWriters.length > 0) {
      state.waitingReaders.push(readerId);
      return false;
    }

    state.activeReaders++;
    if (state.activeReaders === 1) {
      state.resourceMutex.locked = true;
    }
    return true;
  }

  private writerEnterPreference(state: ReadersWritersState, writerId: number): boolean {
    if (state.activeReaders > 0 || state.activeWriters > 0) {
      state.waitingWriters.push(writerId);
      return false;
    }

    state.activeWriters++;
    state.resourceMutex.locked = true;
    return true;
  }

  private writerEnterWriterPref(state: ReadersWritersState, writerId: number): boolean {
    state.writeCount++;
    if (state.activeReaders > 0 || state.activeWriters > 0) {
      state.waitingWriters.push(writerId);
      return false;
    }

    state.activeWriters++;
    state.resourceMutex.locked = true;
    return true;
  }

  private writerEnterFair(state: ReadersWritersState, writerId: number): boolean {
    if (state.activeReaders > 0 || state.activeWriters > 0) {
      state.waitingWriters.push(writerId);
      return false;
    }

    state.activeWriters++;
    state.resourceMutex.locked = true;
    return true;
  }

  public changeReadersWritersMode(state: ReadersWritersState, mode: ReadersWritersMode): void {
    state.mode = mode;
    // Reset state for new mode
    state.activeReaders = 0;
    state.activeWriters = 0;
    state.waitingReaders = [];
    state.waitingWriters = [];
    state.readCount = 0;
    state.writeCount = 0;
  }
}

export function createSynchronizationEngine(rm: ResourceManager): SynchronizationEngine {
  return new SynchronizationEngine(rm);
}
