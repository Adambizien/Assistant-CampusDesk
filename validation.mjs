export function validateQuestion(value) {
  if (typeof value !== "string") return { error: "La question doit être du texte." };
  const question = value.trim();
  if (!question) return { error: "Saisissez une question." };
  if (question.length > 1000) {
    return { error: "La question ne doit pas dépasser 1 000 caractères." };
  }
  return { question };
}
