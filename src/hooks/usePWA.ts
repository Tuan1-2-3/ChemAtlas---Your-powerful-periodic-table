import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let cachedPrompt: BeforeInstallPromptEvent | null = null;
let cachedInstalled = false;
const listeners = new Set<() => void>();
let initialized = false;

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

function initPWAListeners() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  cachedInstalled =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    cachedPrompt = e as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    cachedInstalled = true;
    cachedPrompt = null;
    notify();
  });
}

export function usePWAInstall() {
  initPWAListeners();

  const [, forceUpdate] = useState(0);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const listener = () => forceUpdate((n) => n + 1);
    listeners.add(listener);

    const userAgent = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));

    return () => {
      listeners.delete(listener);
    };
  }, []);

  const install = async () => {
    if (!cachedPrompt) return false;
    await cachedPrompt.prompt();
    const { outcome } = await cachedPrompt.userChoice;
    if (outcome === 'accepted') {
      cachedInstalled = true;
      cachedPrompt = null;
      notify();
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!cachedPrompt,
    isInstalled: cachedInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
