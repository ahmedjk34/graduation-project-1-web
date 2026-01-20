"use client";

import React, { useCallback, useEffect, useRef, useState, use } from "react";
import { Canvas, Group } from "fabric";
import axios from "axios";
import {
  deleteActiveObjectsFromCanvas,
  rotateActiveObjects,
} from "@/utils/fabricJSUtils";
import { setupCanvas } from "@/simulator/shared/canvasSetup";
import { importCanvasData, exportCanvasData } from "@/simulator/shared/canvasSerialization";
import {
  exportCanvasAsJson,
  saveCircuitToDB,
} from "@/simulator/shared/circuitPageUtils";
import styles from "@/styles/simulation-page.module.css";
import { FaPlus } from "react-icons/fa";
import ElectricalSideBar from "@/components/simulation/ElectricalSideBar";
import { ConnectionPoint } from "@/simulator/electrical/typeClasses";
import {
  ElectricalWire,
  createElectricalWire,
  getConnectionPointPosition,
} from "@/simulator/electrical/wireUtils";
import {
  ElectricalSimulationState,
  registerGroupConnectionPoints,
  unregisterGroupConnectionPoints,
  cleanupWire,
  removeConnectedWires,
  updateWiresForGroup,
} from "@/simulator/electrical/simulationHelpers";
import {
  extractCircuitData,
  assignNodesFromWires,
} from "@/simulator/electrical/circuitExtractor";
import { runElectricalSimulation } from "@/services/pythonSimulatorService";
import { WireRouteMode } from "@/simulator/shared/wireRouting";
import type { Circuit } from "@/types";

// Define PageProps properly for Next.js 15
interface PageProps {
  params: Promise<{ id: string }>;
}

