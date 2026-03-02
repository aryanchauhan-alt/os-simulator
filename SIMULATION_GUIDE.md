# OS Simulator - Complete Simulation Guide

## 🚀 Getting Started

### Starting the Application
```bash
cd /Users/aryanchauhan/osim-project
npm run dev
```
Then open **http://localhost:3001** in your browser.

---

## 📊 Tab-by-Tab Simulation Guide

### 1. **Process Control & System Calls** ⚙️

#### What It Does
Manages process creation, lifecycle, and system calls. Watch processes transition through states and execute system calls.

#### How to Use

**Create a Process:**
1. Click the "Process Control & System Calls" tab (⚙️)
2. Enter a name (default: "Process")
3. Set **Burst Time** (how long the process runs: 5-20 milliseconds)
4. Set **Priority** (1-5, where 1 is highest)
5. Click **"Create Process"** button

**Quick Fork:**
- Click **"Quick Fork"** to instantly duplicate a process with half burst time

**System Calls:**
- Select any process card and click action buttons:
  - **Fork**: Create a child process
  - **Exec**: Execute the process
  - **Wait**: Put on wait queue
  - **Exit**: Terminate process
  - **Toggle RUN/WAIT**: Change process state

**View Process Information:**
- Each process card shows:
  - **PID** (Process ID) - circle with number
  - **Arrival Time** - when created
  - **Burst Time** - total execution time
  - **Remaining Time** - how much time left
  - **Waiting Time** - time spent waiting
  - **Turnaround Time** - total time (arrival to termination)
  - **Context Switches** - number of switches
  - **State** - NEW/READY/RUNNING/WAITING/TERMINATED

**System Call Log:**
- Shows last 10 system calls with timestamps and results

---

### 2. **CPU Scheduling** 🔥

#### What It Does
Compares 5 different CPU scheduling algorithms side-by-side with visual Gantt charts and metrics.

#### How to Use

**Select Algorithm:**
1. Click the "CPU Scheduling" tab (🔥)
2. Click one of 5 algorithm buttons:
   - **FCFS** (First Come First Served)
   - **SJF** (Shortest Job First)
   - **SRTF** (Shortest Remaining Time First)
   - **RR** (Round Robin)
   - **Priority** (Priority-based)

**Add CPU Tasks:**
- Click **"Add Process"** to create random CPU tasks
- Watch Gantt chart animate showing which process is running when

**View Metrics Table:**
The metrics table shows for each algorithm:
- **Avg Waiting Time** - average time processes wait
- **Avg Turnaround Time** - average total time per process
- **Context Switches** - how many times CPU switches between processes

**Understanding the Gantt Chart:**
- Each colored block = one process running
- Block size = execution time
- Watch the animation to see order of execution
- Compare how different algorithms schedule the same processes

**Tips:**
- Create 3-5 processes to see scheduling differences clearly
- FCFS is simplest but may cause waiting
- SJF has lowest average waiting time
- RR ensures fair time sharing
- Priority lets you control execution order

---

### 3. **Synchronization Problems** 🔄

#### What It Does
Simulates classic OS synchronization problems: Producer-Consumer, Dining Philosophers, Readers-Writers.

#### A. Producer-Consumer Problem

**How to Use:**
1. Click "Synchronization" tab (🔄)
2. Select "Producer-Consumer" tab
3. Click **"Add Producer"** (creates items)
4. Click **"Add Consumer"** (removes items)
5. Click **"Produce One"** to add item to buffer
6. Click **"Consume One"** to remove item from buffer

**What to Watch:**
- **Buffer Capacity**: Limited to 5 items
- **Semaphores**: Control when producers/consumers can act
- **History**: Shows all produce/consume events with timestamps
- **Total Produced/Consumed**: Counters at top

**Key Concept:**
- Producers wait if buffer is full
- Consumers wait if buffer is empty
- Demonstrates mutual exclusion and signaling

---

#### B. Dining Philosophers Problem

**How to Use:**
1. Select "Dining Philosophers" tab
2. Watch 5 philosophers arranged in a circle
3. Click **"Advance"** to step through cycles (or auto-play with Start button)
4. Philosophers cycle through: **THINKING** → **HUNGRY** → **EATING**

