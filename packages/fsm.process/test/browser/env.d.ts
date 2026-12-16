// Vite's asset imports, as the browser tests use them: `?url` gives the file's URL.
declare module "*?url" {
  const url: string;
  export default url;
}

// Vite's glob imports, as the examples' browser test reads the example library's files as text.
interface ImportMeta {
  glob(
    pattern: string | string[],
    options: { query: "?raw"; import: "default"; eager: true },
  ): Record<string, string>;
}
