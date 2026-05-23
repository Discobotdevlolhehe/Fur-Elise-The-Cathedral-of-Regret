"use client";

import { useEffect, useState } from "react";
import { initMemoryArchive, type DecayManifest } from "@/lib/memory/archive";

export function useMemoryArchive(): DecayManifest | null {
  const [manifest, setManifest] = useState<DecayManifest | null>(null);

  useEffect(() => {
    // Init on client only
    const m = initMemoryArchive();
    setManifest(m);
  }, []);

  return manifest;
}
