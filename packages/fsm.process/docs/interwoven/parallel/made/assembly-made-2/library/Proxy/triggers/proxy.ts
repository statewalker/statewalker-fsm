import * as c from "../lib/conditions.ts";

export const Free = c.oldest(["left", c.memberLeft], ["given", c.proxyOffered], ["noted", c.otherProxyMatter]);
export const Judging = c.oldest(["accepted", c.proxyAccepted], ["refused", c.proxyRefused], ["oldStands", c.proxyRefusedOldStands]);
export const Standing = c.oldest(
  ["left", c.memberLeft],
  ["given", c.proxyOffered],
  ["takenBack", c.proxyTakenBack],
  ["holderGone", c.holderGone],
  ["noted", c.otherProxyMatter],
);
export const Releasing = c.oldest(["released", c.written("proxies", "member")]);
export const Voiding = c.oldest(["released", c.written("proxies", "member")]);
