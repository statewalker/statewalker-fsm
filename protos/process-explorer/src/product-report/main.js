// PROTOTYPE page entry: the generic explorer, loaded with the product-report package.
import { mountExplorer } from "../explorer/app.js";
import { productReport } from "./index.js";
import { reportEditorHost } from "./report-editor.jsx";

// Hosts are browser-only (React); the package itself stays loadable in Node for headless runs.
mountExplorer({ ...productReport, hosts: { reportEditor: reportEditorHost } });
