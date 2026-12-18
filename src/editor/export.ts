import type { ScoreDocument, ScoreElement } from "./model";

const TICKS_PER_BEAT = 480;
const DURATION_BEATS = {
  whole: 4,
  half: 2,
  quarter: 1,
  eighth: 0.5,
} as const;

const KEY_SIGNATURES: Record<
  string,
  { accidentals: number; minor: boolean; alteredNotes: string[]; direction: 1 | -1 }
> = {
  "Do majeur": { accidentals: 0, minor: false, alteredNotes: [], direction: 1 },
  "Sol majeur": { accidentals: 1, minor: false, alteredNotes: ["F"], direction: 1 },
  "Ré majeur": { accidentals: 2, minor: false, alteredNotes: ["F", "C"], direction: 1 },
  "La majeur": { accidentals: 3, minor: false, alteredNotes: ["F", "C", "G"], direction: 1 },
  "Mi majeur": { accidentals: 4, minor: false, alteredNotes: ["F", "C", "G", "D"], direction: 1 },
  "Fa majeur": { accidentals: -1, minor: false, alteredNotes: ["B"], direction: -1 },
  "Sib majeur": { accidentals: -2, minor: false, alteredNotes: ["B", "E"], direction: -1 },
  "La mineur": { accidentals: 0, minor: true, alteredNotes: [], direction: 1 },
  "Mi mineur": { accidentals: 1, minor: true, alteredNotes: ["F"], direction: 1 },
  "Ré mineur": { accidentals: -1, minor: true, alteredNotes: ["B"], direction: -1 },
};

function midiPitch(
  element: ScoreElement,
  clef: ScoreDocument["clef"],
  keySignature: string,
) {
  const baseMidi = clef === "treble" ? 64 : 43;
  const baseDegree = clef === "treble" ? 2 : 4;
  const scale = [0, 2, 4, 5, 7, 9, 11];
  const degree = baseDegree + element.step;
  const octave = Math.floor(degree / 7);
  const noteInOctave = ((degree % 7) + 7) % 7;
  const noteName = ["C", "D", "E", "F", "G", "A", "B"][noteInOctave];
  const key = KEY_SIGNATURES[keySignature] ?? KEY_SIGNATURES["Do majeur"];
  const accidental = key.alteredNotes.includes(noteName) ? key.direction : 0;

  return (
    baseMidi +
    octave * 12 +
    scale[noteInOctave] -
    scale[baseDegree] +
    accidental
  );
}

function encodeVariableLength(value: number) {
  let buffer = value & 0x7f;
  const bytes: number[] = [];

  while ((value >>= 7) > 0) {
    buffer <<= 8;
    buffer |= ((value & 0x7f) | 0x80);
  }

  while (true) {
    bytes.push(buffer & 0xff);
    if (buffer & 0x80) buffer >>= 8;
    else break;
  }

  return bytes;
}

function ascii(text: string) {
  return [...text].map((character) => character.charCodeAt(0));
}

export function createMidiFile(score: ScoreDocument) {
  const beatsPerMeasure =
    (score.timeNumerator * 4) / score.timeDenominator;
  const key = KEY_SIGNATURES[score.keySignature] ?? KEY_SIGNATURES["Do majeur"];
  const events: { tick: number; bytes: number[]; order: number }[] = [
    {
      tick: 0,
      bytes: [
        0xff,
        0x51,
        0x03,
        ...[
          Math.floor(60_000_000 / score.tempo) >> 16,
          (Math.floor(60_000_000 / score.tempo) >> 8) & 0xff,
          Math.floor(60_000_000 / score.tempo) & 0xff,
        ],
      ],
      order: -1,
    },
    {
      tick: 0,
      bytes: [
        0xff, 0x58, 0x04, score.timeNumerator,
        Math.log2(score.timeDenominator), 24, 8,
      ],
      order: -3,
    },
    {
      tick: 0,
      bytes: [
        0xff,
        0x59,
        0x02,
        key.accidentals & 0xff,
        Number(key.minor),
      ],
      order: -2,
    },
  ];

  for (const element of score.elements) {
    if (element.rest) continue;

    const startTick = Math.round(
      (element.measure * beatsPerMeasure + element.beat) * TICKS_PER_BEAT,
    );
    const endTick =
      startTick + DURATION_BEATS[element.duration] * TICKS_PER_BEAT;
    const pitch = midiPitch(element, score.clef, score.keySignature);

    events.push(
      { tick: startTick, bytes: [0x90, pitch, 88], order: 1 },
      { tick: endTick, bytes: [0x80, pitch, 0], order: 0 },
    );
  }

  events.sort((left, right) => left.tick - right.tick || left.order - right.order);
  const track: number[] = [];
  let previousTick = 0;
  for (const event of events) {
    track.push(...encodeVariableLength(event.tick - previousTick), ...event.bytes);
    previousTick = event.tick;
  }
  track.push(0x00, 0xff, 0x2f, 0x00);

  const file = [
    ...ascii("MThd"),
    0x00, 0x00, 0x00, 0x06,
    0x00, 0x00,
    0x00, 0x01,
    (TICKS_PER_BEAT >> 8) & 0xff,
    TICKS_PER_BEAT & 0xff,
    ...ascii("MTrk"),
    (track.length >> 24) & 0xff,
    (track.length >> 16) & 0xff,
    (track.length >> 8) & 0xff,
    track.length & 0xff,
    ...track,
  ];

  return new Blob([new Uint8Array(file)], { type: "audio/midi" });
}

