import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from "react";
import Toolbar from "./Toolbar";
import { useEditor } from "../../editor/useEditor";
import {
  MAX_MEASURES,
  type NoteDuration,
  type ScoreElement,
} from "../../editor/model";
import "./canvas.css";

const STAFF_TOP = 220;
const STAFF_LINE_SPACING = 12;
const FIRST_MEASURE_INSET = 80;
const MIN_MEASURE_WIDTH = 185;
const CANVAS_HEIGHTS = { A4: 1123, A3: 1587, A5: 794 };
const CANVAS_WIDTHS = { A4: 794, A3: 1123, A5: 559 };
const DURATION_BEATS: Record<NoteDuration, number> = {
  whole: 4,
  half: 2,
  quarter: 1,
  eighth: 0.5,
};
const SPLIT_DURATION: Partial<Record<NoteDuration, NoteDuration>> = {
  whole: "half",
  half: "quarter",
  quarter: "eighth",
};
const REST_SYMBOLS: Record<NoteDuration, string> = {
  whole: "𝄻",
  half: "𝄼",
  quarter: "𝄽",
  eighth: "𝄾",
};

function getPageDimensions(
  pageSize: keyof typeof CANVAS_WIDTHS,
  orientation: "portrait" | "landscape",
) {
  const width = CANVAS_WIDTHS[pageSize];
  const height = CANVAS_HEIGHTS[pageSize];
  return orientation === "portrait"
    ? { width, height }
    : { width: height, height: width };
}

function getMeasureWidth(pageWidth: number, measureCount: number) {
  return Math.max(
    MIN_MEASURE_WIDTH,
    (pageWidth - 120) / Math.min(measureCount, 4),
  );
}

function getElementPosition(
  element: ScoreElement,
  measureWidth: number,
  beatsPerMeasure: number,
) {
  const duration = DURATION_BEATS[element.duration];
  const inset = element.measure === 0 ? FIRST_MEASURE_INSET : 0;
  const usableWidth = measureWidth - inset;
  return {
    x:
      60 +
      element.measure * measureWidth +
      inset +
      (element.beat + duration / 2) * (usableWidth / beatsPerMeasure),
    y: STAFF_TOP + 4 * STAFF_LINE_SPACING - element.step * 6,
  };
}

function getPlacement(
  x: number,
  y: number,
  measureWidth: number,
  measureCount: number,
  beatsPerMeasure: number,
  duration: NoteDuration,
) {
  const localX = x - 60;
  const measure = Math.floor(localX / measureWidth);
  const positionInMeasure = localX - measure * measureWidth;
  const inset = measure === 0 ? FIRST_MEASURE_INSET : 0;

  if (
    measure < 0 ||
    measure >= measureCount ||
    positionInMeasure < inset ||
    y < STAFF_TOP - 24 ||
    y > STAFF_TOP + 4 * STAFF_LINE_SPACING + 24
  ) {
    return null;
  }

  const usableWidth = measureWidth - inset;
  const beats = (positionInMeasure - inset) / (usableWidth / beatsPerMeasure);
  const durationBeats = DURATION_BEATS[duration];
  if (durationBeats > beatsPerMeasure) return null;

  return {
    measure,
    beat: Math.max(
      0,
      Math.min(
        beatsPerMeasure - durationBeats,
        Math.round((beats - durationBeats / 2) * 2) / 2,
      ),
    ),
    step: Math.max(
      -14,
      Math.min(
        24,
        Math.round((STAFF_TOP + 4 * STAFF_LINE_SPACING - y) / 6),
      ),
    ),
  };
}

function findElementAt(
  elements: ScoreElement[],
  x: number,
  y: number,
  measureWidth: number,
  beatsPerMeasure: number,
) {
  return elements
    .map((element) => ({
      element,
      position: getElementPosition(element, measureWidth, beatsPerMeasure),
    }))
    .filter(
      ({ position }) =>
        Math.hypot(position.x - x, position.y - y) < 16,
    )
    .sort(
      (left, right) =>
        Math.hypot(left.position.x - x, left.position.y - y) -
        Math.hypot(right.position.x - x, right.position.y - y),
    )[0]?.element;
}

