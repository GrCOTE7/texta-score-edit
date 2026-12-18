import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { INITIAL_SCORE } from "./model";
import { EditorContext } from "./context";
import type {
  EditorTool,
  NoteDuration,
  ScoreDocument,
  SidebarTab,
} from "./model";

const THEME_STORAGE_KEY = "texta-score-edit:theme";

export function EditorProvider({ children }: { children: ReactNode }) {
  const [score, setScore] = useState(INITIAL_SCORE);
  const [isDirty, setIsDirty] = useState(false);
  const scoreRef = useRef(score);
  const [undoStack, setUndoStack] = useState<ScoreDocument[]>([]);
  const [redoStack, setRedoStack] = useState<ScoreDocument[]>([]);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(
    null,
  );
  const [noteDuration, setNoteDuration] = useState<NoteDuration>("quarter");
  const [activeTool, setActiveTool] = useState<EditorTool>("edit");
  const [restMode, setRestMode] = useState(false);
  const [activeTab, setActiveTab] = useState<SidebarTab>("property");
  const [darkMode, setDarkMode] = useState(
    () => window.localStorage.getItem(THEME_STORAGE_KEY) === "dark",
  );
  const [zoom, setZoom] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    window.localStorage.setItem(
      THEME_STORAGE_KEY,
      darkMode ? "dark" : "light",
    );
  }, [darkMode]);

  const updateScore = useCallback((updater: (current: ScoreDocument) => ScoreDocument) => {
    const current = scoreRef.current;
    const next = updater(current);
    if (next === current) return;

    scoreRef.current = next;
    setScore(next);
    setIsDirty(true);
    setUndoStack((history) => [...history.slice(-49), current]);
    setRedoStack([]);
  }, []);

  const replaceScore = useCallback((next: ScoreDocument) => {
    scoreRef.current = next;
    setScore(next);
    setIsDirty(false);
    setUndoStack([]);
    setRedoStack([]);
    setSelectedElementId(null);
  }, []);

  const undo = useCallback(() => {
    const previous = undoStack.at(-1);
    if (!previous) return;

    setUndoStack((history) => history.slice(0, -1));
    setRedoStack((history) => [...history, scoreRef.current]);
    scoreRef.current = previous;
    setScore(previous);
    setIsDirty(true);
    setSelectedElementId(null);
  }, [undoStack]);

  const redo = useCallback(() => {
    const next = redoStack.at(-1);
    if (!next) return;

    setRedoStack((history) => history.slice(0, -1));
    setUndoStack((history) => [...history, scoreRef.current]);
    scoreRef.current = next;
    setScore(next);
    setIsDirty(true);
    setSelectedElementId(null);
  }, [redoStack]);

  return (
    <EditorContext.Provider
      value={{
        score,
        updateScore,
        replaceScore,
        isDirty,
        markSaved: () => setIsDirty(false),
        selectedElementId,
        setSelectedElementId,
        noteDuration,
        setNoteDuration,
        activeTool,
        setActiveTool,
        restMode,
        setRestMode,
        canUndo: undoStack.length > 0,
        canRedo: redoStack.length > 0,
        undo,
        redo,
        activeTab,
        setActiveTab,
        darkMode,
        setDarkMode,
        zoom,
        setZoom,
        canvasRef,
      }}
    >
      {children}
    </EditorContext.Provider>
  );
}
