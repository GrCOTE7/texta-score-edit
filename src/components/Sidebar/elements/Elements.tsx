import { useEditor } from "../../../editor/useEditor";
import type { NoteDuration } from "../../../editor/model";
import "../sidebar.css";

const DURATIONS: { value: NoteDuration; label: string; symbol: string }[] = [
  { value: "whole", label: "Ronde", symbol: "𝅝" },
  { value: "half", label: "Blanche", symbol: "𝅗𝅥" },
  { value: "quarter", label: "Noire", symbol: "𝅘𝅥" },
  { value: "eighth", label: "Croche", symbol: "𝅘𝅥𝅮" },
];

export default function Elements() {
  const {
    score,
    noteDuration,
    setNoteDuration,
    activeTool,
    setActiveTool,
    restMode,
    setRestMode,
    selectedElementId,
    setSelectedElementId,
    updateScore,
  } = useEditor();
  const beatsPerMeasure =
    (score.timeNumerator * 4) / score.timeDenominator;
  const durationBeats: Record<NoteDuration, number> = {
    whole: 4,
    half: 2,
    quarter: 1,
    eighth: 0.5,
  };
  const toolHelp: Record<typeof activeTool, string> = {
    select: "Cliquez sur une note pour la sélectionner, puis faites-la glisser pour la déplacer.",
    edit: "Cliquez sur la portée pour écrire. Faites glisser une note existante pour la déplacer.",
    eraser: "Cliquez sur une note ou un silence pour l’effacer.",
    scissors: "Cliquez sur une note pour la scinder en deux. La croche est la durée minimale.",
    duplicate: "Sélectionnez une note, puis cliquez sur la portée pour placer sa copie.",
  };

  function deleteSelected() {
    if (!selectedElementId) return;
    updateScore((current) => ({
      ...current,
      elements: current.elements.filter(
        (element) => element.id !== selectedElementId,
      ),
    }));
    setSelectedElementId(null);
  }

  return (
    <section className="content-page" aria-labelledby="elements-title">
      <div>
        <p className="eyebrow">ÉCRITURE</p>
        <h2 id="elements-title">Éléments</h2>
      </div>
      <fieldset className="duration-picker">
        <legend>Durée à placer</legend>
        {DURATIONS.map(({ value, label, symbol }) => (
          <button
            key={value}
            type="button"
            className={noteDuration === value ? "symbol-option selected" : "symbol-option"}
            aria-pressed={noteDuration === value}
            disabled={durationBeats[value] > beatsPerMeasure}
            onClick={() => setNoteDuration(value)}
          >
            <span className="symbol-glyph" aria-hidden="true">{symbol}</span>
            <span>{label}</span>
          </button>
        ))}
      </fieldset>

      <button
        type="button"
        className={restMode ? "toggle-option selected" : "toggle-option"}
        aria-pressed={restMode}
        onClick={() => setRestMode((enabled) => !enabled)}
      >
        <span className="symbol-glyph" aria-hidden="true">𝄽</span>
        {restMode ? "Mode silence activé" : "Placer un silence"}
      </button>

      <div className="helper-card" aria-live="polite">
        <strong>Outil actif</strong>
        <span>{toolHelp[activeTool]}</span>
        <span>
          Déplacement fin : flèches du clavier · octave : Maj + ↑/↓ ·
          duplication : Ctrl/Cmd + D · suppression : Suppr
        </span>
        Les durées trop longues pour la mesure sont désactivées.
      </div>
      {activeTool !== "edit" && (
        <button
          type="button"
          className="quiet-button"
          onClick={() => setActiveTool("edit")}
        >
          Revenir à l’écriture
        </button>
      )}
      <button
        type="button"
        className="danger-button"
        onClick={deleteSelected}
        disabled={!selectedElementId}
      >
        Supprimer la sélection
      </button>
    </section>
  );
}
