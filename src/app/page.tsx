'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen w-full bg-black text-white overflow-y-auto flex flex-col font-sans selection:bg-white/20">
      {/* Navbar */}
      <nav className="w-full px-8 py-6 flex justify-between items-center z-50 sticky top-0 bg-black/80 backdrop-blur-md">
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-2xl font-bold tracking-tighter"
        >
          OSim
        </motion.div>
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <Link href="/simulator">
            <button className="bg-white text-black px-6 py-2.5 rounded-full font-medium hover:scale-105 transition-transform active:scale-95">
              Launch Simulator
            </button>
          </Link>
        </motion.div>
      </nav>

      {/* Hero Content */}
      <main className="flex-1 flex flex-col items-center text-center px-4 relative z-10 pb-20">
        <div className="min-h-screen flex flex-col justify-center items-center">
          <motion.h1 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="text-8xl md:text-[10rem] font-bold tracking-tighter mb-8 leading-none"
        >
          OSim
        </motion.h1>
        
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="text-2xl md:text-3xl text-zinc-400 max-w-3xl mb-12 leading-relaxed font-light"
        >
          The interactive operating system simulator. <br className="hidden md:block" />
          <span className="text-white font-normal">Visualize algorithms. Master the concepts.</span>
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="flex gap-4 mb-32"
        >
          <Link href="/simulator">
            <button className="group flex items-center gap-3 bg-white text-black px-10 py-5 rounded-full text-xl font-semibold hover:bg-zinc-200 transition-all hover:scale-105 active:scale-95">
              Start Simulating
              <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
            </button>
          </Link>
        </motion.div>
        </div>

        {/* Features Section */}
        <motion.div 
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1 }}
          className="w-full max-w-7xl px-4 py-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 text-left"
        >
          {[
            { title: "Process Control", desc: "Visualize PCB states, context switching, system calls (fork/exec/wait/exit), interrupts, and state transitions from NEW→READY→RUNNING→WAITING→TERMINATED.", icon: "⚙️" },
            { title: "Synchronization", desc: "Master concurrency with Producer-Consumer (bounded buffer + semaphores), Dining Philosophers (resource conflict detection), and Readers-Writers (reader/writer/fair modes).", icon: "🔄" },
            { title: "Deadlock Detection", desc: "Detect circular waits and analyze safe/unsafe states with Banker's Algorithm. View resource allocation graphs and step-by-step deadlock avoidance.", icon: "⛔" },
            { title: "CPU Scheduling", desc: "Compare FCFS, SJF, SRTF, RR, and Priority scheduling with animated Gantt charts, context switch tracking, and per-algorithm performance metrics.", icon: "🔥" },
            { title: "Memory Management", desc: "Explore paging and segmentation visualizers, track page faults, TLB hits/misses, and watch virtual↔physical address translation animations.", icon: "🧠" },
            { title: "Disk Scheduling", desc: "Watch the disk arm move with SCAN, C-SCAN, SSTF, and FCFS algorithms. Visualize seek patterns and total seek distance optimization.", icon: "💾" },
          ].map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="p-8 rounded-3xl bg-zinc-900/50 border border-zinc-800 hover:bg-zinc-900 transition-colors group cursor-pointer"
            >
              <div className="text-5xl mb-4 group-hover:scale-110 transition-transform">{feature.icon}</div>
              <h3 className="text-2xl font-bold mb-3">{feature.title}</h3>
              <p className="text-zinc-400 leading-relaxed text-lg">{feature.desc}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* About Section */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="w-full max-w-4xl py-32 text-center px-4"
        >
          <h2 className="text-4xl md:text-6xl font-bold mb-8 tracking-tight">Why OSim?</h2>
          <p className="text-xl text-zinc-400 leading-relaxed mb-12">
            Operating Systems concepts can be abstract and difficult to grasp. OSim bridges the gap between theory and practice by providing 
            interactive, real-time visualizations of core OS algorithms. Whether you're a student, educator, or developer, 
            OSim helps you build a mental model of how modern systems manage resources, handle concurrency, and optimize performance.
          </p>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="p-6 rounded-2xl bg-zinc-900/40 border border-zinc-800">
              <div className="text-3xl mb-3">👨‍🎓</div>
              <h4 className="font-bold mb-2">For Students</h4>
              <p className="text-zinc-400 text-sm">Master OS concepts with step-by-step visualizations and interactive simulations that bring textbooks to life.</p>
            </div>
            <div className="p-6 rounded-2xl bg-zinc-900/40 border border-zinc-800">
              <div className="text-3xl mb-3">👨‍🏫</div>
              <h4 className="font-bold mb-2">For Educators</h4>
              <p className="text-zinc-400 text-sm">Teach OS concepts with a powerful tool that demonstrates algorithms in action, making complex ideas instantly understandable.</p>
            </div>
            <div className="p-6 rounded-2xl bg-zinc-900/40 border border-zinc-800">
              <div className="text-3xl mb-3">👨‍💻</div>
              <h4 className="font-bold mb-2">For Developers</h4>
              <p className="text-zinc-400 text-sm">Understand how your code interacts with the OS. Visualize scheduling, memory, and I/O to write better, more efficient software.</p>
            </div>
          </div>
        </motion.div>

        {/* Key Features Highlight */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="w-full max-w-4xl py-20 px-4"
        >
          <h2 className="text-3xl font-bold text-center mb-12">Powerful Simulation Features</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h3 className="font-bold text-lg flex items-center gap-3"><span className="text-2xl">⚡</span> Real-time Animation</h3>
              <p className="text-zinc-400">Watch algorithms execute in real-time with smooth animations and state transitions.</p>
            </div>
            <div className="space-y-4">
              <h3 className="font-bold text-lg flex items-center gap-3"><span className="text-2xl">⏯️</span> Full Simulation Control</h3>
              <p className="text-zinc-400">Pause, resume, reset, and adjust simulation speed. Control every aspect of the execution.</p>
            </div>
            <div className="space-y-4">
              <h3 className="font-bold text-lg flex items-center gap-3"><span className="text-2xl">📊</span> Detailed Metrics</h3>
              <p className="text-zinc-400">View comprehensive performance metrics like waiting time, turnaround time, and CPU utilization.</p>
            </div>
            <div className="space-y-4">
              <h3 className="font-bold text-lg flex items-center gap-3"><span className="text-2xl">🎮</span> Interactive Controls</h3>
              <p className="text-zinc-400">Create processes, issue system calls, adjust parameters, and observe immediate results.</p>
            </div>
            <div className="space-y-4">
              <h3 className="font-bold text-lg flex items-center gap-3"><span className="text-2xl">🧪</span> Test Scenarios</h3>
              <p className="text-zinc-400">Pre-built test cases like Fill Buffer, All Hungry, and Burst Readers to stress-test algorithms.</p>
            </div>
            <div className="space-y-4">
              <h3 className="font-bold text-lg flex items-center gap-3"><span className="text-2xl">🎨</span> Modern UI Design</h3>
              <p className="text-zinc-400">Sleek dark theme with smooth transitions, intuitive layouts, and beautiful visualizations.</p>
            </div>
          </div>
        </motion.div>

        {/* CTA Section */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="w-full py-24 text-center px-4"
        >
          <h2 className="text-4xl md:text-5xl font-bold mb-6">Ready to Explore OS Concepts?</h2>
          <p className="text-xl text-zinc-400 mb-8 max-w-2xl mx-auto">
            Dive into the world of operating systems. Interactive simulations await you.
          </p>
          <Link href="/simulator">
            <button className="group inline-flex items-center gap-3 bg-white text-black px-12 py-6 rounded-full text-xl font-semibold hover:bg-zinc-200 transition-all hover:scale-105 active:scale-95">
              Launch Simulator Now
              <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
            </button>
          </Link>
        </motion.div>
      </main>

      {/* Background Elements (Subtle) */}
      <div className="absolute inset-0 pointer-events-none">
         <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[60vw] h-[60vw] bg-white/5 rounded-full blur-[120px] opacity-20 animate-pulse" />
      </div>
    </div>
  );
}
