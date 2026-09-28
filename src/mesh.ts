import { EventEmitter } from 'events';
import { MeshConfig, Task, TaskStatus, MeshEvent } from './types.js';
import { ProviderRegistry } from './provider.js';
import { HealthMonitor } from './monitor.js';
import { FailoverManager } from './failover.js';

export class MeshNode extends EventEmitter {
  private tasks: Map<string, Task> = new Map();
  private monitor: HealthMonitor;
  private failover: FailoverManager;
  private syncTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private config: MeshConfig,
    private registry: ProviderRegistry
  ) {
    super();
    this.monitor = new HealthMonitor(this.registry, this.config);
    this.failover = new FailoverManager(this.registry, this.config);

    this.setupEvents();
  }

  private setupEvents() {
    this.monitor.on('PROVIDER_DOWN', (id) => {
      this.emitEvent('PROVIDER_FAILURE', { providerId: id });
      this.handleProviderFailure(id);
    });

    this.monitor.on('HEALTH_UPDATE', (health) => {
      this.emit('health:update', health);
    });
  }

  start() {
    this.monitor.start();
    this.syncTimer = setInterval(() => this.syncState(), this.config.syncInterval);
  }

  stop() {
    this.monitor.stop();
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
    }
  }

  async submitTask(payload: any, maxAttempts = 3): Promise<string> {
    const taskId = crypto.randomUUID();
    const healthy = this.monitor.getHealthyProviders();
    const providers = this.registry.getAvailable(healthy);

    if (providers.length === 0) {
      throw new Error('No healthy providers available');
    }

    const provider = providers[0];
    const task: Task = {
      id: taskId,
      payload,
      status: 'pending',
      providerId: provider.id,
      attempts: 0,
      maxAttempts,
      metadata: {},
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    this.tasks.set(taskId, task);
    this.runTask(taskId);
    return taskId;
  }

  private async runTask(taskId: string) {
    const task = this.tasks.get(taskId);
    if (!task) return;

    if (task.status === 'completed' || task.status === 'failed') return;

    task.status = 'running';
    task.updatedAt = Date.now();
    task.attempts++;

    const provider = this.registry.get(task.providerId);
    if (!provider) {
      this.handleTaskFailure(taskId, new Error(`Provider ${task.providerId} not found`));
      return;
    }

    try {
      const result = await provider.execute(task);
      task.status = 'completed';
      task.metadata.result = result;
      task.updatedAt = Date.now();
      this.emit('task:completed', task);
    } catch (error) {
      this.handleTaskFailure(taskId, error as Error);
    }
  }

  private handleTaskFailure(taskId: string, error: Error) {
    const task = this.tasks.get(taskId);
    if (!task) return;

    console.error(`Task ${taskId} failed on provider ${task.providerId}: ${error.message}`);

    if (this.failover.shouldRetry(task)) {
      const healthy = this.monitor.getHealthyProviders();
      const nextProvider = this.failover.getNextProvider(task.providerId, healthy);

      if (nextProvider) {
        task.providerId = nextProvider.id;
        task.status = 'retrying';
        const delay = this.failover.calculateRetryDelay(task.attempts);
        
        this.emitEvent('TASK_FAILOVER', { taskId, from: task.providerId, to: nextProvider.id });
        
        setTimeout(() => this.runTask(taskId), delay);
      } else {
        task.status = 'failed';
        task.metadata.error = error.message;
        this.emit('task:failed', task);
      }
    } else {
      task.status = 'failed';
      task.metadata.error = error.message;
      this.emit('task:failed', task);
    }

    task.updatedAt = Date.now();
  }

  private handleProviderFailure(providerId: string) {
    // Re-route all running tasks on this provider
    for (const task of this.tasks.values()) {
      if (task.providerId === providerId && (task.status === 'running' || task.status === 'pending')) {
        this.handleTaskFailure(task.id, new Error('Provider went down'));
      }
    }
  }

  private syncState() {
    this.emitEvent('STATE_SYNC', { node: this.config.nodeId, taskCount: this.tasks.size });
  }

  private emitEvent(type: MeshEvent['type'], data: any) {
    const event: MeshEvent = {
      type,
      timestamp: Date.now(),
      data
    };
    this.emit('event', event);
  }

  getTask(taskId: string): Task | undefined {
    return this.tasks.get(taskId);
  }

  getAllTasks(): Task[] {
    return Array.from(this.tasks.values());
  }
}
