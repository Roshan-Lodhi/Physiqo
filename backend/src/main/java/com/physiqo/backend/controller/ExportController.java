package com.physiqo.backend.controller;

import com.physiqo.backend.exception.ApiExceptions.BadRequestException;
import com.physiqo.backend.model.*;
import com.physiqo.backend.repository.*;
import com.physiqo.backend.security.SecurityUtils;
import com.physiqo.backend.util.SimplePdfWriter;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.*;

@RestController
@RequestMapping("/api/export")
public class ExportController {

    private static final Set<String> VALID_CATEGORIES = Set.of(
            "all", "workouts", "meals", "measurements", "prs", "water", "sleep", "weights"
    );

    private final UserAccountRepository userRepository;
    private final WorkoutRepository workoutRepository;
    private final MealRepository mealRepository;
    private final BodyMeasurementRepository measurementRepository;
    private final WaterIntakeRepository waterRepository;
    private final SleepLogRepository sleepRepository;
    private final WeightLogRepository weightRepository;
    private final PersonalRecordRepository prRepository;

    public ExportController(
            UserAccountRepository userRepository,
            WorkoutRepository workoutRepository,
            MealRepository mealRepository,
            BodyMeasurementRepository measurementRepository,
            WaterIntakeRepository waterRepository,
            SleepLogRepository sleepRepository,
            WeightLogRepository weightRepository,
            PersonalRecordRepository prRepository
    ) {
        this.userRepository = userRepository;
        this.workoutRepository = workoutRepository;
        this.mealRepository = mealRepository;
        this.measurementRepository = measurementRepository;
        this.waterRepository = waterRepository;
        this.sleepRepository = sleepRepository;
        this.weightRepository = weightRepository;
        this.prRepository = prRepository;
    }

    @GetMapping("/report")
    public Map<String, Object> getReportData(
            @RequestParam(defaultValue = "all") String category,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate
    ) {
        String userId = SecurityUtils.getCurrentUserId();
        String normCat = validateCategory(category);
        DateRange range = validateDateRange(startDate, endDate);
        return collectUserExportData(userId, normCat, range);
    }

