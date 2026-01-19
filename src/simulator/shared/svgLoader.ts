import { Rect, Group, FabricObject } from "fabric";
import * as fabric from "fabric";

// Extracted this from the digital simulator typeClasses
// And reusing it in both simulators + making code cleaner overall 
export async function loadSVGBodyOrFallback(
  componentKey: string | undefined,
  svgPaths: Record<string, string>,
  width: number,
  height: number,
  bodyColor: string,
  borderColor: string
): Promise<FabricObject> {
  // If no componentKey or no SVG path mapping, use Rect fallback
  if (!componentKey || !svgPaths[componentKey]) {
    return new Rect({
      left: 0,
      top: 0,
      width,
      height,
      fill: bodyColor,
      stroke: borderColor,
      strokeWidth: 2,
      rx: 4,
      ry: 4,
      originX: "left",
      originY: "top",
    });
  }

  // Try to load SVG using Fabric.js v7 Promise-based API
  const svgPath = svgPaths[componentKey];
  console.log(`Attempting to load SVG: ${svgPath}`);
  
  // Step 1: Fetch SVG as string (we control headers/auth/retry)
  return fetch(svgPath)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Failed to fetch SVG: ${response.statusText}`);
      }
      return response.text();
    })
    .then(async (svgString) => {
      // Step 2: Use loadSVGFromString with Promise API (v7 style)
      // Returns Promise<SVGParsingOutput> with { objects, options, elements, allElements }
      const parsing = await fabric.loadSVGFromString(svgString, undefined, {
        crossOrigin: "anonymous",
      });

      const { objects, options: svgOpts } = parsing;

      console.log(`SVG parsed successfully: ${objects.length} objects`, { 
        options: svgOpts,
        objectsValid: objects.every((o: any) => o && typeof (o as any)._set === 'function')
      });

      // Validate and filter objects - remove nulls and verify Fabric instances
      if (!Array.isArray(objects) || objects.length === 0) {
        throw new Error("SVG parsed but no objects returned");
      }

      // Filter out nulls and verify all objects are valid Fabric instances
      const validObjects = objects.filter((obj) => {
        if (!obj) return false;
        if (typeof (obj as any)._set !== 'function') {
          console.error(`Invalid Fabric object:`, obj);
          return false;
        }
        return true;
      }) as FabricObject[];

      if (validObjects.length === 0) {
        throw new Error("SVG parsed but no valid Fabric objects found");
      }

      console.log(`Filtered to ${validObjects.length} valid objects from ${objects.length} total`);

      // Step 3: Group into single object using fabric.util.groupSVGElements
      let svgGroup: FabricObject;
      if (validObjects.length === 1) {
        svgGroup = validObjects[0] as FabricObject;
      } else {
        // Use fabric.util.groupSVGElements (official way per v7 docs)
        if (fabric.util && typeof fabric.util.groupSVGElements === 'function') {
          svgGroup = fabric.util.groupSVGElements(validObjects, svgOpts) as FabricObject;
        } else {
          // Fallback: create Group manually (shouldn't happen in v7)
          svgGroup = new Group(validObjects, {
            left: 0,
            top: 0,
            originX: "left",
            originY: "top",
          });
        }
      }

      if (!svgGroup) {
        throw new Error("Failed to create SVG group");
      }

      console.log("SVG group created:", svgGroup, { 
        width: svgGroup.width, 
        height: svgGroup.height,
        viewBoxWidth: svgOpts?.viewBoxWidth,
        viewBoxHeight: svgOpts?.viewBoxHeight
      });

      // Step 4: Normalize position and size
      svgGroup.set({
        left: 0,
        top: 0,
        originX: "left",
        originY: "top",
        selectable: false,
        evented: false, // Don't intercept clicks - connection points handle that
      });

      // Step 5: Scale to target dimensions 
      // Use viewBox dimensions from options if available, otherwise use group dimensions
      const svgWidth = svgOpts?.viewBoxWidth ?? svgGroup.width ?? width;
      const svgHeight = svgOpts?.viewBoxHeight ?? svgGroup.height ?? height;

      console.log(`SVG dimensions: ${svgWidth}x${svgHeight}, target: ${width}x${height}`);

      if (svgWidth && svgHeight && (svgWidth !== width || svgHeight !== height)) {
        const scaleX = width / svgWidth;
        const scaleY = height / svgHeight;
        svgGroup.scaleX = scaleX;
        svgGroup.scaleY = scaleY;
      }

      // Step 6: Update coordinates for proper rendering
      if (typeof svgGroup.setCoords === 'function') {
        svgGroup.setCoords();
      }

      return svgGroup;
    })
    .catch((error) => {
      // On error, fallback to Rect
      console.warn(`Failed to load SVG for ${componentKey}, using Rect fallback:`, error);
      return new Rect({
        left: 0,
        top: 0,
        width,
        height,
        fill: bodyColor,
        stroke: borderColor,
        strokeWidth: 2,
        rx: 4,
        ry: 4,
        originX: "left",
        originY: "top",
      });
    });
}
