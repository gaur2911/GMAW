"use client";

import dynamic from "next/dynamic";
import { Spinner } from "@/components/ui";

/** Lazy wrappers: Recharts is only downloaded when a chart is actually shown. */
const loading = () => <Spinner label="Loading chart" />;

export const RadarCard = dynamic(() => import("./ResultCharts").then((m) => m.RadarCard), { ssr: false, loading });
export const TargetBars = dynamic(() => import("./ResultCharts").then((m) => m.TargetBars), { ssr: false, loading });
export const ScoreLines = dynamic(() => import("./ResultCharts").then((m) => m.ScoreLines), { ssr: false, loading });
