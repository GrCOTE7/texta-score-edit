import { isScoreDocument } from "./model";
import type { ScoreDocument } from "./model";

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function serializeScoreXml(score: ScoreDocument) {
  const elements = score.elements
    .map(
      (element) =>
        `    <element id="${escapeXml(element.id)}" measure="${element.measure}" beat="${element.beat}" step="${element.step}" duration="${element.duration}" rest="${element.rest}" />`,
    )
    .join("\n");
  const referenceImage = score.referenceImage
    ? `\n  <reference-image>${escapeXml(score.referenceImage)}</reference-image>`
    : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<score version="1">
  <title>${escapeXml(score.title)}</title>
  <tempo>${score.tempo}</tempo>
  <time-numerator>${score.timeNumerator}</time-numerator>
  <time-denominator>${score.timeDenominator}</time-denominator>
  <clef>${score.clef}</clef>
  <key-signature>${escapeXml(score.keySignature)}</key-signature>
  <measure-count>${score.measureCount}</measure-count>
  <page-size>${score.pageSize}</page-size>
  <orientation>${score.orientation}</orientation>
  <elements>
${elements}
  </elements>${referenceImage}
</score>
`;
}

function childText(root: Element, name: string) {
  const children = Array.from(root.children).filter(
    (child) => child.tagName === name,
  );
  if (children.length !== 1) {
    throw new Error(`Le champ XML « ${name} » est absent ou dupliqué.`);
  }
  return children[0].textContent ?? "";
}

function parseScoreElement(node: Element): unknown {
  const id = node.getAttribute("id");
  const measureText = node.getAttribute("measure");
  const beatText = node.getAttribute("beat");
  const stepText = node.getAttribute("step");
  const duration = node.getAttribute("duration");
  const rest = node.getAttribute("rest");
  if (
    id === null ||
    measureText === null ||
    beatText === null ||
    stepText === null ||
    duration === null ||
    (rest !== "true" && rest !== "false")
  ) {
    throw new Error("Un élément XML contient des attributs manquants ou invalides.");
  }

  return {
    id,
    measure: Number(measureText),
    beat: Number(beatText),
    step: Number(stepText),
    duration,
    rest: rest === "true",
  };
}

export function parseScoreXml(xml: string): ScoreDocument {
  if (/<!DOCTYPE/i.test(xml)) {
    throw new Error("Les déclarations DOCTYPE ne sont pas autorisées.");
  }

  const document = new DOMParser().parseFromString(xml, "application/xml");
  const root = document.documentElement;
  if (
    document.querySelector("parsererror") ||
    root.tagName !== "score" ||
    root.getAttribute("version") !== "1"
  ) {
    throw new Error("Le fichier XML n’est pas une partition .score valide.");
  }

  const elementsNodes = Array.from(root.children).filter(
    (child) => child.tagName === "elements",
  );
  if (elementsNodes.length !== 1) {
    throw new Error("La liste d’éléments est absente ou dupliquée dans le fichier .score.");
  }
  const [elementsNode] = elementsNodes;

  const elements = Array.from(elementsNode.children).map((child) => {
    if (child.tagName !== "element") {
      throw new Error("Le fichier .score contient un élément inconnu.");
    }
    return parseScoreElement(child);
  });
  const imageNodes = Array.from(root.children).filter(
    (child) => child.tagName === "reference-image",
  );
  if (imageNodes.length > 1) {
    throw new Error("L’image de référence est dupliquée dans le fichier .score.");
  }
  const referenceImage = imageNodes[0]?.textContent ?? undefined;
  const candidate: unknown = {
    title: childText(root, "title"),
    tempo: Number(childText(root, "tempo")),
    timeNumerator: Number(childText(root, "time-numerator")),
    timeDenominator: Number(childText(root, "time-denominator")),
    clef: childText(root, "clef"),
    keySignature: childText(root, "key-signature"),
    measureCount: Number(childText(root, "measure-count")),
    pageSize: childText(root, "page-size"),
    orientation: childText(root, "orientation"),
    elements,
    ...(referenceImage === undefined ? {} : { referenceImage }),
  };

  if (!isScoreDocument(candidate)) {
    throw new Error("Le contenu du fichier .score est invalide.");
  }
  return candidate;
}

export function parseScoreFile(text: string, fileName: string) {
  const isLegacyJson =
    fileName.toLowerCase().endsWith(".json") || text.trimStart().startsWith("{");
  if (!isLegacyJson) return parseScoreXml(text);

  const candidate: unknown = JSON.parse(text);
  if (!isScoreDocument(candidate)) {
    throw new Error("Le fichier JSON ne contient pas une partition valide.");
  }
  return candidate;
}
