import { defineStore } from "pinia";
import { ref, computed } from "vue";
import type {
  ScreeningAnswer,
  ScreeningEvaluationResult,
  ScreeningQuestion,
  ScreeningTopic,
  ScreeningTopicMeta,
} from "../types/index.js";
import { apiFetch } from "../services/api.ts";

/**
 * Xáo trộn một mảng bằng thuật toán Fisher-Yates shuffle
 * Tạo bản sao mới, không làm biến đổi mảng gốc.
 */
function shuffleArray<T>(array: readonly T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = temp;
  }
  return shuffled;
}

function getOrCreateGuestSessionId(): string {
  try {
    let sessionId = sessionStorage.getItem("smh_guest_session_id");
    if (!sessionId) {
      sessionId = `guest_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      sessionStorage.setItem("smh_guest_session_id", sessionId);
    }
    return sessionId;
  } catch {
    return `guest_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }
}

export const useScreeningStore = defineStore("screening", () => {
  const rawQuestions = ref<ScreeningQuestion[]>([]);
  const shuffledQuestions = ref<ScreeningQuestion[]>([]);
  const topics = ref<ScreeningTopicMeta[]>([]);
  const selectedTopics = ref<ScreeningTopic[]>([]);
  const answers = ref<Record<string, number>>({});
  const currentStep = ref<number>(1); // 1: Topic Select, 2: Questions, 3: Review, 4: Result
  const isSubmitting = ref<boolean>(false);
  const lastResult = ref<ScreeningEvaluationResult | null>(null);
  const lastScreeningId = ref<string | null>(null);
  const guestSessionId = ref<string>(getOrCreateGuestSessionId());

  // Trộn lại thứ tự câu hỏi cho phiên khảo sát mới
  function randomizeQuestions() {
    if (rawQuestions.value.length > 0) {
      shuffledQuestions.value = shuffleArray(rawQuestions.value);
    }
  }

  // Danh sách câu hỏi hiển thị: lấy từ shuffledQuestions và lọc theo chủ đề người dùng chọn
  const activeQuestions = computed(() => {
    const list = shuffledQuestions.value.length > 0 ? shuffledQuestions.value : rawQuestions.value;
    if (selectedTopics.value.length === 0) return list;
    return list.filter((q) => selectedTopics.value.includes(q.topic));
  });

  const progressPercentage = computed(() => {
    if (activeQuestions.value.length === 0) return 0;
    const answeredCount = activeQuestions.value.filter(
      (q) => answers.value[q.id] !== undefined
    ).length;
    return Math.round((answeredCount / activeQuestions.value.length) * 100);
  });

  const isAllAnswered = computed(() => {
    if (activeQuestions.value.length === 0) return false;
    return activeQuestions.value.every((q) => answers.value[q.id] !== undefined);
  });

  async function fetchQuestions() {
    const res = await apiFetch<{
      topics: ScreeningTopicMeta[];
      questions: ScreeningQuestion[];
    }>("/screenings/questions");

    if (res.success && res.data) {
      topics.value = res.data.topics;
      rawQuestions.value = res.data.questions;
      randomizeQuestions();
    }
  }

  function setAnswer(questionId: string, score: number) {
    answers.value = {
      ...answers.value,
      [questionId]: score,
    };
  }

  function toggleTopic(topicId: ScreeningTopic) {
    if (selectedTopics.value.includes(topicId)) {
      selectedTopics.value = selectedTopics.value.filter((t) => t !== topicId);
    } else {
      selectedTopics.value.push(topicId);
    }
  }

  function resetScreening() {
    answers.value = {};
    selectedTopics.value = [];
    currentStep.value = 1;
    lastResult.value = null;
    lastScreeningId.value = null;
    // Đảo lại ngẫu nhiên câu hỏi cho phiên làm khảo sát mới
    randomizeQuestions();
  }

  async function submitScreening() {
    if (isSubmitting.value) return null;
    isSubmitting.value = true;

    const formattedAnswers: ScreeningAnswer[] = activeQuestions.value.map((q) => ({
      questionId: q.id,
      score: answers.value[q.id] ?? 0,
    }));

    try {
      const res = await apiFetch<{
        screeningId: string;
        evaluation: ScreeningEvaluationResult;
      }>("/screenings", {
        method: "POST",
        body: JSON.stringify({
          guestSessionId: guestSessionId.value,
          answers: formattedAnswers,
        }),
      });

      if (res.success && res.data) {
        lastResult.value = res.data.evaluation;
        lastScreeningId.value = res.data.screeningId;
        currentStep.value = 4; // Sang màn hình kết quả
        return res.data;
      }
      return null;
    } finally {
      isSubmitting.value = false;
    }
  }

  return {
    topics,
    questions: rawQuestions,
    shuffledQuestions,
    selectedTopics,
    answers,
    currentStep,
    isSubmitting,
    lastResult,
    lastScreeningId,
    guestSessionId,
    activeQuestions,
    progressPercentage,
    isAllAnswered,
    fetchQuestions,
    randomizeQuestions,
    setAnswer,
    toggleTopic,
    resetScreening,
    submitScreening,
  };
});
