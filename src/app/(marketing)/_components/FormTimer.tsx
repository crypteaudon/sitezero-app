"use client";

import { useEffect, useRef } from "react";

/** Hidden field that records when the form appeared, for spam checks (bots submit instantly). */
export function FormTimer({ name = "_t" }: { name?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current && !ref.current.value) ref.current.value = String(Date.now());
  }, []);
  return <input ref={ref} type="hidden" name={name} defaultValue="" />;
}
