import { UnitCategory } from '../types';

export const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'length',
    name: 'Length & Distance',
    iconName: 'Ruler',
    units: [
      { id: 'm', name: 'Meter', symbol: 'm', ratioToBase: 1 },
      { id: 'km', name: 'Kilometer', symbol: 'km', ratioToBase: 1000 },
      { id: 'cm', name: 'Centimeter', symbol: 'cm', ratioToBase: 0.01 },
      { id: 'mm', name: 'Millimeter', symbol: 'mm', ratioToBase: 0.001 },
      { id: 'um', name: 'Micrometer', symbol: 'µm', ratioToBase: 0.000001 },
      { id: 'nm', name: 'Nanometer', symbol: 'nm', ratioToBase: 1e-9 },
      { id: 'in', name: 'Inch', symbol: 'in', ratioToBase: 0.0254 },
      { id: 'ft', name: 'Foot', symbol: 'ft', ratioToBase: 0.3048 },
      { id: 'yd', name: 'Yard', symbol: 'yd', ratioToBase: 0.9144 },
      { id: 'mi', name: 'Mile', symbol: 'mi', ratioToBase: 1609.344 },
      { id: 'nmi', name: 'Nautical Mile', symbol: 'NM', ratioToBase: 1852 },
      { id: 'ly', name: 'Light Year', symbol: 'ly', ratioToBase: 9.4607e15 },
    ],
  },
  {
    id: 'mass',
    name: 'Mass & Weight',
    iconName: 'Scale',
    units: [
      { id: 'kg', name: 'Kilogram', symbol: 'kg', ratioToBase: 1 },
      { id: 'g', name: 'Gram', symbol: 'g', ratioToBase: 0.001 },
      { id: 'mg', name: 'Milligram', symbol: 'mg', ratioToBase: 0.000001 },
      { id: 'ug', name: 'Microgram', symbol: 'µg', ratioToBase: 1e-9 },
      { id: 'lb', name: 'Pound', symbol: 'lb', ratioToBase: 0.45359237 },
      { id: 'oz', name: 'Ounce', symbol: 'oz', ratioToBase: 0.0283495231 },
      { id: 't', name: 'Metric Ton', symbol: 't', ratioToBase: 1000 },
      { id: 'st', name: 'Stone (UK)', symbol: 'st', ratioToBase: 6.35029 },
      { id: 'ct', name: 'Carat', symbol: 'ct', ratioToBase: 0.0002 },
    ],
  },
  {
    id: 'temperature',
    name: 'Temperature',
    iconName: 'Thermometer',
    units: [
      { id: 'c', name: 'Celsius', symbol: '°C', ratioToBase: 1, isCustomFormula: true },
      { id: 'f', name: 'Fahrenheit', symbol: '°F', ratioToBase: 1, isCustomFormula: true },
      { id: 'k', name: 'Kelvin', symbol: 'K', ratioToBase: 1, isCustomFormula: true },
      { id: 'r', name: 'Rankine', symbol: '°R', ratioToBase: 1, isCustomFormula: true },
    ],
  },
  {
    id: 'digital_storage',
    name: 'Digital Storage',
    iconName: 'HardDrive',
    units: [
      { id: 'b', name: 'Byte', symbol: 'B', ratioToBase: 1 },
      { id: 'bit', name: 'Bit', symbol: 'bit', ratioToBase: 0.125 },
      { id: 'kb', name: 'Kilobyte (10³)', symbol: 'KB', ratioToBase: 1000 },
      { id: 'kib', name: 'Kibibyte (2¹⁰)', symbol: 'KiB', ratioToBase: 1024 },
      { id: 'mb', name: 'Megabyte (10⁶)', symbol: 'MB', ratioToBase: 1000000 },
      { id: 'mib', name: 'Mebibyte (2²⁰)', symbol: 'MiB', ratioToBase: 1048576 },
      { id: 'gb', name: 'Gigabyte (10⁹)', symbol: 'GB', ratioToBase: 1000000000 },
      { id: 'gib', name: 'Gibibyte (2³⁰)', symbol: 'GiB', ratioToBase: 1073741824 },
      { id: 'tb', name: 'Terabyte (10¹²)', symbol: 'TB', ratioToBase: 1000000000000 },
      { id: 'tib', name: 'Tebibyte (2⁴⁰)', symbol: 'TiB', ratioToBase: 1099511627776 },
      { id: 'pb', name: 'Petabyte (10¹⁵)', symbol: 'PB', ratioToBase: 1e15 },
    ],
  },
  {
    id: 'data_transfer',
    name: 'Data Transfer Rate',
    iconName: 'Wifi',
    units: [
      { id: 'bps', name: 'Bits per second', symbol: 'bps', ratioToBase: 1 },
      { id: 'kbps', name: 'Kilobits / sec', symbol: 'Kbps', ratioToBase: 1000 },
      { id: 'mbps', name: 'Megabits / sec', symbol: 'Mbps', ratioToBase: 1000000 },
      { id: 'gbps', name: 'Gigabits / sec', symbol: 'Gbps', ratioToBase: 1000000000 },
      { id: 'Bps', name: 'Bytes per second', symbol: 'B/s', ratioToBase: 8 },
      { id: 'KBps', name: 'Kilobytes / sec', symbol: 'KB/s', ratioToBase: 8000 },
      { id: 'MBps', name: 'Megabytes / sec', symbol: 'MB/s', ratioToBase: 8000000 },
      { id: 'GBps', name: 'Gigabytes / sec', symbol: 'GB/s', ratioToBase: 8000000000 },
    ],
  },
  {
    id: 'area',
    name: 'Area',
    iconName: 'Square',
    units: [
      { id: 'sq_m', name: 'Square Meter', symbol: 'm²', ratioToBase: 1 },
      { id: 'sq_km', name: 'Square Kilometer', symbol: 'km²', ratioToBase: 1000000 },
      { id: 'sq_cm', name: 'Square Centimeter', symbol: 'cm²', ratioToBase: 0.0001 },
      { id: 'sq_ft', name: 'Square Foot', symbol: 'ft²', ratioToBase: 0.092903 },
      { id: 'sq_in', name: 'Square Inch', symbol: 'in²', ratioToBase: 0.00064516 },
      { id: 'sq_yd', name: 'Square Yard', symbol: 'yd²', ratioToBase: 0.836127 },
      { id: 'ac', name: 'Acre', symbol: 'ac', ratioToBase: 4046.85642 },
      { id: 'ha', name: 'Hectare', symbol: 'ha', ratioToBase: 10000 },
      { id: 'sq_mi', name: 'Square Mile', symbol: 'mi²', ratioToBase: 2589988.11 },
    ],
  },
  {
    id: 'volume',
    name: 'Volume & Liquid',
    iconName: 'Droplet',
    units: [
      { id: 'l', name: 'Liter', symbol: 'L', ratioToBase: 1 },
      { id: 'ml', name: 'Milliliter', symbol: 'mL', ratioToBase: 0.001 },
      { id: 'm3', name: 'Cubic Meter', symbol: 'm³', ratioToBase: 1000 },
      { id: 'gal_us', name: 'Gallon (US)', symbol: 'gal US', ratioToBase: 3.78541 },
      { id: 'gal_uk', name: 'Gallon (UK)', symbol: 'gal UK', ratioToBase: 4.54609 },
      { id: 'floz_us', name: 'Fluid Ounce (US)', symbol: 'fl oz', ratioToBase: 0.0295735 },
      { id: 'cup_us', name: 'Cup (US)', symbol: 'cup', ratioToBase: 0.236588 },
      { id: 'pt_us', name: 'Pint (US)', symbol: 'pt', ratioToBase: 0.473176 },
      { id: 'qt_us', name: 'Quart (US)', symbol: 'qt', ratioToBase: 0.946353 },
      { id: 'tbsp', name: 'Tablespoon', symbol: 'tbsp', ratioToBase: 0.0147868 },
      { id: 'tsp', name: 'Teaspoon', symbol: 'tsp', ratioToBase: 0.00492892 },
    ],
  },
  {
    id: 'speed',
    name: 'Speed & Velocity',
    iconName: 'Gauge',
    units: [
      { id: 'mps', name: 'Meter per second', symbol: 'm/s', ratioToBase: 1 },
      { id: 'kmh', name: 'Kilometer per hour', symbol: 'km/h', ratioToBase: 0.27777778 },
      { id: 'mph', name: 'Mile per hour', symbol: 'mph', ratioToBase: 0.44704 },
      { id: 'knot', name: 'Knot', symbol: 'kn', ratioToBase: 0.514444 },
      { id: 'fps', name: 'Foot per second', symbol: 'ft/s', ratioToBase: 0.3048 },
      { id: 'mach', name: 'Mach (at sea level 20°C)', symbol: 'Ma', ratioToBase: 343 },
    ],
  },
  {
    id: 'time',
    name: 'Time',
    iconName: 'Clock',
    units: [
      { id: 's', name: 'Second', symbol: 's', ratioToBase: 1 },
      { id: 'ms', name: 'Millisecond', symbol: 'ms', ratioToBase: 0.001 },
      { id: 'us', name: 'Microsecond', symbol: 'µs', ratioToBase: 0.000001 },
      { id: 'ns', name: 'Nanosecond', symbol: 'ns', ratioToBase: 1e-9 },
      { id: 'min', name: 'Minute', symbol: 'min', ratioToBase: 60 },
      { id: 'hr', name: 'Hour', symbol: 'hr', ratioToBase: 3600 },
      { id: 'day', name: 'Day', symbol: 'd', ratioToBase: 86400 },
      { id: 'wk', name: 'Week', symbol: 'wk', ratioToBase: 604800 },
      { id: 'mo', name: 'Month (avg 30.44d)', symbol: 'mo', ratioToBase: 2629746 },
      { id: 'yr', name: 'Year (365.25d)', symbol: 'yr', ratioToBase: 31557600 },
    ],
  },
  {
    id: 'pressure',
    name: 'Pressure',
    iconName: 'Activity',
    units: [
      { id: 'pa', name: 'Pascal', symbol: 'Pa', ratioToBase: 1 },
      { id: 'kpa', name: 'Kilopascal', symbol: 'kPa', ratioToBase: 1000 },
      { id: 'mpa', name: 'Megapascal', symbol: 'MPa', ratioToBase: 1000000 },
      { id: 'bar', name: 'Bar', symbol: 'bar', ratioToBase: 100000 },
      { id: 'mbar', name: 'Millibar / hPa', symbol: 'mbar', ratioToBase: 100 },
      { id: 'psi', name: 'Pound / sq inch', symbol: 'psi', ratioToBase: 6894.75729 },
      { id: 'atm', name: 'Standard Atmosphere', symbol: 'atm', ratioToBase: 101325 },
      { id: 'torr', name: 'Torr / mmHg', symbol: 'Torr', ratioToBase: 133.322368 },
    ],
  },
  {
    id: 'energy',
    name: 'Energy & Power',
    iconName: 'Zap',
    units: [
      { id: 'j', name: 'Joule', symbol: 'J', ratioToBase: 1 },
      { id: 'kj', name: 'Kilojoule', symbol: 'kJ', ratioToBase: 1000 },
      { id: 'cal', name: 'Calorie', symbol: 'cal', ratioToBase: 4.184 },
      { id: 'kcal', name: 'Kilocalorie (Food Cal)', symbol: 'kcal', ratioToBase: 4184 },
      { id: 'wh', name: 'Watt-hour', symbol: 'Wh', ratioToBase: 3600 },
      { id: 'kwh', name: 'Kilowatt-hour', symbol: 'kWh', ratioToBase: 3600000 },
      { id: 'btu', name: 'British Thermal Unit', symbol: 'BTU', ratioToBase: 1055.06 },
      { id: 'ev', name: 'Electronvolt', symbol: 'eV', ratioToBase: 1.602176634e-19 },
      { id: 'w', name: 'Watt (Power)', symbol: 'W', ratioToBase: 1 },
      { id: 'kw', name: 'Kilowatt', symbol: 'kW', ratioToBase: 1000 },
      { id: 'hp', name: 'Horsepower (Mechanical)', symbol: 'hp', ratioToBase: 745.699872 },
    ],
  },
];

