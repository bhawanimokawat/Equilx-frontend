
import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    ArrowRight,
    Check,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock3,
    FileText,
    Flag,
    Headphones,
    Maximize2,
    Menu,
    Mic,
    MoreHorizontal,
    Pause,
    Play,
    Send,
    Volume2,
    X,
    BookOpen,
    PenLine,
    Calculator,
    Square,
    Upload,
    AlertCircle,
} from "lucide-react";

import attemptService from "../../services/student/attemptService";

const sections = [
    { id: "LISTENING", label: "Listening", icon: Headphones },
    { id: "READING", label: "Reading", icon: BookOpen },
    { id: "WRITING", label: "Writing", icon: PenLine },
    { id: "SPEAKING", label: "Speaking", icon: Mic },
];

const cardClass =
    "rounded-2xl border border-[var(--border-color)] bg-[var(--card-bg)]";

const mutedText = "text-[var(--text-muted)]";

const buttonBase =
    "inline-flex items-center justify-center gap-2 rounded-xl transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EB455F] disabled:cursor-not-allowed disabled:opacity-50";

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

function getSectionFromQuestion(question) {
    return question?.testPart?.testModule?.section || "LISTENING";
}

function getQuestionPartNumber(question) {
    const part = question?.testPart;

    const number = Number(
        part?.partNumber ??
        part?.partIndex ??
        part?.order
    );

    return Number.isInteger(number) && number >= 1 && number <= 3
        ? number
        : null;
}

function getInitialAnswer(value) {
    if (value === null || value === undefined) return "";
    return value;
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
    return (
        error?.response?.data?.message ||
        error?.message ||
        fallback
    );
}

