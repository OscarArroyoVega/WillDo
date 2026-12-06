// The four fixed output styles from docs/archive/api-contract.md.

const OUTPUT_STYLES = {
  summary: {
    label: "Summary",
    shape: "One or two short paragraphs of prose.",
  },
  bullet_points: {
    label: "Bullet points",
    shape: "Three to seven one-line bullets.",
  },
  briefing_doc: {
    label: "Briefing doc",
    shape:
      "Markdown with `## Overview`, `## Key points` (bullets), and `## What to do next` (bullets).",
  },
  faq: {
    label: "FAQ",
    shape:
      "Three to five question-and-answer pairs. Each question is a `###` heading with the answer as a paragraph below it.",
  },
};

function isOutputStyle(value) {
  return typeof value === "string" && Object.hasOwn(OUTPUT_STYLES, value);
}

module.exports = { OUTPUT_STYLES, isOutputStyle };
