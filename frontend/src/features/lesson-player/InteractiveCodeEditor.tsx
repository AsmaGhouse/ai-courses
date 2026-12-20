import { Check, Copy, Play, RotateCcw, Terminal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

interface InteractiveCodeEditorProps {
  title: string;
  initialCode: string;
  explanation?: string;
}

function buildSandboxHtml(userCode: string, runId: string): string {
  // Strip module import/export syntax so learners can edit TSX/JSX directly in the browser sandbox
  const cleaned = userCode
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*export\s+default\s+/gm, '')
    .replace(/^\s*export\s+(?=function|const|class|type|interface)/gm, '');

  const escaped = JSON.stringify(cleaned);

  return `<!doctype html>
<html>
  <head>
    <meta charset="UTF-8" />
    <style>
      body { font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 16px; }
      button { background: #4f46e5; color: #fff; border: 0; border-radius: 8px; padding: 6px 12px; cursor: pointer; font-size: 13px; }
      button:disabled { opacity: 0.5; cursor: not-allowed; }
      input { background: #020617; color: #f8fafc; border: 1px solid #334155; border-radius: 6px; padding: 6px 10px; margin-right: 8px; }
      .error { color: #fda4af; background: rgba(244,63,94,0.12); border: 1px solid rgba(244,63,94,0.35); padding: 10px; border-radius: 8px; font-family: monospace; font-size: 12px; white-space: pre-wrap; }
    </style>
    <script crossorigin src="https://unpkg.com/react@18/umd/react.development.js"></script>
    <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  </head>
  <body>
    <div id="root"></div>
    <script>
      const RUN_ID = ${JSON.stringify(runId)};
      function send(type, text) {
        window.parent.postMessage({ source: 'novacode-sandbox', runId: RUN_ID, type, text }, '*');
      }
      const origLog = console.log;
      console.log = (...args) => {
        send('log', args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
        origLog.apply(console, args);
      };
      console.error = (...args) => {
        send('error', args.map(a => String(a)).join(' '));
      };

      const {
        useState, useEffect, useRef, useReducer, useMemo, useCallback,
        useContext, createContext, useTransition, Suspense, Fragment
      } = React;

      // Lightweight React 19 hook shims for sandbox preview
      const useActionState = (fn, init) => {
        const [state, setState] = useState(init);
        const [pending, setPending] = useState(false);
        const action = async (formData) => {
          setPending(true);
          try { setState(await fn(state, formData)); } finally { setPending(false); }
        };
        return [state, action, pending];
      };
      const useFormStatus = () => ({ pending: false });
      const useOptimistic = (val, updater) => {
        const [opt, setOpt] = useState(val);
        useEffect(() => setOpt(val), [val]);
        return [opt, (arg) => setOpt((c) => updater(c, arg))];
      };
      const use = (res) => (res && typeof res.then === 'function' ? {} : useContext(res));

      try {
        const rawCode = ${escaped};
        const match = rawCode.match(/(?:function|const)\\s+([A-Z][A-Za-z0-9_]*)/g);
        const lastComp = match ? match[match.length - 1].replace(/^(?:function|const)\\s+/, '') : null;

        const transformed = Babel.transform(rawCode, {
          presets: [['react', { runtime: 'classic' }], 'typescript'],
          filename: 'playground.tsx',
        }).code
          .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
          .replace(/^\s*export\s+/gm, '');

        const mountCode = lastComp
          ? \`\nconst __Comp = typeof \${lastComp} !== 'undefined' ? \${lastComp} : null;\nif (__Comp) {\n  const __demoProps = { name: "Learner", streak: 5, visible: true, title: "React 19", query: "", items: [{ id: "1", label: "JSX" }, { id: "2", label: "Hooks" }], likes: 12, onLike: async () => {}, onSelect: (id) => console.log("Selected:", id), onQueryChange: (v) => console.log("Query:", v), children: "Sample Banner Content" };\n  ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(__Comp, __demoProps));\n}\`
          : '';

        const fn = new Function(
          'React', 'ReactDOM', 'useState', 'useEffect', 'useRef', 'useReducer',
          'useMemo', 'useCallback', 'useContext', 'createContext', 'useTransition',
          'Suspense', 'Fragment', 'useActionState', 'useFormStatus', 'useOptimistic', 'use',
          transformed + mountCode
        );
        fn(
          React, ReactDOM, useState, useEffect, useRef, useReducer,
          useMemo, useCallback, useContext, createContext, useTransition,
          Suspense, Fragment, useActionState, useFormStatus, useOptimistic, use
        );
      } catch (err) {
        const el = document.createElement('div');
        el.className = 'error';
        el.textContent = err && err.message ? err.message : String(err);
        document.getElementById('root').appendChild(el);
        send('error', el.textContent);
      }
    </script>
  </body>
</html>`;
}

