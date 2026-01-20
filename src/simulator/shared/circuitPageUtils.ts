import { Canvas } from "fabric";
import axios from "axios";
import { exportCanvasData } from "./canvasSerialization";
import type { Circuit } from "@/types";
import type { SimulatorType } from "./canvasSerialization";

// Converts data to a JSON blob and downloads it as a file
export function downloadJson(data: unknown, fileName: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}


export function exportCanvasAsJson(
  canvas: Canvas,
  simulatorType: SimulatorType,
  circuitId: string,
  circuitName: string
): void {
  if (!canvas) return;
  const payload = exportCanvasData(canvas, simulatorType);
  const safeName = (circuitName || "circuit")
    .trim()
    .replace(/[^a-z0-9-_]+/gi, "_");
  const fileName = `${safeName || "circuit"}-${circuitId}.json`;
  downloadJson(payload, fileName);
}

// Export to json then save
export async function saveCircuitToDB(
  canvas: Canvas,
  circuitId: string,
  circuit: Circuit,
  simulatorType: SimulatorType
): Promise<Circuit> {
  if (!canvas || !circuitId || !circuit) {
    throw new Error("Canvas, circuitId, and circuit are required");
  }

  const payload = exportCanvasData(canvas, simulatorType);
  const response = await axios.put(`/api/simulator/circuits/${circuitId}`, {
    circuit_data: payload,
    name: circuit.name ?? "Untitled Circuit",
    type: circuit.type ?? simulatorType,
    status: circuit.status ?? "draft",
    course_id: circuit.course_id ?? null,
    template_id: circuit.template_id ?? null,
  });
  return response.data as Circuit;
}
