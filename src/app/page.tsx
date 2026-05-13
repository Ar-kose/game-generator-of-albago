'use client';

import ChatPanel from '@/components/ChatPanel';
import TestPanel from '@/components/TestPanel';
import PackagePanel from '@/components/PackagePanel';
import { useGameSession } from '@/hooks/useGameSession';

export default function Home() {
  const {
    messages,
    currentPackage,
    checklist,
    simState,
    testActive,
    loading,
    sendPrompt,
    refinePackage,
    startTest,
    stopTest,
    tickTest,
    loadPackageFromJSON,
    clearSession,
    sessions,
    activeSessionId,
    switchSession,
    newSession,
    deleteSession,
    hasSavedSession,
  } = useGameSession();

  const validationPassed = checklist.length > 0 && checklist.every(c => c.passed);

  return (
    <div className="h-screen flex flex-col bg-gray-950 text-white">
      {/* Header */}
      <header className="bg-gray-900 border-b border-gray-700 px-4 py-2 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-sm font-bold text-white">AlbaGo AI Game Builder</h1>
          <p className="text-[10px] text-gray-400">Deklaratif oyun paketi üretici + canlı test</p>
        </div>
        <div className="flex items-center gap-3">
          {currentPackage && (
            <span className="text-[10px] px-2 py-0.5 rounded bg-purple-900/40 text-purple-300">
              {currentPackage.game.template}
            </span>
          )}
          <span className={`w-2 h-2 rounded-full ${loading ? 'bg-yellow-400 animate-pulse' : 'bg-green-500'}`} />
        </div>
      </header>

      {/* 3-Panel Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Chat Panel */}
        <div className="w-[350px] flex-shrink-0">
          <ChatPanel
            messages={messages}
            onSend={sendPrompt}
            onRefine={refinePackage}
            onTest={(pkg) => startTest(pkg)}
            onLoadPackage={loadPackageFromJSON}
            onClearSession={clearSession}
            loading={loading}
            hasPackage={!!currentPackage}
            hasSavedSession={hasSavedSession}
            sessions={sessions}
            activeSessionId={activeSessionId}
            onSwitchSession={switchSession}
            onNewSession={newSession}
            onDeleteSession={deleteSession}
          />
        </div>

        {/* Test Panel */}
        <div className="flex-1">
          <TestPanel
            pkg={currentPackage}
            testActive={testActive}
            simState={simState}
            onStartTest={() => {
              if (currentPackage) startTest(currentPackage);
            }}
            onStopTest={stopTest}
            onTick={tickTest}
          />
        </div>

        {/* Package Panel */}
        <div className="w-[300px] flex-shrink-0">
          <PackagePanel
            pkg={currentPackage}
            checklist={checklist}
            onDownload={() => {}}
            validationPassed={validationPassed}
          />
        </div>
      </div>
    </div>
  );
}
