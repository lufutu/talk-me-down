export type Reaction = { id: number; action: string; total: number };

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const half = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[half]
    : (sorted[half - 1] + sorted[half]) / 2;
};

/** Reaction times, shown with ?timing in the address. */
export function Timing({
  reactions,
  everyone,
}: {
  reactions: Reaction[];
  everyone: number[] | undefined;
}) {
  const totals = reactions.map((reaction) => reaction.total);
  return (
    <section
      aria-label="Reaction time"
      className="w-52 rounded-2xl bg-paper p-3 text-sm tabular-nums"
    >
      <h2 className="font-bold">From your word to the plane</h2>
      {totals.length > 0 && (
        <p>
          {Math.round(median(totals))} ms median of {totals.length}, slowest{" "}
          {Math.round(Math.max(...totals))} ms
        </p>
      )}
      <ol>
        {reactions.slice(0, 5).map(({ id, action, total }) => (
          <li key={id} className="flex justify-between">
            <span>{action}</span>
            <span>{Math.round(total)} ms</span>
          </li>
        ))}
      </ol>
      {!!everyone?.length && (
        <p>
          All saved: {Math.round(median(everyone))} ms, last {everyone.length}
        </p>
      )}
    </section>
  );
}
