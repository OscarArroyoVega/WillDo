// Every AI call in WillDo goes through this file. It goes to Anthropic's
// Claude, with one exception: a chat model the user picked from OpenRouter
// is passed on to openrouter.js. Keys and model names are read on the server
// and nowhere else.

const Anthropic = require("@anthropic-ai/sdk");
const { HttpError } = require("./http");
const openrouter = require("./openrouter");

const DEFAULT_MODEL = "claude-opus-5-5";

// Anthropic models a user may pick for the chat, called directly.
const CHAT_MODELS = [
  { id: "claude-fable-5-2", label: "Claude Fable 5.2" },
  { id: "claude-opus-5-5", label: "Claude Opus 5.5" },
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5" },
  { id: "claude-haiku-5-5", label: "Claude Haiku 5.5" },
];

// The owner's model for a task. Each task can have its own
// (ANTHROPIC_CHAT_MODEL and so on). Otherwise it uses ANTHROPIC_MODEL, and
// if that is not set either, the default above.
const taskModel = (task) =>
  process.env[`ANTHROPIC_${task}_MODEL`] || process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;

// The Anthropic part of the chat menu: the list above, plus the owner's own
// chat model if it is not on it.
function directModels() {
  const fallback = taskModel("CHAT");
  const listed = CHAT_MODELS.some((model) => model.id === fallback)
    ? CHAT_MODELS
    : [{ id: fallback, label: fallback }, ...CHAT_MODELS];
  return listed.map((model) => ({ ...model, group: "Anthropic" }));
}

// The whole chat menu, as { id, label, group }: the Anthropic models, then
// every OpenRouter model when the server has an OpenRouter key.
async function chatMenu() {
  const more = await openrouter.listModels();
  return [...directModels(), ...more.map(({ id, label, group }) => ({ id, label, group }))];
}

// The model for a chat answer: the project's pick, otherwise the owner's
// default. A pick was checked against the menu when it was saved. Here it
// only has to be an Anthropic model still on the list, or an OpenRouter one
// while the server has a key for it.
function chatModel(picked) {
  if (directModels().some((model) => model.id === picked)) return picked;
  if (openrouter.isOpenRouter(picked) && openrouter.enabled()) return picked;
  return taskModel("CHAT");
}

// task is "CHAT", "OUTPUT" or "CREATOR". `picked` is optional: a model id
// the caller has already checked with chatModel().
async function complete(task, system, input, picked) {
  if (openrouter.isOpenRouter(picked)) return openrouter.complete(picked, system, input);
  if (!process.env.ANTHROPIC_API_KEY)
    throw new HttpError(
      503,
      "model_unconfigured",
      "The owner needs to add an Anthropic API key on the server.",
    );
  const model = picked || taskModel(task);

  let response;
  try {
    const client = new Anthropic({
      timeout: 110000,
      maxRetries: 1,
      fetch: (url, options) => fetch(url, options),
    });
    response = await client.messages.create({
      model,
      max_tokens: 16000,
      system,
      messages: [{ role: "user", content: JSON.stringify(input) }],
    });
  } catch (error) {
    // Only the status is logged. The full error can quote private source text.
    const status = error instanceof Anthropic.APIError ? error.status : "no response";
    console.error(`Anthropic request failed (${status}) for task ${task}, model ${model}.`);
    if (
      error instanceof Anthropic.AuthenticationError ||
      error instanceof Anthropic.PermissionDeniedError
    )
      throw new HttpError(
        503,
        "model_unconfigured",
        "Anthropic rejected the server's API key. The owner needs to check it.",
      );
    if (error instanceof Anthropic.NotFoundError)
      throw new HttpError(
        503,
        "model_unconfigured",
        "Anthropic does not know the model chosen for this task. In the chat, pick another model in the settings.",
      );
  }

  const text = (response?.content || [])
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("")
    .trim();
  if (!text || response.stop_reason === "max_tokens" || response.stop_reason === "refusal")
    throw new HttpError(502, "model_unavailable", "Claude could not finish this request. Try again.");
  return text;
}

module.exports = { complete, chatMenu, chatModel, DEFAULT_MODEL };
