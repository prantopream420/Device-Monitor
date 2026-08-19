package com.prantopream.devicemonitor;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.text.Editable;
import android.text.InputType;
import android.text.TextUtils;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.widget.ArrayAdapter;
import android.widget.AdapterView;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import com.prantopream.devicemonitor.tools.ExpressionEvaluator;
import com.prantopream.devicemonitor.tools.UnitConverterEngine;
import com.prantopream.devicemonitor.ui.AuroraBackgroundView;
import com.prantopream.devicemonitor.ui.BatteryGaugeView;
import com.prantopream.devicemonitor.ui.SparklineView;

import java.text.SimpleDateFormat;
import java.math.BigInteger;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@SuppressLint("InlinedApi")
public final class MainActivity extends Activity implements SensorEventListener {
    private static final int BG = Color.rgb(6, 10, 22);
    private static final int SURFACE = Color.argb(196, 20, 28, 48);
    private static final int SURFACE_ALT = Color.argb(205, 28, 37, 60);
    private static final int STROKE = Color.argb(125, 119, 157, 214);
    private static final int TEXT = Color.rgb(244, 247, 255);
    private static final int MUTED = Color.rgb(151, 164, 190);
    private static final int PRIMARY = Color.rgb(117, 167, 255);
    private static final int GREEN = Color.rgb(87, 221, 163);
    private static final int AMBER = Color.rgb(255, 194, 92);
    private static final int RED = Color.rgb(255, 112, 126);
    private static final int PURPLE = Color.rgb(184, 148, 255);

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Map<String, TextView> boundValues = new HashMap<>();
    private final Map<String, ProgressBar> boundProgress = new HashMap<>();
    private final List<TextView> navItems = new ArrayList<>();
    private final float[] accelerometer = {Float.NaN, Float.NaN, Float.NaN};
    private final float[] gyroscope = {Float.NaN, Float.NaN, Float.NaN};

    private DeviceMonitor deviceMonitor;
    private BatteryHistoryStore.Insights batteryInsights;
    private SensorManager sensorManager;
    private MonitorSnapshot latest;
    private LinearLayout root;
    private LinearLayout page;
    private ScrollView scrollView;
    private TextView headerSubtitle;
    private TextView liveTimestamp;
    private BatteryGaugeView gauge;
    private SparklineView primaryChart;
    private SparklineView secondaryChart;
    private SparklineView sensorChart;
    private int currentTab;
    private boolean resumed;
    private float ambientLight = Float.NaN;
    private float proximity = Float.NaN;
    private long lastSensorUiUpdate;
    private long lastUsageRefresh;
    private long cachedScreenUnplug = -1L;
    private long cachedScreenFull = -1L;
    private long cachedScreen24h = -1L;
    private String cachedTopApps = "Usage Access is required to show app activity.";