function drawScore(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pageWidth: number,
  measureWidth: number,
  score: ReturnType<typeof useEditor>["score"],
  selectedElementId: string | null,
  referenceImage: HTMLImageElement | null,
  dragPreview: ScoreElement | null,
) {
  const beatsPerMeasure =
    (score.timeNumerator * 4) / score.timeDenominator;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);

  if (referenceImage) {
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.drawImage(referenceImage, 0, 0, pageWidth, height);
    ctx.restore();
  }

  ctx.fillStyle = "#222";
  ctx.textAlign = "center";
  ctx.font = "600 26px Inter, sans-serif";
  ctx.fillText(score.title || "Sans titre", pageWidth / 2, 70);
  ctx.font = "14px Inter, sans-serif";
  ctx.fillText(
    `${score.tempo} BPM  ·  ${score.keySignature}`,
    pageWidth / 2,
    98,
  );
  ctx.textAlign = "left";
  ctx.font = "16px Inter, sans-serif";
  ctx.fillText(
    `${score.timeNumerator}/${score.timeDenominator}`,
    128,
    STAFF_TOP + 22,
  );
  ctx.font = "60px serif";
  ctx.fillText(score.clef === "treble" ? "𝄞" : "𝄢", 88, STAFF_TOP + 54);

  const staffStart = 60;
  const staffEnd = staffStart + score.measureCount * measureWidth;
  ctx.strokeStyle = "#242424";
  ctx.lineWidth = 1.2;

  for (let measure = 0; measure < score.measureCount; measure++) {
    const x = staffStart + measure * measureWidth;
    for (let line = 0; line < 5; line++) {
      const y = STAFF_TOP + line * STAFF_LINE_SPACING;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + measureWidth, y);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(x, STAFF_TOP - 4);
    ctx.lineTo(x, STAFF_TOP + 4 * STAFF_LINE_SPACING + 4);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(staffEnd, STAFF_TOP - 4);
  ctx.lineTo(staffEnd, STAFF_TOP + 4 * STAFF_LINE_SPACING + 4);
  ctx.stroke();

  const baseDegree = score.clef === "treble" ? 2 : 4;
  const baseOctave = score.clef === "treble" ? 4 : 2;
  const noteNames = ["C", "D", "E", "F", "G", "A", "B"];
  const keyAccidentals: Record<string, string[]> = {
    "Sol majeur": ["F#"],
    "Ré majeur": ["F#", "C#"],
    "La majeur": ["F#", "C#", "G#"],
    "Mi majeur": ["F#", "C#", "G#", "D#"],
    "Fa majeur": ["Bb"],
    "Sib majeur": ["Bb", "Eb"],
    "Mi mineur": ["F#"],
    "Ré mineur": ["Bb"],
  };
  const alteredNotes = keyAccidentals[score.keySignature] ?? [];
  const accidentalByNote = new Map<string, string>(
    alteredNotes.map((note) => [note[0], note.slice(1)]),
  );

  for (const original of score.elements) {
    const element =
      dragPreview?.id === original.id ? dragPreview : original;
    const { x, y } = getElementPosition(element, measureWidth, beatsPerMeasure);
    const degree = baseDegree + element.step;
    const octave = baseOctave + Math.floor(degree / 7);
    const noteName = noteNames[((degree % 7) + 7) % 7];

    if (selectedElementId === element.id) {
      ctx.beginPath();
      ctx.fillStyle = "rgba(91, 82, 214, 0.16)";
      ctx.arc(x, y, 15, 0, Math.PI * 2);
      ctx.fill();
    }

    if (element.rest) {
      ctx.fillStyle = "#171717";
      ctx.textAlign = "center";
      ctx.font = "30px serif";
      ctx.fillText(REST_SYMBOLS[element.duration], x, STAFF_TOP + 34);
      continue;
    }

    const ledgerSteps: number[] = [];
    for (let ledger = -2; ledger >= element.step; ledger -= 2) {
      ledgerSteps.push(ledger);
    }
    for (let ledger = 6; ledger <= element.step; ledger += 2) {
      ledgerSteps.push(ledger);
    }
    for (const ledger of ledgerSteps) {
      const ledgerY = STAFF_TOP + 4 * STAFF_LINE_SPACING - ledger * 6;
      ctx.beginPath();
      ctx.moveTo(x - 11, ledgerY);
      ctx.lineTo(x + 11, ledgerY);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.ellipse(x, y, 8, 5.5, -0.25, 0, Math.PI * 2);
    ctx.fillStyle = element.duration === "whole" || element.duration === "half"
      ? "#fff"
      : "#171717";
    ctx.fill();
    ctx.strokeStyle = "#171717";
    ctx.stroke();

    if (element.duration !== "whole") {
      ctx.beginPath();
      ctx.moveTo(x + 7, y);
      ctx.lineTo(x + 7, y - 32);
      ctx.stroke();
      if (element.duration === "eighth") {
        ctx.beginPath();
        ctx.moveTo(x + 7, y - 32);
        ctx.quadraticCurveTo(x + 21, y - 24, x + 12, y - 16);
        ctx.stroke();
      }
    }

    ctx.fillStyle = "#555";
    ctx.font = "10px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      `${noteName}${accidentalByNote.get(noteName) ?? ""}${octave}`,
      x,
      STAFF_TOP + 82,
    );
  }

  ctx.textAlign = "left";
  ctx.fillStyle = "#666";
  ctx.font = "12px Inter, sans-serif";
  ctx.fillText(`${score.measureCount} mesure(s)`, 60, height - 34);
}