**What to Watch:**
- **Colors**: Blue = THINKING, Yellow = HUNGRY, Green = EATING
- **Forks**: 5 forks between philosophers (shown as lines)
- **Deadlock Detection**: Watch for stuck philosophers
- **Meals Eaten**: Counter for each philosopher

**Key Concept:**
- Each philosopher needs 2 forks (left and right)
- If all grab left fork first, deadlock occurs
- Algorithm prevents deadlock by resource allocation

---

#### C. Readers-Writers Problem

**How to Use:**
1. Select "Readers-Writers" tab
2. Choose mode:
   - **Reader-Preference**: Readers prioritized
   - **Writer-Preference**: Writers prioritized
   - **Fair**: Alternating preference
3. Click **"Add Reader"** / **"Add Writer"**
4. Watch active readers/writers and wait queues

**What to Watch:**
- **Active Readers/Writers**: Currently accessing resource
- **Waiting Queues**: Processes waiting for access
- **Mutexes**: Show lock status
- **Read/Write Count**: Totals of operations

**Key Concept:**
- Multiple readers can read simultaneously
- Only one writer at a time
- Writers block new readers
- Modes determine who gets priority

---

### 4. **Memory Management** 🧠

#### What It Does
Simulates virtual memory with paging, page tables, and page fault handling.

#### How to Use

1. Click "Memory Management" tab (🧠)
2. Choose strategy:
   - **Paging**: Divide memory into fixed-size pages
   - **Segmentation**: Divide into logical segments

**View Memory Frames:**
- Each frame shows: Frame# | Page# (if loaded) | Dirty bit
- **Dirty bit**: Set when page is modified
- Light up when accessed

**Understanding the Display:**
- **Total Frames**: How much physical memory available
- **Allocated Frames**: Currently in use
- **Page Fault Log**: Shows virtual→physical address translations
- **TLB Stats**: Translation Lookaside Buffer performance

**Memory Access Simulation:**
- When page isn't in memory → Page Fault
- System loads page into available frame
- Rerun access to confirm it's now in memory

**Concepts to Learn:**
- **Virtual Address**: Logical address process uses
- **Physical Address**: Actual RAM location
- **Page Fault**: When page not in memory, must fetch from disk
- **TLB**: Cache for recent virtual→physical mappings

---

### 5. **Disk Scheduling** 💾

#### What It Does
Simulates disk I/O scheduling with 4 different algorithms.

#### How to Use

1. Click "Disk Scheduling" tab (💾)
2. Choose algorithm:
   - **FCFS** (First Come First Served) - simplest
   - **SSTF** (Shortest Seek Time First) - minimizes head movement
   - **SCAN** (Elevator) - head sweeps back and forth
   - **C-SCAN** (Circular SCAN) - sweeps in one direction only

**Add Disk Requests:**
- Click **"Add Request"** to add I/O request at random track
- Or drag slider to select specific track (0-200)
- Click **"Add"** to queue the request

**Watch the Animation:**
- **Disk Head**: Red line shows current head position
- **Requested Tracks**: Blue marks show pending I/O requests
- **Head Movement**: Animated line shows path taken
- **Total Seek**: Distance head travels

**Metrics to Compare:**
- **Total Seek Time**: Lower is better
- **Average Wait Time**: How long requests wait
- **Max Wait**: Longest any request waited

**Algorithm Differences:**
- **FCFS**: Fair but inefficient, lots of seek
- **SSTF**: Fast but can starve far tracks
- **SCAN**: Balanced, no starvation
- **C-SCAN**: Fair, uniform service

**Tips:**
- Create 5-10 requests to see algorithms differ
- SCAN/C-SCAN usually best for large request sets
- SSTF often performs well in practice

---

### 6. **Deadlock Detection** ⛔

#### What It Does
Demonstrates Banker's algorithm for deadlock detection and prevention.

#### How to Use

1. Click "Deadlock Detection" tab (⛔)
2. View **Resource Allocation Graph**:
   - Processes (circles) and Resources (squares)
   - Arrows show resource requests and allocations

**Request Resources:**
- Click **"Request Resource"** button
- Algorithm checks if safe to grant request
- **Safe**: Request granted (green status)
- **Unsafe**: Request denied (red status, would cause deadlock)

**View Matrices:**
- **Available**: How many of each resource type free
- **Maximum**: Max each process can use
- **Allocated**: Currently allocated to each process
- **Need**: Still needed by each process

