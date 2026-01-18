"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Canvas, Group } from "fabric";
import {
  deleteActiveObjectsFromCanvas,
  rotateActiveObjects,
} from "@/utils/fabricJSUtils";
import { setupCanvas } from "@/simulator/shared/canvasSetup";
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

function Page() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [canvas, setCanvas] = useState<Canvas | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [routeMode, setRouteMode] = useState<WireRouteMode>("horizontal");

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
      <main className={styles.mainContent}>
        <div ref={containerRef} className={styles.canvasWrapper}>
          <canvas ref={canvasRef} />
        </div>
        <button
          className={styles.addComponentButton}
          onClick={() => setIsDialogOpen(true)}
          aria-label="Add component"
          title="Add component"
        >
          <FaPlus />
          <span>Add Component</span>
        </button>
        <button
          className={styles.routeToggleButton}
          style={{ right: "19rem" }}
          onClick={toggleRouteMode}
          aria-label="Toggle wire routing"
          title="Toggle wire routing (T)"
        >
          Route: {routeMode === "horizontal" ? "H-V" : "V-H"}
        </button>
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
        <button
          onClick={handleRunSimulation}
          disabled={isRunningSimulation}
          style={{
            position: "absolute",
            top: "1rem",
            right: "10rem",
            padding: "0.75rem 1rem",
            backgroundColor: isRunningSimulation ? "#ccc" : "#4CAF50",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: isRunningSimulation ? "not-allowed" : "pointer",
            fontSize: "0.875rem",
            fontWeight: "600",
            zIndex: 20,
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.15)",
            transition: "all 0.2s ease-in-out",
          }}
          onMouseEnter={(e) => {
            if (!isRunningSimulation) {
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(0, 0, 0, 0.2)";
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.boxShadow = "0 2px 8px rgba(0, 0, 0, 0.15)";
          }}
        >
          {isRunningSimulation ? "Running..." : "Run Simulation"}
        </button>
        {simulationResults && (
          <div
            style={{
              position: "absolute",
              bottom: "20px",
              left: "20px",
              backgroundColor: "white",
              padding: "20px",
              borderRadius: "8px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
              maxWidth: "300px",
              zIndex: 1000,
            }}
          >
            <h3 style={{ marginTop: 0 }}>Node Voltages</h3>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "8px" }}
            >
              {Object.entries(simulationResults.node_voltages).map(
                ([node, voltage]) => (
                  <div
                    key={node}
                    style={{ display: "flex", justifyContent: "space-between" }}
                  >
                    <span>Node {node}:</span>
                    <span style={{ fontWeight: "bold" }}>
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
