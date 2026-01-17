export interface ComponentGenericInfo {
  key: string;
  displayName: string;
  inputs: number;
  outputs: number;
}

// Map component keys to SVG paths (if not found, falls back to Rect)
export const COMPONENT_SVG_PATHS: Record<string, string> = {
  ANDGate2Input: "/images/simulator/digital/and.svg",
  // ORGate2Input: "/images/simulator/digital/or.svg",
  // NOTGate: "/images/simulator/digital/not.svg",
};

export const COMPONENTS_MAP: Record<string, ComponentGenericInfo[]> = {
  Inputs: [
    {
      key: "ToggleSwitch",
      displayName: "Toggle Switch",
      inputs: 1,
      outputs: 1,
    },
    {
      key: "PushButton",
      displayName: "Push Button",
      inputs: 1,
      outputs: 1,
    },
    {
      key: "Clock",
      displayName: "Clock",
      inputs: 0,
      outputs: 1,
    },
  ],
  "Outputs & Probes": [
    {
      key: "LEDIndicator",
      displayName: "LED / Logic Indicator",
      inputs: 1,
      outputs: 0,
    },
  ],
  "Basic Gates": [
    {
      key: "NOTGate",
      displayName: "NOT",
      inputs: 1,
      outputs: 1,
    },
    {
      key: "ANDGate2Input",
      displayName: "AND (2-input)",
      inputs: 2,
      outputs: 1,
    },
    {
      key: "ORGate2Input",
      displayName: "OR (2-input)",
      inputs: 2,
      outputs: 1,
    },
  ],
  "Constants & Power": [
    {
      key: "VCC",
      displayName: "VCC (logic 1)",
      inputs: 0,
      outputs: 1,
    },
    {
      key: "GND",
      displayName: "GND (logic 0)",
      inputs: 0,
      outputs: 1,
    },
  ],
};
