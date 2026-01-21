import axios from "axios";

// This should technically be in service types, but tbh I'm pretty sure this is the only function we'll ever have here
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

export interface NodeCurrentEntry {
  current: number;
  from_node: number;
  to_node: number;
}

export interface SimulationResult {
  status: string;
  node_voltages: Record<string, number>;
  node_currents: Record<string, NodeCurrentEntry>;
  time: number[] | null;
  frequency: number[] | null;
}

type LegacySimulationResultResponse = [
  { status: string },
  { node_voltages: Record<string, number> }
];

type SimulationResultResponse = SimulationResult | LegacySimulationResultResponse;

const BASE_SERVER_URL = "http://localhost:5000";

export interface DCSweepRequest {
  circuit: CircuitPayload;
  Vinput: {
    component: string;
    initial_voltage: number;
    final_voltage: number;
    step: number;
  };
  node_to_track: number;
}

export interface DCSweepResponse {
  status: string;
  plot_base64: string;
}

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

    const data = response.data;

    if (Array.isArray(data)) {
      return {
        status: data[0]?.status ?? "ok",
        node_voltages: data[1]?.node_voltages ?? {},
        node_currents: {},
        time: null,
        frequency: null,
      };
    }

    if (data && typeof data === "object") {
      return {
        status: data.status ?? "ok",
        node_voltages: data.node_voltages ?? {},
        node_currents: data.node_currents ?? {},
        time: data.time ?? null,
        frequency: data.frequency ?? null,
      };
    }

    throw new Error("Invalid response format from circuit simulation python backend");
  } catch (error) {
    throw new Error(
      `Failed to run circuit simulation python backend: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

export async function runDCSweep(
  request: DCSweepRequest
): Promise<DCSweepResponse> {
  try {
    const response = await axios.post(
      `${BASE_SERVER_URL}/circuit/dc-sweep`,
      request
    );

    const data = response.data;

    if (data.status === "ok" && data.plot_base64) {
      return {
        status: data.status,
        plot_base64: data.plot_base64,
      };
    }

    throw new Error("Invalid response format from DC sweep backend");
  } catch (error: any) {
    if (error?.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    throw new Error(
      `Failed to run DC sweep: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}
