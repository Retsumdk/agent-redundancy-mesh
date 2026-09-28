import { MeshConfig } from './types.js';

export const DEFAULT_CONFIG: MeshConfig = {
  nodeId: 'node-' + Math.random().toString(36).substring(2, 9),
  healthCheckInterval: 5000,
  failureThreshold: 3,
  retryStrategy: 'exponential',
  syncInterval: 10000
};

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`;
}

export async function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
