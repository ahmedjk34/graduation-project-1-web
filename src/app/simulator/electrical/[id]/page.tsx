"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, use } from "react";
import { Canvas, Group, FabricText } from "fabric";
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
import { ConnectionPoint, Resistor } from "@/simulator/electrical/typeClasses";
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
import { initializeComponentCounter } from "@/simulator/electrical/componentFactory";
import {
  runElectricalSimulation,
} from "@/services/pythonSimulatorService";
import type {
  SimulationResult,
  NodeCurrentEntry,
} from "@/types/serviceTypes";
import { DCSweepModal } from "@/components/modals/simulator/DCSweepModal";
import { DCSweepResultModal } from "@/components/modals/simulator/DCSweepResultModal";
import { TransientModal } from "@/components/modals/simulator/TransientModal";
import { TransientResultModal } from "@/components/modals/simulator/TransientResultModal";
import { ACSweepModal } from "@/components/modals/simulator/ACSweepModal";
import { ACSweepResultModal } from "@/components/modals/simulator/ACSweepResultModal";
import { WireRouteMode } from "@/simulator/shared/wireRouting";
import type { Circuit } from "@/types";

const NODE_KEY_PATTERN = /^\d+$/;

type NodeLabel = {
  nodeId: number;
  voltage: number | null;
  label: FabricText;
  connectionPoints: ConnectionPoint[];
};

type CurrentLabel = {
  componentName: string;
  current: number;
  fromNode: number;
  toNode: number;
  label: FabricText;
  group: Group;
};

// const LABEL_FONT_FAMILY =
//   "SFMono-Regular, Menlo, Monaco, Consolas, \"Liberation Mono\", \"Courier New\", monospace";
// const LABEL_BACKGROUND = "rgba(255, 255, 255, 0.92)";
// const LABEL_STROKE = "rgba(15, 23, 42, 0.18)";

const formatVoltage = (voltage: number) => `${voltage.toFixed(3)} V`;
const formatNodeId = (nodeId: number) => (nodeId === 0 ? "GND" : `N${nodeId}`);
const normalizeComponentName = (value: string) => value.trim().toLowerCase();

const formatCurrentMagnitude = (current: number) => {
  const abs = Math.abs(current);
  if (abs === 0) return "0 A";
  if (abs >= 1) return `${abs.toFixed(3)} A`;
  if (abs >= 1e-3) return `${(abs * 1e3).toFixed(3)} mA`;
  if (abs >= 1e-6) return `${(abs * 1e6).toFixed(3)} uA`;
  if (abs >= 1e-9) return `${(abs * 1e9).toFixed(3)} nA`;
  return `${abs.toExponential(3)} A`;
};

const getCurrentDirection = (entry: NodeCurrentEntry) => {
  if (entry.current >= 0) {
    return { from: entry.from_node, to: entry.to_node };
  }
  return { from: entry.to_node, to: entry.from_node };
};

const buildNodeLabelText = (nodeId: number, voltage: number | null) => {
  const nodeLabel = formatNodeId(nodeId);
  if (voltage === null || Number.isNaN(voltage)) {
    return nodeLabel;
  }
  return `${nodeLabel}\n${formatVoltage(voltage)}`;
};

const buildCurrentLabelText = (name: string, entry: NodeCurrentEntry) => {
  const direction = getCurrentDirection(entry);
  return `${name} ${formatCurrentMagnitude(entry.current)}\n${formatNodeId(direction.from)} -> ${formatNodeId(direction.to)}`;
};

const formatTerminalKey = (key: string) =>
  key.replace(/_plus$/i, " +").replace(/_/g, " ");

interface Props {
  params: Promise<{ id: string }>;
}

