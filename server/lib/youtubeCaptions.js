// Fetches a public video's captions from YouTube.
//
// YouTube has no official service for reading another channel's captions.
// This asks YouTube's own player service the way its Android app does, which
// is the method open-source transcript tools use. It is unofficial: it is
// outside YouTube's terms for automated access, it can stop working without
// notice, and YouTube often refuses it from cloud servers. When it fails, the
// user can still paste the transcript by hand.

const { HttpError, invalid } = require("./http");

const PLAYER = "https://www.youtube.com/youtubei/v1/player?prettyPrint=false";
const APP = { clientName: "ANDROID", clientVersion: "20.10.38", androidSdkVersion: 30 };
const APP_AGENT = "com.google.android.youtube/20.10.38 (Linux; U; Android 11) gzip";

const unavailable = (message) => new HttpError(502, "source_unavailable", message);

// "en-US" and "en" are the same language for this purpose.
const language = (track) => String(track?.languageCode || "").split("-")[0].toLowerCase();

// Picks the captions in the language spoken in the video.
//
// A video can list captions in many languages, alphabetically (Arabic first):
// translations a person wrote, and automatic ones YouTube makes for its dubbed
// audio. Automatic captions are marked "asr". Two things point at the spoken
// language: the track YouTube marks as the default (`list` is its caption
// list), or a single automatic track. Captions a person wrote in that language
// come first, then the track itself.
//
// With neither, the language is a guess: written captions before automatic
// ones, English before the rest.
function pickTrack(tracks, list = {}) {
  const written = tracks.filter((track) => track.kind !== "asr");
  const automatic = tracks.filter((track) => track.kind === "asr");
  const audio = list.audioTracks?.[list.defaultAudioTrackIndex ?? 0];
  const spoken =
    tracks[audio?.defaultCaptionTrackIndex] || (automatic.length === 1 ? automatic[0] : null);
  if (spoken) return written.find((track) => language(track) === language(spoken)) || spoken;
  const english = (track) => language(track) === "en";
  return written.find(english) || written[0] || automatic.find(english) || automatic[0];
}

async function getJson(url, options) {
  try {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(15000) });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

// Returns { title, language, generated, lines: [{ seconds, text }] }.
async function fetchCaptions(id) {
  const player = await getJson(PLAYER, {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": APP_AGENT },
    body: JSON.stringify({ context: { client: APP }, videoId: id }),
  });
  if (!player)
    throw unavailable("YouTube did not answer. Try again, or paste the transcript instead.");

  const status = player.playabilityStatus?.status;
  if (status === "ERROR") throw invalid("YouTube has no public video at that link.");
  if (status !== "OK")
    throw unavailable(
      "YouTube would not share this video. It may be private, age-restricted, or closed to automatic requests. Paste the transcript instead.",
    );

  const list = player.captions?.playerCaptionsTracklistRenderer || {};
  const tracks = list.captionTracks || [];
  if (!tracks.length)
    throw new HttpError(
      400,
      "no_captions",
      "This video has no captions, so there is no transcript to fetch. Paste one instead.",
    );
  const track = pickTrack(tracks, list);
  // One line for the owner, to explain a transcript in an unexpected language.
  const label = (item) => (item.languageCode || "?") + (item.kind === "asr" ? " (automatic)" : "");
  console.info(
    `YouTube captions for ${id}: using ${label(track)}; available: ${tracks.map(label).join(", ")}; ` +
      `YouTube default: ${list.audioTracks?.[list.defaultAudioTrackIndex ?? 0]?.defaultCaptionTrackIndex ?? "none"}.`,
  );

  // The caption address comes from YouTube's reply. Only follow it if it
  // really points at YouTube's caption service.
  let address;
  try {
    address = new URL(track.baseUrl);
  } catch {
    address = null;
  }
  if (
    !address ||
    address.protocol !== "https:" ||
    address.hostname !== "www.youtube.com" ||
    address.pathname !== "/api/timedtext"
  )
    throw unavailable("YouTube returned an unusable transcript address. Paste the transcript instead.");
  address.searchParams.set("fmt", "json3");

  const captions = await getJson(address, {});
  const lines = (captions?.events || [])
    .map((event) => ({
      seconds: Math.floor((event.tStartMs || 0) / 1000),
      text: (event.segs || [])
        .map((part) => part.utf8 || "")
        .join("")
        .replace(/\s+/g, " ")
        .trim(),
    }))
    .filter((line) => line.text);
  if (!lines.length)
    throw unavailable("YouTube returned an empty transcript. Try again, or paste the transcript instead.");

  return {
    title: String(player.videoDetails?.title || "").trim().slice(0, 200),
    language: track.languageCode || null,
    generated: track.kind === "asr",
    lines,
  };
}

module.exports = { fetchCaptions, pickTrack };
