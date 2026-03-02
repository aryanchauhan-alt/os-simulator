"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { OSSimulatorState, ProcessState, ProcessControlBlock } from "@/lib/types";
import { useSimulator } from "@/hooks/useSimulator";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Trash2,
  Copy,
  PlayCircle,
  PauseCircle,
  Timer,
  ArrowRight,
  RotateCcw,
  Zap,
  ChevronRight,
  Activity,
} from "lucide-react";

/* ───── constants ───── */

const VALID_TRANSITIONS: Record<ProcessState, ProcessState[]> = {
  NEW: ["READY"],
  READY: ["RUNNING"],
  RUNNING: ["READY", "WAITING", "TERMINATED"],
  WAITING: ["READY"],
  TERMINATED: [],
};

const STATE_COLORS: Record<
  ProcessState,
  { bg: string; border: string; text: string; glow: string }
> = {
  NEW: {
    bg: "bg-violet-500/20",
    border: "border-violet-500/50",
    text: "text-violet-300",
    glow: "shadow-violet-500/20",
  },
  READY: {
    bg: "bg-blue-500/20",
    border: "border-blue-500/50",
    text: "text-blue-300",
    glow: "shadow-blue-500/20",
  },
  RUNNING: {
    bg: "bg-emerald-500/20",
    border: "border-emerald-500/50",
    text: "text-emerald-300",
    glow: "shadow-emerald-500/20",
  },
  WAITING: {
    bg: "bg-amber-500/20",
    border: "border-amber-500/50",
    text: "text-amber-300",
    glow: "shadow-amber-500/20",
  },
  TERMINATED: {
    bg: "bg-red-500/20",
    border: "border-red-500/50",
    text: "text-red-300",
    glow: "shadow-red-500/20",
  },
};

const TRANSITION_REASONS: Record<string, string> = {
  "NEW→READY": "Admitted to ready queue",
  "READY→RUNNING": "Dispatched by scheduler",
  "RUNNING→READY": "Preempted (time quantum expired)",
  "RUNNING→WAITING": "Waiting for I/O or event",
  "RUNNING→TERMINATED": "Process completed execution",
  "WAITING→READY": "I/O complete / event occurred",
};

/* ───── types ───── */

interface TransitionLogEntry {
  pid: number;
  processName: string;
  from: ProcessState;
  to: ProcessState;
  reason: string;
  timestamp: number;
}

/* ───── main component ───── */