export function InteractiveCodeEditor({
  title,
  initialCode,
  explanation,
}: InteractiveCodeEditorProps) {
  const [code, setCode] = useState(initialCode);
  const [copied, setCopied] = useState(false);
  const [runId, setRunId] = useState(() => `run-${Date.now()}`);
  const [srcDoc, setSrcDoc] = useState(() => buildSandboxHtml(initialCode, `run-${Date.now()}`));
  const [logs, setLogs] = useState<Array<{ type: string; text: string }>>([]);

  useEffect(() => {
    const id = `run-${Date.now()}`;
    setCode(initialCode);
    setRunId(id);
    setLogs([]);
    setSrcDoc(buildSandboxHtml(initialCode, id));
  }, [initialCode]);

  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.data?.source === 'novacode-sandbox' && e.data?.runId === runId) {
        setLogs((prev) => [...prev, { type: e.data.type, text: e.data.text }]);
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [runId]);

  function handleRun() {
    const id = `run-${Date.now()}`;
    setRunId(id);
    setLogs([]);
    setSrcDoc(buildSandboxHtml(code, id));
  }

  function handleReset() {
    const id = `run-${Date.now()}`;
    setCode(initialCode);
    setRunId(id);
    setLogs([]);
    setSrcDoc(buildSandboxHtml(initialCode, id));
  }

  function handleCopy() {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-bold text-slate-900">Interactive Playground: {title}</h2>
          <p className="text-xs text-slate-500">
            Edit the React / TypeScript code below and click Run Code to test it live.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" className="px-3 py-1 text-xs" onClick={handleReset}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
          <Button variant="secondary" className="px-3 py-1 text-xs" onClick={handleCopy}>
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button className="px-3 py-1 text-xs" onClick={handleRun}>
            <Play className="h-3.5 w-3.5" /> Run Code
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          aria-label={`Code editor for ${title}`}
          rows={12}
          className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-indigo-200 focus:border-indigo-500 focus:outline-none"
        />

        <div className="flex flex-col gap-2">
          <div className="flex-1 overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
            <div className="border-b border-slate-800 bg-slate-950/80 px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Live Preview
            </div>
            <iframe
              key={runId}
              srcDoc={srcDoc}
              sandbox="allow-scripts"
              title={`Live preview for ${title}`}
              className="h-48 w-full border-0 bg-slate-900"
            />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-2.5">
            <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              <Terminal className="h-3 w-3" /> Console
            </div>
            {logs.length === 0 ? (
              <p className="font-mono text-[11px] text-slate-500">
                Use console.log(...) to inspect values here.
              </p>
            ) : (
              <div className="max-h-20 space-y-0.5 overflow-y-auto font-mono text-[11px]">
                {logs.map((l, i) => (
                  <div key={i} className={l.type === 'error' ? 'text-rose-400' : 'text-emerald-300'}>
                    {l.text}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {explanation && <p className="text-xs text-slate-600">{explanation}</p>}
    </Card>
  );
}
