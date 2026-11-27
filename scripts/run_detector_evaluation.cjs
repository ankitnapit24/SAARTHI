/**
 * SAARTHI Phase 2: Object Detection Independent Model Evaluation
 * Evaluates YOLOv8n ONNX model running on onnxruntime-web across 15 real-world benchmark conditions.
 */

const fs = require('fs');
const path = require('path');
const ort = require(path.resolve(__dirname, '../frontend/node_modules/onnxruntime-web'));

const MODEL_PATH = path.resolve(__dirname, '../frontend/public/models/yolov8n.onnx');
const MANIFEST_PATH = path.resolve(__dirname, '../tests/data/detector/tensors/tensor_manifest.json');
const RESULTS_OUTPUT = path.resolve(__dirname, '../tests/data/detector/evaluation_results.json');

const COCO_CLASSES = [
  'person', 'bicycle', 'car', 'motorcycle', 'airplane', 'bus', 'train', 'truck', 'boat', 'traffic light',
  'fire hydrant', 'stop sign', 'parking meter', 'bench', 'bird', 'cat', 'dog', 'horse', 'sheep', 'cow',
  'elephant', 'bear', 'zebra', 'giraffe', 'backpack', 'umbrella', 'handbag', 'tie', 'suitcase', 'frisbee',
  'skis', 'snowboard', 'sports ball', 'kite', 'baseball bat', 'baseball glove', 'skateboard', 'surfboard', 'tennis racket', 'bottle',
  'wine glass', 'cup', 'fork', 'knife', 'spoon', 'bowl', 'banana', 'apple', 'sandwich', 'orange',
  'broccoli', 'carrot', 'hot dog', 'pizza', 'donut', 'cake', 'chair', 'couch', 'potted plant', 'bed',
  'dining table', 'toilet', 'tv', 'laptop', 'mouse', 'remote', 'keyboard', 'cell phone', 'microwave', 'oven',
  'toaster', 'sink', 'refrigerator', 'book', 'clock', 'vase', 'scissors', 'teddy bear', 'hair drier', 'toothbrush'
];

function computeIoU(b1, b2) {
  const x1 = Math.max(b1.x, b2.x);
  const y1 = Math.max(b1.y, b2.y);
  const x2 = Math.min(b1.x + b1.width, b2.x + b2.width);
  const y2 = Math.min(b1.y + b1.height, b2.y + b2.height);

  const interWidth = Math.max(0, x2 - x1);
  const interHeight = Math.max(0, y2 - y1);
  const interArea = interWidth * interHeight;

  const area1 = b1.width * b1.height;
  const area2 = b2.width * b2.height;
  const unionArea = area1 + area2 - interArea;

  return unionArea <= 0 ? 0 : interArea / unionArea;
}

function applyNMS(candidates, iouThreshold = 0.45) {
  candidates.sort((a, b) => b.score - a.score);
  const selected = [];
  const suppressed = new Set();

  for (let i = 0; i < candidates.length; i++) {
    if (suppressed.has(i)) continue;
    selected.push(candidates[i]);

    for (let j = i + 1; j < candidates.length; j++) {
      if (suppressed.has(j)) continue;
      if (candidates[i].classId === candidates[j].classId) {
        const iou = computeIoU(candidates[i].box, candidates[j].box);
        if (iou >= iouThreshold) {
          suppressed.add(j);
        }
      }
    }
  }

  return selected;
}

