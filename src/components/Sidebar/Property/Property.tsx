import { useEffect, useState } from "react";
import { useEditor } from "../../../editor/useEditor";
import type { NoteDuration } from "../../../editor/model";
import "../sidebar.css";

const KEYS = [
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
const DURATION_BEATS: Record<NoteDuration, number> = {
  whole: 4,
  half: 2,
  quarter: 1,
  eighth: 0.5,
};

export default function Property() {
  const {
    score,
    updateScore,
    selectedElementId,
    setSelectedElementId,
  } = useEditor();
  const [tempoText, setTempoText] = useState(String(score.tempo));

  useEffect(() => {
    setTempoText(String(score.tempo));
  }, [score.tempo]);

  function changeMeter(timeNumerator: number, timeDenominator: number) {
    const beatsPerMeasure = (timeNumerator * 4) / timeDenominator;
    const invalidNotes = score.elements.filter(
      (element) =>
        element.beat + DURATION_BEATS[element.duration] > beatsPerMeasure,
    );
    if (
      invalidNotes.length > 0 &&
      !window.confirm(
        "Cette mesure est trop courte pour certaines notes. Les notes concernées seront supprimées. Continuer ?",
      )
    ) {
      return;
    }

    updateScore((current) => ({
      ...current,
      timeNumerator,
      timeDenominator,
      elements: current.elements.filter(
        (element) =>
          element.beat + DURATION_BEATS[element.duration] <= beatsPerMeasure,
      ),
    }));
    if (invalidNotes.some((element) => element.id === selectedElementId)) {
      setSelectedElementId(null);
    }
  }

  return (
    <section className="content-page" aria-labelledby="properties-title">
      <div>
        <p className="eyebrow">DOCUMENT</p>
        <h2 id="properties-title">Partition</h2>
      </div>

      <label className="field">
        <span>Titre</span>
        <input
          type="text"
          value={score.title}
          maxLength={100}
          onChange={(event) =>
            updateScore((current) => ({ ...current, title: event.target.value }))
          }
        />
      </label>

      <label className="field">
        <span>Clé</span>
        <select
          value={score.clef}
          onChange={(event) =>
            updateScore((current) => ({
              ...current,
              clef: event.target.value as typeof current.clef,
            }))
          }
        >
          <option value="treble">Clé de sol</option>
          <option value="bass">Clé de fa</option>
        </select>
      </label>

      <label className="field">
        <span>Tonalité</span>
        <select
          value={score.keySignature}
          onChange={(event) =>
            updateScore((current) => ({
              ...current,
              keySignature: event.target.value,
            }))
          }
        >
          {KEYS.map((key) => (
            <option key={key}>{key}</option>
          ))}
        </select>
      </label>

      <div className="field-row">
        <label className="field">
          <span>Mesure</span>
          <select
            value={score.timeNumerator}
            onChange={(event) =>
              changeMeter(
                Number(event.target.value),
                score.timeDenominator,
              )
            }
          >
            {[2, 3, 4, 5, 6, 7, 9, 12].map((beats) => (
              <option key={beats} value={beats}>{beats}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Unité</span>
          <select
            value={score.timeDenominator}
            onChange={(event) =>
              changeMeter(
                score.timeNumerator,
                Number(event.target.value),
              )
            }
          >
            {[2, 4, 8].map((unit) => (
              <option key={unit} value={unit}>{unit}</option>
            ))}
          </select>
        </label>
      </div>

      <label className="field">
        <span>Tempo <small>(BPM)</small></span>
        <input
          type="number"
          min={30}
          max={300}
          value={tempoText}
          onChange={(event) => setTempoText(event.target.value)}
          onBlur={() => {
            const tempo = Number(tempoText);
            if (!Number.isInteger(tempo) || tempo < 30 || tempo > 300) {
              window.alert("Le tempo doit être un nombre entier entre 30 et 300 BPM.");
              setTempoText(String(score.tempo));
              return;
            }
            if (tempo !== score.tempo) {
              updateScore((current) => ({ ...current, tempo }));
            }
          }}
        />
      </label>
    </section>
  );
}
