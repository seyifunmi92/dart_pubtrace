"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CountUp } from "@/components/motion/CountUp";

export function StatCard({
  label,
  value,
  numericValue,
  hint,
  accent = false,
}: {
  label: string;
  value: string;
  /** When provided, animates a count-up from 0 instead of rendering `value` statically. */
  numericValue?: number;
  hint: string;
  accent?: boolean;
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      className="rounded-xl border p-4 backdrop-blur-md sm:p-5"
      style={{
        borderColor: accent
          ? "var(--accent)"
          : "color-mix(in srgb, var(--border) 70%, transparent)",
        background: "color-mix(in srgb, var(--surface-raised) 75%, transparent)",
      }}
      whileHover={shouldReduceMotion ? undefined : { y: -3 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
    >
      <div className="flex items-center gap-1.5">
        <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
          {label}
        </span>
        <span
          title={hint}
          aria-label={hint}
          tabIndex={0}
          className="flex h-4 w-4 cursor-help items-center justify-center rounded-full text-[10px] leading-none"
          style={{ color: "var(--text-secondary)", border: "1px solid var(--border)" }}
        >
          i
        </span>
      </div>
      <div
        className="font-display mt-2 text-2xl font-semibold tracking-tight sm:text-3xl"
        style={{ color: accent ? "var(--accent)" : "var(--text-primary)" }}
      >
        {numericValue !== undefined ? <CountUp value={numericValue} /> : value}
      </div>
    </motion.div>
  );
}