    @GetMapping("/csv")
    public ResponseEntity<byte[]> exportCsv(
            @RequestParam(defaultValue = "all") String category,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate
    ) {
        String userId = SecurityUtils.getCurrentUserId();
        String normCat = validateCategory(category);
        DateRange range = validateDateRange(startDate, endDate);
        Map<String, Object> payload = collectUserExportData(userId, normCat, range);

        StringBuilder csv = new StringBuilder();
        if ("all".equals(normCat)) {
            csv.append("Category,Date,Title,Primary Metric,Secondary Metric,Details\n");
            @SuppressWarnings("unchecked")
            List<Workout> workouts = (List<Workout>) payload.get("workouts");
            for (Workout w : workouts) {
                csv.append(row("workout", w.getDate(), w.getName(),
                        safeNum(w.getDuration()) + " min", safeNum(w.getCaloriesBurned()) + " kcal",
                        nullSafe(w.getWorkoutType()) + " / " + nullSafe(w.getDifficulty())));
            }
            @SuppressWarnings("unchecked")
            List<Meal> meals = (List<Meal>) payload.get("meals");
            for (Meal m : meals) {
                csv.append(row("meal", m.getDate(), m.getName(),
                        safeNum(m.getCalories()) + " kcal",
                        "P:" + safeNum(m.getProtein()) + "g C:" + safeNum(m.getCarbs()) + "g F:" + safeNum(m.getFats()) + "g",
                        nullSafe(m.getMealType())));
            }
            @SuppressWarnings("unchecked")
            List<BodyMeasurement> measurements = (List<BodyMeasurement>) payload.get("measurements");
            for (BodyMeasurement bm : measurements) {
                csv.append(row("measurement", bm.getDate(), "Body Measurement",
                        bm.getWeightKg() != null ? bm.getWeightKg() + " kg" : "-",
                        bm.getWaistCm() != null ? "Waist " + bm.getWaistCm() + " cm" : "-",
                        formatMeasurementSummary(bm)));
            }
            @SuppressWarnings("unchecked")
            List<PersonalRecord> prs = (List<PersonalRecord>) payload.get("prs");
            for (PersonalRecord pr : prs) {
                csv.append(row("pr", pr.getDate(), pr.getExercise(),
                        pr.getMetricType(), pr.getValue() + " " + nullSafe(pr.getUnit()), nullSafe(pr.getSource())));
            }
            @SuppressWarnings("unchecked")
            List<WeightLog> weights = (List<WeightLog>) payload.get("weights");
            for (WeightLog wl : weights) {
                csv.append(row("weight", wl.getDate(), "Weight Log",
                        wl.getWeight() + " kg", "-", nullSafe(wl.getNotes())));
            }
            @SuppressWarnings("unchecked")
            List<WaterIntake> waterLogs = (List<WaterIntake>) payload.get("water");
            for (WaterIntake wi : waterLogs) {
                csv.append(row("water", wi.getDate(), "Hydration",
                        safeNum(wi.getAmountMl()) + " ml", "-", ""));
            }
            @SuppressWarnings("unchecked")
            List<SleepLog> sleeps = (List<SleepLog>) payload.get("sleep");
            for (SleepLog sl : sleeps) {
                csv.append(row("sleep", sl.getDate(), "Sleep",
                        nullSafe(sl.getSleepStart()) + " - " + nullSafe(sl.getSleepEnd()),
                        sl.getQualityRating() != null ? "Quality " + sl.getQualityRating() + "/5" : "-",
                        nullSafe(sl.getNotes())));
            }
        } else if ("workouts".equals(normCat)) {
            csv.append("Date,Workout Name,Type,Duration (min),Calories Burned (kcal),Difficulty,Notes\n");
            @SuppressWarnings("unchecked")
            List<Workout> workouts = (List<Workout>) payload.get("workouts");
            for (Workout w : workouts) {
                csv.append(row(w.getDate(), w.getName(), w.getWorkoutType(),
                        String.valueOf(safeNum(w.getDuration())), String.valueOf(safeNum(w.getCaloriesBurned())),
                        w.getDifficulty(), w.getNotes()));
            }
        } else if ("meals".equals(normCat)) {
            csv.append("Date,Meal Type,Name,Calories,Protein (g),Carbs (g),Fats (g),Notes\n");
            @SuppressWarnings("unchecked")
            List<Meal> meals = (List<Meal>) payload.get("meals");
            for (Meal m : meals) {
                csv.append(row(m.getDate(), m.getMealType(), m.getName(),
                        String.valueOf(safeNum(m.getCalories())), String.valueOf(safeNum(m.getProtein())),
                        String.valueOf(safeNum(m.getCarbs())), String.valueOf(safeNum(m.getFats())), m.getNotes()));
            }
        } else if ("measurements".equals(normCat)) {
            csv.append("Date,Height (cm),Weight (kg),Chest (cm),Waist (cm),Abdomen (cm),Hips (cm),Left Arm (cm),Right Arm (cm),Forearm (cm),Thigh (cm),Calf (cm),Neck (cm),Notes\n");
            @SuppressWarnings("unchecked")
            List<BodyMeasurement> measurements = (List<BodyMeasurement>) payload.get("measurements");
            for (BodyMeasurement bm : measurements) {
                csv.append(row(bm.getDate(), numStr(bm.getHeightCm()), numStr(bm.getWeightKg()),
                        numStr(bm.getChestCm()), numStr(bm.getWaistCm()), numStr(bm.getAbdomenCm()),
                        numStr(bm.getHipsCm()), numStr(bm.getLeftArmCm()), numStr(bm.getRightArmCm()),
                        numStr(bm.getForearmCm()), numStr(bm.getThighCm()), numStr(bm.getCalfCm()),
                        numStr(bm.getNeckCm()), bm.getNotes()));
            }
        } else if ("prs".equals(normCat)) {
            csv.append("Date,Exercise,Metric Type,Value,Unit,Source,Notes\n");
            @SuppressWarnings("unchecked")
            List<PersonalRecord> prs = (List<PersonalRecord>) payload.get("prs");
            for (PersonalRecord pr : prs) {
                csv.append(row(pr.getDate(), pr.getExercise(), pr.getMetricType(),
                        pr.getValue() != null ? String.valueOf(pr.getValue()) : "",
                        pr.getUnit(), pr.getSource(), pr.getNotes()));
            }
        } else if ("weights".equals(normCat)) {
            csv.append("Date,Weight (kg),Notes\n");
            @SuppressWarnings("unchecked")
            List<WeightLog> weights = (List<WeightLog>) payload.get("weights");
            for (WeightLog wl : weights) {
                csv.append(row(wl.getDate(), numStr(wl.getWeight()), wl.getNotes()));
            }
        } else if ("water".equals(normCat)) {
            csv.append("Date,Amount (ml),Logged At\n");
            @SuppressWarnings("unchecked")
            List<WaterIntake> waterLogs = (List<WaterIntake>) payload.get("water");
            for (WaterIntake wi : waterLogs) {
                csv.append(row(wi.getDate(), String.valueOf(safeNum(wi.getAmountMl())),
                        wi.getTimeLogged() != null ? wi.getTimeLogged().toString() : ""));
            }
        } else if ("sleep".equals(normCat)) {
            csv.append("Date,Sleep Start,Sleep End,Quality (1-5),Notes\n");
            @SuppressWarnings("unchecked")
            List<SleepLog> sleeps = (List<SleepLog>) payload.get("sleep");
            for (SleepLog sl : sleeps) {
                csv.append(row(sl.getDate(), sl.getSleepStart(), sl.getSleepEnd(),
                        sl.getQualityRating() != null ? String.valueOf(sl.getQualityRating()) : "", sl.getNotes()));
            }
        }

        byte[] bytes = csv.toString().getBytes(StandardCharsets.UTF_8);
        String filename = "physiqo_" + normCat + "_" + LocalDate.now() + ".csv";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=utf-8"))
                .body(bytes);
    }

