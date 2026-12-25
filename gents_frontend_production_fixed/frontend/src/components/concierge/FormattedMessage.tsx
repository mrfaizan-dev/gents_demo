import type { ReactNode } from "react";

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRegex =
    /(\*\*[^*]+\*\*|https?:\/\/[^\s)]+|gentsbarberspa@gmail\.com|\(860\)\s*575-9405)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-neutral-950">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("http://") || token.startsWith("https://")) {
      const cleanUrl = token.replace(/[.,;!?]+$/, "");
      const trailing = token.slice(cleanUrl.length);
      nodes.push(
        <a
          key={`${keyPrefix}-u-${idx}`}
          href={cleanUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-neutral-400 underline-offset-2 hover:text-black"
        >
          {cleanUrl}
        </a>
      );
      if (trailing) nodes.push(trailing);
    } else if (token === "gentsbarberspa@gmail.com") {
      nodes.push(
        <a
          key={`${keyPrefix}-e-${idx}`}
          href={`mailto:${token}`}
          className="underline decoration-neutral-400 underline-offset-2 hover:text-black"
        >
          {token}
        </a>
      );
    } else if (token.includes("575-9405")) {
      nodes.push(
        <a
          key={`${keyPrefix}-p-${idx}`}
          href="tel:+18605759405"
          className="underline decoration-neutral-400 underline-offset-2 hover:text-black"
        >
          {token}
        </a>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
    idx += 1;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export default function FormattedMessage({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/).filter((b) => b.trim().length > 0);

  return (
    <div className="space-y-2.5 text-[13.5px] leading-relaxed text-neutral-800">
      {blocks.map((block, bIndex) => {
        const lines = block.split("\n").map((l) => l.trimEnd());
        const isUnordered = lines.every((l) => /^\s*[-*•]\s+/.test(l));
        const isOrdered = lines.every((l) => /^\s*\d+[.)]\s+/.test(l));

        if (isUnordered) {
          return (
            <ul key={bIndex} className="space-y-1.5 pl-4 list-disc marker:text-neutral-400">
              {lines.map((line, lIndex) => (
                <li key={lIndex}>
                  {renderInline(line.replace(/^\s*[-*•]\s+/, ""), `ul-${bIndex}-${lIndex}`)}
                </li>
              ))}
            </ul>
          );
        }

        if (isOrdered) {
          return (
            <ol key={bIndex} className="space-y-1.5 pl-5 list-decimal marker:text-neutral-500 marker:font-medium">
              {lines.map((line, lIndex) => (
                <li key={lIndex}>
                  {renderInline(line.replace(/^\s*\d+[.)]\s+/, ""), `ol-${bIndex}-${lIndex}`)}
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={bIndex} className="whitespace-pre-line">
            {renderInline(block, `p-${bIndex}`)}
          </p>
        );
      })}
    </div>
  );
}
