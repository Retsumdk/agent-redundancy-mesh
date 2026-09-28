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

Not published to the npm registry yet, so install it straight from GitHub. The `prepare` script
builds `dist/` during install, so the import below works as written:

```bash
npm install github:Retsumdk/agent-redundancy-mesh
```

With Bun, the same install needs one extra step: Bun blocks a dependency's lifecycle scripts by
default, so the `prepare` build does not run and the package resolves to source it cannot import.
Trust the package to run that one script, then import it as usual:

```bash
bun add github:Retsumdk/agent-redundancy-mesh
bun pm trust agent-redundancy-mesh   # runs the blocked `prepare` (tsc) -> dist/
```

To work on the package itself, clone it and run the quickstart:

```bash
git clone https://github.com/Retsumdk/agent-redundancy-mesh
cd agent-redundancy-mesh && bun install && bun run build && bun test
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
