import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { embedText, EMBEDDING_MODEL } from "./embedding.mjs";

const corpusPath = new URL("./corpus.json", import.meta.url);
const indexPath = new URL("./index.json", import.meta.url);
const corpus = JSON.parse(await readFile(corpusPath, "utf8"));

if (!Array.isArray(corpus) || corpus.length === 0) throw new Error("corpus.json doit contenir au moins un passage.");
for (const passage of corpus) {
  if (!passage.id || !passage.titre || !passage.texte || !Number.isInteger(passage.version)) {
    throw new Error("Chaque passage doit avoir id, titre, version et texte.");
  }
}

const passages = [];
for (const passage of corpus) {
  const vector = await embedText(`${passage.titre}\n${passage.texte}`);
  passages.push({ ...passage, embedding: vector });
  console.log(`${passage.id} indexé (${vector.length} dimensions)`);
}

const index = {
  embeddingModel: EMBEDDING_MODEL,
  dimensions: passages[0].embedding.length,
  createdAt: new Date().toISOString(),
  passages
};
await writeFile(indexPath, `${JSON.stringify(index, null, 2)}\n`);
console.log(`Index créé : ${fileURLToPath(indexPath)} (${passages.length} passages)`);
