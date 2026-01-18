export type WirePoint = { x: number; y: number };
export type WireRouteMode = "horizontal" | "vertical";

export function buildOrthogonalPoints(
  start: WirePoint,
  end: WirePoint,
  horizontalFirst: boolean = true
): WirePoint[] {
  if (start.x === end.x || start.y === end.y) {
    return [
      { x: start.x, y: start.y },
      { x: end.x, y: end.y },
    ];
  }

  if (horizontalFirst) {
    const midX = start.x + (end.x - start.x) / 2;
    return [
      { x: start.x, y: start.y },
      { x: midX, y: start.y },
      { x: midX, y: end.y },
      { x: end.x, y: end.y },
    ];
  }

  const midY = start.y + (end.y - start.y) / 2;
  return [
    { x: start.x, y: start.y },
    { x: start.x, y: midY },
    { x: end.x, y: midY },
    { x: end.x, y: end.y },
  ];
}
