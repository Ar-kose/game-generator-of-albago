'use client';

import type { AlbaGoGamePackage, Checklist } from '@/lib/types';
import ValidationChecklist from './ValidationChecklist';

interface PackagePanelProps {
  pkg: AlbaGoGamePackage | null;
  checklist: Checklist;
  onDownload: () => void;
  validationPassed: boolean;
}

export default function PackagePanel({ pkg, checklist, onDownload, validationPassed }: PackagePanelProps) {
  if (!pkg) {
    return (
      <div className="flex flex-col h-full bg-gray-900">
        <div className="p-3 bg-gray-800 border-b border-gray-700">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">Paket</h2>
        </div>
        <div className="flex-1 flex items-center justify-center text-gray-600 text-sm">
          <p>Henüz paket üretilmedi.</p>
        </div>
      </div>
    );
  }

  const handleDownload = () => {
    const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pkg.game.slug}.albago-game.json`;
    a.click();
    URL.revokeObjectURL(url);
    onDownload();
  };

  return (
    <div className="flex flex-col h-full bg-gray-900 border-l border-gray-700">
      <div className="p-3 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider">Paket</h2>
        {pkg && (
          <span className="text-xs px-2 py-0.5 rounded bg-blue-600 text-white">
            {pkg.game.template}
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Game Info */}
        <div className="p-3 border-b border-gray-700/50">
          <h3 className="text-sm font-semibold text-white">{pkg.game.title}</h3>
          <p className="text-xs text-gray-400 mt-1">{pkg.game.description}</p>
          <div className="flex flex-wrap gap-1 mt-2">
            <span className="text-[10px] px-1.5 py-0.5 bg-gray-700 text-gray-300 rounded">
              {pkg.game.category}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 bg-gray-700 text-gray-300 rounded">
              {pkg.game.difficulty}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 bg-gray-700 text-gray-300 rounded">
              {pkg.game.durationSec}s
            </span>
            <span className="text-[10px] px-1.5 py-0.5 bg-gray-700 text-gray-300 rounded">
              {pkg.game.orientation}
            </span>
          </div>
        </div>

        {/* Validation Checklist */}
        <ValidationChecklist checklist={checklist} />

        {/* Scoring */}
        <div className="p-3 border-t border-gray-700/50">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Skorlama</h3>
          <div className="grid grid-cols-3 gap-1 text-[10px]">
            <div className="bg-gray-800 p-1.5 rounded text-center">
              <span className="text-green-400">+{pkg.scoring.baseCorrect}<br/>doğru</span>
            </div>
            <div className="bg-gray-800 p-1.5 rounded text-center">
              <span className="text-yellow-400">+{pkg.scoring.comboBonus}<br/>combo</span>
            </div>
            <div className="bg-gray-800 p-1.5 rounded text-center">
              <span className="text-red-400">{pkg.scoring.wrongPenalty}<br/>yanlış</span>
            </div>
          </div>
        </div>

        {/* Motions */}
        <div className="p-3 border-t border-gray-700/50">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Hareketler</h3>
          <div className="flex flex-wrap gap-1">
            {pkg.validation.requiredMotions.map(m => (
              <span key={m} className="text-[10px] px-1.5 py-0.5 bg-purple-900/40 text-purple-300 rounded">
                {m}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Download Button */}
      <div className="p-3 bg-gray-800 border-t border-gray-700">
        <button
          onClick={handleDownload}
          disabled={!validationPassed}
          className={`w-full py-2.5 text-sm font-bold rounded transition-colors ${
            validationPassed
              ? 'bg-green-600 hover:bg-green-500 text-white cursor-pointer'
              : 'bg-gray-600 text-gray-400 cursor-not-allowed'
          }`}
        >
          {validationPassed ? `İndir (${pkg.game.slug}.albago-game.json)` : 'Validasyon Bekleniyor'}
        </button>
      </div>
    </div>
  );
}
