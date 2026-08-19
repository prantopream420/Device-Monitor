package com.prantopream.devicemonitor.tools;

import java.util.Locale;

/** Small, dependency-free scientific expression parser used by the offline calculator. */
public final class ExpressionEvaluator {
    private ExpressionEvaluator() {}

    public static double evaluate(String expression, boolean degrees) {
        if (expression == null || expression.trim().isEmpty()) {
            throw new IllegalArgumentException("Enter an expression");
        }
        Parser parser = new Parser(expression, degrees);
        double value = parser.parseExpression();
        parser.skipSpaces();
        if (!parser.atEnd()) throw parser.error("Unexpected character");
        if (!Double.isFinite(value)) throw new IllegalArgumentException("Result is not finite");
        return value;
    }

    public static String format(double value) {
        if (!Double.isFinite(value)) return "Error";
        if (Math.rint(value) == value && Math.abs(value) < 1.0e15) {
            return String.format(Locale.US, "%.0f", value);
        }
        double magnitude = Math.abs(value);
        if ((magnitude > 0 && magnitude < 1.0e-7) || magnitude >= 1.0e12) {
            return String.format(Locale.US, "%.8e", value).replaceAll("0+e", "e");
        }
        return String.format(Locale.US, "%.10f", value)
                .replaceAll("0+$", "").replaceAll("\\.$", "");
    }

    private static final class Parser {
        private final String input;
        private final boolean degrees;
        private int position;

        Parser(String input, boolean degrees) {
            this.input = input.replace('×', '*').replace('÷', '/').replace('−', '-');
            this.degrees = degrees;
        }

        double parseExpression() {
            double value = parseTerm();
            while (true) {
                skipSpaces();
                if (consume('+')) value += parseTerm();
                else if (consume('-')) value -= parseTerm();
                else return value;
            }
        }

        double parseTerm() {
            double value = parsePower();
            while (true) {
                skipSpaces();
                if (consume('*')) value *= parsePower();
                else if (consume('/')) {
                    double divisor = parsePower();
                    if (divisor == 0.0) throw error("Cannot divide by zero");
                    value /= divisor;
                } else if (consume('%')) {
                    double divisor = parsePower();
                    if (divisor == 0.0) throw error("Cannot divide by zero");
                    value %= divisor;
                } else return value;
            }
        }

        double parsePower() {
            double value = parseUnary();
            skipSpaces();
            if (consume('^')) value = Math.pow(value, parsePower());
            return value;
        }

        double parseUnary() {
            skipSpaces();
            if (consume('+')) return parseUnary();
            if (consume('-')) return -parseUnary();
            return parsePostfix();
        }

        double parsePostfix() {
            double value = parsePrimary();
            skipSpaces();
            while (consume('!')) {
                if (value < 0 || value > 170 || Math.rint(value) != value) {
                    throw error("Factorial needs an integer from 0 to 170");
                }
                double result = 1.0;
                for (int i = 2; i <= (int) value; i++) result *= i;
                value = result;
                skipSpaces();
            }
            return value;
        }

        double parsePrimary() {
            skipSpaces();
            if (consume('(')) {
                double value = parseExpression();
                if (!consume(')')) throw error("Missing closing parenthesis");
                return value;
            }
            if (peek() == 'π') {
                position++;
                return Math.PI;
            }
            if (Character.isLetter(peek())) {
                String name = parseName().toLowerCase(Locale.US);
                if ("pi".equals(name)) return Math.PI;
                if ("e".equals(name)) return Math.E;
                if ("phi".equals(name)) return 1.618033988749895;
                if (!consume('(')) throw error("Function needs parentheses");
                double argument = parseExpression();
                if (!consume(')')) throw error("Missing closing parenthesis");
                return function(name, argument);
            }
            return parseNumber();
        }

        double function(String name, double value) {
            double radians = degrees ? Math.toRadians(value) : value;
            switch (name) {
                case "sin": return Math.sin(radians);
                case "cos": return Math.cos(radians);
                case "tan": return Math.tan(radians);
                case "asin": return degrees ? Math.toDegrees(Math.asin(value)) : Math.asin(value);
                case "acos": return degrees ? Math.toDegrees(Math.acos(value)) : Math.acos(value);
                case "atan": return degrees ? Math.toDegrees(Math.atan(value)) : Math.atan(value);
                case "sqrt":
                    if (value < 0) throw error("Square root needs a positive value");
                    return Math.sqrt(value);
                case "log":
                    if (value <= 0) throw error("Log needs a positive value");
                    return Math.log10(value);
                case "ln":
                    if (value <= 0) throw error("Natural log needs a positive value");
                    return Math.log(value);
                case "abs": return Math.abs(value);
                default: throw error("Unknown function: " + name);
            }
        }

        double parseNumber() {
            skipSpaces();
            int start = position;
            boolean exponent = false;
            while (!atEnd()) {
                char c = peek();
                if (Character.isDigit(c) || c == '.') position++;
                else if ((c == 'e' || c == 'E') && !exponent) {
                    exponent = true;
                    position++;
                    if (peek() == '+' || peek() == '-') position++;
                } else break;
            }
            if (start == position) throw error("Expected a number");
            try {
                return Double.parseDouble(input.substring(start, position));
            } catch (NumberFormatException exception) {
                throw error("Invalid number");
            }
        }

        String parseName() {
            int start = position;
            while (!atEnd() && Character.isLetter(peek())) position++;
            return input.substring(start, position);
        }

        void skipSpaces() {
            while (!atEnd() && Character.isWhitespace(peek())) position++;
        }

        boolean consume(char expected) {
            skipSpaces();
            if (!atEnd() && input.charAt(position) == expected) {
                position++;
                return true;
            }
            return false;
        }

        char peek() {
            return atEnd() ? '\0' : input.charAt(position);
        }

        boolean atEnd() {
            return position >= input.length();
        }

        IllegalArgumentException error(String message) {
            return new IllegalArgumentException(message + " near position " + (position + 1));
        }
    }
}
