package com.prantopream.devicemonitor;

import android.annotation.SuppressLint;
import android.os.Build;

import java.lang.reflect.Method;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** Resolves an OEM marketing name without sending device identifiers off the phone. */
final class DeviceNameResolver {
    static final class Result {
        final String name;
        final String source;

        Result(String name, String source) {
            this.name = name;
            this.source = source;
        }
    }

    private static final String[] MARKET_NAME_PROPERTIES = {
            "ro.product.marketname",
            "ro.product.vendor.marketname",
            "ro.product.odm.marketname",
            "ro.product.system.marketname",
            "ro.vendor.product.marketname",
            "ro.config.marketing_name"
    };

    private static final Map<String, String> VERIFIED_MODEL_NAMES = new HashMap<>();

    static {
        // Kept as a deterministic fallback for firmware that blocks hidden property reflection.
        VERIFIED_MODEL_NAMES.put("2602BPC18G", "POCO X8 Pro Max");
        VERIFIED_MODEL_NAMES.put("2602BPC18I", "POCO X8 Pro Max");
    }

    private DeviceNameResolver() {}

    static Result resolve() {
        for (String property : MARKET_NAME_PROPERTIES) {
            String value = systemProperty(property);
            if (isUseful(value)) return new Result(value.trim(), "OEM market-name property");
        }

        String model = safe(Build.MODEL);
        String mapped = VERIFIED_MODEL_NAMES.get(model.toUpperCase(Locale.US));
        if (mapped != null) return new Result(mapped, "Verified model catalog");

        if (isHumanReadableModel(model)) return new Result(model, "Android model name");
        String brand = titleCase(safe(Build.BRAND));
        if (brand.isEmpty()) brand = titleCase(safe(Build.MANUFACTURER));
        String fallback = (brand + " " + model).trim();
        return new Result(fallback.isEmpty() ? "Unavailable" : fallback,
                "Android brand and model identifiers");
    }

    @SuppressLint({"PrivateApi", "DiscouragedPrivateApi"})
    private static String systemProperty(String key) {
        try {
            Class<?> properties = Class.forName("android.os.SystemProperties");
            Method get = properties.getMethod("get", String.class);
            Object value = get.invoke(null, key);
            return value instanceof String ? (String) value : "";
        } catch (ReflectiveOperationException | RuntimeException ignored) {
            return "";
        }
    }

    private static boolean isHumanReadableModel(String value) {
        if (!isUseful(value)) return false;
        boolean hasLetter = false;
        for (int i = 0; i < value.length(); i++) {
            if (Character.isLetter(value.charAt(i))) {
                hasLetter = true;
                break;
            }
        }
        return hasLetter && (value.contains(" ") || !value.matches("[A-Z0-9_-]{7,}"));
    }

    private static boolean isUseful(String value) {
        return value != null && !value.trim().isEmpty()
                && !"unknown".equalsIgnoreCase(value.trim())
                && !"null".equalsIgnoreCase(value.trim());
    }

    private static String safe(String value) {
        return isUseful(value) ? value.trim() : "";
    }

    private static String titleCase(String value) {
        if (value.isEmpty()) return value;
        if (value.equals(value.toUpperCase(Locale.US)) && value.length() <= 5) return value;
        return value.substring(0, 1).toUpperCase(Locale.US) + value.substring(1);
    }
}