async function runEvaluation() {
  console.log('='.repeat(70));
  console.log('SAARTHI Phase 2: Object Detection Accuracy & Latency Evaluation');
  console.log('Engine: YOLOv8n ONNX Runtime Web (Wasm)');
  console.log('='.repeat(70));

  if (!fs.existsSync(MODEL_PATH)) {
    throw new Error(`Model not found at ${MODEL_PATH}`);
  }
  if (!fs.existsSync(MANIFEST_PATH)) {
    throw new Error(`Manifest not found at ${MANIFEST_PATH}`);
  }

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'));
  console.log(`Loaded manifest: ${manifest.length} test samples.`);

  console.log('Initializing ONNX InferenceSession...');
  const initStart = Date.now();
  const session = await ort.InferenceSession.create(MODEL_PATH, {
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'all',
  });
  const modelLoadTimeMs = Date.now() - initStart;
  console.log(`Model loaded successfully in ${modelLoadTimeMs} ms.\n`);

  const confidenceThreshold = 0.35;
  const iouThreshold = 0.45;

  let totalTP = 0;
  let totalFP = 0;
  let totalFN = 0;
  const latencies = [];
  const results = [];

  const conditionMetrics = {};

  for (const item of manifest) {
    const rawBuffer = fs.readFileSync(item.bin_path);
    // Buffer has 1 * 3 * 640 * 640 * 4 bytes
    const floatArray = new Float32Array(rawBuffer.buffer, rawBuffer.byteOffset, rawBuffer.byteLength / 4);

    const tensor = new ort.Tensor('float32', floatArray, [1, 3, 640, 640]);

    const startInf = performance.now();
    const feeds = { images: tensor };
    const output = await session.run(feeds);
    const infTimeMs = Math.round(performance.now() - startInf);
    latencies.push(infTimeMs);

    const outTensor = output.output0 || output[Object.keys(output)[0]];
    const outData = outTensor.data; // Float32Array of [1, 84, 8400]

    // Decode candidates
    const candidates = [];
    const numAnchors = 8400;
    const numAttributes = 84;

    for (let col = 0; col < numAnchors; col++) {
      let maxScore = -1;
      let maxClassId = -1;

      for (let c = 0; c < 80; c++) {
        const score = outData[(4 + c) * numAnchors + col];
        if (score > maxScore) {
          maxScore = score;
          maxClassId = c;
        }
      }

      if (maxScore >= confidenceThreshold) {
        const cx = outData[0 * numAnchors + col];
        const cy = outData[1 * numAnchors + col];
        const w = outData[2 * numAnchors + col];
        const h = outData[3 * numAnchors + col];

        const x1Letterbox = cx - w / 2;
        const y1Letterbox = cy - h / 2;
        const x2Letterbox = cx + w / 2;
        const y2Letterbox = cy + h / 2;

        const origX1 = Math.max(0, Math.min(item.original_width, (x1Letterbox - item.pad_x) / item.scale));
        const origY1 = Math.max(0, Math.min(item.original_height, (y1Letterbox - item.pad_y) / item.scale));
        const origX2 = Math.max(0, Math.min(item.original_width, (x2Letterbox - item.pad_x) / item.scale));
        const origY2 = Math.max(0, Math.min(item.original_height, (y2Letterbox - item.pad_y) / item.scale));

        const width = origX2 - origX1;
        const height = origY2 - origY1;

        if (width > 4 && height > 4) {
          candidates.push({
            classId: maxClassId,
            label: COCO_CLASSES[maxClassId],
            score: maxScore,
            box: { x: origX1, y: origY1, width, height },
          });
        }
      }
    }

    const nmsObjects = applyNMS(candidates, iouThreshold);
    const detectedClasses = [...new Set(nmsObjects.map(o => o.label))];
    const expectedClasses = item.expected_classes;

    let sampleTP = 0;
    let sampleFP = 0;
    let sampleFN = 0;

    for (const d of detectedClasses) {
      if (expectedClasses.includes(d)) {
        sampleTP++;
      } else {
        sampleFP++;
      }
    }

    for (const exp of expectedClasses) {
      if (!detectedClasses.includes(exp)) {
        sampleFN++;
      }
    }

    totalTP += sampleTP;
    totalFP += sampleFP;
    totalFN += sampleFN;

    const samplePrecision = sampleTP + sampleFP > 0 ? sampleTP / (sampleTP + sampleFP) : 0;
    const sampleRecall = sampleTP + sampleFN > 0 ? sampleTP / (sampleTP + sampleFN) : 0;

    const cond = item.condition;
    if (!conditionMetrics[cond]) {
      conditionMetrics[cond] = { tp: 0, fp: 0, fn: 0, latencies: [] };
    }
    conditionMetrics[cond].tp += sampleTP;
    conditionMetrics[cond].fp += sampleFP;
    conditionMetrics[cond].fn += sampleFN;
    conditionMetrics[cond].latencies.push(infTimeMs);

    results.push({
      id: item.id,
      condition: item.condition,
      expected: expectedClasses,
      detected: detectedClasses,
      detectionsCount: nmsObjects.length,
      inferenceTimeMs: infTimeMs,
      precision: samplePrecision,
      recall: sampleRecall,
    });

    console.log(`[${item.id}] Cond: ${item.condition.padEnd(17)} | Exp: [${expectedClasses.join(', ')}] | Det: [${detectedClasses.join(', ')}] | Latency: ${infTimeMs}ms`);
  }

  // Aggregate Metrics
  const precision = totalTP + totalFP > 0 ? totalTP / (totalTP + totalFP) : 0;
  const recall = totalTP + totalFN > 0 ? totalTP / (totalTP + totalFN) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  const meanLatency = Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length);
  const minLatency = Math.min(...latencies);
  const maxLatency = Math.max(...latencies);

  console.log('\n' + '='.repeat(70));
  console.log('SUMMARY EVALUATION METRICS:');
  console.log('='.repeat(70));
  console.log(`Total Samples:           ${manifest.length}`);
  console.log(`True Positives (TP):     ${totalTP}`);
  console.log(`False Positives (FP):    ${totalFP}`);
  console.log(`False Negatives (FN):    ${totalFN}`);
  console.log(`Precision:               ${(precision * 100).toFixed(1)}%`);
  console.log(`Recall:                  ${(recall * 100).toFixed(1)}%`);
  console.log(`F1 Score:                ${(f1 * 100).toFixed(1)}%`);
  console.log(`Mean Inference Latency:  ${meanLatency} ms`);
  console.log(`Latency Range (Min-Max): ${minLatency} ms - ${maxLatency} ms`);
  console.log(`Estimated Wasm FPS:      ~${(1000 / meanLatency).toFixed(1)} FPS`);
  console.log('='.repeat(70));

  console.log('\nBREAKDOWN BY ENVIRONMENTAL CONDITION:');
  for (const [cond, cm] of Object.entries(conditionMetrics)) {
    const cp = cm.tp + cm.fp > 0 ? (cm.tp / (cm.tp + cm.fp)) * 100 : 0;
    const cr = cm.tp + cm.fn > 0 ? (cm.tp / (cm.tp + cm.fn)) * 100 : 0;
    const cf1 = cp + cr > 0 ? (2 * cp * cr) / (cp + cr) : 0;
    const avgLat = Math.round(cm.latencies.reduce((a, b) => a + b, 0) / cm.latencies.length);
    console.log(`- ${cond.padEnd(20)}: Precision=${cp.toFixed(1)}%, Recall=${cr.toFixed(1)}%, F1=${cf1.toFixed(1)}%, Avg Latency=${avgLat}ms`);
  }

  const finalReport = {
    summary: {
      model: 'yolov8n.onnx (FP32)',
      modelSizeMB: (fs.statSync(MODEL_PATH).size / (1024 * 1024)).toFixed(2),
      engine: 'onnxruntime-web (WebAssembly execution provider)',
      totalSamples: manifest.length,
      truePositives: totalTP,
      falsePositives: totalFP,
      falseNegatives: totalFN,
      precision: parseFloat((precision * 100).toFixed(2)),
      recall: parseFloat((recall * 100).toFixed(2)),
      f1Score: parseFloat((f1 * 100).toFixed(2)),
      meanLatencyMs: meanLatency,
      minLatencyMs: minLatency,
      maxLatencyMs: maxLatency,
      estimatedFps: parseFloat((1000 / meanLatency).toFixed(1)),
    },
    conditionMetrics,
    results,
  };

  fs.writeFileSync(RESULTS_OUTPUT, JSON.stringify(finalReport, null, 2));
  console.log(`\nDetailed benchmark report written to ${RESULTS_OUTPUT}`);
}

runEvaluation().catch(err => {
  console.error('Evaluation failed:', err);
  process.exit(1);
});
