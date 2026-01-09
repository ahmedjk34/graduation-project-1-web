import axios from "axios";

// This should technically be in service types, but tbh I'm pretty sure this is the only function we'll ever have here
export interface CircuitPayload {
  name: string;
  nodes: number[];
  voltage_sources: Array<{
    name: string;
    from: number;
    to: number;
    voltage: number;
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

type SimulationResultResponse = [
  { status: string },
  { node_voltages: Record<string, number> }
];

type SimulationResult = { node_voltages: Record<string, number> };

const BASE_SERVER_URL = "http://localhost:5000";

export async function runElectricalSimulation(
  circuitData: CircuitPayload
): Promise<SimulationResult> {
  try {
    console.log("circuitData", circuitData);
    const response: { data: SimulationResultResponse } = await axios.post(
      `${BASE_SERVER_URL}/circuit/simulate`,
      {
        circuit: circuitData,
      }
    );

    console.log("response", response.data[1]);

    if (response.data && Array.isArray(response.data)) {
      return response.data[1] as SimulationResult;
    }

    throw new Error(
      "Invalid response format from circuit simulation python backend"
    );
  } catch (error) {
    throw new Error(
      `Failed to run circuit simulation python backend: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}
