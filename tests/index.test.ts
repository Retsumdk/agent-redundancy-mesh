import { describe, expect, it } from "bun:test";
import * as Mesh from "../src";

describe("Module Exports", () => {
  it("should export core classes", () => {
    expect(Mesh.MeshNode).toBeDefined();
    expect(Mesh.ProviderRegistry).toBeDefined();
    expect(Mesh.LLMProvider).toBeDefined();
    expect(Mesh.HealthMonitor).toBeDefined();
  });
});
