"use client";

import type { ReactNode } from "react";
import {
  BeadCrossSectionDiagram,
  ControlPanelDiagram,
  CtwdArcDiagram,
  JointTypesDiagram,
  PushDragDiagram,
  TransferModesDiagram,
  WeldDefectsDiagram,
  WeldPositionsDiagram,
  WorkTravelAngleDiagram,
} from "./static";
import { ParameterExplorer } from "./ParameterExplorer";
import {
  AnalysisScreenExplorer,
  ControlPanelExplorer,
  DefectDiagnoser,
  GmawProcessExplorer,
  JointPositionExplorer,
  TorchAngleExplorer,
  TransferModeExplorer,
} from "./interactive";

/** Maps a diagram id (see lib/diagrams/catalog.ts) to its component. Unknown ids render nothing. */
const REGISTRY: Record<string, () => ReactNode> = {
  "control-panel": () => <ControlPanelDiagram />,
  "work-travel-angle": () => <WorkTravelAngleDiagram />,
  "push-drag": () => <PushDragDiagram />,
  "ctwd-arc-length": () => <CtwdArcDiagram />,
  "transfer-modes": () => <TransferModesDiagram />,
  "joint-types": () => <JointTypesDiagram />,
  "weld-positions": () => <WeldPositionsDiagram />,
  "weld-defects": () => <WeldDefectsDiagram />,
  "bead-cross-section": () => <BeadCrossSectionDiagram />,
  "parameter-explorer": () => <ParameterExplorer />,
  "control-panel-explorer": () => <ControlPanelExplorer />,
  "analysis-screen-explorer": () => <AnalysisScreenExplorer />,
  "gmaw-process-explorer": () => <GmawProcessExplorer />,
  "transfer-mode-explorer": () => <TransferModeExplorer />,
  "torch-angle-explorer": () => <TorchAngleExplorer />,
  "defect-diagnoser": () => <DefectDiagnoser />,
  "joint-position-explorer": () => <JointPositionExplorer />,
};

export function DiagramById({ id }: { id: string }) {
  const render = REGISTRY[id];
  return render ? <figure className="mx-auto w-full max-w-2xl">{render()}</figure> : null;
}
