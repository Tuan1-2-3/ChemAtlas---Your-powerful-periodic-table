import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Atom,
  BookMarked,
  Calculator,
  Droplets,
  FlaskConical,
} from 'lucide-react';
import { CHEMISTRY_FORMULAS } from '../data/formulas';
import { useI18n } from '../i18n/I18nContext';
import type { AppView } from '../types/chemistry';
import { autoSubscriptInput } from '../utils/balancer';
import {
  AVOGADRO_CONSTANT,
  computeDilution,
  computeMolarMass,
  computeSolutionMolarity,
  computeSolutionPercent,
  formatChemNumber,
  type GasConditionMode,
  localizeDecimal,
  MOLAR_VOLUME_DKC,
  MOLAR_VOLUME_DKTC,
} from '../utils/calculations';
import { MolarMassTab } from './calculator/MolarMassTab';
import { MolGasTab } from './calculator/MolGasTab';
import { SolutionTab } from './calculator/SolutionTab';

export type CalculatorTabId = 'molar' | 'mol' | 'solution';

interface CalculatorViewProps {
  onOpenElement: (z: number) => void;
  onNavigateView: (view: AppView) => void;
  appearanceControl?: React.ReactNode;
  initialTabRequest?: { tab: CalculatorTabId; nonce: number } | null;
}

const TABS: ReadonlyArray<{ id: CalculatorTabId; labelVi: string; labelEn: string; icon: typeof Atom }> = [
  { id: 'molar', labelVi: 'Phân tử khối & %m', labelEn: 'Molar mass & %m', icon: Atom },
  { id: 'mol', labelVi: 'Mol & Thể tích khí', labelEn: 'Moles & Gas volume', icon: FlaskConical },
  { id: 'solution', labelVi: 'Nồng độ & Pha loãng', labelEn: 'Concentration & Dilution', icon: Droplets },
];

