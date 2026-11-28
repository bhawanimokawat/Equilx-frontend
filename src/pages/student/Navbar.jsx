
import React, { useContext, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Bell,
  ChevronDown,
  UserRound,
  Settings,
  LogOut,
  X,
  Menu,
  Mail,
} from "lucide-react";

import ThemeToggle from "../../components/common/ThemeToggle";
import AuthContext from "../../context/AuthContext";

export default function Navbar({ onMenuClick }) {
  const navigate = useNavigate();
const { user, memberships = [], logout } = useContext(AuthContext);

  const [search, setSearch] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // ----------------------------------
  // DYNAMIC USER DETAILS
  // ----------------------------------

  const profile = user?.profile || {};

  const fullName =
    profile?.name ||
    user?.name ||
    user?.fullName ||
    user?.email?.split("@")[0] ||
    "Student";

  const email = user?.email || "";

  const avatarUrl =
    profile?.avatarUrl ||
    user?.avatarUrl ||
    user?.profileImage ||
    "";

  const role = useMemo(() => {
  const roles = memberships.map((membership) => membership.role);

  if (roles.includes("INSTITUTE_STUDENT")) {
    return "Institute Student";
  }

  if (roles.includes("TRAINER")) {
    return "Trainer";
  }

  if (roles.includes("INSTITUTE_ADMIN")) {
    return "Institute Admin";
  }

  if (user?.platformRole === "SUPER_ADMIN") {
    return "Super Admin";
  }

  return "Individual Student";
}, [memberships, user?.platformRole]);

  // ----------------------------------
  // SEARCH
  // ----------------------------------

  const routes = [
    {
      keywords: ["dashboard", "home"],
      path: "/student/dashboard",
    },
    {
      keywords: ["mock", "test", "exam"],
      path: "/student/mock-tests",
    },
    {
      keywords: ["resource", "book", "study material"],
      path: "/student/study-resources",
    },
    {
      keywords: ["progress", "score", "band", "result"],
      path: "/student/progress",
    },
    {
      keywords: [
        "practice",
        "reading",
        "writing",
        "listening",
      ],
      path: "/student/practice",
    },
    {
      keywords: ["setting", "profile", "account"],
      path: "/student/settings",
    },
    {
      keywords: ["feedback", "ai"],
      path: "/student/ai-feedback",
    },
    {
      keywords: ["speaking", "live"],
      path: "/student/live-speaking",
    },
    {
      keywords: ["chat", "message"],
      path: "/student/chat",
    },
    {
      keywords: ["plan", "subscription", "upgrade"],
      path: "/student/plan",
    },
  ];

  const handleSearch = (e) => {
    e.preventDefault();

    const query = search.trim().toLowerCase();

    if (!query) return;

    const match = routes.find((item) =>
      item.keywords.some((keyword) =>
        query.includes(keyword)
      )
    );

    navigate(match ? match.path : "/student/practice");

    setSearch("");
  };

  // ----------------------------------
  // LOGOUT
  // ----------------------------------

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setShowProfile(false);

    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
      setLoggingOut(false);
    }
  };

  // ----------------------------------
  // PROFILE AVATAR
  // ----------------------------------

  const Avatar = ({ size = "h-10 w-10" }) => (
    <div
      className={`${size} flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#E8ECF5] dark:border-[#3b3441] bg-[#F2F5FD] dark:bg-[#302b37] text-[#10265F] dark:text-white`}
    >
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={fullName}
          className="h-full w-full object-cover"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      ) : (
        <UserRound size={22} />
      )}
    </div>
  );

  // ----------------------------------
  // UI
  // ----------------------------------

  return (
    <header className="sticky top-0 z-30 min-h-[78px] shrink-0 border-b border-[#E8ECF5] bg-white/95 backdrop-blur-xl transition-colors duration-300 dark:border-[#393440] dark:bg-[#211e27]/95">

      <div className="flex min-h-[78px] flex-wrap items-center gap-3 px-3 py-3 sm:px-6 lg:gap-5 lg:px-7">

        {/* MOBILE MENU */}

        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E8ECF5] text-[#10265F] transition hover:bg-[#F5F7FF] dark:border-[#3b3441] dark:text-white dark:hover:bg-[#302b37] lg:hidden"
        >
          <Menu size={21} />
        </button>

        {/* SEARCH - DESKTOP AND MOBILE */}

        <form
          onSubmit={handleSearch}
          role="search"
          className="relative order-3 w-full min-w-0 md:order-none md:flex-1 md:max-w-[600px]"
        >
          <Search
            size={20}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#71809D] dark:text-[#aaa5b4]"
          />

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tests, practice, study materials..."
            aria-label="Search student resources"
            className="h-[44px] w-full rounded-[15px] border border-transparent bg-[#F2F5FD] pl-12 pr-11 text-sm text-[#10265F] outline-none transition placeholder:text-[#71809D] focus:border-[#C8D5F5] focus:bg-white dark:bg-[#19171e] dark:text-white dark:placeholder:text-[#77717f] dark:focus:border-[#ff456c] dark:focus:bg-[#25212c]"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#71809D] hover:text-[#FF2454] dark:text-[#aaa5b4]"
            >
              <X size={17} />
            </button>
          )}
        </form>

        {/* RIGHT ACTIONS */}

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3 lg:gap-4">

          {/* THEME */}

          <ThemeToggle />

          {/* NOTIFICATIONS */}

          <div className="relative">

            <button
              type="button"
              aria-label="Notifications"
              aria-expanded={showNotifications}
              onClick={() => {
                setShowNotifications((value) => !value);
                setShowProfile(false);
              }}
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#E8ECF5] text-[#10265F] transition hover:bg-[#F5F7FF] dark:border-[#3b3441] dark:text-white dark:hover:bg-[#302b37] sm:h-11 sm:w-11"
            >
              <Bell size={20} />
            </button>

            {showNotifications && (
              <div className="absolute right-0 top-[54px] z-50 w-[min(320px,calc(100vw-24px))] rounded-2xl border border-[#E8ECF5] bg-white p-4 shadow-xl dark:border-[#3b3441] dark:bg-[#211e27]">

                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-[#10265F] dark:text-white">
                    Notifications
                  </h3>

                  <button
                    type="button"
                    aria-label="Close notifications"
                    onClick={() => setShowNotifications(false)}
                    className="rounded-md p-1 text-[#71809D] hover:bg-[#F5F7FF] dark:text-[#aaa5b4] dark:hover:bg-[#302b37]"
                  >
                    <X size={17} />
                  </button>
                </div>

                <div className="flex flex-col items-center py-7 text-center">

                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F2F5FD] text-[#71809D] dark:bg-[#302b37] dark:text-[#aaa5b4]">
                    <Bell size={22} />
                  </div>

                  <p className="text-sm font-semibold text-[#10265F] dark:text-white">
                    No notifications yet
                  </p>

                  <p className="mt-1 text-xs text-[#71809D] dark:text-[#aaa5b4]">
                    Your updates and announcements will appear here.
                  </p>

                </div>
              </div>
            )}
          </div>

          {/* PROFILE */}

          <div className="relative">

            <button
              type="button"
              aria-label="Open profile menu"
              aria-expanded={showProfile}
              onClick={() => {
                setShowProfile((value) => !value);
                setShowNotifications(false);
              }}
              className="flex items-center gap-2 rounded-xl p-1.5 text-left transition hover:bg-[#F5F7FF] dark:hover:bg-[#302b37] sm:gap-3"
            >
              <Avatar />

              <div className="hidden min-w-0 sm:block">
                <p className="max-w-[150px] truncate text-[13px] font-bold text-[#10265F] dark:text-white">
                  {fullName}
                </p>

                <p className="mt-1 max-w-[150px] truncate text-[11px] text-[#506995] dark:text-[#aaa5b4]">
                  {role}
                </p>
              </div>

              <ChevronDown
                size={17}
                className={`hidden shrink-0 text-[#10265F] transition dark:text-white sm:block ${
                  showProfile ? "rotate-180" : ""
                }`}
              />
            </button>

            {showProfile && (
              <div className="absolute right-0 top-[54px] z-50 w-[min(280px,calc(100vw-24px))] rounded-2xl border border-[#E8ECF5] bg-white p-2 shadow-xl dark:border-[#3b3441] dark:bg-[#211e27]">

                {/* USER DETAILS */}

                <div className="border-b border-[#EDF0F7] px-3 py-3 dark:border-[#3b3441]">

                  <div className="flex items-center gap-3">
                    <Avatar size="h-11 w-11" />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#10265F] dark:text-white">
                        {fullName}
                      </p>

                      <p className="mt-1 truncate text-xs text-[#71809D] dark:text-[#aaa5b4]">
                        {role}
                      </p>
                    </div>
                  </div>

                  {email && (
                    <div className="mt-3 flex items-center gap-2 px-1 text-xs text-[#71809D] dark:text-[#aaa5b4]">
                      <Mail size={14} className="shrink-0" />
                      <span className="truncate">{email}</span>
                    </div>
                  )}

                </div>

                {/* MY PROFILE */}

                <button
                  type="button"
                  onClick={() => {
                    setShowProfile(false);
                    navigate("/student/settings");
                  }}
                  className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[#506995] transition hover:bg-[#F5F7FF] dark:text-[#c4bfcc] dark:hover:bg-[#302b37]"
                >
                  <UserRound size={17} />
                  My Profile
                </button>

                {/* SETTINGS */}

                <button
                  type="button"
                  onClick={() => {
                    setShowProfile(false);
                    navigate("/student/settings");
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[#506995] transition hover:bg-[#F5F7FF] dark:text-[#c4bfcc] dark:hover:bg-[#302b37]"
                >
                  <Settings size={17} />
                  Settings
                </button>

                {/* LOGOUT */}

                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[#FF2454] transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-[#38202b]"
                >
                  <LogOut size={17} />
                  {loggingOut ? "Logging out..." : "Log out"}
                </button>

              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
