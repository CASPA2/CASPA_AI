import React, { useEffect, useMemo, useState } from 'react';

declare global {
  interface Window {
    electron?: any;
  }
}

function GhostAnim({ size = 48, fps = 3 }: { size?: number; fps?: number }) {
  const [i, setI] = useState(0);
  const framesMap = (import.meta as any).glob('./assets/ghost/*.png', { eager: true, as: 'url' }) as Record<string, string>;
  const frames = useMemo(
    () => Object.keys(framesMap).sort().filter(k => /frame\d+\.png$/.test(k)).map(k => framesMap[k]),
    []
  );
  useEffect(() => {
    if (!frames.length) return;
    const interval = Math.max(150, Math.min(600, Math.round(1000 / fps)));
    const id = setInterval(() => setI(v => (v + 1) % frames.length), interval);
    return () => clearInterval(id);
  }, [frames, fps]);
  if (!frames.length) return null;
  return <img src={frames[i]} alt="CASPA working" width={size} height={size} style={{ imageRendering: 'pixelated' }} />;
}

export default function App() {
  const [step, setStep] = useState<'welcome'|'wizard'|'running'|'done'>('welcome');
  const [log, setLog] = useState('');
  const [workDir, setWorkDir] = useState('');
  const [model, setModel] = useState('llama3.1:8b');
  const [ports, setPorts] = useState({ searx: 8080, ollama: 11434 });

  useEffect(() => { window.electron?.receive('log', (l: string) => setLog((p: string) => p + l)); }, []);

  const pickDir = async () => {
    const dir = await window.electron?.invoke('choose-workdir');
    if (dir) setWorkDir(dir);
  };

  const save = async () => {
    await window.electron?.invoke('save-config', { workDir, model, ports });
    setStep('running');
    await window.electron?.invoke('start');
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#0b1220', color: '#e5e7eb', padding: '2rem' }}>
      <header className="flex items-center justify-between" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <img src="./assets/ghost/logo.png" alt="CASPA" width="32" height="32" />
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>CASPA</h1>
        </div>
        <button onClick={() => window.electron?.invoke('open-ui')} style={{ padding: '0.5rem 1rem', borderRadius: '1rem', background: '#374151', color: 'white' }}>Open Web UI</button>
      </header>

      {step === 'welcome' && (
        <div style={{ display: 'grid', gap: '1rem', marginTop: '1rem' }}>
          <p>Welcome to CASPA — your dark-mode, Ollama-powered AI agent. This wizard will:</p>
          <ul style={{ marginLeft: '1.25rem' }}>
            <li>Generate configuration files</li>
            <li>Start bundled services</li>
            <li>Open the CASPA UI at <code>localhost:3000</code></li>
          </ul>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button onClick={() => setStep('wizard')} style={{ padding: '0.5rem 1rem', borderRadius: '1rem', background: '#2563eb', color: 'white' }}>Start setup</button>
          </div>
        </div>
      )}

      {step === 'wizard' && (
        <div style={{ display: 'grid', gap: '0.75rem', marginTop: '1rem' }}>
          <label style={{ display: 'grid', gap: '0.25rem' }}>
            <span style={{ fontSize: '0.875rem' }}>Work directory</span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input value={workDir} onChange={(e)=>setWorkDir((e.target as HTMLInputElement).value)} placeholder="Choose a folder"
                style={{ background: '#111827', color: 'white', border: '1px solid #1f2937', borderRadius: '0.5rem', padding: '0.5rem', flex: 1 }} />
              <button onClick={pickDir} style={{ padding: '0.5rem 0.75rem', borderRadius: '0.5rem', background: '#374151', color: 'white' }}>Browse</button>
            </div>
          </label>

          <label style={{ display: 'grid', gap: '0.25rem' }}>
            <span style={{ fontSize: '0.875rem' }}>Model (Ollama)</span>
            <input value={model} onChange={(e)=>setModel((e.target as HTMLInputElement).value)} placeholder="llama3.1:8b, deepseek-r1:14b, qwen2.5:7b"
              style={{ background: '#111827', color: 'white', border: '1px solid #1f2937', borderRadius: '0.5rem', padding: '0.5rem' }} />
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <label style={{ display: 'grid', gap: '0.25rem' }}>
              <span style={{ fontSize: '0.875rem' }}>SearxNG</span>
              <input value={ports.searx} onChange={(e)=>setPorts({ ...ports, searx: Number((e.target as HTMLInputElement).value) })}
                style={{ background: '#111827', color: 'white', border: '1px solid #1f2937', borderRadius: '0.5rem', padding: '0.5rem' }} />
            </label>
            <label style={{ display: 'grid', gap: '0.25rem' }}>
              <span style={{ fontSize: '0.875rem' }}>Ollama</span>
              <input value={ports.ollama} onChange={(e)=>setPorts({ ...ports, ollama: Number((e.target as HTMLInputElement).value) })}
                style={{ background: '#111827', color: 'white', border: '1px solid #1f2937', borderRadius: '0.5rem', padding: '0.5rem' }} />
            </label>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button onClick={save} style={{ padding: '0.5rem 1rem', borderRadius: '1rem', background: '#2563eb', color: 'white' }}>Save & Start</button>
            <button onClick={()=>setStep('welcome')} style={{ padding: '0.5rem 1rem', borderRadius: '1rem', background: '#374151', color: 'white' }}>Back</button>
          </div>
        </div>
      )}

      {step === 'running' && (
        <div style={{ display: 'grid', gap: '0.75rem', marginTop: '1rem', position: 'relative' }}>
          <p>Starting services… First run may download Docker images and pull your Ollama model. Logs will appear below.</p>
          <pre style={{ background: '#111827', color: '#e5e7eb', border: '1px solid #1f2937', borderRadius: '0.5rem', padding: '0.75rem', height: '16rem', overflow: 'auto', whiteSpace: 'pre-wrap' }}>{log}</pre>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button onClick={() => window.electron?.invoke('open-ui')} style={{ padding: '0.5rem 1rem', borderRadius: '1rem', background: '#2563eb', color: 'white' }}>Open Web UI</button>
          </div>
          <div style={{ position: 'absolute', right: '1rem', bottom: '1rem', display: 'flex', alignItems: 'flex-end', gap: '0.5rem' }}>
            <GhostAnim />
            <span style={{ color: '#d1d5db', fontSize: '0.875rem' }}>CASPA is thinking…</span>
          </div>
        </div>
      )}
    </div>
  );
}