**Safe Sequence:**
- Shows if safe sequence exists
- Safe sequence = order processes can complete without deadlock
- If no safe sequence exists, system would deadlock

**Understanding Deadlock:**
- 4 conditions for deadlock: Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait
- Banker's algorithm prevents all 4 by denying unsafe requests
- Watch how requests get approved/denied based on safety

---

## 🎮 Global Controls

### Play/Pause Button
- **Start**: Begin animation, processes advance in time
- **Pause**: Freeze all animation, keep current state
- **State updates continue**: Paused doesn't mean frozen, metrics still update

### Reset Button
- Clears all processes and resets simulation
- Returns to initial state with demo data
- Useful when simulation gets stuck

### Speed Control
- **0.5x**: Half speed (slow motion)
- **1x**: Normal speed
- **1.5x/2x**: 1.5-2x faster
- **5x**: Fast forward (for impatient learning)

### Simulation Modes

**Chaos Mode** (Zap ⚡):
- Randomly interrupts processes
- Creates unexpected scenarios
- Good for stress testing your understanding

**Explain Mode** (Book 📚):
- Adds educational explanations to each state
- Shows why transitions happen
- Great for learning

### Time Display
- Shows current simulation time in milliseconds
- Useful for tracking when events occur
- Useful for correlating with other metrics

---

## 📈 Tips for Effective Learning

### Process Control
✅ Create 3-4 processes with different burst times
✅ Use Fork to see parent-child relationships
✅ Watch state transitions in real-time
✅ Check system call log for operation history

### CPU Scheduling
✅ Create same 5 processes
✅ Switch between algorithms to compare
✅ Note different average waiting times
✅ Observe context switches for each algorithm
✅ Understand why some algorithms are better for different scenarios

### Synchronization
✅ Producer-Consumer: Add 2 producers, 2 consumers, see buffer dynamics
✅ Dining Philosophers: Notice state changes and fork management
✅ Readers-Writers: Compare different modes to see priority effects

### Memory
✅ Create large processes to trigger page faults
✅ Watch virtual→physical address mapping
✅ Monitor page fault log for patterns
✅ Understand cost of page faults (slow down)

### Disk Scheduling
✅ Queue 10 requests randomly across tracks
✅ Compare seek times between algorithms
✅ Notice SCAN/C-SCAN reduce extreme waits
✅ Understand trade-offs between fairness and efficiency

### Deadlock Detection
✅ Try various resource requests
✅ Note when safe vs unsafe
✅ Try to craft a sequence that deadlocks
✅ Understand how banker prevents it

---

## 🐛 Troubleshooting

**Simulation not updating?**
- Click **Play** button (ensure it's not paused)
- Check if speed is set to reasonable value
- Try **Reset** to restart with demo data

**No processes showing?**
- Click **"Create Process"** in Process Control tab
- Demo processes should appear on load

**Metrics look wrong?**
- Ensure speed > 0
- Check all processes aren't terminated
- Reset and try again

**Performance issues?**
- Reduce speed to 0.5x
- Avoid adding 100+ processes
- Close browser tabs to free resources

---

## 📚 Learning Resources

Each simulation demonstrates key OS concepts:

- **Process Control**: Process lifecycle, fork/exec/wait/exit syscalls
- **CPU Scheduling**: Algorithms' trade-offs (response time vs fairness vs waiting)
- **Memory**: Virtual memory, paging, page faults, address translation
- **Disk I/O**: Seeking, scheduling, fairness vs efficiency
- **Synchronization**: Mutexes, semaphores, classical problems
- **Deadlock**: Prevention via resource allocation, safe states

---

## 🎯 Suggested Learning Path

1. **Start**: Create a few processes in Process Control
2. **Next**: Run CPU Scheduling, create same processes, compare algorithms
3. **Then**: Try Memory Management, trigger page faults
4. **Next**: Disk Scheduling with 8-10 requests
5. **Advanced**: Synchronization problems (all 3)
6. **Complex**: Deadlock Detection with multiple resource types

---

## 🚀 Running the Full Simulation

**Complete Workflow:**
1. Click **Start** (play button)
2. Create 3-4 processes in Process Control tab
3. Click CPU Scheduling tab, watch them execute
4. Note process state changes
5. Switch to Memory tab to see page faults
6. Add disk requests in Disk tab
7. Pause, reset, and try different algorithm choices

---

**Happy Learning!** 🎓
