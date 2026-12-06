// A small Markdown renderer for the subset the four output styles use:
// headings (#, ##, ###), "-" bullets, numbered lists, **bold**, and paragraphs.
// It builds React elements directly, so no raw HTML is ever injected.

const HEADING = /^(#{1,6})\s+(.*)$/;
const BULLET = /^[-*]\s+(.*)$/;
const NUMBERED = /^\d+[.)]\s+(.*)$/;
const RULE = /^(-{3,}|\*{3,})$/;

// Turns the text into a flat list of blocks: heading, ul, ol, rule, paragraph.
export function parseMarkdown(text) {
  const blocks = [];
  let paragraph = null;
  let list = null;
  // True after a blank line. A list survives one, so "1. 2. 3." items
  // separated by blank lines stay one list instead of restarting at 1.
  let afterBlank = false;

  const closeOpenBlocks = () => {
    paragraph = null;
    list = null;
  };

  for (const rawLine of String(text || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    const indented = /^\s+/.test(rawLine);
    const followsBlank = afterBlank;
    afterBlank = !line;

    if (!line) {
      paragraph = null;
      continue;
    }

    if (RULE.test(line)) {
      closeOpenBlocks();
      blocks.push({ type: 'rule' });
      continue;
    }

    const heading = line.match(HEADING);
    if (heading) {
      closeOpenBlocks();
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2] });
      continue;
    }

    const bullet = line.match(BULLET);
    const numbered = bullet ? null : line.match(NUMBERED);
    if (bullet || numbered) {
      const type = bullet ? 'ul' : 'ol';
      if (!list || list.type !== type) {
        list = { type, items: [] };
        blocks.push(list);
      }
      paragraph = null;
      list.items.push((bullet || numbered)[1]);
      continue;
    }

    // An indented line right after a list item continues that item.
    if (list && indented && !followsBlank) {
      list.items[list.items.length - 1] += ' ' + line;
      continue;
    }

    if (!paragraph) {
      list = null;
      paragraph = { type: 'paragraph', text: line };
      blocks.push(paragraph);
    } else {
      paragraph.text += ' ' + line;
    }
  }

  return blocks;
}

const HEADING_CLASSES = {
  1: 'text-[22px] leading-tight',
  2: 'text-xl leading-tight',
  3: 'text-base font-semibold',
};

export default function Markdown({ text, compact = false, citations = [], onReference }) {
  // Legacy answers stored citations in ascending marker order without a number.
  const numbers = [...new Set([...text.matchAll(/\[(\d+)\]/g)].map((m) => +m[1]))].sort(
    (a, b) => a - b,
  );
  const byNumber = new Map(citations.map((ref, i) => [ref.number ?? numbers[i], ref]));
  function renderInline(line) {
    return line.split(/(\*\*[^*]+\*\*|\[\d+\])/g).map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**'))
        return <strong key={i}>{renderInline(part.slice(2, -2))}</strong>;
      const ref = byNumber.get(Number(part.slice(1, -1)));
      if (onReference && /^\[\d+\]$/.test(part) && ref)
        return (
          <button
            key={i}
            type="button"
            className="cite"
            aria-label={`Open reference ${part}: ${ref.title}`}
            onClick={(e) => {
              e.stopPropagation();
              onReference(ref);
            }}
          >
            {part.slice(1, -1)}
          </button>
        );
      return part;
    });
  }
  const blocks = parseMarkdown(text);
  const gap = compact ? 'space-y-2' : 'space-y-3';

  return (
    <div className={`${gap} break-words text-[15px] leading-[1.6]`}>
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          if (compact) {
            // In the chat, headings are shown as bold lines. Real heading
            // elements are kept for the output box, where the answer is read.
            return (
              <p key={index} className="text-base font-semibold">
                {renderInline(block.text)}
              </p>
            );
          }
          // "##" becomes <h2>, "###" becomes <h3>, and so on.
          const Tag = `h${block.level}`;
          const className = HEADING_CLASSES[block.level] || 'text-sm font-semibold';
          return (
            <Tag key={index} className={`${className} pt-1`}>
              {renderInline(block.text)}
            </Tag>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul key={index} className="list-disc space-y-1.5 pl-[22px]">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol key={index} className="list-decimal space-y-1.5 pl-[22px]">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{renderInline(item)}</li>
              ))}
            </ol>
          );
        }
        if (block.type === 'rule') {
          return <hr key={index} className="border-[#111111]" />;
        }
        return <p key={index}>{renderInline(block.text)}</p>;
      })}
    </div>
  );
}