export default function ProcessControlTab({
  state,
}: {
  state: OSSimulatorState;
}) {
  const { resourceManager } = useSimulator();
  const processes = state.processControl.processes;
  const systemCalls = state.processControl.systemCalls.slice(-10).reverse();

  const [newProcessName, setNewProcessName] = useState("Process");
  const [newBurstTime, setNewBurstTime] = useState(10);
  const [newPriority, setNewPriority] = useState(1);

  // simulation state
  const [simRunning, setSimRunning] = useState(false);
  const [simSpeed, setSimSpeed] = useState(1000);
  const [transitionLog, setTransitionLog] = useState<TransitionLogEntry[]>([]);
  const [simTime, setSimTime] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const simTimeRef = useRef(0);

  /* ── helpers ── */

  const logTransition = useCallback(
    (pid: number, name: string, from: ProcessState, to: ProcessState) => {
      const key = `${from}→${to}`;
      const reason = TRANSITION_REASONS[key] || "State change";
      setTransitionLog((prev) =>
        [
          {
            pid,
            processName: name,
            from,
            to,
            reason,
            timestamp: simTimeRef.current,
          },
          ...prev,
        ].slice(0, 50)
      );
    },
    []
  );

  /* ── simulation tick ── */

  const simulationTick = useCallback(() => {
    if (!resourceManager) return;
    const procs = resourceManager.getState().processControl.processes;
    const alive = procs.filter((p) => p.state !== "TERMINATED");
    if (alive.length === 0) {
      setSimRunning(false);
      return;
    }

    simTimeRef.current += 1;
    setSimTime(simTimeRef.current);

    // 1. Admit NEW → READY
    for (const p of procs.filter((p) => p.state === "NEW")) {
      resourceManager.changeProcessState(p.pid, "READY");
      logTransition(p.pid, p.name, "NEW", "READY");
    }

    // 2. Dispatch highest-priority READY → RUNNING (only if none running)
    const running = procs.filter((p) => p.state === "RUNNING");
    const ready = procs.filter((p) => p.state === "READY");
    if (running.length === 0 && ready.length > 0) {
      const toRun = ready.reduce(
        (best, p) => (p.priority < best.priority ? p : best),
        ready[0]
      );
      resourceManager.changeProcessState(toRun.pid, "RUNNING");
      logTransition(toRun.pid, toRun.name, "READY", "RUNNING");
    }

    // 3. Running processes: decrement, maybe preempt / wait / terminate
    for (const p of procs.filter((p) => p.state === "RUNNING")) {
      p.remainingTime = Math.max(0, p.remainingTime - 1);
      if (p.remainingTime <= 0) {
        resourceManager.changeProcessState(p.pid, "TERMINATED");
        logTransition(p.pid, p.name, "RUNNING", "TERMINATED");
      } else {
        const roll = Math.random();
        if (roll < 0.2) {
          resourceManager.changeProcessState(p.pid, "WAITING");
          logTransition(p.pid, p.name, "RUNNING", "WAITING");
        } else if (roll < 0.35 && ready.length > 0) {
          resourceManager.changeProcessState(p.pid, "READY");
          logTransition(p.pid, p.name, "RUNNING", "READY");
          p.contextSwitches += 1;
        }
      }
    }

    // 4. WAITING → READY (40 % chance I/O done)
    for (const p of procs.filter((p) => p.state === "WAITING")) {
      if (Math.random() < 0.4) {
        resourceManager.changeProcessState(p.pid, "READY");
        logTransition(p.pid, p.name, "WAITING", "READY");
      }
    }

    // 5. Increment waiting time for READY processes
    for (const p of procs.filter((p) => p.state === "READY")) {
      p.waitingTime += 1;
    }
  }, [resourceManager, logTransition]);

  /* ── interval lifecycle ── */

  useEffect(() => {
    if (simRunning) {
      intervalRef.current = setInterval(simulationTick, simSpeed);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [simRunning, simSpeed, simulationTick]);

  /* ── handlers ── */

  const handleStartSim = () => {
    if (!resourceManager) return;
    const alive = resourceManager
      .getState()
      .processControl.processes.filter((p) => p.state !== "TERMINATED");
    if (alive.length === 0) return;
    setSimRunning(true);
  };

  const handleResetSim = () => {
    setSimRunning(false);
    simTimeRef.current = 0;
    setSimTime(0);
    setTransitionLog([]);
    if (resourceManager) resourceManager.reset();
  };

  const handleCreateProcess = () => {
    if (resourceManager) {
      resourceManager.createProcess(
        newProcessName + " " + (processes.length + 1),
        newBurstTime,
        newPriority
      );
    }
  };

  const handleManualTransition = (
    pid: number,
    from: ProcessState,
    to: ProcessState
  ) => {
    if (!resourceManager) return;
    const p = processes.find((proc) => proc.pid === pid);
    if (p) {
      resourceManager.changeProcessState(pid, to);
      logTransition(pid, p.name, from, to);
    }
  };

  const handleTerminate = (pid: number) => {
    if (!resourceManager) return;
    const p = processes.find((proc) => proc.pid === pid);
    if (p && p.state !== "TERMINATED") {
      const oldState = p.state;
      resourceManager.terminateProcess(pid);
      logTransition(pid, p.name, oldState, "TERMINATED");
    }
  };

  const handleFork = (pid: number) => {
    if (resourceManager) resourceManager.executeSystemCall("fork", pid);
  };

  /* ── derived ── */

  const stateCounts: Record<ProcessState, number> = {
    NEW: 0,
    READY: 0,
    RUNNING: 0,
    WAITING: 0,
    TERMINATED: 0,
  };
  for (const p of processes) stateCounts[p.state]++;

  const aliveCount = processes.filter((p) => p.state !== "TERMINATED").length;

  /* ── render ── */

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header + Create */}
      <div className="flex flex-wrap justify-between items-end gap-4">
        <div>
          <h2 className="text-3xl font-bold mb-2">
            Process Control &amp; Lifecycle
          </h2>
          <p className="text-zinc-300 text-lg">
            Simulate process state transitions: NEW → READY → RUNNING → WAITING
            → TERMINATED
          </p>
        </div>

        <div className="flex gap-3 items-end bg-zinc-900 p-5 rounded-2xl border border-zinc-800/80 shadow-lg flex-wrap">
          <div>
            <label className="block text-sm font-semibold text-zinc-300 mb-2">
              Name
            </label>
            <input
              type="text"
              value={newProcessName}
              onChange={(e) => setNewProcessName(e.target.value)}
              className="w-28 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-zinc-300 mb-2">
              Burst (ms)
            </label>
            <input
              type="number"
              value={newBurstTime}
              onChange={(e) => setNewBurstTime(Number(e.target.value))}
              className="w-24 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-sm text-white"
              min={1}
              max={100}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-zinc-300 mb-2">
              Priority
            </label>
            <input
              type="number"
              value={newPriority}
              onChange={(e) => setNewPriority(Number(e.target.value))}
              className="w-20 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-sm text-white"
              min={1}
              max={10}
            />
          </div>
          <button
            onClick={handleCreateProcess}
            className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 shadow-lg"
          >
            <Plus className="w-4 h-4" /> Create
          </button>
        </div>
      </div>

      {/* Simulation Controls */}
      <div className="flex flex-wrap items-center gap-4 bg-zinc-900/50 p-5 rounded-2xl border border-zinc-800 backdrop-blur-sm shadow-lg">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-blue-400" />
          <span className="font-semibold text-white text-lg">Simulation</span>
        </div>

        <button
          onClick={simRunning ? () => setSimRunning(false) : handleStartSim}
          disabled={aliveCount === 0 && !simRunning}
          className={
            "px-5 py-2.5 rounded-xl font-semibold transition-all shadow-lg flex items-center gap-2 " +
            (simRunning
              ? "bg-amber-600 text-white hover:bg-amber-500"
              : aliveCount === 0
                ? "bg-zinc-700 text-zinc-500 cursor-not-allowed"
                : "bg-emerald-600 text-white hover:bg-emerald-500")
          }
        >
          {simRunning ? (
            <>
              <PauseCircle className="w-4 h-4" /> Pause
            </>
          ) : (
            <>
              <PlayCircle className="w-4 h-4" /> Start Simulation
            </>
          )}
        </button>

        <button
          onClick={handleResetSim}
          className="px-5 py-2.5 rounded-xl bg-zinc-800 text-zinc-200 font-semibold hover:bg-zinc-700 transition-colors flex items-center gap-2 border border-zinc-700"
        >
          <RotateCcw className="w-4 h-4" /> Reset
        </button>

        <div className="flex items-center gap-2 ml-auto">
          <span className="text-sm text-zinc-400">Speed:</span>
          <div className="flex bg-zinc-800 rounded-xl p-1">
            {[
              { label: "0.5x", val: 2000 },
              { label: "1x", val: 1000 },
              { label: "2x", val: 500 },
              { label: "4x", val: 250 },
            ].map((s) => (
              <button
                key={s.label}
                onClick={() => setSimSpeed(s.val)}
                className={
                  "px-3 py-1.5 rounded-lg text-sm font-semibold transition-all " +
                  (simSpeed === s.val
                    ? "bg-blue-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200")
                }
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-sm font-mono text-zinc-300 ml-2">
            t = {simTime}
          </div>
        </div>
      </div>

      {/* State Diagram */}
      <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-6 shadow-xl">
        <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
          <Zap className="w-5 h-5 text-amber-400" /> Process State Diagram
        </h3>

        <div className="flex flex-col items-center gap-2">
          {/* main row: NEW → READY → RUNNING → TERMINATED */}
          <div className="flex items-center gap-0 w-full max-w-5xl justify-center">
            <StateBubble
              state="NEW"
              count={stateCounts.NEW}
              processes={processes}
            />
            <TransitionArrow
              label="Admit"
              active={simRunning && stateCounts.NEW > 0}
            />
            <StateBubble
              state="READY"
              count={stateCounts.READY}
              processes={processes}
            />
            <TransitionArrow
              label="Dispatch"
              active={simRunning && stateCounts.READY > 0}
            />
            <StateBubble
              state="RUNNING"
              count={stateCounts.RUNNING}
              processes={processes}
            />
            <TransitionArrow
              label="Exit"
              active={simRunning && stateCounts.RUNNING > 0}
            />
            <StateBubble
              state="TERMINATED"
              count={stateCounts.TERMINATED}
              processes={processes}
            />
          </div>

          {/* secondary row: WAITING bubble with I/O arrows */}
          <div className="flex items-center gap-0 max-w-5xl w-full justify-center relative mt-2">
            <div className="w-[140px]" />
            <div className="w-[110px]" />
            <div className="flex flex-col items-center">
              <div
                className={
                  "text-[10px] font-semibold mb-1 " +
                  (simRunning && stateCounts.WAITING > 0
                    ? "text-amber-400"
                    : "text-zinc-600")
                }
              >
                I/O Done
              </div>
              <div
                className={
                  "w-0.5 h-6 " +
                  (simRunning && stateCounts.WAITING > 0
                    ? "bg-amber-400"
                    : "bg-zinc-700")
                }
              />
              <div
                className={
                  "w-0 h-0 border-l-4 border-r-4 border-b-[6px] border-transparent rotate-180 " +
                  (simRunning && stateCounts.WAITING > 0
                    ? "border-b-amber-400"
                    : "border-b-zinc-700")
                }
              />
            </div>
            <StateBubble
              state="WAITING"
              count={stateCounts.WAITING}
              processes={processes}
            />
            <div className="flex flex-col items-center">
              <div
                className={
                  "text-[10px] font-semibold mb-1 " +
                  (simRunning && stateCounts.RUNNING > 0
                    ? "text-emerald-400"
                    : "text-zinc-600")
                }
              >
                I/O Wait
              </div>
              <div
                className={
                  "w-0.5 h-6 " +
                  (simRunning && stateCounts.RUNNING > 0
                    ? "bg-emerald-400"
                    : "bg-zinc-700")
                }
              />
              <div
                className={
                  "w-0 h-0 border-l-4 border-r-4 border-b-[6px] border-transparent " +
                  (simRunning && stateCounts.RUNNING > 0
                    ? "border-b-emerald-400"
                    : "border-b-zinc-700")
                }
              />
            </div>
            <div className="w-[140px]" />
          </div>

          {/* preempt label */}
          <div className="flex items-center max-w-5xl w-full justify-center -mt-1">
            <div className="w-[140px]" />
            <div className="w-[110px]" />
            <div
              className={
                "text-[10px] font-semibold " +
                (simRunning ? "text-blue-400" : "text-zinc-600")
              }
            >
              ↩ Preempt
            </div>
            <div className="flex-1" />
          </div>
        </div>
      </div>

      {/* Process list + sidebar */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* PCB list */}
        <div className="lg:col-span-2 rounded-2xl bg-zinc-900/60 border border-zinc-800 p-6 shadow-xl">
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Timer className="w-5 h-5 text-zinc-400" /> Process Control Blocks
            (PCB)
          </h3>
          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-2">
            {processes.length === 0 ? (
              <div className="text-center py-12 text-zinc-500 border-2 border-dashed border-zinc-800 rounded-xl">
                No processes. Create one and start the simulation.
              </div>
            ) : (
              processes.map((p) => (
                <motion.div
                  layout
                  key={p.pid}
                  className={
                    "rounded-2xl p-5 flex flex-col gap-3 border transition-all duration-300 " +
                    (p.state === "RUNNING"
                      ? "bg-emerald-900/20 border-emerald-500/40 shadow-lg shadow-emerald-500/10"
                      : p.state === "TERMINATED"
                        ? "bg-zinc-900/30 border-zinc-800 opacity-60"
                        : "bg-zinc-800/60 border-zinc-700")
                  }
                >
                  {/* header row */}
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-4">
                      <div
                        className={
                          "w-12 h-12 rounded-xl flex items-center justify-center font-extrabold text-lg border " +
                          STATE_COLORS[p.state].bg +
                          " " +
                          STATE_COLORS[p.state].border +
                          " " +
                          STATE_COLORS[p.state].text
                        }
                      >
                        P{p.pid}
                      </div>
                      <div>
                        <div className="text-xl font-semibold">{p.name}</div>
                        <div className="text-sm text-zinc-400">
                          PID {p.pid} • Priority {p.priority}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={
                          "px-3 py-1.5 rounded-full text-xs font-bold border " +
                          STATE_COLORS[p.state].bg +
                          " " +
                          STATE_COLORS[p.state].border +
                          " " +
                          STATE_COLORS[p.state].text
                        }
                      >
                        {p.state}
                      </span>
                      {p.state !== "TERMINATED" && (
                        <button
                          onClick={() => handleTerminate(p.pid)}
                          className="p-2 rounded-lg hover:bg-red-500/10 text-red-400 transition-colors"
                          title="Terminate"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* PCB fields */}
                  <div className="grid grid-cols-3 gap-3 text-sm text-zinc-200">
                    <InfoPill label="Arrival" value={p.arrivalTime + " ms"} />
                    <InfoPill label="Burst" value={p.burstTime + " ms"} />
                    <InfoPill
                      label="Remaining"
                      value={p.remainingTime.toFixed(1) + " ms"}
                      highlight={p.state === "RUNNING"}
                    />
                    <InfoPill
                      label="Waiting"
                      value={p.waitingTime.toFixed(1) + " ms"}
                    />
                    <InfoPill
                      label="Turnaround"
                      value={
                        p.turnaroundTime > 0
                          ? p.turnaroundTime.toFixed(1) + " ms"
                          : "-"
                      }
                    />
                    <InfoPill label="Ctx Switches" value={p.contextSwitches} />
                  </div>

                  {/* transition + syscall buttons */}
                  {p.state !== "TERMINATED" && (
                    <div className="flex gap-2 flex-wrap text-sm">
                      <span className="text-zinc-500 text-xs self-center mr-1">
                        Transition to:
                      </span>
                      {VALID_TRANSITIONS[p.state].map((nextState) => (
                        <button
                          key={nextState}
                          onClick={() =>
                            handleManualTransition(p.pid, p.state, nextState)
                          }
                          className={
                            "px-3 py-1.5 rounded-lg border flex items-center gap-1.5 text-xs font-semibold transition-colors hover:brightness-125 " +
                            STATE_COLORS[nextState].bg +
                            " " +
                            STATE_COLORS[nextState].border +
                            " " +
                            STATE_COLORS[nextState].text
                          }
                        >
                          <ChevronRight className="w-3 h-3" /> {nextState}
                        </button>
                      ))}
                      <div className="flex gap-2 ml-auto">
                        <button
                          onClick={() => handleFork(p.pid)}
                          className="px-3 py-1.5 bg-blue-600/20 text-blue-200 rounded-lg border border-blue-500/30 flex items-center gap-1.5 text-xs font-semibold"
                        >
                          <Copy className="w-3 h-3" /> Fork
                        </button>
                        <button
                          onClick={() =>
                            resourceManager?.executeSystemCall("exec", p.pid, {
                              newBurstTime: p.burstTime + 4,
                            })
                          }
                          className="px-3 py-1.5 bg-emerald-600/20 text-emerald-200 rounded-lg border border-emerald-500/30 flex items-center gap-1.5 text-xs font-semibold"
                        >
                          <PlayCircle className="w-3 h-3" /> Exec
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-6">
          {/* Transition Log */}
          <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-6 shadow-xl flex-1 min-h-0">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <ArrowRight className="w-5 h-5 text-blue-400" /> Transition Log
            </h3>
            <div className="space-y-2 overflow-y-auto max-h-[320px] pr-1">
              {transitionLog.length === 0 ? (
                <p className="text-zinc-500 text-sm italic">
                  No transitions yet. Start the simulation or manually
                  transition a process.
                </p>
              ) : (
                <AnimatePresence mode="popLayout">
                  {transitionLog.map((entry, i) => (
                    <motion.div
                      key={
                        entry.pid +
                        "-" +
                        entry.timestamp +
                        "-" +
                        entry.to +
                        "-" +
                        i
                      }
                      initial={{ opacity: 0, x: 20, height: 0 }}
                      animate={{ opacity: 1, x: 0, height: "auto" }}
                      exit={{ opacity: 0, x: -20 }}
                      className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700 text-sm"
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className="font-mono font-bold text-white">
                          P{entry.pid}
                        </span>
                        <span className="text-xs text-zinc-500 font-mono">
                          t={entry.timestamp}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={
                            "px-1.5 py-0.5 rounded text-[10px] font-bold " +
                            STATE_COLORS[entry.from].bg +
                            " " +
                            STATE_COLORS[entry.from].text
                          }
                        >
                          {entry.from}
                        </span>
                        <ArrowRight className="w-3 h-3 text-zinc-500" />
                        <span
                          className={
                            "px-1.5 py-0.5 rounded text-[10px] font-bold " +
                            STATE_COLORS[entry.to].bg +
                            " " +
                            STATE_COLORS[entry.to].text
                          }
                        >
                          {entry.to}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-400">
                        {entry.reason}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>
          </div>

          {/* System Calls */}
          <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-6 shadow-xl">
            <h3 className="text-lg font-semibold mb-4">System Call Log</h3>
            <div className="space-y-2 overflow-y-auto max-h-[200px] pr-1">
              {systemCalls.length === 0 ? (
                <p className="text-zinc-500 text-sm italic">
                  No system calls yet.
                </p>
              ) : (
                systemCalls.map((sc) => (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={sc.id}
                    className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700 text-sm"
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-mono text-violet-300 font-bold">
                        {sc.type}
                      </span>
                      <span className="text-xs text-zinc-500">
                        {sc.timestamp.toFixed(1)}ms
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-zinc-400">
                        PID {sc.processId}
                      </span>
                      <span
                        className={
                          "px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wider " +
                          (sc.result
                            ? "bg-green-500/10 text-green-400"
                            : "bg-red-500/10 text-red-400")
                        }
                      >
                        {sc.result ? "OK" : "ERR"}
                      </span>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ───── sub-components ───── */

function StateBubble({
  state,
  count,
  processes,
}: {
  state: ProcessState;
  count: number;
  processes: ProcessControlBlock[];
}) {
  const c = STATE_COLORS[state];
  const pids = processes
    .filter((p) => p.state === state)
    .map((p) => p.pid);
  return (
    <div
      className={
        "relative flex flex-col items-center justify-center w-[140px] h-[80px] rounded-2xl border-2 font-bold transition-all duration-500 " +
        (count > 0
          ? c.bg +
            " " +
            c.border +
            " " +
            c.text +
            " scale-105 shadow-lg " +
            c.glow
          : "bg-zinc-950 border-zinc-800 text-zinc-600")
      }
    >
      <span className="text-base">{state}</span>
      {count > 0 && (
        <>
          <span className="absolute -top-2 -right-2 w-6 h-6 bg-white text-black text-xs flex items-center justify-center rounded-full font-extrabold shadow">
            {count}
          </span>
          <span className="text-[10px] mt-0.5 opacity-70">
            {pids
              .slice(0, 3)
              .map((pid) => "P" + pid)
              .join(", ")}
            {pids.length > 3 ? "..." : ""}
          </span>
        </>
      )}
    </div>
  );
}

function TransitionArrow({
  label,
  active,
}: {
  label: string;
  active: boolean;
}) {
  return (
    <div className="flex flex-col items-center w-[110px]">
      <span
        className={
          "text-[10px] font-semibold mb-1 transition-colors " +
          (active ? "text-blue-400" : "text-zinc-600")
        }
      >
        {label}
      </span>
      <div className="flex items-center w-full">
        <div
          className={
            "flex-1 h-0.5 transition-colors " +
            (active ? "bg-blue-500" : "bg-zinc-700")
          }
        />
        <div
          className={
            "w-0 h-0 border-t-4 border-b-4 border-l-[6px] border-transparent transition-colors " +
            (active ? "border-l-blue-500" : "border-l-zinc-700")
          }
        />
      </div>
    </div>
  );
}

function InfoPill({
  label,
  value,
  highlight,
}: {
  label: string;
  value: any;
  highlight?: boolean;
}) {
  return (
    <div
      className={
        "rounded-lg p-3 " +
        (highlight
          ? "bg-emerald-500/20 border border-emerald-500/30"
          : "bg-zinc-700/40")
      }
    >
      <div
        className={
          "text-xs uppercase mb-1 " +
          (highlight ? "text-emerald-300 font-semibold" : "text-zinc-500")
        }
      >
        {label}
      </div>
      <div
        className={
          "text-base font-bold " +
          (highlight ? "text-emerald-100" : "text-zinc-100")
        }
      >
        {value}
      </div>
    </div>
  );
}
