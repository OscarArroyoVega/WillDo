// Models reached through OpenRouter, a service that passes a request on to
// many AI providers. WillDo uses it for one thing only: a chat model the user
// picked from OpenRouter's list. The key is read here, on the server.

const { HttpError } = require("./http");

// How an OpenRouter model is named in WillDo, to tell it from an Anthropic one.
const PREFIX = "openrouter:";
const LIST_URL = "https://openrouter.ai/api/v1/models";
const CHAT_URL = "https://openrouter.ai/api/v1/chat/completions";
const SIX_HOURS = 6 * 60 * 60 * 1000;

let cache = { at: 0, models: [] };

const enabled = () => Boolean(process.env.OPENROUTER_API_KEY);
const isOpenRouter = (id) => typeof id === "string" && id.startsWith(PREFIX);

// Every OpenRouter model that writes text, as { id, label, group, limit }.
// The list is public: the request carries no key and nothing about the user.
// It is kept for six hours. If OpenRouter cannot be reached, the last list
// is used, or an empty one. Without a key on the server the list is empty,
// because none of the models could be used.
async function listModels() {
  if (!enabled()) return [];
  if (cache.models.length && Date.now() - cache.at < SIX_HOURS) return cache.models;
  try {
    const response = await fetch(LIST_URL, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(String(response.status));
    const { data } = await response.json();
    // One spelling per maker, so "amazon" and "Amazon" share a group. A
    // spelling with a capital letter wins.
    const makers = new Map();
    const models = data
      .filter((model) => (model.architecture?.output_modalities || ["text"]).includes("text"))
      .map((model) => {
        // Names look like "OpenAI: GPT-5". The part before the colon is the maker.
        const name = String(model.name || model.id);
        const colon = name.indexOf(": ");
        const maker = colon > 0 ? name.slice(0, colon) : model.id.split("/")[0];
        const key = maker.toLowerCase();
        if (!makers.has(key) || maker !== key) makers.set(key, maker);
        return {
          id: PREFIX + model.id,
          label: colon > 0 ? name.slice(colon + 2) : name,
          maker: key,
          limit: model.top_provider?.max_completion_tokens || null,
        };
      })
      .map(({ maker, ...model }) => ({ ...model, group: "OpenRouter · " + makers.get(maker) }))
      .sort(
        (a, b) =>
          a.group.localeCompare(b.group, "en", { sensitivity: "base" }) ||
          a.label.localeCompare(b.label, "en", { numeric: true }),
      );
    if (models.length) cache = { at: Date.now(), models };
  } catch (error) {
    console.error(`OpenRouter model list failed (${error.message}).`);
  }
  return cache.models;
}

// Sends one request to the picked model and returns its text.
async function complete(id, system, input) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key)
    throw new HttpError(
      503,
      "model_unconfigured",
      "The owner needs to add an OpenRouter API key on the server to use this model.",
    );
  const known = cache.models.find((model) => model.id === id);
  let status = "no response";
  let data;
  try {
    const response = await fetch(CHAT_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: id.slice(PREFIX.length),
        // Room for a long answer, but never more than the model allows.
        max_tokens: Math.min(8000, known?.limit || 8000),
        messages: [
          { role: "system", content: system },
          { role: "user", content: JSON.stringify(input) },
        ],
      }),
      signal: AbortSignal.timeout(110000),
    });
    status = response.status;
    data = await response.json();
  } catch {
    // Only the status is logged. The full error can quote private source text.
  }
  // OpenRouter can report a failure with status 200 and an error in the body.
  const code = data?.error?.code || (status === 200 ? 200 : status);
  const text = data?.choices?.[0]?.message?.content;
  if (code !== 200 || data?.error) {
    console.error(`OpenRouter request failed (${code}) for model ${id}.`);
    if (code === 401 || code === 403)
      throw new HttpError(
        503,
        "model_unconfigured",
        "OpenRouter rejected the server's API key. The owner needs to check it.",
      );
    if (code === 402)
      throw new HttpError(
        503,
        "model_unconfigured",
        "The OpenRouter account does not have enough credit for this model. Pick another model in the chat settings.",
      );
    if (code === 400 || code === 404)
      throw new HttpError(
        502,
        "model_unavailable",
        "OpenRouter could not run this model. Pick another model in the chat settings.",
      );
    if (code === 429)
      throw new HttpError(
        502,
        "model_unavailable",
        "This model is busy or rate-limited on OpenRouter. Try again, or pick another model.",
      );
  }
  if (
    typeof text !== "string" ||
    !text.trim() ||
    data.choices[0].finish_reason === "length" ||
    data.choices[0].finish_reason === "content_filter"
  )
    throw new HttpError(
      502,
      "model_unavailable",
      "The model could not finish this request. Try again, or pick another model.",
    );
  return text.trim();
}

module.exports = { PREFIX, enabled, isOpenRouter, listModels, complete };
