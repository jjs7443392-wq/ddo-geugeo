"use client";

import { useLinkStatus } from "next/link";

/** 누른 줄이 열리는 데 오래 걸리면 그 줄에만 알린다 */
export function Going() {
  const { pending } = useLinkStatus();
  return <small className="going" data-on={pending || undefined} aria-live="polite">{pending ? "여는 중" : ""}</small>;
}
