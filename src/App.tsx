import { useEffect } from "react";
import "./styles/global.css";
import "./styles/layout.css";
import Sidebar from "./components/Sidebar/Sidebar";
import ScoreCanvas from "./components/Canvas/ScoreCanvas";
import Toolbar from "./components/Toolbar/Toolbar";
import { EditorProvider } from "./editor/EditorProvider";
import { useEditor } from "./editor/useEditor";

function Workspace() {
  const { darkMode, undo, redo } = useEditor();

  return (
    <div className={darkMode ? "app-shell dark-theme" : "app-shell"}>
      <Toolbar />
      <main className="main">
        <Sidebar />
        <ScoreCanvas />
      </main>
      <KeyboardShortcuts onUndo={undo} onRedo={redo} />
    </div>
  );
}

function KeyboardShortcuts({
  onUndo,
  onRedo,
}: {
  onUndo: () => void;
  onRedo: () => void;
}) {
  const { canUndo, canRedo } = useEditor();

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey)) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)
      ) {
        return;
      }

      if (event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey ? canRedo : canUndo) {
          (event.shiftKey ? onRedo : onUndo)();
        }
      } else if (event.key.toLowerCase() === "y" && canRedo) {
        event.preventDefault();
        onRedo();
      }
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [canRedo, canUndo, onRedo, onUndo]);

  return null;
}

export default function App() {
  return (
    <EditorProvider>
      <Workspace />
    </EditorProvider>
  );
}
