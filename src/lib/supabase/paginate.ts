/**
 * Supabase returns at most 1000 rows per request (the project's "max rows" setting), even when a
 * larger limit is asked for. Reports and exports need every row, so they read in pages of 1000.
 *
 *   const { data } = await selectAll(() => db.from("events").select("*").order("id"));
 *
 * Pass a function that BUILDS the query (so each page gets a fresh query).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function selectAll<T = Record<string, any>>(make: () => any, maxRows = 500_000): Promise<{ data: T[] }> {
  const out: T[] = [];
  for (let from = 0; from < maxRows; from += 1000) {
    const { data, error } = await make().range(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...((data ?? []) as T[]));
    if (!data || data.length < 1000) break;
  }
  return { data: out };
}
