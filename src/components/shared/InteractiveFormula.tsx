import type { FormulaToken } from '../../utils/balancer';

interface InteractiveFormulaProps {
  tokens: FormulaToken[];
  onOpenElement: (z: number) => void;
  isEn: boolean;
}

/** Render tokenized chemical formula with clickable element symbols opening the Bohr inspector. */
export function InteractiveFormula({
  tokens,
  onOpenElement,
  isEn,
}: InteractiveFormulaProps) {
  return (
    <span>
      {tokens.map((tk, idx) => {
        if (tk.kind === 'element' && tk.z !== null) {
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onOpenElement(tk.z!)}
              title={isEn ? `Open element card for ${tk.symbol}` : `Mở thẻ nguyên tố ${tk.symbol}`}
              className="cursor-pointer rounded px-[1px] font-bold transition-colors hover:bg-black/8 hover:underline dark:hover:bg-white/12"
            >
              {tk.symbol}
            </button>
          );
        }
        if (tk.kind === 'sub') {
          return (
            <sub key={idx} className="font-mono text-[0.72em] font-semibold">
              {tk.value}
            </sub>
          );
        }
        if (tk.kind === 'sup') {
          return (
            <sup key={idx} className="ml-[1px] font-mono text-[0.68em] font-bold">
              {tk.value}
            </sup>
          );
        }
        return <span key={idx}>{tk.kind === 'element' ? tk.symbol : tk.value}</span>;
      })}
    </span>
  );
}
