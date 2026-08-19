import React, { useState, useEffect } from 'react';
import {
  Calculator as CalcIcon,
  Delete,
  RotateCcw,
  History,
  Copy,
  Check,
  Binary,
  Sparkles,
  HelpCircle,
  Equal
} from 'lucide-react';
import {
  evaluateScientificExpression,
  evaluateBitwise,
  AngleMode,
  BitLength,
  CalcHistoryItem
} from '../utils/calculator';
import { haptics } from '../utils/haptics';

export const OfflineCalculator: React.FC = () => {
  const [mode, setMode] = useState<'scientific' | 'programmer'>('scientific');
  const [angleMode, setAngleMode] = useState<AngleMode>('DEG');
  const [expression, setExpression] = useState<string>('');
  const [resultDisplay, setResultDisplay] = useState<string>('0');
  const [memoryVal, setMemoryVal] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const [history, setHistory] = useState<CalcHistoryItem[]>([]);

  // Programmer Mode states
  const [bitLength, setBitLength] = useState<BitLength>(32);
  const [progVal, setProgVal] = useState<bigint>(0n);
  const [progRadix, setProgRadix] = useState<'HEX' | 'DEC' | 'OCT' | 'BIN'>('DEC');
  const [progOp, setProgOp] = useState<'AND' | 'OR' | 'XOR' | 'SHL' | 'SHR' | null>(null);
  const [progBuffer, setProgBuffer] = useState<bigint | null>(null);

  // Live expression preview in scientific mode
  useEffect(() => {
    if (mode === 'scientific' && expression.trim().length > 0) {
      const evalRes = evaluateScientificExpression(expression, angleMode);
      if (evalRes.success) {
        setResultDisplay(evalRes.result);
      }
    } else if (mode === 'scientific' && expression.trim().length === 0) {
      setResultDisplay('0');
    }
  }, [expression, angleMode, mode]);

  const handleAppend = (sym: string) => {
    haptics.trigger('light');
    setExpression((prev) => prev + sym);
  };

  const handleClear = () => {
    haptics.trigger('medium');
    setExpression('');
    setResultDisplay('0');
  };

  const handleBackspace = () => {
    haptics.trigger('light');
    setExpression((prev) => prev.slice(0, -1));
  };

  const handleEvaluate = () => {
    if (!expression.trim()) return;
    haptics.trigger('success');
    const evalRes = evaluateScientificExpression(expression, angleMode);
    if (evalRes.success) {
      const item: CalcHistoryItem = {
        id: Math.random().toString(),
        expression,
        result: evalRes.result,
        timestamp: Date.now(),
        mode: 'scientific',
      };
      setHistory((prev) => [item, ...prev.slice(0, 19)]);
      setExpression(evalRes.result);
      setResultDisplay(evalRes.result);
    } else {
      setResultDisplay('Error');
    }
  };

  // Memory functions
  const handleMemory = (action: 'MC' | 'MR' | 'M+' | 'M-') => {
    haptics.trigger('selection');
    const currentNum = parseFloat(resultDisplay) || 0;
    if (action === 'MC') setMemoryVal(0);
    else if (action === 'MR') setExpression((prev) => prev + memoryVal.toString());
    else if (action === 'M+') setMemoryVal((prev) => prev + currentNum);
    else if (action === 'M-') setMemoryVal((prev) => prev - currentNum);
  };

  const handleCopy = (text: string) => {
    haptics.trigger('light');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  // Programmer mode helpers
  const handleProgDigit = (digit: string) => {
    haptics.trigger('light');
    let nextStr = progVal.toString(
      progRadix === 'HEX' ? 16 : progRadix === 'DEC' ? 10 : progRadix === 'OCT' ? 8 : 2
    );
    if (nextStr === '0') nextStr = digit;
    else nextStr += digit;

    try {
      let radixBase = progRadix === 'HEX' ? 16 : progRadix === 'DEC' ? 10 : progRadix === 'OCT' ? 8 : 2;
      const mask = (1n << BigInt(bitLength)) - 1n;
      const parsed = BigInt(
        radixBase === 16 ? '0x' + nextStr : radixBase === 2 ? '0b' + nextStr : radixBase === 8 ? '0o' + nextStr : nextStr
      );
      setProgVal(parsed & mask);
    } catch {
      // ignore parse overflow
    }
  };

  const handleProgBitOp = (op: 'AND' | 'OR' | 'XOR' | 'NOT' | 'SHL' | 'SHR') => {
    haptics.trigger('selection');
    if (op === 'NOT') {
      const res = evaluateBitwise(progVal, 0n, 'NOT', bitLength);
      setProgVal(res);
    } else {
      setProgBuffer(progVal);
      setProgOp(op);
      setProgVal(0n);
    }
  };

  const handleProgEqual = () => {
    if (progBuffer !== null && progOp) {
      haptics.trigger('success');
      const res = evaluateBitwise(progBuffer, progVal, progOp, bitLength);
      const item: CalcHistoryItem = {
        id: Math.random().toString(),
        expression: `${progBuffer.toString(10)} ${progOp} ${progVal.toString(10)}`,
        result: res.toString(10),
        timestamp: Date.now(),
        mode: 'programmer',
      };
      setHistory((prev) => [item, ...prev.slice(0, 19)]);
      setProgVal(res);
      setProgBuffer(null);
      setProgOp(null);
    }
  };

  return (
    <div className="space-y-6 pb-24 max-w-4xl mx-auto px-4">
      {/* Top Banner */}
      <div className="glass-panel rounded-3xl p-6 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-400">
              <CalcIcon className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">Offline Scientific & Programmer Calculator</h1>
              <p className="text-xs text-slate-400">
                Zero network latency, trigonometry, logarithms, bitwise logic & memory registers
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-900/80 p-1 rounded-2xl border border-slate-800 self-start sm:self-auto">
            <button
              onClick={() => setMode('scientific')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                mode === 'scientific'
                  ? 'bg-indigo-500 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Scientific
            </button>
            <button
              onClick={() => setMode('programmer')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all ${
                mode === 'programmer'
                  ? 'bg-indigo-500 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Binary className="w-3.5 h-3.5" />
              Programmer (Bitwise)
            </button>
          </div>
        </div>
      </div>

      {/* Main Calculator Grid */}
      {mode === 'scientific' ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Main Keypad & Display */}
          <div className="md:col-span-8 space-y-4">
            <div className="glass-panel rounded-3xl p-6 border border-white/10 space-y-4">
              {/* Display Area */}
              <div className="glass-card rounded-2xl p-4 text-right space-y-1">
                <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setAngleMode(angleMode === 'DEG' ? 'RAD' : 'DEG')}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold border border-slate-700"
                    >
                      {angleMode}
                    </button>
                    {memoryVal !== 0 && (
                      <span className="text-amber-400 text-[10px] font-bold">M: {memoryVal}</span>
                    )}
                  </div>
                  <span className="truncate max-w-[200px] text-slate-500">
                    {expression || 'Ready'}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={() => handleCopy(resultDisplay)}
                    className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                    title="Copy result"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                  <div className="text-3xl font-extrabold font-mono text-white tracking-tight truncate pl-2">
                    {resultDisplay}
                  </div>
                </div>
              </div>

              {/* Memory Buttons */}
              <div className="grid grid-cols-4 gap-2 text-xs font-mono">
                {(['MC', 'MR', 'M+', 'M-'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => handleMemory(m)}
                    className="py-1.5 rounded-xl bg-slate-800/50 hover:bg-slate-700/60 border border-slate-700/40 text-slate-300 font-semibold transition-all"
                  >
                    {m}
                  </button>
                ))}
              </div>

              {/* Scientific Functions Keypad */}
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {[
                  { label: 'sin', val: 'sin(' },
                  { label: 'cos', val: 'cos(' },
                  { label: 'tan', val: 'tan(' },
                  { label: 'ln', val: 'ln(' },
                  { label: 'log', val: 'log(' },
                  { label: '√', val: 'sqrt(' },
                  { label: 'π', val: 'π' },
                  { label: 'e', val: 'e' },
                  { label: '^', val: '^' },
                  { label: '(', val: '(' },
                  { label: ')', val: ')' },
                  { label: 'n!', val: '!' },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    onClick={() => handleAppend(btn.val)}
                    className="glass-button py-2.5 rounded-xl text-xs font-semibold text-sky-300 hover:text-white hover:bg-sky-500/20"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              {/* Standard Arithmetic Matrix */}
              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-800">
                <button
                  onClick={handleClear}
                  className="glass-button py-3 rounded-2xl text-xs font-bold text-rose-400 hover:bg-rose-500/20"
                >
                  AC
                </button>
                <button
                  onClick={handleBackspace}
                  className="glass-button py-3 rounded-2xl text-xs font-bold text-slate-300 hover:bg-slate-700"
                >
                  <Delete className="w-4 h-4 mx-auto" />
                </button>
                <button
                  onClick={() => handleAppend('%')}
                  className="glass-button py-3 rounded-2xl text-xs font-bold text-sky-300 hover:bg-sky-500/20"
                >
                  %
                </button>
                <button
                  onClick={() => handleAppend('÷')}
                  className="glass-button py-3 rounded-2xl text-sm font-bold text-indigo-300 bg-indigo-500/20 hover:bg-indigo-500/30"
                >
                  ÷
                </button>

                {/* 7 8 9 × */}
                <button onClick={() => handleAppend('7')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">7</button>
                <button onClick={() => handleAppend('8')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">8</button>
                <button onClick={() => handleAppend('9')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">9</button>
                <button
                  onClick={() => handleAppend('×')}
                  className="glass-button py-3 rounded-2xl text-sm font-bold text-indigo-300 bg-indigo-500/20 hover:bg-indigo-500/30"
                >
                  ×
                </button>

                {/* 4 5 6 - */}
                <button onClick={() => handleAppend('4')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">4</button>
                <button onClick={() => handleAppend('5')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">5</button>
                <button onClick={() => handleAppend('6')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">6</button>
                <button
                  onClick={() => handleAppend('−')}
                  className="glass-button py-3 rounded-2xl text-sm font-bold text-indigo-300 bg-indigo-500/20 hover:bg-indigo-500/30"
                >
                  −
                </button>

                {/* 1 2 3 + */}
                <button onClick={() => handleAppend('1')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">1</button>
                <button onClick={() => handleAppend('2')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">2</button>
                <button onClick={() => handleAppend('3')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">3</button>
                <button
                  onClick={() => handleAppend('+')}
                  className="glass-button py-3 rounded-2xl text-sm font-bold text-indigo-300 bg-indigo-500/20 hover:bg-indigo-500/30"
                >
                  +
                </button>

                {/* 0 . = */}
                <button onClick={() => handleAppend('0')} className="glass-button py-3 rounded-2xl text-base font-bold text-white col-span-2">0</button>
                <button onClick={() => handleAppend('.')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">.</button>
                <button
                  id="btn-calc-equal"
                  onClick={handleEvaluate}
                  className="py-3 rounded-2xl text-base font-bold text-white bg-gradient-to-tr from-indigo-500 to-sky-500 hover:from-indigo-600 hover:to-sky-600 shadow-lg shadow-indigo-500/30 flex items-center justify-center"
                >
                  <Equal className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          {/* History Roll */}
          <div className="md:col-span-4 space-y-4">
            <div className="glass-panel rounded-3xl p-5 border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <History className="w-4 h-4 text-slate-400" />
                  Calculation Tape
                </h3>
                {history.length > 0 && (
                  <button
                    onClick={() => setHistory([])}
                    className="text-[10px] text-slate-500 hover:text-rose-400 font-mono"
                  >
                    Clear Tape
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No calculations recorded yet. All your scientific equations will appear here.
                </div>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setExpression(item.result)}
                      className="glass-card-interactive p-2.5 rounded-xl text-xs font-mono cursor-pointer"
                    >
                      <div className="text-slate-400 text-[11px] truncate">{item.expression} =</div>
                      <div className="text-white font-bold text-sm text-right">{item.result}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Programmer Bitwise Mode */
        <div className="glass-panel rounded-3xl p-6 border border-white/10 space-y-5 animate-fadeIn">
          {/* Header Bit Length Controls */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-300">Word Size:</span>
              {( [8, 16, 32, 64] as const ).map((bl) => (
                <button
                  key={bl}
                  onClick={() => setBitLength(bl)}
                  className={`px-2.5 py-1 rounded-xl text-xs font-mono font-bold transition-all ${
                    bitLength === bl
                      ? 'bg-indigo-500 text-white'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {bl === 8 ? 'BYTE' : bl === 16 ? 'WORD' : bl === 32 ? 'DWORD' : 'QWORD'}
                </button>
              ))}
            </div>

            {progOp && progBuffer !== null && (
              <span className="text-xs font-mono text-indigo-300 bg-indigo-500/20 px-2.5 py-1 rounded-lg border border-indigo-400/30">
                Active Op: {progBuffer.toString(10)} {progOp} ...
              </span>
            )}
          </div>

          {/* Radix Live Matrix (HEX, DEC, OCT, BIN) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono">
            {(['HEX', 'DEC', 'OCT', 'BIN'] as const).map((r) => {
              const valFormatted =
                r === 'HEX'
                  ? '0x' + progVal.toString(16).toUpperCase()
                  : r === 'DEC'
                  ? progVal.toString(10)
                  : r === 'OCT'
                  ? '0o' + progVal.toString(8)
                  : progVal.toString(2).padStart(bitLength, '0');
              const isSelected = progRadix === r;

              return (
                <div
                  key={r}
                  onClick={() => setProgRadix(r)}
                  className={`glass-card p-3 rounded-2xl cursor-pointer transition-all border ${
                    isSelected ? 'border-indigo-400/60 bg-indigo-500/10' : 'border-white/5 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span className="font-bold">{r}</span>
                    {isSelected && <span className="text-indigo-400 text-[10px]">Active Input</span>}
                  </div>
                  <div className="text-white font-bold text-sm truncate pt-1">{valFormatted}</div>
                </div>
              );
            })}
          </div>

          {/* Bitwise Ops Buttons & Numbers */}
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
            {(['AND', 'OR', 'XOR', 'NOT', 'SHL', 'SHR'] as const).map((op) => (
              <button
                key={op}
                onClick={() => handleProgBitOp(op)}
                className="glass-button py-2.5 rounded-xl text-xs font-bold text-sky-300 hover:bg-sky-500/20"
              >
                {op}
              </button>
            ))}
          </div>

          {/* Hex & Decimal keypad */}
          <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-800">
            <button
              onClick={() => {
                setProgVal(0n);
                setProgBuffer(null);
                setProgOp(null);
              }}
              className="glass-button py-3 rounded-2xl text-xs font-bold text-rose-400"
            >
              CLR
            </button>
            <button
              onClick={() => handleProgDigit('A')}
              disabled={progRadix !== 'HEX'}
              className="glass-button py-3 rounded-2xl text-sm font-bold text-slate-200 disabled:opacity-30"
            >
              A
            </button>
            <button
              onClick={() => handleProgDigit('B')}
              disabled={progRadix !== 'HEX'}
              className="glass-button py-3 rounded-2xl text-sm font-bold text-slate-200 disabled:opacity-30"
            >
              B
            </button>
            <button
              onClick={() => handleProgDigit('C')}
              disabled={progRadix !== 'HEX'}
              className="glass-button py-3 rounded-2xl text-sm font-bold text-slate-200 disabled:opacity-30"
            >
              C
            </button>

            {/* 7 8 9 D */}
            <button onClick={() => handleProgDigit('7')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">7</button>
            <button onClick={() => handleProgDigit('8')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">8</button>
            <button onClick={() => handleProgDigit('9')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">9</button>
            <button
              onClick={() => handleProgDigit('D')}
              disabled={progRadix !== 'HEX'}
              className="glass-button py-3 rounded-2xl text-sm font-bold text-slate-200 disabled:opacity-30"
            >
              D
            </button>

            {/* 4 5 6 E */}
            <button onClick={() => handleProgDigit('4')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">4</button>
            <button onClick={() => handleProgDigit('5')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">5</button>
            <button onClick={() => handleProgDigit('6')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">6</button>
            <button
              onClick={() => handleProgDigit('E')}
              disabled={progRadix !== 'HEX'}
              className="glass-button py-3 rounded-2xl text-sm font-bold text-slate-200 disabled:opacity-30"
            >
              E
            </button>

            {/* 1 2 3 F */}
            <button onClick={() => handleProgDigit('1')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">1</button>
            <button onClick={() => handleProgDigit('2')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">2</button>
            <button onClick={() => handleProgDigit('3')} className="glass-button py-3 rounded-2xl text-base font-bold text-white">3</button>
            <button
              onClick={() => handleProgDigit('F')}
              disabled={progRadix !== 'HEX'}
              className="glass-button py-3 rounded-2xl text-sm font-bold text-slate-200 disabled:opacity-30"
            >
              F
            </button>

            {/* 0 and Equal */}
            <button onClick={() => handleProgDigit('0')} className="glass-button py-3 rounded-2xl text-base font-bold text-white col-span-2">0</button>
            <button
              onClick={handleProgEqual}
              className="py-3 rounded-2xl text-base font-bold text-white bg-indigo-500 hover:bg-indigo-600 col-span-2 shadow-lg shadow-indigo-500/30 flex items-center justify-center"
            >
              <Equal className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
