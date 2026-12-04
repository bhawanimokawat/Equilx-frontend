import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
    AlertCircle,
    ArrowLeft,
    ArrowLeftRight,
    ArrowRight,
    BookOpen,
    Check,
    CheckCircle2,
    Clock3,
    FileText,
    Flag,
    Headphones,
    ListChecks,
    LogOut,
    Maximize2,
    Menu,
    Mic,
    PenLine,
    RotateCcw,
    Send,
    Square,
    Upload,
    Volume2,
    X,
} from "lucide-react";

import attemptService from "../../services/student/attemptService";

// Adjust this path to wherever you saved ResultPageModal.jsx
import ResultPageModal from "../student/ResultPageModal";

// ------------------------------------------------------------------
// CONFIG
// ------------------------------------------------------------------

const BRAND = "#EB455F";
const BRAND_HOVER = "#D63A53";

// Where the buttons on the "Test submitted" screen take the student.
// Change these to match your routes.
const RESTART_PATH_MOCK = "/mock-tests";
const RESTART_PATH_PRACTICE = "/practice";
const CANCEL_PATH = "/student/progress";

const sections = [
    { id: "LISTENING", label: "Listening", icon: Headphones },
    { id: "READING", label: "Reading", icon: BookOpen },
    { id: "WRITING", label: "Writing", icon: PenLine },
    { id: "SPEAKING", label: "Speaking", icon: Mic },
];

const TEXT_SCALES = [0.85, 1, 1.15, 1.3, 1.5];

const CHOICE_TYPES = [
    "MULTIPLE_CHOICE",
    "TRUE_FALSE_NOT_GIVEN",
    "YES_NO_NOT_GIVEN",
    "MATCHING_HEADINGS",
];

const COMPLETION_TYPES = [
    "SENTENCE_COMPLETION",
    "SUMMARY_COMPLETION",
    "NOTE_COMPLETION",
    "FORM_COMPLETION",
    "TABLE_COMPLETION",
    "FLOW_CHART_COMPLETION",
    "GAP_FILL",
    "SHORT_ANSWER",
];

const WRITING_TYPES = ["ESSAY", "LETTER", "REPORT"];

const cardClass =
    "rounded-2xl border border-[var(--border-color)] bg-[var(--card-bg)]";

const mutedText = "text-[var(--text-muted)]";

const buttonBase =
    "inline-flex items-center justify-center gap-2 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EB455F] disabled:cursor-not-allowed disabled:opacity-50";

const inputClass =
    "h-10 rounded border border-[#9CA3AF] bg-[var(--input-bg)] px-3 outline-none focus:border-[#EB455F] focus:ring-1 focus:ring-[#EB455F] disabled:opacity-60";

// ------------------------------------------------------------------
// HELPERS
// ------------------------------------------------------------------

function getQuestionText(content = {}) {
    if (typeof content === "string") return content;

    return (
        content.question ||
        content.questionText ||
        content.prompt ||
        content.text ||
        content.statement ||
        content.title ||
        "Answer the following question."
    );
}

function getQuestionInstruction(content = {}) {
    if (typeof content === "string") return "";

    return (
        content.instruction ||
        content.instructions ||
        content.wordLimit ||
        content.answerInstruction ||
        ""
    );
}

function getQuestionOptions(content = {}) {
    if (typeof content === "string") return [];

    const options = content.options || content.choices || content.answers;

    if (!Array.isArray(options)) return [];

    return options.map((option, index) => {
        if (typeof option === "string") {
            return { label: option, value: option };
        }

        return {
            label:
                option.text ||
                option.label ||
                option.value ||
                `Option ${index + 1}`,
            value:
                option.value ??
                option.id ??
                option.text ??
                option.label ??
                String(index),
        };
    });
}

function normalizeQuestions(response) {
    let data = response;

    for (let i = 0; i < 6; i++) {
        if (Array.isArray(data)) break;

        if (Array.isArray(data?.questions)) {
            data = data.questions;
            break;
        }

        if (Array.isArray(data?.items)) {
            data = data.items;
            break;
        }

        if (data?.data !== undefined) {
            data = data.data;
            continue;
        }

        break;
    }

    if (!Array.isArray(data)) {
        console.error("Unexpected questions response:", response);
        return [];
    }

    return data.map((question) => ({
        ...question,
        content:
            question.content && typeof question.content === "object"
                ? question.content
                : { question: question.content || "" },
    }));
}

function unwrapResponse(response) {
    let data = response;

    for (let i = 0; i < 5; i++) {
        if (!data || typeof data !== "object") break;

        if (data.attempt) {
            data = data.attempt;
            continue;
        }

        if (data.data !== undefined) {
            data = data.data;
            continue;
        }

        break;
    }

    return data;
}

// Converts a saved answer from the server into the value the inputs use.
// (This function was missing in the previous file but was being called.)
function getInitialAnswer(answer) {
    if (answer === undefined || answer === null) return "";

    if (
        typeof answer === "object" &&
        !Array.isArray(answer) &&
        "value" in answer &&
        Object.keys(answer).length === 1
    ) {
        return answer.value ?? "";
    }

    return answer;
}

function getSectionFromQuestion(question) {
    return question?.testPart?.testModule?.section || "LISTENING";
}

function getPartKey(question) {
    const partId =
        question?.testPart?.id ?? question?.testPartId ?? "main";

    return `${getSectionFromQuestion(question)}::${partId}`;
}

function getQuestionPartNumber(question) {
    const part = question?.testPart;

    const number = Number(
        part?.partNumber ??
        part?.partIndex ??
        part?.position ??
        part?.order
    );

    return Number.isInteger(number) && number >= 1 && number <= 3
        ? number
        : null;
}

function getQuestionNumber(question, index = 0) {
    const number = Number(question?.questionNumber);

    return Number.isInteger(number) && number > 0
        ? number
        : index + 1;
}

function getWritingTaskNumber(questionType) {
    if (["REPORT", "LETTER"].includes(questionType)) return 1;
    if (questionType === "ESSAY") return 2;
    return null;
}

function isAnswered(answer) {
    if (Array.isArray(answer)) return answer.length > 0;

    if (answer && typeof answer === "object") {
        return Object.values(answer).some(
            (value) =>
                value !== "" &&
                value !== null &&
                value !== undefined
        );
    }

    return answer !== undefined && answer !== null && answer !== "";
}

function formatTime(seconds) {
    const safeSeconds = Math.max(0, Math.floor(seconds || 0));

    const hours = Math.floor(safeSeconds / 3600);
    const minutes = Math.floor((safeSeconds % 3600) / 60);
    const remaining = safeSeconds % 60;

    return [hours, minutes, remaining]
        .map((value) => String(value).padStart(2, "0"))
        .join(":");
}

function getErrorMessage(error, fallback) {
    return error?.response?.data?.message || error?.message || fallback;
}

function countWords(value) {
    if (typeof value !== "string") return 0;
    const trimmed = value.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
}

const BLANK_PATTERN = /_{2,}|\[\s*\]|\[blank\]/i;

// Splits "... spend so much ____ collecting fuel" around the gap.
function splitAtBlank(text) {
    if (typeof text !== "string") return null;

    const match = text.match(BLANK_PATTERN);
    if (!match) return null;

    return [
        text.slice(0, match.index),
        text.slice(match.index + match[0].length),
    ];
}

const SUMMARY_TEXT = {
    LISTENING: "Listen and answer questions",
    READING: "Read the text and answer questions",
    WRITING: "Complete the writing task",
    SPEAKING: "Record your spoken response",
};

// ------------------------------------------------------------------
// PAGE
// ------------------------------------------------------------------

