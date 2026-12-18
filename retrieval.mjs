export function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || a.length !== b.length) {
    throw new Error("Les vecteurs doivent avoir la même taille non nulle.");
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    if (!Number.isFinite(a[i]) || !Number.isFinite(b[i])) {
      throw new Error("Les vecteurs doivent contenir uniquement des nombres finis.");
    }
    dot += a[i] * b[i];
    normA += a[i] ** 2;
    normB += b[i] ** 2;
  }
  if (normA === 0 || normB === 0) throw new Error("La norme d’un vecteur ne peut pas être nulle.");
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function rechercher(question, index, embedQuery, limit = 3) {
  if (typeof question !== "string" || !question.trim()) throw new TypeError("La question ne peut pas être vide.");
  if (!index || !Array.isArray(index.passages) || index.passages.length === 0) {
    throw new Error("L’index ne contient aucun passage.");
  }
  if (typeof embedQuery !== "function") throw new TypeError("Une fonction d’embedding de question est requise.");
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError("La limite doit être un entier positif.");

  const queryParts = question.trim().split(/\bet\b/i).map((part) => part.trim()).filter((part) => part.split(/\s+/).length >= 2);
  const searchTexts = queryParts.length > 1 ? queryParts : [question.trim()];
  const queryVectors = await Promise.all(searchTexts.map((text) => embedQuery(text)));
  const ranked = index.passages.map((passage, originalPosition) => ({
    passage,
    originalPosition,
    score: Math.max(...queryVectors.map((queryVector) => cosineSimilarity(queryVector, passage.embedding)))
  }));
  ranked.sort((a, b) => b.score - a.score || a.originalPosition - b.originalPosition);
  return ranked.slice(0, limit).map(({ passage, score }) => ({
    id: passage.id,
    titre: passage.titre,
    version: passage.version,
    texte: passage.texte,
    score
  }));
}

export function validateCitations(answer, sources) {
  const citedIds = [...new Set((answer.match(/\b[A-Z]+-\d{2}\b/g) ?? []))];
  const sourceIds = new Set(sources.map(({ id }) => id));
  const unknownCitations = citedIds.filter((id) => !sourceIds.has(id));
  return { citedIds, unknownCitations, valid: unknownCitations.length === 0 };
}
