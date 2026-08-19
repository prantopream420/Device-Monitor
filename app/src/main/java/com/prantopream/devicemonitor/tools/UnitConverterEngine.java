package com.prantopream.devicemonitor.tools;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

/** Offline engineering and everyday unit conversion catalog. */
public final class UnitConverterEngine {
    public static final class Unit {
        public final String name;
        public final String symbol;
        public final double toBase;

        Unit(String name, String symbol, double toBase) {
            this.name = name;
            this.symbol = symbol;
            this.toBase = toBase;
        }

        @Override public String toString() { return name + " (" + symbol + ")"; }
    }

    public static final class Category {
        public final String name;
        public final List<Unit> units;
        public final boolean temperature;
        public final boolean fuelEconomy;

        Category(String name, boolean temperature, boolean fuelEconomy, Unit... units) {
            this.name = name;
            this.units = Collections.unmodifiableList(Arrays.asList(units));
            this.temperature = temperature;
            this.fuelEconomy = fuelEconomy;
        }

        @Override public String toString() { return name; }
    }

    private static Unit u(String name, String symbol, double ratio) {
        return new Unit(name, symbol, ratio);
    }

    public static final List<Category> CATEGORIES = Collections.unmodifiableList(Arrays.asList(
            new Category("Length & distance", false, false,
                    u("Meter", "m", 1), u("Kilometer", "km", 1000), u("Centimeter", "cm", .01),
                    u("Millimeter", "mm", .001), u("Micrometer", "µm", 1e-6), u("Nanometer", "nm", 1e-9),
                    u("Inch", "in", .0254), u("Foot", "ft", .3048), u("Yard", "yd", .9144),
                    u("Mile", "mi", 1609.344), u("Nautical mile", "NM", 1852), u("Light year", "ly", 9.4607304725808e15)),
            new Category("Mass & weight", false, false,
                    u("Kilogram", "kg", 1), u("Gram", "g", .001), u("Milligram", "mg", 1e-6),
                    u("Microgram", "µg", 1e-9), u("Metric ton", "t", 1000), u("Pound", "lb", .45359237),
                    u("Ounce", "oz", .028349523125), u("Stone", "st", 6.35029318), u("Carat", "ct", .0002)),
            new Category("Temperature", true, false,
                    u("Celsius", "°C", 1), u("Fahrenheit", "°F", 1), u("Kelvin", "K", 1), u("Rankine", "°R", 1)),
            new Category("Digital storage", false, false,
                    u("Bit", "bit", .125), u("Byte", "B", 1), u("Kilobyte", "KB", 1e3), u("Kibibyte", "KiB", 1024),
                    u("Megabyte", "MB", 1e6), u("Mebibyte", "MiB", 1048576), u("Gigabyte", "GB", 1e9),
                    u("Gibibyte", "GiB", 1073741824d), u("Terabyte", "TB", 1e12), u("Tebibyte", "TiB", 1099511627776d),
                    u("Petabyte", "PB", 1e15)),
            new Category("Data transfer", false, false,
                    u("Bit per second", "bps", 1), u("Kilobit per second", "Kbps", 1e3),
                    u("Megabit per second", "Mbps", 1e6), u("Gigabit per second", "Gbps", 1e9),
                    u("Byte per second", "B/s", 8), u("Kilobyte per second", "KB/s", 8000),
                    u("Megabyte per second", "MB/s", 8e6), u("Gigabyte per second", "GB/s", 8e9)),
            new Category("Area", false, false,
                    u("Square meter", "m²", 1), u("Square kilometer", "km²", 1e6), u("Square centimeter", "cm²", 1e-4),
                    u("Square foot", "ft²", .09290304), u("Square inch", "in²", .00064516), u("Square yard", "yd²", .83612736),
                    u("Acre", "ac", 4046.8564224), u("Hectare", "ha", 10000), u("Square mile", "mi²", 2589988.110336)),
            new Category("Volume & liquid", false, false,
                    u("Liter", "L", 1), u("Milliliter", "mL", .001), u("Cubic meter", "m³", 1000),
                    u("US gallon", "gal US", 3.785411784), u("UK gallon", "gal UK", 4.54609),
                    u("US fluid ounce", "fl oz", .0295735295625), u("US cup", "cup", .2365882365),
                    u("US pint", "pt", .473176473), u("US quart", "qt", .946352946),
                    u("Tablespoon", "tbsp", .01478676478125), u("Teaspoon", "tsp", .00492892159375)),
            new Category("Speed", false, false,
                    u("Meter per second", "m/s", 1), u("Kilometer per hour", "km/h", .2777777778),
                    u("Mile per hour", "mph", .44704), u("Knot", "kn", .5144444444),
                    u("Foot per second", "ft/s", .3048), u("Mach at sea level", "Ma", 343)),
            new Category("Time", false, false,
                    u("Second", "s", 1), u("Millisecond", "ms", .001), u("Microsecond", "µs", 1e-6),
                    u("Nanosecond", "ns", 1e-9), u("Minute", "min", 60), u("Hour", "h", 3600),
                    u("Day", "d", 86400), u("Week", "wk", 604800), u("Month average", "mo", 2629746), u("Year", "yr", 31557600)),
            new Category("Pressure", false, false,
                    u("Pascal", "Pa", 1), u("Kilopascal", "kPa", 1000), u("Megapascal", "MPa", 1e6),
                    u("Bar", "bar", 100000), u("Millibar", "mbar", 100), u("PSI", "psi", 6894.757293),
                    u("Atmosphere", "atm", 101325), u("Torr", "Torr", 133.3223684)),
            new Category("Energy", false, false,
                    u("Joule", "J", 1), u("Kilojoule", "kJ", 1000), u("Calorie", "cal", 4.184),
                    u("Kilocalorie", "kcal", 4184), u("Watt-hour", "Wh", 3600), u("Kilowatt-hour", "kWh", 3.6e6),
                    u("BTU", "BTU", 1055.055853), u("Electronvolt", "eV", 1.602176634e-19)),
            new Category("Power", false, false,
                    u("Watt", "W", 1), u("Kilowatt", "kW", 1000), u("Megawatt", "MW", 1e6),
                    u("Horsepower mechanical", "hp", 745.699872), u("BTU per hour", "BTU/h", .29307107)),
            new Category("Angle", false, false,
                    u("Radian", "rad", 1), u("Degree", "°", Math.PI / 180), u("Gradian", "gon", Math.PI / 200),
                    u("Turn", "turn", Math.PI * 2), u("Arcminute", "arcmin", Math.PI / 10800), u("Arcsecond", "arcsec", Math.PI / 648000)),
            new Category("Frequency", false, false,
                    u("Hertz", "Hz", 1), u("Kilohertz", "kHz", 1e3), u("Megahertz", "MHz", 1e6),
                    u("Gigahertz", "GHz", 1e9), u("Revolutions per minute", "rpm", 1d / 60d)),
            new Category("Fuel economy", false, true,
                    u("Liters per 100 km", "L/100 km", 1), u("Kilometers per liter", "km/L", 1),
                    u("Miles per US gallon", "mpg US", 1), u("Miles per UK gallon", "mpg UK", 1))
    ));