    @GetMapping("/pdf")
    public ResponseEntity<byte[]> exportPdf(
            @RequestParam(defaultValue = "all") String category,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate
    ) {
        String userId = SecurityUtils.getCurrentUserId();
        String normCat = validateCategory(category);
        DateRange range = validateDateRange(startDate, endDate);
        Map<String, Object> payload = collectUserExportData(userId, normCat, range);

        SimplePdfWriter pdf = new SimplePdfWriter();
        pdf.addTitle("PHYSIQO Fitness Export Report");
        pdf.addLine("Account: " + payload.get("userEmail") + "   |   Category: " + normCat.toUpperCase());
        pdf.addLine("Range: " + (range.start != null ? range.start : "Beginning")
                + " to " + (range.end != null ? range.end : "Present")
                + "   |   Generated: " + LocalDate.now());

        @SuppressWarnings("unchecked")
        List<Workout> workouts = (List<Workout>) payload.get("workouts");
        if (workouts != null && ("all".equals(normCat) || "workouts".equals(normCat))) {
            pdf.addSection("Workouts (" + workouts.size() + ")");
            if (workouts.isEmpty()) pdf.addLine("No workouts in selected range.");
            for (Workout w : workouts) {
                pdf.addLine(w.getDate() + " | " + nullSafe(w.getName())
                        + " (" + nullSafe(w.getWorkoutType()) + ") - "
                        + safeNum(w.getDuration()) + " min, " + safeNum(w.getCaloriesBurned()) + " kcal");
            }
        }

        @SuppressWarnings("unchecked")
        List<Meal> meals = (List<Meal>) payload.get("meals");
        if (meals != null && ("all".equals(normCat) || "meals".equals(normCat))) {
            pdf.addSection("Meals (" + meals.size() + ")");
            if (meals.isEmpty()) pdf.addLine("No meals in selected range.");
            for (Meal m : meals) {
                pdf.addLine(m.getDate() + " | [" + nullSafe(m.getMealType()) + "] "
                        + nullSafe(m.getName()) + " - " + safeNum(m.getCalories())
                        + " kcal (P:" + safeNum(m.getProtein()) + "g C:" + safeNum(m.getCarbs()) + "g F:" + safeNum(m.getFats()) + "g)");
            }
        }

        @SuppressWarnings("unchecked")
        List<BodyMeasurement> measurements = (List<BodyMeasurement>) payload.get("measurements");
        if (measurements != null && ("all".equals(normCat) || "measurements".equals(normCat))) {
            pdf.addSection("Body Measurements (" + measurements.size() + ")");
            if (measurements.isEmpty()) pdf.addLine("No body measurements in selected range.");
            for (BodyMeasurement bm : measurements) {
                pdf.addLine(bm.getDate() + " | " + formatMeasurementSummary(bm));
            }
        }

        @SuppressWarnings("unchecked")
        List<PersonalRecord> prs = (List<PersonalRecord>) payload.get("prs");
        if (prs != null && ("all".equals(normCat) || "prs".equals(normCat))) {
            pdf.addSection("Personal Records (" + prs.size() + ")");
            if (prs.isEmpty()) pdf.addLine("No personal records in selected range.");
            for (PersonalRecord pr : prs) {
                pdf.addLine(pr.getDate() + " | " + nullSafe(pr.getExercise()) + " [" + nullSafe(pr.getMetricType())
                        + "] - " + (pr.getValue() != null ? pr.getValue() : 0) + " " + nullSafe(pr.getUnit()));
            }
        }

        @SuppressWarnings("unchecked")
        List<WeightLog> weights = (List<WeightLog>) payload.get("weights");
        if (weights != null && ("all".equals(normCat) || "weights".equals(normCat))) {
            pdf.addSection("Weight Logs (" + weights.size() + ")");
            if (weights.isEmpty()) pdf.addLine("No weight entries in selected range.");
            for (WeightLog wl : weights) {
                pdf.addLine(wl.getDate() + " | " + wl.getWeight() + " kg"
                        + (wl.getNotes() != null ? " (" + wl.getNotes() + ")" : ""));
            }
        }

        @SuppressWarnings("unchecked")
        List<WaterIntake> waterLogs = (List<WaterIntake>) payload.get("water");
        if (waterLogs != null && ("all".equals(normCat) || "water".equals(normCat))) {
            pdf.addSection("Hydration Logs (" + waterLogs.size() + ")");
            if (waterLogs.isEmpty()) pdf.addLine("No hydration logs in selected range.");
            for (WaterIntake wi : waterLogs) {
                pdf.addLine(wi.getDate() + " | " + safeNum(wi.getAmountMl()) + " ml");
            }
        }

        @SuppressWarnings("unchecked")
        List<SleepLog> sleeps = (List<SleepLog>) payload.get("sleep");
        if (sleeps != null && ("all".equals(normCat) || "sleep".equals(normCat))) {
            pdf.addSection("Sleep Logs (" + sleeps.size() + ")");
            if (sleeps.isEmpty()) pdf.addLine("No sleep logs in selected range.");
            for (SleepLog sl : sleeps) {
                pdf.addLine(sl.getDate() + " | " + nullSafe(sl.getSleepStart()) + " - " + nullSafe(sl.getSleepEnd())
                        + (sl.getQualityRating() != null ? " (Quality " + sl.getQualityRating() + "/5)" : ""));
            }
        }

        byte[] pdfBytes = pdf.build();
        String filename = "physiqo_" + normCat + "_" + LocalDate.now() + ".pdf";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdfBytes);
    }

    private Map<String, Object> collectUserExportData(String userId, String category, DateRange range) {
        UserAccount user = userRepository.findById(userId).orElse(null);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("userEmail", user != null ? user.getEmail() : "authenticated-user");
        result.put("category", category);
        result.put("startDate", range.start);
        result.put("endDate", range.end);

        boolean all = "all".equals(category);
        result.put("workouts", (all || "workouts".equals(category))
                ? filterByDate(workoutRepository.findByUserIdOrderByDateDescCreatedAtDesc(userId), Workout::getDate, range)
                : List.of());
        result.put("meals", (all || "meals".equals(category))
                ? filterByDate(mealRepository.findByUserIdOrderByDateDescCreatedAtDesc(userId), Meal::getDate, range)
                : List.of());
        result.put("measurements", (all || "measurements".equals(category))
                ? filterByDate(measurementRepository.findByUserIdOrderByDateDescCreatedAtDesc(userId), BodyMeasurement::getDate, range)
                : List.of());
        result.put("prs", (all || "prs".equals(category))
                ? filterByDate(prRepository.findByUserIdOrderByDateDescCreatedAtDesc(userId), PersonalRecord::getDate, range)
                : List.of());
        result.put("weights", (all || "weights".equals(category))
                ? filterByDate(weightRepository.findByUserIdOrderByDateAscCreatedAtAsc(userId), WeightLog::getDate, range)
                : List.of());
        result.put("water", (all || "water".equals(category))
                ? filterByDate(waterRepository.findByUserIdOrderByTimeLoggedDesc(userId), WaterIntake::getDate, range)
                : List.of());
        result.put("sleep", (all || "sleep".equals(category))
                ? filterByDate(sleepRepository.findByUserIdOrderByDateDesc(userId), SleepLog::getDate, range)
                : List.of());
        return result;
    }

    private <T> List<T> filterByDate(List<T> items, java.util.function.Function<T, String> dateGetter, DateRange range) {
        if (range.start == null && range.end == null) return items;
        return items.stream().filter(item -> {
            String d = dateGetter.apply(item);
            if (d == null || d.isBlank()) return false;
            if (range.start != null && d.compareTo(range.start) < 0) return false;
            if (range.end != null && d.compareTo(range.end) > 0) return false;
            return true;
        }).toList();
    }

    private String validateCategory(String category) {
        String norm = category == null ? "all" : category.trim().toLowerCase();
        if (!VALID_CATEGORIES.contains(norm)) {
            throw new BadRequestException("Unsupported export category: " + category);
        }
        return norm;
    }

    private DateRange validateDateRange(String startDate, String endDate) {
        String start = parseOptionalDate(startDate, "startDate");
        String end = parseOptionalDate(endDate, "endDate");
        if (start != null && end != null && start.compareTo(end) > 0) {
            throw new BadRequestException("startDate cannot be after endDate");
        }
        return new DateRange(start, end);
    }

    private String parseOptionalDate(String value, String fieldName) {
        if (value == null || value.isBlank()) return null;
        try {
            return LocalDate.parse(value.trim()).toString();
        } catch (DateTimeParseException ex) {
            throw new BadRequestException("Invalid " + fieldName + " format (expected YYYY-MM-DD)");
        }
    }

    private String formatMeasurementSummary(BodyMeasurement bm) {
        List<String> parts = new ArrayList<>();
        if (bm.getWeightKg() != null) parts.add("Weight: " + bm.getWeightKg() + "kg");
        if (bm.getHeightCm() != null) parts.add("Height: " + bm.getHeightCm() + "cm");
        if (bm.getChestCm() != null) parts.add("Chest: " + bm.getChestCm() + "cm");
        if (bm.getWaistCm() != null) parts.add("Waist: " + bm.getWaistCm() + "cm");
        if (bm.getAbdomenCm() != null) parts.add("Abdomen: " + bm.getAbdomenCm() + "cm");
        if (bm.getHipsCm() != null) parts.add("Hips: " + bm.getHipsCm() + "cm");
        if (bm.getLeftArmCm() != null) parts.add("L.Arm: " + bm.getLeftArmCm() + "cm");
        if (bm.getRightArmCm() != null) parts.add("R.Arm: " + bm.getRightArmCm() + "cm");
        if (bm.getForearmCm() != null) parts.add("Forearm: " + bm.getForearmCm() + "cm");
        if (bm.getThighCm() != null) parts.add("Thigh: " + bm.getThighCm() + "cm");
        if (bm.getCalfCm() != null) parts.add("Calf: " + bm.getCalfCm() + "cm");
        if (bm.getNeckCm() != null) parts.add("Neck: " + bm.getNeckCm() + "cm");
        return parts.isEmpty() ? "-" : String.join(", ", parts);
    }

    private String row(String... cols) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < cols.length; i++) {
            if (i > 0) sb.append(',');
            sb.append(escapeCsv(cols[i]));
        }
        sb.append('\n');
        return sb.toString();
    }

    private String escapeCsv(String value) {
        String s = value == null ? "" : value;
        // Neutralize spreadsheet formula injection characters
        if (!s.isEmpty()) {
            char first = s.charAt(0);
            if (first == '=' || first == '+' || first == '-' || first == '@' || first == '\t' || first == '\r') {
                s = "'" + s;
            }
        }
        boolean needsQuotes = s.contains(",") || s.contains("\"") || s.contains("\n") || s.contains("\r");
        String escaped = s.replace("\"", "\"\"");
        return needsQuotes ? "\"" + escaped + "\"" : escaped;
    }

    private int safeNum(Integer v) { return v != null ? v : 0; }
    private String nullSafe(String s) { return s != null ? s : ""; }
    private String numStr(Double d) { return d != null ? String.valueOf(d) : ""; }

    private record DateRange(String start, String end) {}
}
