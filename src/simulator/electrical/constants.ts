export interface ElectricalComponentInfo {
  key: string;
  displayName: string;
  category: string;

  // Component-specific properties
  voltage?: number; // For voltage sources
  resistance?: number; // For resistors (in ohms)
  capacitance?: number; // For capacitors (in Farads)
  model?: string; // For diodes and transistors (and other stuff in da future)
}

export const ELECTRICAL_COMPONENTS: Record<string, ElectricalComponentInfo[]> =
  {
    "Power Sources": [
      {
        key: "VoltageSource",
        displayName: "Voltage Source (10V)",
        category: "Power Sources",
        voltage: 10,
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
