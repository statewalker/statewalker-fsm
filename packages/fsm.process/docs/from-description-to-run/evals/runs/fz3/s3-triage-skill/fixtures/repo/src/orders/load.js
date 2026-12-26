/** Reads an order from the server. Nothing is kept in the browser (docs/adr/0001-storage.md). */
export async function load(number, fetcher = fetch) {
  const answer = await fetcher(`/orders/${number}`);
  if (!answer.ok) throw new Error(`order ${number} cannot be read`);
  return answer.json();
}
