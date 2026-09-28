import { ProviderConfig, ProviderHealth, Task } from './types.js';

export abstract class BaseProvider {
  constructor(protected config: ProviderConfig) {}

  get id(): string {
    return this.config.id;
  }

  get priority(): number {
    return this.config.priority;
  }

  abstract execute(task: Task): Promise<any>;
  abstract checkHealth(): Promise<Partial<ProviderHealth>>;
}

export class LLMProvider extends BaseProvider {
  async execute(task: Task): Promise<any> {
    console.log(`[${this.config.name}] Executing task ${task.id}...`);
    
    // Simulate API call
    const start = Date.now();
    await new Promise(resolve => setTimeout(resolve, Math.random() * 500 + 200));
    
    // Simulate occasional failure
    if (Math.random() < 0.1) {
      throw new Error(`${this.config.name} API Failure`);
    }

    return {
      result: `Processed by ${this.config.name}`,
      duration: Date.now() - start
    };
  }

  async checkHealth(): Promise<Partial<ProviderHealth>> {
    const start = Date.now();
    try {
      // Simulate health check
      await new Promise(resolve => setTimeout(resolve, 100));
      return {
        isAvailable: true,
        latency: Date.now() - start,
        errorRate: 0
      };
    } catch (error) {
      return {
        isAvailable: false,
        latency: -1,
        errorRate: 1
      };
    }
  }
}

export class ProviderRegistry {
  private providers: Map<string, BaseProvider> = new Map();

  register(provider: BaseProvider) {
    this.providers.set(provider.id, provider);
  }

  get(id: string): BaseProvider | undefined {
    return this.providers.get(id);
  }

  getAll(): BaseProvider[] {
    return Array.from(this.providers.values()).sort((a, b) => a.priority - b.priority);
  }

  getAvailable(healthyProviderIds: Set<string>): BaseProvider[] {
    return this.getAll().filter(p => healthyProviderIds.has(p.id));
  }
}