function Page({ params }: Props) {
  const resolvedParams = use(params); //Apperntly u can use this instead of making the page Async, kind of cool 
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
  const [isDCSweepModalOpen, setIsDCSweepModalOpen] = useState(false);
  const [isDCSweepResultModalOpen, setIsDCSweepResultModalOpen] = useState(false);
  const [dcSweepPlotBase64, setDCSweepPlotBase64] = useState<string | null>(null);
  
  const [isTransientModalOpen, setIsTransientModalOpen] = useState(false);
  const [isTransientResultModalOpen, setIsTransientResultModalOpen] = useState(false);
  const [transientPlotBase64, setTransientPlotBase64] = useState<string | null>(null);
  
  const [isACSweepModalOpen, setIsACSweepModalOpen] = useState(false);
  const [isACSweepResultModalOpen, setIsACSweepResultModalOpen] = useState(false);
  const [acSweepPlotBase64, setACSweepPlotBase64] = useState<string | null>(null);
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
  const nodeLabelRef = useRef<NodeLabel[]>([]);
  const currentLabelRef = useRef<CurrentLabel[]>([]);
  const lastNodeMapRef = useRef<Map<string, number> | null>(null);

  // Results state
  const [simulationResults, setSimulationResults] =
    useState<SimulationResult | null>(null);
  const [isRunningSimulation, setIsRunningSimulation] = useState(false);
  const [showNodeLabels, setShowNodeLabels] = useState(true);
  const [showCurrentLabels, setShowCurrentLabels] = useState(true);
  const [isResultsStale, setIsResultsStale] = useState(false);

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

  const markResultsStale = useCallback(() => {
    if (!simulationResults || isResultsStale) return;
    setIsResultsStale(true);
  }, [simulationResults, isResultsStale]);

  const clearSimulationOverlays = useCallback((targetCanvas: Canvas) => {
    nodeLabelRef.current.forEach(({ label }) => targetCanvas.remove(label));
    currentLabelRef.current.forEach(({ label }) => targetCanvas.remove(label));
    nodeLabelRef.current = [];
    currentLabelRef.current = [];
  }, []);

  const updateNodeLabelPositions = useCallback(() => {
    if (!showNodeLabels) return;
    nodeLabelRef.current.forEach(({ label, connectionPoints, nodeId }) => {
      const positions = connectionPoints
        .map((cp) => getConnectionPointPosition(cp))
        .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));

      if (!positions.length) return;
      const average = positions.reduce(
        (acc, point) => ({ x: acc.x + point.x, y: acc.y + point.y }),
        { x: 0, y: 0 }
      );
      const offsetY = nodeId === 0 ? 14 : -14;
      label.set({
        left: average.x / positions.length,
        top: average.y / positions.length + offsetY,
      });
      label.setCoords();
    });
  }, [showNodeLabels]);

  const updateCurrentLabelPositions = useCallback(() => {
    if (!showCurrentLabels) return;
    currentLabelRef.current.forEach(({ label, group }) => {
      if (!group.canvas) return;
      const rect = group.getBoundingRect();
      label.set({
        left: rect.left + rect.width / 2,
        top: rect.top - 12,
      });
      label.setCoords();
    });
  }, [showCurrentLabels]);

  const updateOverlayPositions = useCallback(() => {
    updateNodeLabelPositions();
    updateCurrentLabelPositions();
  }, [updateNodeLabelPositions, updateCurrentLabelPositions]);

  const createNodeLabels = useCallback(
    (
      targetCanvas: Canvas,
      nodeMap: Map<string, number>,
      nodeVoltages: Record<string, number>
    ) => {
      const nodeGroups = new Map<number, ConnectionPoint[]>();
      nodeMap.forEach((nodeId, connectionId) => {
        const connectionPoint =
          simStateRef.current.connectionPointMap.get(connectionId);
        if (!connectionPoint) return;
        const group = nodeGroups.get(nodeId) ?? [];
        group.push(connectionPoint);
        nodeGroups.set(nodeId, group);
      });

      nodeLabelRef.current = Array.from(nodeGroups.entries()).map(
        ([nodeId, connectionPoints]) => {
          const voltage = nodeVoltages[String(nodeId)];
          const label = new FabricText(
            buildNodeLabelText(
              nodeId,
              typeof voltage === "number" ? voltage : null
            ),
            {
              fontSize: 12,
              fontWeight: "600",
              fill: "#0f172a",
              stroke: "#ffffff",
              strokeWidth: 3,
              textAlign: "center",
              lineHeight: 1.1,
              selectable: false,
              evented: false,
              hasControls: false,
              hasBorders: false,
              hoverCursor: "default",
              objectCaching: false,
              excludeFromExport: true,
            }
          );
          (label as any).isSimulationOverlay = true;

          return {
            nodeId,
            voltage: typeof voltage === "number" ? voltage : null,
            label,
            connectionPoints,
          };
        }
      );

      nodeLabelRef.current.forEach(({ label }) => targetCanvas.add(label));
    },
    []
  );

  const createCurrentLabels = useCallback(
    (targetCanvas: Canvas, nodeCurrents: Record<string, NodeCurrentEntry>) => {
      const resistorGroups = new Map<string, Group>();
      targetCanvas.getObjects().forEach((obj) => {
        const component = (obj as any).electricalComponent;
        if (component instanceof Resistor) {
          resistorGroups.set(component.name, obj as Group);
        }
      });

      currentLabelRef.current = Object.entries(nodeCurrents)
        .map(([componentName, entry]) => {
          const group = resistorGroups.get(componentName);
          if (!group) return null;
          const label = new FabricText(
            buildCurrentLabelText(componentName, entry),
            {
              fontSize: 11,
              fontWeight: "600",
              fill: entry.current >= 0 ? "#0f766e" : "#b45309",
              stroke: "#ffffff",
              strokeWidth: 3,
              textAlign: "center",
              lineHeight: 1.1,
              selectable: false,
              evented: false,
              hasControls: false,
              hasBorders: false,
              hoverCursor: "default",
              objectCaching: false,
              excludeFromExport: true,
            }
          );
          (label as any).isSimulationOverlay = true;

          return {
            componentName,
            current: entry.current,
            fromNode: entry.from_node,
            toNode: entry.to_node,
            label,
            group,
          };
        })
        .filter((entry): entry is CurrentLabel => Boolean(entry));

      currentLabelRef.current.forEach(({ label }) => targetCanvas.add(label));
    },
    []
  );

  const rebuildSimulationOverlays = useCallback(() => {
    if (!canvas || !simulationResults || isHydratingRef.current) return;
    const nodeMap = lastNodeMapRef.current;
    if (!nodeMap) return;

    clearSimulationOverlays(canvas);

    if (showNodeLabels) {
      createNodeLabels(canvas, nodeMap, simulationResults.node_voltages);
      updateNodeLabelPositions();
    }

    if (showCurrentLabels) {
      createCurrentLabels(canvas, simulationResults.node_currents ?? {});
      updateCurrentLabelPositions();
    }

    canvas.requestRenderAll();
  }, [
    canvas,
    simulationResults,
    showNodeLabels,
    showCurrentLabels,
    clearSimulationOverlays,
    createNodeLabels,
    createCurrentLabels,
    updateNodeLabelPositions,
    updateCurrentLabelPositions,
  ]);

  const handleClearResults = useCallback(() => {
    if (!canvas) return;
    clearSimulationOverlays(canvas);
    lastNodeMapRef.current = null;
    setSimulationResults(null);
    setIsResultsStale(false);
  }, [canvas, clearSimulationOverlays]);

  useEffect(() => {
    setSimulationResults(null);
    setIsResultsStale(false);
    lastNodeMapRef.current = null;
    if (canvas) {
      clearSimulationOverlays(canvas);
    }
  }, [circuitId, canvas, clearSimulationOverlays]);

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
          // Initialize component counter after loading to prevent duplicate names
          initializeComponentCounter(canvas);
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

  useEffect(() => {
    if (!canvas) return;
    if (!simulationResults) {
      clearSimulationOverlays(canvas);
      return;
    }
    rebuildSimulationOverlays();
  }, [
    canvas,
    simulationResults,
    showNodeLabels,
    showCurrentLabels,
    clearSimulationOverlays,
    rebuildSimulationOverlays,
  ]);

  useEffect(() => {
    if (!canvas || !simulationResults) return;
    const overlayOpacity = isResultsStale ? 0.5 : 1;
    nodeLabelRef.current.forEach(({ label }) => label.set({ opacity: overlayOpacity }));
    currentLabelRef.current.forEach(({ label }) => label.set({ opacity: overlayOpacity }));
    canvas.requestRenderAll();
  }, [canvas, simulationResults, isResultsStale]);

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
      lastNodeMapRef.current = nodeMap;
      setSimulationResults(results);
      setIsResultsStale(false);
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
            updateOverlayPositions();
            updateWiresForGroup(
              obj as Group,
              canvas,
              simStateRef.current.wires,
            );
            markResultsStale();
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
  }, [canvas, toggleRouteMode, shouldIgnoreKeyEvent, updateOverlayPositions, markResultsStale]);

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
      if ((obj as any).isSimulationOverlay) return;

      if ((obj as any).electricalComponent) {
        registerGroupConnectionPoints(obj as Group, state.connectionPointMap);
      }
      if (obj instanceof ElectricalWire) {
        state.wires.add(obj);
      }
      markResultsStale();
    };

    const handleObjectRemoved = (e: any) => {
      if (isHydratingRef.current) return;
      const obj = e.target;
      if (!obj) return;
      if ((obj as any).isSimulationOverlay) return;

      if (obj instanceof ElectricalWire) {
        cleanupWire(obj, state);
      }
      if ((obj as any).electricalComponent) {
        removeConnectedWires(obj as Group, canvas, state);
        unregisterGroupConnectionPoints(obj as Group, state.connectionPointMap);
      }
      markResultsStale();
    };

    const handleObjectMoving = (e: any) => {
      if (isHydratingRef.current) return;
      const target = e.target;
      if (!target || !(target as any).electricalComponent) return;
      updateOverlayPositions();
      updateWiresForGroup(target as Group, canvas, state.wires);
      markResultsStale();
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
  }, [
    canvas,
    isDrawingWire,
    currentWire,
    wireStartConnectionPoint,
    routeMode,
    markResultsStale,
    updateOverlayPositions,
  ]);

  const nodeVoltageEntries = useMemo(() => {
    if (!simulationResults) return [];
    return Object.entries(simulationResults.node_voltages)
      .filter(([key]) => NODE_KEY_PATTERN.test(key))
      .map(([key, voltage]) => ({ nodeId: Number(key), voltage }))
      .sort((a, b) => a.nodeId - b.nodeId);
  }, [simulationResults]);

  const terminalVoltageEntries = useMemo(() => {
    if (!simulationResults) return [];
    return Object.entries(simulationResults.node_voltages)
      .filter(([key]) => !NODE_KEY_PATTERN.test(key))
      .map(([key, voltage]) => ({ key, voltage }))
      .sort((a, b) =>
        a.key.localeCompare(b.key, undefined, {
          numeric: true,
          sensitivity: "base",
        })
      );
  }, [simulationResults]);

  const currentEntries = useMemo(() => {
    if (!simulationResults) return [];
    return Object.entries(simulationResults.node_currents ?? {})
      .map(([name, entry]) => ({ name, ...entry }))
      .sort((a, b) =>
        a.name.localeCompare(b.name, undefined, {
          numeric: true,
          sensitivity: "base",
        })
      );
  }, [simulationResults]);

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
            onClick={() => setIsDCSweepModalOpen(true)}
            disabled={!canvas}
            className={styles.headerButton}
          >
            DC Sweep
          </button>
          <button
            onClick={() => setIsTransientModalOpen(true)}
            disabled={!canvas}
            className={styles.headerButton}
          >
            Transient Analysis
          </button>
          <button
            onClick={() => setIsACSweepModalOpen(true)}
            disabled={!canvas}
            className={styles.headerButton}
          >
            AC Sweep
          </button>
          <button
            onClick={handleRunSimulation}
            disabled={isRunningSimulation}
            className={styles.runSimulationButton}
          >
            {isRunningSimulation ? "Running..." : "Run DC Operating Point"}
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
          <aside className={styles.electricalResultsPanel}>
            <div className={styles.resultsHeader}>
              <div>
                <div className={styles.resultsTitle}>Simulation Results</div>
                <div className={styles.resultsSubtitle}>DC operating point</div>
              </div>
              <div className={styles.resultsHeaderActions}>
                {isResultsStale && (
                  <span className={styles.resultsBadge}>Stale</span>
                )}
                <button
                  type="button"
                  className={styles.resultsClearButton}
                  onClick={handleClearResults}
                >
                  Clear
                </button>
              </div>
            </div>
            <div className={styles.resultsSummary}>
              <span className={styles.resultsChip}>
                Nodes: {nodeVoltageEntries.length}
              </span>
              <span className={styles.resultsChip}>
                Currents: {currentEntries.length}
              </span>
              {terminalVoltageEntries.length > 0 && (
                <span className={styles.resultsChip}>
                  Terminals: {terminalVoltageEntries.length}
                </span>
              )}
            </div>
            <div className={styles.resultsToggles}>
              <label className={styles.resultsToggle}>
                <input
                  type="checkbox"
                  checked={showNodeLabels}
                  onChange={(event) => setShowNodeLabels(event.target.checked)}
                />
                <span>Show node labels</span>
              </label>
              <label className={styles.resultsToggle}>
                <input
                  type="checkbox"
                  checked={showCurrentLabels}
                  onChange={(event) =>
                    setShowCurrentLabels(event.target.checked)
                  }
                />
                <span>Show current labels</span>
              </label>
            </div>
            <div className={styles.resultsSection}>
              <div className={styles.resultsSectionTitle}>Node Voltages</div>
              <div className={styles.nodeVoltageGrid}>
                {nodeVoltageEntries.length ? (
                  nodeVoltageEntries.map(({ nodeId, voltage }) => (
                    <div key={nodeId} className={styles.nodeVoltageItem}>
                      <span
                        className={
                          nodeId === 0
                            ? styles.nodeLabelGround
                            : styles.nodeLabel
                        }
                      >
                        {nodeId === 0 ? "GND" : `N${nodeId}`}
                      </span>
                      <span className={styles.nodeVoltageValue}>
                        {formatVoltage(voltage)}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className={styles.resultsEmpty}>
                    No node voltages returned.
                  </div>
                )}
              </div>
            </div>
            <div className={styles.resultsSection}>
              <div className={styles.resultsSectionTitle}>Resistor Currents</div>
              <div className={styles.currentList}>
                {currentEntries.length ? (
                  currentEntries.map((entry) => {
                    const direction = getCurrentDirection(entry);
                    const currentClass =
                      entry.current >= 0
                        ? styles.currentValuePositive
                        : styles.currentValueNegative;
                    return (
                      <div key={entry.name} className={styles.currentItem}>
                        <div className={styles.currentName}>{entry.name}</div>
                        <div className={styles.currentMeta}>
                          <span
                            className={`${styles.currentValue} ${currentClass}`}
                          >
                            {formatCurrentMagnitude(entry.current)}
                          </span>
                          <span className={styles.currentDirection}>
                            {direction.from} -&gt; {direction.to}
                          </span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className={styles.resultsEmpty}>
                    No resistor currents returned.
                  </div>
                )}
              </div>
              <div className={styles.resultsNote}>
                Direction is based on the sign of the current.
              </div>
            </div>
            {terminalVoltageEntries.length > 0 && (
              <div className={styles.resultsSection}>
                <div className={styles.resultsSectionTitle}>
                  Component Terminals
                </div>
                <div className={styles.terminalList}>
                  {terminalVoltageEntries.map(({ key, voltage }) => (
                    <div key={key} className={styles.terminalItem}>
                      <span className={styles.terminalKey}>
                        {formatTerminalKey(key)}
                      </span>
                      <span className={styles.terminalValue}>
                        {formatVoltage(voltage)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        )}
      </main>
      <ElectricalSideBar 
        canvas={canvas} 
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
      />
      <DCSweepModal
        isOpen={isDCSweepModalOpen}
        onClose={() => setIsDCSweepModalOpen(false)}
        canvas={canvas}
        onSuccess={(plotBase64) => {
          setDCSweepPlotBase64(plotBase64);
          setIsDCSweepModalOpen(false);
          setIsDCSweepResultModalOpen(true);
        }}
      />
      <DCSweepResultModal
        isOpen={isDCSweepResultModalOpen}
        onClose={() => setIsDCSweepResultModalOpen(false)}
        plotBase64={dcSweepPlotBase64 || ""}
      />
      <TransientModal
        isOpen={isTransientModalOpen}
        onClose={() => setIsTransientModalOpen(false)}
        canvas={canvas}
        onSuccess={(plotBase64) => {
          setTransientPlotBase64(plotBase64);
          setIsTransientModalOpen(false);
          setIsTransientResultModalOpen(true);
        }}
      />
      <TransientResultModal
        isOpen={isTransientResultModalOpen}
        onClose={() => setIsTransientResultModalOpen(false)}
        plotBase64={transientPlotBase64 || ""}
      />
      <ACSweepModal
        isOpen={isACSweepModalOpen}
        onClose={() => setIsACSweepModalOpen(false)}
        canvas={canvas}
        onSuccess={(plotBase64) => {
          setACSweepPlotBase64(plotBase64);
          setIsACSweepModalOpen(false);
          setIsACSweepResultModalOpen(true);
        }}
      />
      <ACSweepResultModal
        isOpen={isACSweepResultModalOpen}
        onClose={() => setIsACSweepResultModalOpen(false)}
        plotBase64={acSweepPlotBase64 || ""}
      />
    </div>
  );
}

export default Page;
