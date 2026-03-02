import { DiskSchedulingState, DiskRequest, DiskSchedulingAlgorithm } from './types';

export class DiskScheduler {
  // ==================== FCFS (First Come First Served) ====================
  public scheduleFCFS(state: DiskSchedulingState): number[] {
    const sequence = state.requests.map(r => r.trackNumber);
    let totalSeeks = 0;
    let currentHead = state.currentHead;

    state.movementAnimation = [];
    state.movementAnimation.push({ headPosition: currentHead, timestamp: 0 });

    for (let i = 0; i < sequence.length; i++) {
      const track = sequence[i];
      const seeks = Math.abs(track - currentHead);
      totalSeeks += seeks;
      currentHead = track;

      state.movementAnimation.push({
        headPosition: currentHead,
        timestamp: i + 1,
      });
    }

    state.totalSeeks = totalSeeks;
    state.currentHead = currentHead;
    state.seekSequence = sequence;
    return sequence;
  }

  // ==================== SSTF (Shortest Seek Time First) ====================
  public scheduleSSTF(state: DiskSchedulingState): number[] {
    const remaining = [...state.requests];
    const sequence: number[] = [];
    let currentHead = state.currentHead;
    let totalSeeks = 0;

    state.movementAnimation = [];
    state.movementAnimation.push({ headPosition: currentHead, timestamp: 0 });

    while (remaining.length > 0) {
      // Find closest track
      let closestIndex = 0;
      let minDistance = Math.abs(remaining[0].trackNumber - currentHead);

      for (let i = 1; i < remaining.length; i++) {
        const distance = Math.abs(remaining[i].trackNumber - currentHead);
        if (distance < minDistance) {
          minDistance = distance;
          closestIndex = i;
        }
      }

      const selectedRequest = remaining.splice(closestIndex, 1)[0];
      sequence.push(selectedRequest.trackNumber);
      totalSeeks += minDistance;
      currentHead = selectedRequest.trackNumber;

      state.movementAnimation.push({
        headPosition: currentHead,
        timestamp: sequence.length,
      });
    }

    state.totalSeeks = totalSeeks;
    state.currentHead = currentHead;
    state.seekSequence = sequence;
    return sequence;
  }

  // ==================== SCAN (Elevator Algorithm) ====================
  public scheduleSCAN(state: DiskSchedulingState): number[] {
    const sequence: number[] = [];
    const sorted = [...state.requests].sort((a, b) => a.trackNumber - b.trackNumber);

    let currentHead = state.currentHead;
    let direction: 'UP' | 'DOWN' = state.direction;
    let totalSeeks = 0;

    state.movementAnimation = [];
    state.movementAnimation.push({ headPosition: currentHead, timestamp: 0 });

    // Divide requests into left and right of current head
    const left = sorted.filter(r => r.trackNumber < currentHead);
    const right = sorted.filter(r => r.trackNumber >= currentHead);

    if (direction === 'UP') {
      // Go right first, then left
      for (const request of right) {
        totalSeeks += Math.abs(request.trackNumber - currentHead);
        sequence.push(request.trackNumber);
        currentHead = request.trackNumber;

        state.movementAnimation.push({
          headPosition: currentHead,
          timestamp: sequence.length,
        });
      }

      // Go to max and come back
      totalSeeks += Math.abs(state.maxTrack - currentHead);
      currentHead = state.maxTrack;
      state.movementAnimation.push({
        headPosition: currentHead,
        timestamp: sequence.length + 1,
      });

      // Go left
      for (let i = left.length - 1; i >= 0; i--) {
        const request = left[i];
        totalSeeks += Math.abs(request.trackNumber - currentHead);
        sequence.push(request.trackNumber);
        currentHead = request.trackNumber;

        state.movementAnimation.push({
          headPosition: currentHead,
          timestamp: sequence.length,
        });
      }
    } else {
      // Go left first, then right
      for (let i = left.length - 1; i >= 0; i--) {
        const request = left[i];
        totalSeeks += Math.abs(request.trackNumber - currentHead);
        sequence.push(request.trackNumber);
        currentHead = request.trackNumber;

        state.movementAnimation.push({
          headPosition: currentHead,
          timestamp: sequence.length,
        });
      }

      // Go to 0 and come back
      totalSeeks += Math.abs(0 - currentHead);
      currentHead = 0;
      state.movementAnimation.push({
        headPosition: currentHead,
        timestamp: sequence.length + 1,
      });

      // Go right
      for (const request of right) {
        totalSeeks += Math.abs(request.trackNumber - currentHead);
        sequence.push(request.trackNumber);
        currentHead = request.trackNumber;

        state.movementAnimation.push({
          headPosition: currentHead,
          timestamp: sequence.length,
        });
      }
    }

    state.totalSeeks = totalSeeks;
    state.currentHead = currentHead;
    state.seekSequence = sequence;
    state.direction = direction === 'UP' ? 'DOWN' : 'UP';
    return sequence;
  }

