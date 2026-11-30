// PROTOTYPE browser-only page: a process package in the explorer, core and view in one page. The
// `?process=` query picks it (src-processes/packages.ts); the product report by default.
import { startBrowserExplorer } from "@/app/browser-explorer";
import { packageFor } from "./packages";

startBrowserExplorer(packageFor(location.search));
