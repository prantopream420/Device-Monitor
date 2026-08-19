package com.prantopream.devicemonitor;

import android.content.Context;
import android.graphics.ImageFormat;
import android.hardware.camera2.CameraAccessException;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.hardware.camera2.CameraMetadata;
import android.hardware.camera2.params.StreamConfigurationMap;
import android.os.Build;
import android.util.Range;
import android.util.Size;
import android.util.SizeF;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Best-effort Camera2 metadata reader. Camera permission unlocks protected characteristic keys. */
public final class CameraInspector {
    public static final class CameraInfo {
        public String id = "Unknown";
        public String facing = "External/unknown";
        public String hardwareLevel = "Unknown";
        public String maxPhoto = "Not reported";
        public String sensorSize = "Not reported";
        public String focalLengths = "Not reported";
        public String apertures = "Not reported";
        public String isoRange = "Not reported";
        public String exposureRange = "Not reported";
        public String zoom = "Not reported";
        public String capabilities = "Not reported";
        public String physicalIds = "None reported";
        public boolean flash;
        public int orientation = -1;
    }

    private CameraInspector() {}

    public static List<CameraInfo> inspect(Context context) {
        CameraManager manager = (CameraManager) context.getSystemService(Context.CAMERA_SERVICE);
        if (manager == null) return Collections.emptyList();
        List<CameraInfo> result = new ArrayList<>();
        try {
            for (String cameraId : manager.getCameraIdList()) {
                CameraCharacteristics c = manager.getCameraCharacteristics(cameraId);
                CameraInfo info = new CameraInfo();
                info.id = cameraId;
                info.facing = facing(c.get(CameraCharacteristics.LENS_FACING));
                info.hardwareLevel = hardwareLevel(c.get(CameraCharacteristics.INFO_SUPPORTED_HARDWARE_LEVEL));
                info.maxPhoto = maxPhoto(c.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP));
                SizeF sensorSize = c.get(CameraCharacteristics.SENSOR_INFO_PHYSICAL_SIZE);
                if (sensorSize != null) {
                    info.sensorSize = String.format(Locale.US, "%.2f × %.2f mm",
                            sensorSize.getWidth(), sensorSize.getHeight());
                }
                info.focalLengths = values(c.get(CameraCharacteristics.LENS_INFO_AVAILABLE_FOCAL_LENGTHS), " mm");
                info.apertures = values(c.get(CameraCharacteristics.LENS_INFO_AVAILABLE_APERTURES), "f/");
                Range<Integer> iso = c.get(CameraCharacteristics.SENSOR_INFO_SENSITIVITY_RANGE);
                if (iso != null) info.isoRange = "ISO " + iso.getLower() + "–" + iso.getUpper();
                Range<Long> exposure = c.get(CameraCharacteristics.SENSOR_INFO_EXPOSURE_TIME_RANGE);
                if (exposure != null) {
                    info.exposureRange = formatExposure(exposure.getLower()) + " – "
                            + formatExposure(exposure.getUpper());
                }
                Float zoom = c.get(CameraCharacteristics.SCALER_AVAILABLE_MAX_DIGITAL_ZOOM);
                if (zoom != null) info.zoom = String.format(Locale.US, "%.1f× digital", zoom);
                Boolean flash = c.get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                info.flash = Boolean.TRUE.equals(flash);
                Integer orientation = c.get(CameraCharacteristics.SENSOR_ORIENTATION);
                info.orientation = orientation == null ? -1 : orientation;
                info.capabilities = capabilities(c.get(CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES));
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    Set<String> physical = c.getPhysicalCameraIds();
                    if (!physical.isEmpty()) info.physicalIds = String.join(", ", physical);
                }
                result.add(info);
            }
        } catch (CameraAccessException | SecurityException exception) {
            CameraInfo error = new CameraInfo();
            error.id = "Camera service";
            error.capabilities = "Unavailable: " + exception.getClass().getSimpleName();
            result.add(error);
        }
        return result;
    }

    private static String maxPhoto(StreamConfigurationMap map) {
        if (map == null) return "Not reported";
        Size[] sizes = map.getOutputSizes(ImageFormat.JPEG);
        if (sizes == null || sizes.length == 0) return "Not reported";
        Size largest = sizes[0];
        for (Size size : sizes) {
            if ((long) size.getWidth() * size.getHeight()
                    > (long) largest.getWidth() * largest.getHeight()) largest = size;
        }
        double megapixels = largest.getWidth() * largest.getHeight() / 1_000_000.0;
        return String.format(Locale.US, "%d × %d • %.1f MP",
                largest.getWidth(), largest.getHeight(), megapixels);
    }

    private static String facing(Integer facing) {
        if (facing == null) return "External/unknown";
        if (facing == CameraMetadata.LENS_FACING_FRONT) return "Front";
        if (facing == CameraMetadata.LENS_FACING_BACK) return "Rear";
        if (facing == CameraMetadata.LENS_FACING_EXTERNAL) return "External";
        return "Unknown";
    }

    private static String hardwareLevel(Integer level) {
        if (level == null) return "Unknown";
        switch (level) {
            case CameraMetadata.INFO_SUPPORTED_HARDWARE_LEVEL_LEGACY: return "Legacy";
            case CameraMetadata.INFO_SUPPORTED_HARDWARE_LEVEL_LIMITED: return "Limited";
            case CameraMetadata.INFO_SUPPORTED_HARDWARE_LEVEL_FULL: return "Full";
            case CameraMetadata.INFO_SUPPORTED_HARDWARE_LEVEL_3: return "Level 3";
            case CameraMetadata.INFO_SUPPORTED_HARDWARE_LEVEL_EXTERNAL: return "External";
            default: return "Level " + level;
        }
    }

    private static String capabilities(int[] values) {
        if (values == null || values.length == 0) return "Not reported";
        List<String> names = new ArrayList<>();
        for (int value : values) {
            switch (value) {
                case CameraMetadata.REQUEST_AVAILABLE_CAPABILITIES_BACKWARD_COMPATIBLE: names.add("Standard capture"); break;
                case CameraMetadata.REQUEST_AVAILABLE_CAPABILITIES_MANUAL_SENSOR: names.add("Manual sensor"); break;
                case CameraMetadata.REQUEST_AVAILABLE_CAPABILITIES_MANUAL_POST_PROCESSING: names.add("Manual processing"); break;
                case CameraMetadata.REQUEST_AVAILABLE_CAPABILITIES_RAW: names.add("RAW"); break;
                case CameraMetadata.REQUEST_AVAILABLE_CAPABILITIES_PRIVATE_REPROCESSING: names.add("Private reprocessing"); break;
                case CameraMetadata.REQUEST_AVAILABLE_CAPABILITIES_READ_SENSOR_SETTINGS: names.add("Sensor settings"); break;
                case CameraMetadata.REQUEST_AVAILABLE_CAPABILITIES_BURST_CAPTURE: names.add("Burst"); break;
                case CameraMetadata.REQUEST_AVAILABLE_CAPABILITIES_YUV_REPROCESSING: names.add("YUV reprocessing"); break;
                case CameraMetadata.REQUEST_AVAILABLE_CAPABILITIES_LOGICAL_MULTI_CAMERA: names.add("Logical multi-camera"); break;
                case CameraMetadata.REQUEST_AVAILABLE_CAPABILITIES_ULTRA_HIGH_RESOLUTION_SENSOR: names.add("Ultra-high resolution"); break;
                default: names.add("Capability " + value);
            }
        }
        return String.join(" • ", names);
    }

    private static String values(float[] values, String decoration) {
        if (values == null || values.length == 0) return "Not reported";
        List<String> output = new ArrayList<>();
        for (float value : values) {
            if ("f/".equals(decoration)) output.add(String.format(Locale.US, "f/%.1f", value));
            else output.add(String.format(Locale.US, "%.2f%s", value, decoration));
        }
        return String.join(", ", output);
    }

    private static String formatExposure(long nanoseconds) {
        if (nanoseconds <= 0) return "0 s";
        double seconds = nanoseconds / 1_000_000_000.0;
        if (seconds >= 1) return String.format(Locale.US, "%.2f s", seconds);
        return "1/" + Math.round(1.0 / seconds) + " s";
    }
}
