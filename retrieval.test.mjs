import test from "node:test";
import assert from "node:assert/strict";
import { cosineSimilarity, rechercher, validateCitations } from "./retrieval.mjs";

test("la similarité cosinus vaut 1 pour des vecteurs parallèles", () => {
  assert.ok(Math.abs(cosineSimilarity([1, 2], [2, 4]) - 1) < 1e-12);
});

test("refuse des vecteurs de tailles différentes", () => {
  assert.throws(() => cosineSimilarity([1, 2], [1]), /même taille/);
});

test("refuse un vecteur de norme nulle", () => {
  assert.throws(() => cosineSimilarity([0, 0], [1, 0]), /norme/);
});

test("rechercher trie par score décroissant et garde trois passages", async () => {
  const index = {
    passages: [
      { id: "A", titre: "a", version: 1, texte: "a", embedding: [1, 0] },
      { id: "B", titre: "b", version: 1, texte: "b", embedding: [0, 1] },
      { id: "C", titre: "c", version: 1, texte: "c", embedding: [0.8, 0.2] },
      { id: "D", titre: "d", version: 1, texte: "d", embedding: [-1, 0] }
    ]
  };
  const found = await rechercher("question", index, async () => [1, 0]);
  assert.deepEqual(found.map(({ id }) => id), ["A", "C", "B"]);
  assert.ok(found[0].score >= found[1].score && found[1].score >= found[2].score);
  assert.equal("embedding" in found[0], false);
});

test("rechercher une question avec deux intentions et garde les passages utiles des deux parties", async () => {
  const index = {
    passages: [
      { id: "SUPPORT-01", titre: "support", version: 1, texte: "support", embedding: [1, 0] },
      { id: "EXPORT-01", titre: "export", version: 1, texte: "export", embedding: [0, 1] },
      { id: "TICKETS-01", titre: "tickets", version: 1, texte: "tickets", embedding: [0.7, 0.7] },
      { id: "ACCES-01", titre: "access", version: 1, texte: "access", embedding: [-1, 0] }
    ]
  };
  const found = await rechercher("aide au support et liste exportée", index, async (text) => text.includes("support") ? [1, 0] : [0, 1]);
  assert.deepEqual(found.map(({ id }) => id), ["SUPPORT-01", "EXPORT-01", "TICKETS-01"]);
});

test("rechercher refuse un index dont les vecteurs ont des dimensions incompatibles", async () => {
  const index = { passages: [{ id: "A", embedding: [1] }, { id: "B", embedding: [1, 0] }] };
  await assert.rejects(rechercher("question", index, async () => [1]), /même taille/);
});

test("validateCitations repère les identifiants absents des passages transmis", () => {
  const result = validateCitations("Règle générale【AUTH-01】 et aussi PROFIL-01.", [{ id: "AUTH-01" }]);
  assert.deepEqual(result, { citedIds: ["AUTH-01", "PROFIL-01"], unknownCitations: ["PROFIL-01"], valid: false });
});
