"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface Point {
  month: string;
  current: number;
  previous: number;
}

function readColors() {
  const s = getComputedStyle(document.documentElement);
  const v = (name: string) => s.getPropertyValue(name).trim();
  return { current: v("--m-income"), previous: v("--line"), text: v("--muted"), grid: v("--line"), surface: v("--surface"), fg: v("--fg") };
}

/** Monthly income for one currency: this year against the previous year. */
export function YearChart({ data, year, currency }: { data: Point[]; year: number; currency: string }) {
  const [colors, setColors] = useState<ReturnType<typeof readColors> | null>(null);
  useEffect(() => {
    const update = () => setColors(readColors());
    update();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const fmt = new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 });
  const full = new Intl.NumberFormat("en-GB", { style: "currency", currency, currencyDisplay: "code" });

  if (!colors) return <div className="h-72" />;
  return (
    <div className="money h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={2}>
          <CartesianGrid vertical={false} stroke={colors.grid} strokeDasharray="0" />
          <XAxis dataKey="month" tick={{ fill: colors.text, fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={(v: number) => fmt.format(v)} tick={{ fill: colors.text, fontSize: 12 }} axisLine={false} tickLine={false} width={48} />
          <Tooltip
            formatter={(v) => full.format(Number(v))}
            contentStyle={{ background: colors.surface, border: `1px solid ${colors.grid}`, borderRadius: 8, color: colors.fg }}
            cursor={{ fill: colors.grid, opacity: 0.4 }}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: colors.text }} />
          <Bar dataKey="previous" name={String(year - 1)} fill={colors.previous} radius={[3, 3, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="current" name={String(year)} fill={colors.current} radius={[3, 3, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
