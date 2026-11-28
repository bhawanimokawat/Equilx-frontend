
import React, { useMemo, useState, useEffect } from "react";
import {
    X,
    Users,
    UserRound,
    MessageCircle,
    Loader2,
    Search,
    Check,
    AlertCircle,
    RefreshCw,
} from "lucide-react";

const NewConversationModal = ({
    isOpen,
    onClose,
    onCreateDirect,
    onCreateGroup,
    canCreateDirect = true,
    canCreateGroup = true,
    loading = false,
    members = [],
    membersLoading = false,
    membersError = "",
    onRetryMembers,
    currentUserId,
}) => {
    const [type, setType] = useState(
        canCreateDirect ? "DIRECT" : "GROUP"
    );

    const [search, setSearch] = useState("");
    const [recipientUserId, setRecipientUserId] = useState("");
    const [title, setTitle] = useState("");
    const [participantIds, setParticipantIds] = useState([]);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!isOpen) return;

        setType(canCreateDirect ? "DIRECT" : "GROUP");
        setSearch("");
        setRecipientUserId("");
        setTitle("");
        setParticipantIds([]);
        setError("");
    }, [isOpen, canCreateDirect]);

    const getMemberId = (member) =>
        member.userId || member.user?.id;

    const getMemberName = (member) =>
        member.user?.profile?.name ||
        member.profile?.name ||
        member.name ||
        member.user?.email ||
        member.email ||
        "Institute Member";

    const getMemberEmail = (member) =>
        member.user?.email || member.email || "";

    const availableMembers = useMemo(() => {
        return members.filter((member) => {
            const memberId = getMemberId(member);

            return (
                memberId &&
                memberId !== currentUserId &&
                member.status === "ACTIVE" &&
                member.user?.isActive !== false
            );
        });
    }, [members, currentUserId]);

    const filteredMembers = useMemo(() => {
        const query = search.trim().toLowerCase();

        if (!query) return availableMembers;

        return availableMembers.filter((member) => {
            const name = getMemberName(member).toLowerCase();
            const email = getMemberEmail(member).toLowerCase();

            return (
                name.includes(query) ||
                email.includes(query)
            );
        });
    }, [availableMembers, search]);

    const selectedMembers = useMemo(() => {
        return availableMembers.filter((member) =>
            participantIds.includes(getMemberId(member))
        );
    }, [availableMembers, participantIds]);

    if (!isOpen) return null;

    const toggleParticipant = (memberId) => {
        setParticipantIds((previous) =>
            previous.includes(memberId)
                ? previous.filter((id) => id !== memberId)
                : [...previous, memberId]
        );

        setError("");
    };

    const resetAndClose = () => {
        if (loading) return;

        setSearch("");
        setRecipientUserId("");
        setTitle("");
        setParticipantIds([]);
        setError("");

        onClose?.();
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        try {
            if (type === "DIRECT") {
                if (!canCreateDirect) {
                    setError("You cannot create direct conversations.");
                    return;
                }

                if (!recipientUserId) {
                    setError("Please select a member.");
                    return;
                }

                await onCreateDirect?.({
                    recipientUserId,
                });

                return;
            }

            if (!canCreateGroup) {
                setError("You cannot create group conversations.");
                return;
            }

            if (title.trim().length < 2) {
                setError("Group name must contain at least 2 characters.");
                return;
            }

            if (participantIds.length === 0) {
                setError("Please select at least one participant.");
                return;
            }

            if (participantIds.length > 100) {
                setError("You can select a maximum of 100 participants.");
                return;
            }

            await onCreateGroup?.({
                title: title.trim(),
                participantIds: [...new Set(participantIds)],
            });
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Something went wrong. Please try again."
            );
        }
    };

    const renderMemberList = (selectionType) => (
        <div className="space-y-2">
            <div className="relative">
                <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                />

                <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by name or email..."
                    className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--input-bg)] py-3 pl-10 pr-4 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--primary-color)]"
                />
            </div>

            {membersLoading ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] p-8 text-sm text-[var(--text-secondary)]">
                    <Loader2 size={18} className="animate-spin" />
                    Loading institute members...
                </div>
            ) : membersError ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
                    <div className="flex items-start gap-2 text-sm text-red-600 dark:text-red-400">
                        <AlertCircle size={18} className="mt-0.5 shrink-0" />
                        <p>{membersError}</p>
                    </div>

                    <button
                        type="button"
                        onClick={onRetryMembers}
                        className="mt-3 flex items-center gap-2 text-sm font-semibold text-[var(--primary-color)]"
                    >
                        <RefreshCw size={14} />
                        Retry loading members
                    </button>
                </div>
            ) : availableMembers.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border-color)] p-7 text-center">
                    <Users
                        size={28}
                        className="mx-auto mb-2 text-[var(--text-muted)]"
                    />

                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                        No institute members available
                    </p>

                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                        Active institute students will appear here.
                    </p>
                </div>
            ) : (
                <div className="max-h-60 space-y-1 overflow-y-auto rounded-xl border border-[var(--border-color)] p-2">
                    {filteredMembers.map((member) => {
                        const id = getMemberId(member);

                        const selected =
                            selectionType === "DIRECT"
                                ? recipientUserId === id
                                : participantIds.includes(id);

                        const name = getMemberName(member);

                        return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => {
                                    if (selectionType === "DIRECT") {
                                        setRecipientUserId(id);
                                        setError("");
                                    } else {
                                        toggleParticipant(id);
                                    }
                                }}
                                className={`flex w-full items-center gap-3 rounded-lg p-3 text-left transition ${
                                    selected
                                        ? "bg-[var(--primary-soft)]"
                                        : "hover:bg-[var(--surface-bg)]"
                                }`}
                            >
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--primary-soft)] text-sm font-bold text-[var(--primary-color)]">
                                    {member.user?.profile?.avatarUrl ? (
                                        <img
                                            src={member.user.profile.avatarUrl}
                                            alt={name}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        name.charAt(0).toUpperCase()
                                    )}
                                </div>

                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                                        {name}
                                    </p>

                                    <p className="truncate text-xs text-[var(--text-muted)]">
                                        {getMemberEmail(member)}
                                    </p>
                                </div>

                                <div
                                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                        selected
                                            ? "border-[var(--primary-color)] bg-[var(--primary-color)] text-white"
                                            : "border-[var(--border-color)]"
                                    }`}
                                >
                                    {selected && <Check size={13} />}
                                </div>
                            </button>
                        );
                    })}

                    {filteredMembers.length === 0 && (
                        <p className="p-4 text-center text-sm text-[var(--text-muted)]">
                            No members match your search.
                        </p>
                    )}
                </div>
            )}
        </div>
    );

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-5"
            onMouseDown={(event) => {
                if (
                    event.target === event.currentTarget &&
                    !loading
                ) {
                    resetAndClose();
                }
            }}
        >
            <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--card-bg)] shadow-2xl">

                {/* HEADER */}

                <div className="flex shrink-0 items-center justify-between border-b border-[var(--border-color)] px-5 py-4">
                    <div>
                        <h2 className="text-lg font-bold text-[var(--text-primary)]">
                            New Conversation
                        </h2>

                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                            Connect with your institute members
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={resetAndClose}
                        disabled={loading}
                        className="rounded-lg p-2 text-[var(--text-muted)] transition hover:bg-[var(--surface-bg)] disabled:opacity-40"
                        aria-label="Close modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="min-h-0 space-y-5 overflow-y-auto p-5"
                >

                    {/* TYPE SELECTOR */}

                    <div className="grid grid-cols-2 gap-3">
                        {canCreateDirect && (
                            <button
                                type="button"
                                onClick={() => {
                                    setType("DIRECT");
                                    setSearch("");
                                    setRecipientUserId("");
                                    setError("");
                                }}
                                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                                    type === "DIRECT"
                                        ? "border-[var(--primary-color)] bg-[var(--primary-soft)] text-[var(--primary-color)]"
                                        : "border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--surface-bg)]"
                                }`}
                            >
                                <UserRound size={18} />
                                Direct Chat
                            </button>
                        )}

                        {canCreateGroup && (
                            <button
                                type="button"
                                onClick={() => {
                                    setType("GROUP");
                                    setSearch("");
                                    setError("");
                                }}
                                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                                    type === "GROUP"
                                        ? "border-[var(--primary-color)] bg-[var(--primary-soft)] text-[var(--primary-color)]"
                                        : "border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--surface-bg)]"
                                }`}
                            >
                                <Users size={18} />
                                Group Chat
                            </button>
                        )}
                    </div>

                    {/* DIRECT CHAT */}

                    {type === "DIRECT" && canCreateDirect && (
                        <div className="space-y-3">
                            <label className="block text-sm font-semibold text-[var(--text-primary)]">
                                Select a member
                            </label>

                            {renderMemberList("DIRECT")}

                            {recipientUserId && (
                                <div className="rounded-lg bg-[var(--primary-soft)] px-3 py-2 text-xs font-medium text-[var(--primary-color)]">
                                    Member selected
                                </div>
                            )}
                        </div>
                    )}

                    {/* GROUP CHAT */}

                    {type === "GROUP" && canCreateGroup && (
                        <div className="space-y-4">
                            <div>
                                <label className="mb-2 block text-sm font-semibold text-[var(--text-primary)]">
                                    Group Name
                                </label>

                                <input
                                    value={title}
                                    onChange={(event) =>
                                        setTitle(event.target.value)
                                    }
                                    placeholder="e.g. IELTS Batch Discussion"
                                    minLength={2}
                                    maxLength={150}
                                    required
                                    className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--input-bg)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--primary-color)]"
                                />
                            </div>

                            <div>
                                <div className="mb-2 flex items-center justify-between">
                                    <label className="text-sm font-semibold text-[var(--text-primary)]">
                                        Select Participants
                                    </label>

                                    <span className="text-xs font-semibold text-[var(--primary-color)]">
                                        {participantIds.length} selected
                                    </span>
                                </div>

                                {renderMemberList("GROUP")}
                            </div>

                            {selectedMembers.length > 0 && (
                                <div className="space-y-2">
                                    <p className="text-xs font-semibold text-[var(--text-secondary)]">
                                        Selected members
                                    </p>

                                    <div className="flex flex-wrap gap-2">
                                        {selectedMembers.map((member) => {
                                            const id = getMemberId(member);

                                            return (
                                                <button
                                                    key={id}
                                                    type="button"
                                                    onClick={() =>
                                                        toggleParticipant(id)
                                                    }
                                                    className="flex items-center gap-2 rounded-full bg-[var(--primary-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--primary-color)]"
                                                >
                                                    {getMemberName(member)}
                                                    <X size={13} />
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* ERROR */}

                    {error && (
                        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-400">
                            {error}
                        </p>
                    )}

                    {/* ACTIONS */}

                    <div className="flex justify-end gap-3 border-t border-[var(--border-color)] pt-4">
                        <button
                            type="button"
                            onClick={resetAndClose}
                            disabled={loading}
                            className="rounded-xl border border-[var(--border-color)] px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--surface-bg)] disabled:opacity-40"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={
                                loading ||
                                membersLoading ||
                                (type === "DIRECT" &&
                                    (!canCreateDirect || !recipientUserId)) ||
                                (type === "GROUP" &&
                                    (!canCreateGroup ||
                                        title.trim().length < 2 ||
                                        participantIds.length === 0))
                            }
                            className="flex items-center gap-2 rounded-xl bg-[var(--primary-color)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {loading ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <MessageCircle size={16} />
                            )}

                            {type === "GROUP"
                                ? "Create Group"
                                : "Start Chat"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default NewConversationModal;
