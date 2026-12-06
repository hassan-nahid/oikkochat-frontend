import { useEffect, useState } from 'react';
import { isLiteModeActive, PERF_MODE_EVENT } from '../lib/performanceMode';

export function useLiteMode(): boolean {
  const [lite, setLite] = useState<boolean>(() => isLiteModeActive());

  useEffect(() => {
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<boolean>).detail;
      setLite(typeof detail === 'boolean' ? detail : isLiteModeActive());
    };
    window.addEventListener(PERF_MODE_EVENT, onChange);
    return () => window.removeEventListener(PERF_MODE_EVENT, onChange);
  }, []);

  return lite;
}
