import { Group } from "fabric";
import { ElectricalComponentInfo } from "./constants";
import {
  VoltageSource,
  Ground,
  Resistor,
  Capacitor,
  Diode,
  BJT_NPN,
  ElectricalComponent,
} from "./typeClasses";

// Helper to generate component names
let componentCounter: Record<string, number> = {
  VoltageSource: 0,
  Ground: 0,
  Resistor: 0,
  Capacitor: 0,
  Diode: 0,
  BJT_NPN: 0,
};

// This is to ensure backend has unique names for each component [and should to be honest use it for display in the future]
function generateComponentName(key: string): string {
  componentCounter[key] = (componentCounter[key] || 0) + 1;
  const count = componentCounter[key];

  const prefixMap: Record<string, string> = {
    VoltageSource: "V",
    Ground: "GND",
    Resistor: "R",
    Capacitor: "C",
    Diode: "D",
    BJT_NPN: "Q",
  };

  const prefix = prefixMap[key] || "X";
  return `${prefix}${count}`;
}

export function createElectricalComponent(
  component: ElectricalComponentInfo
): Group {
  const {
    key,
    displayName,
    category,
    voltage,
    resistance,
    capacitance,
    model,
  } = component;

  const name = generateComponentName(key);

  let electricalComponent: ElectricalComponent;

  // Create component based on type
  switch (key) {
    case "VoltageSource":
      electricalComponent = new VoltageSource(
        displayName,
        category,
        name,
        voltage || 10
      );
      break;

    case "Ground":
      electricalComponent = new Ground(displayName, category, name);
      // Ground is always node 0
      electricalComponent.toNode = 0;
      if (electricalComponent.connectionPoints[0]) {
        electricalComponent.connectionPoints[0].setNodeId(0);
      }
      break;

    case "Resistor":
      electricalComponent = new Resistor(
        displayName,
        category,
        name,
        resistance || 1000
      );
      break;

    case "Capacitor":
      electricalComponent = new Capacitor(
        displayName,
        category,
        name,
        capacitance || 0.000000001
      );
      break;

    case "Diode":
      electricalComponent = new Diode(
        displayName,
        category,
        name,
        model || "1N4148"
      );
      break;

    case "BJT_NPN":
      electricalComponent = new BJT_NPN(
        displayName,
        category,
        name,
        model || "2N2222"
      );
      break;

    default:
      // Fallback: create a resistor for unknown components
      electricalComponent = new Resistor(displayName, category, name, 1000);
      break;
  }

  // Create and return the visual representation
  return electricalComponent.createVisualRepresentation();
}
