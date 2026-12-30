import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface MathTexProps {
  tex: string;
  displayMode?: boolean;
  className?: string;
  label?: string;
}

export function MathTex({ tex, displayMode = false, className = '', label }: MathTexProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode,
        throwOnError: false,
        strict: 'ignore',
        output: 'html',
      });
    } catch {
      return null;
    }
  }, [tex, displayMode]);

  if (html === null) {
    return <span className={className}>{label ?? tex}</span>;
  }

  return (
    <span
      className={className}
      aria-label={label}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

interface RichMathTextProps {
  text: string;
  className?: string;
}

/**
 * Renders Vietnamese prose containing inline `$...$` LaTeX spans via KaTeX.
 */
export function RichMathText({ text, className = '' }: RichMathTextProps) {
  const segments = useMemo(() => {
    const out: Array<{ kind: 'text' | 'math'; value: string }> = [];
    const regex = /\$([^$]+)\$/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        out.push({ kind: 'text', value: text.slice(lastIndex, match.index) });
      }
      out.push({ kind: 'math', value: match[1] });
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < text.length) {
      out.push({ kind: 'text', value: text.slice(lastIndex) });
    }
    return out;
  }, [text]);

  return (
    <span className={className}>
      {segments.map((seg, idx) =>
        seg.kind === 'math' ? (
          <MathTex key={idx} tex={seg.value} displayMode={false} className="align-baseline" />
        ) : (
          <span key={idx}>{seg.value}</span>
        ),
      )}
    </span>
  );
}
