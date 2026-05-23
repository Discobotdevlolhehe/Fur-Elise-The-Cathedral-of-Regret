"use client";

import { useEffect, useState } from "react";

/**
 * Returns true only after the component has mounted on the client.
 * Use this to prevent SSR / hydration mismatches for any component
 * that depends on Math.random(), Date.now(), window, etc.
 */
export function useIsClient(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  return mounted;
}
