"use client";

import { useEffect, useRef } from "react";
import { animate, useReducedMotion } from "framer-motion";
import { formatThousands } from "@/domain/compute";

export function CountUp({ value, durationSeconds = 1 }: { value: number; durationSeconds?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node || shouldReduceMotion) return;

    const controls = animate(0, value, {
      duration: durationSeconds,
      ease: "easeOut",
      onUpdate(latest) {
        node.textContent = formatThousands(Math.round(latest));
      },
    });
    return () => controls.stop();
  }, [value, durationSeconds, shouldReduceMotion]);

  return <span ref={ref}>{formatThousands(value)}</span>;
}
