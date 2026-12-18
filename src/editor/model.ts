export type Clef = "treble" | "bass";
export type NoteDuration = "whole" | "half" | "quarter" | "eighth";
export type PageSize = "A4" | "A3" | "A5";
export type SidebarTab = "property" | "page" | "view" | "elements";
export type EditorTool = "select" | "edit" | "eraser" | "scissors" | "duplicate";

export interface ScoreElement {
  id: string;
  measure: number;
  beat: number;
  step: number;
  duration: NoteDuration;
  rest: boolean;
}

export interface ScoreDocument {
  title: string;
  tempo: number;
  timeNumerator: number;
  timeDenominator: number;
  clef: Clef;
  keySignature: string;
  measureCount: number;
  pageSize: PageSize;
  orientation: "portrait" | "landscape";
  elements: ScoreElement[];
  referenceImage?: string;
}

export const MAX_MEASURES = 32;

export const INITIAL_SCORE: ScoreDocument = {
  title: "Nouvelle partition",
  tempo: 100,
  timeNumerator: 4,
  timeDenominator: 4,
  clef: "treble",
  keySignature: "Do majeur",
  measureCount: 1,
  pageSize: "A4",
  orientation: "portrait",
  elements: [],
};

const VALID_KEYS = [
  "Do majeur",
  "Sol majeur",
  "Ré majeur",
  "La majeur",
  "Mi majeur",
  "Fa majeur",
  "Sib majeur",
  "La mineur",
  "Mi mineur",
  "Ré mineur",
];
export const DURATION_IN_BEATS: Record<NoteDuration, number> = {
  whole: 4,
  half: 2,
  quarter: 1,
  eighth: 0.5,
};
const SAFE_IMAGE_DATA_URL =
  /^data:image\/(?:png|jpeg|webp|gif|bmp|avif);base64,/i;

export function isScoreDocument(value: unknown): value is ScoreDocument {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<ScoreDocument>;
  if (
    typeof candidate.title !== "string" ||
    candidate.title.length > 100 ||
    typeof candidate.tempo !== "number" ||
    !Number.isFinite(candidate.tempo) ||
    candidate.tempo < 30 ||
    candidate.tempo > 300 ||
    !Number.isInteger(candidate.timeNumerator) ||
    Number(candidate.timeNumerator) < 1 ||
    Number(candidate.timeNumerator) > 12 ||
    ![2, 4, 8].includes(Number(candidate.timeDenominator)) ||
    (candidate.clef !== "treble" && candidate.clef !== "bass") ||
    !VALID_KEYS.includes(String(candidate.keySignature)) ||
    !Number.isInteger(candidate.measureCount) ||
    Number(candidate.measureCount) < 1 ||
    Number(candidate.measureCount) > MAX_MEASURES ||
    !["A4", "A3", "A5"].includes(String(candidate.pageSize)) ||
    (candidate.orientation !== "portrait" &&
      candidate.orientation !== "landscape") ||
    !Array.isArray(candidate.elements) ||
    candidate.elements.length > 4096 ||
    (candidate.referenceImage !== undefined &&
      (typeof candidate.referenceImage !== "string" ||
        candidate.referenceImage.length > 8_000_000 ||
        !SAFE_IMAGE_DATA_URL.test(candidate.referenceImage)))
  ) {
    return false;
  }

  const beatsPerMeasure =
    (Number(candidate.timeNumerator) * 4) /
    Number(candidate.timeDenominator);
  const ids = new Set<string>();

  return candidate.elements.every((element) => {
    if (
      !isScoreElement(element) ||
      element.measure >= Number(candidate.measureCount) ||
      element.beat * 2 !== Math.round(element.beat * 2) ||
      element.beat + DURATION_IN_BEATS[element.duration] > beatsPerMeasure
    ) {
      return false;
    }

    if (ids.has(element.id)) return false;
    ids.add(element.id);
    return true;
  });
}

function isScoreElement(value: unknown): value is ScoreElement {
  if (typeof value !== "object" || value === null) return false;
  const element = value as Partial<ScoreElement>;

  return (
    typeof element.id === "string" &&
    element.id.length > 0 &&
    element.id.length <= 100 &&
    Number.isInteger(element.measure) &&
    Number(element.measure) >= 0 &&
    Number.isFinite(element.beat) &&
    Number(element.beat) >= 0 &&
    Number.isInteger(element.step) &&
    Number(element.step) >= -14 &&
    Number(element.step) <= 24 &&
    ["whole", "half", "quarter", "eighth"].includes(
      String(element.duration),
    ) &&
    typeof element.rest === "boolean"
  );
}
