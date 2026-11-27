/**
 * Non-Maximum Suppression (NMS) for filtering overlapping detection candidates.
 */

export interface CandidateBox {
  x: number;      // top-left x
  y: number;      // top-left y
  width: number;
  height: number;
  confidence: number;
  classId: number;
}

export function computeIoU(a: CandidateBox, b: CandidateBox): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);

  const interWidth = Math.max(0, x2 - x1);
  const interHeight = Math.max(0, y2 - y1);
  const interArea = interWidth * interHeight;

  if (interArea <= 0) return 0;

  const areaA = a.width * a.height;
  const areaB = b.width * b.height;
  const unionArea = areaA + areaB - interArea;

  return unionArea > 0 ? interArea / unionArea : 0;
}

export function applyNMS(
  candidates: CandidateBox[],
  iouThreshold = 0.45,
  maxOutputBoxes = 20
): CandidateBox[] {
  // Sort candidates by confidence descending
  const sorted = [...candidates].sort((a, b) => b.confidence - a.confidence);
  const selected: CandidateBox[] = [];

  for (const box of sorted) {
    if (selected.length >= maxOutputBoxes) break;

    let shouldSelect = true;
    for (const chosen of selected) {
      // Suppress only if same class and IoU exceeds threshold
      if (chosen.classId === box.classId) {
        const iou = computeIoU(box, chosen);
        if (iou > iouThreshold) {
          shouldSelect = false;
          break;
        }
      }
    }

    if (shouldSelect) {
      selected.push(box);
    }
  }

  return selected;
}