export async function createWavFile(score: ScoreDocument) {
  const sampleRate = 44_100;
  const beatsPerMeasure =
    (score.timeNumerator * 4) / score.timeDenominator;
  const scoreDuration =
    (score.measureCount * beatsPerMeasure * 60) / score.tempo;
  const duration = Math.max(1, scoreDuration + 0.5);

  if (duration > 120) {
    throw new Error("L’export audio est limité à deux minutes.");
  }

  const audioContext = new OfflineAudioContext(
    1,
    Math.ceil(duration * sampleRate),
    sampleRate,
  );

  for (const element of score.elements) {
    if (element.rest) continue;

    const start =
      ((element.measure * beatsPerMeasure + element.beat) * 60) / score.tempo;
    const noteDuration = DURATION_BEATS[element.duration] * 60 / score.tempo;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value =
      440 *
      2 ** ((midiPitch(element, score.clef, score.keySignature) - 69) / 12);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.18, start + 0.015);
    gain.gain.setValueAtTime(0.18, start + noteDuration * 0.8);
    gain.gain.linearRampToValueAtTime(0, start + noteDuration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + noteDuration);
  }

  const rendered = await audioContext.startRendering();
  const samples = rendered.getChannelData(0);
  const wav = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(wav);
  const writeText = (offset: number, text: string) => {
    for (let index = 0; index < text.length; index++) {
      view.setUint8(offset + index, text.charCodeAt(index));
    }
  };

  writeText(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, "data");
  view.setUint32(40, samples.length * 2, true);

  for (let index = 0; index < samples.length; index++) {
    const sample = Math.max(-1, Math.min(1, samples[index]));
    view.setInt16(
      44 + index * 2,
      sample < 0 ? sample * 0x8000 : sample * 0x7fff,
      true,
    );
  }

  return new Blob([wav], { type: "audio/wav" });
}

export async function playScore(score: ScoreDocument, signal: AbortSignal) {
  const audioContext = new AudioContext();
  let onAbort = () => {};
  const aborted = new Promise<void>((resolve) => {
    onAbort = () => resolve();
    signal.addEventListener("abort", onAbort, { once: true });
  });
  let playbackTimeout: number | undefined;

  try {
    await audioContext.resume();
    if (signal.aborted) return;

    const beatsPerMeasure =
      (score.timeNumerator * 4) / score.timeDenominator;
    const startTime = audioContext.currentTime + 0.05;
    let endTime = startTime;

    for (const element of score.elements) {
      if (element.rest) continue;

      const start =
        startTime +
        ((element.measure * beatsPerMeasure + element.beat) * 60) /
          score.tempo;
      const duration = (DURATION_BEATS[element.duration] * 60) / score.tempo;
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value =
        440 *
        2 ** ((midiPitch(element, score.clef, score.keySignature) - 69) / 12);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.015);
      gain.gain.setValueAtTime(0.18, start + duration * 0.8);
      gain.gain.linearRampToValueAtTime(0, start + duration);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(start);
      oscillator.stop(start + duration);
      endTime = Math.max(endTime, start + duration);
    }

    await Promise.race([
      new Promise<void>((resolve) => {
        playbackTimeout = window.setTimeout(
          resolve,
          Math.max(100, (endTime - audioContext.currentTime + 0.2) * 1000),
        );
      }),
      aborted,
    ]);
  } finally {
    signal.removeEventListener("abort", onAbort);
    if (playbackTimeout !== undefined) window.clearTimeout(playbackTimeout);
    if (audioContext.state !== "closed") await audioContext.close();
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