export function convertUnits(
  category: UnitCategory,
  fromUnitId: string,
  toUnitId: string,
  value: number
): { result: number; formula: string } {
  if (isNaN(value)) {
    return { result: 0, formula: 'Invalid input' };
  }

  // Handle temperature separately
  if (category.id === 'temperature') {
    let kelvin = 0;
    if (fromUnitId === 'c') kelvin = value + 273.15;
    else if (fromUnitId === 'f') kelvin = (value - 32) * (5 / 9) + 273.15;
    else if (fromUnitId === 'k') kelvin = value;
    else if (fromUnitId === 'r') kelvin = value * (5 / 9);

    let out = 0;
    let formula = '';
    if (toUnitId === 'c') {
      out = kelvin - 273.15;
      formula = fromUnitId === 'f' ? '(°F - 32) × 5/9' : fromUnitId === 'k' ? 'K - 273.15' : 'Direct value';
    } else if (toUnitId === 'f') {
      out = (kelvin - 273.15) * (9 / 5) + 32;
      formula = fromUnitId === 'c' ? '(°C × 9/5) + 32' : fromUnitId === 'k' ? '(K - 273.15) × 9/5 + 32' : 'Direct value';
    } else if (toUnitId === 'k') {
      out = kelvin;
      formula = fromUnitId === 'c' ? '°C + 273.15' : fromUnitId === 'f' ? '(°F - 32) × 5/9 + 273.15' : 'Direct value';
    } else if (toUnitId === 'r') {
      out = kelvin * 1.8;
      formula = 'K × 1.8';
    }
    return { result: out, formula };
  }

  const fromUnit = category.units.find((u) => u.id === fromUnitId);
  const toUnit = category.units.find((u) => u.id === toUnitId);

  if (!fromUnit || !toUnit) {
    return { result: value, formula: '1:1 identity' };
  }

  // Value in Base = value * fromUnit.ratioToBase
  const baseValue = value * fromUnit.ratioToBase;
  // Value in Target = baseValue / toUnit.ratioToBase
  const result = baseValue / toUnit.ratioToBase;

  const multiplier = fromUnit.ratioToBase / toUnit.ratioToBase;
  const formula = `Multiply by ${multiplier >= 1e6 || (multiplier > 0 && multiplier < 1e-4) ? multiplier.toExponential(4) : multiplier.toPrecision(6)}`;

  return { result, formula };
}

