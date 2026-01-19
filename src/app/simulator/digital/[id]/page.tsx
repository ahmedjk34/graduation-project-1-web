"use client";

import React, { useCallback, useEffect, useRef, useState, use } from "react";
import { Canvas, Group } from "fabric";
import axios from "axios";
import {
  createWire,
  deleteActiveObjectsFromCanvas,
  getPinWireStartingPoint,
  rotateActiveObjects,
} from "@/utils/fabricJSUtils";
import { setupCanvas } from "@/simulator/shared/canvasSetup";
import { importCanvasData, exportCanvasData } from "@/simulator/shared/canvasSerialization";
import {
  exportCanvasAsJson,
  saveCircuitToDB,
} from "@/simulator/shared/circuitPageUtils";
import styles from "@/styles/simulation-page.module.css";
import DigitalSideBar from "@/components/simulation/DigitalSideBar";
import { FaPlus } from "react-icons/fa";
import {
  Clock,
  Pin,
  Wire,
  PushButton,
  ToggleSwitch,
} from "@/simulator/digital/typeClasses";
import type { Circuit } from "@/types";
import {
  SimulationState,
  runSimulation,
  registerGroupPins,
  unregisterGroupPins,
  cleanupWire,
  removeConnectedWires,
  updateWiresForGroup,
} from "@/simulator/digital/simulationHelpers";
import { WireRouteMode } from "@/simulator/shared/wireRouting";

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
  const [currentWire, setCurrentWire] = useState<Wire | null>(null);
  const [wireStartPin, setWireStartPin] = useState<Pin | null>(null);

  // Simulation State (refs for performance - no re-renders needed)
  const simStateRef = useRef<SimulationState>({
    pinMap: new Map(),
    wires: new Set(),
    inputDrivers: new Map(),
  });
  const activePushButtonRef = useRef<PushButton | null>(null);
  const scheduledRef = useRef(false);
  const isEvaluatingRef = useRef(false);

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

  // Simulation trigger (debounced via requestAnimationFrame)
  const scheduleSimulation = () => {
    if (scheduledRef.current || !canvas || isHydratingRef.current) return;
    scheduledRef.current = true;
    requestAnimationFrame(() => {
      scheduledRef.current = false;
      isEvaluatingRef.current = true;
      runSimulation(canvas, simStateRef.current);
      isEvaluatingRef.current = false;
    });
  };

  const rebuildSimulationState = useCallback((targetCanvas: Canvas) => {
    const state = simStateRef.current;
    state.pinMap.clear();
    state.wires.clear();
    state.inputDrivers.clear();

    targetCanvas.getObjects().forEach((obj) => {
      if ((obj as any).digitalComponent) {
        registerGroupPins(obj as Group, state.pinMap);
      }
      if (obj instanceof Wire) {
        state.wires.add(obj);
        const toPinId = obj.getToPinId();
        if (toPinId) {
          state.inputDrivers.set(toPinId, obj);
        }
      }
    });
  }, []);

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

  const handleExportJson = () => {
    if (!canvas) return;
    exportCanvasAsJson(canvas, "digital", circuitId, circuitName);
  };

  const handleSave = async () => {
    if (!canvas || !circuitId || !circuit) return;
    setIsSaving(true);
    try {
      const updatedCircuit = await saveCircuitToDB(
        canvas,
        circuitId,
        circuit,
        "digital"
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
      const circuitData = exportCanvasData(canvas, "digital");
      const templateName = `${circuitName || "Untitled"} Template`;

      await axios.post("/api/simulator/templates", {
        name: templateName,
        circuit_data: circuitData,
        type: "digital",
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

    importCanvasData(canvas, pendingCircuitData, "digital", {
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

  // Event listener for delete key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isHydratingRef.current) return;
      deleteActiveObjectsFromCanvas(e, canvas);
      if (shouldIgnoreKeyEvent(e)) return;
      if (
        rotateActiveObjects(e, canvas, {
          onRotate: (obj) => {
            if (!canvas || !(obj as any).digitalComponent) return;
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

  // Pin change callback (for Clock ticks, etc.)
  useEffect(() => {
    Pin.onAnyPinChange = () => {
      if (!isEvaluatingRef.current) scheduleSimulation();
    };
    return () => {
      Pin.onAnyPinChange = undefined;
    };
  }, [canvas]);

  // Canvas Event Handlers
  useEffect(() => {
    if (!canvas) return;
    const state = simStateRef.current;

    const resolvePinTarget = (opt: any): Pin | null => {
      const candidates = [
        ...(Array.isArray(opt?.subTargets) ? opt.subTargets : []),
        opt?.target,
      ].filter(Boolean);
      const target = candidates.find(
        (item: any) => item?.isPin || item?.isPinHitbox
      );
      if (!target) return null;
      if (target.isPin) return target as Pin;
      const ref = (target as any).pinRef;
      return ref?.isPin ? (ref as Pin) : null;
    };

    const cancelWireDrawing = () => {
      if (currentWire) canvas.remove(currentWire);
      setCurrentWire(null);
      setWireStartPin(null);
      setIsDrawingWire(false);
      canvas.selection = true;
    };

    const finalizeWire = (endPin: Pin) => {
      if (!currentWire || !wireStartPin) return;

      const fromPoint = getPinWireStartingPoint(wireStartPin);
      const toPoint = getPinWireStartingPoint(endPin);
      currentWire.updateOrthogonalPath(fromPoint, toPoint, routeMode);
      currentWire.set({ evented: true, selectable: true });
      currentWire.setCoords();

      // Use Wire's connect method instead of setWireData
      currentWire.connect(wireStartPin.pinId, endPin.pinId);
      state.wires.add(currentWire);
      state.inputDrivers.set(endPin.pinId, currentWire);

      setCurrentWire(null);
      setWireStartPin(null);
      setIsDrawingWire(false);
      canvas.selection = true;
      scheduleSimulation();
    };

    const handleMouseDown = (opt: any) => {
      if (isHydratingRef.current) return;
      const pin = resolvePinTarget(opt);

      // Clicked on a pin?
      if (pin) {
        if (!isDrawingWire) {
          // Start wire from output pin only
          if (pin.pinType !== "output") return;
          const { x, y } = getPinWireStartingPoint(pin);
          const wire = createWire(x, y);
          wire.setRouteMode(routeMode);
          wire.set({ evented: false, selectable: false });
          setCurrentWire(wire);
          setWireStartPin(pin);
          setIsDrawingWire(true);
          canvas.selection = false;
          canvas.add(wire);
          canvas.requestRenderAll();
          return;
        }

        // End wire on input pin
        if (pin.pinType !== "input") {
          cancelWireDrawing();
          return;
        }
        // Block if input already has a driver
        if (state.inputDrivers.has(pin.pinId)) {
          cancelWireDrawing();
          return;
        }
        finalizeWire(pin);
        return;
      }

      // Clicked elsewhere while drawing? Cancel
      if (isDrawingWire) {
        cancelWireDrawing();
        return;
      }

      // Component interactions
      const component = (opt.target as any)?.digitalComponent;
      if (!component) return;

      if (component instanceof ToggleSwitch) {
        component.toggleValue();
        scheduleSimulation();
      } else if (component instanceof PushButton) {
        component.pressButton();
        activePushButtonRef.current = component;
        scheduleSimulation();
      } else if (component instanceof Clock) {
        component.isRunning ? component.stop() : component.start();
        scheduleSimulation();
      }
    };

    const handleMouseMove = (opt: any) => {
      if (isHydratingRef.current) return;
      if (!isDrawingWire || !currentWire || !wireStartPin) return;
      const pointer = opt.scenePoint ?? opt.pointer;
      if (!pointer) return;
      const fromPoint = getPinWireStartingPoint(wireStartPin);
      currentWire.updateOrthogonalPath(
        fromPoint,
        { x: pointer.x, y: pointer.y },
        routeMode
      );
      canvas.requestRenderAll();
    };

    const handleMouseUp = () => {
      if (isHydratingRef.current) return;
      const btn = activePushButtonRef.current;
      if (!btn) return;
      btn.releaseButton();
      activePushButtonRef.current = null;
      scheduleSimulation();
    };

    const handleObjectAdded = (e: any) => {
      if (isHydratingRef.current) return;
      const obj = e.target;
      if (!obj) return;

      if ((obj as any).digitalComponent) {
        registerGroupPins(obj as Group, state.pinMap);
        const comp = (obj as any).digitalComponent;
        if (comp instanceof Clock && !comp.isRunning) comp.start();
        scheduleSimulation();
      }
      if (obj instanceof Wire) {
        state.wires.add(obj);
        scheduleSimulation();
      }
    };

    const handleObjectRemoved = (e: any) => {
      if (isHydratingRef.current) return;
      const obj = e.target;
      if (!obj) return;

      if (obj instanceof Wire) {
        cleanupWire(obj, state);
        scheduleSimulation();
      }
      if ((obj as any).digitalComponent) {
        const comp = (obj as any).digitalComponent;
        if (comp instanceof Clock) comp.destroy();
        removeConnectedWires(obj as Group, canvas, state);
        unregisterGroupPins(obj as Group, state.pinMap);
        scheduleSimulation();
      }
    };

    const handleObjectMoving = (e: any) => {
      if (isHydratingRef.current) return;
      const target = e.target;
      if (!target || !(target as any).digitalComponent) return;
      updateWiresForGroup(target as Group, canvas, state.wires);
    };

    canvas.getObjects().forEach((obj) => {
      if ((obj as any).digitalComponent) {
        registerGroupPins(obj as Group, state.pinMap);
      }
      if (obj instanceof Wire) {
        state.wires.add(obj);
      }
    });

    canvas.on("mouse:down", handleMouseDown);
    canvas.on("mouse:move", handleMouseMove);
    canvas.on("mouse:up", handleMouseUp);
    canvas.on("object:added", handleObjectAdded);
    canvas.on("object:removed", handleObjectRemoved);
    canvas.on("object:moving", handleObjectMoving);
    canvas.on("object:scaling", handleObjectMoving);
    canvas.on("object:modified", handleObjectMoving);

    return () => {
      canvas.off("mouse:down", handleMouseDown);
      canvas.off("mouse:move", handleMouseMove);
      canvas.off("mouse:up", handleMouseUp);
      canvas.off("object:added", handleObjectAdded);
      canvas.off("object:removed", handleObjectRemoved);
      canvas.off("object:moving", handleObjectMoving);
      canvas.off("object:scaling", handleObjectMoving);
      canvas.off("object:modified", handleObjectMoving);
    };
  }, [canvas, isDrawingWire, currentWire, wireStartPin, routeMode]);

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
      </main>
      <DigitalSideBar 
        canvas={canvas} 
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
      />
    </div>
  );
}

export default Page;
