export interface ComponentGenericInfo {
  key: string;
  displayName: string;
  inputs: number;
  outputs: number;
}

// Map component keys to SVG paths (if not found, falls back to Rect)
export const COMPONENT_SVG_PATHS: Record<string, string> = {
  ANDGate2Input: "/images/simulator/digital/and.svg",
  ORGate2Input: "/images/simulator/digital/or.svg",
  NANDGate2Input: "/images/simulator/digital/nand.svg",
  NORGate2Input: "/images/simulator/digital/nor.svg",
  XORGate2Input: "/images/simulator/digital/xor.svg",
  XNORGate2Input: "/images/simulator/digital/xnor.svg",
  NOTGate: "/images/simulator/digital/not.svg",
  Buffer: "/images/simulator/digital/buffer.svg",
  DFlipFlop: "/images/simulator/digital/dflipflop.svg",
  TFlipFlop: "/images/simulator/digital/tflipflop.svg",
  JKFlipFlop: "/images/simulator/digital/jkflipflop.svg",
  UpDownBCDCounter: "/images/simulator/digital/updownbcdcounter.svg",
  ToggleSwitch: "/images/simulator/digital/switch.svg",
  PushButton: "/images/simulator/digital/button.svg",
  Clock: "/images/simulator/digital/clk.svg",
  VCC: "/images/simulator/digital/vcc.svg",
  GND: "/images/simulator/digital/gnd.svg",
};

export const COMPONENTS_MAP: Record<string, ComponentGenericInfo[]> = {
  Sources: [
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
  "Combinational Logic": [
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
    {
      key: "NANDGate2Input",
      displayName: "NAND (2-input)",
      inputs: 2,
      outputs: 1,
    },
    {
      key: "NORGate2Input",
      displayName: "NOR (2-input)",
      inputs: 2,
      outputs: 1,
    },
    {
      key: "XORGate2Input",
      displayName: "XOR (2-input)",
      inputs: 2,
      outputs: 1,
    },
    {
      key: "XNORGate2Input",
      displayName: "XNOR (2-input)",
      inputs: 2,
      outputs: 1,
    },
    {
      key: "Buffer",
      displayName: "Buffer",
      inputs: 1,
      outputs: 1,
    },
  ],
  "Sequential Logic": [
    {
      key: "DFlipFlop",
      displayName: "D Flip-Flop",
      inputs: 2,
      outputs: 2,
    },
    {
      key: "TFlipFlop",
      displayName: "T Flip-Flop",
      inputs: 2,
      outputs: 2,
    },
    {
      key: "JKFlipFlop",
      displayName: "JK Flip-Flop",
      inputs: 3,
      outputs: 2,
    },
    {
      key: "UpDownBCDCounter",
      displayName: "BCD Counter",
      inputs: 3,
      outputs: 4,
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
};
