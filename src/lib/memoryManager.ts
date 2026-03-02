import {
  MemoryState,
  MemoryFrame,
  PageFault,
  AllocationStrategy,
  PageTableEntry,
} from './types';

export class MemoryManager {
  constructor(private state: MemoryState) {}

  // ==================== Paging ====================
  public translateVirtualAddress(
    processId: number,
    virtualAddress: number,
    pageTable: PageTableEntry[]
  ): { physicalAddress: number | null; pageFault: boolean } {
    const pageSize = 16; // 16 bytes per page
    const pageNumber = Math.floor(virtualAddress / pageSize);
    const offset = virtualAddress % pageSize;

    if (pageNumber >= pageTable.length) {
      return { physicalAddress: null, pageFault: true };
    }

    const pageTableEntry = pageTable[pageNumber];

    // Check TLB hit/miss (simplified)
    if (!pageTableEntry.valid) {
      // Page fault
      this.state.tlbMisses++;
      this.recordPageFault(processId, virtualAddress);
      return { physicalAddress: null, pageFault: true };
    }

    this.state.tlbHits++;
    pageTableEntry.accessed = true;

    const physicalFrame = pageTableEntry.physicalPage;
    if (physicalFrame === null) {
      this.recordPageFault(processId, virtualAddress);
      return { physicalAddress: null, pageFault: true };
    }

    const physicalAddress = physicalFrame * pageSize + offset;
    return { physicalAddress, pageFault: false };
  }

  public handlePageFault(
    processId: number,
    virtualAddress: number,
    pageTable: PageTableEntry[]
  ): boolean {
    const pageSize = 16;
    const pageNumber = Math.floor(virtualAddress / pageSize);

    if (pageNumber >= pageTable.length) {
      return false;
    }

    // Find available frame
    let targetFrame = this.state.frames.find(f => !f.occupied);

    if (!targetFrame) {
      // Need to evict - use LRU (Least Recently Used)
      const victimFrame = this.evictPageLRU();
      if (!victimFrame) return false;

      targetFrame = victimFrame;
      this.state.pageReplacements++;
    }

    if (targetFrame) {
      targetFrame.occupied = true;
      targetFrame.processId = processId;
      targetFrame.pageNumber = pageNumber;
      targetFrame.dirty = false;

      pageTable[pageNumber].physicalPage = targetFrame.frameNumber;
      pageTable[pageNumber].valid = true;
    }

    return true;
  }

  private evictPageLRU(): MemoryFrame | null {
    // Simplified LRU: just find the first occupied frame and evict it
    const occupied = this.state.frames.find(f => f.occupied);
    if (occupied && occupied.dirty) {
      // Page is dirty, write to swap
      if (occupied.processId !== null) {
        this.state.swapSpace.set(
          occupied.processId,
          Math.random() * 10000 // Simulated disk address
        );
      }
    }

    if (occupied) {
      occupied.occupied = false;
      occupied.processId = null;
      occupied.pageNumber = null;
      occupied.dirty = false;
    }

    return occupied || null;
  }

  private recordPageFault(processId: number, virtualAddress: number) {
    this.state.pageFaults.push({
      virtualAddress,
      timestamp: Date.now(),
      processId,
    });
  }

  public markPageDirty(frameNumber: number) {
    const frame = this.state.frames[frameNumber];
    if (frame) {
      frame.dirty = true;
    }
  }

  // ==================== Segmentation ====================
  public translateSegmentedAddress(
    segmentNumber: number,
    offset: number
  ): { physicalAddress: number | null; valid: boolean } {
    const segment = this.state.segments.find(s => s.segmentId === segmentNumber);

    if (!segment) {
      return { physicalAddress: null, valid: false };
    }

    if (offset >= segment.limit) {
      return { physicalAddress: null, valid: false };
    }

    const physicalAddress = segment.base + offset;
    return { physicalAddress, valid: true };
  }

  public createSegment(
    segmentId: number,
    base: number,
    limit: number,
    processId: number
  ): boolean {
    if (this.state.segments.some(s => s.segmentId === segmentId)) {
      return false;
    }

    this.state.segments.push({
      segmentId,
      base,
      limit,
      processId,
    });

    return true;
  }

  // ==================== Memory Allocation Strategies ====================
  public allocateMemoryBestFit(size: number): MemoryFrame[] | null {
    const frames: MemoryFrame[] = [];
    let contiguousSize = 0;
    let contiguousStart: MemoryFrame | null = null;

    for (const frame of this.state.frames) {
      if (!frame.occupied) {
        if (contiguousSize === 0) {
          contiguousStart = frame;
        }
        contiguousSize++;
        frames.push(frame);

        if (contiguousSize >= size) {
          return frames;
        }
      } else {
        contiguousSize = 0;
        frames.length = 0;
      }
    }

    return null;
  }

