import { create } from 'zustand';
import { OSSimulatorState, SchedulingAlgorithm, DiskSchedulingAlgorithm } from '@/lib/types';
import { getResourceManager, ResourceManager } from '@/lib/resourceManager';

interface SimulatorStore {
  // Resource Manager
  resourceManager: ResourceManager | null;
  initResourceManager: () => void;
  
  // State
  state: OSSimulatorState | null;
  updateState: (newState: Partial<OSSimulatorState>) => void;
  
  // Controls
  startSimulation: () => void;
  pauseSimulation: () => void;
  resetSimulation: () => void;
  setSpeed: (speed: number) => void;
  
  // Features
  setSchedulingAlgorithm: (algo: SchedulingAlgorithm) => void;
  setDiskSchedulingAlgorithm: (algo: DiskSchedulingAlgorithm) => void;
  setMemoryStrategy: (strategy: 'paging' | 'segmentation') => void;
  
  // Disk
  stepDisk: () => void;
  addDiskRequest: (track: number) => void;
}

export const useSimulator = create<SimulatorStore>((set, get) => {
  let rm: ResourceManager | null = null;

  return {
    resourceManager: null,
    state: null,

    initResourceManager: () => {
      rm = getResourceManager();
      set({ resourceManager: rm });
      
      // Subscribe to state changes - force update with new reference
      rm.subscribe((newState) => {
        // Create a shallow copy to force React to detect change
        set({ state: { ...newState } });
      });

      // Initial state
      set({ state: rm.getState() });
    },

    updateState: (newState: Partial<OSSimulatorState>) => {
      const current = get();
      if (current.resourceManager) {
        current.resourceManager.setState(newState);
      }
    },

    startSimulation: () => {
      const current = get();
      if (current.resourceManager) {
        current.resourceManager.start();
      }
    },

    pauseSimulation: () => {
      const current = get();
      if (current.resourceManager) {
        current.resourceManager.pause();
      }
    },

    resetSimulation: () => {
      const current = get();
      if (current.resourceManager) {
        current.resourceManager.reset();
      }
    },

    setSpeed: (speed: number) => {
      const current = get();
      if (current.resourceManager) {
        current.resourceManager.setSpeed(speed);
      }
    },

    setSchedulingAlgorithm: (algo: SchedulingAlgorithm) => {
      const current = get();
      if (current.resourceManager) {
        current.resourceManager.setSchedulingAlgorithm(algo);
      }
    },

    setDiskSchedulingAlgorithm: (algo: DiskSchedulingAlgorithm) => {
      const current = get();
      if (current.resourceManager) {
        current.resourceManager.setDiskSchedulingAlgorithm(algo);
      }
    },

    setMemoryStrategy: (strategy: 'paging' | 'segmentation') => {
      const current = get();
      if (current.resourceManager) {
        current.resourceManager.setMemoryStrategy(strategy);
      }
    },

    stepDisk: () => {
      const current = get();
      if (current.resourceManager) {
        current.resourceManager.stepDisk();
      }
    },

    addDiskRequest: (track: number) => {
      const current = get();
      if (current.resourceManager) {
        current.resourceManager.addDiskRequest(track, 0); // Default process ID 0
      }
    },
  };
});
