import { createContext, useContext } from 'react';

// First visit → the cinematic opening sequence plays before the site.
// Returning visitors (stored flag) land straight on the Hero.
const KEY = 'tb-opening-seen';
export const shouldPlayOpening = () => {
  try {
    return typeof window !== 'undefined' && !localStorage.getItem(KEY);
  } catch {
    return true;
  }
};
export const markOpeningSeen = () => {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    /* storage unavailable — fine */
  }
};

// `true` once the opening sequence (if any) has finished; the Hero waits for it
// so its entrance animation plays in view rather than underneath the overlay.
export const IntroContext = createContext(true);
export const useIntroDone = () => useContext(IntroContext);

// Kept for components that still offset entrance timing.
export const INTRO_DELAY = 0;
