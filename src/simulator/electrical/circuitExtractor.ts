import { Canvas } from "fabric";
import {
  VoltageSource,
  ACVoltageSource,
  Ground,
  Resistor,
  Capacitor,
  Diode,
  BJT_NPN,
} from "./typeClasses";

export interface CircuitPayload {
  name: string;
  nodes: number[];
  dc_voltage_sources: Array<{
    name: string;
    from: number;
    to: number;
    voltage: number;
  }>;
  ac_voltage_sources: Array<{
    name: string;
    from: number;
    to: number;
    amplitude: number;
    frequency: number;
  }>;
  resistors: Array<{
    name: string;
    from: number;
    to: number;
    resistance: number;
  }>;
  capacitors: Array<{
    name: string;
    from: number;
    to: number;
    capacitance: number;
  }>;
  diodes: Array<{
    name: string;
    from: number;
    to: number;
    model: string;
  }>;
  bjts: Array<{
    name: string;
    type: string;
    collector: number;
    base: number;
    emitter: number;
    model: string;
  }>;
}

// Extract circuit data from canvas and build nodes
export function extractCircuitData(canvas: Canvas): CircuitPayload {
  const nodeSet = new Set<number>();
  const dcVoltageSources: CircuitPayload["dc_voltage_sources"] = [];
  const acVoltageSources: CircuitPayload["ac_voltage_sources"] = [];
  const resistors: CircuitPayload["resistors"] = [];
  const capacitors: CircuitPayload["capacitors"] = [];
  const diodes: CircuitPayload["diodes"] = [];
  const bjts: CircuitPayload["bjts"] = [];

  // Collect all components and extract their data
  canvas.getObjects().forEach((obj) => {
    const component = (obj as any).electricalComponent;
    if (!component) return;

    const data = component.extractData();
    if (!data) return; // Ground returns null

    // Collect nodes from component
    component.getNodes().forEach((node: number) => nodeSet.add(node));

    // Add to appropriate array based on component type
    if (component instanceof ACVoltageSource) {
      acVoltageSources.push(data);
    } else if (component instanceof VoltageSource) {
      dcVoltageSources.push(data);
    } else if (component instanceof Resistor) {
      resistors.push(data);
    } else if (component instanceof Capacitor) {
      capacitors.push(data);
    } else if (component instanceof Diode) {
      diodes.push(data);
    } else if (component instanceof BJT_NPN) {
      bjts.push(data);
    }
  });

  // Add ground node (0) if not already present
  nodeSet.add(0);

  // Convert node set to sorted array (0 should be first if present)
  const nodes = Array.from(nodeSet).sort((a, b) => {
    if (a === 0) return -1;
    if (b === 0) return 1;
    return a - b;
  });

  return {
    name: "circuit",
    nodes,
    dc_voltage_sources: dcVoltageSources,
    ac_voltage_sources: acVoltageSources,
    resistors,
    capacitors,
    diodes,
    bjts,
  };
}

// Simple node assignment based on wire connections
// This is a basic implementation for now which was VERY AI assisted, will change it later
export function assignNodesFromWires(
  canvas: Canvas,
  wires: Set<any>
): Map<string, number> {
  const connectionPointToNode = new Map<string, number>();
  let nextNodeId = 1; // Start from 1, 0 is reserved for ground

  // First, mark ground connections as node 0
  canvas.getObjects().forEach((obj) => {
    const component = (obj as any).electricalComponent;
    if (component instanceof Ground && component.connectionPoints[0]) {
      const cp = component.connectionPoints[0];
      connectionPointToNode.set(cp.connectionId, 0);
    }
  });

  // Assign nodes based on wire connections
  // Components connected by wires share the same node
  const connectionGroups: string[][] = [];

  wires.forEach((wire) => {
    const fromId = wire.getFromConnectionPointId();
    const toId = wire.getToConnectionPointId();

    if (!fromId || !toId) return;

    // Find if either connection point is already in a group
    let foundGroup: string[] | null = null;
    let foundGroupIndex = -1;
    for (let i = 0; i < connectionGroups.length; i++) {
      const group = connectionGroups[i];
      if (group.includes(fromId) || group.includes(toId)) {
        foundGroup = group;
        foundGroupIndex = i;
        break;
      }
    }

    if (foundGroup) {
      // Add both to the existing group if not already there
      if (!foundGroup.includes(fromId)) foundGroup.push(fromId);
      if (!foundGroup.includes(toId)) foundGroup.push(toId);
    } else {
      // Create new group
      connectionGroups.push([fromId, toId]);
    }
  });

  // Merge groups that share connection points
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < connectionGroups.length; i++) {
      for (let j = i + 1; j < connectionGroups.length; j++) {
        const group1 = connectionGroups[i];
        const group2 = connectionGroups[j];
        if (group1.some((id) => group2.includes(id))) {
          // Merge groups
          group1.push(...group2.filter((id) => !group1.includes(id)));
          connectionGroups.splice(j, 1);
          merged = true;
          break;
        }
      }
      if (merged) break;
    }
  }

  // Assign node IDs to connection groups
  connectionGroups.forEach((group) => {
    // Check if any connection point in this group is ground
    const hasGround = group.some((id) => connectionPointToNode.get(id) === 0);

    const nodeId = hasGround ? 0 : nextNodeId++;

    group.forEach((id) => {
      connectionPointToNode.set(id, nodeId);
    });
  });

  // Assign nodes to unconnected connection points
  canvas.getObjects().forEach((obj) => {
    const component = (obj as any).electricalComponent;
    if (component) {
      component.connectionPoints.forEach((cp: any) => {
        if (!connectionPointToNode.has(cp.connectionId)) {
          connectionPointToNode.set(cp.connectionId, nextNodeId++);
        }
      });
    }
  });

  return connectionPointToNode;
}
