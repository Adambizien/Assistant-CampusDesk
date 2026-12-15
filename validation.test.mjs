import test from "node:test";
import assert from "node:assert/strict";
import { validateQuestion } from "./validation.mjs";

test("refuse une valeur qui n'est pas du texte", () => {
  assert.deepEqual(validateQuestion({ question: "bonjour" }), { error: "La question doit être du texte." });
});

test("refuse une question vide après nettoyage", () => {
  assert.deepEqual(validateQuestion("   \n  "), { error: "Saisissez une question." });
});

test("nettoie les espaces avant de transmettre une question", () => {
  assert.deepEqual(validateQuestion("  Bonjour  "), { question: "Bonjour" });
});

test("accepte une question de 1 000 caractères après nettoyage", () => {
  assert.equal(validateQuestion(` ${"a".repeat(1000)} `).question.length, 1000);
});

test("refuse une question de 1 001 caractères après nettoyage", () => {
  assert.deepEqual(validateQuestion("a".repeat(1001)), {
    error: "La question ne doit pas dépasser 1 000 caractères."
  });
});