// Developer Base Converter & Encoders
export interface DeveloperConversionResult {
  decimal: string;
  hex: string;
  binary: string;
  octal: string;
  ascii: string;
  base64: string;
  rgbColor?: string;
  hslColor?: string;
}

export function convertDeveloperData(input: string, mode: 'dec' | 'hex' | 'bin' | 'oct' | 'text'): DeveloperConversionResult {
  try {
    let decNum = 0;
    const clean = input.trim();

    if (mode === 'text') {
      let hexAcc = '';
      let binAcc = '';
      for (let i = 0; i < clean.length; i++) {
        const code = clean.charCodeAt(i);
        hexAcc += code.toString(16).padStart(2, '0') + ' ';
        binAcc += code.toString(2).padStart(8, '0') + ' ';
      }
      let b64 = '';
      try {
        b64 = btoa(clean);
      } catch {
        b64 = 'Non-Latin1 char';
      }
      return {
        decimal: clean.length ? `${clean.charCodeAt(0)} (first char)` : '0',
        hex: hexAcc.trim() || '00',
        binary: binAcc.trim() || '00000000',
        octal: clean.length ? clean.charCodeAt(0).toString(8) : '0',
        ascii: clean,
        base64: b64,
      };
    }

    if (mode === 'dec') {
      decNum = parseInt(clean, 10);
    } else if (mode === 'hex') {
      decNum = parseInt(clean.replace(/^0x/i, ''), 16);
    } else if (mode === 'bin') {
      decNum = parseInt(clean.replace(/[\s_]/g, ''), 2);
    } else if (mode === 'oct') {
      decNum = parseInt(clean, 8);
    }

    if (isNaN(decNum)) {
      decNum = 0;
    }

    // Color conversion if 24-bit range
    let rgbColor = undefined;
    let hslColor = undefined;
    if (decNum >= 0 && decNum <= 0xffffff) {
      const r = (decNum >> 16) & 0xff;
      const g = (decNum >> 8) & 0xff;
      const b = decNum & 0xff;
      rgbColor = `rgb(${r}, ${g}, ${b})`;
      // HSL
      const rN = r / 255, gN = g / 255, bN = b / 255;
      const max = Math.max(rN, gN, bN), min = Math.min(rN, gN, bN);
      let h = 0, s = 0, l = (max + min) / 2;
      if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
          case rN: h = (gN - bN) / d + (gN < bN ? 6 : 0); break;
          case gN: h = (bN - rN) / d + 2; break;
          case bN: h = (rN - gN) / d + 4; break;
        }
        h /= 6;
      }
      hslColor = `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
    }

    const asciiChar = decNum >= 32 && decNum <= 126 ? String.fromCharCode(decNum) : '[Non-printable]';

    return {
      decimal: decNum.toString(10),
      hex: '0x' + decNum.toString(16).toUpperCase(),
      binary: decNum.toString(2).padStart(8, '0'),
      octal: '0o' + decNum.toString(8),
      ascii: asciiChar,
      base64: btoa(String.fromCharCode(decNum & 0xff)),
      rgbColor,
      hslColor,
    };
  } catch (e) {
    return {
      decimal: '0',
      hex: '0x0',
      binary: '00000000',
      octal: '0o0',
      ascii: 'N/A',
      base64: 'AA==',
    };
  }
}
