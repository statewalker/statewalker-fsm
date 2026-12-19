// OPFS helpers of the browser tests.
/** A new, empty directory at `path` (slash-separated) under the OPFS root. */
export async function freshDir(path: string): Promise<FileSystemDirectoryHandle> {
  const names = path
    .split("/")
    .filter(Boolean)
    .map((n) => n.replace(/[^\w.-]+/g, "_"));
  let dir = await navigator.storage.getDirectory();
  const last = names.pop() as string;
  for (const name of names) dir = await dir.getDirectoryHandle(name, { create: true });
  await dir.removeEntry(last, { recursive: true }).catch(() => {});
  return dir.getDirectoryHandle(last, { create: true });
}
