import type { ReactNode } from 'react';

export function Badge({
  children,
  tone = 'indigo',
}: {
  children: ReactNode;
  tone?: 'indigo' | 'emerald' | 'amber' | 'slate';
}) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}
