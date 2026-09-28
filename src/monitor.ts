import { ProviderRegistry, BaseProvider } from './provider.js';
import { ProviderHealth, MeshConfig } from './types.js';
import { EventEmitter } from 'events';

export class HealthMonitor extends EventEmitter {
  private healthStates: Map<string, ProviderHealth> = new Map();
  private interval: ReturnType<typeof setInterval> | null = null;

  constructor(
    private registry: ProviderRegistry,
    private config: MeshConfig
  ) {
    super();
  }

  start() {
    if (this.interval) return;
    
    this.checkAll();
    this.interval = setInterval(() => this.checkAll(), this.config.healthCheckInterval);
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  private async checkAll() {
    const providers = this.registry.getAll();
    const checks = providers.map(p => this.checkProvider(p));
    await Promise.all(checks);
  }

  private async checkProvider(provider: BaseProvider) {
    const healthUpdate = await provider.checkHealth();
    const currentState = this.healthStates.get(provider.id) || this.createInitialState(provider.id);

    const newState: ProviderHealth = {
      ...currentState,
      ...healthUpdate,
      lastCheck: Date.now()
    };

    if (!healthUpdate.isAvailable) {
      newState.consecutiveFailures++;
      if (newState.consecutiveFailures >= this.config.failureThreshold && currentState.isAvailable) {
        newState.isAvailable = false;
        this.emit('PROVIDER_DOWN', provider.id);
      }
    } else {
      if (!currentState.isAvailable) {
        this.emit('PROVIDER_UP', provider.id);
      }
      newState.isAvailable = true;
      newState.consecutiveFailures = 0;
    }

    this.healthStates.set(provider.id, newState);
    this.emit('HEALTH_UPDATE', newState);
  }

  private createInitialState(providerId: string): ProviderHealth {
    return {
      providerId,
      isAvailable: true,
      latency: 0,
      lastCheck: Date.now(),
      errorRate: 0,
      consecutiveFailures: 0
    };
  }

  getHealthyProviders(): Set<string> {
    const healthy = new Set<string>();
    for (const [id, state] of this.healthStates) {
      if (state.isAvailable) {
        healthy.add(id);
      }
    }
    return healthy;
  }

  getHealth(providerId: string): ProviderHealth | undefined {
    return this.healthStates.get(providerId);
  }
}
