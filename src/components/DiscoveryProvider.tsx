import { createContext, useContext, useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { useLocation, useRouter } from "@tanstack/react-router";

const DiscoveryContext = createContext<{ seed: number | null; canReturn: () => boolean }>({ seed: null, canReturn: () => false });

let browserSeed: number | null = null;
const subscribeToSeed = () => () => {};
const getServerSeed = () => null;
function getBrowserSeed() {
  if (browserSeed === null) {
    browserSeed = window.crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
  }
  return browserSeed;
}

export function DiscoveryProvider({ children }: { children: ReactNode }) {
  // O servidor e a hidratação usam null; o sorteio nasce só no navegador e fica estável no documento.
  const seed = useSyncExternalStore(subscribeToSeed, getBrowserSeed, getServerSeed);
  const router = useRouter();
  const location = useLocation();
  const visited = useRef(new Set<number>());
  useEffect(() => {
    const index = router.history.location.state.__TSR_index;
    if (typeof index === "number") visited.current.add(index);
  }, [location.href, router]);
  const canReturn = () => {
    const index = router.history.location.state.__TSR_index;
    return typeof index === "number" && visited.current.has(index - 1);
  };
  return <DiscoveryContext.Provider value={{ seed, canReturn }}>{children}</DiscoveryContext.Provider>;
}

export function useDiscovery() { return useContext(DiscoveryContext); }