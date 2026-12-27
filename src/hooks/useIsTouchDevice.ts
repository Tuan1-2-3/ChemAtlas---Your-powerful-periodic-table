import { useEffect, useState } from 'react';
import { isTouchPrimaryDevice } from '../utils/platform';

const POINTER_QUERIES = [
  '(hover: none)',
  '(pointer: coarse)',
  '(hover: hover)',
  '(pointer: fine)',
] as const;

export function useIsTouchDevice(): boolean {
  const [isTouch, setIsTouch] = useState<boolean>(() => isTouchPrimaryDevice());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsTouch(isTouchPrimaryDevice());

    if (typeof window.matchMedia !== 'function') return;
    const mqs = POINTER_QUERIES.map((q) => window.matchMedia(q));
    const handleChange = () => setIsTouch(isTouchPrimaryDevice());

    mqs.forEach((mq) => {
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', handleChange);
      } else if (typeof mq.addListener === 'function') {
        mq.addListener(handleChange);
      }
    });

    return () => {
      mqs.forEach((mq) => {
        if (typeof mq.removeEventListener === 'function') {
          mq.removeEventListener('change', handleChange);
        } else if (typeof mq.removeListener === 'function') {
          mq.removeListener(handleChange);
        }
      });
    };
  }, []);

  return isTouch;
}
