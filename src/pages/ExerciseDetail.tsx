import type { ExerciseLog } from "@/types";
import EditLogDialog from "@/components/log/EditLogDialog";
import { useWeightUnit } from "@/hooks/useWeightUnit";
import { formatValue, fromLbs } from "@/lib/weight";
import AddExerciseModal from "@/components/AddExerciseModal";
import ProgressChart from "@/components/dashboard/ProgressChart";
import ExerciseLogCard from "@/components/ExerciseLogCard";
import Layout from "@/components/Layout";
import AnimatedCounter from "@/components/ui/animated-counter";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import { useAppContext } from "@/context/useAppContext";
import { useToast } from "@/hooks/use-toast";
import "@/styles/index.css";
import type { ChartHoverData } from "@/types";
import {
  getCategoryChartColors,
  getCategoryColors,
  getCategoryKeyByName,
} from "@/utils/categoryColors";
import { calculateProgress, getProgressChartData } from "@/utils/progressUtils";
import { format } from "date-fns";
import { Activity, TrendingUp, Trophy } from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

const ExerciseDetail = () => {
  const {
    exercises,
    categories,
    exerciseLogs,
    addExerciseLog,
    updateExerciseLog,
    deleteExerciseLog,
  } = useAppContext();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  // Get exerciseId from URL parameters
  const exerciseId = searchParams.get("exercise");

  const [editLog, setEditLog] = useState<ExerciseLog | null>(null);
  const unit = useWeightUnit();
  // Everything shown on this page is in the preferred unit
  const displayLogs = useMemo(
    () =>
      exerciseLogs.map((log) => ({
        ...log,
        weight: fromLbs(log.weight, unit),
      })),
    [exerciseLogs, unit],
  );

  // Chart timeframe state - will be set intelligently based on data
  const [timeframeGain, setTimeframeGain] = useState<number | null>(null);
  const [chartHoverData, setChartHoverData] = useState<ChartHoverData | null>(
    null,
  );

  // Add state for AddExerciseModal
  const [isAddExerciseModalOpen, setIsAddExerciseModalOpen] = useState(false);

  // Get the exercise details
  const exercise = useMemo(() => {
    return exercises.find((ex) => ex.id === exerciseId);
  }, [exercises, exerciseId]);

  // Get the category
  const category = useMemo(() => {
    if (!exercise) return null;
    return categories.find((cat) => cat.id === exercise.categoryId);
  }, [categories, exercise]);

  // Get exercise logs for this exercise
  const filteredLogs = useMemo(() => {
    if (!exerciseId) return [];

    return exerciseLogs
      .filter((log) => log.exerciseId === exerciseId)
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      );
  }, [exerciseLogs, exerciseId]);

  // Calculate progress data
  const progress = useMemo(() => {
    if (!exercise) return null;
    return calculateProgress(displayLogs, exercise.id, exercise);
  }, [displayLogs, exercise]);

  // Get chart data with timeframe filtering
  const chartData = useMemo(() => {
    if (!exerciseId) return [];
    // Pass ALL data to ProgressChart and let it handle timeframe filtering internally
    const data = getProgressChartData(displayLogs, exerciseId, "ALL");
    return data;
  }, [displayLogs, exerciseId]);

  // Intelligently determine the best timeframe based on data distribution
  const bestTimeframe = useMemo((): "2W" | "1M" | "ALL" => {
    if (!chartData || chartData.length === 0) return "1M";

    const now = new Date();
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Sort data points by date (newest first)
    const sortedData = [...chartData].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );

    // Count data points in different timeframes
    const pointsIn2W = sortedData.filter(
      (point) => new Date(point.date) >= twoWeeksAgo,
    ).length;
    const pointsIn1M = sortedData.filter(
      (point) => new Date(point.date) >= oneMonthAgo,
    ).length;
    const totalPoints = sortedData.length;

    // Get the most recent data point
    const mostRecentDate = new Date(sortedData[0].date);

    // If the most recent data is more than 1 month old, show ALL to see historical progress
    if (mostRecentDate < oneMonthAgo) {
      return "ALL";
    }

    // If we have good activity in the last 2 weeks (2+ points), and the most recent point is within 2 weeks
    if (pointsIn2W >= 2 && mostRecentDate >= twoWeeksAgo) {
      return "2W";
    }

    // If we have decent activity in the last month (2+ points), show 1M
    if (pointsIn1M >= 2) {
      return "1M";
    }

    // If we have sparse data but some recent activity, show ALL to provide context
    return "ALL";
  }, [chartData]);

  // Initialize currentTimeframe with the intelligently determined best timeframe
  const [currentTimeframe, setCurrentTimeframe] = useState<"2W" | "1M" | "ALL">(
    "1M",
  );
  const [userSelectedTimeframe, setUserSelectedTimeframe] =
    useState<boolean>(false);

  // Update timeframe when bestTimeframe changes, but only if user hasn't manually selected a different one
  useEffect(() => {
    if (!userSelectedTimeframe) {
      setCurrentTimeframe(bestTimeframe);
    }
  }, [bestTimeframe, userSelectedTimeframe]);

  // Reset user selection when exercise changes
  useEffect(() => {
    setUserSelectedTimeframe(false);
  }, [exerciseId]);

  // Get category colors
  const categoryColors = useMemo(() => {
    if (!category) return null;
    const categoryKey = getCategoryKeyByName(category.name);
    return getCategoryColors(categoryKey);
  }, [category]);

  // Handle timeframe changes from chart
  const handleTimeframeChange = (
    timeframe: "2W" | "1M" | "ALL",
    gain: number | null,
  ) => {
    setCurrentTimeframe(timeframe);
    setTimeframeGain(gain);
  };

  // Redirect if no exercise ID or invalid ID
  useEffect(() => {
    if (!exerciseId || (!exercise && exercises.length > 0)) {
      navigate("/");
    }
  }, [exerciseId, exercise, exercises, navigate]);

  // Scroll to top when component mounts or exercise changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [exerciseId]);

  const handleDelete = async (logId) => {
    if (
      window.confirm(
        "Are you sure you want to delete this log? This action cannot be undone.",
      )
    ) {
      try {
        await deleteExerciseLog(logId);
        toast({
          title: "Log deleted",
          description: "Your exercise log has been successfully deleted.",
        });
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to delete log. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  // Get selected category color for subtle background tinting
  const selectedCategoryColor = categoryColors?.primary ?? null;

  if (!exercise) {
    return (
      <Layout title="Loading...">
        <div className="flex justify-center items-center h-64">
          <p>Loading exercise data...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={exercise.name} categoryColor={categoryColors?.primary}>
      {/* Subtle bottom category tinting */}
      {selectedCategoryColor && (
        <div
          className="fixed inset-0 pointer-events-none z-0"
          style={{
            background: `linear-gradient(to top, ${selectedCategoryColor}15 0%, ${selectedCategoryColor}08 25%, ${selectedCategoryColor}03 50%, ${selectedCategoryColor}01 75%, transparent 100%)`,
          }}
        />
      )}

      <div className="relative flex flex-col gap-8 pb-6 z-10">
        {/* Progress Chart Section - Embedded in background */}
        <div className="relative -mx-4 px-4">
          {chartData.length > 0 ? (
            <ProgressChart
              data={chartData}
              exerciseId={exercise.id}
              weightUnit={unit}
              appleStyle={true}
              blendWithBackground={true}
              customColors={
                categoryColors ? [categoryColors.primary] : undefined
              }
              onTimeframeChange={handleTimeframeChange}
              onHoverData={setChartHoverData}
              hideTooltip={true}
              defaultTimeframe="1M"
              timeframe={currentTimeframe}
            />
          ) : (
            <div className="text-center text-muted-foreground py-16">
              <TrendingUp className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-lg font-medium mb-2">No progress data yet</p>
              <p>Log your first weight to start tracking progress!</p>
            </div>
          )}
        </div>

        {/* Current Weight and PR Stats Section */}
        <div className="relative">
          {/* Background blur effect */}
          <div
            className="category-background-glow"
            style={
              {
                "--category-color": categoryColors?.primary || "#10b981",
              } as React.CSSProperties
            }
          />

          {/* Stats container */}
          <div className="apple-card p-6 shadow-lg">
            <div className="grid grid-cols-2 gap-6">
              {/* Current Weight */}
              <div className="text-center">
                <div className="flex items-center justify-center mb-2">
                  <div
                    className="category-stats-indicator"
                    style={
                      {
                        "--category-color":
                          categoryColors?.primary || "#10b981",
                      } as React.CSSProperties
                    }
                  />
                  <p className="text-sm font-medium text-muted-foreground">
                    {chartHoverData
                      ? format(new Date(chartHoverData.date), "MMM d")
                      : "Current"}
                  </p>
                </div>
                <p className="text-3xl font-bold text-foreground">
                  <AnimatedCounter
                    value={
                      chartHoverData
                        ? chartHoverData.data.weight || 0
                        : progress?.currentWeight || 0
                    }
                    formatValue={formatValue}
                    duration={600}
                    className="tabular-nums"
                  />
                </p>
                <p className="text-sm text-muted-foreground">
                  {chartHoverData ? (
                    <>
                      <AnimatedCounter
                        value={chartHoverData.data.weight || 0}
                        formatValue={(val) =>
                          `${formatValue(val)} ${unit}`
                        }
                        duration={400}
                        className="tabular-nums"
                      />
                    </>
                  ) : (
                    unit
                  )}
                </p>
              </div>

              {/* Personal Record */}
              <div className="text-center">
                <div className="flex items-center justify-center mb-2">
                  <Trophy className="w-3 h-3 text-amber-500 mr-2" />
                  <p className="text-sm font-medium text-muted-foreground">
                    Record
                  </p>
                </div>
                <p className="text-3xl font-bold text-foreground">
                  <AnimatedCounter
                    value={progress?.personalRecord || 0}
                    formatValue={formatValue}
                    duration={600}
                    className="tabular-nums"
                  />
                </p>
                <p className="text-sm text-muted-foreground">{unit}</p>
              </div>
            </div>

            {/* Progress indicator */}
            {(timeframeGain !== null ||
              (progress?.percentGainFromStart !== undefined &&
                progress.percentGainFromStart > 0)) && (
              <div className="mt-4 pt-4 border-t border-border/50">
                <div className="flex items-center justify-center gap-2">
                  <TrendingUp className="w-4 h-4 text-teal-500" />
                  <span className="text-sm font-medium text-foreground">
                    {timeframeGain !== null ? (
                      <>
                        {timeframeGain >= 0 ? "+" : ""}
                        <AnimatedCounter
                          value={timeframeGain}
                          formatValue={(val) => {
                            const timeframeLabel =
                              currentTimeframe === "2W"
                                ? "2-week"
                                : currentTimeframe === "1M"
                                  ? "1-month"
                                  : "all-time";
                            return `${val.toFixed(1)}% ${timeframeLabel} progress`;
                          }}
                          duration={500}
                          className="tabular-nums"
                        />
                      </>
                    ) : (
                      <>
                        +
                        <AnimatedCounter
                          value={progress?.percentGainFromStart || 0}
                          formatValue={(val) =>
                            `${val.toFixed(1)}% total progress`
                          }
                          duration={500}
                          className="tabular-nums"
                        />
                      </>
                    )}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Log New Weight Button - Standalone, not in a card */}
        <div className="flex justify-center mt-3 mb-6">
          <Button
            className="category-submit-button rounded-full max-w-md w-full mx-auto"
            style={
              {
                "--category-color": categoryColors?.primary || "#10b981",
                "--category-color-rgb":
                  (categoryColors?.primary || "#10b981")
                    .replace("#", "")
                    .match(/.{2}/g)
                    ?.map((hex) => parseInt(hex, 16))
                    .join(", ") || "16, 185, 129",
              } as React.CSSProperties
            }
            onClick={() => setIsAddExerciseModalOpen(true)}
          >
            Log New Weight
          </Button>
          <AddExerciseModal
            isOpen={isAddExerciseModalOpen}
            onOpenChange={setIsAddExerciseModalOpen}
            preselectedExerciseId={exercise?.id}
            preselectedCategoryId={category?.id}
          />
        </div>

        {/* Recent Logs */}
        <div className="relative">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-foreground">
              Recent History
            </h3>
          </div>

          {filteredLogs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredLogs.slice(0, 6).map((log) => {
                const categoryIndex = categories.findIndex(
                  (cat) => cat.id === category?.id,
                );
                const categoryColor =
                  categoryIndex >= 0
                    ? getCategoryChartColors()[
                        categoryIndex % getCategoryChartColors().length
                      ]
                    : "#10b981";

                return (
                  <ExerciseLogCard
                    key={log.id}
                    log={log}
                    categoryColor={categoryColor}
                    showExerciseName={false}
                    showDate={true}
                    onEdit={setEditLog}
                    onDelete={handleDelete}
                  />
                );
              })}
            </div>
          ) : (
            <div className="apple-card p-12 text-center shadow-sm">
              <Activity className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                No history yet
              </h3>
              <p className="text-muted-foreground">
                Log your first weight to start tracking progress!
              </p>
            </div>
          )}
        </div>

        <EditLogDialog log={editLog} onClose={() => setEditLog(null)} />
      </div>
    </Layout>
  );
};

export default ExerciseDetail;
