const { HttpError } = require("./http");

async function complete(task, system, input) {
  const key = process.env.OPENROUTER_API_KEY;
  const model = process.env[`OPENROUTER_${task}_MODEL`] || process.env.OPENROUTER_MODEL;
  if (!key || !model)
    throw new HttpError(
      503,
      "model_unconfigured",
      "The owner needs to configure OpenRouter for this task.",
    );
  let data;
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        max_tokens: 3000,
        messages: [
          { role: "system", content: system },
          { role: "user", content: JSON.stringify(input) },
        ],
      }),
      signal: AbortSignal.timeout(90000),
    });
    if (response.ok) data = await response.json();
  } catch {
    /* Upstream diagnostics can contain private material. */
  }
  const choice = data?.choices?.[0];
  const text = choice?.message?.content;
  if (choice?.finish_reason === "length" || typeof text !== "string" || !text.trim())
    throw new HttpError(
      502,
      "model_unavailable",
      "OpenRouter could not finish this request. Try again.",
    );
  return text.trim();
}
module.exports = { complete };
