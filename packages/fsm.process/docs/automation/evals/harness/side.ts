// What the three sides have in common: a side takes an event, works until it rests, and says when it wants to wake.
import type { Json } from "../cases.ts";
import type { World } from "./world.ts";

export type Reply = { who: string; yes?: boolean; says: string };
export type Work = {
  /** Works at the present time until there is nothing to do now. */
  advance(): Promise<void>;
  /** When it wants to wake with no word from anybody. */
  wake(): number | undefined;
  reply(r: Reply): Promise<void>;
  /** The machine it runs on was restarted. */
  restart(): Promise<void>;
  /** The maker's new version is put in place while this run is under way. */
  change(made: string): Promise<void>;
  end(): string | undefined;
  close(): Promise<void>;
};
export type Costs = { usd: number; calls: number; input: number; output: number };
export type SideOptions = {
  workflow: string;
  world: World;
  /** The operations file, whose text every side gets. */
  operations: string;
  /** What the side runs: the library, the script; nothing for the agent, which gets the description. */
  made: string;
  source: string;
  dir: string;
  people: string[];
  costs: Costs;
  /** An AI answer spoilt on its way, once. */
  spoil(answer: Json): Json;
  event: Json;
  n: number;
};
export const iso = (t: number) => new Date(t).toISOString().slice(0, 16).replace("T", " ");
/** Resolves when the promise does, or when `gone` does. */
export const until = <T>(p: Promise<T>, gone: Promise<void>) => Promise.race([p, gone]);