export default function ScoreCanvas() {
  const {
    score,
    updateScore,
    canvasRef,
    selectedElementId,
    setSelectedElementId,
    setActiveTool,
    setZoom,
    noteDuration,
    activeTool,
    restMode,
    zoom,
  } = useEditor();
  const page = getPageDimensions(score.pageSize, score.orientation);
  const measureWidth = getMeasureWidth(page.width, score.measureCount);
  const width = Math.max(
    page.width,
    60 + score.measureCount * measureWidth + 60,
  );
  const height = page.height;
  const hasAutoFitted = useRef(false);
  const draggingRef = useRef<{ id: string; changed: boolean } | null>(null);
  const dragPreviewRef = useRef<ScoreElement | null>(null);
  const suppressClickRef = useRef(false);
  const [dragPreview, setDragPreview] = useState<ScoreElement | null>(null);
  const [toolMessage, setToolMessage] = useState("");
  const beatsPerMeasure =
    (score.timeNumerator * 4) / score.timeDenominator;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let image: HTMLImageElement | null = null;
    const render = () =>
      drawScore(
        ctx,
        width,
        height,
        page.width,
        measureWidth,
        score,
        selectedElementId,
        image,
        dragPreview,
      );

    let cancelled = false;
    if (score.referenceImage) {
      image = new Image();
      image.onload = () => {
        if (!cancelled) render();
      };
      image.onerror = () => {
        image = null;
        if (!cancelled) render();
      };
      image.src = score.referenceImage;
    } else {
      render();
    }
    return () => {
      cancelled = true;
    };
  }, [
    canvasRef,
    height,
    dragPreview,
    measureWidth,
    page.width,
    score,
    selectedElementId,
    width,
  ]);

  useEffect(() => {
    if (hasAutoFitted.current) return;
    const availableWidth = canvasRef.current?.parentElement?.clientWidth;
    if (!availableWidth) return;

    hasAutoFitted.current = true;
    setZoom(Math.max(0.4, Math.min(1, (availableWidth - 24) / width)));
  }, [canvasRef, setZoom, width]);

  function getCanvasPoint(event: PointerEvent<HTMLCanvasElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * (event.currentTarget.width / bounds.width),
      y: (event.clientY - bounds.top) * (event.currentTarget.height / bounds.height),
    };
  }

  function handlePointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (activeTool !== "select" && activeTool !== "edit") return;
    const point = getCanvasPoint(event);
    const element = findElementAt(
      score.elements,
      point.x,
      point.y,
      measureWidth,
      beatsPerMeasure,
    );
    if (!element) return;

    draggingRef.current = { id: element.id, changed: false };
    dragPreviewRef.current = element;
    setDragPreview(element);
    setSelectedElementId(element.id);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const dragging = draggingRef.current;
    if (!dragging) return;
    const source = score.elements.find((element) => element.id === dragging.id);
    if (!source) return;

    const point = getCanvasPoint(event);
    const placement = getPlacement(
      point.x,
      point.y,
      measureWidth,
      score.measureCount,
      beatsPerMeasure,
      source.duration,
    );
    if (!placement) return;

    const preview = { ...source, ...placement };
    dragging.changed ||= (
      preview.measure !== source.measure ||
      preview.beat !== source.beat ||
      preview.step !== source.step
    );
    dragPreviewRef.current = preview;
    setDragPreview(preview);
  }

  function finishPointerDrag(event: PointerEvent<HTMLCanvasElement>) {
    const dragging = draggingRef.current;
    const preview = dragPreviewRef.current;
    if (dragging?.changed && preview) {
      updateScore((current) => ({
        ...current,
        elements: current.elements.map((element) =>
          element.id === preview.id ? preview : element,
        ),
      }));
      setSelectedElementId(preview.id);
      suppressClickRef.current = true;
    }

    draggingRef.current = null;
    dragPreviewRef.current = null;
    setDragPreview(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function cancelPointerDrag() {
    draggingRef.current = null;
    dragPreviewRef.current = null;
    setDragPreview(null);
  }

  function handleCanvasClick(event: MouseEvent<HTMLCanvasElement>) {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    setToolMessage("");
    const bounds = event.currentTarget.getBoundingClientRect();
    const scaleX = event.currentTarget.width / bounds.width;
    const scaleY = event.currentTarget.height / bounds.height;
    const clickX = (event.clientX - bounds.left) * scaleX;
    const clickY = (event.clientY - bounds.top) * scaleY;
    const hit = findElementAt(
      score.elements,
      clickX,
      clickY,
      measureWidth,
      beatsPerMeasure,
    );

    if (activeTool === "select") {
      setSelectedElementId(hit?.id ?? null);
      return;
    }

    if (activeTool === "eraser") {
      if (!hit) return setSelectedElementId(null);
      updateScore((current) => ({
        ...current,
        elements: current.elements.filter((element) => element.id !== hit.id),
      }));
      setSelectedElementId(null);
      return;
    }

    if (activeTool === "scissors") {
      if (!hit) return setSelectedElementId(null);
      const shorterDuration = SPLIT_DURATION[hit.duration];
      setSelectedElementId(hit.id);
      if (!shorterDuration) {
        setToolMessage("La croche est la durée minimale scindable.");
        return;
      }
      const secondElement = {
        ...hit,
        id: crypto.randomUUID(),
        duration: shorterDuration,
        beat: hit.beat + DURATION_BEATS[shorterDuration],
      };
      updateScore((current) => ({
        ...current,
        elements: current.elements.flatMap((element) =>
          element.id === hit.id
            ? [{ ...element, duration: shorterDuration }, secondElement]
            : [element],
        ),
      }));
      return;
    }

    if (activeTool === "duplicate") {
      if (hit) {
        setSelectedElementId(hit.id);
        return;
      }
      const source = score.elements.find(
        (element) => element.id === selectedElementId,
      );
      if (!source) {
        setToolMessage("Sélectionnez une note, puis choisissez son emplacement de copie.");
        return;
      }
      const placement = getPlacement(
        clickX,
        clickY,
        measureWidth,
        score.measureCount,
        beatsPerMeasure,
        source.duration,
      );
      if (!placement) return;
      const duplicate = {
        ...source,
        ...placement,
        id: crypto.randomUUID(),
      };
      updateScore((current) => ({
        ...current,
        elements: [...current.elements, duplicate],
      }));
      setSelectedElementId(duplicate.id);
      return;
    }

    if (hit) {
      setSelectedElementId(hit.id);
      return;
    }

    const placement = getPlacement(
      clickX,
      clickY,
      measureWidth,
      score.measureCount,
      beatsPerMeasure,
      noteDuration,
    );
    if (!placement) return;
    const element: ScoreElement = {
      id: crypto.randomUUID(),
      ...placement,
      step: restMode ? 0 : placement.step,
      duration: noteDuration,
      rest: restMode,
    };

    updateScore((current) => ({
      ...current,
      elements: [...current.elements, element],
    }));
    setSelectedElementId(element.id);
  }

  function addMeasure() {
    updateScore((current) => ({
      ...current,
      measureCount: Math.min(MAX_MEASURES, current.measureCount + 1),
    }));
  }

  const removeSelected = useCallback(() => {
    if (!selectedElementId) return;
    updateScore((current) => ({
      ...current,
      elements: current.elements.filter(
        (element) => element.id !== selectedElementId,
      ),
    }));
    setSelectedElementId(null);
  }, [selectedElementId, setSelectedElementId, updateScore]);

  const duplicateSelected = useCallback(() => {
    const source = score.elements.find(
      (element) => element.id === selectedElementId,
    );
    if (!source) return;

    let measure = source.measure;
    let beat = source.beat + DURATION_BEATS[source.duration];
    if (beat + DURATION_BEATS[source.duration] > beatsPerMeasure) {
      measure += 1;
      beat = 0;
    }
    if (measure >= score.measureCount) return;

    const duplicate = { ...source, id: crypto.randomUUID(), measure, beat };
    updateScore((current) => ({
      ...current,
      elements: [...current.elements, duplicate],
    }));
    setSelectedElementId(duplicate.id);
    setActiveTool("select");
  }, [
    beatsPerMeasure,
    score.elements,
    score.measureCount,
    selectedElementId,
    setActiveTool,
    setSelectedElementId,
    updateScore,
  ]);

  useEffect(() => {
    function handleEditorShortcut(event: KeyboardEvent) {
      if (
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          event.target.closest("input, select, textarea, button, audio, video"))
      ) {
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "d") {
        if (!selectedElementId) return;
        event.preventDefault();
        duplicateSelected();
        return;
      }

      if (event.key === "Backspace" || event.key === "Delete") {
        if (!selectedElementId) return;
        event.preventDefault();
        removeSelected();
        return;
      }

      const selected = score.elements.find(
        (element) => element.id === selectedElementId,
      );
      if (!selected) return;

      const changes: Partial<ScoreElement> = {};
      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        const direction = event.key === "ArrowUp" ? 1 : -1;
        changes.step = Math.max(
          -14,
          Math.min(24, selected.step + direction * (event.shiftKey ? 7 : 1)),
        );
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        const direction = event.key === "ArrowRight" ? 1 : -1;
        let measure = selected.measure;
        let beat = selected.beat + direction * 0.5;
        const maxBeat = beatsPerMeasure - DURATION_BEATS[selected.duration];
        if (beat < 0 && measure > 0) {
          measure -= 1;
          beat = maxBeat;
        } else if (beat > maxBeat && measure + 1 < score.measureCount) {
          measure += 1;
          beat = 0;
        }
        changes.measure = measure;
        changes.beat = Math.max(0, Math.min(maxBeat, beat));
      } else {
        return;
      }

      updateScore((current) => ({
        ...current,
        elements: current.elements.map((element) =>
          element.id === selected.id ? { ...element, ...changes } : element,
        ),
      }));
    }

    window.addEventListener("keydown", handleEditorShortcut);
    return () => window.removeEventListener("keydown", handleEditorShortcut);
  }, [
    beatsPerMeasure,
    duplicateSelected,
    removeSelected,
    score.elements,
    score.measureCount,
    selectedElementId,
    updateScore,
  ]);

  return (
    <div className="canvas-area">
      <Toolbar
        onAddMeasure={addMeasure}
        canAddMeasure={score.measureCount < MAX_MEASURES}
      />
      <div className="canvas-wrapper">
        <canvas
          ref={canvasRef}
          className="score-canvas"
          data-tool={activeTool}
          width={width}
          height={height}
          style={{ width: width * zoom, height: height * zoom }}
          aria-label={`Partition éditable, ${score.measureCount} mesure(s) — cliquez sur la portée pour ajouter une note`}
          onClick={handleCanvasClick}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishPointerDrag}
          onPointerCancel={cancelPointerDrag}
        />
      </div>
      <div className="canvas-status">
        <span>
          {selectedElementId
            ? "Élément sélectionné · Suppr. pour retirer"
            : `${score.timeNumerator}/${score.timeDenominator} · ${score.tempo} BPM`}
          {" · "}
          {score.measureCount} mesure(s)
        </span>
        {toolMessage && (
          <span className="tool-message" role="status">
            {toolMessage}
          </span>
        )}
        <button
          type="button"
          className="quiet-button"
          onClick={removeSelected}
          disabled={!selectedElementId}
        >
          Supprimer la sélection
        </button>
      </div>
    </div>
  );
}