function parseOptionalNumber(raw: string): number | null {
  const cleaned = raw.trim().replace(',', '.');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

export function CalculatorView({
  onOpenElement,
  onNavigateView,
  appearanceControl,
  initialTabRequest,
}: CalculatorViewProps) {
  const { lang, isEn, t } = useI18n();
  const [tab, setTab] = useState<CalculatorTabId>('molar');

  // Tab 1: Molar Mass
  const [formulaInput, setFormulaInput] = useState<string>(() => autoSubscriptInput('CuSO4·5H2O'));
  const molarResult = useMemo(() => computeMolarMass(formulaInput, lang), [formulaInput, lang]);

  // Tab 2: Mol & Gas Volume
  const [gasCondition, setGasCondition] = useState<GasConditionMode>('dkc');
  const [molM, setMolM] = useState<string>('98');
  const [molMass, setMolMass] = useState<string>(() => localizeDecimal('9,8', lang));
  const [molN, setMolN] = useState<string>(() => localizeDecimal('0,1', lang));
  const [molV, setMolV] = useState<string>(() => localizeDecimal('2,479', lang));
  const [molSourceLabel, setMolSourceLabel] = useState<string>('H₂SO₄');
  const [molAnchor, setMolAnchor] = useState<'n' | 'm' | 'V'>('m');

  // Tab 3: Solutions & Dilution
  const [cmN, setCmN] = useState<string>(() => localizeDecimal('0,2', lang));
  const [cmV, setCmV] = useState<string>(() => localizeDecimal('0,5', lang));
  const [cmC, setCmC] = useState<string>('');
  const [pMct, setPMct] = useState<string>('20');
  const [pMdd, setPMdd] = useState<string>('100');
  const [pC, setPC] = useState<string>('');
  const [dC1, setDC1] = useState<string>('2');
  const [dV1, setDV1] = useState<string>('100');
  const [dC2, setDC2] = useState<string>(() => localizeDecimal('0,5', lang));
  const [dV2, setDV2] = useState<string>('');

  // Auto-switch decimal separators across editable numeric fields when VI <-> EN toggles
  useEffect(() => {
    setMolM((v) => localizeDecimal(v, lang));
    setMolMass((v) => localizeDecimal(v, lang));
    setMolN((v) => localizeDecimal(v, lang));
    setMolV((v) => localizeDecimal(v, lang));
    setCmN((v) => localizeDecimal(v, lang));
    setCmV((v) => localizeDecimal(v, lang));
    setCmC((v) => localizeDecimal(v, lang));
    setPMct((v) => localizeDecimal(v, lang));
    setPMdd((v) => localizeDecimal(v, lang));
    setPC((v) => localizeDecimal(v, lang));
    setDC1((v) => localizeDecimal(v, lang));
    setDV1((v) => localizeDecimal(v, lang));
    setDC2((v) => localizeDecimal(v, lang));
    setDV2((v) => localizeDecimal(v, lang));
  }, [lang]);

  const molarVolume = gasCondition === 'dkc' ? MOLAR_VOLUME_DKC : MOLAR_VOLUME_DKTC;

  const molMetrics = useMemo(() => {
    const M = parseOptionalNumber(molM);
    const m = parseOptionalNumber(molMass);
    const n = parseOptionalNumber(molN);
    const V = parseOptionalNumber(molV);

    let activeN: number | null = null;
    if (molAnchor === 'n' && n !== null && Number.isFinite(n) && n >= 0) {
      activeN = n;
    } else if (
      molAnchor === 'm' &&
      m !== null &&
      M !== null &&
      Number.isFinite(m) &&
      Number.isFinite(M) &&
      m >= 0 &&
      M > 0
    ) {
      activeN = m / M;
    } else if (molAnchor === 'V' && V !== null && Number.isFinite(V) && V >= 0) {
      activeN = V / molarVolume;
    }

    const outVDkc = activeN !== null ? activeN * MOLAR_VOLUME_DKC : null;
    const outVDktc = activeN !== null ? activeN * MOLAR_VOLUME_DKTC : null;
    const outParticles = activeN !== null ? activeN * AVOGADRO_CONSTANT : null;

    return { activeN, outVDkc, outVDktc, outParticles };
  }, [molM, molMass, molN, molV, molAnchor, molarVolume]);

  const handleMolAnchorChange = (anchor: 'n' | 'm' | 'V', rawVal: string) => {
    setMolAnchor(anchor);
    if (anchor === 'm') setMolMass(rawVal);
    if (anchor === 'n') setMolN(rawVal);
    if (anchor === 'V') setMolV(rawVal);

    const parsed = parseOptionalNumber(rawVal);
    const M = parseOptionalNumber(molM);
    if (parsed === null || !Number.isFinite(parsed) || parsed < 0) return;

    let n = 0;
    if (anchor === 'n') n = parsed;
    if (anchor === 'm') {
      if (M === null || !Number.isFinite(M) || M <= 0) return;
      n = parsed / M;
    }
    if (anchor === 'V') n = parsed / molarVolume;

    if (anchor !== 'n') setMolN(formatChemNumber(n, 4, lang));
    if (anchor !== 'm' && M !== null && Number.isFinite(M) && M > 0) {
      setMolMass(formatChemNumber(n * M, 4, lang));
    }
    if (anchor !== 'V') setMolV(formatChemNumber(n * molarVolume, 4, lang));
  };

  const handleToggleGasCondition = (next: GasConditionMode) => {
    setGasCondition(next);
    const nextVm = next === 'dkc' ? MOLAR_VOLUME_DKC : MOLAR_VOLUME_DKTC;
    if (molMetrics.activeN !== null) {
      setMolV(formatChemNumber(molMetrics.activeN * nextVm, 4, lang));
    }
  };

  const sendMolarMassToMolTab = () => {
    if (!molarResult.ok) return;
    setMolM(formatChemNumber(molarResult.molarMass, 3, lang));
    setMolSourceLabel(molarResult.unicodeText);
    setMolAnchor('n');
    const nVal = parseOptionalNumber(molN);
    const effectiveN = nVal !== null && Number.isFinite(nVal) && nVal >= 0 ? nVal : 1;
    setMolN(formatChemNumber(effectiveN, 4, lang));
    setMolMass(formatChemNumber(effectiveN * molarResult.molarMass, 4, lang));
    setMolV(formatChemNumber(effectiveN * molarVolume, 4, lang));
    setTab('mol');
  };

  const molarityRes = useMemo(() => {
    const n = parseOptionalNumber(cmN);
    const v = parseOptionalNumber(cmV);
    const c = parseOptionalNumber(cmC);
    if (Number.isNaN(n) || Number.isNaN(v) || Number.isNaN(c)) {
      return {
        ok: false as const,
        error: t(
          'Hãy nhập số hợp lệ (dùng dấu phẩy hoặc chấm).',
          'Please enter valid numbers (use comma or dot).',
        ),
      };
    }
    return computeSolutionMolarity(n, v, c, lang);
  }, [cmN, cmV, cmC, t, lang]);

  const percentRes = useMemo(() => {
    const mct = parseOptionalNumber(pMct);
    const mdd = parseOptionalNumber(pMdd);
    const c = parseOptionalNumber(pC);
    if (Number.isNaN(mct) || Number.isNaN(mdd) || Number.isNaN(c)) {
      return { ok: false as const, error: t('Hãy nhập số hợp lệ.', 'Please enter valid numbers.') };
    }
    return computeSolutionPercent(mct, mdd, c, lang);
  }, [pMct, pMdd, pC, t, lang]);

  const dilutionRes = useMemo(() => {
    const c1 = parseOptionalNumber(dC1);
    const v1 = parseOptionalNumber(dV1);
    const c2 = parseOptionalNumber(dC2);
    const v2 = parseOptionalNumber(dV2);
    if (Number.isNaN(c1) || Number.isNaN(v1) || Number.isNaN(c2) || Number.isNaN(v2)) {
      return { ok: false as const, error: t('Hãy nhập số hợp lệ.', 'Please enter valid numbers.') };
    }
    return computeDilution(c1, v1, c2, v2, lang);
  }, [dC1, dV1, dC2, dV2, t, lang]);

  useEffect(() => {
    if (!initialTabRequest) return;
    setTab(initialTabRequest.tab);
  }, [initialTabRequest]);

  return (
    <div className="space-y-4">
      <section className="glass-panel rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="inline-flex items-center gap-2 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl dark:text-white">
              <Calculator className="accent-text h-5 w-5 sm:h-6 sm:w-6" />
              {t('Máy Tính Hóa Học', 'Chemistry Calculator')}
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm dark:text-slate-300">
              {t(
                'Tính nhanh phân tử khối (hỗ trợ ngoặc & muối ngậm nước), đổi mol ở ',
                'Compute molar mass (brackets & hydrates), convert moles at ',
              )}
              <strong className="font-semibold text-slate-900 dark:text-white">
                {isEn ? 'SATP (24.79 L)' : 'ĐKC (24,79 L)'}
              </strong>{' '}
              /{' '}
              <strong className="font-semibold text-slate-900 dark:text-white">
                {isEn ? 'STP (22.4 L)' : 'ĐKTC (22,4 L)'}
              </strong>
              {t(', nồng độ và pha loãng dung dịch.', ', concentrations, and solution dilutions.')}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {appearanceControl}
            <button
              type="button"
              onClick={() => onNavigateView('formulas')}
              className="glass-tonal inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-slate-800 transition-colors hover:bg-white/90 whitespace-nowrap shrink-0 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <BookMarked className="accent-text h-3.5 w-3.5" />
              {isEn
                ? `Browse ${CHEMISTRY_FORMULAS.length} formulas`
                : `Tra cứu ${CHEMISTRY_FORMULAS.length} công thức`}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label={t('Các công cụ tính toán hóa học', 'Chemistry calculator tools')}
          className="no-scrollbar mt-4 flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {TABS.map((tabItem) => {
            const Icon = tabItem.icon;
            const active = tab === tabItem.id;
            return (
              <button
                key={tabItem.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setTab(tabItem.id)}
                className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'accent-btn shadow-sm'
                    : 'glass-tonal text-slate-700 hover:bg-white/80 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-slate-800/80 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                {isEn ? tabItem.labelEn : tabItem.labelVi}
              </button>
            );
          })}
        </div>
      </section>

      {tab === 'molar' && (
        <MolarMassTab
          formulaInput={formulaInput}
          onChangeFormula={setFormulaInput}
          molarResult={molarResult}
          onOpenElement={onOpenElement}
          onSendToMolTab={sendMolarMassToMolTab}
        />
      )}

      {tab === 'mol' && (
        <MolGasTab
          gasCondition={gasCondition}
          molarVolume={molarVolume}
          molM={molM}
          molN={molN}
          molMass={molMass}
          molV={molV}
          molSourceLabel={molSourceLabel}
          molAnchor={molAnchor}
          outVDkc={molMetrics.outVDkc}
          outVDktc={molMetrics.outVDktc}
          outParticles={molMetrics.outParticles}
          onToggleGasCondition={handleToggleGasCondition}
          onChangeM={(val) => {
            setMolM(val);
            setMolSourceLabel('');
            const parsedM = parseOptionalNumber(val);
            if (
              parsedM !== null &&
              Number.isFinite(parsedM) &&
              parsedM > 0 &&
              molMetrics.activeN !== null
            ) {
              setMolMass(formatChemNumber(molMetrics.activeN * parsedM, 4, lang));
            }
          }}
          onChangeAnchor={handleMolAnchorChange}
          onGoToMolarTab={() => setTab('molar')}
        />
      )}

      {tab === 'solution' && (
        <SolutionTab
          cmN={cmN}
          cmV={cmV}
          cmC={cmC}
          onChangeCmN={setCmN}
          onChangeCmV={setCmV}
          onChangeCmC={setCmC}
          molarityRes={molarityRes}
          pMct={pMct}
          pMdd={pMdd}
          pC={pC}
          onChangePMct={setPMct}
          onChangePMdd={setPMdd}
          onChangePC={setPC}
          percentRes={percentRes}
          dC1={dC1}
          dV1={dV1}
          dC2={dC2}
          dV2={dV2}
          onChangeDC1={setDC1}
          onChangeDV1={setDV1}
          onChangeDC2={setDC2}
          onChangeDV2={setDV2}
          dilutionRes={dilutionRes}
        />
      )}
    </div>
  );
}
