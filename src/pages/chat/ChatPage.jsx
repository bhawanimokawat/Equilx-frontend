
import React, {
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { useLocation } from "react-router-dom";

import {
    MessageCircle,
    Circle,
    Users,
    Plus,
    AlertCircle,
    RefreshCw,
} from "lucide-react";

import {
    getConversationDisplayName,
    getLastMessage,
    getMessagePreview,
} from "../../services/chat/chatUtils";

import AuthContext from "../../context/AuthContext";
import chatService from "../../services/chat/chatService";
import studentService from "../../services/insitute/studentService";

// ==================================================
// ROLE-BASED SIDEBAR AND NAVBAR IMPORTS
// ==================================================

// Institute
import InstituteSidebar from "../institute/Sidebar";
import InstituteNavbar from "../institute/Navbar";

// Student - Change paths if your filenames differ
import StudentSidebar from "../student/Sidebar";
import StudentNavbar from "../student/Navbar";

// Trainer - Change paths if your filenames differ
import TrainerSidebar from "../trainer/Sidebar";
import TrainerNavbar from "../trainer/Navbar";

// Chat Components
import ChatSidebar from "./components/ChatSidebar";
import ConversationPanel from "./components/ConversationPanel";
import NewConversationModal from "./components/NewConversationModal";

// ==================================================
// HELPERS
// ==================================================

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error?.message ||
    error?.message ||
    "Something went wrong. Please try again.";

// ==================================================
// CHAT PAGE
// ==================================================

export default function ChatPage() {
    const { user, memberships, role } = useContext(AuthContext);
    const location = useLocation();

    // ==================================================
    // ACTIVE MEMBERSHIP
    // ==================================================

    const activeMembership = useMemo(() => {
        const active =
            memberships?.filter(
                (membership) => membership.status === "ACTIVE"
            ) || [];

        const roleMap = {
            STUDENT: "INSTITUTE_STUDENT",
            TRAINER: "TRAINER",
            INSTITUTE_ADMIN: "INSTITUTE_ADMIN",
        };

        const expectedRole = roleMap[role] || role;

        const matchingMembership = active.find(
            (membership) => membership.role === expectedRole
        );

        return (
            matchingMembership ||
            (active.length === 1 ? active[0] : null)
        );
    }, [memberships, role]);

    const membershipRole = activeMembership?.role;

    const instituteId = activeMembership?.instituteId || null;

    // ==================================================
    // DETERMINE CURRENT ROLE
    // ==================================================

    const currentRole = useMemo(() => {
        // Active membership has priority
        if (membershipRole) {
            return membershipRole;
        }

        // AuthContext role fallback
        if (role === "STUDENT") {
            return "STUDENT";
        }

        if (role === "TRAINER") {
            return "TRAINER";
        }

        if (role === "INSTITUTE_ADMIN") {
            return "INSTITUTE_ADMIN";
        }

        // Route fallback
        if (location.pathname.startsWith("/trainer/")) {
            return "TRAINER";
        }

        if (location.pathname.startsWith("/institute/")) {
            return "INSTITUTE_ADMIN";
        }

        if (location.pathname.startsWith("/student/")) {
            return "STUDENT";
        }

        return "STUDENT";
    }, [membershipRole, role, location.pathname]);

    // ==================================================
    // ROLE-BASED LAYOUT
    // ==================================================

    const layoutConfig = {
        STUDENT: {
            Sidebar: StudentSidebar,
            Navbar: StudentNavbar,
        },

        INSTITUTE_STUDENT: {
            Sidebar: StudentSidebar,
            Navbar: StudentNavbar,
        },

        INSTITUTE_ADMIN: {
            Sidebar: InstituteSidebar,
            Navbar: InstituteNavbar,
        },

        TRAINER: {
            Sidebar: TrainerSidebar,
            Navbar: TrainerNavbar,
        },
    };

    const currentLayout =
        layoutConfig[currentRole] || layoutConfig.STUDENT;

    const ActiveSidebar = currentLayout.Sidebar;
    const ActiveNavbar = currentLayout.Navbar;

    // ==================================================
    // PERMISSIONS
    // ==================================================

    const canCreateDirect = [
        "INSTITUTE_ADMIN",
        "TRAINER",
        "INSTITUTE_STUDENT",
    ].includes(membershipRole);

    const canCreateGroup = [
        "INSTITUTE_ADMIN",
        "TRAINER",
    ].includes(membershipRole);

    const canCreateConversation =
        canCreateDirect || canCreateGroup;

    // ==================================================
    // PAGE LABELS
    // ==================================================

    const pageSubtitle =
        currentRole === "INSTITUTE_ADMIN"
            ? "Institute Communication"
            : currentRole === "TRAINER"
                ? "Trainer Communication"
                : "Student Communication";

    const pageDescription =
        currentRole === "INSTITUTE_ADMIN"
            ? "Stay connected with your institute members."
            : currentRole === "TRAINER"
                ? "Stay connected with your students and institute members."
                : "Stay connected with your institute members.";

    // ==================================================
    // STATE
    // ==================================================

    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
    const [newConversationOpen, setNewConversationOpen] = useState(false);

    const [activeFilter, setActiveFilter] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");

    const [conversations, setConversations] = useState([]);
    const [selectedConversation, setSelectedConversation] = useState(null);

    const [messages, setMessages] = useState([]);

    const [members, setMembers] = useState([]);
    const [membersLoading, setMembersLoading] = useState(false);
    const [membersError, setMembersError] = useState("");

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [messagesLoading, setMessagesLoading] = useState(false);
    const [sendingMessage, setSendingMessage] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);

    const [error, setError] = useState("");
    const [messagesError, setMessagesError] = useState("");

    const messageRequestRef = useRef(0);

    // ==================================================
    // LOAD INSTITUTE MEMBERS
    // ==================================================

    const loadMembers = useCallback(async () => {
        if (!instituteId) {
            setMembers([]);
            setMembersError("");
            setMembersLoading(false);
            return;
        }

        try {
            setMembersLoading(true);
            setMembersError("");

            const response = await studentService.getStudents(
                instituteId,
                {
                    page: 1,
                    limit: 100,
                    status: "ACTIVE",
                }
            );

            const items = Array.isArray(response?.data)
                ? response.data
                : [];

            const activeMembers = items.filter((member) => {
                const memberUserId =
                    member.userId || member.user?.id;

                return (
                    member.status === "ACTIVE" &&
                    member.user?.isActive !== false &&
                    Boolean(memberUserId) &&
                    memberUserId !== user?.id
                );
            });

            setMembers(activeMembers);
        } catch (err) {
            console.error("Chat: Failed to load members:", err);

            setMembers([]);

            setMembersError(
                err.response?.data?.message ||
                err.message ||
                "Failed to load institute students."
            );
        } finally {
            setMembersLoading(false);
        }
    }, [instituteId, user?.id]);

    useEffect(() => {
        loadMembers();
    }, [loadMembers]);

    // ==================================================
    // FILTERED CONVERSATIONS
    // ==================================================

    const filteredConversations = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        return conversations.filter((conversation) => {
            const isArchived = conversation.status === "ARCHIVED";
            const isGroup = conversation.type === "GROUP";

            if (activeFilter === "groups" && !isGroup) {
                return false;
            }

            if (activeFilter === "archived" && !isArchived) {
                return false;
            }

            if (
                activeFilter !== "archived" &&
                activeFilter !== "unread" &&
                isArchived
            ) {
                return false;
            }

            // Backend unread count is not available yet.
            if (activeFilter === "unread") {
                return false;
            }

            if (query) {
                const name = getConversationDisplayName(
                    conversation,
                    user?.id
                );

                const lastMessage = getLastMessage(conversation);

                const preview = lastMessage
                    ? getMessagePreview(lastMessage)
                    : "";

                const searchableText = [
                    name,
                    conversation.title,
                    conversation.type,
                    preview,
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();

                if (!searchableText.includes(query)) {
                    return false;
                }
            }

            return true;
        });
    }, [
        conversations,
        activeFilter,
        searchQuery,
        user?.id,
    ]);

    // ==================================================
    // AUTO SELECT FIRST FILTERED CONVERSATION
    // ==================================================

    useEffect(() => {
        setSelectedConversation((current) => {
            if (current) {
                const updatedConversation = filteredConversations.find(
                    (item) => item.id === current.id
                );

                if (updatedConversation) {
                    return updatedConversation;
                }
            }

            return filteredConversations[0] || null;
        });
    }, [filteredConversations]);

    // ==================================================
    // LOAD CONVERSATIONS
    // ==================================================

    const loadConversations = useCallback(
        async (isRefresh = false) => {
            if (!instituteId) {
                setConversations([]);
                setLoading(false);
                setRefreshing(false);

                setError(
                    "No active institute membership found for your account."
                );

                return;
            }

            try {
                if (isRefresh) {
                    setRefreshing(true);
                } else {
                    setLoading(true);
                }

                setError("");

                const response = await chatService.listConversations(
                    instituteId,
                    {
                        page: 1,
                        limit: 50,
                    }
                );

                const items = response?.data?.items || [];

                setConversations(items);
            } catch (err) {
                setError(getErrorMessage(err));
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [instituteId]
    );

    useEffect(() => {
        loadConversations();
    }, [loadConversations]);

    // ==================================================
    // LOAD MESSAGES
    // ==================================================

    const loadMessages = useCallback(async () => {
        const conversationId = selectedConversation?.id;

        if (!instituteId || !conversationId) {
            setMessages([]);
            setMessagesError("");
            setMessagesLoading(false);
            return;
        }

        const requestId = ++messageRequestRef.current;

        try {
            setMessagesLoading(true);
            setMessagesError("");

            const response = await chatService.listMessages(
                instituteId,
                conversationId,
                { limit: 30 }
            );

            if (requestId !== messageRequestRef.current) {
                return;
            }

            const items = response?.data?.items || [];

            setMessages(items);
        } catch (err) {
            if (requestId !== messageRequestRef.current) {
                return;
            }

            setMessagesError(getErrorMessage(err));
        } finally {
            if (requestId === messageRequestRef.current) {
                setMessagesLoading(false);
            }
        }
    }, [instituteId, selectedConversation?.id]);

    useEffect(() => {
        setMessages([]);
        setMessagesError("");

        loadMessages();

        return () => {
            messageRequestRef.current += 1;
        };
    }, [loadMessages]);

    // ==================================================
    // SELECT CONVERSATION
    // ==================================================

    const handleSelectConversation = (conversation) => {
        setSelectedConversation(conversation);
        setMobileSidebarOpen(false);
    };

    // ==================================================
    // SEND MESSAGE
    // ==================================================

    const handleSendMessage = async (content) => {
        if (
            !content?.trim() ||
            !instituteId ||
            !selectedConversation?.id ||
            sendingMessage
        ) {
            return;
        }

        try {
            setSendingMessage(true);
            setMessagesError("");

            await chatService.sendMessage(
                instituteId,
                selectedConversation.id,
                {
                    content: content.trim(),
                    clientMessageId: crypto.randomUUID(),
                }
            );

            await loadMessages();
            await loadConversations(true);
        } catch (err) {
            const errorMessage = getErrorMessage(err);

            setMessagesError(errorMessage);

            throw err;
        } finally {
            setSendingMessage(false);
        }
    };

    // ==================================================
    // EDIT MESSAGE
    // ==================================================

    const handleEditMessage = async (message) => {
        if (!instituteId || !selectedConversation?.id || !message?.id) {
            return;
        }

        const updatedContent = window.prompt(
            "Edit your message:",
            message.content
        );

        if (
            updatedContent === null ||
            !updatedContent.trim() ||
            updatedContent.trim() === message.content
        ) {
            return;
        }

        try {
            setMessagesError("");

            await chatService.editMessage(
                instituteId,
                selectedConversation.id,
                message.id,
                {
                    content: updatedContent.trim(),
                }
            );

            await loadMessages();
        } catch (err) {
            setMessagesError(getErrorMessage(err));
        }
    };

    // ==================================================
    // DELETE MESSAGE
    // ==================================================

    const handleDeleteMessage = async (message) => {
        if (!instituteId || !selectedConversation?.id || !message?.id) {
            return;
        }

        const confirmed = window.confirm(
            "Are you sure you want to delete this message?"
        );

        if (!confirmed) return;

        try {
            setMessagesError("");

            await chatService.deleteMessage(
                instituteId,
                selectedConversation.id,
                message.id
            );

            await loadMessages();
        } catch (err) {
            setMessagesError(getErrorMessage(err));
        }
    };

    // ==================================================
    // CREATE DIRECT CONVERSATION
    // ==================================================

    const handleCreateDirect = async (payload) => {
        if (!instituteId) {
            setError("Institute information is not available.");
            return;
        }

        try {
            setActionLoading(true);
            setError("");

            const requestPayload =
                typeof payload === "string"
                    ? { recipientUserId: payload }
                    : payload;

            if (!requestPayload?.recipientUserId) {
                throw new Error("Please select a valid user.");
            }

            const response = await chatService.createDirectConversation(
                instituteId,
                {
                    recipientUserId: requestPayload.recipientUserId,
                }
            );

            const createdConversation =
                response?.data?.conversation ||
                response?.data;

            setNewConversationOpen(false);
            setMobileSidebarOpen(false);

            if (createdConversation?.id) {
                setConversations((previous) => {
                    const exists = previous.some(
                        (item) => item.id === createdConversation.id
                    );

                    return exists
                        ? previous.map((item) =>
                            item.id === createdConversation.id
                                ? createdConversation
                                : item
                        )
                        : [createdConversation, ...previous];
                });

                setSelectedConversation(createdConversation);
                setActiveFilter("all");
                setSearchQuery("");
            } else {
                await loadConversations(true);
            }
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setActionLoading(false);
        }
    };

    // ==================================================
    // CREATE GROUP CONVERSATION
    // ==================================================

    const handleCreateGroup = async (payload) => {
        if (!instituteId) {
            setError("Institute information is not available.");
            return;
        }

        try {
            setActionLoading(true);
            setError("");

            if (
                !payload?.title ||
                !Array.isArray(payload?.participantIds) ||
                payload.participantIds.length === 0
            ) {
                throw new Error(
                    "Please provide a group name and participants."
                );
            }

            const response = await chatService.createGroupConversation(
                instituteId,
                {
                    title: payload.title,
                    participantIds: payload.participantIds,
                    ...(payload.batchId
                        ? { batchId: payload.batchId }
                        : {}),
                }
            );

            const createdConversation =
                response?.data?.conversation ||
                response?.data;

            setNewConversationOpen(false);
            setMobileSidebarOpen(false);

            if (createdConversation?.id) {
                setConversations((previous) => {
                    const exists = previous.some(
                        (item) => item.id === createdConversation.id
                    );

                    return exists
                        ? previous.map((item) =>
                            item.id === createdConversation.id
                                ? createdConversation
                                : item
                        )
                        : [createdConversation, ...previous];
                });

                setSelectedConversation(createdConversation);
                setActiveFilter("all");
                setSearchQuery("");
            } else {
                await loadConversations(true);
            }
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setActionLoading(false);
        }
    };

    // ==================================================
    // STATISTICS
    // ==================================================

    const stats = [
        {
            label: "Conversations",
            value: conversations.length,
            icon: MessageCircle,
            color: "bg-[var(--primary-soft)] text-[var(--primary-color)]",
        },
        {
            label: "Online Members",
            value: "—",
            icon: Circle,
            color: "bg-emerald-500/10 text-emerald-500",
        },
        {
            label: "Unread Messages",
            value: "—",
            icon: Users,
            color: "bg-sky-500/10 text-sky-500",
        },
    ];

    // ==================================================
    // RENDER
    // ==================================================

    return (
        <div className="min-h-screen bg-[var(--page-bg)]">

            {/* ROLE-BASED SIDEBAR */}

            <ActiveSidebar />

            <div className="min-w-0 lg:ml-[260px]">

                {/* ROLE-BASED NAVBAR */}

                <ActiveNavbar />

                <main className="w-full min-w-0 space-y-5 p-3 sm:p-5 lg:p-6">

                    {/* PAGE HEADER */}

                    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="min-w-0">

                            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[var(--primary-color)]">
                                <MessageCircle size={15} />
                                {pageSubtitle}
                            </p>

                            <h1 className="mt-2 text-2xl font-black tracking-tight text-[var(--text-primary)] sm:text-3xl">
                                Chat & Messages
                            </h1>

                            <p className="mt-2 text-sm text-[var(--text-secondary)]">
                                {pageDescription}
                            </p>
                        </div>

                        <div className="flex items-center gap-2">

                            <button
                                type="button"
                                onClick={() => loadConversations(true)}
                                disabled={refreshing || loading}
                                className="flex items-center justify-center rounded-xl border border-[var(--border-color)] px-3 py-3 text-sm font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--surface-bg)] disabled:opacity-50"
                                aria-label="Refresh conversations"
                            >
                                <RefreshCw
                                    size={17}
                                    className={refreshing ? "animate-spin" : ""}
                                />
                            </button>

                            {canCreateConversation && (
                                <button
                                    type="button"
                                    onClick={() => setNewConversationOpen(true)}
                                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary-color)] px-4 py-3 text-sm font-bold text-white transition hover:bg-[var(--primary-hover)] sm:w-auto"
                                >
                                    <Plus size={17} />
                                    New Chat
                                </button>
                            )}
                        </div>
                    </header>

                    {/* PAGE ERROR */}

                    {error && (
                        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">

                            <AlertCircle
                                size={19}
                                className="mt-0.5 shrink-0"
                            />

                            <div className="min-w-0 flex-1">
                                <p>{error}</p>

                                <button
                                    type="button"
                                    onClick={() => loadConversations(true)}
                                    className="mt-2 font-semibold underline"
                                >
                                    Try again
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={() => setError("")}
                                className="shrink-0 font-bold"
                                aria-label="Dismiss error"
                            >
                                ×
                            </button>
                        </div>
                    )}

                    {/* STATISTICS */}

                    <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">

                        {stats.map((stat) => {
                            const Icon = stat.icon;

                            return (
                                <article
                                    key={stat.label}
                                    className="flex items-center gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--card-bg)] p-4 shadow-sm"
                                >
                                    <div
                                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${stat.color}`}
                                    >
                                        <Icon size={20} />
                                    </div>

                                    <div>
                                        <p className="text-xl font-black text-[var(--text-primary)]">
                                            {stat.value}
                                        </p>

                                        <p className="text-xs text-[var(--text-muted)]">
                                            {stat.label}
                                        </p>
                                    </div>
                                </article>
                            );
                        })}
                    </section>

                    {/* CHAT WORKSPACE */}

                    <section className="relative flex h-[650px] min-h-[500px] max-h-[calc(100dvh-220px)] overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--card-bg)] shadow-sm">

                        {/* MOBILE OVERLAY */}

                        {mobileSidebarOpen && (
                            <button
                                type="button"
                                aria-label="Close conversations sidebar"
                                onClick={() => setMobileSidebarOpen(false)}
                                className="absolute inset-0 z-30 bg-black/40 lg:hidden"
                            />
                        )}

                        {/* CHAT SIDEBAR */}

                        <div
                            className={`
                                absolute inset-y-0 left-0 z-40 w-[min(85%,300px)]
                                border-r border-[var(--border-color)]
                                bg-[var(--card-bg)]
                                transition-transform duration-300
                                lg:relative lg:z-0 lg:w-[260px] lg:shrink-0 lg:translate-x-0
                                ${
                                    mobileSidebarOpen
                                        ? "translate-x-0"
                                        : "-translate-x-full lg:translate-x-0"
                                }
                            `}
                        >
                            <ChatSidebar
                                conversations={filteredConversations}
                                loading={loading}
                                activeFilter={activeFilter}
                                onFilterChange={setActiveFilter}
                                onNewConversation={() =>
                                    setNewConversationOpen(true)
                                }
                                onClose={() => setMobileSidebarOpen(false)}
                                canCreateConversation={canCreateConversation}
                                searchQuery={searchQuery}
                                onSearchChange={setSearchQuery}
                                selectedConversationId={selectedConversation?.id}
                                onSelectConversation={handleSelectConversation}
                                currentUserId={user?.id}
                            />
                        </div>

                        {/* CONVERSATION PANEL */}

                        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">

                            <ConversationPanel
                                conversation={selectedConversation}
                                messages={messages}
                                currentUserId={user?.id}
                                onSendMessage={handleSendMessage}
                                onEditMessage={handleEditMessage}
                                onDeleteMessage={handleDeleteMessage}
                                onBack={() => setMobileSidebarOpen(true)}
                                loading={messagesLoading}
                                sending={sendingMessage}
                                messagesError={messagesError}
                                onRetryMessages={loadMessages}
                                onRetryMembers={loadMembers}
                            />
                        </div>
                    </section>

                    {/* NEW CONVERSATION MODAL */}

                    <NewConversationModal
                        isOpen={newConversationOpen}
                        onClose={() => setNewConversationOpen(false)}
                        onCreateDirect={handleCreateDirect}
                        onCreateGroup={handleCreateGroup}
                        canCreateDirect={canCreateDirect}
                        canCreateGroup={canCreateGroup}
                        loading={actionLoading}
                        members={members}
                        membersLoading={membersLoading}
                        membersError={membersError}
                        currentUserId={user?.id}
                    />

                </main>
            </div>
        </div>
    );
}
