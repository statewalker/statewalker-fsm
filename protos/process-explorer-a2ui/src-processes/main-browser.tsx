// PROTOTYPE browser-only page: the process packages in the explorer, core and view in one page. The
// `?process=` query picks the one loaded first (src-processes/packages.ts); the toolbar switches.
import { startBrowserExplorer } from "@/app/browser-explorer";
import { PACKAGES } from "./packages";

startBrowserExplorer(PACKAGES, new URLSearchParams(location.search).get("process") ?? undefined);
