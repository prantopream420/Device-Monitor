import React, { useState, useMemo } from 'react';
import {
  ArrowLeftRight,
  Copy,
  Check,
  RotateCcw,
  Search,
  Ruler,
  Scale,
  Thermometer,
  HardDrive,
  Wifi,
  Square,
  Droplet,
  Gauge,
  Clock,
  Activity,
  Zap,
  Code2,
  Bookmark,
  History,
  Sparkles
} from 'lucide-react';
import { UNIT_CATEGORIES, convertUnits, convertDeveloperData, DeveloperConversionResult } from '../utils/converters';
import { ConversionHistoryItem } from '../types';
import { haptics } from '../utils/haptics';

const ICON_MAP: Record<string, any> = {
  Ruler,
  Scale,
  Thermometer,
  HardDrive,
  Wifi,
  Square,
  Droplet,
  Gauge,
  Clock,
  Activity,
  Zap,
};

export const UnitConverter: React.FC = () => {
  const [selectedCatId, setSelectedCatId] = useState<string>('length');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [inputValue, setInputValue] = useState<string>('1');
  const [fromUnitId, setFromUnitId] = useState<string>('m');
  const [toUnitId, setToUnitId] = useState<string>('ft');
  const [copied, setCopied] = useState<boolean>(false);
  const [history, setHistory] = useState<ConversionHistoryItem[]>([]);
  const [isDevMode, setIsDevMode] = useState<boolean>(false);

  // Developer Radix state
  const [devInput, setDevInput] = useState<string>('255');
  const [devModeType, setDevModeType] = useState<'dec' | 'hex' | 'bin' | 'oct' | 'text'>('dec');

  const currentCategory = useMemo(() => {
    return UNIT_CATEGORIES.find((c) => c.id === selectedCatId) || UNIT_CATEGORIES[0];
  }, [selectedCatId]);

  // When category changes, reset default from/to units
  const handleSelectCategory = (catId: string) => {
    haptics.trigger('selection');
    setSelectedCatId(catId);
    setIsDevMode(false);
    const cat = UNIT_CATEGORIES.find((c) => c.id === catId);
    if (cat && cat.units.length >= 2) {
      setFromUnitId(cat.units[0].id);
      setToUnitId(cat.units[1].id);
    }
  };

  // Unit conversion calculation
  const parsedInput = parseFloat(inputValue);
  const { result, formula } = useMemo(() => {
    return convertUnits(currentCategory, fromUnitId, toUnitId, isNaN(parsedInput) ? 0 : parsedInput);
  }, [currentCategory, fromUnitId, toUnitId, parsedInput]);

  // Developer conversion
  const devResult: DeveloperConversionResult = useMemo(() => {
    return convertDeveloperData(devInput, devModeType);
  }, [devInput, devModeType]);

  // Swap units
  const handleSwap = () => {
    haptics.trigger('medium');
    const temp = fromUnitId;
    setFromUnitId(toUnitId);
    setToUnitId(temp);
  };

  // Copy result to clipboard
  const handleCopyResult = (val: string) => {
    haptics.trigger('light');
    navigator.clipboard.writeText(val);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Add to history
  const handleSaveToHistory = () => {
    haptics.trigger('success');
    const fromUnitName = currentCategory.units.find((u) => u.id === fromUnitId)?.symbol || fromUnitId;
    const toUnitName = currentCategory.units.find((u) => u.id === toUnitId)?.symbol || toUnitId;

    const newItem: ConversionHistoryItem = {
      id: Math.random().toString(),
      timestamp: Date.now(),
      category: currentCategory.name,
      fromValue: isNaN(parsedInput) ? 0 : parsedInput,
      fromUnit: fromUnitName,
      toValue: result,
      toUnit: toUnitName,
    };

    setHistory((prev) => [newItem, ...prev.slice(0, 9)]);
  };

  // Filtered categories
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return UNIT_CATEGORIES;
    const q = searchQuery.toLowerCase();
    return UNIT_CATEGORIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.units.some((u) => u.name.toLowerCase().includes(q) || u.symbol.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  return (
    <div className="space-y-6 pb-24 max-w-4xl mx-auto px-4">
      {/* Header Banner */}
      <div className="glass-panel rounded-3xl p-6 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-amber-500/20 border border-amber-400/30 text-amber-400">
              <ArrowLeftRight className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">
                Universal Unit & Developer Converter
              </h1>
              <p className="text-xs text-slate-400">
                120+ standard engineering units, SI metrics & binary radix encoders
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsDevMode(!isDevMode)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all border self-start sm:self-auto ${
              isDevMode
                ? 'bg-purple-500/25 border-purple-400 text-purple-200'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
            }`}
          >
            <Code2 className="w-4 h-4 text-purple-400" />
            {isDevMode ? 'Switch to Physical Units' : 'Developer Radix Mode'}
          </button>
        </div>

        {/* Search Bar & Category Chips */}
        {!isDevMode && (
          <div className="mt-5 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search units (e.g. meter, kg, psi, gibibyte, celsius)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full glass-input rounded-2xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 font-medium"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {filteredCategories.map((cat) => {
                const Icon = ICON_MAP[cat.iconName] || Ruler;
                const isSelected = selectedCatId === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => handleSelectCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-all ${
                      isSelected
                        ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40 shadow-sm'
                        : 'bg-slate-800/40 text-slate-400 hover:bg-slate-800/80 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Main Standard Unit Conversion Screen */}
      {!isDevMode ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left: Conversion Interface */}
          <div className="md:col-span-8 space-y-4">
            <div className="glass-panel rounded-3xl p-6 border border-white/10 space-y-6">
              {/* Input Value & Source Unit */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-medium text-slate-400">
                  <span>From Value</span>
                  <span>Select Input Unit</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-6">
                    <input
                      type="number"
                      step="any"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      placeholder="Enter value"
                      className="w-full glass-input rounded-2xl px-4 py-3 text-lg font-bold font-mono text-white"
                    />
                  </div>
                  <div className="sm:col-span-6">
                    <select
                      value={fromUnitId}
                      onChange={(e) => setFromUnitId(e.target.value)}
                      className="w-full glass-input rounded-2xl px-3 py-3 text-xs font-medium text-white bg-slate-900/90 appearance-none cursor-pointer"
                    >
                      {currentCategory.units.map((u) => (
                        <option key={u.id} value={u.id} className="bg-slate-900 text-white">
                          {u.name} ({u.symbol})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Swap Button */}
              <div className="flex items-center justify-center -my-2">
                <button
                  id="btn-swap-units"
                  onClick={handleSwap}
                  className="p-2.5 rounded-full bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-amber-400 hover:text-amber-300 transition-all hover:scale-110 active:scale-95 shadow-md"
                  title="Swap Input and Output Units"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
              </div>

              {/* Target Unit & Output Result Display */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-medium text-slate-400">
                  <span>Converted Result</span>
                  <span>Target Unit</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-6">
                    <div className="w-full glass-card rounded-2xl px-4 py-3 flex items-center justify-between border border-amber-500/30">
                      <span className="text-lg font-extrabold font-mono text-amber-300 truncate">
                        {Math.abs(result) < 1e-5 || Math.abs(result) >= 1e9
                          ? result.toExponential(5)
                          : parseFloat(result.toFixed(6))}
                      </span>
                      <button
                        onClick={() => handleCopyResult(result.toString())}
                        className="p-1.5 rounded-lg bg-slate-800/70 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                        title="Copy converted value"
                      >
                        {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="sm:col-span-6">
                    <select
                      value={toUnitId}
                      onChange={(e) => setToUnitId(e.target.value)}
                      className="w-full glass-input rounded-2xl px-3 py-3 text-xs font-medium text-white bg-slate-900/90 appearance-none cursor-pointer"
                    >
                      {currentCategory.units.map((u) => (
                        <option key={u.id} value={u.id} className="bg-slate-900 text-white">
                          {u.name} ({u.symbol})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Formula & Bookmark */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs font-mono">
                <div className="text-slate-400">
                  Formula: <span className="text-sky-300">{formula}</span>
                </div>
                <button
                  onClick={handleSaveToHistory}
                  className="flex items-center gap-1 text-slate-300 hover:text-amber-400 transition-colors"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  Save Record
                </button>
              </div>
            </div>
          </div>

          {/* Right: History & Quick Conversions Roll */}
          <div className="md:col-span-4 space-y-4">
            <div className="glass-panel rounded-3xl p-5 border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <History className="w-4 h-4 text-slate-400" />
                  Recent Conversions
                </h3>
                {history.length > 0 && (
                  <button
                    onClick={() => setHistory([])}
                    className="text-[10px] text-slate-500 hover:text-rose-400 font-mono"
                  >
                    Clear
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No saved history yet. Perform conversions and tap Save Record.
                </div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        setInputValue(item.fromValue.toString());
                      }}
                      className="glass-card-interactive p-2.5 rounded-xl text-xs font-mono cursor-pointer"
                    >
                      <div className="text-slate-400 text-[10px]">{item.category}</div>
                      <div className="text-white font-medium flex items-center justify-between">
                        <span>
                          {item.fromValue} {item.fromUnit}
                        </span>
                        <span className="text-amber-400 font-bold">
                          = {item.toValue.toFixed(4)} {item.toUnit}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Developer Radix Converter & String Encoder View */
        <div className="space-y-4 animate-fadeIn">
          <div className="glass-panel rounded-3xl p-6 border border-white/10 space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-base font-bold text-white">Developer Radix & Base Converter</h2>
                <p className="text-xs text-slate-400">
                  Simultaneous live Decimal, Hexadecimal, Binary, Octal, ASCII, Base64 & 24-bit RGB Color
                </p>
              </div>

              {/* Mode toggle */}
              <div className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-slate-800 text-xs font-mono">
                {(['dec', 'hex', 'bin', 'oct', 'text'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setDevModeType(m)}
                    className={`px-2.5 py-1 rounded-lg uppercase transition-all ${
                      devModeType === m
                        ? 'bg-purple-500 text-white font-bold shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Input */}
            <div>
              <label className="text-xs font-medium text-slate-400 block mb-1.5">
                Input Value ({devModeType.toUpperCase()})
              </label>
              <input
                type="text"
                value={devInput}
                onChange={(e) => setDevInput(e.target.value)}
                placeholder={`Enter ${devModeType.toUpperCase()} data`}
                className="w-full glass-input rounded-2xl px-4 py-3 text-base font-bold font-mono text-white"
              />
            </div>

            {/* Output Matrix */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
              {/* Decimal */}
              <div className="glass-card p-3.5 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-slate-400 text-[11px] block">Decimal (Base 10)</span>
                  <span className="text-white font-bold text-base">{devResult.decimal}</span>
                </div>
                <button
                  onClick={() => handleCopyResult(devResult.decimal)}
                  className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Hexadecimal */}
              <div className="glass-card p-3.5 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-slate-400 text-[11px] block">Hexadecimal (Base 16)</span>
                  <span className="text-sky-300 font-bold text-base">{devResult.hex}</span>
                </div>
                <button
                  onClick={() => handleCopyResult(devResult.hex)}
                  className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Binary */}
              <div className="glass-card p-3.5 rounded-2xl flex items-center justify-between col-span-1 sm:col-span-2">
                <div className="overflow-hidden">
                  <span className="text-slate-400 text-[11px] block">Binary (Base 2)</span>
                  <span className="text-emerald-400 font-bold text-sm break-all font-mono">
                    {devResult.binary}
                  </span>
                </div>
                <button
                  onClick={() => handleCopyResult(devResult.binary)}
                  className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 shrink-0 ml-2"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Octal */}
              <div className="glass-card p-3.5 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-slate-400 text-[11px] block">Octal (Base 8)</span>
                  <span className="text-amber-300 font-bold text-base">{devResult.octal}</span>
                </div>
                <button
                  onClick={() => handleCopyResult(devResult.octal)}
                  className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Base64 */}
              <div className="glass-card p-3.5 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-slate-400 text-[11px] block">Base64 Encoded</span>
                  <span className="text-purple-300 font-bold text-sm truncate block max-w-[160px]">
                    {devResult.base64}
                  </span>
                </div>
                <button
                  onClick={() => handleCopyResult(devResult.base64)}
                  className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* RGB / HSL Color Swatch if applicable */}
              {devResult.rgbColor && (
                <div className="glass-card p-3.5 rounded-2xl flex items-center justify-between col-span-1 sm:col-span-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl border border-white/20 shadow-md shrink-0"
                      style={{ backgroundColor: devResult.rgbColor }}
                    />
                    <div>
                      <span className="text-slate-400 text-[11px] block">24-bit RGB & HSL Color</span>
                      <span className="text-white font-bold">{devResult.rgbColor}</span>
                      <span className="text-slate-400 text-[10px] block">{devResult.hslColor}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleCopyResult(devResult.rgbColor || '')}
                    className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
