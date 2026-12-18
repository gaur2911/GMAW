"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PARAM_KEYS, PARAM_LABELS } from "@/lib/results/types";
import { t } from "@/lib/i18n";

/**
 * Charts for result analysis (Recharts). Loaded lazily by the pages (next/dynamic) so the
 * first screen stays light on slow networks. Colours come from the theme variables.
 */

const C = {
  primary: "var(--chart-1)",
  blue: "var(--chart-2)",
  green: "var(--chart-3)",
  purple: "var(--chart-4)",
  amber: "var(--chart-5)",
  grid: "var(--border)",
  text: "var(--muted)",
};

const tooltipStyle = { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--text)" };

export interface Series {
  label: string;
  values: Record<string, number | null>; // keyed by parameter key
  color?: string;
}

/** Radar of the five technique parameters. Pass more than one series to compare attempts or add the class average. */
export function RadarCard({ series }: { series: Series[] }) {
  const palette = [C.primary, C.blue, C.green, C.purple];
  const data = PARAM_KEYS.map((k) => ({
    param: PARAM_LABELS[k],
    ...Object.fromEntries(series.map((s) => [s.label, s.values[k] ?? 0])),
  }));
  return (
    <div role="img" aria-label={t("chart.radarLabel")} style={{ width: "100%", height: 280 }}>
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke={C.grid} />
          <PolarAngleAxis dataKey="param" tick={{ fill: C.text, fontSize: 12 }} />
          <PolarRadiusAxis domain={[0, 100]} tick={{ fill: C.text, fontSize: 10 }} />
          {series.map((s, i) => (
            <Radar key={s.label} name={s.label} dataKey={s.label} stroke={s.color ?? palette[i % palette.length]} fill={s.color ?? palette[i % palette.length]} fillOpacity={0.25} />
          ))}
          <Legend />
          <Tooltip contentStyle={tooltipStyle} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Bar chart of each parameter score against the passing mark. */
export function TargetBars({ values, passing }: { values: Record<string, number | null>; passing: number }) {
  const data = PARAM_KEYS.map((k) => ({ param: PARAM_LABELS[k], score: values[k] ?? 0 }));
  return (
    <div role="img" aria-label={t("chart.barsLabel")} style={{ width: "100%", height: 260 }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ left: -16 }}>
          <CartesianGrid stroke={C.grid} strokeDasharray="3 3" />
          <XAxis dataKey="param" tick={{ fill: C.text, fontSize: 11 }} interval={0} />
          <YAxis domain={[0, 100]} tick={{ fill: C.text, fontSize: 11 }} />
          <Tooltip contentStyle={tooltipStyle} />
          <ReferenceLine y={passing} stroke={C.green} strokeDasharray="5 4" label={{ value: t("chart.target"), fill: C.green, fontSize: 11, position: "insideTopRight" }} />
          <Bar dataKey="score" fill={C.primary} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface AttemptPoint {
  attempt: number;
  total: number | null;
  best?: boolean;
  [key: string]: number | boolean | null | undefined;
}

/** Line chart of the total and the five parameter scores across attempts, with personal-best markers on the total. */
export function ScoreLines({ points, passing }: { points: AttemptPoint[]; passing: number }) {
  const lines = [
    { key: "total", label: t("chart.total"), color: C.primary, width: 3 },
    ...PARAM_KEYS.map((k, i) => ({ key: `${k}_score`, label: PARAM_LABELS[k], color: [C.blue, C.green, C.purple, C.amber, "var(--muted)"][i], width: 1.5 })),
  ];
  const data = points.map((p) => ({ ...p, total: p.total }));
  return (
    <div role="img" aria-label={t("chart.linesLabel")} style={{ width: "100%", height: 300 }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ left: -16, right: 8 }}>
          <CartesianGrid stroke={C.grid} strokeDasharray="3 3" />
          <XAxis dataKey="attempt" tick={{ fill: C.text, fontSize: 11 }} label={{ value: t("chart.attempt"), position: "insideBottom", offset: -2, fill: C.text, fontSize: 11 }} />
          <YAxis domain={[0, 100]} tick={{ fill: C.text, fontSize: 11 }} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <ReferenceLine y={passing} stroke={C.green} strokeDasharray="5 4" />
          {lines.map((l) => (
            <Line
              key={l.key}
              type="monotone"
              dataKey={l.key}
              name={l.label}
              stroke={l.color}
              strokeWidth={l.width}
              connectNulls
              dot={
                l.key === "total"
                  ? (props: { cx?: number; cy?: number; payload?: AttemptPoint; index?: number }) => {
                      const { cx = 0, cy = 0, payload, index } = props;
                      return payload?.best ? (
                        <g key={`d${index}`}>
                          <circle cx={cx} cy={cy} r={7} fill="var(--surface)" stroke={C.amber} strokeWidth={3} />
                          <circle cx={cx} cy={cy} r={3} fill={C.amber} />
                        </g>
                      ) : (
                        <circle key={`d${index}`} cx={cx} cy={cy} r={3.5} fill={C.primary} />
                      );
                    }
                  : false
              }
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