    private final Runnable refreshTask = new Runnable() {
        @Override
        public void run() {
            if (!resumed) return;
            latest = deviceMonitor.capture();
            BatteryHistoryStore.record(MainActivity.this, latest, false);
            batteryInsights = BatteryHistoryStore.analyze(MainActivity.this, latest);
            updateVisiblePage();
            handler.postDelayed(this, 1000L);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        deviceMonitor = new DeviceMonitor(this);
        sensorManager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        latest = deviceMonitor.capture();
        BatteryHistoryStore.record(this, latest, true);
        batteryInsights = BatteryHistoryStore.analyze(this, latest);
        BatteryHistoryJobService.schedule(this);
        configureWindow();
        buildShell();
        selectTab(0, false);
    }

    @Override
    protected void onResume() {
        super.onResume();
        resumed = true;
        registerSensor(Sensor.TYPE_ACCELEROMETER);
        registerSensor(Sensor.TYPE_GYROSCOPE);
        registerSensor(Sensor.TYPE_LIGHT);
        registerSensor(Sensor.TYPE_PROXIMITY);
        latest = deviceMonitor.capture();
        BatteryHistoryStore.record(this, latest, false);
        batteryInsights = BatteryHistoryStore.analyze(this, latest);
        handler.removeCallbacks(refreshTask);
        handler.post(refreshTask);
    }

    @Override
    protected void onPause() {
        resumed = false;
        handler.removeCallbacks(refreshTask);
        if (sensorManager != null) sensorManager.unregisterListener(this);
        super.onPause();
    }

    private void configureWindow() {
        Window window = getWindow();
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(BG);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false);
        } else {
            window.getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    private void buildShell() {
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.TRANSPARENT);
        root.setFitsSystemWindows(false);
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            int top;
            int bottom;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars());
                top = bars.top;
                bottom = bars.bottom;
            } else {
                top = insets.getSystemWindowInsetTop();
                bottom = insets.getSystemWindowInsetBottom();
            }
            view.setPadding(0, top, 0, bottom);
            return insets;
        });

        root.addView(buildHeader());

        scrollView = new ScrollView(this);
        scrollView.setFillViewport(true);
        scrollView.setClipToPadding(false);
        scrollView.setOverScrollMode(View.OVER_SCROLL_IF_CONTENT_SCROLLS);
        page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setPadding(dp(16), dp(8), dp(16), dp(28));
        scrollView.addView(page, new ScrollView.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        root.addView(scrollView, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        root.addView(buildBottomNavigation());
        FrameLayout shell = new FrameLayout(this);
        shell.addView(new AuroraBackgroundView(this), new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        shell.addView(root, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(shell);
    }

    private View buildHeader() {
        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setPadding(dp(18), dp(11), dp(14), dp(8));

        ImageView mark = new ImageView(this);
        mark.setImageResource(R.drawable.ic_brand_mark);
        mark.setPadding(dp(8), dp(8), dp(8), dp(8));
        mark.setContentDescription("VoltMatrix");
        mark.setBackground(roundRect(Color.rgb(18, 44, 82), 15f, Color.rgb(76, 139, 208)));
        header.addView(mark, new LinearLayout.LayoutParams(dp(44), dp(44)));

        LinearLayout titles = new LinearLayout(this);
        titles.setOrientation(LinearLayout.VERTICAL);
        TextView title = text("VoltMatrix", 19f, TEXT, Typeface.BOLD);
        title.setLetterSpacing(-0.02f);
        headerSubtitle = text("Live device intelligence", 11f, MUTED, Typeface.NORMAL);
        titles.addView(title);
        titles.addView(headerSubtitle);
        LinearLayout.LayoutParams titleParams = new LinearLayout.LayoutParams(0,
                ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        titleParams.setMargins(dp(12), 0, dp(8), 0);
        header.addView(titles, titleParams);

        TextView refresh = actionButton("↻", "Refresh device data");
        refresh.setOnClickListener(view -> {
            view.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
            latest = deviceMonitor.capture();
            BatteryHistoryStore.record(this, latest, true);
            batteryInsights = BatteryHistoryStore.analyze(this, latest);
            updateVisiblePage();
            Toast.makeText(this, "Telemetry refreshed", Toast.LENGTH_SHORT).show();
        });
        header.addView(refresh, squareActionParams());

        TextView share = actionButton("↗", "Share device report");
        share.setOnClickListener(view -> shareReport());
        LinearLayout.LayoutParams shareParams = squareActionParams();
        shareParams.setMargins(dp(8), 0, 0, 0);
        header.addView(share, shareParams);
        return header;
    }

    private View buildBottomNavigation() {
        LinearLayout navigation = new LinearLayout(this);
        navigation.setOrientation(LinearLayout.HORIZONTAL);
        navigation.setGravity(Gravity.CENTER);
        navigation.setPadding(dp(8), dp(7), dp(8), dp(7));
        navigation.setBackground(roundRect(Color.argb(225, 12, 18, 33), 0f, STROKE));
        navigation.setElevation(dp(14));

        String[] labels = {"⌁\nStatus", "ϟ\nBattery", "=\nTools", "▦\nHardware", "✦\nSensors"};
        String[] descriptions = {"Status", "Battery", "Tools", "Hardware", "Sensors"};
        for (int i = 0; i < labels.length; i++) {
            final int tab = i;
            TextView item = text(labels[i], 11f, MUTED, Typeface.BOLD);
            item.setGravity(Gravity.CENTER);
            item.setLines(2);
            item.setContentDescription(descriptions[i] + " tab");
            item.setClickable(true);
            item.setFocusable(true);
            item.setOnClickListener(view -> {
                view.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
                selectTab(tab, true);
            });
            navItems.add(item);
            LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(0, dp(56), 1f);
            params.setMargins(dp(3), 0, dp(3), 0);
            navigation.addView(item, params);
        }
        return navigation;
    }

    private void selectTab(int tab, boolean animate) {
        currentTab = tab;
        boundValues.clear();
        boundProgress.clear();
        page.removeAllViews();
        gauge = null;
        primaryChart = null;
        secondaryChart = null;
        sensorChart = null;

        for (int i = 0; i < navItems.size(); i++) {
            TextView item = navItems.get(i);
            boolean selected = i == tab;
            item.setTextColor(selected ? TEXT : MUTED);
            item.setBackground(selected
                    ? roundRect(Color.argb(215, 39, 64, 104), 17f, Color.rgb(82, 125, 190))
                    : null);
            item.setSelected(selected);
        }

        if (tab == 0) buildOverviewPage();
        else if (tab == 1) buildBatteryPage();
        else if (tab == 2) buildToolsPage();
        else if (tab == 3) buildSystemPage();
        else buildSensorsPage();
        updateVisiblePage();
        scrollView.scrollTo(0, 0);
        if (animate) {
            page.setAlpha(0f);
            page.setTranslationY(dp(8));
            page.animate().alpha(1f).translationY(0f).setDuration(180L).start();
        }
    }

    private void buildOverviewPage() {
        addPageHeading("LIVE DEVICE TELEMETRY", "Everything important, updated every second");

        LinearLayout hero = card(true);
        hero.setOrientation(LinearLayout.HORIZONTAL);
        hero.setGravity(Gravity.CENTER_VERTICAL);
        gauge = new BatteryGaugeView(this);
        hero.addView(gauge, new LinearLayout.LayoutParams(dp(148), dp(148)));
        LinearLayout heroText = new LinearLayout(this);
        heroText.setOrientation(LinearLayout.VERTICAL);
        TextView device = boundText("hero_device", 18f, TEXT, Typeface.BOLD);
        TextView state = boundText("hero_state", 13f, GREEN, Typeface.BOLD);
        state.setPadding(0, dp(5), 0, dp(10));
        TextView summary = boundText("hero_summary", 12f, MUTED, Typeface.NORMAL);
        summary.setLineSpacing(0f, 1.18f);
        heroText.addView(device);
        heroText.addView(state);
        heroText.addView(summary);
        LinearLayout.LayoutParams heroTextParams = new LinearLayout.LayoutParams(0,
                ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        heroTextParams.setMargins(dp(12), 0, 0, 0);
        hero.addView(heroText, heroTextParams);
        addToPage(hero);

        addMetricGrid(
                metric("Live current", "overview_current", "Battery sensor", PRIMARY),
                metric("Charge power", "overview_power", "Calculated from V × A", GREEN));
        addMetricGrid(
                metric("Battery temp", "overview_temp", "Reported by Android", AMBER),
                metric("CPU load", "overview_cpu", "Best-effort system sample", PURPLE));

        LinearLayout chartCard = card(false);
        chartCard.addView(sectionTitle("60-second live timeline", "Power and processor activity"));
        primaryChart = new SparklineView(this, "CHARGING POWER", " W", GREEN);
        secondaryChart = new SparklineView(this, "CPU LOAD", "%", PURPLE);
        chartCard.addView(primaryChart, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(132)));
        LinearLayout.LayoutParams secondChartParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(132));
        secondChartParams.setMargins(0, dp(4), 0, 0);
        chartCard.addView(secondaryChart, secondChartParams);
        addToPage(chartCard);

        LinearLayout insight = card(false);
        insight.addView(sectionTitle("Charging insight", "A conservative interpretation of available readings"));
        TextView safety = boundText("overview_safety", 17f, GREEN, Typeface.BOLD);
        safety.setPadding(0, dp(12), 0, dp(7));
        TextView detail = boundText("overview_safety_detail", 12f, MUTED, Typeface.NORMAL);
        detail.setLineSpacing(dp(2), 1.15f);
        insight.addView(safety);
        insight.addView(detail);
        addToPage(insight);

        LinearLayout shortcuts = card(false);
        shortcuts.addView(sectionTitle("Quick actions", "Haptic shortcuts to the most useful areas"));
        LinearLayout shortcutRow = new LinearLayout(this);
        shortcutRow.setOrientation(LinearLayout.HORIZONTAL);
        TextView calculator = glassButton("Calculator");
        calculator.setOnClickListener(view -> {
            view.performHapticFeedback(HapticFeedbackConstants.CONFIRM);
            selectTab(2, true);
        });
        TextView battery = glassButton("Usage history");
        battery.setOnClickListener(view -> {
            view.performHapticFeedback(HapticFeedbackConstants.CONFIRM);
            selectTab(1, true);
        });
        shortcutRow.addView(calculator, weightedParams());
        shortcutRow.addView(battery, weightedParamsWithLeftMargin());
        LinearLayout.LayoutParams shortcutParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(48));
        shortcutParams.setMargins(0, dp(12), 0, 0);
        shortcuts.addView(shortcutRow, shortcutParams);
        addToPage(shortcuts);

        LinearLayout widget = card(false);
        widget.addView(sectionTitle("Home-screen status widget",
                "Battery, temperature, charge/discharge power, and remaining-time estimate"));
        TextView addWidget = glassButton("Add VoltMatrix widget");
        addWidget.setContentDescription("Add VoltMatrix status widget to home screen");
        addWidget.setOnClickListener(view -> {
            view.performHapticFeedback(HapticFeedbackConstants.CONFIRM);
            requestStatusWidget();
        });
        LinearLayout.LayoutParams addWidgetParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(49));
        addWidgetParams.setMargins(0, dp(12), 0, 0);
        widget.addView(addWidget, addWidgetParams);
        addToPage(widget);

        addDisclosureCard();
    }

    private void buildBatteryPage() {
        addPageHeading("BATTERY & CHARGING", "Real readings, clear limits, no simulated values");

        LinearLayout hero = card(true);
        hero.setOrientation(LinearLayout.HORIZONTAL);
        hero.setGravity(Gravity.CENTER_VERTICAL);
        gauge = new BatteryGaugeView(this);
        hero.addView(gauge, new LinearLayout.LayoutParams(dp(150), dp(150)));
        LinearLayout details = new LinearLayout(this);
        details.setOrientation(LinearLayout.VERTICAL);
        details.addView(boundText("battery_state", 20f, TEXT, Typeface.BOLD));
        TextView source = boundText("battery_source", 13f, PRIMARY, Typeface.BOLD);
        source.setPadding(0, dp(4), 0, dp(8));
        details.addView(source);
        details.addView(boundText("battery_eta", 12f, MUTED, Typeface.NORMAL));
        LinearLayout.LayoutParams detailsParams = new LinearLayout.LayoutParams(0,
                ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        detailsParams.setMargins(dp(12), 0, 0, 0);
        hero.addView(details, detailsParams);
        addToPage(hero);

        addMetricGrid(
                metric("Instant current", "battery_current", "Positive means charging", PRIMARY),
                metric("Average current", "battery_average", "OEM support varies", PURPLE));
        addMetricGrid(
                metric("Cell voltage", "battery_voltage", "Battery pack reading", AMBER),
                metric("Charging power", "battery_power", "Calculated estimate", GREEN));
        addMetricGrid(
                metric("Remaining life", "battery_remaining", "Current-use trend", PRIMARY),
                metric("Health estimate", "battery_health_percent", "Confidence shown below", GREEN));
        addMetricGrid(
                metric("Available charge", "battery_available_capacity", "Fuel-gauge counter", PURPLE),
                metric("Design capacity", "battery_design_capacity", "OEM framework value", AMBER));

        LinearLayout history = card(false);
        history.addView(sectionTitle("Battery usage history", "Exact plug transitions are stored locally; accuracy improves over time"));
        history.addView(detailRow("Unplugged session", "battery_unplug_session"));
        history.addView(detailRow("Session battery use", "battery_unplug_usage"));
        history.addView(detailRow("Since last full charge", "battery_full_usage"));
        history.addView(detailRow("Last 24 hours", "battery_24h_usage"));
        history.addView(detailRow("Recent drain rate", "battery_drain_rate"));
        history.addView(detailRow("Screen time since unplug", "battery_screen_unplug"));
        history.addView(detailRow("Screen time since full", "battery_screen_full"));
        history.addView(detailRow("Screen time • 24 hours", "battery_screen_24h"));
        addToPage(history);

        LinearLayout usage = card(false);
        usage.addView(sectionTitle("App activity • 24 hours",
                "Usage Access enables screen-time calculation and foreground-app context"));
        TextView usageStatus = boundText("usage_status", 12f, MUTED, Typeface.NORMAL);
        usageStatus.setPadding(0, dp(10), 0, dp(10));
        usage.addView(usageStatus);
        TextView topApps = boundText("usage_top_apps", 12f, TEXT, Typeface.NORMAL);
        topApps.setLineSpacing(dp(3), 1.12f);
        usage.addView(topApps);
        TextView usageButton = glassButton("Grant Usage Access");
        boundValues.put("usage_button", usageButton);
        usageButton.setContentDescription("Open Usage Access settings");
        usageButton.setOnClickListener(view -> {
            view.performHapticFeedback(HapticFeedbackConstants.CONFIRM);
            startActivity(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS));
        });
        LinearLayout.LayoutParams usageButtonParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(48));
        usageButtonParams.setMargins(0, dp(12), 0, 0);
        usage.addView(usageButton, usageButtonParams);
        addToPage(usage);

        LinearLayout chartCard = card(false);
        chartCard.addView(sectionTitle("Charging session", "The most recent 60 samples").getRootView());
        primaryChart = new SparklineView(this, "CURRENT", " mA", PRIMARY);
        secondaryChart = new SparklineView(this, "TEMPERATURE", " °C", AMBER);
        chartCard.addView(primaryChart, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(132)));
        chartCard.addView(secondaryChart, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(132)));
        addToPage(chartCard);

        LinearLayout diagnostics = card(false);
        diagnostics.addView(sectionTitle("Battery diagnostics", "Values exposed by the device firmware"));
        diagnostics.addView(detailRow("Charge state", "battery_diag_status"));
        diagnostics.addView(detailRow("Health flag", "battery_diag_health"));
        diagnostics.addView(detailRow("Chemistry", "battery_diag_tech"));
        diagnostics.addView(detailRow("Charge counter", "battery_diag_counter"));
        diagnostics.addView(detailRow("Design capacity", "battery_diag_design"));
        diagnostics.addView(detailRow("Design-capacity source", "battery_diag_design_source"));
        diagnostics.addView(detailRow("Estimated full capacity", "battery_diag_full_capacity"));
        diagnostics.addView(detailRow("Full-capacity source", "battery_diag_full_source"));
        diagnostics.addView(detailRow("Health estimate source", "battery_diag_health_source"));
        diagnostics.addView(detailRow("Cycle count", "battery_diag_cycles"));
        diagnostics.addView(detailRow("Android charge status", "battery_diag_charge_status"));
        diagnostics.addView(detailRow("Thermal state", "battery_diag_thermal"));
        addToPage(diagnostics);

        LinearLayout safety = card(false);
        safety.addView(sectionTitle("Charger safety assessment",
                "Checks temperature, voltage, current trend, health flag, and system thermal state"));
        TextView title = boundText("battery_safety", 17f, GREEN, Typeface.BOLD);
        title.setPadding(0, dp(11), 0, dp(7));
        safety.addView(title);
        safety.addView(boundText("battery_safety_detail", 12f, MUTED, Typeface.NORMAL));
        addToPage(safety);

        addMeasurementLimitCard();
    }

    private void buildToolsPage() {
        addPageHeading("OFFLINE TOOLBOX", "Scientific calculator, engineering units, and developer bases");

        LinearLayout calculator = card(true);
        calculator.addView(sectionTitle("Scientific calculator", "Private, offline, and dependency-free"));
        EditText expression = glassEdit("Enter an expression", false);
        expression.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        expression.setText("sin(30) + sqrt(144)");
        LinearLayout.LayoutParams expressionParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(58));
        expressionParams.setMargins(0, dp(14), 0, dp(10));
        calculator.addView(expression, expressionParams);

        TextView result = text("12.5", 31f, TEXT, Typeface.BOLD);
        result.setGravity(Gravity.END);
        result.setTextIsSelectable(true);
        result.setContentDescription("Calculator result");
        result.setPadding(dp(10), dp(12), dp(10), dp(16));
        result.setBackground(roundRect(Color.argb(115, 5, 11, 25), 18f, STROKE));
        calculator.addView(result, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        final boolean[] degreeMode = {true};
        final TextView[] angleButton = new TextView[1];
        String[][] keys = {
                {"sin", "cos", "tan", "ln", "log"},
                {"√", "π", "^", "(", ")"},
                {"7", "8", "9", "÷", "AC"},
                {"4", "5", "6", "×", "⌫"},
                {"1", "2", "3", "−", "%"},
                {"0", ".", "!", "+", "="}
        };
        for (String[] rowKeys : keys) {
            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.HORIZONTAL);
            for (String key : rowKeys) {
                TextView keyView = calculatorKey(key);
                keyView.setOnClickListener(view -> {
                    view.performHapticFeedback("=".equals(key)
                            ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.KEYBOARD_TAP);
                    if ("AC".equals(key)) {
                        expression.setText("");
                        result.setText("0");
                    } else if ("⌫".equals(key)) {
                        int start = expression.getSelectionStart();
                        int end = expression.getSelectionEnd();
                        if (start != end) expression.getText().delete(Math.min(start, end), Math.max(start, end));
                        else if (start > 0) expression.getText().delete(start - 1, start);
                    } else if ("=".equals(key)) {
                        try {
                            double value = ExpressionEvaluator.evaluate(expression.getText().toString(), degreeMode[0]);
                            result.setText(ExpressionEvaluator.format(value));
                            result.setTextColor(GREEN);
                        } catch (IllegalArgumentException exception) {
                            result.setText(exception.getMessage());
                            result.setTextColor(RED);
                        }
                    } else {
                        String token = calculatorToken(key);
                        int start = Math.max(0, expression.getSelectionStart());
                        expression.getText().insert(start, token);
                    }
                });
                row.addView(keyView, weightedParamsWithButtonMargins());
            }
            LinearLayout.LayoutParams rowParams = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, dp(50));
            rowParams.setMargins(0, dp(8), 0, 0);
            calculator.addView(row, rowParams);
        }

        TextView angle = glassButton("DEG angle mode");
        angleButton[0] = angle;
        angle.setOnClickListener(view -> {
            view.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);
            degreeMode[0] = !degreeMode[0];
            angleButton[0].setText(degreeMode[0] ? "DEG angle mode" : "RAD angle mode");
        });
        LinearLayout.LayoutParams angleParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(46));
        angleParams.setMargins(0, dp(10), 0, 0);
        calculator.addView(angle, angleParams);
        addToPage(calculator);

        LinearLayout converter = card(false);
        converter.addView(sectionTitle("Universal unit converter",
                "15 categories and 100+ everyday, science, and engineering units"));
        Spinner categorySpinner = glassSpinner();
        List<String> categoryNames = new ArrayList<>();
        for (UnitConverterEngine.Category category : UnitConverterEngine.CATEGORIES) {
            categoryNames.add(category.name);
        }
        setSpinnerItems(categorySpinner, categoryNames);
        LinearLayout.LayoutParams spinnerParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(52));
        spinnerParams.setMargins(0, dp(13), 0, dp(9));
        converter.addView(categorySpinner, spinnerParams);

        EditText conversionInput = glassEdit("Value to convert", true);
        conversionInput.setText("1");
        converter.addView(conversionInput, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(54)));

        LinearLayout unitRow = new LinearLayout(this);
        unitRow.setOrientation(LinearLayout.HORIZONTAL);
        Spinner fromSpinner = glassSpinner();
        Spinner toSpinner = glassSpinner();
        unitRow.addView(fromSpinner, weightedParams());
        TextView swap = glassButton("⇄");
        LinearLayout.LayoutParams swapParams = new LinearLayout.LayoutParams(dp(52), dp(52));
        swapParams.setMargins(dp(8), 0, dp(8), 0);
        unitRow.addView(swap, swapParams);
        unitRow.addView(toSpinner, weightedParams());
        LinearLayout.LayoutParams unitRowParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(54));
        unitRowParams.setMargins(0, dp(10), 0, 0);
        converter.addView(unitRow, unitRowParams);

        TextView converted = text("—", 25f, AMBER, Typeface.BOLD);
        converted.setGravity(Gravity.CENTER);
        converted.setTextIsSelectable(true);
        converted.setContentDescription("Converted result");
        converted.setPadding(dp(12), dp(16), dp(12), dp(8));
        converter.addView(converted);
        TextView conversionFormula = text("Select units and enter a value", 11f, MUTED, Typeface.NORMAL);
        conversionFormula.setGravity(Gravity.CENTER);
        converter.addView(conversionFormula);

        final Runnable updateUnits = () -> {
            int categoryIndex = Math.max(0, categorySpinner.getSelectedItemPosition());
            UnitConverterEngine.Category category = UnitConverterEngine.CATEGORIES.get(categoryIndex);
            List<String> units = new ArrayList<>();
            for (UnitConverterEngine.Unit unit : category.units) units.add(unit.toString());
            setSpinnerItems(fromSpinner, units);
            setSpinnerItems(toSpinner, units);
            if (units.size() > 1) toSpinner.setSelection(1);
        };
        final Runnable convert = () -> {
            try {
                int categoryIndex = Math.max(0, categorySpinner.getSelectedItemPosition());
                UnitConverterEngine.Category category = UnitConverterEngine.CATEGORIES.get(categoryIndex);
                double input = Double.parseDouble(conversionInput.getText().toString().trim());
                int from = fromSpinner.getSelectedItemPosition();
                int to = toSpinner.getSelectedItemPosition();
                double value = UnitConverterEngine.convert(category, from, to, input);
                converted.setText(ExpressionEvaluator.format(value) + " " + category.units.get(to).symbol);
                conversionFormula.setText(UnitConverterEngine.formula(category, from, to));
            } catch (RuntimeException exception) {
                converted.setText("Invalid input");
                conversionFormula.setText(exception.getMessage());
            }
        };
        categorySpinner.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            @Override public void onItemSelected(AdapterView<?> parent, View view, int position, long id) {
                updateUnits.run();
                handler.post(convert);
            }
            @Override public void onNothingSelected(AdapterView<?> parent) {}
        });
        AdapterView.OnItemSelectedListener unitListener = new AdapterView.OnItemSelectedListener() {
            @Override public void onItemSelected(AdapterView<?> parent, View view, int position, long id) { convert.run(); }
            @Override public void onNothingSelected(AdapterView<?> parent) {}
        };
        fromSpinner.setOnItemSelectedListener(unitListener);
        toSpinner.setOnItemSelectedListener(unitListener);
        conversionInput.addTextChangedListener(new SimpleTextWatcher(convert));
        swap.setOnClickListener(view -> {
            view.performHapticFeedback(HapticFeedbackConstants.CONFIRM);
            int from = fromSpinner.getSelectedItemPosition();
            int to = toSpinner.getSelectedItemPosition();
            fromSpinner.setSelection(to);
            toSpinner.setSelection(from);
            convert.run();
        });
        updateUnits.run();
        handler.post(convert);
        addToPage(converter);

        LinearLayout developer = card(false);
        developer.addView(sectionTitle("Developer radix converter", "Decimal, hexadecimal, binary, and octal"));
        EditText radixInput = glassEdit("Decimal integer", false);
        radixInput.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        radixInput.setText("255");
        LinearLayout.LayoutParams radixParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(54));
        radixParams.setMargins(0, dp(13), 0, dp(10));
        developer.addView(radixInput, radixParams);
        TextView radixOutput = text("DEC 255\nHEX 0xFF\nBIN 11111111\nOCT 377", 14f, PURPLE, Typeface.BOLD);
        radixOutput.setTypeface(Typeface.MONOSPACE);
        radixOutput.setTextIsSelectable(true);
        radixOutput.setLineSpacing(dp(4), 1f);
        developer.addView(radixOutput);
        Runnable updateRadix = () -> {
            try {
                String raw = radixInput.getText().toString().trim().replace("_", "");
                int radix = raw.startsWith("0x") || raw.startsWith("0X") ? 16
                        : raw.startsWith("0b") || raw.startsWith("0B") ? 2 : 10;
                if (radix != 10) raw = raw.substring(2);
                BigInteger number = new BigInteger(raw, radix);
                radixOutput.setText("DEC  " + number.toString(10) + "\nHEX  0x"
                        + number.toString(16).toUpperCase(Locale.US) + "\nBIN  "
                        + number.toString(2) + "\nOCT  " + number.toString(8));
                radixOutput.setTextColor(PURPLE);
            } catch (RuntimeException exception) {
                radixOutput.setText("Enter a decimal, 0x hex, or 0b binary integer");
                radixOutput.setTextColor(RED);
            }
        };
        radixInput.addTextChangedListener(new SimpleTextWatcher(updateRadix));
        addToPage(developer);
    }

    private void buildSystemPage() {
        addPageHeading("SYSTEM INSPECTOR", "Hardware, memory, storage, display, and connectivity");

        LinearLayout identity = card(true);
        TextView name = boundText("system_name", 23f, TEXT, Typeface.BOLD);
        identity.addView(name);
        TextView version = boundText("system_version", 13f, PRIMARY, Typeface.BOLD);
        version.setPadding(0, dp(4), 0, dp(10));
        identity.addView(version);
        identity.addView(detailRow("Build", "system_build"));
        identity.addView(detailRow("Marketing-name source", "system_name_source"));
        identity.addView(detailRow("Brand / model code", "system_model_code"));
        identity.addView(detailRow("Device / product", "system_device_code"));
        identity.addView(detailRow("Build fingerprint", "system_fingerprint"));
        identity.addView(detailRow("Security patch", "system_patch"));
        identity.addView(detailRow("Kernel", "system_kernel"));
        identity.addView(detailRow("Uptime", "system_uptime"));
        addToPage(identity);

        LinearLayout processor = card(false);
        processor.addView(sectionTitle("Processor", "Live availability depends on the OEM kernel"));
        processor.addView(detailRow("SoC", "system_soc"));
        processor.addView(detailRow("Architecture", "system_abi"));
        processor.addView(detailRow("CPU cores", "system_cores"));
        processor.addView(detailRow("Average frequency", "system_freq"));
        processor.addView(detailRow("Per-core current / max", "system_core_frequencies"));
        processor.addView(detailRow("CPU load", "system_cpu_load"));
        processor.addView(detailRow("CPU temperature", "system_cpu_temperature"));
        processor.addView(detailRow("Temperature source", "system_cpu_temp_source"));
        processor.addView(detailRow("Board / hardware", "system_board"));
        processor.addView(detailRow("Bootloader", "system_bootloader"));
        processor.addView(detailRow("OpenGL ES", "system_gl"));
        processor.addView(detailRow("Vulkan", "system_vulkan"));
        processor.addView(detailRow("Android hardware features", "system_features"));
        addToPage(processor);

        LinearLayout resources = card(false);
        resources.addView(sectionTitle("Memory & storage", "Device-wide totals plus this app's footprint"));
        resources.addView(detailRow("Available RAM", "system_ram"));
        resources.addView(progress("ram_progress"));
        resources.addView(detailRow("App memory (PSS)", "system_app_ram"));
        resources.addView(detailRow("Free internal storage", "system_storage"));
        resources.addView(progress("storage_progress"));
        addToPage(resources);

        LinearLayout display = card(false);
        display.addView(sectionTitle("Display", "Current physical mode"));
        display.addView(detailRow("Resolution", "system_resolution"));
        display.addView(detailRow("Density", "system_density"));
        display.addView(detailRow("Refresh rate", "system_refresh"));
        display.addView(detailRow("Wide color gamut", "system_wide_color"));
        display.addView(detailRow("HDR types", "system_hdr"));
        addToPage(display);

        LinearLayout network = card(false);
        network.addView(sectionTitle("Connectivity", "Link capability reported by Android"));
        network.addView(detailRow("Active transport", "system_network"));
        network.addView(detailRow("Internet validation", "system_validated"));
        network.addView(detailRow("Metering", "system_metered"));
        network.addView(detailRow("Estimated link", "system_bandwidth"));
        addToPage(network);

        LinearLayout thermal = card(false);
        thermal.addView(sectionTitle("Thermal framework", "System-wide throttling level"));
        TextView thermalValue = boundText("system_thermal", 20f, GREEN, Typeface.BOLD);
        thermalValue.setPadding(0, dp(12), 0, 0);
        thermal.addView(thermalValue);
        addToPage(thermal);

        LinearLayout permissions = card(false);
        permissions.addView(sectionTitle("Permission center",
                "Optional access unlocks protected metadata; monitoring stays local"));
        boolean cameraGranted = checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
        permissions.addView(staticDetailRow("Camera metadata", cameraGranted ? "Granted" : "Limited until granted"));
        permissions.addView(staticDetailRow("Usage history", UsageInsights.hasAccess(this) ? "Granted" : "Not granted"));
        LinearLayout permissionButtons = new LinearLayout(this);
        permissionButtons.setOrientation(LinearLayout.HORIZONTAL);
        TextView cameraButton = glassButton(cameraGranted ? "Camera granted" : "Grant camera");
        cameraButton.setEnabled(!cameraGranted);
        cameraButton.setAlpha(cameraGranted ? .55f : 1f);
        cameraButton.setOnClickListener(view -> {
            view.performHapticFeedback(HapticFeedbackConstants.CONFIRM);
            requestPermissions(new String[]{Manifest.permission.CAMERA}, 1001);
        });
        TextView usageButton = glassButton("Usage settings");
        usageButton.setOnClickListener(view -> {
            view.performHapticFeedback(HapticFeedbackConstants.CONFIRM);
            startActivity(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS));
        });
        permissionButtons.addView(cameraButton, weightedParams());
        permissionButtons.addView(usageButton, weightedParamsWithLeftMargin());
        LinearLayout.LayoutParams permissionParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(48));
        permissionParams.setMargins(0, dp(12), 0, 0);
        permissions.addView(permissionButtons, permissionParams);
        addToPage(permissions);

        List<CameraInspector.CameraInfo> cameras = CameraInspector.inspect(this);
        LinearLayout cameraSummary = card(false);
        cameraSummary.addView(sectionTitle("Camera2 hardware inspector",
                cameras.size() + " logical cameras reported • camera permission reveals protected keys"));
        cameraSummary.addView(staticDetailRow("Permission", cameraGranted ? "Full metadata access" : "Limited metadata"));
        addToPage(cameraSummary);
        for (CameraInspector.CameraInfo camera : cameras) {
            LinearLayout cameraCard = card(false);
            cameraCard.addView(sectionTitle(camera.facing + " camera • ID " + camera.id,
                    camera.hardwareLevel + " Camera2 hardware support"));
            cameraCard.addView(staticDetailRow("Maximum JPEG", camera.maxPhoto));
            cameraCard.addView(staticDetailRow("Physical sensor", camera.sensorSize));
            cameraCard.addView(staticDetailRow("Focal lengths", camera.focalLengths));
            cameraCard.addView(staticDetailRow("Apertures", camera.apertures));
            cameraCard.addView(staticDetailRow("ISO range", camera.isoRange));
            cameraCard.addView(staticDetailRow("Exposure range", camera.exposureRange));
            cameraCard.addView(staticDetailRow("Digital zoom", camera.zoom));
            cameraCard.addView(staticDetailRow("Flash", camera.flash ? "Available" : "Not reported"));
            cameraCard.addView(staticDetailRow("Sensor orientation",
                    camera.orientation < 0 ? "Not reported" : camera.orientation + "°"));
            cameraCard.addView(staticDetailRow("Physical camera IDs", camera.physicalIds));
            cameraCard.addView(staticDetailRow("Capabilities", camera.capabilities));
            addToPage(cameraCard);
        }
    }

    private void buildSensorsPage() {
        addPageHeading("SENSOR LAB", "Live motion readings with no location permission");

        LinearLayout motion = card(true);
        motion.addView(sectionTitle("Accelerometer", "Acceleration including gravity, in m/s²"));
        LinearLayout accelerationRow = new LinearLayout(this);
        accelerationRow.setOrientation(LinearLayout.HORIZONTAL);
        accelerationRow.addView(sensorValue("X", "sensor_ax", PRIMARY), weightedParams());
        accelerationRow.addView(sensorValue("Y", "sensor_ay", GREEN), weightedParamsWithMargins());
        accelerationRow.addView(sensorValue("Z", "sensor_az", AMBER), weightedParams());
        motion.addView(accelerationRow);
        TextView magnitude = boundText("sensor_magnitude", 15f, TEXT, Typeface.BOLD);
        magnitude.setPadding(0, dp(14), 0, 0);
        motion.addView(magnitude);
        addToPage(motion);

        LinearLayout rotation = card(false);
        rotation.addView(sectionTitle("Gyroscope", "Angular velocity in radians per second"));
        LinearLayout gyroRow = new LinearLayout(this);
        gyroRow.setOrientation(LinearLayout.HORIZONTAL);
        gyroRow.addView(sensorValue("X", "sensor_gx", PRIMARY), weightedParams());
        gyroRow.addView(sensorValue("Y", "sensor_gy", PURPLE), weightedParamsWithMargins());
        gyroRow.addView(sensorValue("Z", "sensor_gz", RED), weightedParams());
        rotation.addView(gyroRow);
        addToPage(rotation);

        LinearLayout chartCard = card(false);
        chartCard.addView(sectionTitle("Motion timeline", "Acceleration magnitude, latest 60 samples"));
        sensorChart = new SparklineView(this, "ACCELERATION MAGNITUDE", " m/s²", PRIMARY);
        chartCard.addView(sensorChart, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(150)));
        addToPage(chartCard);

        LinearLayout environment = card(false);
        environment.addView(sectionTitle("Environment", "Availability depends on your hardware"));
        environment.addView(detailRow("Ambient light", "sensor_light"));
        environment.addView(detailRow("Proximity", "sensor_proximity"));
        environment.addView(detailRow("Accelerometer", "sensor_has_accel"));
        environment.addView(detailRow("Gyroscope", "sensor_has_gyro"));
        environment.addView(detailRow("Light sensor", "sensor_has_light"));
        environment.addView(detailRow("Proximity sensor", "sensor_has_proximity"));
        environment.addView(detailRow("All reported sensors", "sensor_count"));
        addToPage(environment);

        if (sensorManager != null) {
            List<Sensor> catalog = sensorManager.getSensorList(Sensor.TYPE_ALL);
            for (Sensor sensor : catalog) {
                LinearLayout sensorCard = card(false);
                sensorCard.addView(sectionTitle(sensor.getName(), sensorTypeName(sensor.getType())));
                sensorCard.addView(staticDetailRow("Vendor", sensor.getVendor()));
                sensorCard.addView(staticDetailRow("Version", String.valueOf(sensor.getVersion())));
                sensorCard.addView(staticDetailRow("Range", String.format(Locale.US, "%.4g", sensor.getMaximumRange())));
                sensorCard.addView(staticDetailRow("Resolution", String.format(Locale.US, "%.4g", sensor.getResolution())));
                sensorCard.addView(staticDetailRow("Power", String.format(Locale.US, "%.3f mA", sensor.getPower())));
                sensorCard.addView(staticDetailRow("Minimum delay", sensor.getMinDelay() <= 0
                        ? "On change" : sensor.getMinDelay() + " µs"));
                sensorCard.addView(staticDetailRow("Reporting mode", sensorReportingMode(sensor.getReportingMode())));
                sensorCard.addView(staticDetailRow("Wake-up sensor", sensor.isWakeUpSensor() ? "Yes" : "No"));
                addToPage(sensorCard);
            }
        }

        LinearLayout privacy = card(false);
        privacy.addView(sectionTitle("Permission-free by design", "Sensor readings stay on this device"));
        TextView copy = text(
                "Live sensor listeners run only while VoltMatrix is visible. Camera permission is used only to reveal protected static Camera2 characteristics; no photo, video, audio, location, contact, or file content is captured.",
                12f, MUTED, Typeface.NORMAL);
        copy.setPadding(0, dp(10), 0, 0);
        copy.setLineSpacing(dp(2), 1.15f);
        privacy.addView(copy);
        addToPage(privacy);
    }

    private void updateVisiblePage() {
        MonitorSnapshot s = latest;
        if (s == null) return;
        headerSubtitle.setText(getString(R.string.header_device_format, s.deviceName));
        if (liveTimestamp != null) {
            String time = new SimpleDateFormat("HH:mm:ss", Locale.getDefault())
                    .format(new Date(s.capturedAtMillis));
            liveTimestamp.setText(getString(R.string.updated_time_format, time));
        }
        if (gauge != null) gauge.setBattery(s.batteryLevel, s.charging);

        if (currentTab == 0) updateOverview(s);
        else if (currentTab == 1) updateBattery(s);
        else if (currentTab == 3) updateSystem(s);
        else if (currentTab == 4) updateSensors(s);
    }

    private void updateOverview(MonitorSnapshot s) {
        set("hero_device", s.deviceName);
        set("hero_state", s.batteryStatus);
        set("hero_summary", s.chargeSource + "\n" + s.thermalStatus + " thermal state");
        set("overview_current", DeviceMonitor.formatSignedNumber(s.batteryCurrentMa, "%.0f mA"));
        set("overview_power", DeviceMonitor.formatNumber(s.chargingPowerW, "%.2f W"));
        set("overview_temp", DeviceMonitor.formatNumber(s.batteryTemperatureC, "%.1f °C"));
        set("overview_cpu", DeviceMonitor.formatNumber(s.cpuLoadPercent, "%.0f%%"));
        set("overview_safety", s.chargeSafety);
        set("overview_safety_detail", s.chargeSafetyDetail);
        colorSafety("overview_safety", s.chargeSafety);
        if (primaryChart != null) primaryChart.addPoint(s.chargingPowerW);
        if (secondaryChart != null) secondaryChart.addPoint(s.cpuLoadPercent);
    }

    private void updateBattery(MonitorSnapshot s) {
        BatteryHistoryStore.Insights insights = batteryInsights == null
                ? BatteryHistoryStore.analyze(this, s) : batteryInsights;
        set("battery_state", s.batteryLevel < 0 ? s.batteryStatus
                : s.batteryLevel + "% • " + s.batteryStatus);
        set("battery_source", s.chargeSource);
        set("battery_eta", s.chargeTimeRemainingMillis > 0
                ? formatDuration(s.chargeTimeRemainingMillis) + " until full (system estimate)"
                : "Time-to-full is not exposed by this device");
        set("battery_current", DeviceMonitor.formatSignedNumber(s.batteryCurrentMa, "%.0f mA"));
        set("battery_average", DeviceMonitor.formatSignedNumber(s.batteryAverageCurrentMa, "%.0f mA"));
        set("battery_voltage", DeviceMonitor.formatNumber(s.batteryVoltageV, "%.3f V"));
        set("battery_power", DeviceMonitor.formatNumber(
                s.charging ? s.chargingPowerW : s.dischargingPowerW,
                s.charging ? "%.2f W in" : "%.2f W use"));
        set("battery_remaining", s.charging
                ? s.chargeTimeRemainingMillis > 0 ? formatDuration(s.chargeTimeRemainingMillis) : "Charging"
                : insights.remainingMillis > 0 ? formatDuration(insights.remainingMillis) : "Learning trend");
        set("battery_health_percent", Double.isNaN(s.healthPercentage)
                ? "Learning" : DeviceMonitor.formatNumber(s.healthPercentage, "%.1f%% est."));
        set("battery_available_capacity", DeviceMonitor.formatNumber(s.chargeCounterMah, "%.0f mAh"));
        set("battery_design_capacity", DeviceMonitor.formatNumber(s.designCapacityMah, "%.0f mAh"));
        long unplugEnd = insights.unplugWindowEnd(s.capturedAtMillis);
        set("battery_unplug_session", unplugSessionLabel(insights, s.capturedAtMillis));
        set("battery_unplug_usage", usageWindow(insights.lastUnplugTime, unplugEnd,
                insights.drainSinceUnplug));
        set("battery_full_usage", usageWindow(insights.lastFullTime, s.capturedAtMillis,
                insights.drainSinceFull));
        set("battery_24h_usage", insights.drain24Hours < 0
                ? "Collecting samples" : insights.drain24Hours + "% battery used");
        set("battery_drain_rate", Double.isNaN(insights.dischargeRatePercentPerHour)
                ? "Learning from " + insights.sampleCount + " samples"
                : DeviceMonitor.formatNumber(insights.dischargeRatePercentPerHour, "%.2f%% per hour"));

        boolean usageAccess = UsageInsights.hasAccess(this);
        long now = s.capturedAtMillis;
        if (usageAccess && now - lastUsageRefresh > 15_000L) {
            lastUsageRefresh = now;
            cachedScreenUnplug = insights.lastUnplugTime > 0
                    ? UsageInsights.screenTime(this, insights.lastUnplugTime,
                    insights.unplugWindowEnd(now)) : -1L;
            cachedScreenFull = insights.lastFullTime > 0
                    ? UsageInsights.screenTime(this, insights.lastFullTime, now) : -1L;
            cachedScreen24h = UsageInsights.screenTime(this, now - 24L * 60L * 60L * 1000L, now);
            List<UsageInsights.AppUsage> apps = UsageInsights.topApps(
                    this, now - 24L * 60L * 60L * 1000L, now, 5);
            if (apps.isEmpty()) cachedTopApps = "No foreground app activity was returned for this period.";
            else {
                StringBuilder summary = new StringBuilder();
                for (int i = 0; i < apps.size(); i++) {
                    UsageInsights.AppUsage app = apps.get(i);
                    if (i > 0) summary.append('\n');
                    summary.append(i + 1).append(". ").append(app.label).append("  •  ")
                            .append(formatUsageDuration(app.foregroundMillis));
                }
                cachedTopApps = summary.toString();
            }
        }
        set("battery_screen_unplug", usageAccess ? formatUsageDuration(cachedScreenUnplug) : "Grant Usage Access");
        set("battery_screen_full", usageAccess ? formatUsageDuration(cachedScreenFull) : "Grant Usage Access");
        set("battery_screen_24h", usageAccess ? formatUsageDuration(cachedScreen24h) : "Grant Usage Access");
        set("usage_status", usageAccess
                ? "Usage Access granted • data stays on device"
                : "Usage Access is off. Tap below, choose VoltMatrix, and allow access.");
        set("usage_button", usageAccess ? "Usage Access settings" : "Grant Usage Access");
        set("usage_top_apps", usageAccess ? cachedTopApps : "Screen-time and top-app activity are unavailable until access is enabled.");
        set("battery_diag_status", s.batteryStatus + " • " + s.chargeSource);
        set("battery_diag_health", s.batteryHealth);
        set("battery_diag_tech", s.batteryTechnology);
        set("battery_diag_counter", DeviceMonitor.formatNumber(s.chargeCounterMah, "%.0f mAh remaining"));
        set("battery_diag_design", DeviceMonitor.formatNumber(s.designCapacityMah, "%.0f mAh"));
        set("battery_diag_design_source", s.designCapacitySource);
        set("battery_diag_full_capacity", DeviceMonitor.formatNumber(s.estimatedFullCapacityMah, "%.0f mAh"));
        set("battery_diag_full_source", s.fullCapacitySource);
        set("battery_diag_health_source", s.healthEstimateSource);
        set("battery_diag_cycles", s.cycleCount < 0 ? "Not exposed by firmware" : String.valueOf(s.cycleCount));
        set("battery_diag_charge_status", s.chargingStatus < 0
                ? "Not reported" : "System status code " + s.chargingStatus);
        set("battery_diag_thermal", s.thermalStatus);
        set("battery_safety", s.chargeSafety);
        set("battery_safety_detail", s.chargeSafetyDetail);
        colorSafety("battery_safety", s.chargeSafety);
        if (primaryChart != null) primaryChart.addPoint(Math.abs(s.batteryCurrentMa));
        if (secondaryChart != null) secondaryChart.addPoint(s.batteryTemperatureC);
    }

    private void updateSystem(MonitorSnapshot s) {
        set("system_name", s.deviceName);
        set("system_name_source", s.deviceNameSource);
        set("system_model_code", s.brand + " • " + s.model);
        set("system_device_code", s.deviceCode + " • " + s.product);
        set("system_version", "Android " + s.androidVersion + " • API " + s.apiLevel);
        set("system_build", s.buildId);
        set("system_fingerprint", s.buildFingerprint);
        set("system_patch", s.securityPatch);
        set("system_kernel", s.kernel);
        set("system_uptime", formatDuration(s.uptimeMillis));
        set("system_soc", s.soc);
        set("system_abi", s.architecture);
        set("system_cores", s.cpuCores + " logical cores");
        String frequency = DeviceMonitor.formatNumber(s.cpuCurrentMhz, "%.0f MHz current");
        if (!Double.isNaN(s.cpuMaxMhz)) frequency += " • "
                + DeviceMonitor.formatNumber(s.cpuMaxMhz, "%.0f MHz max");
        set("system_freq", frequency);
        set("system_core_frequencies", s.perCoreFrequencySummary);
        set("system_cpu_load", DeviceMonitor.formatNumber(s.cpuLoadPercent, "%.0f%%"));
        set("system_cpu_temperature", DeviceMonitor.formatNumber(s.cpuTemperatureC, "%.1f °C"));
        set("system_cpu_temp_source", s.thermalSensorSource);
        set("system_board", s.board + " • " + s.hardware);
        set("system_bootloader", s.bootloader);
        set("system_gl", "OpenGL ES " + s.openGlEsVersion);
        set("system_vulkan", s.vulkanVersion);
        set("system_features", s.systemFeatureCount + " declared features");
        set("system_ram", DeviceMonitor.formatBytes(s.availableRamBytes) + " free of "
                + DeviceMonitor.formatBytes(s.totalRamBytes));
        set("system_app_ram", DeviceMonitor.formatBytes(s.appPssBytes));
        set("system_storage", DeviceMonitor.formatBytes(s.freeStorageBytes) + " free of "
                + DeviceMonitor.formatBytes(s.totalStorageBytes));
        setProgress("ram_progress", usedPercent(s.totalRamBytes, s.availableRamBytes));
        setProgress("storage_progress", usedPercent(s.totalStorageBytes, s.freeStorageBytes));
        set("system_resolution", s.displayWidthPx + " × " + s.displayHeightPx + " px");
        set("system_density", s.densityDpi + " dpi");
        set("system_refresh", String.format(Locale.US, "%.1f Hz", s.refreshRateHz));
        set("system_wide_color", s.wideColorGamut ? "Supported" : "Not reported");
        set("system_hdr", s.hdrTypeCount <= 0 ? "Not reported" : s.hdrTypeCount + " supported formats");
        set("system_network", s.networkType);
        set("system_validated", s.networkValidated ? "Internet verified" : s.networkConnected
                ? "Connected, not yet verified" : "No internet capability");
        set("system_metered", s.networkMetered ? "Metered" : "Unmetered");
        set("system_bandwidth", formatBandwidth(s.downstreamKbps) + " down • "
                + formatBandwidth(s.upstreamKbps) + " up");
        set("system_thermal", s.thermalStatus);
        TextView thermal = boundValues.get("system_thermal");
        if (thermal != null) thermal.setTextColor(thermalColor(s.thermalStatus));
    }

    private void updateSensors(MonitorSnapshot s) {
        set("sensor_has_accel", available(s.hasAccelerometer));
        set("sensor_has_gyro", available(s.hasGyroscope));
        set("sensor_has_light", available(s.hasLightSensor));
        set("sensor_has_proximity", available(s.hasProximitySensor));
        set("sensor_count", s.sensorCount + " • " + s.sensorSummary);
        updateSensorValues();
    }

    private void updateSensorValues() {
        set("sensor_ax", sensorNumber(accelerometer[0]));
        set("sensor_ay", sensorNumber(accelerometer[1]));
        set("sensor_az", sensorNumber(accelerometer[2]));
        double magnitude = magnitude(accelerometer);
        set("sensor_magnitude", Double.isNaN(magnitude)
                ? "Magnitude unavailable"
                : String.format(Locale.US, "Magnitude  %.2f m/s²", magnitude));
        set("sensor_gx", sensorNumber(gyroscope[0]));
        set("sensor_gy", sensorNumber(gyroscope[1]));
        set("sensor_gz", sensorNumber(gyroscope[2]));
        set("sensor_light", Float.isNaN(ambientLight)
                ? "Not reported" : String.format(Locale.US, "%.1f lux", ambientLight));
        set("sensor_proximity", Float.isNaN(proximity)
                ? "Not reported" : String.format(Locale.US, "%.1f cm", proximity));
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event.sensor.getType() == Sensor.TYPE_ACCELEROMETER) copyValues(event.values, accelerometer);
        else if (event.sensor.getType() == Sensor.TYPE_GYROSCOPE) copyValues(event.values, gyroscope);
        else if (event.sensor.getType() == Sensor.TYPE_LIGHT && event.values.length > 0) {
            ambientLight = event.values[0];
        } else if (event.sensor.getType() == Sensor.TYPE_PROXIMITY && event.values.length > 0) {
            proximity = event.values[0];
        }

        long now = android.os.SystemClock.elapsedRealtime();
        if (currentTab == 4 && now - lastSensorUiUpdate >= 200L) {
            lastSensorUiUpdate = now;
            updateSensorValues();
            double magnitude = magnitude(accelerometer);
            if (sensorChart != null) sensorChart.addPoint(magnitude);
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        // Values continue to update; Android exposes accuracy per event but no action is required.
    }

    private void registerSensor(int type) {
        if (sensorManager == null) return;
        Sensor sensor = sensorManager.getDefaultSensor(type);
        if (sensor != null) sensorManager.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI);
    }

    private void shareReport() {
        if (latest == null) return;
        Intent intent = new Intent(Intent.ACTION_SEND);
        intent.setType("text/plain");
        intent.putExtra(Intent.EXTRA_SUBJECT, "VoltMatrix device report");
        intent.putExtra(Intent.EXTRA_TEXT, latest.toReport());
        startActivity(Intent.createChooser(intent, "Share device report"));
    }

    private void requestStatusWidget() {
        AppWidgetManager manager = AppWidgetManager.getInstance(this);
        ComponentName provider = new ComponentName(this, StatusWidgetProvider.class);
        if (manager.isRequestPinAppWidgetSupported()) {
            boolean requested = manager.requestPinAppWidget(provider, null, null);
            Toast.makeText(this, requested
                    ? "Confirm the widget placement on your launcher"
                    : "The launcher did not accept the widget request", Toast.LENGTH_LONG).show();
        } else {
            Toast.makeText(this,
                    "Long-press the home screen, choose Widgets, then add VoltMatrix Status.",
                    Toast.LENGTH_LONG).show();
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == 1001) {
            boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            Toast.makeText(this, granted
                    ? "Full Camera2 metadata is now available"
                    : "Camera details will remain limited", Toast.LENGTH_SHORT).show();
            if (currentTab == 3) selectTab(3, true);
        }
    }

    private void addPageHeading(String eyebrow, String subtitle) {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.BOTTOM);
        LinearLayout labels = new LinearLayout(this);
        labels.setOrientation(LinearLayout.VERTICAL);
        TextView title = text(eyebrow, 13f, PRIMARY, Typeface.BOLD);
        title.setLetterSpacing(0.12f);
        labels.addView(title);
        TextView copy = text(subtitle, 12f, MUTED, Typeface.NORMAL);
        copy.setPadding(0, dp(5), 0, 0);
        labels.addView(copy);
        row.addView(labels, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        liveTimestamp = text("Updating…", 10f, MUTED, Typeface.NORMAL);
        liveTimestamp.setGravity(Gravity.END);
        row.addView(liveTimestamp);
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        params.setMargins(dp(2), dp(4), dp(2), dp(14));
        page.addView(row, params);
    }

    private void addDisclosureCard() {
        LinearLayout card = card(false);
        card.addView(sectionTitle("Private by design", "No account, cloud, ads, or analytics"));
        TextView detail = text(
                "Readings come from Android system APIs and OEM framework values and remain on your phone. Device-name and battery calculations require no cloud lookup. Share is always manual and uses Android's system chooser.",
                12f, MUTED, Typeface.NORMAL);
        detail.setPadding(0, dp(10), 0, 0);
        detail.setLineSpacing(dp(2), 1.15f);
        card.addView(detail);
        addToPage(card);
    }

    private void addMeasurementLimitCard() {
        LinearLayout card = card(false);
        card.addView(sectionTitle("What Android cannot verify", "A truthful monitor should say when data is unavailable"));
        TextView detail = text(
                "Capacity health is an estimate made from the OEM design value and the fuel-gauge charge counter; Android's Good/Cold/Overheat flag is shown separately. Standard apps still cannot certify a charger, cable, USB-PD/PPS negotiation, or voltage ripple. Missing firmware values stay clearly marked as unavailable.",
                12f, MUTED, Typeface.NORMAL);
        detail.setPadding(0, dp(10), 0, 0);
        detail.setLineSpacing(dp(2), 1.16f);
        card.addView(detail);
        addToPage(card);
    }

    private View metric(String label, String key, String caption, int accent) {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(15), dp(14), dp(15), dp(14));
        card.setBackground(roundRect(SURFACE, 21f, STROKE));
        TextView labelView = text(label.toUpperCase(Locale.US), 10f, MUTED, Typeface.BOLD);
        labelView.setLetterSpacing(0.08f);
        card.addView(labelView);
        TextView value = boundText(key, 21f, accent, Typeface.BOLD);
        value.setTypeface(Typeface.create("sans-serif", Typeface.BOLD));
        value.setPadding(0, dp(7), 0, dp(5));
        card.addView(value);
        card.addView(text(caption, 10f, MUTED, Typeface.NORMAL));
        return card;
    }

    private void addMetricGrid(View left, View right) {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.addView(left, weightedParams());
        row.addView(right, weightedParamsWithLeftMargin());
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        params.setMargins(0, 0, 0, dp(10));
        page.addView(row, params);
    }

    private View sensorValue(String axis, String key, int color) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setPadding(dp(7), dp(12), dp(7), dp(12));
        box.setBackground(roundRect(SURFACE_ALT, 16f, STROKE));
        box.addView(text(axis, 10f, MUTED, Typeface.BOLD));
        TextView value = boundText(key, 17f, color, Typeface.BOLD);
        value.setPadding(0, dp(6), 0, 0);
        box.addView(value);
        return box;
    }

    private View sectionTitle(String title, String subtitle) {
        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.VERTICAL);
        header.addView(text(title, 15f, TEXT, Typeface.BOLD));
        TextView subtitleView = text(subtitle, 11f, MUTED, Typeface.NORMAL);
        subtitleView.setPadding(0, dp(3), 0, 0);
        header.addView(subtitleView);
        return header;
    }

    private View detailRow(String label, String key) {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(0, dp(11), 0, dp(11));
        TextView labelView = text(label, 12f, MUTED, Typeface.NORMAL);
        row.addView(labelView, new LinearLayout.LayoutParams(0,
                ViewGroup.LayoutParams.WRAP_CONTENT, 0.38f));
        TextView value = boundText(key, 12f, TEXT, Typeface.BOLD);
        value.setGravity(Gravity.END);
        value.setTextIsSelectable(true);
        value.setMaxLines(3);
        value.setEllipsize(TextUtils.TruncateAt.END);
        row.addView(value, new LinearLayout.LayoutParams(0,
                ViewGroup.LayoutParams.WRAP_CONTENT, 0.62f));
        return row;
    }

    private View staticDetailRow(String label, String valueText) {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(0, dp(10), 0, dp(10));
        TextView labelView = text(label, 12f, MUTED, Typeface.NORMAL);
        row.addView(labelView, new LinearLayout.LayoutParams(0,
                ViewGroup.LayoutParams.WRAP_CONTENT, .38f));
        TextView value = text(valueText == null || valueText.trim().isEmpty() ? "Not reported" : valueText,
                12f, TEXT, Typeface.BOLD);
        value.setGravity(Gravity.END);
        value.setTextIsSelectable(true);
        value.setMaxLines(6);
        row.addView(value, new LinearLayout.LayoutParams(0,
                ViewGroup.LayoutParams.WRAP_CONTENT, .62f));
        return row;
    }

    private View progress(String key) {
        ProgressBar bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        bar.setMax(100);
        bar.setProgress(0);
        bar.setProgressTintList(ColorStateList.valueOf(PRIMARY));
        bar.setProgressBackgroundTintList(ColorStateList.valueOf(Color.rgb(39, 49, 70)));
        boundProgress.put(key, bar);
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(5));
        params.setMargins(0, 0, 0, dp(4));
        bar.setLayoutParams(params);
        return bar;
    }

    private LinearLayout card(boolean hero) {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(hero ? 17 : 18), dp(hero ? 17 : 18),
                dp(hero ? 17 : 18), dp(hero ? 17 : 18));
        if (hero) {
            GradientDrawable gradient = new GradientDrawable(
                    GradientDrawable.Orientation.TL_BR,
                    new int[]{Color.argb(218, 27, 57, 102), Color.argb(210, 56, 36, 91), SURFACE});
            gradient.setCornerRadius(dp(27));
            gradient.setStroke(dp(1), Color.rgb(54, 74, 111));
            card.setBackground(gradient);
        } else {
            card.setBackground(roundRect(SURFACE, 24f, STROKE));
        }
        return card;
    }

    private void addToPage(View view) {
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        params.setMargins(0, 0, 0, dp(11));
        page.addView(view, params);
    }

    private TextView boundText(String key, float sizeSp, int color, int style) {
        TextView view = text("—", sizeSp, color, style);
        boundValues.put(key, view);
        return view;
    }

    private TextView text(String value, float sizeSp, int color, int style) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextSize(sizeSp);
        view.setTextColor(color);
        view.setTypeface(Typeface.create("sans-serif", style));
        view.setIncludeFontPadding(false);
        return view;
    }

    private TextView actionButton(String glyph, String description) {
        TextView button = text(glyph, 21f, TEXT, Typeface.BOLD);
        button.setGravity(Gravity.CENTER);
        button.setContentDescription(description);
        button.setClickable(true);
        button.setFocusable(true);
        button.setBackground(ripple(Color.rgb(25, 33, 51), 16f, STROKE));
        return button;
    }

    private TextView glassButton(String label) {
        TextView button = text(label, 12f, TEXT, Typeface.BOLD);
        button.setGravity(Gravity.CENTER);
        button.setClickable(true);
        button.setFocusable(true);
        button.setBackground(ripple(Color.argb(190, 31, 44, 72), 16f, STROKE));
        return button;
    }

    private TextView calculatorKey(String label) {
        int color = "=".equals(label) ? GREEN
                : "AC".equals(label) ? RED
                : "÷×−+^%".contains(label) ? PRIMARY
                : "sin cos tan ln log √ π".contains(label) ? PURPLE : TEXT;
        TextView key = text(label, 14f, color, Typeface.BOLD);
        key.setGravity(Gravity.CENTER);
        key.setClickable(true);
        key.setFocusable(true);
        key.setContentDescription("Calculator " + label);
        key.setBackground(ripple(Color.argb(175, 23, 32, 54), 15f, STROKE));
        return key;
    }

    private String calculatorToken(String key) {
        switch (key) {
            case "sin": return "sin(";
            case "cos": return "cos(";
            case "tan": return "tan(";
            case "ln": return "ln(";
            case "log": return "log(";
            case "√": return "sqrt(";
            default: return key;
        }
    }

    private EditText glassEdit(String hint, boolean decimal) {
        EditText edit = new EditText(this);
        edit.setHint(hint);
        edit.setHintTextColor(Color.rgb(112, 126, 153));
        edit.setTextColor(TEXT);
        edit.setTextSize(15f);
        edit.setSingleLine(true);
        edit.setSelectAllOnFocus(false);
        edit.setPadding(dp(16), 0, dp(16), 0);
        edit.setBackground(roundRect(Color.argb(180, 8, 15, 30), 16f, STROKE));
        if (decimal) edit.setInputType(InputType.TYPE_CLASS_NUMBER
                | InputType.TYPE_NUMBER_FLAG_DECIMAL | InputType.TYPE_NUMBER_FLAG_SIGNED);
        return edit;
    }

    private Spinner glassSpinner() {
        Spinner spinner = new Spinner(this, Spinner.MODE_DROPDOWN);
        spinner.setPadding(dp(10), 0, dp(8), 0);
        spinner.setBackground(roundRect(Color.argb(190, 20, 29, 49), 16f, STROKE));
        return spinner;
    }

    private void setSpinnerItems(Spinner spinner, List<String> values) {
        ArrayAdapter<String> adapter = new ArrayAdapter<String>(this,
                android.R.layout.simple_spinner_item, values) {
            @Override public View getView(int position, View convertView, ViewGroup parent) {
                TextView view = (TextView) super.getView(position, convertView, parent);
                view.setTextColor(TEXT);
                view.setTextSize(11f);
                view.setSingleLine(true);
                return view;
            }

            @Override public View getDropDownView(int position, View convertView, ViewGroup parent) {
                TextView view = (TextView) super.getDropDownView(position, convertView, parent);
                view.setTextColor(TEXT);
                view.setTextSize(13f);
                view.setPadding(dp(15), dp(14), dp(15), dp(14));
                view.setBackgroundColor(Color.rgb(20, 28, 47));
                return view;
            }
        };
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spinner.setAdapter(adapter);
    }

    private GradientDrawable roundRect(int color, float radiusDp, int strokeColor) {
        GradientDrawable drawable = new GradientDrawable();
        drawable.setColor(color);
        drawable.setCornerRadius(dp(radiusDp));
        if (strokeColor != Color.TRANSPARENT) drawable.setStroke(dp(1), strokeColor);
        return drawable;
    }

    private RippleDrawable ripple(int color, float radiusDp, int strokeColor) {
        return new RippleDrawable(
                ColorStateList.valueOf(Color.argb(70, 117, 167, 255)),
                roundRect(color, radiusDp, strokeColor), null);
    }

    private LinearLayout.LayoutParams squareActionParams() {
        return new LinearLayout.LayoutParams(dp(42), dp(42));
    }

    private LinearLayout.LayoutParams weightedParams() {
        return new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
    }

    private LinearLayout.LayoutParams weightedParamsWithLeftMargin() {
        LinearLayout.LayoutParams params = weightedParams();
        params.setMargins(dp(10), 0, 0, 0);
        return params;
    }

    private LinearLayout.LayoutParams weightedParamsWithMargins() {
        LinearLayout.LayoutParams params = weightedParams();
        params.setMargins(dp(8), 0, dp(8), 0);
        return params;
    }

    private LinearLayout.LayoutParams weightedParamsWithButtonMargins() {
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(0,
                ViewGroup.LayoutParams.MATCH_PARENT, 1f);
        params.setMargins(dp(3), 0, dp(3), 0);
        return params;
    }

    private void set(String key, String value) {
        TextView view = boundValues.get(key);
        if (view != null) view.setText(value == null || value.trim().isEmpty() ? "Unavailable" : value);
    }

    private void setProgress(String key, int value) {
        ProgressBar progressBar = boundProgress.get(key);
        if (progressBar != null) progressBar.setProgress(Math.max(0, Math.min(100, value)), true);
    }

    private void colorSafety(String key, String value) {
        TextView view = boundValues.get(key);
        if (view == null) return;
        String lower = value.toLowerCase(Locale.US);
        view.setTextColor(lower.contains("high") || lower.contains("warning")
                ? RED : lower.contains("warm") ? AMBER : GREEN);
    }

    private int thermalColor(String value) {
        String lower = value.toLowerCase(Locale.US);
        if (lower.contains("critical") || lower.contains("emergency") || lower.contains("shutdown")) return RED;
        if (lower.contains("moderate") || lower.contains("severe")) return AMBER;
        return GREEN;
    }

    private int usedPercent(long total, long available) {
        if (total <= 0L) return 0;
        return (int) Math.round((total - available) * 100.0 / total);
    }

    private String formatBandwidth(int kbps) {
        if (kbps <= 0) return "unknown";
        return kbps >= 1000
                ? String.format(Locale.US, "%.1f Mbps", kbps / 1000.0)
                : kbps + " Kbps";
    }

    private String formatDuration(long millis) {
        long minutes = Math.max(1L, Math.round(millis / 60000.0));
        if (minutes < 60) return minutes + " min";
        return String.format(Locale.US, "%d h %02d min", minutes / 60, minutes % 60);
    }

    private String formatUsageDuration(long millis) {
        if (millis < 0) return "Not tracked yet";
        long minutes = Math.max(0L, Math.round(millis / 60_000.0));
        if (minutes < 60) return minutes + " min";
        return String.format(Locale.US, "%d h %02d min", minutes / 60, minutes % 60);
    }

    private String usageWindow(long start, long end, int drain) {
        if (start <= 0) return "Tracking begins after this installation";
        String elapsed = formatDuration(Math.max(60_000L, end - start));
        return drain < 0 ? elapsed + " • collecting samples" : elapsed + " • " + drain + "% used";
    }

    private String unplugSessionLabel(BatteryHistoryStore.Insights insights, long now) {
        if (insights.lastUnplugTime <= 0L) return "Waiting for the next unplug event";
        String boundary = new SimpleDateFormat("dd MMM, HH:mm", Locale.getDefault())
                .format(new Date(insights.lastUnplugTime));
        String state = insights.unplugSessionActive ? "Active since " : "Last completed • began ";
        String qualifier = insights.unplugSessionObserved
                ? " • boundary observed by VoltMatrix" : " • exact power event";
        return state + boundary + qualifier;
    }

    private String sensorTypeName(int type) {
        switch (type) {
            case Sensor.TYPE_ACCELEROMETER: return "Accelerometer";
            case Sensor.TYPE_MAGNETIC_FIELD: return "Magnetic field";
            case Sensor.TYPE_GYROSCOPE: return "Gyroscope";
            case Sensor.TYPE_LIGHT: return "Ambient light";
            case Sensor.TYPE_PRESSURE: return "Barometer / pressure";
            case Sensor.TYPE_PROXIMITY: return "Proximity";
            case Sensor.TYPE_GRAVITY: return "Gravity";
            case Sensor.TYPE_LINEAR_ACCELERATION: return "Linear acceleration";
            case Sensor.TYPE_ROTATION_VECTOR: return "Rotation vector";
            case Sensor.TYPE_RELATIVE_HUMIDITY: return "Relative humidity";
            case Sensor.TYPE_AMBIENT_TEMPERATURE: return "Ambient temperature";
            case Sensor.TYPE_STEP_COUNTER: return "Step counter";
            case Sensor.TYPE_HEART_RATE: return "Heart rate";
            default: return "Android sensor type " + type;
        }
    }

    private String sensorReportingMode(int mode) {
        switch (mode) {
            case Sensor.REPORTING_MODE_CONTINUOUS: return "Continuous";
            case Sensor.REPORTING_MODE_ON_CHANGE: return "On change";
            case Sensor.REPORTING_MODE_ONE_SHOT: return "One shot";
            case Sensor.REPORTING_MODE_SPECIAL_TRIGGER: return "Special trigger";
            default: return "Mode " + mode;
        }
    }

    private String available(boolean value) {
        return value ? "Available" : "Not present";
    }

    private String sensorNumber(float value) {
        return Float.isNaN(value) ? "—" : String.format(Locale.US, "%+.2f", value);
    }

    private static void copyValues(float[] source, float[] destination) {
        int count = Math.min(source.length, destination.length);
        System.arraycopy(source, 0, destination, 0, count);
    }

    private static double magnitude(float[] vector) {
        if (Float.isNaN(vector[0]) || Float.isNaN(vector[1]) || Float.isNaN(vector[2])) {
            return Double.NaN;
        }
        return Math.sqrt(vector[0] * vector[0] + vector[1] * vector[1] + vector[2] * vector[2]);
    }

    private int dp(float value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private static final class SimpleTextWatcher implements TextWatcher {
        private final Runnable callback;
        SimpleTextWatcher(Runnable callback) { this.callback = callback; }
        @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
        @Override public void onTextChanged(CharSequence s, int start, int before, int count) { callback.run(); }
        @Override public void afterTextChanged(Editable s) {}
    }
}
