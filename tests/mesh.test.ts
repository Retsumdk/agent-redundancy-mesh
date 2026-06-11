import { describe, expect, it, mock, beforeAll, afterAll } from "bun:test";
import { MeshNode, ProviderRegistry, LLMProvider, DEFAULT_CONFIG } from "../src";

describe("Agent Redundancy Mesh", () => {
  let registry: ProviderRegistry;
  let mesh: MeshNode;

  beforeAll(async () => {
    registry = new ProviderRegistry();
    
    const providerA = new LLMProvider({
      id: "openai",
      name: "OpenAI",
      endpoint: "https://api.openai.com",
      apiKey: "sk-...",
      weight: 1,
      priority: 1
    });

    const providerB = new LLMProvider({
      id: "anthropic",
      name: "Anthropic",
      endpoint: "https://api.anthropic.com",
      apiKey: "sk-...",
      weight: 1,
      priority: 2
    });

    registry.register(providerA);
    registry.register(providerB);

    mesh = new MeshNode({
      ...DEFAULT_CONFIG,
      healthCheckInterval: 500,
      failureThreshold: 2,
      syncInterval: 1000
    }, registry);

    mesh.start();
    // Wait for first health check
    await new Promise(resolve => setTimeout(resolve, 600));
  });

  afterAll(() => {
    mesh.stop();
  });

  it("should submit and complete a task", async () => {
    const taskId = await mesh.submitTask({ input: "Hello" });
    expect(taskId).toBeDefined();

    // Wait for completion (simulated execution takes 200-700ms)
    await new Promise(resolve => setTimeout(resolve, 1500));

    const task = mesh.getTask(taskId);
    expect(task?.status).toBe("completed");
  });

  it("should handle provider failover", async () => {
    // Force a failing provider
    const failingProvider = new class extends LLMProvider {
      async execute() {
        throw new Error("Forced Failure");
      }
    }({
      id: "openai",
      name: "OpenAI",
      endpoint: "https://api.openai.com",
      apiKey: "sk-...",
      weight: 1,
      priority: 1
    });

    registry.register(failingProvider);

    const taskId = await mesh.submitTask({ input: "Forced Failover" });
    
    // Wait for failover (retry delay = 2000ms + execution = 700ms)
    await new Promise(resolve => setTimeout(resolve, 4000));

    const task = mesh.getTask(taskId);
    expect(task?.attempts).toBeGreaterThan(1);
    expect(task?.providerId).toBe("anthropic");
    expect(task?.status).toBe("completed");
  });

  it("should track health updates", (done) => {
    mesh.once("health:update", (health) => {
      expect(health.providerId).toBeDefined();
      expect(health.isAvailable).toBe(true);
      done();
    });
  });
});
