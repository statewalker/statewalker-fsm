// PROTOTYPE the process packages the explorer can open, picked by the page's `?process=` query
// (the browser-only page reads it directly; the browser-server page forwards it on its socket).
import type { ProcessPackage } from "@/core/engine/types";
import { productReport } from "./product-report";

export const PACKAGES: Record<string, ProcessPackage> = { "product-report": productReport };

/** The package a query string names (`?process=product-report`); the product report by default. */
export const packageFor = (search = "") => PACKAGES[new URLSearchParams(search).get("process") ?? ""] ?? productReport;
