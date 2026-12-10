// The prototype's store: text files by path, in memory (a stand-in for the run store's files).
// `snapshot()` lets the replay mode compare everything stored before and after a re-run.
export type Store = {
  get(path: string): Promise<string | undefined>;
  put(path: string, text: string): Promise<void>;
  remove(path: string): Promise<boolean>;
  list(prefix: string): Promise<string[]>;
};

export class MemStore implements Store {
  private readonly files = new Map<string, string>();
  async get(path: string) {
    return this.files.get(path);
  }
  async put(path: string, text: string) {
    this.files.set(path, text);
  }
  async remove(path: string) {
    return this.files.delete(path);
  }
  async list(prefix: string) {
    return [...this.files.keys()].filter((p) => p.startsWith(prefix)).sort();
  }
  snapshot(): Map<string, string> {
    return new Map(this.files);
  }
}
