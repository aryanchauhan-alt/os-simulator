import {
  ProcessControlBlock,
  SchedulingAlgorithm,
  SchedulingMetrics,
  GanttEntry,
  CPUSchedulingState,
} from './types';

export class CPUScheduler {
  public schedule(
    algorithm: SchedulingAlgorithm,
    processes: ProcessControlBlock[],
    timeQuantum: number = 2
  ): { ganttChart: GanttEntry[]; metrics: SchedulingMetrics; scheduledProcesses: ProcessControlBlock[] } {
    const processesCopy: ProcessControlBlock[] = JSON.parse(JSON.stringify(processes));

    let result: { ganttChart: GanttEntry[]; metrics: SchedulingMetrics };
    switch (algorithm) {
      case 'FCFS':
        result = this.fcfs(processesCopy);
        break;
      case 'SJF':
        result = this.sjf(processesCopy);
        break;
      case 'SRTF':
        result = this.srtf(processesCopy);
        break;
      case 'RR':
        result = this.roundRobin(processesCopy, timeQuantum);
        break;
      case 'Priority':
        result = this.priorityScheduling(processesCopy);
        break;
      default:
        result = this.fcfs(processesCopy);
        break;
    }
    return { ...result, scheduledProcesses: processesCopy };
  }

  // ==================== First Come First Served (FCFS) ====================
  private fcfs(processes: ProcessControlBlock[]): {
    ganttChart: GanttEntry[];
    metrics: SchedulingMetrics;
  } {
    const ganttChart: GanttEntry[] = [];
    const sorted = [...processes].sort((a, b) => a.arrivalTime - b.arrivalTime);

    let currentTime = 0;
    let order = 0;

    for (const process of sorted) {
      const startTime = Math.max(currentTime, process.arrivalTime);
      const endTime = startTime + process.burstTime;

      ganttChart.push({
        processId: process.pid,
        startTime,
        endTime,
        order: order++,
      });

      process.waitingTime = startTime - process.arrivalTime;
      process.turnaroundTime = endTime - process.arrivalTime;
      currentTime = endTime;
    }

    const metrics = this.calculateMetrics('FCFS', processes, ganttChart);
    return { ganttChart, metrics };
  }

  // ==================== Shortest Job First (SJF) ====================
  private sjf(processes: ProcessControlBlock[]): {
    ganttChart: GanttEntry[];
    metrics: SchedulingMetrics;
  } {
    const ganttChart: GanttEntry[] = [];
    const ready = [...processes].sort((a, b) => a.arrivalTime - b.arrivalTime);
    const completed: ProcessControlBlock[] = [];

    let currentTime = 0;
    let order = 0;

    while (completed.length < ready.length) {
      // Get all processes that have arrived
      const available = ready.filter(
        p => p.arrivalTime <= currentTime && !completed.includes(p)
      );

      if (available.length === 0) {
        // Jump to next arrival
        const nextProcess = ready.find(p => !completed.includes(p));
        if (nextProcess) {
          currentTime = nextProcess.arrivalTime;
        }
        continue;
      }

      // Select shortest job
      const selected = available.reduce((min, p) =>
        p.burstTime < min.burstTime ? p : min
      );

      const startTime = currentTime;
      const endTime = startTime + selected.burstTime;

      ganttChart.push({
        processId: selected.pid,
        startTime,
        endTime,
        order: order++,
      });

      selected.waitingTime = startTime - selected.arrivalTime;
      selected.turnaroundTime = endTime - selected.arrivalTime;
      completed.push(selected);
      currentTime = endTime;
    }

    const metrics = this.calculateMetrics('SJF', processes, ganttChart);
    return { ganttChart, metrics };
  }

