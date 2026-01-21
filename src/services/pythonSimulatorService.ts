import axios from "axios";
import type {
  CircuitPayload,
  NodeCurrentEntry,
  SimulationResult,
  DCSweepRequest,
  TransientRequest,
  ACSweepRequest,
  PlotResponse,
} from "@/types/serviceTypes";

type LegacySimulationResultResponse = [
  { status: string },
  { node_voltages: Record<string, number> }
];

type SimulationResultResponse = SimulationResult | LegacySimulationResultResponse;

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
): Promise<PlotResponse> {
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

export async function runTransientAnalysis(
  request: TransientRequest
): Promise<PlotResponse> {
  try {
    const response = await axios.post(
      `${BASE_SERVER_URL}/circuit/transient`,
      request
    );

    const data = response.data;

    if (data.status === "ok" && data.plot_base64) {
      return {
        status: data.status,
        plot_base64: data.plot_base64,
      };
    }

    throw new Error("Invalid response format from transient analysis backend");
  } catch (error: any) {
    if (error?.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    throw new Error(
      `Failed to run transient analysis: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

export async function runACSweepAnalysis(
  request: ACSweepRequest
): Promise<PlotResponse> {
  try {
    const response = await axios.post(
      `${BASE_SERVER_URL}/circuit/ac-sweep`,
      request
    );

    const data = response.data;

    if (data.status === "ok" && data.plot_base64) {
      return {
        status: data.status,
        plot_base64: data.plot_base64,
      };
    }

    throw new Error("Invalid response format from AC sweep backend");
  } catch (error: any) {
    if (error?.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    throw new Error(
      `Failed to run AC sweep: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}
