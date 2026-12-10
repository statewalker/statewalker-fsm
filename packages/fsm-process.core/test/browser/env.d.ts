// Vite's asset imports, as the browser tests use them: `?url` gives the file's URL.
declare module "*?url" {
  const url: string;
  export default url;
}
