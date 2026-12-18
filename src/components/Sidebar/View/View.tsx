import { useEditor } from "../../../editor/useEditor";
import "../sidebar.css";

export default function View() {
  const { darkMode, setDarkMode, zoom, setZoom } = useEditor();

  return (
    <section className="content-page" aria-labelledby="view-title">
      <div>
        <p className="eyebrow">ESPACE DE TRAVAIL</p>
        <h2 id="view-title">Affichage</h2>
      </div>

      <label className="switch-row">
        <span>Mode sombre</span>
        <input
          type="checkbox"
          checked={darkMode}
          onChange={(event) => setDarkMode(event.target.checked)}
        />
      </label>

      <label className="field">
        <span>Zoom <small>{Math.round(zoom * 100)} %</small></span>
        <input
          type="range"
          min={0.4}
          max={1.5}
          step={0.1}
          value={zoom}
          onChange={(event) => setZoom(Number(event.target.value))}
        />
      </label>
    </section>
  );
}
