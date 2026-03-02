import { BankersState, SafeSequence, ProcessControlBlock } from './types';

export class DeadlockEngine {
  // ==================== Banker's Algorithm ====================
  public isSafeState(state: BankersState): SafeSequence {
    const n = state.processes.length;
    const work = new Map(state.available);
    const finish: boolean[] = new Array(n).fill(false);
    const sequence: number[] = [];

    for (let i = 0; i < n; i++) {
      let found = false;

      for (let j = 0; j < n; j++) {
        if (finish[j]) continue;

        const pid = state.processes[j].pid;
        let canAllocate = true;

        // Check if process j needs can be satisfied
        for (const [resourceType, _] of state.available) {
          const needed = this.getNeed(state, pid, resourceType);
          const available = work.get(resourceType) || 0;

          if (needed > available) {
            canAllocate = false;
            break;
          }
        }

        if (canAllocate) {
          // Allocate resources to process j
          for (const [resourceType, _] of state.available) {
            const allocated = state.allocated.get(resourceType)?.[j] || 0;
            const currentWork = work.get(resourceType) || 0;
            work.set(resourceType, currentWork + allocated);
          }

          finish[j] = true;
          sequence.push(pid);
          found = true;
          break;
        }
      }

      if (!found) {
        // Deadlock detected
        const unfinishedPids = state.processes
          .filter((_, i) => !finish[i])
          .map(p => p.pid);

        return {
          sequence: sequence,
          isSafe: false,
          reason: `Deadlock detected. Processes unable to complete: ${unfinishedPids.join(', ')}`,
        };
      }
    }

    return {
      sequence,
      isSafe: true,
      reason: 'Safe sequence found. All processes can complete.',
    };
  }

  public requestResource(
    state: BankersState,
    processId: number,
    resourceType: string,
    quantity: number
  ): { approved: boolean; reason: string } {
    const process = state.processes.find(p => p.pid === processId);
    if (!process) {
      return { approved: false, reason: `Process ${processId} not found` };
    }

    const available = state.available.get(resourceType) || 0;
    if (available < quantity) {
      return {
        approved: false,
        reason: `Insufficient resources. Need: ${quantity}, Available: ${available}`,
      };
    }

    // Make tentative allocation
    const oldAllocated = [...(state.allocated.get(resourceType) || [])];
    const processIndex = state.processes.findIndex(p => p.pid === processId);
    const currentAllocated = oldAllocated[processIndex] || 0;

    oldAllocated[processIndex] = currentAllocated + quantity;
    state.allocated.set(resourceType, oldAllocated);

    const newAvailable = available - quantity;
    state.available.set(resourceType, newAvailable);

    // Check if new state is safe
    const safeSequence = this.isSafeState(state);

    if (safeSequence.isSafe) {
      state.safeSequence = safeSequence;
      return {
        approved: true,
        reason: `Resource allocated. Safe state maintained.`,
      };
    } else {
      // Revert allocation
      state.allocated.set(resourceType, oldAllocated.map((_, i) => 
        i === processIndex ? currentAllocated : _
      ));
      state.available.set(resourceType, available);

      return {
        approved: false,
        reason: `Request denied. Would cause unsafe state: ${safeSequence.reason}`,
      };
    }
  }

  public releaseResource(
    state: BankersState,
    processId: number,
    resourceType: string,
    quantity: number
  ): { approved: boolean; reason: string } {
    const processIndex = state.processes.findIndex(p => p.pid === processId);
    if (processIndex === -1) {
      return { approved: false, reason: `Process ${processId} not found` };
    }

    const allocated = state.allocated.get(resourceType) || [];
    const currentAllocated = allocated[processIndex] || 0;

    if (currentAllocated < quantity) {
      return {
        approved: false,
        reason: `Cannot release more than allocated. Allocated: ${currentAllocated}, Requesting: ${quantity}`,
      };
    }

    const newAllocated = [...allocated];
    newAllocated[processIndex] = currentAllocated - quantity;
    state.allocated.set(resourceType, newAllocated);

    const available = state.available.get(resourceType) || 0;
    state.available.set(resourceType, available + quantity);

    // Verify safe state
    const safeSequence = this.isSafeState(state);
    state.safeSequence = safeSequence;

    return {
      approved: true,
      reason: `Resource released. Current state: ${safeSequence.isSafe ? 'SAFE' : 'UNSAFE'}`,
    };
  }