export default function ExamPage() {
    const { attemptId } = useParams();
    const location = useLocation();
    const navigate = useNavigate();

    const isPractice = location.pathname.startsWith("/practice/attempt/");
    const restartPath = isPractice ? RESTART_PATH_PRACTICE : RESTART_PATH_MOCK;

    const [attempt, setAttempt] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState({});

    const [activePartKey, setActivePartKey] = useState("");
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [scrollTarget, setScrollTarget] = useState("");

    const [flagged, setFlagged] = useState([]);

    const [showSubmitModal, setShowSubmitModal] = useState(false);
    const [showPalette, setShowPalette] = useState(false);
    const [showMenu, setShowMenu] = useState(false);

    // Result modal + "test finished" screen
    const [showResult, setShowResult] = useState(false);
    const [finished, setFinished] = useState(false);

    // Layout controls
    const [textStep, setTextStep] = useState(1);
    const [split, setSplit] = useState(50);
    const [dragging, setDragging] = useState(false);

    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    const [savingQuestion, setSavingQuestion] = useState("");
    const [saveError, setSaveError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const [timeRemaining, setTimeRemaining] = useState(null);

    // Speaking recording state.
    const [recordingConsent, setRecordingConsent] = useState(false);
    const [recordingActive, setRecordingActive] = useState(false);
    const [recordingUploading, setRecordingUploading] = useState(false);
    const [recordingCompleted, setRecordingCompleted] = useState(false);
    const [recordingError, setRecordingError] = useState("");
    const [recordingSeconds, setRecordingSeconds] = useState(0);
    const [transcriptionJob, setTranscriptionJob] = useState(null);
    const [recordingBlob, setRecordingBlob] = useState(null);
    const [recordingAudioUrl, setRecordingAudioUrl] = useState("");

    // Listening audio
    const [listeningAudioUrl, setListeningAudioUrl] = useState("");
    const [audioLoading, setAudioLoading] = useState(false);
    const [audioError, setAudioError] = useState("");

    const mediaRecorderRef = useRef(null);
    const mediaStreamRef = useRef(null);
    const recordingChunksRef = useRef([]);
    const recordingStartedAtRef = useRef(null);
    const recordingSubmissionRef = useRef({});
    const recordingStatusRef = useRef({});
    const recordingPartRef = useRef(null);
    const recordingDurationRef = useRef(0);

    // Serialized answer requests, separately for every question.
    const saveQueuesRef = useRef(new Map());
    const latestAnswersRef = useRef({});
    const pendingAnswersRef = useRef(new Map());

    const submittedRef = useRef(false);
    const submittingRef = useRef(false);
    const autoSubmitStartedRef = useRef(false);
    const mountedRef = useRef(true);

    const splitContainerRef = useRef(null);
    const leftScrollRef = useRef(null);
    const rightScrollRef = useRef(null);
    const writingSubmittedTasksRef = useRef(new Set());

    const audioRef = useRef(null);

    const totalQuestions = questions.length;
    const fontScale = TEXT_SCALES[textStep];

    // ----------------------------------------------------------------
    // Derived structure: parts -> question groups
    // ----------------------------------------------------------------

    const allParts = useMemo(() => {
        const map = new Map();

        questions.forEach((question, index) => {
            const key = getPartKey(question);

            if (!map.has(key)) {
                map.set(key, {
                    key,
                    section: getSectionFromQuestion(question),
                    part: question.testPart || null,
                    items: [],
                });
            }

            map.get(key).items.push({ question, index });
        });

        const counters = {};

        return Array.from(map.values()).map((part) => {
            counters[part.section] = (counters[part.section] || 0) + 1;

            const passage = part.items
                .map((item) => item.question.questionGroup?.passage)
                .find(Boolean);

            return { ...part, number: counters[part.section], passage };
        });
    }, [questions]);

    const activePart =
        allParts.find((part) => part.key === activePartKey) ||
        allParts[0] ||
        null;

    const activeSection = activePart?.section || "LISTENING";
    const activePartIndex = activePart
        ? allParts.findIndex((part) => part.key === activePart.key)
        : 0;

    const sectionParts = allParts.filter(
        (part) => part.section === activeSection
    );

    const sectionsPresent = sections.filter((section) =>
        allParts.some((part) => part.section === section.id)
    );

    const blocks = useMemo(() => {
        if (!activePart) return [];

        const result = [];

        activePart.items.forEach((item) => {
            const group = item.question.questionGroup || null;
            const groupKey =
                group?.id ?? item.question.questionGroupId ?? "default";

            const last = result[result.length - 1];

            if (last && last.key === groupKey) {
                last.items.push(item);
            } else {
                result.push({ key: groupKey, group, items: [item] });
            }
        });

        return result;
    }, [activePart]);

    const hasPassage = Boolean(activePart?.passage);

    const currentPart = activePart?.part || null;
    const currentPartNumber = getQuestionPartNumber(
        activePart?.items?.[0]?.question
    );

    const isListening = activeSection === "LISTENING";
    const isSpeaking = activeSection === "SPEAKING";

    const firstItem = activePart?.items?.[0];
    const lastItem = activePart?.items?.[activePart.items.length - 1];

    const rangeFrom = firstItem
        ? getQuestionNumber(firstItem.question, firstItem.index)
        : "";
    const rangeTo = lastItem
        ? getQuestionNumber(lastItem.question, lastItem.index)
        : "";

    const answeredCount = useMemo(
        () =>
            questions.filter((question) =>
                isAnswered(answers[question.id])
            ).length,
        [questions, answers]
    );

    const flaggedCount = flagged.length;

    const progress =
        totalQuestions > 0
            ? Math.round((answeredCount / totalQuestions) * 100)
            : 0;

    const title =
        attempt?.testVersion?.test?.title ||
        (isPractice ? "IELTS Practice Test" : "IELTS Mock Test");

    const stopMediaStream = useCallback(() => {
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach((track) => {
                track.stop();
            });

            mediaStreamRef.current = null;
        }
    }, []);

    // ----------------------------------------------------------------
    // Load exam
    // ----------------------------------------------------------------

    const loadExam = useCallback(async () => {
        if (!attemptId) {
            setLoadError("Attempt ID is missing.");
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setLoadError("");

            const [attemptResponse, questionResponse, answerResponse] =
                await Promise.all([
                    attemptService.getAttempt(attemptId),
                    attemptService.getQuestions(attemptId),
                    attemptService.getAnswers(attemptId).catch(() => null),
                ]);

            const attemptData = unwrapResponse(attemptResponse);

            if (!attemptData?.id) {
                throw new Error("Attempt details could not be loaded.");
            }

            const loadedQuestions = normalizeQuestions(questionResponse);

            // Restore existing Speaking submissions and recording status.
            const hasSpeakingQuestions = loadedQuestions.some(
                (question) => getSectionFromQuestion(question) === "SPEAKING"
            );

            if (hasSpeakingQuestions) {
                const speakingResponse =
                    await attemptService.getSpeakingSubmissions(attemptId);

                const speakingData = unwrapResponse(speakingResponse);

                const speakingSubmissions = Array.isArray(speakingData)
                    ? speakingData
                    : speakingData?.items || [];

                recordingSubmissionRef.current = {};
                recordingStatusRef.current = {};

                speakingSubmissions.forEach((submission) => {
                    if (submission?.id && submission?.partNumber) {
                        recordingSubmissionRef.current[submission.partNumber] =
                            submission.id;

                        recordingStatusRef.current[submission.partNumber] = {
                            hasRecording: Boolean(
                                submission.recordings?.some(
                                    (recording) => recording?.id
                                )
                            ),
                            consentStatus: submission.consentStatus,
                        };
                    }
                });
            }

            const answerData = answerResponse
                ? unwrapResponse(answerResponse)
                : null;

            const answerItems =
                answerData?.answers || attemptData.answers || [];

            const restoredAnswers = {};

            if (Array.isArray(answerItems)) {
                answerItems.forEach((item) => {
                    if (item?.questionId) {
                        restoredAnswers[item.questionId] = getInitialAnswer(
                            item.answer
                        );
                    }
                });
            }

            latestAnswersRef.current = restoredAnswers;

            setAttempt(attemptData);
            setQuestions(loadedQuestions);
            setAnswers(restoredAnswers);

            const isAlreadySubmitted = [
                "SUBMITTED",
                "AUTO_SUBMITTED",
            ].includes(attemptData.status);

            submittedRef.current = isAlreadySubmitted;
            setSubmitted(isAlreadySubmitted);

            if (loadedQuestions.length > 0) {
                setCurrentQuestion(0);
                setActivePartKey(getPartKey(loadedQuestions[0]));
            }

            autoSubmitStartedRef.current = false;

            if (attemptData.deadlineAt) {
                const remaining = Math.floor(
                    (new Date(attemptData.deadlineAt).getTime() - Date.now()) /
                    1000
                );

                setTimeRemaining(Math.max(remaining, 0));
            } else {
                setTimeRemaining(null);
            }
        } catch (error) {
            console.error("Exam loading error:", error);

            setLoadError(getErrorMessage(error, "Unable to load exam."));
        } finally {
            setLoading(false);
        }
    }, [attemptId]);

    useEffect(() => {
        mountedRef.current = true;

        loadExam();

        return () => {
            mountedRef.current = false;

            if (mediaRecorderRef.current?.state === "recording") {
                mediaRecorderRef.current.ondataavailable = null;
                mediaRecorderRef.current.onstop = null;

                try {
                    mediaRecorderRef.current.stop();
                } catch {
                    // Recorder may already be stopped.
                }
            }

            stopMediaStream();
        };
    }, [loadExam, stopMediaStream]);

    // Listening audio loader
    useEffect(() => {
        const partId = currentPart?.id;

        if (!isListening || !attemptId || !partId) {
            setListeningAudioUrl("");
            setAudioError("");
            setAudioLoading(false);
            return;
        }

        let cancelled = false;
        let objectUrl = "";

        const controller = new AbortController();

        const loadAudio = async () => {
            setAudioLoading(true);
            setAudioError("");
            setListeningAudioUrl("");

            try {
                const response = await attemptService.getListeningAudio(
                    attemptId,
                    partId,
                    { signal: controller.signal }
                );

                const audioBlob = response.data;

                objectUrl = URL.createObjectURL(audioBlob);

                if (!cancelled) {
                    setListeningAudioUrl(objectUrl);
                }
            } catch (error) {
                if (!cancelled && error.name !== "CanceledError") {
                    setAudioError(
                        "Unable to load listening audio. Please try again."
                    );
                }
            } finally {
                if (!cancelled) {
                    setAudioLoading(false);
                }
            }
        };

        loadAudio();

        return () => {
            cancelled = true;
            controller.abort();

            if (objectUrl) {
                URL.revokeObjectURL(objectUrl);
            }
        };
    }, [isListening, attemptId, currentPart?.id]);

    // ----------------------------------------------------------------
    // Saving answers
    // ----------------------------------------------------------------

    const saveAnswer = useCallback(
        async (questionId, value) => {
            if (!attemptId || !questionId || submittedRef.current) {
                return;
            }

            const previousRequest =
                saveQueuesRef.current.get(questionId) || Promise.resolve();

            const request = previousRequest
                .catch(() => undefined)
                .then(async () => {
                    if (submittedRef.current) return;

                    await attemptService.saveAnswer(
                        attemptId,
                        questionId,
                        value
                    );

                    pendingAnswersRef.current.delete(questionId);
                });

            saveQueuesRef.current.set(questionId, request);

            if (mountedRef.current) {
                setSavingQuestion(questionId);
                setSaveError("");
            }

            try {
                await request;
            } catch (error) {
                pendingAnswersRef.current.set(questionId, value);

                if (mountedRef.current) {
                    setSaveError(
                        getErrorMessage(
                            error,
                            "Answer could not be saved. Please retry."
                        )
                    );
                }

                throw error;
            } finally {
                if (saveQueuesRef.current.get(questionId) === request) {
                    saveQueuesRef.current.delete(questionId);
                }

                if (mountedRef.current) {
                    setSavingQuestion((previous) =>
                        previous === questionId ? "" : previous
                    );
                }
            }
        },
        [attemptId]
    );

    const selectAnswer = useCallback(
        (questionId, value) => {
            if (submittedRef.current) return;

            latestAnswersRef.current = {
                ...latestAnswersRef.current,
                [questionId]: value,
            };

            pendingAnswersRef.current.set(questionId, value);

            setAnswers((previous) => ({
                ...previous,
                [questionId]: value,
            }));

            saveAnswer(questionId, value).catch(() => undefined);
        },
        [saveAnswer]
    );

    const flushPendingAnswers = useCallback(async () => {
        const pending = Array.from(pendingAnswersRef.current.entries());

        if (pending.length === 0) return;

        const results = await Promise.allSettled(
            pending.map(([questionId, value]) => saveAnswer(questionId, value))
        );

        const failed = results.filter((result) => result.status === "rejected");

        if (failed.length > 0 || pendingAnswersRef.current.size > 0) {
            throw new Error(
                "Some answers could not be saved. Please retry before submitting."
            );
        }
    }, [saveAnswer]);

    // ----------------------------------------------------------------
    // Navigation
    // ----------------------------------------------------------------

    const goToQuestion = useCallback(
        (index) => {
            const question = questions[index];
            if (!question) return;

            setCurrentQuestion(index);
            setActivePartKey(getPartKey(question));
            setShowPalette(false);
            setScrollTarget(question.id);
        },
        [questions]
    );

    const goToPart = useCallback(
        (key) => {
            const part = allParts.find((item) => item.key === key);
            if (!part) return;

            setActivePartKey(key);
            setCurrentQuestion(part.items[0].index);
            setShowMenu(false);
        },
        [allParts]
    );

    const changeSection = useCallback(
        (section) => {
            const part = allParts.find((item) => item.section === section);
            if (part) goToPart(part.key);
        },
        [allParts, goToPart]
    );

    const previousPart = () => {
        if (activePartIndex > 0) goToPart(allParts[activePartIndex - 1].key);
    };

    const nextPart = () => {
        if (activePartIndex < allParts.length - 1) {
            goToPart(allParts[activePartIndex + 1].key);
        }
    };

    // Reset scroll positions when the part changes.
    useEffect(() => {
        if (leftScrollRef.current) leftScrollRef.current.scrollTop = 0;
        if (rightScrollRef.current) rightScrollRef.current.scrollTop = 0;
    }, [activePartKey]);

    // Scroll to a question picked from the palette.
    useEffect(() => {
        if (!scrollTarget) return;

        const element = document.getElementById(`q-${scrollTarget}`);

        if (element) {
            element.scrollIntoView({ behavior: "smooth", block: "center" });
        }

        setScrollTarget("");
    }, [scrollTarget, activePartKey]);

    const toggleFlag = (questionId) => {
        if (!questionId) return;

        setFlagged((previous) =>
            previous.includes(questionId)
                ? previous.filter((item) => item !== questionId)
                : [...previous, questionId]
        );
    };

    const getQuestionStatus = (index) => {
        const question = questions[index];

        if (!question) return "unanswered";
        if (index === currentQuestion) return "current";
        if (flagged.includes(question.id)) return "flagged";

        return isAnswered(answers[question.id]) ? "answered" : "unanswered";
    };

    // ----------------------------------------------------------------
    // Resizable divider
    // ----------------------------------------------------------------

    useEffect(() => {
        if (!dragging) return undefined;

        const onMove = (event) => {
            const rect = splitContainerRef.current?.getBoundingClientRect();
            if (!rect || rect.width === 0) return;

            const percent = ((event.clientX - rect.left) / rect.width) * 100;
            setSplit(Math.min(75, Math.max(25, percent)));
        };

        const onUp = () => setDragging(false);

        const previousSelect = document.body.style.userSelect;
        document.body.style.userSelect = "none";

        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);

        return () => {
            document.body.style.userSelect = previousSelect;
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
        };
    }, [dragging]);

    // ----------------------------------------------------------------
    // Submit
    // ----------------------------------------------------------------

    const handleSubmit = useCallback(
        async () => {
            if (!attemptId || submittingRef.current || submittedRef.current) {
                return;
            }

            try {
                submittingRef.current = true;
                setSubmitting(true);
                setSaveError("");

                // 1. Save all pending answers first.
                await flushPendingAnswers();

                // 2. Collect Writing questions by IELTS task number.
                const writingQuestions = questions.filter(
                    (question) =>
                        getSectionFromQuestion(question) === "WRITING" &&
                        getWritingTaskNumber(question.questionType)
                );

                const writingTasks = new Map();

                writingQuestions.forEach((question) => {
                    const taskNumber = getWritingTaskNumber(
                        question.questionType
                    );

                    if (!writingTasks.has(taskNumber)) {
                        writingTasks.set(taskNumber, []);
                    }

                    writingTasks.get(taskNumber).push(question);
                });

                // 3. Submit each non-empty Writing task.
                for (const [taskNumber, taskQuestions] of writingTasks) {
                    if (writingSubmittedTasksRef.current.has(taskNumber)) {
                        continue;
                    }

                    if (taskQuestions.length > 1) {
                        throw new Error(
                            `Multiple questions found for Writing Task ${taskNumber}. Please contact support.`
                        );
                    }

                    const question = taskQuestions[0];
                    const responseText = String(
                        answers[question.id] ?? ""
                    ).trim();

                    // Empty tasks are not submitted.
                    if (!responseText) continue;

                    const writingResponse = await attemptService.submitWriting(
                        attemptId,
                        { taskNumber, responseText }
                    );

                    if (!writingResponse?.success) {
                        throw new Error(
                            writingResponse?.message ||
                            `Unable to submit Writing Task ${taskNumber}.`
                        );
                    }

                    writingSubmittedTasksRef.current.add(taskNumber);
                }

                // 4. Submit the final attempt.
                const response = await attemptService.submitAttempt(attemptId);

                if (!response?.success) {
                    throw new Error(response?.message || "Submission failed.");
                }

                submittedRef.current = true;
                setSubmitted(true);
                setShowSubmitModal(false);

                stopMediaStream();

                // Show the result modal straight away (no page change).
                setShowResult(true);
            } catch (error) {
                setSaveError(getErrorMessage(error, "Unable to submit exam."));
            } finally {
                submittingRef.current = false;
                setSubmitting(false);
            }
        },
        [attemptId, answers, questions, flushPendingAnswers, stopMediaStream]
    );

    // Closing the result modal ends the test and shows Restart / Cancel.
    const closeResult = useCallback(() => {
        setShowResult(false);
        setFinished(true);
    }, []);

    // ----------------------------------------------------------------
    // Speaking recording workflow
    // ----------------------------------------------------------------

    const uploadSpeakingBlob = useCallback(
        async (blob, durationSeconds, submissionId) => {
            if (!blob || blob.size === 0) {
                throw new Error("The recording is empty.");
            }

            if (!submissionId) {
                throw new Error("Speaking submission ID is missing.");
            }

            if (blob.size > 25 * 1024 * 1024) {
                throw new Error(
                    "Recording exceeds the maximum allowed size of 25 MB."
                );
            }

            const mimeType = blob.type || "audio/webm";

            const extension = mimeType.includes("mp4")
                ? "m4a"
                : mimeType.includes("ogg")
                    ? "ogg"
                    : mimeType.includes("mpeg")
                        ? "mp3"
                        : "webm";

            const recordingFile = new File(
                [blob],
                `speaking-recording-${Date.now()}.${extension}`,
                { type: mimeType }
            );

            await attemptService.uploadSpeakingRecording(
                submissionId,
                recordingFile,
                Math.max(1, Math.ceil(durationSeconds))
            );

            if (!mountedRef.current) return;

            if (submissionId && recordingPartRef.current) {
                recordingStatusRef.current[recordingPartRef.current] = {
                    hasRecording: true,
                    consentStatus: "GRANTED",
                };
            }

            setRecordingCompleted(true);
            setRecordingUploading(false);
            setRecordingError("");
            setRecordingBlob(null);
        },
        []
    );

    const startSpeakingRecording = useCallback(async () => {
        if (
            !currentPartNumber ||
            submittedRef.current ||
            recordingActive ||
            recordingUploading
        ) {
            if (!currentPartNumber) {
                setRecordingError(
                    "Speaking part number is missing from the question data."
                );
            }

            return;
        }

        if (!recordingConsent) {
            setRecordingError(
                "Please grant recording consent before recording."
            );
            return;
        }

        if (!navigator.mediaDevices?.getUserMedia) {
            setRecordingError(
                "Your browser does not support microphone recording."
            );
            return;
        }

        if (typeof MediaRecorder === "undefined") {
            setRecordingError(
                "Audio recording is not supported in this browser."
            );
            return;
        }

        try {
            setRecordingError("");
            setRecordingCompleted(false);
            setTranscriptionJob(null);

            let submissionId =
                recordingSubmissionRef.current[currentPartNumber];

            if (!submissionId) {
                const submissionResponse =
                    await attemptService.createSpeakingSubmission(attemptId, {
                        partNumber: currentPartNumber,
                        consentStatus: "GRANTED",
                    });

                const submissionData = unwrapResponse(submissionResponse);

                submissionId =
                    submissionData?.id || submissionData?.submission?.id;

                if (!submissionId) {
                    throw new Error(
                        "Speaking submission could not be created."
                    );
                }

                recordingSubmissionRef.current[currentPartNumber] =
                    submissionId;
            }

            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                },
            });

            mediaStreamRef.current = stream;

            const supportedMimeTypes = [
                "audio/webm;codecs=opus",
                "audio/webm",
                "audio/mp4",
            ];

            const mimeType = supportedMimeTypes.find((type) =>
                MediaRecorder.isTypeSupported(type)
            );

            const recorder = mimeType
                ? new MediaRecorder(stream, { mimeType })
                : new MediaRecorder(stream);

            mediaRecorderRef.current = recorder;
            recordingChunksRef.current = [];

            recordingSubmissionRef.current[currentPartNumber] = submissionId;

            recordingPartRef.current = currentPartNumber;
            recordingStartedAtRef.current = Date.now();
            recordingDurationRef.current = 0;

            recorder.ondataavailable = (event) => {
                if (event.data?.size > 0) {
                    recordingChunksRef.current.push(event.data);
                }
            };

            recorder.onerror = () => {
                setRecordingError("An error occurred while recording audio.");

                setRecordingActive(false);
                stopMediaStream();
            };

            recorder.onstop = async () => {
                const durationSeconds =
                    recordingDurationRef.current ||
                    (Date.now() - recordingStartedAtRef.current) / 1000;

                const blob = new Blob(recordingChunksRef.current, {
                    type: recorder.mimeType || "audio/webm",
                });

                setRecordingBlob(blob);

                recordingChunksRef.current = [];

                stopMediaStream();

                setRecordingActive(false);
                setRecordingUploading(true);

                try {
                    await uploadSpeakingBlob(blob, durationSeconds, submissionId);
                } catch (error) {
                    setRecordingUploading(false);
                    setRecordingError(
                        getErrorMessage(error, "Recording upload failed.")
                    );
                }
            };

            recorder.start(1000);

            setRecordingActive(true);
            setRecordingSeconds(0);
        } catch (error) {
            stopMediaStream();

            setRecordingActive(false);

            setRecordingError(
                getErrorMessage(error, "Unable to start microphone recording.")
            );
        }
    }, [
        attemptId,
        currentPartNumber,
        recordingActive,
        recordingConsent,
        recordingUploading,
        stopMediaStream,
        uploadSpeakingBlob,
    ]);

    useEffect(() => {
        if (!recordingBlob) {
            setRecordingAudioUrl("");
            return;
        }

        const audioUrl = URL.createObjectURL(recordingBlob);

        setRecordingAudioUrl(audioUrl);

        return () => {
            URL.revokeObjectURL(audioUrl);
        };
    }, [recordingBlob]);

    const stopSpeakingRecording = useCallback(() => {
        const recorder = mediaRecorderRef.current;

        if (recorder?.state === "recording") {
            recordingDurationRef.current = Math.max(
                1,
                Math.floor((Date.now() - recordingStartedAtRef.current) / 1000)
            );

            recorder.stop();
        }
    }, []);

    useEffect(() => {
        if (!recordingActive) return;

        const interval = window.setInterval(() => {
            if (recordingStartedAtRef.current) {
                setRecordingSeconds(
                    Math.floor(
                        (Date.now() - recordingStartedAtRef.current) / 1000
                    )
                );
            }
        }, 500);

        return () => window.clearInterval(interval);
    }, [recordingActive]);

    // Restore the recording state for the currently selected Speaking part.
    useEffect(() => {
        if (recordingActive || recordingUploading) return;

        const partStatus = recordingStatusRef.current[currentPartNumber];

        setRecordingCompleted(Boolean(partStatus?.hasRecording));
        setRecordingConsent(partStatus?.consentStatus === "GRANTED");

        setTranscriptionJob(null);
        setRecordingBlob(null);
        setRecordingSeconds(0);
        setRecordingError("");

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activePartKey, currentPartNumber]);

    const completeSpeakingSubmission = useCallback(async () => {
        const submissionId = recordingSubmissionRef.current[currentPartNumber];

        if (!submissionId || !recordingCompleted || recordingUploading) {
            return;
        }

        try {
            setRecordingError("");

            const response = await attemptService.completeSpeakingSubmission(
                submissionId
            );

            const result = unwrapResponse(response);

            setTranscriptionJob(
                result?.transcription || {
                    status: "QUEUED",
                    jobId: result?.jobId || null,
                }
            );
        } catch (error) {
            setRecordingError(
                getErrorMessage(error, "Unable to queue speaking transcription.")
            );
        }
    }, [currentPartNumber, recordingCompleted, recordingUploading]);

    // ----------------------------------------------------------------
    // Question rendering
    // ----------------------------------------------------------------

    const renderInput = (question, inline = false) => {
        const content = question.content || {};
        const questionType = question.questionType || "";
        const options = getQuestionOptions(content);
        const currentAnswer = answers[question.id] ?? "";

        if (CHOICE_TYPES.includes(questionType)) {
            const choices =
                options.length > 0
                    ? options
                    : questionType === "TRUE_FALSE_NOT_GIVEN"
                        ? ["TRUE", "FALSE", "NOT GIVEN"].map((value) => ({
                            label: value,
                            value,
                        }))
                        : questionType === "YES_NO_NOT_GIVEN"
                            ? ["YES", "NO", "NOT GIVEN"].map((value) => ({
                                label: value,
                                value,
                            }))
                            : [];

            return (
                <div role="radiogroup" className="space-y-1">
                    {choices.length === 0 && (
                        <p className={`text-sm ${mutedText}`}>
                            No answer options were provided for this question.
                        </p>
                    )}

                    {choices.map((option, index) => {
                        const selected = currentAnswer === option.value;

                        return (
                            <button
                                key={`${option.value}-${index}`}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                disabled={submitted}
                                onClick={() =>
                                    selectAnswer(question.id, option.value)
                                }
                                className="flex w-full items-center gap-3 rounded-lg py-2 text-left transition hover:bg-[var(--surface-bg)] disabled:cursor-not-allowed"
                            >
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-bg)] text-[0.9em] font-bold">
                                    {String.fromCharCode(65 + index)}
                                </span>

                                <span
                                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2"
                                    style={{
                                        borderColor: selected ? BRAND : "#6B7280",
                                    }}
                                >
                                    {selected && (
                                        <span
                                            className="h-3 w-3 rounded-full"
                                            style={{ backgroundColor: BRAND }}
                                        />
                                    )}
                                </span>

                                <span>{option.label}</span>
                            </button>
                        );
                    })}
                </div>
            );
        }

        if (questionType === "MULTIPLE_SELECT") {
            const selectedValues = Array.isArray(currentAnswer)
                ? currentAnswer
                : [];

            return (
                <div className="space-y-1">
                    {options.map((option, index) => {
                        const selected = selectedValues.includes(option.value);

                        return (
                            <button
                                key={`${option.value}-${index}`}
                                type="button"
                                role="checkbox"
                                aria-checked={selected}
                                disabled={submitted}
                                onClick={() => {
                                    const next = selected
                                        ? selectedValues.filter(
                                            (item) => item !== option.value
                                        )
                                        : [...selectedValues, option.value];

                                    selectAnswer(question.id, next);
                                }}
                                className="flex w-full items-center gap-3 rounded-lg py-2 text-left transition hover:bg-[var(--surface-bg)] disabled:cursor-not-allowed"
                            >
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-bg)] text-[0.9em] font-bold">
                                    {String.fromCharCode(65 + index)}
                                </span>

                                <span
                                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded border-2"
                                    style={{
                                        borderColor: selected ? BRAND : "#6B7280",
                                        backgroundColor: selected
                                            ? BRAND
                                            : "transparent",
                                    }}
                                >
                                    {selected && (
                                        <Check size={15} className="text-white" />
                                    )}
                                </span>

                                <span>{option.label}</span>
                            </button>
                        );
                    })}
                </div>
            );
        }

        if ([...WRITING_TYPES, "SPEAKING_RESPONSE"].includes(questionType)) {
            if (questionType === "SPEAKING_RESPONSE") {
                return (
                    <p className={`text-sm ${mutedText}`}>
                        Speaking responses are submitted using the audio
                        recorder above.
                    </p>
                );
            }

            const text = typeof currentAnswer === "string" ? currentAnswer : "";

            return (
                <div>
                    <textarea
                        disabled={submitted}
                        value={text}
                        onChange={(event) =>
                            selectAnswer(question.id, event.target.value)
                        }
                        rows={16}
                        placeholder="Write your response here..."
                        className="w-full resize-y rounded border border-[#9CA3AF] bg-[var(--input-bg)] p-4 leading-7 outline-none focus:border-[#EB455F] focus:ring-1 focus:ring-[#EB455F]"
                    />

                    <p className={`mt-2 text-sm font-semibold ${mutedText}`}>
                        Word count: {countWords(text)}
                    </p>
                </div>
            );
        }

        if (
            questionType.startsWith("MATCHING") ||
            ["MAP_LABELING", "DIAGRAM_LABELING"].includes(questionType)
        ) {
            const labels =
                content.items || content.statements || content.questions || [];

            if (Array.isArray(labels) && labels.length > 0) {
                const value =
                    currentAnswer &&
                        typeof currentAnswer === "object" &&
                        !Array.isArray(currentAnswer)
                        ? currentAnswer
                        : {};

                return (
                    <div className="space-y-3">
                        {labels.map((item, index) => {
                            const label =
                                typeof item === "string"
                                    ? item
                                    : item.text ||
                                    item.label ||
                                    `Item ${index + 1}`;

                            const key =
                                typeof item === "object"
                                    ? String(item.id ?? item.number ?? index)
                                    : String(index);

                            return (
                                <div
                                    key={key}
                                    className="flex flex-wrap items-center gap-3"
                                >
                                    <p className="min-w-[180px] flex-1">{label}</p>

                                    <select
                                        disabled={submitted}
                                        value={value[key] || ""}
                                        onChange={(event) =>
                                            selectAnswer(question.id, {
                                                ...value,
                                                [key]: event.target.value,
                                            })
                                        }
                                        className={`${inputClass} w-56`}
                                    >
                                        <option value="">Select answer</option>

                                        {options.map((option, optionIndex) => (
                                            <option
                                                key={optionIndex}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            );
                        })}
                    </div>
                );
            }
        }

        return (
            <input
                disabled={submitted}
                type="text"
                value={typeof currentAnswer === "string" ? currentAnswer : ""}
                onChange={(event) =>
                    selectAnswer(question.id, event.target.value)
                }
                aria-label={`Answer for question ${question.questionNumber || ""}`}
                autoComplete="off"
                className={`${inputClass} ${inline ? "w-44 sm:w-56" : "w-full max-w-md"
                    }`}
            />
        );
    };

    const renderQuestion = (question, index) => {
        const number = getQuestionNumber(question, index);
        const content = question.content || {};
        const questionType = question.questionType || "";
        const questionText = getQuestionText(content);
        const instruction = getQuestionInstruction(content);
        const isFlagged = flagged.includes(question.id);

        const flagButton = (
            <button
                type="button"
                onClick={() => toggleFlag(question.id)}
                aria-label={
                    isFlagged
                        ? `Remove flag from question ${number}`
                        : `Flag question ${number} for review`
                }
                title={isFlagged ? "Flagged" : "Flag for review"}
                className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded text-[var(--text-muted)] transition hover:bg-[var(--surface-bg)]"
                style={isFlagged ? { color: "#E8A12C" } : undefined}
            >
                <Flag size={16} fill={isFlagged ? "currentColor" : "none"} />
            </button>
        );

        // Gap-fill style: number box + input sit inside the sentence.
        if (COMPLETION_TYPES.includes(questionType)) {
            const raw =
                content.text ||
                content.sentence ||
                content.summary ||
                content.statement ||
                questionText;

            const parts = splitAtBlank(raw);

            return (
                <div
                    key={question.id}
                    id={`q-${question.id}`}
                    onClick={() => setCurrentQuestion(index)}
                    className="scroll-mt-24"
                >
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        {parts ? (
                            <>
                                {parts[0] && (
                                    <span>
                                        <ContentText value={parts[0]} />
                                    </span>
                                )}

                                <NumberBox value={number} />
                                {renderInput(question, true)}

                                {parts[1] && (
                                    <span>
                                        <ContentText value={parts[1]} />
                                    </span>
                                )}
                            </>
                        ) : (
                            <>
                                <NumberBox value={number} />

                                <span>
                                    <ContentText value={raw} />
                                </span>

                                {renderInput(question, true)}
                            </>
                        )}

                        {flagButton}
                    </div>

                    {instruction && (
                        <p className={`mt-2 text-[0.85em] ${mutedText}`}>
                            <ContentText value={instruction} />
                        </p>
                    )}
                </div>
            );
        }

        return (
            <div
                key={question.id}
                id={`q-${question.id}`}
                onClick={() => setCurrentQuestion(index)}
                className="scroll-mt-24"
            >
                <div className="flex items-start gap-3">
                    <NumberBox value={number} />

                    <p className="flex-1 pt-1 leading-7">
                        <ContentText value={questionText} />
                    </p>

                    {flagButton}
                </div>

                {instruction && (
                    <p className={`mt-2 text-[0.85em] ${mutedText}`}>
                        <ContentText value={instruction} />
                    </p>
                )}

                <div className="mt-4 sm:pl-12">{renderInput(question)}</div>
            </div>
        );
    };

    // ----------------------------------------------------------------
    // Result modal (opens right after Submit)
    // ----------------------------------------------------------------

    const resultModal = showResult ? (
        <ResultPageModal
            key={attemptId}
            attemptId={attemptId}
            onClose={closeResult}
            showGoButton={false}
        />
    ) : null;

    // ----------------------------------------------------------------
    // "Test finished" screen: shown after the result modal is closed
    // ----------------------------------------------------------------

    if (finished) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[var(--page-bg)] p-4 text-[var(--text-primary)]">
                <div className={`${cardClass} w-full max-w-md p-6 text-center shadow-xl`}>
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#16A37A]/10">
                        <CheckCircle2 size={32} className="text-[#16A37A]" />
                    </span>

                    <h2 className="mt-4 text-xl font-extrabold">Test submitted</h2>

                    <p className={`mt-2 text-sm ${mutedText}`}>
                        Your answers have been saved and this test is now closed.
                        Would you like to take it again?
                    </p>

                    <div className="mt-6 flex flex-col gap-2">
                        <button
                            type="button"
                            onClick={() => navigate(restartPath)}
                            className={`${buttonBase} rounded-xl bg-[#EB455F] px-5 py-3 text-sm font-bold text-white hover:bg-[#D63A53]`}
                        >
                            <RotateCcw size={16} />
                            Restart test
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate(CANCEL_PATH)}
                            className={`${buttonBase} rounded-xl border border-[var(--border-color)] px-5 py-3 text-sm font-bold hover:bg-[var(--surface-bg)]`}
                        >
                            Cancel
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setFinished(false);
                                setShowResult(true);
                            }}
                            className="mt-1 text-xs font-bold underline"
                            style={{ color: BRAND }}
                        >
                            View result again
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ----------------------------------------------------------------
    // Early states
    // ----------------------------------------------------------------

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[var(--page-bg)]">
                <div className="text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#EB455F] border-t-transparent" />
                    <p className="mt-4 text-sm font-semibold">
                        Loading your examination...
                    </p>
                </div>
            </div>
        );
    }

    if (loadError) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[var(--page-bg)] p-4">
                <div className={`${cardClass} w-full max-w-md p-6 text-center`}>
                    <X size={32} className="mx-auto text-[#EB455F]" />

                    <h2 className="mt-3 text-lg font-extrabold">
                        Unable to load exam
                    </h2>

                    <p className={`mt-2 text-sm ${mutedText}`}>{loadError}</p>

                    <button
                        type="button"
                        onClick={loadExam}
                        className={`${buttonBase} mt-5 rounded-xl bg-[#EB455F] px-5 py-3 text-sm font-bold text-white`}
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    if (totalQuestions === 0 || !activePart) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[var(--page-bg)] p-4">
                <div className={`${cardClass} max-w-md p-6 text-center`}>
                    <FileText size={32} className="mx-auto text-[#EB455F]" />

                    <h2 className="mt-3 font-extrabold">No questions found</h2>

                    <p className={`mt-2 text-sm ${mutedText}`}>
                        This attempt does not currently contain any questions.
                    </p>
                </div>
            </div>
        );
    }

    // ----------------------------------------------------------------
    // Render
    // ----------------------------------------------------------------

    const summaryLine = ["LISTENING", "READING"].includes(activeSection)
        ? `${SUMMARY_TEXT[activeSection]} ${rangeFrom}-${rangeTo}`
        : SUMMARY_TEXT[activeSection] || "Answer the questions";

    return (
        <div className="flex h-[100dvh] flex-col overflow-hidden bg-[var(--card-bg)] text-[var(--text-primary)]">
            {/* ---------------- TOP BAR ---------------- */}

            <header className="relative z-30 flex h-[60px] shrink-0 items-center justify-between gap-3 border-b border-[var(--border-color)] bg-[var(--card-bg)] px-3 sm:px-4">
                <button
                    type="button"
                    onClick={() => {
                        if (document.fullscreenElement) {
                            document.exitFullscreen?.();
                        } else {
                            document.documentElement.requestFullscreen?.();
                        }
                    }}
                    className={`${buttonBase} h-9 rounded border border-[var(--border-color)] px-3 text-sm font-bold`}
                >
                    <Maximize2 size={16} />
                    <span className="hidden sm:inline">Fullscreen</span>
                </button>

                <div className="absolute left-1/2 flex -translate-x-1/2 items-center gap-2 text-base font-extrabold sm:text-lg">
                    <Clock3
                        size={18}
                        fill="currentColor"
                        className="text-[var(--text-primary)]"
                    />

                    <span className="font-mono tabular-nums">
                        {timeRemaining !== null
                            ? formatTime(timeRemaining)
                            : "Untimed"}
                    </span>
                </div>

                <div className="flex items-center gap-3">
                    <span
                        className={`hidden text-xs font-semibold sm:inline ${mutedText}`}
                        aria-live="polite"
                    >
                        {savingQuestion
                            ? "Saving..."
                            : submitted
                                ? "Submitted"
                                : `${answeredCount}/${totalQuestions} answered`}
                    </span>

                    <button
                        type="button"
                        onClick={() => setShowMenu((value) => !value)}
                        aria-label="Open menu"
                        aria-expanded={showMenu}
                        className={`${buttonBase} h-9 w-9 rounded`}
                    >
                        <Menu size={26} />
                    </button>
                </div>
            </header>

            {/* ---------------- PART STRIP ---------------- */}

            <div className="shrink-0 border-b border-[var(--border-color)] bg-[var(--card-bg)] px-4 py-3 sm:px-6">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <div className="flex items-center gap-3">
                        {sectionParts.map((part) => {
                            const active = part.key === activePart.key;

                            return (
                                <button
                                    key={part.key}
                                    type="button"
                                    onClick={() => goToPart(part.key)}
                                    aria-current={active ? "true" : undefined}
                                    className={`text-base ${active
                                        ? "font-extrabold"
                                        : `font-medium ${mutedText} hover:text-[var(--text-primary)]`
                                        }`}
                                >
                                    Part {part.number}
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex items-center gap-1.5">
                        <span className="rounded bg-[#111] px-2.5 py-1 text-xs font-bold text-white">
                            Text size ({fontScale}x)
                        </span>

                        <button
                            type="button"
                            onClick={() =>
                                setTextStep((value) => Math.max(0, value - 1))
                            }
                            disabled={textStep === 0}
                            aria-label="Decrease text size"
                            className={`${buttonBase} h-6 w-6 rounded bg-[#111] text-sm font-bold text-white`}
                        >
                            -
                        </button>

                        <button
                            type="button"
                            onClick={() =>
                                setTextStep((value) =>
                                    Math.min(TEXT_SCALES.length - 1, value + 1)
                                )
                            }
                            disabled={textStep === TEXT_SCALES.length - 1}
                            aria-label="Increase text size"
                            className={`${buttonBase} h-6 w-6 rounded bg-[#111] text-sm font-bold text-white`}
                        >
                            +
                        </button>
                    </div>

                    {sectionsPresent.length > 1 && (
                        <div className="ml-auto flex flex-wrap items-center gap-1">
                            {sectionsPresent.map((section) => {
                                const Icon = section.icon;
                                const active = activeSection === section.id;

                                return (
                                    <button
                                        key={section.id}
                                        type="button"
                                        onClick={() => changeSection(section.id)}
                                        className={`${buttonBase} h-8 rounded px-3 text-xs font-bold ${active
                                            ? "bg-[#111] text-white"
                                            : "border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--surface-bg)]"
                                            }`}
                                    >
                                        <Icon size={14} />
                                        {section.label}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                <p className="mt-1.5 text-base">{summaryLine}</p>
            </div>

            {saveError && (
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#F5C2CB] bg-[#FFF0F3] px-4 py-2 text-sm text-[#B42342] dark:bg-[#402a32] dark:text-[#FF9AAB]">
                    <span className="flex items-center gap-2">
                        <AlertCircle size={16} />
                        {saveError}
                    </span>

                    <button
                        type="button"
                        onClick={() =>
                            flushPendingAnswers().catch(() => undefined)
                        }
                        className="font-bold underline"
                    >
                        Retry save
                    </button>
                </div>
            )}

            {/* ---------------- SPLIT AREA ---------------- */}

            <div
                ref={splitContainerRef}
                className="relative flex min-h-0 flex-1 flex-col lg:flex-row"
                style={{ "--split": `${split}%` }}
            >
                {/* LEFT: passage */}

                {hasPassage && (
                    <div
                        ref={leftScrollRef}
                        className="max-h-[42vh] shrink-0 overflow-y-auto border-b border-[var(--border-color)] px-4 py-5 sm:px-6 lg:max-h-none lg:w-[var(--split)] lg:border-b-0 lg:pb-28"
                        style={{ fontSize: `${18 * fontScale}px` }}
                    >
                        {currentPart?.instructions && (
                            <div className="mb-4 italic leading-9 text-[var(--text-secondary)]">
                                <ContentText value={currentPart.instructions} />
                            </div>
                        )}

                        <PassageContent passage={activePart.passage} />
                    </div>
                )}

                {/* DIVIDER */}

                {hasPassage && (
                    <div className="relative hidden w-px shrink-0 bg-[var(--border-color)] lg:block">
                        <div
                            onPointerDown={(event) => {
                                event.preventDefault();
                                setDragging(true);
                            }}
                            className="absolute inset-y-0 -left-1.5 w-3 cursor-col-resize"
                        />

                        <button
                            type="button"
                            aria-label="Resize panels"
                            onPointerDown={(event) => {
                                event.preventDefault();
                                setDragging(true);
                            }}
                            onKeyDown={(event) => {
                                if (event.key === "ArrowLeft") {
                                    setSplit((value) => Math.max(25, value - 3));
                                }
                                if (event.key === "ArrowRight") {
                                    setSplit((value) => Math.min(75, value + 3));
                                }
                            }}
                            className="absolute left-1/2 top-1/2 flex h-8 w-9 -translate-x-1/2 -translate-y-1/2 cursor-col-resize items-center justify-center rounded border border-[var(--text-primary)] bg-[var(--card-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EB455F]"
                        >
                            <ArrowLeftRight size={18} />
                        </button>
                    </div>
                )}

                {/* RIGHT: questions */}

                <div
                    ref={rightScrollRef}
                    className="min-h-0 flex-1 overflow-y-auto px-4 pb-28 pt-5 sm:px-8 lg:min-w-0"
                    style={{ fontSize: `${18 * fontScale}px` }}
                >
                    <div className={hasPassage ? "" : "mx-auto max-w-3xl"}>
                        {!hasPassage && currentPart?.instructions && (
                            <div className="mb-6 italic leading-8 text-[var(--text-secondary)]">
                                <ContentText value={currentPart.instructions} />
                            </div>
                        )}

                        {/* Listening audio */}

                        {isListening && currentPart?.id && (
                            <div className="mb-8 flex items-center gap-4 rounded border border-[var(--border-color)] bg-[var(--surface-bg)] p-4">
                                <span
                                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white"
                                    style={{ backgroundColor: BRAND }}
                                >
                                    <Headphones size={20} />
                                </span>

                                <div className="min-w-0 flex-1">
                                    <p className="text-[0.85em] font-bold">
                                        {currentPart.title || "Listening audio"}
                                    </p>

                                    {audioLoading && (
                                        <p className={`mt-1 text-[0.7em] ${mutedText}`}>
                                            Loading audio...
                                        </p>
                                    )}

                                    {audioError && (
                                        <p className="mt-1 text-[0.7em] text-red-500">
                                            {audioError}
                                        </p>
                                    )}

                                    {listeningAudioUrl && (
                                        <audio
                                            ref={audioRef}
                                            key={listeningAudioUrl}
                                            controls
                                            preload="metadata"
                                            src={listeningAudioUrl}
                                            className="mt-3 h-9 w-full"
                                        >
                                            Your browser does not support audio playback.
                                        </audio>
                                    )}
                                </div>

                                <Volume2 size={18} className={mutedText} />
                            </div>
                        )}

                        {/* Speaking recorder */}

                        {isSpeaking && (
                            <div className="mb-8 rounded border border-[var(--border-color)] p-4 sm:p-5">
                                <div className="flex items-center gap-2">
                                    <Mic size={18} style={{ color: BRAND }} />

                                    <h3 className="text-[0.85em] font-extrabold">
                                        Speaking recording · Part{" "}
                                        {currentPartNumber || "—"}
                                    </h3>
                                </div>

                                <label className="mt-4 flex items-start gap-3 text-[0.8em] leading-6">
                                    <input
                                        type="checkbox"
                                        checked={recordingConsent}
                                        disabled={
                                            recordingActive ||
                                            recordingUploading ||
                                            submitted
                                        }
                                        onChange={(event) =>
                                            setRecordingConsent(event.target.checked)
                                        }
                                        className="mt-1.5 accent-[#EB455F]"
                                    />

                                    <span>
                                        I consent to recording and processing my
                                        Speaking response for IELTS assessment.
                                    </span>
                                </label>

                                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded bg-[var(--surface-bg)] p-4">
                                    <div>
                                        <p className="text-[0.9em] font-extrabold">
                                            {recordingActive
                                                ? "Recording in progress"
                                                : recordingUploading
                                                    ? "Uploading recording..."
                                                    : recordingCompleted
                                                        ? "Recording uploaded"
                                                        : "Ready to record"}
                                        </p>

                                        <p className={`mt-1 text-[0.75em] ${mutedText}`}>
                                            {formatTime(recordingSeconds)} /
                                            00:15:00 maximum
                                        </p>
                                    </div>

                                    {!recordingActive &&
                                        !recordingUploading &&
                                        !recordingCompleted && (
                                            <button
                                                type="button"
                                                disabled={
                                                    submitted ||
                                                    !recordingConsent ||
                                                    !currentPartNumber
                                                }
                                                onClick={startSpeakingRecording}
                                                className={`${buttonBase} rounded bg-[#EB455F] px-4 py-2.5 text-[0.75em] font-bold text-white hover:bg-[#D63A53]`}
                                            >
                                                <Mic size={16} />
                                                Start recording
                                            </button>
                                        )}

                                    {recordingActive && (
                                        <button
                                            type="button"
                                            onClick={stopSpeakingRecording}
                                            className={`${buttonBase} rounded bg-[#EB455F] px-4 py-2.5 text-[0.75em] font-bold text-white hover:bg-[#D63A53]`}
                                        >
                                            <Square size={15} />
                                            Stop recording
                                        </button>
                                    )}

                                    {recordingUploading && (
                                        <div className="flex items-center gap-2 text-[0.75em] font-bold text-[#E8A12C]">
                                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#E8A12C] border-t-transparent" />
                                            Uploading
                                        </div>
                                    )}

                                    {recordingCompleted && (
                                        <CheckCircle2
                                            size={25}
                                            className="text-[#16A37A]"
                                        />
                                    )}
                                </div>

                                {recordingAudioUrl && (
                                    <div className="mt-3 rounded border border-[var(--border-color)] bg-[var(--surface-bg)] p-4">
                                        <p className="mb-2 text-[0.8em] font-bold">
                                            Your recording preview
                                        </p>

                                        <audio
                                            controls
                                            preload="metadata"
                                            src={recordingAudioUrl}
                                            className="h-9 w-full"
                                        >
                                            Your browser does not support audio playback.
                                        </audio>
                                    </div>
                                )}

                                {recordingError && (
                                    <div className="mt-3 flex items-start gap-2 rounded bg-[#FFF0F3] p-3 text-[0.75em] text-[#B42342]">
                                        <AlertCircle
                                            size={16}
                                            className="mt-0.5 shrink-0"
                                        />
                                        {recordingError}
                                    </div>
                                )}

                                {recordingCompleted && !transcriptionJob && (
                                    <button
                                        type="button"
                                        onClick={completeSpeakingSubmission}
                                        disabled={submitted}
                                        className={`${buttonBase} mt-3 w-full rounded bg-[#EB455F] px-4 py-3 text-[0.75em] font-bold text-white hover:bg-[#D63A53]`}
                                    >
                                        <Upload size={15} />
                                        Submit recording for transcription
                                    </button>
                                )}

                                {transcriptionJob && (
                                    <div className="mt-3 rounded border border-[#16A37A]/30 bg-[#16A37A]/5 p-3">
                                        <p className="flex items-center gap-2 text-[0.8em] font-extrabold">
                                            <CheckCircle2
                                                size={17}
                                                className="text-[#16A37A]"
                                            />
                                            Transcription queued
                                        </p>

                                        <p className={`mt-2 text-[0.75em] ${mutedText}`}>
                                            Status: {transcriptionJob.status}
                                        </p>

                                        {transcriptionJob.jobId && (
                                            <p className={`mt-1 break-all text-[0.65em] ${mutedText}`}>
                                                Job ID: {transcriptionJob.jobId}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Question groups */}

                        {blocks.map((block, blockIndex) => {
                            const from = getQuestionNumber(
                                block.items[0].question,
                                block.items[0].index
                            );

                            const last = block.items[block.items.length - 1];
                            const to = getQuestionNumber(
                                last.question,
                                last.index
                            );

                            return (
                                <section
                                    key={`${block.key}-${blockIndex}`}
                                    className="mb-12"
                                >
                                    <h2 className="text-[1.5em] font-medium leading-tight">
                                        {from === to
                                            ? `Question ${from}`
                                            : `Questions ${from}-${to}`}
                                    </h2>

                                    {block.group?.title && (
                                        <p className="mt-3 font-bold">
                                            <ContentText value={block.group.title} />
                                        </p>
                                    )}

                                    {block.group?.instructions && (
                                        <div className="mt-3 leading-8">
                                            <ContentText
                                                value={block.group.instructions}
                                            />
                                        </div>
                                    )}

                                    <div className="mt-6 space-y-8">
                                        {block.items.map((item) =>
                                            renderQuestion(item.question, item.index)
                                        )}
                                    </div>
                                </section>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* ---------------- BOTTOM CONTROLS ---------------- */}

            <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between">
                <div className="pointer-events-auto flex">
                    <button
                        type="button"
                        onClick={previousPart}
                        disabled={activePartIndex === 0}
                        aria-label="Previous part"
                        className={`${buttonBase} h-10 w-10 rounded-tr bg-[#111] text-white disabled:bg-[#A5A1AC] disabled:opacity-100`}
                    >
                        <ArrowLeft size={20} />
                    </button>

                    <button
                        type="button"
                        onClick={nextPart}
                        disabled={activePartIndex === allParts.length - 1}
                        aria-label="Next part"
                        className={`${buttonBase} h-10 w-10 bg-[#111] text-white disabled:bg-[#A5A1AC] disabled:opacity-100`}
                    >
                        <ArrowRight size={20} />
                    </button>
                </div>

                <div className="pointer-events-auto flex items-center gap-2 p-1.5">
                    <button
                        type="button"
                        onClick={() => setShowPalette((value) => !value)}
                        aria-label="Question palette"
                        aria-expanded={showPalette}
                        className={`${buttonBase} h-10 w-11 rounded bg-[#1D7CE8] text-white hover:bg-[#1668C4]`}
                    >
                        <ListChecks size={20} />
                    </button>

                    <button
                        type="button"
                        onClick={() => setShowSubmitModal(true)}
                        disabled={submitted || submitting}
                        className={`${buttonBase} h-10 rounded px-4 text-base font-bold text-white`}
                        style={{ backgroundColor: BRAND }}
                        onMouseEnter={(event) => {
                            event.currentTarget.style.backgroundColor = BRAND_HOVER;
                        }}
                        onMouseLeave={(event) => {
                            event.currentTarget.style.backgroundColor = BRAND;
                        }}
                    >
                        Submit
                        <Send size={17} />
                    </button>
                </div>
            </div>

            {/* ---------------- PALETTE POPUP ---------------- */}

            {showPalette && (
                <>
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => setShowPalette(false)}
                    />

                    <div className="fixed bottom-16 right-2 z-50 max-h-[65vh] w-[min(94vw,400px)] overflow-y-auto rounded-xl border border-[var(--border-color)] bg-[var(--card-bg)] p-4 shadow-2xl">
                        <div className="mb-3 flex items-center justify-between">
                            <h3 className="text-sm font-extrabold">
                                Question palette
                            </h3>

                            <button
                                type="button"
                                onClick={() => setShowPalette(false)}
                                aria-label="Close palette"
                                className="rounded p-1 hover:bg-[var(--surface-bg)]"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="space-y-4">
                            {sectionsPresent.map((section) => {
                                const items = questions
                                    .map((question, index) => ({
                                        question,
                                        index,
                                    }))
                                    .filter(
                                        (item) =>
                                            getSectionFromQuestion(item.question) ===
                                            section.id
                                    );

                                return (
                                    <div key={section.id}>
                                        {sectionsPresent.length > 1 && (
                                            <p className={`mb-2 text-xs font-bold ${mutedText}`}>
                                                {section.label}
                                            </p>
                                        )}

                                        <QuestionPalette
                                            items={items}
                                            current={currentQuestion}
                                            getStatus={getQuestionStatus}
                                            onSelect={goToQuestion}
                                        />
                                    </div>
                                );
                            })}
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[var(--border-color)] pt-3">
                            <Legend color="bg-[#EB455F]" label="Current" />
                            <Legend color="bg-[#16A37A]" label="Answered" />
                            <Legend color="bg-[#E8A12C]" label="Flagged" />
                            <Legend
                                color="bg-[var(--surface-bg)] border border-[var(--border-color)]"
                                label="Not answered"
                            />
                        </div>

                        <div className="mt-4">
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-bold">Completion</span>

                                <span
                                    className="font-extrabold"
                                    style={{ color: BRAND }}
                                >
                                    {progress}%
                                </span>
                            </div>

                            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--border-color)]">
                                <div
                                    className="h-full rounded-full transition-all"
                                    style={{
                                        width: `${progress}%`,
                                        backgroundColor: BRAND,
                                    }}
                                />
                            </div>

                            <p className={`mt-2 text-[11px] ${mutedText}`}>
                                {totalQuestions - answeredCount} questions
                                remaining
                            </p>
                        </div>
                    </div>
                </>
            )}

            {/* ---------------- MENU ---------------- */}

            {showMenu && (
                <>
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => setShowMenu(false)}
                    />

                    <div className="fixed right-2 top-[64px] z-50 w-72 rounded-xl border border-[var(--border-color)] bg-[var(--card-bg)] p-4 shadow-2xl">
                        <p className="truncate text-sm font-extrabold">{title}</p>

                        <p className={`mt-0.5 text-xs ${mutedText}`}>
                            {isPractice
                                ? "Practice examination"
                                : "Full mock examination"}
                        </p>

                        <p className="mt-3 text-xs font-semibold">
                            {answeredCount}/{totalQuestions} answered ·{" "}
                            {flaggedCount} flagged
                        </p>

                        {sectionsPresent.length > 1 && (
                            <div className="mt-3 space-y-1">
                                {sectionsPresent.map((section) => {
                                    const Icon = section.icon;
                                    const active = activeSection === section.id;

                                    return (
                                        <button
                                            key={section.id}
                                            type="button"
                                            onClick={() => changeSection(section.id)}
                                            className={`flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm font-bold ${active
                                                ? "bg-[#111] text-white"
                                                : "hover:bg-[var(--surface-bg)]"
                                                }`}
                                        >
                                            <Icon size={16} />
                                            {section.label}
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            className="mt-3 flex w-full items-center gap-2 rounded border border-[var(--border-color)] px-3 py-2 text-sm font-bold hover:bg-[var(--surface-bg)]"
                        >
                            <LogOut size={16} />
                            Exit exam
                        </button>
                    </div>
                </>
            )}

            {/* ---------------- SUBMIT MODAL ---------------- */}

            {showSubmitModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--card-bg)] shadow-2xl">
                        <div className="flex items-center justify-between border-b border-[var(--border-color)] p-5">
                            <div>
                                <h2 className="text-base font-extrabold">
                                    Submit your exam?
                                </h2>

                                <p className={`mt-1 text-xs ${mutedText}`}>
                                    This action will finish your attempt.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowSubmitModal(false)}
                                aria-label="Close"
                                className="rounded-lg p-2 hover:bg-[var(--surface-bg)]"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <div className="space-y-3 p-5">
                            <div className="grid grid-cols-3 gap-2">
                                <SummaryBox
                                    label="Answered"
                                    value={answeredCount}
                                    color="text-[#16A37A]"
                                />

                                <SummaryBox
                                    label="Flagged"
                                    value={flaggedCount}
                                    color="text-[#E8A12C]"
                                />

                                <SummaryBox
                                    label="Unanswered"
                                    value={totalQuestions - answeredCount}
                                    color="text-[#EB455F]"
                                />
                            </div>

                            {answeredCount < totalQuestions && (
                                <div className="rounded-xl border border-[#F1DDAE] bg-[#FFFAEC] p-3 text-xs leading-5 text-[#9A6B16]">
                                    You still have {totalQuestions - answeredCount}{" "}
                                    unanswered questions.
                                </div>
                            )}

                            <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={() => setShowSubmitModal(false)}
                                    className={`${buttonBase} flex-1 rounded-xl border border-[var(--border-color)] px-4 py-3 text-xs font-bold`}
                                >
                                    Review answers
                                </button>

                                <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={handleSubmit}
                                    className={`${buttonBase} flex-1 rounded-xl bg-[#EB455F] px-4 py-3 text-xs font-bold text-white hover:bg-[#D63A53]`}
                                >
                                    {submitting
                                        ? "Submitting..."
                                        : "Confirm submission"}

                                    <ArrowRight size={15} />
                                </button>
                            </div>

                            {saveError && (
                                <p className="text-xs text-[#EB455F]">{saveError}</p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ---------------- RESULT MODAL (after submit) ---------------- */}

            {resultModal}
        </div>
    );
}

// ------------------------------------------------------------------
// SMALL COMPONENTS
// ------------------------------------------------------------------

function ContentText({ value }) {
    if (typeof value === "string" || typeof value === "number") {
        return <>{value}</>;
    }

    if (Array.isArray(value)) {
        return (
            <div className="space-y-2">
                {value.map((item, index) => (
                    <ContentText key={index} value={item} />
                ))}
            </div>
        );
    }

    if (value && typeof value === "object") {
        const text = value.text || value.content || value.label;

        if (text) return <>{text}</>;

        return (
            <div className="space-y-2">
                {Object.entries(value).map(([key, item]) => (
                    <div key={key}>
                        <span className="font-semibold">{key}: </span>
                        <ContentText value={item} />
                    </div>
                ))}
            </div>
        );
    }

    return null;
}

function PassageContent({ passage }) {
    // Plain-text passages keep their paragraph breaks.
    if (typeof passage === "string") {
        const paragraphs = passage
            .split(/\n+/)
            .map((paragraph) => paragraph.trim())
            .filter(Boolean);

        return (
            <div className="space-y-5 leading-[2.1]">
                {paragraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                ))}
            </div>
        );
    }

    return (
        <div className="space-y-5 leading-[2.1]">
            <ContentText value={passage} />
        </div>
    );
}

function NumberBox({ value }) {
    return (
        <span className="inline-flex h-9 min-w-[2.25rem] shrink-0 items-center justify-center rounded border border-[var(--text-primary)] px-2 text-[0.95em] font-bold leading-none">
            {value}
        </span>
    );
}

function QuestionPalette({ items, current, getStatus, onSelect }) {
    const styles = {
        current: "border-[#EB455F] bg-[#EB455F] text-white",
        answered: "border-[#16A37A] bg-[#16A37A] text-white",
        flagged: "border-[#E8A12C] bg-[#FFF6E7] text-[#A66A0A]",
        unanswered:
            "border-[var(--border-color)] bg-[var(--surface-bg)] text-[var(--text-secondary)]",
    };

    return (
        <div className="grid grid-cols-8 gap-1.5">
            {items.map(({ question, index }) => {
                const status = getStatus(index);

                return (
                    <button
                        key={question.id}
                        type="button"
                        onClick={() => onSelect(index)}
                        aria-label={`Go to question ${index + 1}`}
                        aria-current={index === current ? "step" : undefined}
                        className={`relative flex h-9 items-center justify-center rounded border text-xs font-extrabold ${styles[status]}`}
                    >
                        {getQuestionNumber(question, index)}

                        {status === "flagged" && (
                            <Flag size={9} className="absolute right-0.5 top-0.5" />
                        )}
                    </button>
                );
            })}
        </div>
    );
}

function Legend({ color, label }) {
    return (
        <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${color}`} />

            <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                {label}
            </span>
        </div>
    );
}

function SummaryBox({ label, value, color }) {
    return (
        <div className="rounded-xl bg-[var(--surface-bg)] p-3 text-center">
            <p className={`text-xl font-black ${color}`}>{value}</p>

            <p className={`mt-1 text-[10px] font-semibold ${mutedText}`}>
                {label}
            </p>
        </div>
    );
}