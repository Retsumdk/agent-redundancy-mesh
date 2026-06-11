export type TaskStatus = 'pending' | 'running' | 'completed' | 'failed' | 'retrying';

export interface Task {
  id: string;
  payload: any;
  status: TaskStatus;
  providerId: string;
  attempts: number;
  maxAttempts: number;
  metadata: Record<string, any>;
  createdAt: number;
  updatedAt: number;
}

export interface ProviderConfig {
  id: string;
  name: string;
  endpoint: string;
  apiKey: string;
  weight: number;
  priority: number;
}

export interface ProviderHealth {
  providerId: string;
  isAvailable: boolean;
  latency: number;
  lastCheck: number;
  errorRate: number;
  consecutiveFailures: number;
}

export interface MeshConfig {
  nodeId: string;
  healthCheckInterval: number;
  failureThreshold: number;
  retryStrategy: 'exponential' | 'linear';
  syncInterval: number;
}

export interface MeshEvent {
  type: 'PROVIDER_FAILURE' | 'TASK_FAILOVER' | 'HEALTH_UPDATE' | 'STATE_SYNC';
  timestamp: number;
  data: any;
}
