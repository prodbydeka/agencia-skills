// The voice drives every plane: times come from the word timings, so a new voice re-times the whole reel.
import { voice } from "../engine/engine";
import words from "./words.json";

export const WORDS = words as { text: string; startMs: number; endMs: number }[];
export const V = voice(WORDS);
