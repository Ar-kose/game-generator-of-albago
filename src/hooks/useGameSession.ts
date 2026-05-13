'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import type { AlbaGoGamePackage, ChatMessage, Checklist } from '@/lib/types';
import { validatePackage } from '@/lib/validator';
import { createSimState, tickSimulation, type SimState } from '@/lib/game-simulator';
import type { MotionResult } from '@/lib/motion-classifier';

const STORAGE_KEY = 'albago-session';

interface StoredSession {
  messages: ChatMessage[];
  currentPackage: AlbaGoGamePackage | null;
  msgIdCounter: number;
}

function loadSession(): StoredSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return {
      messages: data.messages || [],
      currentPackage: data.currentPackage || null,
      msgIdCounter: data.msgIdCounter || 0,
    };
  } catch {
    return null;
  }
}

function saveSession(messages: ChatMessage[], pkg: AlbaGoGamePackage | null, counter: number) {
  if (typeof window === 'undefined') return;
  try {
    // Only persist last 50 messages to avoid storage bloat
    const trimmed = messages.slice(-50);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      messages: trimmed,
      currentPackage: pkg,
      msgIdCounter: counter,
    }));
  } catch {
    // localStorage full or unavailable
  }
}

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
  loadPackageFromJSON: (jsonStr: string) => { success: boolean; error?: string };
  clearSession: () => void;
  hasSavedSession: boolean;
}

let msgId = 0;

export function useGameSession(): UseGameSessionReturn {
  // Always start empty for SSR — load from localStorage after hydration
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentPackage, setCurrentPackage] = useState<AlbaGoGamePackage | null>(null);
  const [checklist, setChecklist] = useState<Checklist>([]);
  const [hydrated, setHydrated] = useState(false);
  const [simState, setSimState] = useState<SimState>(createSimState());
  const [testActive, setTestActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pkgRef = useRef<AlbaGoGamePackage | null>(null);
  const simStateRef = useRef<SimState>(simState);

  // Hydrate from localStorage after mount (client-only, avoids SSR mismatch)
  useEffect(() => {
    const saved = loadSession();
    if (saved) {
      msgId = saved.msgIdCounter;
      setMessages(saved.messages);
      if (saved.currentPackage) {
        setCurrentPackage(saved.currentPackage);
        pkgRef.current = saved.currentPackage;
        setChecklist(validatePackage(saved.currentPackage).checklist);
      }
    }
    setHydrated(true);
  }, []);

  // Auto-save to localStorage on changes (only after hydration)
  useEffect(() => {
    if (hydrated) {
      saveSession(messages, currentPackage, msgId);
    }
  }, [messages, currentPackage, hydrated]);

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
      // Send current package context if exists (for refinement without explicit feedback)
      const body: any = { prompt };
      if (currentPackage) {
        body.contextPackage = currentPackage;
      }

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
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
  }, [currentPackage]);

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

  const loadPackageFromJSON = useCallback((jsonStr: string): { success: boolean; error?: string } => {
    try {
      const pkg = JSON.parse(jsonStr);

      if (!pkg.packageType || pkg.packageType !== 'ALBAGO_GAME_PACKAGE') {
        return { success: false, error: 'Bu geçerli bir AlbaGo oyun paketi değil (packageType uyuşmuyor).' };
      }
      if (!pkg.schemaVersion) {
        return { success: false, error: 'schemaVersion eksik.' };
      }

      const { valid, checklist: cl, errors } = validatePackage(pkg);

      setCurrentPackage(pkg);
      pkgRef.current = pkg;
      setChecklist(cl);

      const template = pkg.game?.template || '?';
      addMessage('agent',
        `📂 **${pkg.game?.title || 'Paket'}** dosyadan yüklendi!\n\n` +
        `Template: **${template}**\n` +
        `Validasyon: ${cl.filter(c => c.passed).length}/${cl.length} geçti.\n` +
        (errors.length > 0 ? `\nUyarılar:\n${errors.map(e => `- ${e}`).join('\n')}` : '') +
        `\n\nDüzeltme yapmak için sohbetten talimat yazabilirsin.`,
        valid ? pkg : undefined
      );

      return { success: true };
    } catch (e: any) {
      return { success: false, error: `JSON parse hatası: ${e.message}` };
    }
  }, []);

  const clearSession = useCallback(() => {
    setMessages([]);
    setCurrentPackage(null);
    setChecklist([]);
    pkgRef.current = null;
    msgId = 0;
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
    addMessage('agent', '🗑️ Oturum temizlendi. Yeni bir oyun oluşturmaya başlayabilirsin.');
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
    loadPackageFromJSON,
    clearSession,
    hasSavedSession: hydrated && messages.length > 0,
  };
}
