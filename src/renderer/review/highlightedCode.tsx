import { h, useMemo } from "../vendor/preact.js";
import { highlightLine } from "./syntaxHighlight.js";

export function HighlightedCode({ code, language }: { code: string; language: string }) {
  const tokens = useMemo(() => highlightLine(code, language), [code, language]);
  return (
    <span>
      {tokens.map((token) => (
        <span class="token" style={{ color: token.color }}>
          {token.content}
        </span>
      ))}
    </span>
  );
}
