interface PeriodFilterProps {
  from?: string;
  to?: string;
}

/** Filtro periodo via GET, utilizzabile nelle pagine server. */
export function PeriodFilter({ from, to }: PeriodFilterProps) {
  return (
    <form method="GET" className="flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Dal
        <input type="date" name="from" defaultValue={from} className="input-base" />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Al
        <input type="date" name="to" defaultValue={to} className="input-base" />
      </label>
      <button
        type="submit"
        className="inline-flex items-center justify-center font-medium bg-secondary text-white hover:bg-secondary/90 rounded-[40px] px-4 py-2 text-sm transition-colors cursor-pointer"
      >
        Filtra
      </button>
    </form>
  );
}
