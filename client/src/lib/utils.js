import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** shadcn/ui class-name helper. */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/** Navigate to a section through a real anchor click so Lenis intercepts it.
 *  From a non-home route, go home first (full navigation; App scrolls to the hash after boot). */
export function navigateTo(hash) {
  if (window.location.pathname !== '/') {
    window.location.href = `/${hash}`;
    return;
  }
  const a = document.createElement('a');
  a.href = hash;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Cross-component effect events (terminal ↔ palette ↔ dock ↔ alert overlay). */
export const aegisEvent = (name, detail) =>
  window.dispatchEvent(new CustomEvent(`aegis:${name}`, { detail }));