  public allocateMemoryFirstFit(size: number): MemoryFrame[] | null {
    const frames: MemoryFrame[] = [];
    let contiguousSize = 0;

    for (const frame of this.state.frames) {
      if (!frame.occupied) {
        contiguousSize++;
        frames.push(frame);

        if (contiguousSize >= size) {
          return frames;
        }
      } else {
        contiguousSize = 0;
        frames.length = 0;
      }
    }

    return null;
  }

  public allocateMemoryWorstFit(size: number): MemoryFrame[] | null {
    let bestFrames: MemoryFrame[] | null = null;
    let largestGap = 0;

    let currentGap: MemoryFrame[] = [];
    for (const frame of this.state.frames) {
      if (!frame.occupied) {
        currentGap.push(frame);
      } else {
        if (currentGap.length > largestGap) {
          largestGap = currentGap.length;
          bestFrames = currentGap;
        }
        currentGap = [];
      }
    }

    if (currentGap.length > largestGap) {
      bestFrames = currentGap;
    }

    return bestFrames && bestFrames.length >= size
      ? bestFrames.slice(0, size)
      : null;
  }

  // ==================== Page Replacement Algorithms ====================
  public replacePage_FIFO(): MemoryFrame | null {
    // First-In-First-Out: replace the oldest page
    const occupied = this.state.frames.filter(f => f.occupied);
    if (occupied.length === 0) return null;

    return occupied[0];
  }

  public replacePage_LRU(): MemoryFrame | null {
    // Least Recently Used: replace page that hasn't been accessed recently
    // Simplified: just find a page that's not marked as accessed
    const occupied = this.state.frames.filter(f => f.occupied);
    if (occupied.length === 0) return null;

    return occupied[0]; // Simplified implementation
  }

  public replacePage_LFU(): MemoryFrame | null {
    // Least Frequently Used: replace page with lowest access count
    // This would require tracking access counts
    const occupied = this.state.frames.filter(f => f.occupied);
    if (occupied.length === 0) return null;

    return occupied[0]; // Simplified implementation
  }

  public replacePage_Optimal(): MemoryFrame | null {
    // Optimal: replace page that won't be used for longest time
    // This requires knowledge of future page references
    const occupied = this.state.frames.filter(f => f.occupied);
    if (occupied.length === 0) return null;

    return occupied[occupied.length - 1]; // Simplified
  }

  // ==================== Virtual Memory ====================
  public swapPageToDisk(processId: number, pageNumber: number): boolean {
    const frame = this.state.frames.find(
      f => f.processId === processId && f.pageNumber === pageNumber
    );

    if (!frame) return false;

    const diskAddress = Math.random() * 10000;
    this.state.swapSpace.set(processId, diskAddress);

    frame.occupied = false;
    frame.processId = null;
    frame.pageNumber = null;
    frame.dirty = false;

    return true;
  }

  public swapPageFromDisk(processId: number): boolean {
    const diskAddress = this.state.swapSpace.get(processId);
    if (diskAddress === undefined) return false;

    const availableFrame = this.state.frames.find(f => !f.occupied);
    if (!availableFrame) return false;

    availableFrame.occupied = true;
    availableFrame.processId = processId;
    availableFrame.dirty = false;

    this.state.swapSpace.delete(processId);
    return true;
  }

  // ==================== Memory Statistics ====================
  public getMemoryStatistics() {
    const occupiedFrames = this.state.frames.filter(f => f.occupied).length;
    const availableFrames = this.state.frames.length - occupiedFrames;
    const utilization = (occupiedFrames / this.state.frames.length) * 100;

    return {
      totalFrames: this.state.frames.length,
      occupiedFrames,
      availableFrames,
      utilizationPercent: utilization,
      pageFaultsCount: this.state.pageFaults.length,
      pageReplacements: this.state.pageReplacements,
      tlbHitRate:
        this.state.tlbHits + this.state.tlbMisses > 0
          ? (this.state.tlbHits / (this.state.tlbHits + this.state.tlbMisses)) * 100
          : 0,
      swapSpaceUsage: this.state.swapSpace.size,
    };
  }

  // ==================== Fragmentation ====================
  public calculateFragmentation(): {
    external: number;
    internal: number;
    totalPercent: number;
  } {
    let externalFragmentation = 0;
    let internalFragmentation = 0;

    // External fragmentation: free blocks not used
    let freeBlocks = 0;
    let totalFree = 0;
    for (const frame of this.state.frames) {
      if (!frame.occupied) {
        totalFree++;
      }
    }
    externalFragmentation = totalFree;

    // Internal fragmentation: wasted space within allocated blocks
    // Simplified: would track unused space in allocated frames
    internalFragmentation = Math.floor(totalFree * 0.1);

    return {
      external: externalFragmentation,
      internal: internalFragmentation,
      totalPercent:
        ((externalFragmentation + internalFragmentation) / this.state.frames.length) * 100,
    };
  }
}

export function createMemoryManager(state: MemoryState): MemoryManager {
  return new MemoryManager(state);
}
