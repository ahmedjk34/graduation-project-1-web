import { Group } from "fabric";
import { ElectricalComponentInfo, COMPONENT_SIZE } from "./constants";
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

export function createElectricalComponentInstance(
  component: ElectricalComponentInfo,
  overrides?: {
    name?: string;
    voltage?: number;
    resistance?: number;
    capacitance?: number;
    model?: string;
  }
): ElectricalComponent {
  const {
    key,
    displayName,
    category,
    voltage,
    resistance,
    capacitance,
    model,
  } = component;

  const resolvedName = overrides?.name ?? generateComponentName(key);

  switch (key) {
    case "VoltageSource":
      return new VoltageSource(
        displayName,
        category,
        resolvedName,
        overrides?.voltage ?? voltage ?? 10
      );

    case "Ground": {
      const ground = new Ground(displayName, category, resolvedName);
      ground.toNode = 0;
      if (ground.connectionPoints[0]) {
        ground.connectionPoints[0].setNodeId(0);
      }
      return ground;
    }

    case "Resistor":
      return new Resistor(
        displayName,
        category,
        resolvedName,
        overrides?.resistance ?? resistance ?? 1000
      );

    case "Capacitor":
      return new Capacitor(
        displayName,
        category,
        resolvedName,
        overrides?.capacitance ?? capacitance ?? 0.000000001
      );

    case "Diode":
      return new Diode(
        displayName,
        category,
        resolvedName,
        overrides?.model ?? model ?? "1N4148"
      );

    case "BJT_NPN":
      return new BJT_NPN(
        displayName,
        category,
        resolvedName,
        overrides?.model ?? model ?? "2N2222"
      );

    default:
      return new Resistor(displayName, category, resolvedName, 1000);
  }
}

export async function createElectricalComponent(
  component: ElectricalComponentInfo
): Promise<Group> {
  const electricalComponent = createElectricalComponentInstance(component);

  // Create and return the visual representation
  const group = await electricalComponent.createVisualRepresentation(
    100,
    100,
    COMPONENT_SIZE.width,
    COMPONENT_SIZE.height,
    "#f0f0f0",
    "#333333",
    component.key // Pass componentKey for SVG loading
  );
  (group as any).componentKey = component.key;
  (group as any).componentType = "electrical";
  (group as any).componentDisplayName = component.displayName;
  return group;
}
