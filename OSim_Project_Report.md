
# Operating System Simulator (OSim) — Project Report

> **Project Type:** Software Prototype (Educational Simulator)
>
> **Prepared By:** [Student Name 1], [Student Name 2], [Student Name 3] (edit as needed)
>
> **Institute / Department:** [Institute Name]
>
> **Course / Subject:** Operating Systems
>
> **Guide / Mentor:** [Name]
>
> **Date:** 03 January 2026

---

## Table of Contents

1. [Introduction](#introduction)
2. [Problem Definition](#problem-definition)
3. [Problem Statement](#problem-statement)
	- 3.1 [Problem Statement:](#problem-statement-1)
	- 3.2 [Background Information (Literature Review)](#background-information-literature-review)
4. [Objectives](#objectives)
	- 4.1 [Primary Objectives](#primary-objectives)
	- 4.2 [Secondary Objectives](#secondary-objectives)
5. [Methodology](#methodology)
	- 5.1 [Approach: (Flow chart with explanation)](#approach-flow-chart-with-explanation)
	- 5.2 [Procedures: (timeline and milestones)](#procedures-timeline-and-milestones)
6. [Project Execution](#project-execution)
	- 6.1 [Planning and Design](#planning-and-design)
	- 6.2 [Implementation](#implementation)
7. [Tools and Techniques Used](#tools-and-techniques-used)
	- 7.1 [Tools](#tools)
	- 7.2 [Techniques](#techniques)
8. [Partial Results](#partial-results)
	- 8.1 [Initial Findings](#initial-findings)
	- 8.2 [Iterative Improvements](#iterative-improvements)
9. [Results and Discussion](#results-and-discussion)
	- 9.1 [Final Results](#final-results)
	- 9.2 [Discussion](#discussion)
10. [Prototype (Hardware/Software)](#prototype-hardwaresoftware)
	- 10.1 [Prototype Description](#prototype-description)
	- 10.2 [Development Process](#development-process)
	- 10.3 [Testing and Validation](#testing-and-validation)
11. [Conclusion](#conclusion)
	- 11.1 [Summary](#summary)
	- 11.2 [Personal Reflection](#personal-reflection)
12. [Visuals](#visuals)
13. [Outcome of the Work](#outcome-of-the-work)
14. [Appendix](#appendix)

---

## Introduction

Operating Systems (OS) are responsible for coordinating hardware and software resources so that application programs can execute efficiently, fairly, and safely. Many essential OS decisions are made through algorithms that operate on internal state such as process queues, memory frames, resource allocation tables, and I/O request lists. However, in real systems these decisions happen at very high speed and are hidden inside kernel implementation details, making them difficult to observe and understand.

This project, **Operating System Simulator (OSim)**, is a browser-based educational simulator that visualizes core OS algorithms and concepts. The simulator provides interactive controls and clear state visualizations, allowing users to:

- Create and manage processes
- Run CPU scheduling algorithms and observe Gantt timelines
- Demonstrate synchronization problems such as Producer–Consumer and Readers–Writers
- Simulate deadlock avoidance using Banker’s Algorithm
- Simulate page replacement algorithms and compute page faults/hits
- Visualize disk scheduling head movement (elevator-style behavior)

The simulator is built as a modern web application using **Next.js 16.1.1**, **React 19.2.3**, **TypeScript**, **Tailwind CSS**, **Zustand**, and **Framer Motion** for animations.

---

## Problem Definition

Operating system algorithms are traditionally taught using lectures, textbook examples, and paper-based problem solving. While those methods establish formal understanding, many learners struggle with:

1. **State visibility:** Important algorithm state (e.g., ready queues, frames, “work” vectors) is not directly visible in real systems.
2. **Dynamic behavior:** Algorithms are fundamentally dynamic; static diagrams do not fully capture state changes over time.
3. **Comparative learning:** Comparing algorithms requires repeated manual calculation and can be error-prone.
4. **Intuition building:** Students often memorize algorithm rules but lack intuition on why an algorithm performs better or worse under particular workloads.

Therefore, there is a clear need for an educational system that can present these algorithms interactively with visual feedback and measurable outputs.

---

## Problem Statement

### Problem Statement:

The project aims to address the challenge of **making operating system algorithms understandable, demonstrable, and comparable in an interactive way**.

**Core challenge:** OS algorithms operate on rapidly changing internal state that students cannot easily observe.

**What this project builds:** A software simulator that:

1. Visualizes internal OS state relevant to major OS topics.
2. Accepts configurable input (process parameters, requests, resource tables).
3. Provides clear outputs and metrics so that different algorithm strategies can be compared.

**Relevance in real-world context:**

- CPU scheduling affects latency and responsiveness of interactive workloads.
- Synchronization prevents race conditions and data corruption in concurrent programs.
- Deadlock avoidance improves system reliability in resource-sharing environments.
- Page replacement determines memory efficiency and I/O load.
- Disk scheduling influences I/O performance and fairness.

### Background Information (Literature Review)

This section provides background context and prior understanding of the OS topics simulated.

#### 1) Processes and Process Scheduling

A **process** is a program in execution and includes its code, current activity, and resources. Processes are represented by a Process Control Block (PCB) which stores important attributes such as PID, state, priority, burst time, remaining time, etc. Typical process states include:

- NEW: Process created
- READY: Waiting for CPU
- RUNNING: Currently executing
- WAITING: Waiting for I/O or event
- TERMINATED: Finished execution

Scheduling is a key OS responsibility. Schedulers select which process should run next. Common scheduling algorithms include:

- **FCFS:** first-come-first-served
- **SJF/SRTF:** (shortest job/remaining time)
- **Priority scheduling**
- **Round Robin:** time quantum based fairness

Typical evaluation metrics:

- Average waiting time
- Average turnaround time
- CPU utilization
- Context switch overhead

#### 2) Synchronization and Concurrency

Concurrency introduces race conditions when multiple processes access shared data. Synchronization primitives such as **mutexes** and **semaphores** enforce mutual exclusion and coordination.

Canonical synchronization problems used for teaching:

1. **Producer–Consumer (Bounded Buffer):** producers generate items; consumers remove items; buffer capacity must not overflow/underflow.
2. **Readers–Writers:** multiple readers may read concurrently, but writers require exclusive access.
3. **Dining Philosophers:** demonstrates resource contention and deadlock potential.

Key goals:

- Correctness (no race conditions)
- Progress (system continues to make progress)
- Bounded waiting (avoid starvation)

#### 3) Deadlock and Banker’s Algorithm

Deadlock can occur when processes hold resources while waiting for others. Four necessary conditions are commonly listed:

1. Mutual exclusion
2. Hold and wait
3. No preemption
4. Circular wait

Banker’s Algorithm avoids deadlock by only granting requests that keep the system in a **safe state**. It uses matrices:

- **Allocation:** resources currently held
- **Maximum:** maximum resources requested
- **Need = Maximum − Allocation**
- **Available:** resources currently free

The safety algorithm attempts to find a **safe sequence** of process completions.

#### 4) Memory Management and Page Replacement

In paging systems, memory is divided into fixed-size frames. If a process references a page not present in memory, a **page fault** occurs and the OS must bring the page from secondary storage and possibly evict an existing page.

Common replacement algorithms:

- FIFO
- LRU
- Optimal (theoretical best; used as comparison baseline)

Metrics:

- Page faults
- Page hits
- Hit ratio

#### 5) Disk Scheduling

Disk scheduling models servicing a queue of track/cylinder requests. The objective is typically to reduce total head movement (seek distance).

Common algorithms:

- FCFS
- SSTF
- SCAN (elevator)
- C-SCAN
- LOOK
- C-LOOK

Trade-offs include fairness vs. efficiency and starvation avoidance.

#### Standard References Used

- Silberschatz, Galvin, Gagne — *Operating System Concepts*
- Tanenbaum — *Modern Operating Systems*
- Stallings — *Operating Systems: Internals and Design Principles*

---

## Objectives

### Primary Objectives

1. Build a working OS simulator with a tab-based interface.
2. Implement and visualize multiple core OS algorithms:
	- CPU scheduling: FCFS, SJF, SRTF, RR, Priority
	- Deadlock avoidance: Banker’s Algorithm simulation
	- Synchronization: Producer–Consumer, Readers–Writers, Dining Philosophers
	- Memory: FIFO/LRU/Optimal page replacement
	- Disk: FCFS/SSTF/SCAN/C-SCAN/LOOK/C-LOOK head movement
3. Provide clear manual controls for simulations: start, pause, reset, step.
4. Compute and display performance metrics and algorithm outputs.

### Secondary Objectives

1. Maintain a modern, readable UI suitable for presentations.
2. Make simulations explainable with logs, highlighting, and consistent state updates.
3. Keep architecture modular so more algorithms can be added.

---

## Methodology

### Approach: (Flow chart with explanation)

The overall methodology is based on **state-machine modeling** and **discrete-step simulation**:

- The simulator maintains a central state object (`OSSimulatorState`).
- User actions trigger updates through a controller (`ResourceManager`).
- Each algorithm tab reads state and renders visual representations.

#### Flow Chart 1 — System-Level Flow

```mermaid
flowchart TD
  A[Open Simulator] --> B[Initialize ResourceManager]
  B --> C[Seed demo data]
  C --> D[UI subscribes to state]
  D --> E[User selects module tab]
  E --> F[User changes inputs / clicks simulate]
  F --> G[ResourceManager updates state]
  G --> H[Store publishes new snapshot]
  H --> I[UI re-renders visualizations]
  I --> F
```

**Explanation:**

- Initialization creates and seeds the simulation environment so the UI has meaningful data immediately.
- Every simulation is executed as a sequence of actions; the UI reflects each new state.
- This loop continues until the simulation finishes or the user resets.

#### Flow Chart 2 — Producer–Consumer (Bounded Buffer)

```mermaid
flowchart TD
  S[Start Sync] --> T{Choose Actor}
  T -->|Producer| P1{Buffer full?}
  P1 -->|Yes| P2[Block producer / log FULL]
  P1 -->|No| P3[Produce item]
  P3 --> P4[Update buffer size]
  P4 --> P5[Log produced]
  T -->|Consumer| C1{Buffer empty?}
  C1 -->|Yes| C2[Block consumer / log EMPTY]
  C1 -->|No| C3[Consume item]
  C3 --> C4[Update buffer size]
  C4 --> C5[Log consumed]
  P2 --> T
  C2 --> T
  P5 --> T
  C5 --> T
```

**Explanation:**

- Buffer overflow and underflow conditions are explicitly checked.
- The simulator highlights blocked producers/consumers.
- Logs are produced using the **actual updated state** (not predicted values).

#### Flow Chart 3 — Banker’s Algorithm Safety Check

```mermaid
flowchart TD
  A1[User enters Request] --> A2[Check: Request <= Need]
  A2 -->|Fail| A3[Deny request]
  A2 -->|Pass| A4[Check: Request <= Available]
  A4 -->|Fail| A5[Process must wait]
  A4 -->|Pass| A6[Tentatively allocate]
  A6 --> A7[Run safety algorithm]
  A7 -->|Safe| A8[Grant request]
  A7 -->|Unsafe| A9[Rollback; deny request]
```

**Explanation:**

- Banker’s Algorithm prevents deadlock by ensuring the system remains safe.
- The safety check tries to find a completion sequence.

### Procedures: (timeline and milestones)

#### Procedures / Steps

1. Define scope of OS modules to simulate.
2. Create TypeScript state models.
3. Implement ResourceManager + store subscription.
4. Implement each module in a tab with:
	- Input controls
	- State visualization
	- Simulation trigger
	- Metrics + logs
5. Validate with known sample workloads.
6. Improve UI clarity and simulation timing.
7. Final testing and report preparation.

#### Timeline and Milestones (editable template)

| Phase | Duration | Activities | Deliverables |
|---|---:|---|---|
| Requirements | Week 1 | Select algorithms, define scope | Problem statement, module list |
| Architecture | Week 2 | State modeling, ResourceManager design | State interfaces, store wiring |
| Implementation I | Week 3–4 | CPU + Deadlock | CPU charts, Banker’s simulation |
| Implementation II | Week 5–6 | Sync + Memory | Producer–consumer, readers–writers, page replacement |
| Implementation III | Week 7 | Disk scheduling | 6 algorithms, animation |
| Testing & Polish | Week 8 | Bug fixes, UI improvements | Stable demo-ready simulator |
| Documentation | Week 9 | Report + screenshots | Final report |

---

## Project Execution

### Planning and Design

#### Planning

The simulator was planned as a single interactive page with multiple tabs. This provides:

- A consistent UI structure
- Easy navigation for demonstrations
- Modular implementation (each tab can be developed separately)

#### Design Decisions

1. **Tab-based architecture:** reduces complexity versus multiple routes.
2. **Central state controller:** ensures consistent state updates.
3. **Manual simulation controls:** improves explainability during presentations.
4. **Dark theme UI:** higher contrast for visualizing colored states.

#### Design Drafts (placeholders)

- Draft 1: Basic layout wireframe
- Draft 2: Control panel + visualization separation
- Draft 3: Final look-and-feel (dark theme, cards)

### Implementation

This section describes implementation details of the project modules.

#### 6.2.1 Core Architecture

**Single Source of Truth:** The application uses one central state model for all OS components. A `ResourceManager` class owns the state and exposes methods to update it.

**State Delivery to UI:** Zustand store subscribes to `ResourceManager` changes and updates the React component tree.

**Major state blocks (high-level):**

- processControl
- synchronization
- deadlock
- cpuScheduling
- memory
- diskScheduling

#### 6.2.2 Module 1 — Process Control

**Purpose:** Create processes and observe their states and attributes.

**Key PCB fields displayed/used:**

- PID
- State
- Priority
- Arrival time
- Burst time
- Remaining time
- Waiting time
- Turnaround time

**Why included:** Process creation and state are the foundation required for scheduling and resource-based simulations.

#### 6.2.3 Module 2 — CPU Scheduling

**Algorithms implemented:**

- FCFS
- SJF
- SRTF
- Round Robin (RR)
- Priority

**Outputs:**

- Gantt chart timeline
- Average waiting/turnaround time
- Context switch count
- CPU utilization (if computed by scheduler)

**Educational value:** Allows direct comparison of fairness and efficiency between algorithms.

**Pseudo-logic overview (conceptual):**

```text
On each simulation tick:
  - Add arrived processes to ready queue
  - Choose next process based on selected algorithm
  - Run for 1 time unit (or quantum for RR)
  - Update remaining time
  - If completed: mark TERMINATED
  - Record execution segment in Gantt chart
```

#### 6.2.4 Module 3 — Deadlock Avoidance (Banker’s Algorithm)

**Goal:** Demonstrate safe vs unsafe resource allocation.

**Core checks:**

1. Request ≤ Need
2. Request ≤ Available
3. Safety algorithm finds safe sequence

**Safety algorithm idea:**

- Maintain `work` vector initialized to available resources after tentative allocation.
- Find a process i that can finish: Need[i] ≤ work.
- If found, release its allocation into work and mark finish[i]=true.
- Repeat until all finished or no process can proceed.

**Pseudo-code (simplified):**

```text
work = available - request
finish[i] = false for all i
while exists i with !finish[i] and need[i] <= work:
  work += allocation[i]
  finish[i] = true
if all finish true => SAFE
else => UNSAFE
```

**Outputs:** Logs showing each safety step + resulting safe sequence.

#### 6.2.5 Module 4 — Synchronization

This module demonstrates classic concurrency problems.

##### (A) Producer–Consumer (Bounded Buffer)

**Concept:**

- Producers insert items into finite buffer.
- Consumers remove items.
- Producer blocks if buffer full.
- Consumer blocks if buffer empty.

**Visualization:**

- Buffer cells show occupancy
- Producers/consumers highlighted
- Logs show actions and blocked conditions

**Correctness requirement:** Logs must reflect actual buffer state after updates.

##### (B) Readers–Writers

**Goal:**

- Multiple readers may read concurrently.
- Writers require exclusive access.

Modes:

- Reader-preference
- Writer-preference
- Fair (balanced)

**Core condition:**

- If a writer is active, readers cannot enter.
- If readers are active, writers cannot enter.

**Visualization:**

- Active reader list
- Active writer indicator
- Waiting queues

##### (C) Dining Philosophers

**Goal:** Demonstrate resource contention and deadlock situations.

**Visualization:** Philosopher states (thinking/hungry/eating) and fork availability.

#### 6.2.6 Module 5 — Memory Management (Page Replacement)

**Algorithms:** FIFO, LRU, Optimal

**Input:** Page reference string + number of frames.

**Outputs:**

- Step-by-step frame contents
- Page faults and hits
- Hit ratio

**Pseudo-logic (FIFO):**

```text
if page in frames => HIT
else => FAULT
  if empty frame exists: place page
  else: evict oldest (queue head) and place page
```

#### 6.2.7 Module 6 — Disk Scheduling

**Algorithms:** FCFS, SSTF, SCAN, C-SCAN, LOOK, C-LOOK

**Input:**

- Initial head position
- Disk size
- Direction (for SCAN variants)
- Request queue

**Outputs:**

- Step list (from → to) and seek distance
- Total seek time
- Animated disk head movement

**Visualization quality improvements:**

- Reduced tick label clutter
- Added label backgrounds
- Slower head movement for clarity

---

## Tools and Techniques Used

### Tools

#### Development Stack

- **Next.js 16.1.1**: Application framework
- **React 19.2.3**: UI rendering
- **TypeScript 5.x**: Strong typing
- **Tailwind CSS 4.x**: Styling
- **Framer Motion 12.x**: Animations
- **Zustand 5.x**: App store wiring
- **Lucide React**: Icon set
- **Recharts**: Charts (where applicable)
- **ESLint 9**: Linting

#### Tooling

- VS Code
- Node.js + npm
- Browser devtools

### Techniques

1. **State-machine modeling** of OS components
2. **Discrete-step simulation** (step-by-step logs)
3. **UI animation** as a learning aid
4. **Metric reporting** (averages, totals) for comparison
5. **Iterative refinement** to improve clarity and correctness

---

## Partial Results

### Initial Findings

Early prototypes showed that:

- Visual feedback significantly improves understanding.
- Users trust simulations only if logs match the displayed state.
- Speed control is essential for classroom demonstrations.

### Iterative Improvements

Examples of improvements included:

- Better layout and typography for readability
- Clearer disk labels and slower head movement
- Synchronization simulation fixes to ensure state and logs remain consistent

---

## Results and Discussion

### Final Results

This project produced a fully functioning OS simulation prototype with the following outcomes:

1. CPU scheduling module supports multiple algorithms and visual timelines.
2. Banker’s Algorithm module demonstrates safe/unsafe allocations with detailed steps.
3. Synchronization module demonstrates blocked conditions and access rules.
4. Memory module reports page faults/hits and shows frame evolution.
5. Disk module provides head movement visualization and seek totals.

### Discussion

#### Objectives Met

- The simulator provides interactive visualizations.
- It supports manual control for predictable demonstrations.
- It produces algorithm outputs suitable for comparison.

#### Observations on Algorithm Trade-offs

- CPU scheduling: RR improves fairness; SJF reduces average waiting time.
- Disk scheduling: SCAN/LOOK variants reduce seek movement compared to FCFS.
- Page replacement: Optimal provides minimum faults as a theoretical baseline.

#### Limitations

- The simulator abstracts real OS complexity (interrupts, cache effects, multi-core scheduling).
- Some simulations are simplified for educational clarity.

---

## Prototype (Hardware/Software)

### Prototype Description

**Type:** Software prototype (web application)

**Execution environment:** Browser-based, runs locally using Node.js.

**Main screen:** `/simulator` tab interface containing all modules.

### Development Process

1. Implemented a central `ResourceManager` and typed state models.
2. Built UI tabs and connected them to state updates.
3. Implemented algorithms and ensured correct output.
4. Performed iterative UI improvements for visibility and slower animation speed.

### Testing and Validation

#### Test Strategy

Testing was scenario-based and focused on correctness + usability.

#### Example Test Cases

**Producer–Consumer:**

- Start with empty buffer; attempt consume → should block.
- Fill buffer; attempt produce → should block.

**Readers–Writers:**

- Multiple readers active → writer must wait.
- Writer active → readers must wait.

**Banker’s Algorithm:**

- Request exceeds Need → reject.
- Request maintains safe state → grant.

**Disk Scheduling:**

- Run FCFS vs SCAN on same queue → compare total seek.

---

## Conclusion

### Summary

The OS Simulator project provides a practical tool to learn and demonstrate operating system algorithms. It makes internal state visible and supports interactive exploration, which strengthens intuition and understanding beyond static examples.

### Personal Reflection

#### Student 1: [Name]

- What I learned:
- Most challenging part:
- How I overcame challenges:
- How it improved my OS understanding:

#### Student 2: [Name]

- What I learned:
- Most challenging part:
- How I overcame challenges:
- How it improved my OS understanding:

#### Student 3: [Name]

- What I learned:
- Most challenging part:
- How I overcame challenges:
- How it improved my OS understanding:

---

## Visuals

> Add screenshots and diagrams below (recommended for a 20–30 page report).

Suggested figures:

1. Simulator main page UI (sidebar + speed)
2. CPU Scheduling Gantt chart view
3. Banker’s Algorithm matrices + safe sequence output
4. Producer–Consumer buffer (empty/full conditions)
5. Readers–Writers active readers and writer exclusion
6. Memory frames and page fault highlighting
7. Disk head movement visualization (SCAN/LOOK)

---

## Outcome of the Work

### Publication / Patenting / Product Development

- **Product development outcome:** A demo-ready educational simulator prototype.
- **Publication:** Not published yet; can be submitted as a teaching tool / academic demo.
- **Patent:** Not applicable / not pursued (educational prototype).

### Necessary Documents

Attach or reference:

- Project source code (repository)
- Build scripts (`package.json`)
- Screenshots (Section 12)
- Test evidence (screenshots of terminal build success)

---

## Appendix

### A. How to Run

```bash
npm install
npm run dev
```

Open the printed URL (usually `http://localhost:3000`).

### B. How to Build

```bash
npm run build
npm start
```

### C. Folder Structure Summary

```text
src/
  app/
	 simulator/page.tsx        # tab-based simulator UI
  components/tabs/            # modules: CPU, Disk, Deadlock, Sync, Memory
  hooks/useSimulator.ts       # Zustand store + RM integration
  lib/resourceManager.ts      # central simulation controller
  lib/types.ts                # system state types
```

