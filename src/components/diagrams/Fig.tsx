import type { ReactNode } from "react";

/**
 * Wrapper for every diagram: an accessible SVG with a title and a text description
 * (read aloud by screen readers). Colours come from the theme so diagrams work in light and dark mode.
 */
export function Fig({
  id,
  title,
  desc,
  viewBox,
  children,
}: {
  id: string;
  title: string;
  desc: string;
  viewBox: string;
  children: ReactNode;
}) {
  return (
    <svg role="img" aria-labelledby={`${id}-title ${id}-desc`} viewBox={viewBox} className="h-auto w-full text-text" xmlns="http://www.w3.org/2000/svg">
      <title id={`${id}-title`}>{title}</title>
      <desc id={`${id}-desc`}>{desc}</desc>
      <defs>
        <marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="currentColor" />
        </marker>
      </defs>
      {children}
    </svg>
  );
}

/** Small text label inside an SVG. */
export function Txt({
  x,
  y,
  children,
  anchor = "start",
  size = 11,
  bold = false,
  className = "",
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
  size?: number;
  bold?: boolean;
  className?: string;
}) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight={bold ? 700 : 400} className={`fill-current ${className}`}>
      {children}
    </text>
  );
}

/** Metal drawn as a flat shape. */
export const METAL = "fill-surface-2 stroke-current";
export const WELD = "fill-primary stroke-current";
