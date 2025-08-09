# CASPA (Ollama-only AIO Agent)

Dark-mode desktop wrapper for the open-source agenticSeek project — with a simple setup wizard, Ollama-only configuration, and a pixelated ghost animation while the agent is working.

## Quick start (dev)
Prereqs: Node 18+, PNPM, Git, Docker Desktop (or Engine + Compose v2), **Ollama**.

```bash
pnpm install
pnpm dev
```

## Build installers locally (optional)
```bash
pnpm make:win   # Windows
pnpm make:mac   # macOS
pnpm make:linux # Linux
```

## Release without local builds
1) Push to GitHub
2) Create a tag (e.g., v0.1.0): `git tag v0.1.0 && git push origin v0.1.0`
3) Download installers from the GitHub Release created by CI

## Notes
- agenticSeek is GPL-3.0 — this wrapper remains GPL-3.0.
- Default ports: SearxNG 8080, Ollama 11434.