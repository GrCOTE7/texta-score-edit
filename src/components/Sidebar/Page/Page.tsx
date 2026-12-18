import { useEditor } from "../../../editor/useEditor";
import "../sidebar.css";

export default function Page() {
  const { score, updateScore } = useEditor();

  return (
    <section className="content-page" aria-labelledby="page-title">
      <div>
        <p className="eyebrow">MISE EN PAGE</p>
        <h2 id="page-title">Format de page</h2>
      </div>
      <label className="field">
        <span>Orientation</span>
        <select
          value={score.orientation}
          onChange={(event) =>
            updateScore((current) => ({
              ...current,
              orientation: event.target.value as typeof current.orientation,
            }))
          }
        >
          <option value="portrait">Portrait</option>
          <option value="landscape">Paysage</option>
        </select>
      </label>
      <label className="field">
        <span>Format papier</span>
        <select
          value={score.pageSize}
          onChange={(event) =>
            updateScore((current) => ({
              ...current,
              pageSize: event.target.value as typeof current.pageSize,
            }))
          }
        >
          <option value="A4">A4</option>
          <option value="A3">A3</option>
          <option value="A5">A5</option>
        </select>
      </label>
      <p className="helper-text">
        Le format est appliqué à la page et à l’image exportée.
      </p>
      {score.referenceImage && (
        <div className="helper-card">
          Image de référence chargée
          <button
            type="button"
            className="quiet-button"
            onClick={() =>
              updateScore((current) => {
                const next = { ...current };
                delete next.referenceImage;
                return next;
              })
            }
          >
            Retirer l’image
          </button>
        </div>
      )}
    </section>
  );
}
