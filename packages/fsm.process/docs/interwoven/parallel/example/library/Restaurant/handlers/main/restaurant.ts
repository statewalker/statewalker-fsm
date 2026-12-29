import { change, listen } from "../../lib/facts.ts";

export async function Serve(ctx) {
  await listen(
    ctx,
    // e is { id, type, payload, at }; n counts the events. Must be harmless when done twice.
    ({ type, payload: { guest, time } }, n) =>
      change(ctx, "said-guests", guest, (old) => ({ ...old, ...{ "guest.booked": { time }, "guest.came": { came: n }, "guest.cancelled": { cancelled: n } }[type] })),
    ({ type, payload: { guest } }) => (type === "guest.booked" ? [["Booking", { guest }], ["Meal", { guest }]] : []),
  );
}