  // ==================== Shortest Remaining Time First (SRTF) ====================
  private srtf(processes: ProcessControlBlock[]): {
    ganttChart: GanttEntry[];
    metrics: SchedulingMetrics;
  } {
    const ganttChart: GanttEntry[] = [];
    const procs = processes.map(p => ({ ...p, remainingTime: p.burstTime }));

    let currentTime = 0;
    let completedCount = 0;
    let order = 0;
    let currentPid = -1;
    let segmentStart = 0;

    while (completedCount < procs.length) {
      const available = procs.filter(
        p => p.arrivalTime <= currentTime && p.remainingTime > 0
      );

      if (available.length === 0) {
        // Close current segment if any
        if (currentPid !== -1) {
          ganttChart.push({ processId: currentPid, startTime: segmentStart, endTime: currentTime, order: order++ });
          currentPid = -1;
        }
        const nextProcess = procs.find(p => p.remainingTime > 0);
        if (nextProcess) {
          currentTime = nextProcess.arrivalTime;
        }
        continue;
      }

      // Select process with shortest remaining time
      const selected = available.reduce((min, p) =>
        p.remainingTime < min.remainingTime ? p : min
      );

      // Context switch — close previous segment, start new one
      if (selected.pid !== currentPid) {
        if (currentPid !== -1) {
          ganttChart.push({ processId: currentPid, startTime: segmentStart, endTime: currentTime, order: order++ });
        }
        currentPid = selected.pid;
        segmentStart = currentTime;
      }

      selected.remainingTime -= 1;
      currentTime += 1;

      if (selected.remainingTime === 0) {
        ganttChart.push({ processId: selected.pid, startTime: segmentStart, endTime: currentTime, order: order++ });
        currentPid = -1;
        selected.waitingTime = currentTime - selected.arrivalTime - selected.burstTime;
        selected.turnaroundTime = currentTime - selected.arrivalTime;
        completedCount++;
      }
    }

    // Copy computed values back to the processes parameter so calculateMetrics reads them
    for (const pc of procs) {
      const orig = processes.find(p => p.pid === pc.pid);
      if (orig) {
        orig.waitingTime = pc.waitingTime;
        orig.turnaroundTime = pc.turnaroundTime;
      }
    }

    const metrics = this.calculateMetrics('SRTF', processes, ganttChart);
    return { ganttChart, metrics };
  }

  // ==================== Round Robin (RR) ====================
  private roundRobin(
    processes: ProcessControlBlock[],
    timeQuantum: number
  ): { ganttChart: GanttEntry[]; metrics: SchedulingMetrics } {
    const ganttChart: GanttEntry[] = [];
    const queue = [...processes]
      .sort((a, b) => a.arrivalTime - b.arrivalTime)
      .map(p => ({ ...p, remainingTime: p.burstTime }));

    let currentTime = 0;
    let order = 0;
    let queueIndex = 0;
    const startTimes = new Map<number, number>();

    while (queue.some(p => p.remainingTime > 0)) {
      // Rotate queue
      let process = queue[queueIndex % queue.length];

      // Skip completed processes
      while (process.remainingTime <= 0) {
        queueIndex++;
        process = queue[queueIndex % queue.length];
      }

      if (!startTimes.has(process.pid)) {
        startTimes.set(process.pid, Math.max(currentTime, process.arrivalTime));
      }

      const timeSlice = Math.min(timeQuantum, process.remainingTime);
      const startTime = Math.max(currentTime, process.arrivalTime);
      const endTime = startTime + timeSlice;

      ganttChart.push({
        processId: process.pid,
        startTime,
        endTime,
        order: order++,
      });

      process.remainingTime -= timeSlice;
      currentTime = endTime;

      if (process.remainingTime <= 0) {
        process.waitingTime = currentTime - process.arrivalTime - process.burstTime;
        process.turnaroundTime = currentTime - process.arrivalTime;
      }

      queueIndex++;
    }

    // Copy computed values back to the processes parameter so calculateMetrics reads them
    for (const q of queue) {
      const orig = processes.find(p => p.pid === q.pid);
      if (orig) {
        orig.waitingTime = q.waitingTime;
        orig.turnaroundTime = q.turnaroundTime;
      }
    }

    const metrics = this.calculateMetrics('RR', processes, ganttChart);
    return { ganttChart, metrics };
  }

