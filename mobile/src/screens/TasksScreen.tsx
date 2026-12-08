import type { Session } from "@supabase/supabase-js";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { HeaderControls } from "../components/HeaderControls";
import { usePreferences } from "../context/PreferencesContext";
import {
  autocompleteTodo,
  createTodo,
  deleteTodo,
  fetchTodos,
  formatApiError,
  updateTodo,
  type ApiErrorDetails,
  type Todo,
} from "../lib/api";
import { bilingual, COPY, type LanguageMode } from "../lib/i18n";
import { supabase } from "../lib/supabase";

type FilterMode = "all" | "active" | "completed";

interface TasksScreenProps {
  session: Session;
}

function formatDate(iso: string, lang: LanguageMode): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-AE" : "en-AE", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function TasksScreen({ session }: TasksScreenProps) {
  const { palette, lang, isRTL } = usePreferences();

  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [adding, setAdding] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [busyIds, setBusyIds] = useState<Record<string, boolean>>({});
  const [filter, setFilter] = useState<FilterMode>("all");
  const [errorDetails, setErrorDetails] = useState<ApiErrorDetails | null>(null);

  const rowDir = isRTL ? "row-reverse" : "row";
  const textAlign = isRTL ? "right" : "left";

  const loadTodos = useCallback(
    async (isPullRefresh = false) => {
      if (isPullRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorDetails(null);
      try {
        const items = await fetchTodos(session.access_token);
        setTodos(items);
      } catch (err) {
        setErrorDetails(formatApiError(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [session.access_token]
  );

  useEffect(() => {
    void loadTodos(false);
  }, [loadTodos]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const handleAIAutocomplete = async () => {
    if (aiLoading || adding) return;

    const prompt = newTitle.trim();
    if (!prompt) {
      setErrorDetails({
        method: "AI",
        url: "/api/ai/autocomplete",
        status: null,
        message: COPY.dashboard.aiEmptyPromptError[lang],
      });
      return;
    }

    setAiLoading(true);
    setErrorDetails(null);
    try {
      const result = await autocompleteTodo(session.access_token, prompt, lang);
      if (result.title) {
        setNewTitle(result.title);
      }
      if (result.description) {
        setNewDescription(result.description);
      }
    } catch (err) {
      setErrorDetails(formatApiError(err));
    } finally {
      setAiLoading(false);
    }
  };

  const handleAddTodo = async () => {
    const trimmed = newTitle.trim();
    if (!trimmed || adding) return;

    const trimmedDesc = newDescription.trim();

    setAdding(true);
    setErrorDetails(null);
    try {
      const created = await createTodo(session.access_token, {
        title: trimmed,
        description: trimmedDesc,
      });
      setTodos((prev) => [created, ...prev]);
      setNewTitle("");
      setNewDescription("");
    } catch (err) {
      setErrorDetails(formatApiError(err));
    } finally {
      setAdding(false);
    }
  };

  const handleToggleTodo = async (todo: Todo) => {
    if (busyIds[todo.id]) return;

    const nextComplete = !todo.is_complete;
    setBusyIds((prev) => ({ ...prev, [todo.id]: true }));
    setErrorDetails(null);

    setTodos((prev) =>
      prev.map((item) =>
        item.id === todo.id ? { ...item, is_complete: nextComplete } : item
      )
    );

    try {
      const updated = await updateTodo(session.access_token, todo.id, {
        is_complete: nextComplete,
      });
      setTodos((prev) =>
        prev.map((item) => (item.id === todo.id ? updated : item))
      );
    } catch (err) {
      setTodos((prev) =>
        prev.map((item) =>
          item.id === todo.id
            ? { ...item, is_complete: todo.is_complete }
            : item
        )
      );
      setErrorDetails(formatApiError(err));
    } finally {
      setBusyIds((prev) => {
        const next = { ...prev };
        delete next[todo.id];
        return next;
      });
    }
  };

  const handleDeleteTodo = async (todo: Todo) => {
    if (busyIds[todo.id]) return;

    setBusyIds((prev) => ({ ...prev, [todo.id]: true }));
    setErrorDetails(null);

    const previousTodos = todos;
    setTodos((prev) => prev.filter((item) => item.id !== todo.id));

    try {
      await deleteTodo(session.access_token, todo.id);
    } catch (err) {
      setTodos(previousTodos);
      setErrorDetails(formatApiError(err));
    } finally {
      setBusyIds((prev) => {
        const next = { ...prev };
        delete next[todo.id];
        return next;
      });
    }
  };

  const totalCount = todos.length;
  const completedCount = todos.filter((t) => t.is_complete).length;
  const activeCount = totalCount - completedCount;

  const filteredTodos = useMemo(() => {
    if (filter === "active") return todos.filter((t) => !t.is_complete);
    if (filter === "completed") return todos.filter((t) => t.is_complete);
    return todos;
  }, [todos, filter]);

  const myTasksHeading = bilingual(
    lang,
    COPY.dashboard.myTasks.en,
    COPY.dashboard.myTasks.ar
  );
  const addTaskHeading = bilingual(
    lang,
    COPY.dashboard.addTaskTitle.en,
    COPY.dashboard.addTaskTitle.ar
  );
  const taskListHeading = bilingual(
    lang,
    COPY.dashboard.taskListTitle.en,
    COPY.dashboard.taskListTitle.ar
  );

  const filterTabs: Array<{
    key: FilterMode;
    label: string;
    secondary: string;
  }> = [
    {
      key: "all",
      label: COPY.dashboard.filterAll[lang],
      secondary:
        lang === "en"
          ? COPY.dashboard.filterAll.ar
          : COPY.dashboard.filterAll.en,
    },
    {
      key: "active",
      label: COPY.dashboard.filterActive[lang],
      secondary:
        lang === "en"
          ? COPY.dashboard.filterActive.ar
          : COPY.dashboard.filterActive.en,
    },
    {
      key: "completed",
      label: COPY.dashboard.filterCompleted[lang],
      secondary:
        lang === "en"
          ? COPY.dashboard.filterCompleted.ar
          : COPY.dashboard.filterCompleted.en,
    },
  ];

  const emptyTitle =
    filter === "all"
      ? COPY.dashboard.emptyAllTitle[lang]
      : filter === "active"
        ? COPY.dashboard.emptyActiveTitle[lang]
        : COPY.dashboard.emptyCompletedTitle[lang];

  const emptySecondary =
    lang === "en"
      ? filter === "all"
        ? COPY.dashboard.emptyAllTitle.ar
        : filter === "active"
          ? COPY.dashboard.emptyActiveTitle.ar
          : COPY.dashboard.emptyCompletedTitle.ar
      : filter === "all"
        ? COPY.dashboard.emptyAllTitle.en
        : filter === "active"
          ? COPY.dashboard.emptyActiveTitle.en
          : COPY.dashboard.emptyCompletedTitle.en;

  const listHeader = (
    <View style={styles.listHeaderWrap}>
      {/* My Tasks Bilingual Heading + Stats */}
      <View style={styles.sectionBlock}>
        <View style={[styles.bilingualRow, { flexDirection: rowDir }]}>
          <Text style={[styles.pageTitle, { color: palette.textPrimary }]}>
            {myTasksHeading.primary}
          </Text>
          <Text style={[styles.pageSecondary, { color: palette.textSecondary }]}>
            {myTasksHeading.secondary}
          </Text>
        </View>
        <Text
          style={[
            styles.sectionDesc,
            { color: palette.textSecondary, textAlign },
          ]}
        >
          {COPY.dashboard.myTasksDesc[lang]}
        </Text>

        <View style={[styles.statsRow, { flexDirection: rowDir }]}>
          <View
            style={[
              styles.statChip,
              {
                backgroundColor: palette.card,
                borderColor: palette.border,
              },
            ]}
          >
            <Text style={[styles.statText, { color: palette.textSecondary }]}>
              {COPY.dashboard.total[lang]}:{" "}
              <Text style={{ color: palette.textPrimary, fontWeight: "700" }}>
                {totalCount}
              </Text>
            </Text>
          </View>

          <View
            style={[
              styles.statChip,
              {
                backgroundColor: palette.surfaceMuted,
                borderColor: palette.border,
              },
            ]}
          >
            <Text style={[styles.statText, { color: palette.textPrimary }]}>
              {COPY.dashboard.active[lang]}:{" "}
              <Text style={{ fontWeight: "700" }}>{activeCount}</Text>
            </Text>
          </View>

          <View
            style={[
              styles.statChip,
              {
                backgroundColor: palette.accentSoft,
                borderColor: palette.accentSoftBorder,
              },
            ]}
          >
            <Text style={[styles.statText, { color: palette.accentText }]}>
              {COPY.dashboard.completed[lang]}:{" "}
              <Text style={{ fontWeight: "700" }}>{completedCount}</Text>
            </Text>
          </View>
        </View>
      </View>

      {/* Add Task Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <View style={[styles.bilingualRow, { flexDirection: rowDir }]}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
            {addTaskHeading.primary}
          </Text>
          <Text style={[styles.cardSecondary, { color: palette.textSecondary }]}>
            {addTaskHeading.secondary}
          </Text>
        </View>

        <View style={[styles.addRow, { flexDirection: rowDir }]}>
          <TextInput
            value={newTitle}
            onChangeText={setNewTitle}
            placeholder={COPY.dashboard.taskInputPlaceholder[lang]}
            placeholderTextColor={palette.textMuted}
            editable={!adding && !aiLoading}
            maxLength={280}
            returnKeyType="next"
            style={[
              styles.addInput,
              {
                backgroundColor: palette.inputBackground,
                borderColor: palette.border,
                color: palette.textPrimary,
                textAlign,
              },
            ]}
          />
          <TouchableOpacity
            onPress={() => void handleAIAutocomplete()}
            disabled={adding || aiLoading || newTitle.trim().length === 0}
            activeOpacity={0.8}
            style={[
              styles.aiButton,
              {
                backgroundColor: palette.accentSoft,
                borderColor: palette.accentSoftBorder,
                opacity:
                  adding || aiLoading || newTitle.trim().length === 0 ? 0.5 : 1,
                flexDirection: rowDir,
              },
            ]}
          >
            {aiLoading ? (
              <ActivityIndicator size="small" color={palette.accentText} />
            ) : (
              <Text style={[styles.aiGlyph, { color: palette.accentText }]}>
                ✦
              </Text>
            )}
            <Text
              numberOfLines={1}
              style={[styles.aiBtnText, { color: palette.accentText }]}
            >
              {aiLoading
                ? COPY.dashboard.aiGenerating[lang]
                : COPY.dashboard.aiAutocompleteBtn[lang]}
            </Text>
          </TouchableOpacity>
        </View>

        <TextInput
          value={newDescription}
          onChangeText={setNewDescription}
          placeholder={COPY.dashboard.descriptionPlaceholder[lang]}
          placeholderTextColor={palette.textMuted}
          editable={!adding && !aiLoading}
          multiline
          numberOfLines={2}
          maxLength={1000}
          textAlignVertical="top"
          style={[
            styles.descInput,
            {
              backgroundColor: palette.inputBackground,
              borderColor: palette.border,
              color: palette.textPrimary,
              textAlign,
            },
          ]}
        />

        <TouchableOpacity
          onPress={() => void handleAddTodo()}
          disabled={adding || aiLoading || newTitle.trim().length === 0}
          activeOpacity={0.8}
          style={[
            styles.addButton,
            {
              backgroundColor: palette.accent,
              opacity:
                adding || aiLoading || newTitle.trim().length === 0 ? 0.5 : 1,
              flexDirection: rowDir,
            },
          ]}
        >
          {adding ? (
            <ActivityIndicator size="small" color={palette.accentOnSolid} />
          ) : (
            <Text style={[styles.addPlus, { color: palette.accentOnSolid }]}>
              +
            </Text>
          )}
          <Text style={[styles.addBtnText, { color: palette.accentOnSolid }]}>
            {COPY.dashboard.addTaskBtn[lang]}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Error Banner with Diagnostic URL & Status */}
      {errorDetails && (
        <View
          style={[
            styles.errorBanner,
            {
              backgroundColor: palette.dangerSoft,
              borderColor: palette.dangerBorder,
            },
          ]}
        >
          <View style={[styles.errorTopRow, { flexDirection: rowDir }]}>
            <Text
              style={[styles.errorText, { color: palette.danger, textAlign }]}
            >
              {errorDetails.message}
            </Text>
            <TouchableOpacity
              onPress={() => void loadTodos(false)}
              activeOpacity={0.75}
              style={styles.retryBtn}
            >
              <Text style={[styles.retryText, { color: palette.danger }]}>
                {COPY.dashboard.retry[lang]}
              </Text>
            </TouchableOpacity>
          </View>
          <Text
            selectable
            style={[styles.errorMeta, { color: palette.danger }]}
          >
            {errorDetails.method} {errorDetails.url}
            {errorDetails.status !== null
              ? ` (HTTP ${errorDetails.status})`
              : " (No HTTP response)"}
          </Text>
        </View>
      )}

      {/* Filter Bar Header */}
      <View style={styles.filterHeader}>
        <View style={[styles.bilingualRow, { flexDirection: rowDir }]}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
            {taskListHeading.primary}
          </Text>
          <Text style={[styles.cardSecondary, { color: palette.textSecondary }]}>
            {taskListHeading.secondary}
          </Text>
        </View>

        <View
          style={[
            styles.filterTrack,
            {
              backgroundColor: palette.card,
              borderColor: palette.border,
              flexDirection: rowDir,
            },
          ]}
        >
          {filterTabs.map((tab) => {
            const active = filter === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.8}
                onPress={() => setFilter(tab.key)}
                style={[
                  styles.filterTab,
                  active && { backgroundColor: palette.accent },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.filterTabText,
                    {
                      color: active
                        ? palette.accentOnSolid
                        : palette.textSecondary,
                    },
                  ]}
                >
                  {tab.label}
                  {lang === "en" ? ` · ${tab.secondary}` : ""}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        {
          backgroundColor: palette.background,
          paddingTop:
            Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) : 0,
        },
      ]}
    >
      {/* Top Executive Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: palette.card,
            borderBottomColor: palette.border,
          },
        ]}
      >
        <View style={[styles.headerTopRow, { flexDirection: rowDir }]}>
          <View style={[styles.brandRow, { flexDirection: rowDir }]}>
            <View
              style={[styles.brandIcon, { backgroundColor: palette.accent }]}
            >
              <Text style={styles.brandGlyph}>✓</Text>
            </View>
            <View style={styles.brandTextWrap}>
              <Text
                numberOfLines={1}
                style={[
                  styles.brandName,
                  { color: palette.textPrimary, textAlign },
                ]}
              >
                {COPY.brandShort[lang]}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.brandEmail,
                  { color: palette.textSecondary, textAlign },
                ]}
              >
                {session.user.email}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={handleLogout}
            activeOpacity={0.75}
            accessibilityRole="button"
            style={[
              styles.logoutBtn,
              {
                backgroundColor: palette.surfaceMuted,
                borderColor: palette.border,
              },
            ]}
          >
            <Text style={[styles.logoutText, { color: palette.textPrimary }]}>
              {COPY.dashboard.logout[lang]}
            </Text>
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.headerControlsRow,
            {
              borderTopColor: palette.divider,
              flexDirection: rowDir,
            },
          ]}
        >
          <HeaderControls />
          <Text
            numberOfLines={1}
            style={[styles.headerSubtitle, { color: palette.textMuted }]}
          >
            English & العربية
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <FlatList
          data={filteredTodos}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={listHeader}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadTodos(true)}
              tintColor={palette.accent}
              colors={[palette.accent]}
            />
          }
          ListEmptyComponent={
            loading ? (
              <View
                style={[
                  styles.emptyCard,
                  { backgroundColor: palette.card, borderColor: palette.border },
                ]}
              >
                <ActivityIndicator color={palette.accent} />
                <Text
                  style={[styles.emptyDesc, { color: palette.textSecondary }]}
                >
                  {COPY.dashboard.loadingTasks[lang]}
                </Text>
              </View>
            ) : (
              <View
                style={[
                  styles.emptyCard,
                  { backgroundColor: palette.card, borderColor: palette.border },
                ]}
              >
                <View
                  style={[
                    styles.emptyIconWrap,
                    {
                      backgroundColor: palette.surfaceMuted,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.emptyGlyph,
                      { color: palette.textSecondary },
                    ]}
                  >
                    ☰
                  </Text>
                </View>
                <Text
                  style={[styles.emptyTitle, { color: palette.textPrimary }]}
                >
                  {emptyTitle}
                </Text>
                <Text
                  style={[
                    styles.emptySecondary,
                    { color: palette.textSecondary },
                  ]}
                >
                  {emptySecondary}
                </Text>
                <Text style={[styles.emptyDesc, { color: palette.textMuted }]}>
                  {filter === "all"
                    ? COPY.dashboard.emptyAllDesc[lang]
                    : COPY.dashboard.emptyFilteredDesc[lang]}
                </Text>
              </View>
            )
          }
          renderItem={({ item }) => {
            const isBusy = Boolean(busyIds[item.id]);
            const statusLabel = item.is_complete
              ? COPY.dashboard.statusDone[lang]
              : COPY.dashboard.statusPending[lang];

            return (
              <View
                style={[
                  styles.todoCard,
                  {
                    backgroundColor: palette.card,
                    borderColor: palette.border,
                    flexDirection: rowDir,
                  },
                ]}
              >
                <TouchableOpacity
                  onPress={() => void handleToggleTodo(item)}
                  disabled={isBusy}
                  activeOpacity={0.75}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: item.is_complete }}
                  style={[styles.todoMain, { flexDirection: rowDir }]}
                >
                  <View
                    style={[
                      styles.checkbox,
                      {
                        borderColor: item.is_complete
                          ? palette.accent
                          : palette.border,
                        backgroundColor: item.is_complete
                          ? palette.accent
                          : palette.inputBackground,
                      },
                    ]}
                  >
                    {item.is_complete ? (
                      <Text style={styles.checkGlyph}>✓</Text>
                    ) : null}
                  </View>

                  <View style={styles.todoTextWrap}>
                    <Text
                      style={[
                        styles.todoTitle,
                        {
                          color: item.is_complete
                            ? palette.textMuted
                            : palette.textPrimary,
                          textDecorationLine: item.is_complete
                            ? "line-through"
                            : "none",
                          textAlign,
                        },
                      ]}
                    >
                      {item.title}
                    </Text>

                    {item.description ? (
                      <Text
                        style={[
                          styles.todoDesc,
                          {
                            color: item.is_complete
                              ? palette.textMuted
                              : palette.textSecondary,
                            textAlign,
                          },
                        ]}
                      >
                        {item.description}
                      </Text>
                    ) : null}

                    <View
                      style={[styles.todoMetaRow, { flexDirection: rowDir }]}
                    >
                      {item.created_at ? (
                        <Text
                          style={[
                            styles.todoDate,
                            { color: palette.textMuted },
                          ]}
                        >
                          {formatDate(item.created_at, lang)}
                        </Text>
                      ) : null}

                      <View
                        style={[
                          styles.statusBadge,
                          item.is_complete
                            ? {
                                backgroundColor: palette.accentSoft,
                                borderColor: palette.accentSoftBorder,
                              }
                            : {
                                backgroundColor: palette.surfaceMuted,
                                borderColor: palette.border,
                              },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            {
                              color: item.is_complete
                                ? palette.accentText
                                : palette.textSecondary,
                            },
                          ]}
                        >
                          {statusLabel}
                        </Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => void handleDeleteTodo(item)}
                  disabled={isBusy}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${item.title}`}
                  style={styles.deleteBtn}
                >
                  {isBusy ? (
                    <ActivityIndicator size="small" color={palette.textMuted} />
                  ) : (
                    <Text
                      style={[styles.deleteGlyph, { color: palette.danger }]}
                    >
                      ✕
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            );
          }}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  header: {
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 10,
  },
  headerTopRow: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  brandRow: {
    flex: 1,
    alignItems: "center",
    gap: 10,
  },
  brandIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  brandGlyph: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  brandTextWrap: {
    flex: 1,
  },
  brandName: {
    fontSize: 16,
    fontWeight: "700",
  },
  brandEmail: {
    fontSize: 11,
  },
  logoutBtn: {
    alignItems: "center",
    justifyContent: "center",
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: "600",
  },
  headerControlsRow: {
    borderTopWidth: 1,
    paddingTop: 10,
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: "500",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 32,
    gap: 10,
  },
  listHeaderWrap: {
    gap: 16,
    marginBottom: 4,
  },
  sectionBlock: {
    gap: 6,
  },
  bilingualRow: {
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  pageSecondary: {
    fontSize: 15,
    fontWeight: "600",
  },
  sectionDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  statsRow: {
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  statChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  statText: {
    fontSize: 12,
    fontWeight: "500",
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  cardSecondary: {
    fontSize: 12,
    fontWeight: "500",
  },
  addRow: {
    gap: 8,
    alignItems: "center",
  },
  addInput: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 13,
    fontSize: 14,
  },
  aiButton: {
    height: 44,
    paddingHorizontal: 11,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  aiGlyph: {
    fontSize: 13,
    fontWeight: "700",
  },
  aiBtnText: {
    fontSize: 12,
    fontWeight: "600",
  },
  descInput: {
    minHeight: 62,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 13,
    lineHeight: 18,
  },
  addButton: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  addPlus: {
    fontSize: 17,
    fontWeight: "700",
    lineHeight: 19,
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: "600",
  },
  errorBanner: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 6,
  },
  errorTopRow: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
  },
  errorMeta: {
    fontSize: 11,
    opacity: 0.9,
  },
  retryBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  retryText: {
    fontSize: 12,
    fontWeight: "700",
  },
  filterHeader: {
    gap: 10,
  },
  filterTrack: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: "600",
  },
  emptyCard: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: "center",
    gap: 6,
  },
  emptyIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyGlyph: {
    fontSize: 18,
    fontWeight: "700",
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  emptySecondary: {
    fontSize: 13,
    fontWeight: "500",
  },
  emptyDesc: {
    fontSize: 12,
    textAlign: "center",
    marginTop: 2,
  },
  todoCard: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  todoMain: {
    flex: 1,
    alignItems: "flex-start",
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  checkGlyph: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  todoTextWrap: {
    flex: 1,
    gap: 6,
  },
  todoTitle: {
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
  },
  todoDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  todoMetaRow: {
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  todoDate: {
    fontSize: 11,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: "600",
  },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteGlyph: {
    fontSize: 16,
    fontWeight: "700",
  },
});
