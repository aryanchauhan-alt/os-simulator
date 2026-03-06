# OSim — Operating Systems Simulator

An interactive, browser-based OS simulator that visualises core operating system concepts in real time. Built with Next.js 15, React 19, TypeScript, Tailwind CSS, and Framer Motion.

---

## Modules

### 1. Process Control & Lifecycle
- Automated simulation engine with Start / Pause and 0.5×–4× speed controls
- Full 5-state process lifecycle: **NEW → READY → RUNNING → WAITING → TERMINATED**
- Live state diagram with animated transitions and per-state process counts
- Per-process PCB cards showing burst time, remaining time, waiting time, turnaround, and context switches
- Manual state transitions (only valid transitions shown), forced termination
- Fork and Exec system call buttons with a live system call log
- Colour-coded transition log with reasons and simulation timestamps

### 2. CPU Scheduling
- Algorithms: **FCFS, SJF (non-preemptive), SRTF (preemptive SJF), Round Robin, Priority**
- Interactive Gantt chart with per-segment colour coding
- Per-process metrics: waiting time, turnaround time, response time
- Algorithm comparison table and bar charts — throughput, CPU utilisation, avg waiting time
- Configurable time quantum for Round Robin

### 3. Memory Management
- Paging and segmentation simulation
- Frame allocation, page table visualisation, and fragmentation analysis

### 4. Disk Scheduling
- Algorithms: **FCFS, SSTF, SCAN, C-SCAN**
- Seek sequence visualisation and total seek distance comparison

### 5. Deadlock Detection & Recovery
- Resource allocation graph
- Deadlock detection, safe-sequence finder (Banker's algorithm), and recovery actions

### 6. Synchronization
- Mutex, semaphore, and monitor primitives
- Producer-consumer and reader-writer scenario simulations

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| UI | React 19, Tailwind CSS 4, Framer Motion 12 |
| Language | TypeScript |
| State | Zustand 5 |
| Icons | Lucide React |

---

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and navigate to the **Simulator** tab.

```bash
# Production build
npm run build
npm start
```

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx               # Landing page
│   └── simulator/page.tsx     # Main simulator shell
├── components/tabs/
│   ├── ProcessControlTab.tsx
│   ├── CPUSchedulingTab.tsx
│   ├── MemoryManagementTab.tsx
│   ├── DiskSchedulingTab.tsx
│   ├── DeadlockTab.tsx
│   └── SynchronizationTab.tsx
├── hooks/
│   └── useSimulator.ts        # Zustand store hook
└── lib/
    ├── resourceManager.ts     # Central simulation controller
    ├── cpuScheduler.ts
    ├── memoryManager.ts
    ├── diskScheduler.ts
    ├── deadlockEngine.ts
    ├── synchronizationEngine.ts
    └── types.ts
```

---

## Deployment

Deploy instantly on [Vercel](https://vercel.com/new) — import the repo and click Deploy. No environment variables required.