  private getNeed(state: BankersState, processId: number, resourceType: string): number {
    const processIndex = state.processes.findIndex(p => p.pid === processId);
    if (processIndex === -1) return 0;

    const maximum = state.maximum.get(resourceType)?.[processIndex] || 0;
    const allocated = state.allocated.get(resourceType)?.[processIndex] || 0;

    return maximum - allocated;
  }

  // ==================== Resource Allocation Graph ====================
  public buildResourceAllocationGraph(state: BankersState) {
    const graph = {
      processNodes: state.processes.map(p => ({ id: p.pid, name: p.name })),
      resourceNodes: Array.from(state.available.keys()),
      edges: [] as Array<{ from: number | string; to: number | string; type: 'request' | 'allocation' }>,
    };

    // Add edges for allocations and requests
    for (let i = 0; i < state.processes.length; i++) {
      const processId = state.processes[i].pid;

      for (const [resourceType, _] of state.available) {
        const allocated = state.allocated.get(resourceType)?.[i] || 0;
        if (allocated > 0) {
          // Process has allocated resource
          graph.edges.push({
            from: resourceType,
            to: processId,
            type: 'allocation',
          });
        }

        const needed = this.getNeed(state, processId, resourceType);
        if (needed > 0) {
          // Process needs resource
          graph.edges.push({
            from: processId,
            to: resourceType,
            type: 'request',
          });
        }
      }
    }

    return graph;
  }

  // ==================== Deadlock Detection ====================
  public detectCircularWait(state: BankersState): { circular: boolean; cycle: number[] } {
    const graph = this.buildResourceAllocationGraph(state);
    const visited = new Set<number>();
    const recursionStack = new Set<number>();

    const hasCycle = (nodeId: number): boolean => {
      visited.add(nodeId);
      recursionStack.add(nodeId);

      // Find all neighbors
      const neighbors = graph.edges
        .filter(e => typeof e.from === 'number' && e.from === nodeId)
        .map(e => e.to as number);

      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          if (hasCycle(neighbor)) {
            return true;
          }
        } else if (recursionStack.has(neighbor)) {
          return true;
        }
      }

      recursionStack.delete(nodeId);
      return false;
    };

    // Check for cycles
    for (const process of state.processes) {
      if (!visited.has(process.pid)) {
        if (hasCycle(process.pid)) {
          return { circular: true, cycle: [process.pid] };
        }
      }
    }

    return { circular: false, cycle: [] };
  }

  // ==================== Deadlock Prevention Strategies ====================
  public preventMutualExclusion(
    state: BankersState
  ): { strategy: string; description: string } {
    return {
      strategy: 'SHARED RESOURCES',
      description: 'Make resources shared (read-only) where possible to prevent mutual exclusion',
    };
  }

  public preventHoldAndWait(
    state: BankersState
  ): { strategy: string; description: string } {
    return {
      strategy: 'PREALLOCATION',
      description: 'Require processes to request all resources at once before starting',
    };
  }

  public preventNoPreemption(
    state: BankersState
  ): { strategy: string; description: string } {
    return {
      strategy: 'PREEMPTION',
      description: 'Allow preemption of allocated resources from processes',
    };
  }

  public preventCircularWait(
    state: BankersState
  ): { strategy: string; description: string } {
    return {
      strategy: 'RESOURCE ORDERING',
      description: 'Number resources and require processes to request them in increasing order',
    };
  }

  // ==================== Deadlock Avoidance ====================
  public checkBeforeAllocation(
    state: BankersState,
    processId: number,
    resourceType: string,
    quantity: number
  ): boolean {
    // Make tentative allocation
    const processIndex = state.processes.findIndex(p => p.pid === processId);
    const oldAllocated = [...(state.allocated.get(resourceType) || [])];
    const currentAllocated = oldAllocated[processIndex] || 0;

    oldAllocated[processIndex] = currentAllocated + quantity;
    state.allocated.set(resourceType, oldAllocated);

    // Check if safe
    const result = this.isSafeState(state);

    // Revert
    state.allocated.set(resourceType, oldAllocated.map((_, i) =>
      i === processIndex ? currentAllocated : _
    ));

    return result.isSafe;
  }
}

export function createDeadlockEngine(): DeadlockEngine {
  return new DeadlockEngine();
}