    private UnitConverterEngine() {}

    public static double convert(Category category, int fromIndex, int toIndex, double value) {
        if (category == null || fromIndex < 0 || toIndex < 0
                || fromIndex >= category.units.size() || toIndex >= category.units.size()) {
            throw new IllegalArgumentException("Invalid conversion selection");
        }
        if (category.temperature) {
            double kelvin = toKelvin(fromIndex, value);
            return fromKelvin(toIndex, kelvin);
        }
        if (category.fuelEconomy) {
            double litersPer100Km = toLitersPer100Km(fromIndex, value);
            return fromLitersPer100Km(toIndex, litersPer100Km);
        }
        Unit from = category.units.get(fromIndex);
        Unit to = category.units.get(toIndex);
        return value * from.toBase / to.toBase;
    }

    public static String formula(Category category, int fromIndex, int toIndex) {
        if (category.temperature) return "Temperature conversion through absolute Kelvin";
        if (category.fuelEconomy) return "Reciprocal fuel-economy conversion";
        double multiplier = category.units.get(fromIndex).toBase / category.units.get(toIndex).toBase;
        return "Multiply by " + String.format(Locale.US, "%.8g", multiplier);
    }

    private static double toKelvin(int index, double value) {
        switch (index) {
            case 0: return value + 273.15;
            case 1: return (value - 32) * 5 / 9 + 273.15;
            case 2: return value;
            case 3: return value * 5 / 9;
            default: throw new IllegalArgumentException("Unknown temperature unit");
        }
    }

    private static double fromKelvin(int index, double kelvin) {
        switch (index) {
            case 0: return kelvin - 273.15;
            case 1: return (kelvin - 273.15) * 9 / 5 + 32;
            case 2: return kelvin;
            case 3: return kelvin * 9 / 5;
            default: throw new IllegalArgumentException("Unknown temperature unit");
        }
    }

    private static double toLitersPer100Km(int index, double value) {
        if (value <= 0) throw new IllegalArgumentException("Fuel economy must be above zero");
        switch (index) {
            case 0: return value;
            case 1: return 100 / value;
            case 2: return 235.214583 / value;
            case 3: return 282.480936 / value;
            default: throw new IllegalArgumentException("Unknown fuel unit");
        }
    }

    private static double fromLitersPer100Km(int index, double value) {
        if (value <= 0) throw new IllegalArgumentException("Fuel economy must be above zero");
        switch (index) {
            case 0: return value;
            case 1: return 100 / value;
            case 2: return 235.214583 / value;
            case 3: return 282.480936 / value;
            default: throw new IllegalArgumentException("Unknown fuel unit");
        }
    }
}
