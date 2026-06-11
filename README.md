# Agent Redundancy Mesh

A high-availability mesh system designed to ensure task continuity across multiple AI agent providers. It monitors provider health and automatically fails over to alternative providers when issues are detected.

## Features

- **Provider Health Monitoring**: Continuous monitoring of latency, error rates, and availability.
- **Automatic Failover**: Seamlessly reroutes tasks to the next best provider upon failure.
- **Configurable Retry Strategies**: Supports exponential backoff and linear retry strategies.
- **Priority-Based Routing**: Reroutes tasks based on provider priority and weight.
- **State Synchronization**: (Base implemented) Syncs task state across the mesh.
- **Event-Driven Architecture**: Emit and listen to mesh events like `PROVIDER_FAILURE` and `TASK_FAILOVER`.

## Installation

```bash
bun add agent-redundancy-mesh
```

## Usage

```typescript
import { MeshNode, ProviderRegistry, LLMProvider, DEFAULT_CONFIG } from "agent-redundancy-mesh";

// 1. Setup Provider Registry
const registry = new ProviderRegistry();

registry.register(new LLMProvider({
  id: "openai",
  name: "OpenAI",
  endpoint: "https://api.openai.com",
  apiKey: process.env.OPENAI_API_KEY,
  weight: 1,
  priority: 1
}));

registry.register(new LLMProvider({
  id: "anthropic",
  name: "Anthropic",
  endpoint: "https://api.anthropic.com",
  apiKey: process.env.ANTHROPIC_API_KEY,
  weight: 1,
  priority: 2
}));

// 2. Initialize Mesh Node
const mesh = new MeshNode({
  ...DEFAULT_CONFIG,
  healthCheckInterval: 5000,
  failureThreshold: 3
}, registry);

// 3. Start Mesh
mesh.start();

// 4. Submit Tasks
const taskId = await mesh.submitTask({
  prompt: "Synthesize the current agent market trends."
});

mesh.on('task:completed', (task) => {
  console.log(`Task ${task.id} completed on ${task.providerId}`);
});

mesh.on('event', (event) => {
  if (event.type === 'PROVIDER_FAILURE') {
    console.warn(`Provider ${event.data.providerId} is down!`);
  }
});
```

## Architecture

The mesh consists of several core components:
- **MeshNode**: The main orchestrator handling task lifecycle.
- **HealthMonitor**: Background service checking provider availability.
- **FailoverManager**: Logic for selecting backup providers and calculating retry delays.
- **ProviderRegistry**: Management of all available AI providers.

## License

MIT
