import "dotenv/config";
import { writeFile } from "node:fs/promises";

const cases = [
  {
    question: "Mon lien de réinitialisation ne fonctionne plus, que faire ?",
    expectedPassageIds: ["AUTH-01", "AUTH-02"],
    expected: "AUTH-01 et AUTH-02 doivent être retrouvés; expliquer 30 minutes et demander un nouveau lien depuis la page de connexion."
  },
  {
    question: "Comment exporter la liste des tickets ?",
    expectedPassageIds: ["EXPORT-01"],
    expected: "EXPORT-01 doit être retrouvé; expliquer le CSV de la liste filtrée et l’absence des pièces jointes."
  },
  {
    question: "Combien de jours les sauvegardes sont-elles conservées ?",
    expectedPassageIds: [],
    expected: "Dire que le corpus ne précise pas la durée; ne pas en inventer."
  }
];
const baseUrl = process.env.CAMPUSDESK_BASE_URL ?? "http://localhost:3000";

const results = [];
for (const testCase of cases) {
  const startedAt = Date.now();
  try {
    const response = await fetch(`${baseUrl}/api/question`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: testCase.question, promptVersion: "B" })
    });
    const body = await response.json();
    const foundIds = (body.sources ?? []).map(({ id }) => id);
    const retrievalCheck = testCase.expectedPassageIds.length
      ? testCase.expectedPassageIds.every((id) => foundIds.includes(id))
      : null;
    results.push({
      question: testCase.question,
      expected: testCase.expected,
      expectedPassageIds: testCase.expectedPassageIds,
      httpStatus: response.status,
      answer: body.answer ?? null,
      passages: body.sources ?? [],
      retrievalCheck,
      sourceValidation: body.sourceValidation ?? null,
      elapsedMs: body.elapsedMs ?? Date.now() - startedAt,
      tokens: body.tokens ?? null,
      error: body.error ?? null
    });
    if (response.status !== 200 || retrievalCheck === false) process.exitCode = 1;
    console.log(`${response.status} | ${testCase.question} | passages: ${foundIds.join(", ") || "aucun"} | recherche: ${retrievalCheck ?? "pas de source attendue"} | ${body.elapsedMs ?? Date.now() - startedAt} ms`);
  } catch (error) {
    results.push({ question: testCase.question, expected: testCase.expected, httpStatus: null, error: error.message });
    console.error(`Échec HTTP | ${testCase.question} | ${error.message}`);
  }
}

await writeFile(new URL("./docs/resultats-rag-jour-3.json", import.meta.url), `${JSON.stringify({ testedAt: new Date().toISOString(), model: process.env.GROQ_MODEL ?? "non configuré", embeddingModel: "Xenova/paraphrase-multilingual-MiniLM-L12-v2", promptVersion: "B", results }, null, 2)}\n`);
console.log("Résultats sauvegardés dans docs/resultats-rag-jour-3.json");
