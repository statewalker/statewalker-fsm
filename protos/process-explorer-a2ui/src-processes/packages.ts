// PROTOTYPE the process packages the explorer can launch, by key; the first is the default. The
// page's `?process=` query names the one loaded first (the browser-only page reads it directly; the
// browser-server page forwards it on its socket); the toolbar's Process select switches.
import type { ProcessPackage } from "@/core/engine/types";
import { productReport } from "./product-report";

export const PACKAGES: Record<string, ProcessPackage> = { "product-report": productReport };
