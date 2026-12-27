"use client";

import dynamic from "next/dynamic";
import type { ArchitectureScene } from "@/packages/architecture-engine/src";

/**
 * Single isolation boundary for the Pascal runtime.
 *
 * The workspace page imports Pascal only through this adapter: the viewer
 * (and its @pascal-app/*, three and drei dependencies) loads lazily on the
 * client, and the pure provenance check below needs none of those packages.
 * Upgrading Pascal (next step: 1.1.6, which requires three ^0.187) should
 * touch this boundary and pascal-runtime-viewer, not the workspace shell.
 * No Pascal hosted service and no non-MIT Pascal assets are used.
 */
export function isCadPascalScene(scene: ArchitectureScene | null | undefined) {
  const source = scene?.metadata?.source;
  return typeof source === "string" && source.startsWith("cad-pascal-") && scene?.metadata?.cadGeometryReady === true;
}

export const PascalRuntimeViewer = dynamic(
  () => import("./pascal-runtime-viewer").then((m) => m.PascalRuntimeViewer),
  { ssr: false },
);
