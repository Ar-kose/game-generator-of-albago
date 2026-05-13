'use client';

import { useState, useRef, useCallback } from 'react';
import type { AlbaGoGamePackage, ChatMessage, Checklist } from '@/lib/types';
import { validatePackage } from '@/lib/validator';
import { createSimState, tickSimulation, type SimState } from '@/lib/game-simulator';
import type { MotionResult } from '@/lib/motion-classifier';

interface UseGameSessionReturn {
  messages: ChatMessage[];
  currentPackage: AlbaGoGamePackage | null;
  checklist: Checklist;
  simState: SimState;
  testActive: boolean;
  loading: boolean;
  error: string | null;
  sendPrompt: (prompt: string) => Promise<void>;
  refinePackage: (feedback: string) => Promise<void>;
  startTest: (pkg: AlbaGoGamePackage) => void;
  stopTest: () => void;
  tickTest: (motionResult: MotionResult, deltaMs: number) => void;
}

let msgId = 0;

export function useGameSession(): UseGameSessionReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentPackage, setCurrentPackage] = useState<AlbaGoGamePackage | null>(null);
  const [checklist, setChecklist] = useState<Checklist>([]);
  const [simState, setSimState] = useState<SimState>(createSimState());
  const [testActive, setTestActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pkgRef = useRef<AlbaGoGamePackage | null>(null);
  const simStateRef = useRef<SimState>(simState);

  const addMessage = (role: 'user' | 'agent', content: string, pkg?: AlbaGoGamePackage) => {
    const msg: ChatMessage = {
      id: String(++msgId),
      role,
      content,
      timestamp: Date.now(),
      package: pkg,
    };
    setMessages(prev => [...prev, msg]);
  };

  const sendPrompt = useCallback(async (prompt: string) => {
    setLoading(true);
    setError(null);
    addMessage('user', prompt);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();

      if (data.success && data.package) {
        const pkg = data.package as AlbaGoGamePackage;
        setCurrentPackage(pkg);
        pkgRef.current = pkg;

        const { checklist: cl } = validatePackage(pkg);
        setChecklist(cl);

        const templateName = pkg.game.template;
        const summary = `✅ **${pkg.game.title}** paketi üretildi!\n\nTemplate: **${templateName}**\nKategori: **${pkg.game.category}**\nSüre: **${pkg.game.durationSec}s**\nHareketler: ${pkg.validation.requiredMotions.join(', ')}\n\nValidasyon: ${cl.filter(c => c.passed).length}/${cl.length} geçti.\n\nPaketi canlı test etmek için butona tıkla.`;

        addMessage('agent', summary, pkg);
      } else {
        const errorMsg = `❌ Paket üretilemedi: ${data.error || 'Bilinmeyen hata'}`;
        const suggestion = data.suggestion ? `\n\nÖneri: ${data.suggestion}` : '';
        addMessage('agent', errorMsg + suggestion);
        setError(data.error);
      }
    } catch (err: any) {
      addMessage('agent', `❌ Bağlantı hatası: ${err.message}`);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const refinePackage = useCallback(async (feedback: string) => {
    if (!currentPackage) return;
    setLoading(true);
    setError(null);
    addMessage('user', `Düzeltme: ${feedback}`);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'refine',
          currentPackage,
          feedback,
        }),
      });
      const data = await res.json();

      if (data.success && data.package) {
        const pkg = data.package as AlbaGoGamePackage;
        setCurrentPackage(pkg);
        pkgRef.current = pkg;

        const { checklist: cl } = validatePackage(pkg);
        setChecklist(cl);

        addMessage('agent', `✅ Paket güncellendi: **${pkg.game.title}**\nValidasyon: ${cl.filter(c => c.passed).length}/${cl.length} geçti.`, pkg);
      } else {
        addMessage('agent', `❌ Düzeltme başarısız: ${data.error || 'Bilinmeyen hata'}`);
      }
    } catch (err: any) {
      addMessage('agent', `❌ Bağlantı hatası: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, [currentPackage]);

  const startTest = useCallback((pkg: AlbaGoGamePackage) => {
    setSimState(createSimState());
    simStateRef.current = createSimState();
    setTestActive(true);
    addMessage('agent', `🎥 Kamera testi başlatılıyor... Kamera izni verin ve tüm vücudunuzu kadraja alın.`);
  }, []);

  const stopTest = useCallback(() => {
    setTestActive(false);
    const state = simStateRef.current;
    const summary = state.summary || `Test sonlandı. Skor: ${state.score}`;
    addMessage('agent', `🛑 Test durduruldu.\n${summary}`);
  }, []);

  const tickTest = useCallback((motionResult: MotionResult, deltaMs: number) => {
    if (!pkgRef.current) return;
    setSimState(prev => {
      const next = tickSimulation(prev, motionResult, pkgRef.current!, deltaMs);
      simStateRef.current = next;
      return next;
    });
  }, []);

  return {
    messages,
    currentPackage,
    checklist,
    simState,
    testActive,
    loading,
    error,
    sendPrompt,
    refinePackage,
    startTest,
    stopTest,
    tickTest,
  };
}
