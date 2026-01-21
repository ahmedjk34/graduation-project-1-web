export interface ElectricalComponentInfo {
  key: string;
  displayName: string;
  category: string;

  // Component-specific properties
  voltage?: number; // For DC voltage sources
  amplitude?: number; // For AC voltage sources
  frequency?: number; // For AC voltage sources
  resistance?: number; // For resistors (in ohms)
  capacitance?: number; // For capacitors (in Farads)
  model?: string; // For diodes and transistors (and other stuff in da future)
}

export const COMPONENT_SIZE = {
  width: 125,
  height: 125,
};

// Map component keys to SVG paths (if not found, falls back to Rect)
export const ELECTRICAL_COMPONENT_SVG_PATHS: Record<string, string> = {
  VoltageSource: "/images/simulator/electrical/voltagesource.svg",
  ACVoltageSource: "/images/simulator/electrical/acvoltagesource.svg",
  Ground: "/images/simulator/electrical/gnd.svg",
  Resistor: "/images/simulator/electrical/resistor.svg",
  Capacitor: "/images/simulator/electrical/capacitor.svg",
  Diode: "/images/simulator/electrical/diode.svg",
  BJT_NPN: "/images/simulator/electrical/bjt.svg",
};

export const ELECTRICAL_COMPONENTS: Record<string, ElectricalComponentInfo[]> =
  {
    "Power Sources": [
      {
        key: "VoltageSource",
        displayName: "DC Voltage Source (10V)",
        category: "Power Sources",
        voltage: 10,
      },
      {
        key: "ACVoltageSource",
        displayName: "AC Voltage Source (5V, 1kHz)",
        category: "Power Sources",
        amplitude: 5,
        frequency: 1000,
      },
      {
        key: "Ground",
        displayName: "Ground (Node 0)",
        category: "Power Sources",
      },
    ],
    "Passive Components": [
      {
        key: "Resistor",
        displayName: "Resistor (1kΩ)",
        category: "Passive Components",
        resistance: 1000,
      },
      {
        key: "Capacitor",
        displayName: "Capacitor (1nF)",
        category: "Passive Components",
        capacitance: 0.000000001, // 1nF
      },
    ],
    Semiconductors: [
      {
        key: "Diode",
        displayName: "Diode (1N4148)",
        category: "Semiconductors",
        model: "1N4148",
      },
      {
        key: "BJT_NPN",
        displayName: "NPN Transistor (2N2222)",
        category: "Semiconductors",
        model: "2N2222",
      },
    ],
  };