function Page({ params }: PageProps) {
  // Use React.use() to unwrap the params promise
  const resolvedParams = use(params);
  const circuitId = resolvedParams.id;
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [canvas, setCanvas] = useState<Canvas | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [routeMode, setRouteMode] = useState<WireRouteMode>("horizontal");
  const [isLoading, setIsLoading] = useState(true);
  const [circuitName, setCircuitName] = useState<string>("");
  const [circuit, setCircuit] = useState<Circuit | null>(null);
  const [pendingCircuitData, setPendingCircuitData] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const hasLoadedRef = useRef(false);
  const isHydratingRef = useRef(false);
  const loadAbortRef = useRef<AbortController | null>(null);

  // Wire drawing state
  const [isDrawingWire, setIsDrawingWire] = useState(false);
  const [currentWire, setCurrentWire] = useState<ElectricalWire | null>(null);
  const [wireStartConnectionPoint, setWireStartConnectionPoint] =
    useState<ConnectionPoint | null>(null);

  // Simulation state
  const simStateRef = useRef<ElectricalSimulationState>({
    connectionPointMap: new Map(),
    wires: new Set(),
  });

  // Results state
  const [simulationResults, setSimulationResults] = useState<{
    node_voltages: Record<string, number>;
  } | null>(null);
  const [isRunningSimulation, setIsRunningSimulation] = useState(false);

  // Fetch circuit data
  useEffect(() => {
    const fetchCircuit = async () => {
      try {
        setIsLoading(true);
        const response = await axios.get(`/api/simulator/circuits/${circuitId}`);
        const circuit = response.data as Circuit;
        setCircuit(circuit);
        setCircuitName(circuit.name);
        setPendingCircuitData(circuit.circuit_data ?? null);
        
        console.log("Circuit Data Loaded:", circuit.circuit_data);
      } catch (error) {
        console.error("Failed to fetch circuit:", error);
      } finally {
        setIsLoading(false);
      }
    };

    if (circuitId) {
      hasLoadedRef.current = false;
      fetchCircuit();
    }
  }, [circuitId]);

  const shouldIgnoreKeyEvent = useCallback((event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;
    if (!target) return false;
    const tagName = target.tagName;
    return (
      target.isContentEditable ||
      tagName === "INPUT" ||
      tagName === "TEXTAREA" ||
      tagName === "SELECT"
    );
  }, []);

  const toggleRouteMode = useCallback(() => {
    setRouteMode((prev) => {
      const next: WireRouteMode = prev === "horizontal" ? "vertical" : "horizontal";
      if (currentWire) {
        const endpoints = currentWire.getEndpoints();
        currentWire.updateOrthogonalPath(endpoints.start, endpoints.end, next);
        canvas?.requestRenderAll();
      }
      return next;
    });
  }, [currentWire, canvas]);

  const rebuildSimulationState = useCallback((targetCanvas: Canvas) => {
    const state = simStateRef.current;
    state.connectionPointMap.clear();
    state.wires.clear();

    targetCanvas.getObjects().forEach((obj) => {
      if ((obj as any).electricalComponent) {
        registerGroupConnectionPoints(obj as Group, state.connectionPointMap);
      }
      if (obj instanceof ElectricalWire) {
        state.wires.add(obj);
      }
    });
  }, []);

  const handleExportJson = () => {
    if (!canvas) return;
    exportCanvasAsJson(canvas, "electrical", circuitId, circuitName);
  };

  const handleSave = async () => {
    if (!canvas || !circuitId || !circuit) return;
    setIsSaving(true);
    try {
      const updatedCircuit = await saveCircuitToDB(
        canvas,
        circuitId,
        circuit,
        "electrical"
      );
      setCircuit(updatedCircuit);
      setCircuitName(updatedCircuit.name ?? circuit.name ?? circuitName);
    } catch (error) {
      console.error("Failed to save circuit:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAsTemplate = async () => {
    if (!canvas || !circuit) return;
    try {
      const circuitData = exportCanvasData(canvas, "electrical");
      const templateName = `${circuitName || "Untitled"} Template`;

      await axios.post("/api/simulator/templates", {
        name: templateName,
        circuit_data: circuitData,
        type: "electrical",
        is_public: true,
      });

    } catch (error) {
      console.error("Failed to save template:", error);
    }
  };

  // Initialize the canvas
  useEffect(() => {
    if (canvasRef.current && containerRef.current && !canvas) {
      const { canvas: fabricCanvas, cleanup } = setupCanvas(
        canvasRef,
        containerRef
      );
      setCanvas(fabricCanvas);

      return () => {
        cleanup();
        setCanvas(null);
      };
    }
  }, []);

  useEffect(() => {
    if (!canvas || !pendingCircuitData || hasLoadedRef.current) return;

    loadAbortRef.current?.abort();
    const controller = new AbortController();
    loadAbortRef.current = controller;
    isHydratingRef.current = true;

    importCanvasData(canvas, pendingCircuitData, "electrical", {
      signal: controller.signal,
    })
      .then((loadedType) => {
        if (loadedType) {
          rebuildSimulationState(canvas);
        }
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error("Failed to load circuit data:", error);
      })
      .finally(() => {
        isHydratingRef.current = false;
        hasLoadedRef.current = true;
      });

    return () => controller.abort();
  }, [canvas, pendingCircuitData, rebuildSimulationState]);

  // Run simulation handler
  const handleRunSimulation = async () => {
    if (!canvas) return;

    setIsRunningSimulation(true);
    try {
      // Assign nodes based on wire connections
      const nodeMap = assignNodesFromWires(canvas, simStateRef.current.wires);

      // Update component node assignments
      // This is to ensure backend has the correct node assignments for each component
      canvas.getObjects().forEach((obj) => {
        const component = (obj as any).electricalComponent;
        if (component) {
          component.connectionPoints.forEach((cp: ConnectionPoint) => {
            const nodeId = nodeMap.get(cp.connectionId);
            if (nodeId !== undefined) {
              cp.setNodeId(nodeId);
            }
          });
        }
      });

      // Extract circuit data with updated nodes
      const circuitData = extractCircuitData(canvas);

      const results = await runElectricalSimulation(circuitData);
      setSimulationResults(results);
    } catch (error) {
      console.error("Simulation failed:", error);
      alert("Simulation failed. Please check your circuit.");
    } finally {
      setIsRunningSimulation(false);
    }
  };

  // Event listener for delete key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isHydratingRef.current) return;
      deleteActiveObjectsFromCanvas(e, canvas);
      if (shouldIgnoreKeyEvent(e)) return;
      if (
        rotateActiveObjects(e, canvas, {
          onRotate: (obj) => {
            if (!canvas || !(obj as any).electricalComponent) return;
            updateWiresForGroup(
              obj as Group,
              canvas,
              simStateRef.current.wires,
            );
          },
        })
      ) {
        return;
      }
      if (e.key.toLowerCase() === "t") {
        e.preventDefault();
        toggleRouteMode();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [canvas, toggleRouteMode, shouldIgnoreKeyEvent]);

  // Canvas Event Handlers
  useEffect(() => {
    if (!canvas) return;
    const state = simStateRef.current;

    const cancelWireDrawing = () => {
      if (currentWire) canvas.remove(currentWire);
      setCurrentWire(null);
      setWireStartConnectionPoint(null);
      setIsDrawingWire(false);
      canvas.selection = true;
    };

    const finalizeWire = (endConnectionPoint: ConnectionPoint) => {
      if (!currentWire || !wireStartConnectionPoint) return;

      const fromPoint = getConnectionPointPosition(wireStartConnectionPoint);
      const toPoint = getConnectionPointPosition(endConnectionPoint);
      currentWire.updateOrthogonalPath(fromPoint, toPoint, routeMode);
      currentWire.set({ evented: true, selectable: true });
      currentWire.setCoords();

      currentWire.connect(
        wireStartConnectionPoint.connectionId,
        endConnectionPoint.connectionId
      );
      state.wires.add(currentWire);

      setCurrentWire(null);
      setWireStartConnectionPoint(null);
      setIsDrawingWire(false);
      canvas.selection = true;
    };

    const handleMouseDown = (opt: any) => {
      if (isHydratingRef.current) return;
      const subTarget = opt.subTargets?.[0];

      // Clicked on a connection point?
      if (subTarget?.isConnectionPoint) {
        const connectionPoint = subTarget as ConnectionPoint;

        if (!isDrawingWire) {
          // Start wire from any connection point
          const { x, y } = getConnectionPointPosition(connectionPoint);
          const wire = createElectricalWire(x, y);
          wire.setRouteMode(routeMode);
          wire.set({ evented: false, selectable: false });
          setCurrentWire(wire);
          setWireStartConnectionPoint(connectionPoint);
          setIsDrawingWire(true);
          canvas.selection = false;
          canvas.add(wire);
          canvas.requestRenderAll();
          return;
        }

        // End wire on a different connection point
        if (
          connectionPoint.connectionId ===
          wireStartConnectionPoint?.connectionId
        ) {
          cancelWireDrawing();
          return;
        }
        finalizeWire(connectionPoint);
        return;
      }

      // Clicked elsewhere while drawing? Cancel
      if (isDrawingWire) {
        cancelWireDrawing();
        return;
      }
    };

    const handleMouseMove = (opt: any) => {
      if (isHydratingRef.current) return;
      if (!isDrawingWire || !currentWire || !wireStartConnectionPoint) return;
      const pointer = opt.scenePoint ?? opt.pointer;
      if (!pointer) return;
      const fromPoint = getConnectionPointPosition(wireStartConnectionPoint);
      currentWire.updateOrthogonalPath(
        fromPoint,
        { x: pointer.x, y: pointer.y },
        routeMode
      );
      canvas.requestRenderAll();
    };

    const handleObjectAdded = (e: any) => {
      if (isHydratingRef.current) return;
      const obj = e.target;
      if (!obj) return;

      if ((obj as any).electricalComponent) {
        registerGroupConnectionPoints(obj as Group, state.connectionPointMap);
      }
      if (obj instanceof ElectricalWire) {
        state.wires.add(obj);
      }
    };

    const handleObjectRemoved = (e: any) => {
      if (isHydratingRef.current) return;
      const obj = e.target;
      if (!obj) return;

      if (obj instanceof ElectricalWire) {
        cleanupWire(obj, state);
      }
      if ((obj as any).electricalComponent) {
        removeConnectedWires(obj as Group, canvas, state);
        unregisterGroupConnectionPoints(obj as Group, state.connectionPointMap);
      }
    };

    const handleObjectMoving = (e: any) => {
      if (isHydratingRef.current) return;
      const target = e.target;
      if (!target || !(target as any).electricalComponent) return;
      updateWiresForGroup(target as Group, canvas, state.wires);
    };

    canvas.getObjects().forEach((obj) => {
      if ((obj as any).electricalComponent) {
        registerGroupConnectionPoints(obj as Group, state.connectionPointMap);
      }
      if (obj instanceof ElectricalWire) {
        state.wires.add(obj);
      }
    });

    canvas.on("mouse:down", handleMouseDown);
    canvas.on("mouse:move", handleMouseMove);
    canvas.on("object:added", handleObjectAdded);
    canvas.on("object:removed", handleObjectRemoved);
    canvas.on("object:moving", handleObjectMoving);
    canvas.on("object:scaling", handleObjectMoving);
    canvas.on("object:modified", handleObjectMoving);

    return () => {
      canvas.off("mouse:down", handleMouseDown);
      canvas.off("mouse:move", handleMouseMove);
      canvas.off("object:added", handleObjectAdded);
      canvas.off("object:removed", handleObjectRemoved);
      canvas.off("object:moving", handleObjectMoving);
      canvas.off("object:scaling", handleObjectMoving);
      canvas.off("object:modified", handleObjectMoving);
    };
  }, [canvas, isDrawingWire, currentWire, wireStartConnectionPoint, routeMode]);

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <h1 className={styles.headerTitle}>{circuitName || "Loading..."}</h1>
          {isLoading && <span className={styles.headerLoading}>Loading...</span>}
        </div>
        <div className={styles.headerRight}>
          <button
            className={styles.headerButton}
            onClick={toggleRouteMode}
            aria-label="Toggle wire routing"
            title="Toggle wire routing (T)"
          >
            Route: {routeMode === "horizontal" ? "H-V" : "V-H"}
          </button>
          <button
            className={styles.headerButton}
            onClick={handleExportJson}
            disabled={!canvas}
          >
            Export JSON
          </button>
          <button
            className={styles.headerButton}
            onClick={handleSave}
            disabled={!canvas || isSaving}
          >
            {isSaving ? "Saving..." : "Save"}
          </button>
          <button
            className={styles.headerButton}
            onClick={handleSaveAsTemplate}
            disabled={!canvas}
          >
            Save as Template
          </button>
          <button
            className={`${styles.headerButton} ${styles.headerButtonPrimary}`}
            onClick={() => setIsDialogOpen(true)}
            aria-label="Add component"
            title="Add component"
          >
            <FaPlus />
            <span>Add Component</span>
          </button>
          <button
            onClick={handleRunSimulation}
            disabled={isRunningSimulation}
            className={styles.runSimulationButton}
          >
            {isRunningSimulation ? "Running..." : "Run Simulation"}
          </button>
        </div>
      </header>
      <main className={styles.mainContent}>
        {isLoading && (
          <div className={styles.loadingOverlay}>
            <div className={styles.loadingSpinner}></div>
            <div className={styles.loadingText}>Loading circuit...</div>
          </div>
        )}
        <div ref={containerRef} className={styles.canvasWrapper}>
          <canvas ref={canvasRef} />
        </div>
        <div className={styles.shortcutLegend} aria-hidden="true">
          <div className={styles.shortcutLegendTitle}>Shortcuts</div>
          <div className={styles.shortcutLegendRow}>
            <span className={styles.shortcutKey}>R</span>
            <span className={styles.shortcutLabel}>Rotate</span>
          </div>
          <div className={styles.shortcutLegendRow}>
            <span className={styles.shortcutKey}>T</span>
            <span className={styles.shortcutLabel}>Wire route</span>
          </div>
        </div>
        {simulationResults && (
          <div className={styles.simulationResults}>
            <h3 className={styles.simulationResultsTitle}>Node Voltages</h3>
            <div className={styles.simulationResultsList}>
              {Object.entries(simulationResults.node_voltages).map(
                ([node, voltage]) => (
                  <div key={node} className={styles.simulationResultItem}>
                    <span>Node {node}:</span>
                    <span className={styles.simulationResultValue}>
                      {voltage.toFixed(3)}V
                    </span>
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </main>
      <ElectricalSideBar 
        canvas={canvas} 
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
      />
    </div>
  );
}

export default Page;
