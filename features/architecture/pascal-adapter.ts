"use client";

import dynamic from "next/dynamic";
import type { ArchitectureScene } from "@/packages/architecture-engine/src";

/**
 * Single isolation boundary for the Pascal runtime.
 *
 * The workspace page imports Pascal only through this adapter: the viewer
 * (and its @pascal-app/*, three and drei dependencies) loads lazily on the
 * client, and the pure provenance check below needs none of those packages.
 * Upgrading Pascal (1.1.6, which requires three ^0.187) touches this
 * boundary and pascal-runtime-viewer, not the workspace shell. The editor
 * package's types are isolated behind pascal-editor-shim.ts (typecheck
 * only; runtime bundling uses the real package).
 * No Pascal hosted service and no non-MIT Pascal assets are used.
 */
export function isCadPascalScene(scene: ArchitectureScene | null | undefined) {
  const source = scene?.metadata?.source;
  // cad-pascal-*: DWG/DXF path. pdf-pascal-*: human-confirmed PDF
  // elements materialized through the same Floor Graph gate; both must
  // carry cadGeometryReady from that gate, nothing else renders.
  return typeof source === "string" && (source.startsWith("cad-pascal-") || source.startsWith("pdf-pascal-")) && scene?.metadata?.cadGeometryReady === true;
}

export const PascalRuntimeViewer = dynamic(
  () => import("./pascal-runtime-viewer").then((m) => m.PascalRuntimeViewer),
  { ssr: false },
);
