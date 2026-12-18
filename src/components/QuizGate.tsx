"use client";

import { useState } from "react";
import { Button, Card } from "@/components/ui";
import { QuizRunner, type QuizRunnerProps } from "@/components/QuizRunner";

/** A short intro with a Start button, so a quiz is never begun by accident (for example by a page refresh). */
export function QuizGate({ intro, startLabel, runner }: { intro: string; startLabel: string; runner: QuizRunnerProps }) {
  const [started, setStarted] = useState(false);
  if (started) return <QuizRunner {...runner} />;
  return (
    <Card className="space-y-4">
      <p className="text-base">{intro}</p>
      <Button className="w-full" onClick={() => setStarted(true)}>
        {startLabel}
      </Button>
    </Card>
  );
}