  // ==================== Priority Scheduling ====================
  private priorityScheduling(processes: ProcessControlBlock[]): {
    ganttChart: GanttEntry[];
    metrics: SchedulingMetrics;
  } {
    const ganttChart: GanttEntry[] = [];
    const ready = [...processes].sort((a, b) => a.arrivalTime - b.arrivalTime);
    const completed: ProcessControlBlock[] = [];

    let currentTime = 0;
    let order = 0;

    while (completed.length < ready.length) {
      const available = ready.filter(
        p => p.arrivalTime <= currentTime && !completed.includes(p)
      );

      if (available.length === 0) {
        const nextProcess = ready.find(p => !completed.includes(p));
        if (nextProcess) {
          currentTime = nextProcess.arrivalTime;
        }
        continue;
      }

      // Select highest priority (lowest priority number)
      const selected = available.reduce((min, p) =>
        p.priority < min.priority ? p : min
      );

      const startTime = currentTime;
      const endTime = startTime + selected.burstTime;

      ganttChart.push({
        processId: selected.pid,
        startTime,
        endTime,
        order: order++,
      });

      selected.waitingTime = startTime - selected.arrivalTime;
      selected.turnaroundTime = endTime - selected.arrivalTime;
      completed.push(selected);
      currentTime = endTime;
    }

    const metrics = this.calculateMetrics('Priority', processes, ganttChart);
    return { ganttChart, metrics };
  }

  // ==================== Metrics Calculation ====================
  private calculateMetrics(
    algorithm: SchedulingAlgorithm,
    processes: ProcessControlBlock[],
    ganttChart: GanttEntry[]
  ): SchedulingMetrics {
    const totalWaitingTime = processes.reduce((sum, p) => sum + p.waitingTime, 0);
    const totalTurnaroundTime = processes.reduce((sum, p) => sum + p.turnaroundTime, 0);

    const lastEntry = ganttChart[ganttChart.length - 1];
    const totalTime = lastEntry ? lastEntry.endTime : 0;

    // Count context switches
    let contextSwitches = 0;
    for (let i = 1; i < ganttChart.length; i++) {
      if (ganttChart[i].processId !== ganttChart[i - 1].processId) {
        contextSwitches++;
      }
    }

    // CPU utilization = busy time / total makespan.
    // Idle gaps occur when no process is in the ready queue.
    const totalBusy = processes.reduce((sum, p) => sum + p.burstTime, 0);
    let idleTime = 0;
    if (ganttChart.length > 0) {
      // Sort gantt entries by startTime to find idle gaps
      const sorted = [...ganttChart].sort((a, b) => a.startTime - b.startTime);
      // Idle before first process starts
      if (sorted[0].startTime > 0) {
        idleTime += sorted[0].startTime;
      }
      // Idle between consecutive entries
      for (let g = 1; g < sorted.length; g++) {
        const gap = sorted[g].startTime - sorted[g - 1].endTime;
        if (gap > 0) idleTime += gap;
      }
    }
    const makespan = totalTime; // endTime of last gantt entry
    const utilization = makespan > 0 ? ((makespan - idleTime) / makespan) * 100 : 0;

    return {
      algorithm,
      averageWaitingTime: processes.length > 0 ? totalWaitingTime / processes.length : 0,
      averageTurnaroundTime:
        processes.length > 0 ? totalTurnaroundTime / processes.length : 0,
      contextSwitches,
      cpuUtilization: Math.min(utilization, 100),
      ganttChart,
    };
  }

  // ==================== Comparison ====================
  public compareAlgorithms(processes: ProcessControlBlock[]): SchedulingMetrics[] {
    const results: SchedulingMetrics[] = [];

    const algorithms: SchedulingAlgorithm[] = ['FCFS', 'SJF', 'SRTF', 'RR', 'Priority'];

    for (const algorithm of algorithms) {
      const { metrics } = this.schedule(algorithm, processes);
      results.push(metrics);
    }

    return results;
  }
}

export function createCPUScheduler(): CPUScheduler {
  return new CPUScheduler();
}
