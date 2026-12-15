import "dotenv/config";
import Groq from "groq-sdk";

if (!process.env.GROQ_API_KEY || !process.env.GROQ_MODEL) {
  console.error("Configurez GROQ_API_KEY et GROQ_MODEL dans .env avant ce contrôle.");
  process.exitCode = 1;
} else {
  const client = new Groq({ timeout: 30000, maxRetries: 0 });
  const resultat = await client.chat.completions.create({
    model: process.env.GROQ_MODEL,
    messages: [{ role: "user", content: "Réponds uniquement par le mot Bonjour." }]
  });
  console.log(resultat.choices[0]?.message?.content ?? "Réponse vide du modèle.");
}