  // ==================== C-SCAN (Circular SCAN) ====================
  public scheduleC_SCAN(state: DiskSchedulingState): number[] {
    const sequence: number[] = [];
    const sorted = [...state.requests].sort((a, b) => a.trackNumber - b.trackNumber);

    let currentHead = state.currentHead;
    let totalSeeks = 0;

    state.movementAnimation = [];
    state.movementAnimation.push({ headPosition: currentHead, timestamp: 0 });

    const left = sorted.filter(r => r.trackNumber < currentHead);
    const right = sorted.filter(r => r.trackNumber >= currentHead);

    // Always go from low to high (circular)
    // First serve requests to the right
    for (const request of right) {
      totalSeeks += Math.abs(request.trackNumber - currentHead);
      sequence.push(request.trackNumber);
      currentHead = request.trackNumber;

      state.movementAnimation.push({
        headPosition: currentHead,
        timestamp: sequence.length,
      });
    }

    // Jump to max track
    totalSeeks += Math.abs(state.maxTrack - currentHead);
    currentHead = state.maxTrack;
    state.movementAnimation.push({
      headPosition: currentHead,
      timestamp: sequence.length + 1,
    });

    // Jump back to 0
    totalSeeks += state.maxTrack;
    currentHead = 0;
    state.movementAnimation.push({
      headPosition: currentHead,
      timestamp: sequence.length + 2,
    });

    // Serve requests to the left
    for (let i = left.length - 1; i >= 0; i--) {
      const request = left[i];
      totalSeeks += Math.abs(request.trackNumber - currentHead);
      sequence.push(request.trackNumber);
      currentHead = request.trackNumber;

      state.movementAnimation.push({
        headPosition: currentHead,
        timestamp: sequence.length,
      });
    }

    state.totalSeeks = totalSeeks;
    state.currentHead = currentHead;
    state.seekSequence = sequence;
    return sequence;
  }

  // ==================== Schedule Selection ====================
  public scheduleRequests(state: DiskSchedulingState): number[] {
    switch (state.algorithm) {
      case 'FCFS':
        return this.scheduleFCFS(state);
      case 'SSTF':
        return this.scheduleSSTF(state);
      case 'SCAN':
        return this.scheduleSCAN(state);
      case 'C-SCAN':
        return this.scheduleC_SCAN(state);
      default:
        return this.scheduleFCFS(state);
    }
  }

  // ==================== Analysis ====================
  public compareAlgorithms(
    requests: DiskRequest[],
    maxTrack: number
  ): { algorithm: DiskSchedulingAlgorithm; totalSeeks: number }[] {
    const results: { algorithm: DiskSchedulingAlgorithm; totalSeeks: number }[] = [];

    const algorithms: DiskSchedulingAlgorithm[] = ['FCFS', 'SSTF', 'SCAN', 'C-SCAN'];

    for (const algorithm of algorithms) {
      const state: DiskSchedulingState = {
        algorithm,
        requests: [...requests],
        currentHead: 0,
        direction: 'UP',
        totalSeeks: 0,
        maxTrack,
        seekSequence: [],
        movementAnimation: [],
      };

      this.scheduleRequests(state);
      results.push({ algorithm, totalSeeks: state.totalSeeks });
    }

    return results;
  }

  // ==================== Seek Time Calculation ====================
  public calculateAverageSeekTime(totalSeeks: number, requestCount: number): number {
    return requestCount > 0 ? totalSeeks / requestCount : 0;
  }

  public calculateMaxSeekTime(state: DiskSchedulingState): number {
    if (state.seekSequence.length === 0) return 0;

    let maxSeek = 0;
    let currentHead = 0;

    for (const track of state.seekSequence) {
      const seek = Math.abs(track - currentHead);
      maxSeek = Math.max(maxSeek, seek);
      currentHead = track;
    }

    return maxSeek;
  }

  // ==================== Visualization ====================
  public getHeadPosition(state: DiskSchedulingState, timestamp: number): number {
    if (timestamp < 0 || state.movementAnimation.length === 0) {
      return state.currentHead;
    }

    const nearestFrames = state.movementAnimation.filter(a => a.timestamp <= timestamp);
    if (nearestFrames.length === 0) {
      return state.currentHead;
    }

    return nearestFrames[nearestFrames.length - 1].headPosition;
  }
}

export function createDiskScheduler(): DiskScheduler {
  return new DiskScheduler();
}
