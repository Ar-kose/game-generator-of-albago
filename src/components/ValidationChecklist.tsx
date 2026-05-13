'use client';

import type { Checklist } from '@/lib/types';

interface ValidationChecklistProps {
  checklist: Checklist;
}

export default function ValidationChecklist({ checklist }: ValidationChecklistProps) {
  const passed = checklist.filter(c => c.passed).length;
  const total = checklist.length;
  const allPassed = passed === total;

  return (
    <div className="p-3">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider">Validasyon</h3>
        <span className={`text-xs font-bold px-2 py-0.5 rounded ${
          allPassed ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {passed}/{total}
        </span>
      </div>
      <div className="space-y-1 max-h-64 overflow-y-auto">
        {checklist.map((item) => (
          <div
            key={item.key}
            className={`flex items-center gap-2 text-xs p-1.5 rounded ${
              item.passed ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'
            }`}
          >
            <span className="flex-shrink-0">{item.passed ? '✓' : '✗'}</span>
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
