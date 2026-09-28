# Changelog

## 1.0.1

- Make the package installable and importable from GitHub. Added `main`, `types` and `exports`
  pointing at `dist/`, and a `prepare` script so npm builds `dist/` for a git install.
- Compile with `declaration: true` so consumers get type definitions.
- Added `.js` extensions to relative imports so the emitted ESM resolves under Node.
- Replaced the `Timer` annotation in `MeshNode` and `HealthMonitor` with
  `ReturnType<typeof setInterval>`, which `tsc` accepts without the DOM lib and which was the
  remaining `bun run build` failure.
- README: the installation section documented `bun add agent-redundancy-mesh`, a package that is
  not on the registry. It now documents the GitHub install and a clone-and-run quickstart.

## 1.0.0

- Initial release: provider registry, health monitor, failover manager and mesh node.
