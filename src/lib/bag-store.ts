import { useSyncExternalStore } from "react";
import { EMPTY_BAG, parseBag, type BagState } from "./session-bag";

// Somente sessionStorage: nada vai para o banco e tudo some ao fechar o site.
const KEY = "serrana-sacola-v1";
let state: BagState = EMPTY_BAG;
let hydrated = false;
const listeners = new Set<() => void>();

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    state = parseBag(window.sessionStorage.getItem(KEY));
  } catch {
    state = EMPTY_BAG;
  }
}
function subscribe(listener: () => void) {
  hydrate();
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const bagApi = {
  update(change: (current: BagState) => BagState) {
    hydrate();
    state = change(state);
    try {
      window.sessionStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Sem armazenamento disponível a sacola continua valendo até recarregar a página.
    }
    listeners.forEach((l) => l());
  },
};

export function useBag(): BagState {
  return useSyncExternalStore(subscribe, () => state, () => EMPTY_BAG);
}
/** Falso no servidor e durante a hidratação, quando a sacola da visita ainda não foi lida. */
export function useBagReady(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
