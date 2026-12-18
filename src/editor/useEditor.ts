import { useContext } from "react";
import { EditorContext } from "./context";

export function useEditor() {
  const context = useContext(EditorContext);
  if (!context) {
    throw new Error("useEditor must be used inside an EditorProvider");
  }
  return context;
}
