import { createContext } from "react";
import type {
  Dispatch,
  RefObject,
  SetStateAction,
} from "react";
import type {
  EditorTool,
  NoteDuration,
  ScoreDocument,
  SidebarTab,
} from "./model";

export interface EditorContextValue {
  score: ScoreDocument;
  updateScore: (updater: (score: ScoreDocument) => ScoreDocument) => void;
  replaceScore: (score: ScoreDocument) => void;
  isDirty: boolean;
  markSaved: () => void;
  selectedElementId: string | null;
  setSelectedElementId: Dispatch<SetStateAction<string | null>>;
  noteDuration: NoteDuration;
  setNoteDuration: Dispatch<SetStateAction<NoteDuration>>;
  activeTool: EditorTool;
  setActiveTool: Dispatch<SetStateAction<EditorTool>>;
  restMode: boolean;
  setRestMode: Dispatch<SetStateAction<boolean>>;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  activeTab: SidebarTab;
  setActiveTab: Dispatch<SetStateAction<SidebarTab>>;
  darkMode: boolean;
  setDarkMode: Dispatch<SetStateAction<boolean>>;
  zoom: number;
  setZoom: Dispatch<SetStateAction<number>>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
}

export const EditorContext = createContext<EditorContextValue | null>(null);
