import { ProviderRegistry, BaseProvider } from './provider.js';
import { Task, MeshConfig } from './types.js';

export class FailoverManager {
  constructor(
    private registry: ProviderRegistry,
    private config: MeshConfig
  ) {}

  getNextProvider(currentProviderId: string, healthyProviderIds: Set<string>): BaseProvider | null {
    const available = this.registry.getAvailable(healthyProviderIds);
    const others = available.filter(p => p.id !== currentProviderId);
    
    if (others.length === 0) return null;

    // Sort by priority (lower number = higher priority)
    return others[0];
  }

  calculateRetryDelay(attempt: number): number {
    if (this.config.retryStrategy === 'linear') {
      return 1000 * attempt;
    }
    // Exponential backoff
    return Math.pow(2, attempt) * 1000;
  }

  shouldRetry(task: Task): boolean {
    return task.attempts < task.maxAttempts;
  }
}
