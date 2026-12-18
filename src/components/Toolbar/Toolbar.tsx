import { useEffect, useRef, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { useEditor } from "../../editor/useEditor";
import { INITIAL_SCORE } from "../../editor/model";
import {
  createMidiFile,
  createWavFile,
  downloadBlob,
  playScore,
} from "../../editor/export";
import { parseScoreFile, serializeScoreXml } from "../../editor/scoreFile";
import "./toolbar.css";

function safeFilename(title: string) {
  const filename = title.trim().replace(/[^\p{L}\p{N}-]+/gu, "-");
  return filename || "partition";
}

function validateImageData(imageData: string) {
  return new Promise<void>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("L’image de référence est illisible."));
    image.src = imageData;
  });
}

export default function Toolbar() {
  const {
    score,
    replaceScore,
    canUndo,
    canRedo,
    undo,
    redo,
    setActiveTab,
    canvasRef,
    isDirty,
    markSaved,
    updateScore,
  } = useEditor();
  const openInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const playbackControllerRef = useRef<AbortController | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioName, setAudioName] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  useEffect(() => {
    return () => playbackControllerRef.current?.abort();
  }, []);

  function saveScore() {
    const blob = new Blob([serializeScoreXml(score)], {
      type: "application/xml",
    });
    downloadBlob(blob, `${safeFilename(score.title)}.score`);
    markSaved();
  }

  function createNewScore() {
    if (isDirty && !window.confirm("Créer une nouvelle partition et abandonner les modifications ?")) {
      return;
    }

    replaceScore({ ...INITIAL_SCORE, elements: [] });
  }

  async function openScore(file?: File) {
    if (!file) return;
    try {
      if (file.size > 10 * 1024 * 1024) {
        throw new Error("Le fichier dépasse la limite de 10 Mo.");
      }
      const parsed = parseScoreFile(await file.text(), file.name);
      if (parsed.referenceImage) {
        await validateImageData(parsed.referenceImage);
      }
      if (isDirty && !window.confirm("Ouvrir ce fichier et abandonner les modifications ?")) {
        return;
      }
      replaceScore(parsed);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Le fichier n’a pas pu être lu.";
      window.alert(`Ouverture impossible : ${message}`);
    }
  }

  function importImage(file?: File) {
    if (!file) return;
    if (
      ![
        "image/png",
        "image/jpeg",
        "image/webp",
        "image/gif",
        "image/bmp",
        "image/avif",
      ].includes(file.type.toLowerCase())
    ) {
      window.alert("Choisissez une image PNG, JPEG, WebP, GIF, BMP ou AVIF.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      window.alert("L’image doit faire moins de 5 Mo.");
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => window.alert("L’image n’a pas pu être importée.");
    reader.onload = async () => {
      if (typeof reader.result !== "string") {
        window.alert("Le format de cette image n’est pas pris en charge.");
        return;
      }
      const imageData = reader.result;
      try {
        await validateImageData(imageData);
        updateScore((current) => ({ ...current, referenceImage: imageData }));
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "L’image n’a pas pu être lue.";
        window.alert(message);
      }
    };
    reader.readAsDataURL(file);
  }

  function exportMidi() {
    downloadBlob(createMidiFile(score), `${safeFilename(score.title)}.mid`);
  }

  async function exportWav() {
    try {
      const wav = await createWavFile(score);
      downloadBlob(wav, `${safeFilename(score.title)}.wav`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "L’export audio a échoué.";
      window.alert(message);
    }
  }

  async function play() {
    if (playbackControllerRef.current) {
      playbackControllerRef.current.abort();
      return;
    }

    const controller = new AbortController();
    playbackControllerRef.current = controller;
    setIsPlaying(true);
    try {
      await playScore(score, controller.signal);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "La lecture audio a échoué.";
      window.alert(message);
    } finally {
      playbackControllerRef.current = null;
      setIsPlaying(false);
    }
  }

  function exportPng() {
    const canvas = canvasRef.current;
    if (!canvas) {
      window.alert("La partition n’est pas encore prête à être exportée.");
      return;
    }
    canvas.toBlob((blob) => {
      if (!blob) {
        window.alert("L’image de la partition n’a pas pu être créée.");
        return;
      }
      downloadBlob(blob, `${safeFilename(score.title)}.png`);
    }, "image/png");
  }

  function importAudio(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("audio/")) {
      window.alert("Veuillez choisir un fichier audio.");
      return;
    }
    if (file.size > 30 * 1024 * 1024) {
      window.alert("Le fichier audio doit faire moins de 30 Mo.");
      return;
    }
    setAudioUrl(URL.createObjectURL(file));
    setAudioName(file.name);
  }

  function showGuide() {
    window.alert(
      "Choisissez une durée et l’outil Écriture, puis cliquez sur la portée. Sélectionnez et déplacez les notes, utilisez la gomme ou les ciseaux, et dupliquez avec Ctrl/Cmd + D. Les partitions sont enregistrées en XML au format .score ; les anciens fichiers JSON restent importables.",
    );
  }

  return (
    <header className="toolbar">
      <DropdownMenu.Root>
        <DropdownMenu.Trigger className="menu-button">
          Partition <span aria-hidden="true">⌄</span>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content className="menu-content" sideOffset={6} align="start">
            <DropdownMenu.Item className="menu-item" onSelect={createNewScore}>
              Nouvelle partition
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className="menu-item"
              onSelect={() => openInputRef.current?.click()}
            >
              Ouvrir une partition (.score)…
            </DropdownMenu.Item>
            <DropdownMenu.Item className="menu-item" onSelect={saveScore}>
              Enregistrer en .score (XML)
            </DropdownMenu.Item>
            {score.referenceImage && (
              <DropdownMenu.Item
                className="menu-item"
                onSelect={() =>
                  updateScore((current) => {
                    const next = { ...current };
                    delete next.referenceImage;
                    return next;
                  })
                }
              >
                Retirer l’image de référence
              </DropdownMenu.Item>
            )}
            <DropdownMenu.Separator className="menu-separator" />
            <DropdownMenu.Item
              className="menu-item"
              onSelect={() => imageInputRef.current?.click()}
            >
              Importer une image de référence…
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className="menu-item"
              onSelect={() => audioInputRef.current?.click()}
            >
              Importer un fichier audio…
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="menu-separator" />
            <DropdownMenu.Item className="menu-item" onSelect={exportPng}>
              Exporter l’image PNG
            </DropdownMenu.Item>
            <DropdownMenu.Item className="menu-item" onSelect={exportMidi}>
              Exporter le fichier MIDI
            </DropdownMenu.Item>
            <DropdownMenu.Item className="menu-item" onSelect={exportWav}>
              Exporter le fichier audio WAV
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="menu-separator" />
            <DropdownMenu.Item
              className="menu-item"
              onSelect={() => setActiveTab("property")}
            >
              Réglages de la partition
            </DropdownMenu.Item>
            <DropdownMenu.Item className="menu-item" onSelect={showGuide}>
              Guide rapide
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <div className="toolbar-separator" />
      <button type="button" className="toolbar-action" onClick={saveScore} title="Enregistrer la partition au format XML .score">
        <span aria-hidden="true">▣</span> Enregistrer
      </button>
      {isDirty && (
        <span className="save-status" aria-live="polite">
          Modifications non enregistrées
        </span>
      )}
      <div className="toolbar-separator" />
      <button
        type="button"
        className="toolbar-action icon-action"
        aria-label="Annuler"
        title="Annuler (Ctrl+Z)"
        disabled={!canUndo}
        onClick={undo}
      >
        ↶
      </button>
      <button
        type="button"
        className="toolbar-action icon-action"
        aria-label="Rétablir"
        title="Rétablir (Ctrl+Y)"
        disabled={!canRedo}
        onClick={redo}
      >
        ↷
      </button>
      <div className="toolbar-spacer" />
      {audioUrl && (
        <div className="imported-audio-group">
          <span className="imported-audio-name" title={audioName}>
            {audioName}
          </span>
          <audio className="imported-audio" controls src={audioUrl} aria-label="Écouter le fichier audio importé">
            Votre navigateur ne prend pas en charge la lecture audio.
          </audio>
          <button
            type="button"
            className="remove-audio"
            aria-label="Retirer le fichier audio importé"
            title="Retirer l’audio"
            onClick={() => {
              setAudioUrl(null);
              setAudioName("");
            }}
          >
            ×
          </button>
        </div>
      )}
      <button
        type="button"
        className="toolbar-action playback-action"
        disabled={
          !isPlaying && score.elements.every((element) => element.rest)
        }
        onClick={play}
        title={isPlaying ? "Arrêter la lecture" : "Lire la partition"}
      >
        {isPlaying ? "■ Arrêter" : "▶ Écouter"}
      </button>
      <input
        ref={openInputRef}
        className="file-input"
        type="file"
        accept=".score,.xml,.json,application/xml,text/xml,application/json"
        onChange={(event) => {
          void openScore(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <input
        ref={imageInputRef}
        className="file-input"
        type="file"
        accept="image/*"
        onChange={(event) => {
          importImage(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <input
        ref={audioInputRef}
        className="file-input"
        type="file"
        accept="audio/*"
        onChange={(event) => {
          importAudio(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
    </header>
  );
}
