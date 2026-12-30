"use client";

import { useEffect, useRef, type RefObject } from "react";
import { mountYuna } from "./yunaEngine";

type Props = {
  /** Region that reacts to the mouse. Defaults to the whole window. */
  boundaryRef?: RefObject<HTMLElement | null>;
  className?: string;
};

export default function YunaSignature({ boundaryRef, className = "" }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hostRef.current) return;
    return mountYuna(hostRef.current, boundaryRef?.current ?? null);
  }, [boundaryRef]);

  // The min height reserves space before mount, so the dashboard doesn't jump.
  return <div ref={hostRef} className={`pointer-events-none min-h-[100px] w-full sm:min-h-[134px] ${className}`} />;
}
