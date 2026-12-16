import { pipeline, env } from "@huggingface/transformers";
import { fileURLToPath } from "node:url";

export const EMBEDDING_MODEL = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
env.cacheDir = fileURLToPath(new URL("./.cache/transformers/", import.meta.url));

let extractorPromise;

async function getExtractor() {
  extractorPromise ??= pipeline("feature-extraction", EMBEDDING_MODEL, { dtype: "q8" });
  return extractorPromise;
}

export async function embedText(text) {
  if (typeof text !== "string" || !text.trim()) {
    throw new TypeError("Le texte à vectoriser doit être une chaîne non vide.");
  }
  const extractor = await getExtractor();
  const output = await extractor(text, { pooling: "mean", normalize: true });
  const values = output.tolist();
  const vector = Array.isArray(values[0]) ? values[0] : values;
  if (!Array.isArray(vector) || vector.length === 0 || vector.some((value) => !Number.isFinite(value))) {
    throw new Error("Le modèle a produit un embedding invalide.");
  }
  return vector;
}
