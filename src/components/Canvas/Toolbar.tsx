import { useEditor } from "../../editor/useEditor";
import type { EditorTool } from "../../editor/model";
import "./toolbar.css";

interface ToolbarProps {
  onAddMeasure: () => void;
  canAddMeasure: boolean;
}

const TOOLS: { id: EditorTool; label: string; icon: string }[] = [
  { id: "select", label: "Sélectionner et déplacer", icon: "↖" },
  { id: "edit", label: "Écrire ou modifier", icon: "✎" },
  { id: "eraser", label: "Gomme", icon: "⌫" },
  { id: "scissors", label: "Ciseaux : scinder une note dès la noire", icon: "✂" },
  { id: "duplicate", label: "Dupliquer à l’emplacement choisi", icon: "⧉" },
];

export default function Toolbar({ onAddMeasure, canAddMeasure }: ToolbarProps) {
  const { activeTool, setActiveTool } = useEditor();

  return (
    <div className="canvas-toolbar">
      <div className="tool-group" role="toolbar" aria-label="Outils de partition">
        {TOOLS.map(({ id, label, icon }) => (
          <button
            key={id}
            type="button"
            className={activeTool === id ? "tool-button active" : "tool-button"}
            aria-label={label}
            aria-pressed={activeTool === id}
            title={label}
            onClick={() => setActiveTool(id)}
          >
            <span aria-hidden="true">{icon}</span>
          </button>
        ))}
      </div>
      <span className="toolbar-divider" aria-hidden="true" />
      <button
        type="button"
        className="add-measure-button"
        title={canAddMeasure ? "Ajouter une mesure" : "Limite de mesures atteinte"}
        disabled={!canAddMeasure}
        onClick={onAddMeasure}
      >
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" />
        </svg>
        Ajouter une mesure
      </button>
    </div>
  );
}