export default function ExamPage() {
    const { attemptId } = useParams();
    const location = useLocation();
    const navigate = useNavigate();

    const isPractice = location.pathname.startsWith("/practice/attempt/");

    const [attempt, setAttempt] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState({});

    const [activeSection, setActiveSection] = useState("LISTENING");
    const [currentQuestion, setCurrentQuestion] = useState(0);

    const [flagged, setFlagged] = useState([]);
    const [activeTool, setActiveTool] = useState("QUESTIONS");
    const [notes, setNotes] = useState("");
    const [calculatorValue, setCalculatorValue] = useState("");

    const [showSubmitModal, setShowSubmitModal] = useState(false);
    const [showMobilePalette, setShowMobilePalette] = useState(false);
    const [showInstructions, setShowInstructions] = useState(false);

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

    const mediaRecorderRef = useRef(null);
    const mediaStreamRef = useRef(null);
    const recordingChunksRef = useRef([]);
    const recordingStartedAtRef = useRef(null);
    const recordingSubmissionRef = useRef({});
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

    const currentData = questions[currentQuestion] || null;

    const totalQuestions = questions.length;

    const sectionQuestions = useMemo(
        () =>
            questions.filter(
                (question) =>
                    getSectionFromQuestion(question) === activeSection
            ),
        [questions, activeSection]
    );

    const sectionInfo = sections.find(
        (section) => section.id === activeSection
    );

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

    const currentPart = currentData?.testPart;

    const title =
        attempt?.testVersion?.test?.title ||
        (isPractice ? "IELTS Practice Test" : "IELTS Mock Test");

    const isListening = activeSection === "LISTENING";
    const isSpeaking = activeSection === "SPEAKING";

    const currentPartNumber = getQuestionPartNumber(currentData);

    const stopMediaStream = useCallback(() => {
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach((track) => {
                track.stop();
            });

            mediaStreamRef.current = null;
        }
    }, []);

    const loadExam = useCallback(async () => {
        if (!attemptId) {
            setLoadError("Attempt ID is missing.");
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setLoadError("");

            const [
                attemptResponse,
                questionResponse,
                answerResponse,
            ] = await Promise.all([
                attemptService.getAttempt(attemptId),
                attemptService.getQuestions(attemptId),
                attemptService.getAnswers(attemptId).catch(() => null),
            ]);

            const attemptData = unwrapResponse(attemptResponse);

            if (!attemptData?.id) {
                throw new Error("Attempt details could not be loaded.");
            }

            const loadedQuestions = normalizeQuestions(questionResponse);

            const answerData = answerResponse
                ? unwrapResponse(answerResponse)
                : null;

            const answerItems =
                answerData?.answers ||
                attemptData.answers ||
                [];

            const restoredAnswers = {};

            if (Array.isArray(answerItems)) {
                answerItems.forEach((item) => {
                    if (item?.questionId) {
                        restoredAnswers[item.questionId] =
                            getInitialAnswer(item.answer);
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
                setActiveSection(
                    getSectionFromQuestion(loadedQuestions[0])
                );
            }

            autoSubmitStartedRef.current = false;

            if (attemptData.deadlineAt) {
                const remaining = Math.floor(
                    (
                        new Date(attemptData.deadlineAt).getTime() -
                        Date.now()
                    ) / 1000
                );

                setTimeRemaining(Math.max(remaining, 0));
            } else {
                setTimeRemaining(null);
            }
        } catch (error) {
            console.error("Exam loading error:", error);

            setLoadError(
                getErrorMessage(error, "Unable to load exam.")
            );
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

    const saveAnswer = useCallback(
        async (questionId, value) => {
            if (
                !attemptId ||
                !questionId ||
                submittedRef.current
            ) {
                return;
            }

            const previousRequest =
                saveQueuesRef.current.get(questionId) ||
                Promise.resolve();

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
            pending.map(([questionId, value]) =>
                saveAnswer(questionId, value)
            )
        );

        const failed = results.filter(
            (result) => result.status === "rejected"
        );

        if (failed.length > 0 || pendingAnswersRef.current.size > 0) {
            throw new Error(
                "Some answers could not be saved. Please retry before submitting."
            );
        }
    }, [saveAnswer]);

    const goToQuestion = useCallback(
        (index) => {
            if (index < 0 || index >= totalQuestions) return;

            setCurrentQuestion(index);
            setActiveSection(getSectionFromQuestion(questions[index]));
            setShowMobilePalette(false);
        },
        [questions, totalQuestions]
    );

    const changeSection = useCallback(
        (section) => {
            const firstQuestionIndex = questions.findIndex(
                (question) =>
                    getSectionFromQuestion(question) === section
            );

            if (firstQuestionIndex === -1) return;

            setActiveSection(section);
            setCurrentQuestion(firstQuestionIndex);
        },
        [questions]
    );

    const nextQuestion = () => {
        goToQuestion(
            Math.min(currentQuestion + 1, totalQuestions - 1)
        );
    };

    const previousQuestion = () => {
        goToQuestion(Math.max(currentQuestion - 1, 0));
    };

    const toggleFlag = () => {
        const questionId = currentData?.id;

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

        return isAnswered(answers[question.id])
            ? "answered"
            : "unanswered";
    };

    const handleSubmit = useCallback(
        async (automatic = false) => {
            if (
                !attemptId ||
                submittingRef.current ||
                submittedRef.current
            ) {
                return;
            }

            try {
                submittingRef.current = true;
                setSubmitting(true);
                setSaveError("");

                // Ensure every changed answer is saved first.
                await flushPendingAnswers();

                const response =
                    await attemptService.submitAttempt(attemptId);

                if (!response?.success) {
                    throw new Error(
                        response?.message || "Submission failed."
                    );
                }

                submittedRef.current = true;
                setSubmitted(true);
                setShowSubmitModal(false);

                stopMediaStream();

                navigate(
                    `/student/exam/result/${encodeURIComponent(attemptId)}`,
                    {
                        state: {
                            submission: response.data,
                            automatic,
                        },
                    }
                );
            } catch (error) {
                setSaveError(
                    getErrorMessage(
                        error,
                        "Unable to submit exam."
                    )
                );
            } finally {
                submittingRef.current = false;
                setSubmitting(false);
            }
        },
        [
            attemptId,
            flushPendingAnswers,
            navigate,
            stopMediaStream,
        ]
    );

    // Deadline-based timer avoids interval drift.
    useEffect(() => {
        if (
            !attempt?.deadlineAt ||
            submitted ||
            loading
        ) {
            return;
        }

        const deadline = new Date(attempt.deadlineAt).getTime();

        const updateTimer = () => {
            const remaining = Math.max(
                0,
                Math.floor((deadline - Date.now()) / 1000)
            );

            setTimeRemaining(remaining);

            if (
                remaining <= 0 &&
                !autoSubmitStartedRef.current
            ) {
                autoSubmitStartedRef.current = true;
                handleSubmit(true);
            }
        };

        updateTimer();

        const interval = window.setInterval(updateTimer, 1000);

        return () => window.clearInterval(interval);
    }, [
        attempt?.deadlineAt,
        submitted,
        loading,
        handleSubmit,
    ]);

    // ------------------------------------------------------------------
    // Speaking recording workflow
    // ------------------------------------------------------------------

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

            setRecordingCompleted(true);
            setRecordingUploading(false);
            setRecordingError("");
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
                    await attemptService.createSpeakingSubmission(
                        attemptId,
                        {
                            partNumber: currentPartNumber,
                            consentStatus: "GRANTED",
                        }
                    );

                const submissionData =
                    unwrapResponse(submissionResponse);

                submissionId =
                    submissionData?.id ||
                    submissionData?.submission?.id;

                if (!submissionId) {
                    throw new Error(
                        "Speaking submission could not be created."
                    );
                }

                recordingSubmissionRef.current[currentPartNumber] =
                    submissionId;
            }

            const stream =
                await navigator.mediaDevices.getUserMedia({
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

            recordingSubmissionRef.current[currentPartNumber] =
                submissionId;

            recordingPartRef.current = currentPartNumber;
            recordingStartedAtRef.current = Date.now();
            recordingDurationRef.current = 0;

            recorder.ondataavailable = (event) => {
                if (event.data?.size > 0) {
                    recordingChunksRef.current.push(event.data);
                }
            };

            recorder.onerror = () => {
                setRecordingError(
                    "An error occurred while recording audio."
                );

                setRecordingActive(false);
                stopMediaStream();
            };

            recorder.onstop = async () => {
                const durationSeconds =
                    recordingDurationRef.current ||
                    (
                        (Date.now() - recordingStartedAtRef.current) /
                        1000
                    );

                const blob = new Blob(
                    recordingChunksRef.current,
                    {
                        type: recorder.mimeType || "audio/webm",
                    }
                );

                recordingChunksRef.current = [];

                stopMediaStream();

                setRecordingActive(false);
                setRecordingUploading(true);

                try {
                    await uploadSpeakingBlob(
                        blob,
                        durationSeconds,
                        submissionId
                    );
                } catch (error) {
                    setRecordingUploading(false);
                    setRecordingError(
                        getErrorMessage(
                            error,
                            "Recording upload failed."
                        )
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
                getErrorMessage(
                    error,
                    "Unable to start microphone recording."
                )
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

    const stopSpeakingRecording = useCallback(() => {
        const recorder = mediaRecorderRef.current;

        if (recorder?.state === "recording") {
            recordingDurationRef.current =
                Math.max(
                    1,
                    Math.floor(
                        (Date.now() - recordingStartedAtRef.current) /
                        1000
                    )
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
                        (Date.now() - recordingStartedAtRef.current) /
                        1000
                    )
                );
            }
        }, 500);

        return () => window.clearInterval(interval);
    }, [recordingActive]);

    const completeSpeakingSubmission = useCallback(async () => {
        const submissionId =
            recordingSubmissionRef.current[currentPartNumber];

        if (
            !submissionId ||
            !recordingCompleted ||
            recordingUploading
        ) {
            return;
        }

        try {
            setRecordingError("");

            const response =
                await attemptService.completeSpeakingSubmission(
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
                getErrorMessage(
                    error,
                    "Unable to queue speaking transcription."
                )
            );
        }
    }, [
        currentPartNumber,
        recordingCompleted,
        recordingUploading,
    ]);

    // ------------------------------------------------------------------
    // Question rendering
    // ------------------------------------------------------------------

    const content = currentData?.content || {};
    const questionType = currentData?.questionType || "";
    const options = getQuestionOptions(content);
    const questionText = getQuestionText(content);
    const instruction = getQuestionInstruction(content);

    const currentAnswer = currentData
        ? answers[currentData.id] ?? ""
        : "";

    const renderAnswerInput = () => {
        if (!currentData) return null;

        if (
            [
                "MULTIPLE_CHOICE",
                "TRUE_FALSE_NOT_GIVEN",
                "YES_NO_NOT_GIVEN",
                "MATCHING_HEADINGS",
            ].includes(questionType)
        ) {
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
                <div className="space-y-3">
                    {choices.length === 0 && (
                        <p className={`text-xs ${mutedText}`}>
                            No answer options were provided for this question.
                        </p>
                    )}

                    {choices.map((option, index) => {
                        const selected =
                            currentAnswer === option.value;

                        return (
                            <button
                                key={`${option.value}-${index}`}
                                type="button"
                                disabled={submitted}
                                onClick={() =>
                                    selectAnswer(
                                        currentData.id,
                                        option.value
                                    )
                                }
                                className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition sm:p-4 ${
                                    selected
                                        ? "border-[#EB455F] bg-[#FFF5F6] ring-1 ring-[#EB455F] dark:bg-[#402a32]"
                                        : "border-[var(--border-color)] hover:border-[#F2A1B0] hover:bg-[var(--surface-bg)]"
                                }`}
                            >
                                <span
                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${
                                        selected
                                            ? "border-[#EB455F] bg-[#EB455F] text-white"
                                            : "border-[var(--border-color)]"
                                    }`}
                                >
                                    {String.fromCharCode(65 + index)}
                                </span>

                                <span className="flex-1 text-sm font-medium">
                                    {option.label}
                                </span>

                                {selected && (
                                    <CheckCircle2
                                        size={18}
                                        className="text-[#EB455F]"
                                    />
                                )}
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
                <div className="space-y-3">
                    {options.map((option, index) => {
                        const selected = selectedValues.includes(
                            option.value
                        );

                        return (
                            <button
                                key={`${option.value}-${index}`}
                                type="button"
                                disabled={submitted}
                                onClick={() => {
                                    const next = selected
                                        ? selectedValues.filter(
                                            (item) => item !== option.value
                                        )
                                        : [
                                            ...selectedValues,
                                            option.value,
                                        ];

                                    selectAnswer(currentData.id, next);
                                }}
                                className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left ${
                                    selected
                                        ? "border-[#EB455F] bg-[#FFF5F6] dark:bg-[#402a32]"
                                        : "border-[var(--border-color)] hover:bg-[var(--surface-bg)]"
                                }`}
                            >
                                <span className="flex h-6 w-6 items-center justify-center rounded border border-[var(--border-color)]">
                                    {selected && (
                                        <Check
                                            size={15}
                                            className="text-[#EB455F]"
                                        />
                                    )}
                                </span>

                                <span className="text-sm">
                                    {option.label}
                                </span>
                            </button>
                        );
                    })}
                </div>
            );
        }

        if (
            [
                "ESSAY",
                "LETTER",
                "REPORT",
                "SPEAKING_RESPONSE",
            ].includes(questionType)
        ) {
            if (questionType === "SPEAKING_RESPONSE") {
                return (
                    <p className={`text-xs ${mutedText}`}>
                        Speaking responses are submitted using the audio
                        recorder below.
                    </p>
                );
            }

            return (
                <textarea
                    disabled={submitted}
                    value={
                        typeof currentAnswer === "string"
                            ? currentAnswer
                            : ""
                    }
                    onChange={(event) =>
                        selectAnswer(
                            currentData.id,
                            event.target.value
                        )
                    }
                    rows={12}
                    placeholder="Write your response here..."
                    className="w-full resize-y rounded-xl border border-[var(--border-color)] bg-[var(--input-bg)] p-4 text-sm outline-none focus:border-[#EB455F]"
                />
            );
        }

        if (
            questionType.startsWith("MATCHING") ||
            [
                "MAP_LABELING",
                "DIAGRAM_LABELING",
            ].includes(questionType)
        ) {
            const labels =
                content.items ||
                content.statements ||
                content.questions ||
                [];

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
                                    ? String(
                                        item.id ??
                                        item.number ??
                                        index
                                    )
                                    : String(index);

                            return (
                                <div
                                    key={key}
                                    className="rounded-xl border border-[var(--border-color)] p-3"
                                >
                                    <p className="mb-2 text-xs font-semibold">
                                        {label}
                                    </p>

                                    <select
                                        disabled={submitted}
                                        value={value[key] || ""}
                                        onChange={(event) =>
                                            selectAnswer(
                                                currentData.id,
                                                {
                                                    ...value,
                                                    [key]: event.target.value,
                                                }
                                            )
                                        }
                                        className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] p-3 text-sm"
                                    >
                                        <option value="">
                                            Select answer
                                        </option>

                                        {options.map(
                                            (option, optionIndex) => (
                                                <option
                                                    key={optionIndex}
                                                    value={option.value}
                                                >
                                                    {option.label}
                                                </option>
                                            )
                                        )}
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
                value={
                    typeof currentAnswer === "string"
                        ? currentAnswer
                        : ""
                }
                onChange={(event) =>
                    selectAnswer(
                        currentData.id,
                        event.target.value
                    )
                }
                placeholder="Type your answer here..."
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--input-bg)] px-4 py-3 text-sm outline-none focus:border-[#EB455F]"
            />
        );
    };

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
                    <X
                        size={32}
                        className="mx-auto text-[#EB455F]"
                    />

                    <h2 className="mt-3 text-lg font-extrabold">
                        Unable to load exam
                    </h2>

                    <p className={`mt-2 text-sm ${mutedText}`}>
                        {loadError}
                    </p>

                    <button
                        type="button"
                        onClick={loadExam}
                        className={`${buttonBase} mt-5 bg-[#EB455F] px-5 py-3 text-sm font-bold text-white`}
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    if (totalQuestions === 0) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[var(--page-bg)] p-4">
                <div className={`${cardClass} max-w-md p-6 text-center`}>
                    <FileText
                        size={32}
                        className="mx-auto text-[#EB455F]"
                    />

                    <h2 className="mt-3 font-extrabold">
                        No questions found
                    </h2>

                    <p className={`mt-2 text-sm ${mutedText}`}>
                        This attempt does not currently contain any questions.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[var(--page-bg)] text-[var(--text-primary)] dark:bg-[#17151b]">
            <header className="sticky top-0 z-40 border-b border-[var(--border-color)] bg-[var(--card-bg)] shadow-sm dark:bg-[#211b22]">
                <div className="mx-auto flex min-h-[68px] max-w-[1800px] items-center justify-between gap-3 px-3 py-3 sm:px-5 lg:px-7">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            aria-label="Exit exam"
                            className={`${buttonBase} h-10 w-10 shrink-0 border border-[var(--border-color)]`}
                        >
                            <ArrowLeft size={19} />
                        </button>

                        <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EB455F] text-lg font-black text-white sm:flex">
                            E
                        </div>

                        <div className="min-w-0">
                            <h1 className="truncate text-sm font-extrabold sm:text-base">
                                {title}
                            </h1>

                            <p className={`mt-0.5 text-[10px] sm:text-xs ${mutedText}`}>
                                {isPractice
                                    ? "Practice examination"
                                    : "Full mock examination"}
                            </p>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                        {timeRemaining !== null && (
                            <div className="hidden items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 py-2 sm:flex">
                                <Clock3
                                    size={16}
                                    className="text-[#EB455F]"
                                />

                                <div>
                                    <p className={`text-[9px] font-semibold ${mutedText}`}>
                                        TIME REMAINING
                                    </p>

                                    <p className="font-mono text-sm font-black tabular-nums">
                                        {formatTime(timeRemaining)}
                                    </p>
                                </div>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={() => {
                                if (document.fullscreenElement) {
                                    document.exitFullscreen?.();
                                } else {
                                    document.documentElement.requestFullscreen?.();
                                }
                            }}
                            aria-label="Toggle fullscreen"
                            className={`${buttonBase} hidden h-10 w-10 border border-[var(--border-color)] sm:inline-flex`}
                        >
                            <Maximize2 size={17} />
                        </button>

                        <button
                            type="button"
                            onClick={() => setShowSubmitModal(true)}
                            disabled={submitted || submitting}
                            className={`${buttonBase} h-10 bg-[#EB455F] px-3 text-xs font-bold text-white sm:px-5 sm:text-sm`}
                        >
                            <span className="hidden sm:inline">
                                Submit exam
                            </span>

                            <Send size={15} />
                        </button>
                    </div>
                </div>

                <div className="flex items-center justify-between border-t border-[var(--border-color)] px-4 py-2 sm:hidden">
                    <span className={`text-[10px] font-semibold ${mutedText}`}>
                        {timeRemaining !== null
                            ? formatTime(timeRemaining)
                            : "Untimed practice"}
                    </span>

                    <span className="text-[10px] font-semibold text-[#EB455F]">
                        {answeredCount}/{totalQuestions} answered
                    </span>
                </div>
            </header>

            <main className="mx-auto max-w-[1800px] px-3 py-4 sm:px-5 sm:py-5 lg:px-7">
                <section className={`${cardClass} mb-5 overflow-hidden`}>
                    <div className="flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto pb-1 lg:pb-0">
                            {sections.map((section) => {
                                const Icon = section.icon;

                                const active =
                                    activeSection === section.id;

                                const count = questions.filter(
                                    (question) =>
                                        getSectionFromQuestion(question) ===
                                        section.id
                                ).length;

                                if (count === 0) return null;

                                return (
                                    <button
                                        key={section.id}
                                        type="button"
                                        onClick={() =>
                                            changeSection(section.id)
                                        }
                                        className={`flex min-w-[105px] flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-bold sm:min-w-[125px] sm:text-sm ${
                                            active
                                                ? "bg-[#EB455F] text-white shadow-md"
                                                : "text-[var(--text-secondary)] hover:bg-[var(--surface-bg)]"
                                        }`}
                                    >
                                        <Icon size={17} />

                                        {section.label}

                                        {active && <Check size={14} />}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-color)] pt-3 lg:border-0 lg:pt-0">
                            <div>
                                <p className={`text-[10px] font-semibold ${mutedText}`}>
                                    EXAM PROGRESS
                                </p>

                                <p className="mt-1 text-xs font-extrabold">
                                    {progress}% completed
                                </p>
                            </div>

                            <div className="h-2 w-28 overflow-hidden rounded-full bg-[var(--surface-bg)] sm:w-36">
                                <div
                                    className="h-full rounded-full bg-[#EB455F] transition-all"
                                    style={{ width: `${progress}%` }}
                                />
                            </div>
                        </div>
                    </div>
                </section>

                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-[#FFF0F3] p-2 text-[#EB455F] dark:bg-[#402a32]">
                            {sectionInfo &&
                                React.createElement(sectionInfo.icon, {
                                    size: 17,
                                })}
                        </span>

                        <div>
                            <h2 className="text-base font-extrabold sm:text-lg">
                                {sectionInfo?.label || activeSection} Section
                            </h2>

                            <p className={`mt-0.5 text-[10px] sm:text-xs ${mutedText}`}>
                                {currentPart?.title ||
                                    `Question ${currentQuestion + 1}`}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() =>
                            setShowMobilePalette((value) => !value)
                        }
                        className={`${buttonBase} border border-[var(--border-color)] px-3 py-2 text-xs font-bold lg:hidden`}
                    >
                        <Menu size={15} />
                        Question palette
                    </button>
                </div>

                <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_350px]">
                    <div className="min-w-0 space-y-5">
                        {isListening && currentPart?.audioAssetKey && (
                            <section className={`${cardClass} overflow-hidden`}>
                                <div className="flex items-center gap-2 border-b border-[var(--border-color)] px-4 py-3">
                                    <Headphones
                                        size={18}
                                        className="text-[#EB455F]"
                                    />

                                    <div>
                                        <h3 className="text-xs font-extrabold">
                                            Listening audio
                                        </h3>

                                        <p className={`text-[10px] ${mutedText}`}>
                                            {currentPart.title || "Audio section"}
                                        </p>
                                    </div>
                                </div>

                                <div className="p-4">
                                    <div className="flex items-center gap-4 rounded-xl bg-[var(--surface-bg)] p-4">
                                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EB455F] text-white">
                                            <Headphones size={19} />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="text-xs font-bold">
                                                Audio asset configured
                                            </p>

                                            <p className={`mt-1 text-[10px] ${mutedText}`}>
                                                Secure audio playback requires the
                                                backend audio streaming endpoint.
                                            </p>
                                        </div>

                                        <Volume2
                                            size={18}
                                            className={mutedText}
                                        />
                                    </div>
                                </div>
                            </section>
                        )}

                        {isSpeaking && (
                            <section className={`${cardClass} overflow-hidden`}>
                                <div className="flex items-center gap-2 border-b border-[var(--border-color)] px-4 py-3">
                                    <Mic
                                        size={18}
                                        className="text-[#EB455F]"
                                    />

                                    <div>
                                        <h3 className="text-xs font-extrabold">
                                            Speaking recording
                                        </h3>

                                        <p className={`text-[10px] ${mutedText}`}>
                                            Part {currentPartNumber || "—"} ·
                                            Audio response
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-4 p-4">
                                    <label className="flex items-start gap-3 rounded-xl border border-[var(--border-color)] p-3">
                                        <input
                                            type="checkbox"
                                            checked={recordingConsent}
                                            disabled={
                                                recordingActive ||
                                                recordingUploading ||
                                                submitted
                                            }
                                            onChange={(event) =>
                                                setRecordingConsent(
                                                    event.target.checked
                                                )
                                            }
                                            className="mt-1 accent-[#EB455F]"
                                        />

                                        <span className="text-xs leading-5">
                                            I consent to recording and processing
                                            my Speaking response for IELTS
                                            assessment.
                                        </span>
                                    </label>

                                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--surface-bg)] p-4">
                                        <div>
                                            <p className="text-sm font-extrabold">
                                                {recordingActive
                                                    ? "Recording in progress"
                                                    : recordingUploading
                                                        ? "Uploading recording..."
                                                        : recordingCompleted
                                                            ? "Recording uploaded"
                                                            : "Ready to record"}
                                            </p>

                                            <p className={`mt-1 text-xs ${mutedText}`}>
                                                {formatTime(recordingSeconds)}
                                                {" / "}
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
                                                    className={`${buttonBase} bg-[#EB455F] px-4 py-3 text-xs font-bold text-white`}
                                                >
                                                    <Mic size={16} />
                                                    Start recording
                                                </button>
                                            )}

                                        {recordingActive && (
                                            <button
                                                type="button"
                                                onClick={stopSpeakingRecording}
                                                className={`${buttonBase} bg-[#EB455F] px-4 py-3 text-xs font-bold text-white`}
                                            >
                                                <Square size={15} />
                                                Stop recording
                                            </button>
                                        )}

                                        {recordingUploading && (
                                            <div className="flex items-center gap-2 text-xs font-bold text-[#E8A12C]">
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

                                    {recordingError && (
                                        <div className="flex items-start gap-2 rounded-xl bg-[#FFF0F3] p-3 text-xs text-[#EB455F]">
                                            <AlertCircle
                                                size={16}
                                                className="shrink-0"
                                            />
                                            {recordingError}
                                        </div>
                                    )}

                                    {recordingCompleted && !transcriptionJob && (
                                        <button
                                            type="button"
                                            onClick={completeSpeakingSubmission}
                                            disabled={submitted}
                                            className={`${buttonBase} w-full bg-[#EB455F] px-4 py-3 text-xs font-bold text-white`}
                                        >
                                            <Upload size={15} />
                                            Submit recording for transcription
                                        </button>
                                    )}

                                    {transcriptionJob && (
                                        <div className="rounded-xl border border-[#16A37A]/30 bg-[#16A37A]/5 p-3">
                                            <div className="flex items-center gap-2">
                                                <CheckCircle2
                                                    size={17}
                                                    className="text-[#16A37A]"
                                                />

                                                <p className="text-xs font-extrabold">
                                                    Transcription queued
                                                </p>
                                            </div>

                                            <p className={`mt-2 text-xs ${mutedText}`}>
                                                Status: {transcriptionJob.status}
                                            </p>

                                            {transcriptionJob.jobId && (
                                                <p className={`mt-1 break-all text-[10px] ${mutedText}`}>
                                                    Job ID: {transcriptionJob.jobId}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </section>
                        )}

                        <section className={`${cardClass} overflow-hidden`}>
                            <div className="flex items-center justify-between border-b border-[var(--border-color)] px-4 py-3 sm:px-5">
                                <div className="flex items-center gap-2">
                                    <FileText
                                        size={17}
                                        className="text-[#EB455F]"
                                    />

                                    <h3 className="text-xs font-extrabold">
                                        {currentData.questionGroup?.title ||
                                            currentPart?.title ||
                                            "Question instructions"}
                                    </h3>
                                </div>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowInstructions((value) => !value)
                                    }
                                    className="text-[10px] font-bold text-[#EB455F]"
                                >
                                    {showInstructions
                                        ? "Hide details"
                                        : "View instructions"}
                                </button>
                            </div>

                            <div className="p-4 sm:p-6">
                                {currentData.questionGroup?.passage && (
                                    <div className="mb-5 rounded-xl bg-[var(--surface-bg)] p-4">
                                        <PassageContent
                                            passage={
                                                currentData.questionGroup.passage
                                            }
                                        />
                                    </div>
                                )}

                                {currentPart?.instructions && (
                                    <div className="mb-4 text-sm leading-6 text-[var(--text-secondary)]">
                                        <ContentText
                                            value={currentPart.instructions}
                                        />
                                    </div>
                                )}

                                {currentData.questionGroup?.instructions && (
                                    <div className="mb-4 text-sm leading-6 text-[var(--text-secondary)]">
                                        <ContentText
                                            value={
                                                currentData.questionGroup.instructions
                                            }
                                        />
                                    </div>
                                )}

                                {showInstructions && (
                                    <div className="mb-4 rounded-xl border border-[#F1DDE2] bg-[#FFF7F8] p-4 dark:bg-[#30232D]">
                                        <p className="text-xs font-extrabold text-[#EB455F]">
                                            Important instructions
                                        </p>

                                        <p className={`mt-2 text-xs leading-5 ${mutedText}`}>
                                            Read each question carefully and
                                            review your answers before submitting.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </section>

                        <section className={`${cardClass} overflow-hidden`}>
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] px-4 py-3 sm:px-5">
                                <div>
                                    <p className={`text-[10px] font-semibold ${mutedText}`}>
                                        QUESTION {currentQuestion + 1} OF {totalQuestions}
                                    </p>

                                    <h3 className="mt-1 text-sm font-extrabold">
                                        {questionText}
                                    </h3>
                                </div>

                                <button
                                    type="button"
                                    onClick={toggleFlag}
                                    className={`${buttonBase} border px-3 py-2 text-[10px] font-bold ${
                                        flagged.includes(currentData.id)
                                            ? "border-[#EB455F] bg-[#FFF0F3] text-[#EB455F]"
                                            : "border-[var(--border-color)] text-[var(--text-secondary)]"
                                    }`}
                                >
                                    <Flag
                                        size={14}
                                        fill={
                                            flagged.includes(currentData.id)
                                                ? "currentColor"
                                                : "none"
                                        }
                                    />

                                    {flagged.includes(currentData.id)
                                        ? "Flagged"
                                        : "Flag for review"}
                                </button>
                            </div>

                            <div className="p-4 sm:p-6">
                                {instruction && (
                                    <p className={`mb-4 text-xs ${mutedText}`}>
                                        <ContentText value={instruction} />
                                    </p>
                                )}

                                {[
                                    "SENTENCE_COMPLETION",
                                    "SUMMARY_COMPLETION",
                                    "NOTE_COMPLETION",
                                    "FORM_COMPLETION",
                                    "TABLE_COMPLETION",
                                    "FLOW_CHART_COMPLETION",
                                    "GAP_FILL",
                                    "SHORT_ANSWER",
                                ].includes(questionType) && (
                                    <div className="mb-4 rounded-xl bg-[var(--surface-bg)] p-4 text-sm leading-7">
                                        <ContentText
                                            value={
                                                content.text ||
                                                content.sentence ||
                                                content.summary ||
                                                content.statement ||
                                                questionText
                                            }
                                        />
                                    </div>
                                )}

                                {renderAnswerInput()}

                                {savingQuestion === currentData.id && (
                                    <p className="mt-3 text-[10px] font-semibold text-[#E8A12C]">
                                        Saving answer...
                                    </p>
                                )}

                                {saveError && (
                                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FFF0F3] p-3 text-xs text-[#EB455F]">
                                        <span>{saveError}</span>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                saveAnswer(
                                                    currentData.id,
                                                    latestAnswersRef.current[
                                                        currentData.id
                                                    ]
                                                ).catch(() => undefined)
                                            }
                                            className="font-bold underline"
                                        >
                                            Retry save
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-between gap-3 border-t border-[var(--border-color)] bg-[var(--surface-bg)] px-4 py-3 sm:px-5">
                                <button
                                    type="button"
                                    onClick={previousQuestion}
                                    disabled={currentQuestion === 0}
                                    className={`${buttonBase} border border-[var(--border-color)] bg-[var(--card-bg)] px-3 py-2.5 text-xs font-bold`}
                                >
                                    <ChevronLeft size={16} />
                                    <span className="hidden sm:inline">
                                        Previous
                                    </span>
                                </button>

                                <span className={`text-[10px] font-semibold ${mutedText}`}>
                                    {answeredCount} / {totalQuestions} answered
                                </span>

                                <button
                                    type="button"
                                    onClick={nextQuestion}
                                    disabled={
                                        currentQuestion === totalQuestions - 1
                                    }
                                    className={`${buttonBase} bg-[#EB455F] px-3 py-2.5 text-xs font-bold text-white`}
                                >
                                    <span className="hidden sm:inline">
                                        Next question
                                    </span>

                                    <span className="sm:hidden">
                                        Next
                                    </span>

                                    <ChevronRight size={16} />
                                </button>
                            </div>
                        </section>

                        {showMobilePalette && (
                            <section className={`${cardClass} p-4 lg:hidden`}>
                                <QuestionPalette
                                    questions={questions}
                                    current={currentQuestion}
                                    getStatus={getQuestionStatus}
                                    onSelect={goToQuestion}
                                />
                            </section>
                        )}
                    </div>

                    <aside className="hidden min-w-0 space-y-5 lg:block">
                        <section className={`${cardClass} p-4 sm:p-5`}>
                            <div className="mb-4 flex items-center justify-between">
                                <div>
                                    <h3 className="text-sm font-extrabold">
                                        Question palette
                                    </h3>

                                    <p className={`mt-1 text-[10px] ${mutedText}`}>
                                        Navigate between questions
                                    </p>
                                </div>

                                <MoreHorizontal
                                    size={19}
                                    className={mutedText}
                                />
                            </div>

                            <QuestionPalette
                                questions={questions}
                                current={currentQuestion}
                                getStatus={getQuestionStatus}
                                onSelect={goToQuestion}
                            />

                            <div className="mt-5 space-y-2 border-t border-[var(--border-color)] pt-4">
                                <Legend
                                    color="bg-[#EB455F]"
                                    label="Current question"
                                />

                                <Legend
                                    color="bg-[#16A37A]"
                                    label="Answered"
                                />

                                <Legend
                                    color="bg-[#E8A12C]"
                                    label="Flagged"
                                />

                                <Legend
                                    color="bg-[var(--surface-bg)]"
                                    label="Not answered"
                                />
                            </div>

                            <div className="mt-5 rounded-xl bg-[var(--surface-bg)] p-3">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-bold">
                                        Completion
                                    </span>

                                    <span className="font-extrabold text-[#EB455F]">
                                        {progress}%
                                    </span>
                                </div>

                                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--border-color)]">
                                    <div
                                        className="h-full rounded-full bg-[#EB455F]"
                                        style={{ width: `${progress}%` }}
                                    />
                                </div>

                                <p className={`mt-2 text-[10px] ${mutedText}`}>
                                    {totalQuestions - answeredCount} questions
                                    remaining
                                </p>
                            </div>
                        </section>

                        <section className={`${cardClass} overflow-hidden`}>
                            <div className="border-b border-[var(--border-color)] p-4">
                                <h3 className="text-sm font-extrabold">
                                    Exam tools
                                </h3>

                                <p className={`mt-1 text-[10px] ${mutedText}`}>
                                    Tools available during your exam
                                </p>
                            </div>

                            <div className="grid grid-cols-3 gap-2 p-3">
                                {[
                                    {
                                        id: "QUESTIONS",
                                        label: "Questions",
                                        icon: FileText,
                                    },
                                    {
                                        id: "NOTES",
                                        label: "Notes",
                                        icon: PenLine,
                                    },
                                    {
                                        id: "CALCULATOR",
                                        label: "Calculator",
                                        icon: Calculator,
                                    },
                                ].map((tool) => {
                                    const Icon = tool.icon;
                                    const active = activeTool === tool.id;

                                    return (
                                        <button
                                            key={tool.id}
                                            type="button"
                                            onClick={() =>
                                                setActiveTool(tool.id)
                                            }
                                            className={`flex flex-col items-center gap-2 rounded-xl p-3 text-[10px] font-bold ${
                                                active
                                                    ? "bg-[#FFF0F3] text-[#EB455F] dark:bg-[#402a32]"
                                                    : "text-[var(--text-secondary)] hover:bg-[var(--surface-bg)]"
                                            }`}
                                        >
                                            <Icon size={19} />
                                            {tool.label}
                                        </button>
                                    );
                                })}
                            </div>

                            {activeTool === "QUESTIONS" && (
                                <div className="border-t border-[var(--border-color)] p-4">
                                    <p className={`text-xs leading-5 ${mutedText}`}>
                                        Select a question number to move
                                        through your exam.
                                    </p>
                                </div>
                            )}

                            {activeTool === "NOTES" && (
                                <div className="border-t border-[var(--border-color)] p-4">
                                    <label className="mb-2 block text-xs font-bold">
                                        Your notes
                                    </label>

                                    <textarea
                                        value={notes}
                                        onChange={(event) =>
                                            setNotes(event.target.value)
                                        }
                                        rows={5}
                                        placeholder="Write your notes here..."
                                        className="w-full resize-none rounded-xl border border-[var(--border-color)] bg-[var(--input-bg)] p-3 text-xs outline-none"
                                    />
                                </div>
                            )}

                            {activeTool === "CALCULATOR" && (
                                <div className="border-t border-[var(--border-color)] p-4">
                                    <input
                                        value={calculatorValue}
                                        onChange={(event) =>
                                            setCalculatorValue(
                                                event.target.value
                                            )
                                        }
                                        placeholder="Calculator display"
                                        className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--input-bg)] p-3 text-right text-sm font-bold outline-none"
                                    />

                                    <p className={`mt-2 text-[10px] ${mutedText}`}>
                                        Calculator display
                                    </p>
                                </div>
                            )}
                        </section>

                        <section className="rounded-2xl border border-[#F1DDE2] bg-[#FFF7F8] p-4 dark:border-[#593440] dark:bg-[#30232D]">
                            <div className="flex items-center gap-2 text-[#EB455F]">
                                <Clock3 size={17} />

                                <h3 className="text-xs font-extrabold">
                                    Exam reminder
                                </h3>
                            </div>

                            <p className="mt-2 text-[11px] leading-5 text-[var(--text-secondary)]">
                                Review your flagged questions before
                                submitting your exam.
                            </p>

                            <div className="mt-3 flex items-center justify-between text-[10px]">
                                <span className={mutedText}>
                                    Flagged questions
                                </span>

                                <span className="font-extrabold text-[#EB455F]">
                                    {flaggedCount}
                                </span>
                            </div>
                        </section>
                    </aside>
                </div>

                <section className={`${cardClass} mt-5 flex flex-wrap items-center justify-between gap-3 p-3 sm:px-5`}>
                    <div className="flex flex-wrap items-center gap-4">
                        <Legend
                            color="bg-[#16A37A]"
                            label={`${answeredCount} Answered`}
                        />

                        <Legend
                            color="bg-[#E8A12C]"
                            label={`${flaggedCount} Flagged`}
                        />

                        <Legend
                            color="bg-[#A5A1AC]"
                            label={`${totalQuestions - answeredCount} Unanswered`}
                        />
                    </div>

                    <span className={`text-[10px] font-semibold ${mutedText}`}>
                        <CheckCircle2
                            size={13}
                            className="mr-1 inline text-[#16A37A]"
                        />

                        {submitted ? "Submitted" : "Connected to server"}
                    </span>
                </section>

                <footer className="py-5 text-center">
                    <p className={`text-[10px] ${mutedText}`}>
                        Equilx IELTS · Prepare with purpose
                    </p>
                </footer>
            </main>

            {showSubmitModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--card-bg)] shadow-2xl dark:bg-[#211b22]">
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
                                onClick={() =>
                                    setShowSubmitModal(false)
                                }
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
                                    You still have{" "}
                                    {totalQuestions - answeredCount}{" "}
                                    unanswered questions.
                                </div>
                            )}

                            <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowSubmitModal(false)
                                    }
                                    className={`${buttonBase} flex-1 border border-[var(--border-color)] px-4 py-3 text-xs font-bold`}
                                >
                                    Review answers
                                </button>

                                <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={() => handleSubmit(false)}
                                    className={`${buttonBase} flex-1 bg-[#EB455F] px-4 py-3 text-xs font-bold text-white`}
                                >
                                    {submitting
                                        ? "Submitting..."
                                        : "Confirm submission"}

                                    <ArrowRight size={15} />
                                </button>
                            </div>

                            {saveError && (
                                <p className="text-xs text-[#EB455F]">
                                    {saveError}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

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
    return (
        <div className="space-y-3 text-sm leading-7 text-[var(--text-secondary)]">
            <ContentText value={passage} />
        </div>
    );
}

function QuestionPalette({
    questions,
    current,
    getStatus,
    onSelect,
}) {
    return (
        <div className="grid grid-cols-5 gap-2">
            {questions.map((question, index) => {
                const status = getStatus(index);

                const styles = {
                    current:
                        "border-[#EB455F] bg-[#EB455F] text-white",
                    answered:
                        "border-[#16A37A] bg-[#16A37A] text-white",
                    flagged:
                        "border-[#E8A12C] bg-[#FFF6E7] text-[#A66A0A]",
                    unanswered:
                        "border-[var(--border-color)] bg-[var(--surface-bg)] text-[var(--text-secondary)]",
                };

                return (
                    <button
                        key={question.id}
                        type="button"
                        onClick={() => onSelect(index)}
                        aria-label={`Go to question ${index + 1}`}
                        aria-current={
                            index === current ? "step" : undefined
                        }
                        className={`relative flex h-10 items-center justify-center rounded-xl border text-xs font-extrabold ${styles[status]}`}
                    >
                        {question.questionNumber || index + 1}

                        {status === "flagged" && (
                            <Flag
                                size={10}
                                className="absolute right-1 top-1"
                            />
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
            <span
                className={`h-2.5 w-2.5 shrink-0 rounded-sm ${color}`}
            />

            <span className="text-[10px] font-medium text-[var(--text-secondary)]">
                {label}
            </span>
        </div>
    );
}

function SummaryBox({ label, value, color }) {
    return (
        <div className="rounded-xl bg-[var(--surface-bg)] p-3 text-center">
            <p className={`text-xl font-black ${color}`}>
                {value}
            </p>

            <p className={`mt-1 text-[10px] font-semibold ${mutedText}`}>
                {label}
            </p>
        </div>
    );
}
