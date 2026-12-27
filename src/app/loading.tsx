"use client";

import { PerspectiveDots } from "@/components/cyber-shell";
import { HeroShapes } from "@/components/hero-shapes";

export default function Loading() {
  return (
    <div className="jiroweb-loading-screen" role="status" aria-live="polite">
      <PerspectiveDots className="reactive-dots" />
      <HeroShapes />
      <div className="jiroweb-loading-center">
        <div className="brand-mark loading-brand">
          <span className="wordmark-j">j</span>
          <span>irowe</span>
          <span className="mini-b-slot">
            <b>b</b>
            <i aria-hidden="true" />
          </span>
          <small>.online</small>
        </div>
        <p className="loading-caption">যাত্রা শুরু হোক শূন্য থেকেই</p>
        <div className="loading-bar">
          <span />
        </div>
      </div>
    </div>
  );
}
