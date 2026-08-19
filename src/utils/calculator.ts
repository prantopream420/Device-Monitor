export interface CalcHistoryItem {
  id: string;
  expression: string;
  result: string;
  timestamp: number;
  mode: 'standard' | 'scientific' | 'programmer';
}

export type AngleMode = 'DEG' | 'RAD';
export type BitLength = 8 | 16 | 32 | 64;

export function evaluateScientificExpression(
  expr: string,
  angleMode: AngleMode
): { success: boolean; result: string; error?: string } {
  try {
    let clean = expr
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/π/g, `${Math.PI}`)
      .replace(/e/g, `${Math.E}`)
      .replace(/φ/g, '1.618033988749895');

    // Handle factorial n!
    clean = clean.replace(/(\d+)!/g, (_, n) => {
      const num = parseInt(n, 10);
      return `${factorial(num)}`;
    });

    // Handle trig functions with angle mode
    const degToRad = Math.PI / 180;
    const radFactor = angleMode === 'DEG' ? degToRad : 1;

    clean = clean.replace(/sin\(([^)]+)\)/g, (_, val) => `${Math.sin(parseSimple(val) * radFactor)}`);
    clean = clean.replace(/cos\(([^)]+)\)/g, (_, val) => `${Math.cos(parseSimple(val) * radFactor)}`);
    clean = clean.replace(/tan\(([^)]+)\)/g, (_, val) => `${Math.tan(parseSimple(val) * radFactor)}`);
    clean = clean.replace(/asin\(([^)]+)\)/g, (_, val) => `${Math.asin(parseSimple(val)) / radFactor}`);
    clean = clean.replace(/acos\(([^)]+)\)/g, (_, val) => `${Math.acos(parseSimple(val)) / radFactor}`);
    clean = clean.replace(/atan\(([^)]+)\)/g, (_, val) => `${Math.atan(parseSimple(val)) / radFactor}`);
    clean = clean.replace(/ln\(([^)]+)\)/g, (_, val) => `${Math.log(parseSimple(val))}`);
    clean = clean.replace(/log\(([^)]+)\)/g, (_, val) => `${Math.log10(parseSimple(val))}`);
    clean = clean.replace(/sqrt\(([^)]+)\)/g, (_, val) => `${Math.sqrt(parseSimple(val))}`);
    clean = clean.replace(/\^/g, '**');

    // Safe mathematical expression evaluation using Function with sandboxed scope
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const sanitized = clean.replace(/[^0-9+\-*/().%*eE\s]/g, '');
    const res = new Function(`"use strict"; return (${sanitized});`)();

    if (res === undefined || isNaN(res) || !isFinite(res)) {
      return { success: false, result: 'Error', error: 'Invalid operation (divide by zero / NaN)' };
    }

    const formatted = Number.isInteger(res)
      ? res.toString()
      : Math.abs(res) < 1e-6 || Math.abs(res) >= 1e10
      ? res.toExponential(6)
      : parseFloat(res.toFixed(8)).toString();

    return { success: true, result: formatted };
  } catch (err) {
    return { success: false, result: 'Error', error: (err as Error).message };
  }
}

function parseSimple(v: string): number {
  try {
    const clean = v.replace(/[^0-9+\-*/().eE\s]/g, '');
    return new Function(`"use strict"; return (${clean});`)();
  } catch {
    return parseFloat(v) || 0;
  }
}

export function factorial(n: number): number {
  if (n < 0 || n > 170) return Infinity;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

export function evaluateBitwise(
  a: bigint,
  b: bigint,
  op: 'AND' | 'OR' | 'XOR' | 'NOT' | 'SHL' | 'SHR' | 'NAND' | 'NOR',
  bitLength: BitLength = 32
): bigint {
  const mask = (1n << BigInt(bitLength)) - 1n;
  let res = 0n;

  switch (op) {
    case 'AND':
      res = a & b;
      break;
    case 'OR':
      res = a | b;
      break;
    case 'XOR':
      res = a ^ b;
      break;
    case 'NOT':
      res = ~a;
      break;
    case 'NAND':
      res = ~(a & b);
      break;
    case 'NOR':
      res = ~(a | b);
      break;
    case 'SHL':
      res = a << (b & 63n);
      break;
    case 'SHR':
      res = a >> (b & 63n);
      break;
  }

  return res & mask;
}
