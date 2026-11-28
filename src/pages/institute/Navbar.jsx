
import React, { useEffect, useRef, useState } from "react";
import {
  Search,
  Bell,
  ChevronDown,
  Moon,
  Sun,
  UserRound,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Navbar() {
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof document === "undefined") return false;

    return (
      document.documentElement.classList.contains("dark") ||
      document.documentElement.dataset.theme === "dark"
    );
  });

  const [showProfile, setShowProfile] = useState(false);
  const [search, setSearch] = useState("");

  const profileRef = useRef(null);
  const navigate = useNavigate();

  // Sidebar toggle
  const toggleSidebar = () => {
    window.dispatchEvent(new Event("sidebar:toggle"));
  };

  // Theme toggle
  const toggleTheme = () => {
    const nextTheme = !darkMode;

    setDarkMode(nextTheme);

    document.documentElement.classList.toggle("dark", nextTheme);
    document.documentElement.setAttribute(
      "data-theme",
      nextTheme ? "dark" : "light"
    );
  };

  // Close profile dropdown on outside click and Escape
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setShowProfile(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setShowProfile(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const goTo = (path) => {
    setShowProfile(false);
    navigate(path);
  };

  return (
    <header
      className="sticky top-0 z-40 flex h-[68px] w-full
        items-center justify-between gap-2 border-b
        border-slate-100 bg-white px-3 transition-colors
        duration-300 dark:border-[#3B3441] dark:bg-[#211E27]
        sm:h-[74px] sm:gap-4 sm:px-5 lg:px-8"
    >
      {/* Left Section */}
      <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">

        {/* Mobile Sidebar Toggle */}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Toggle dashboard sidebar"
          className="flex h-10 w-10 shrink-0 items-center
            justify-center rounded-xl text-[#10265F]
            transition hover:bg-slate-100 dark:text-white
            dark:hover:bg-[#302A36] lg:hidden"
        >
          <Menu size={22} />
        </button>

        {/* Logo */}
        <button
          type="button"
          onClick={() => navigate("/institute/dashboard")}
          className="flex min-w-0 items-center gap-2 text-left sm:gap-3"
        >
          <div
            className="flex h-9 w-9 shrink-0 items-center
              justify-center rounded-xl bg-[#FF2454]
              text-xl font-bold text-white shadow-sm sm:h-11 sm:w-11"
          >
            e
          </div>

          <div className="min-w-0 leading-tight">
            <h2 className="whitespace-nowrap text-sm font-extrabold
              tracking-tight text-[#10265F] dark:text-white
              sm:text-lg"
            >
              Equilx <span className="text-[#FF2454]">IELTS</span>
            </h2>

            <p className="mt-1 hidden text-[9px] font-bold
              tracking-[1.5px] text-[#506995] dark:text-[#B0A5BD]
              sm:block sm:tracking-[2px]"
            >
              PREPARE WITH PURPOSE
            </p>
          </div>
        </button>
      </div>

      {/* Search Bar - Desktop and Tablet */}
      <div className="mx-2 hidden max-w-[440px] flex-1 md:block">
        <div
          className="flex h-10 items-center gap-3 rounded-xl
            border border-slate-200 bg-slate-50/70 px-3
            transition focus-within:border-pink-300
            focus-within:bg-white dark:border-[#3B3441]
            dark:bg-[#19171E] dark:focus-within:border-[#FF2454]
            dark:focus-within:bg-[#19171E]"
        >
          <Search
            size={18}
            className="shrink-0 text-slate-400 dark:text-[#91899B]"
          />

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search students, assignments, tests..."
            aria-label="Search students, assignments and tests"
            className="w-full min-w-0 bg-transparent text-sm
              text-[#10265F] outline-none placeholder:text-slate-400
              dark:text-white dark:placeholder:text-[#91899B]"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="shrink-0 text-xs text-slate-400
                hover:text-rose-500 dark:text-[#91899B]"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Right Actions */}
      <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-3 md:gap-5">

        {/* Theme Toggle */}
        <button
          type="button"
          aria-label="Toggle theme"
          aria-pressed={darkMode}
          onClick={toggleTheme}
          className="hidden h-10 w-10 items-center
            justify-center rounded-xl border border-slate-200
            text-[#10265F] transition hover:bg-slate-50
            dark:border-[#3B3441] dark:text-[#F5F0FA]
            dark:hover:bg-[#302A36] sm:flex"
        >
          {darkMode ? <Sun size={19} /> : <Moon size={19} />}
        </button>

        {/* Notifications */}
        <button
          type="button"
          aria-label="Notifications"
          onClick={() => navigate("/institute/notifications")}
          className="relative flex h-10 w-10 shrink-0
            items-center justify-center rounded-xl
            text-[#10265F] transition hover:bg-slate-50
            hover:text-[#FF2454] dark:text-white
            dark:hover:bg-[#302A36] dark:hover:text-[#FF2454]"
        >
          <Bell size={21} />

          <span
            className="absolute right-2 top-2 h-2 w-2
              rounded-full border border-white bg-[#FF2454]
              dark:border-[#211E27]"
          />
        </button>

        {/* Institute Profile */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setShowProfile((previous) => !previous)}
            aria-expanded={showProfile}
            aria-label="Open institute profile menu"
            className="flex items-center gap-1.5 rounded-xl
              px-1.5 py-1.5 transition hover:bg-slate-50
              dark:hover:bg-[#302A36] sm:gap-3 sm:px-2"
          >
            <div
              className="flex h-9 w-9 shrink-0 items-center
                justify-center rounded-full bg-gradient-to-br
                from-purple-500 to-violet-600 text-base
                font-semibold text-white sm:h-10 sm:w-10"
            >
              A
            </div>

            <div className="hidden text-left sm:block">
              <p className="max-w-[130px] truncate text-sm
                font-bold text-[#10265F] dark:text-white"
              >
                Arya College
              </p>

              <p className="mt-0.5 text-xs text-slate-500
                dark:text-[#B0A5BD]"
              >
                Institute Admin
              </p>
            </div>

            <ChevronDown
              size={16}
              className={`hidden text-[#10265F] transition-transform
                dark:text-white sm:block ${
                  showProfile ? "rotate-180" : ""
                }`}
            />
          </button>

          {/* Profile Dropdown */}
          {showProfile && (
            <div
              className="absolute right-0 top-full z-50 mt-3
                w-[220px] overflow-hidden rounded-xl border
                border-slate-100 bg-white p-2 shadow-xl
                dark:border-[#3B3441] dark:bg-[#211E27]"
            >
              <div className="border-b border-slate-100
                px-3 py-3 dark:border-[#3B3441] sm:hidden"
              >
                <p className="text-sm font-bold text-[#10265F]
                  dark:text-white"
                >
                  Arya College
                </p>
                <p className="mt-1 text-xs text-slate-500
                  dark:text-[#B0A5BD]"
                >
                  Institute Admin
                </p>
              </div>

              <button
                type="button"
                onClick={() => goTo("/institute/settings")}
                className="flex w-full items-center gap-3
                  rounded-lg px-3 py-2.5 text-sm
                  text-slate-700 transition hover:bg-rose-50
                  hover:text-[#FF2454] dark:text-[#E8E1ED]
                  dark:hover:bg-[#302A36]"
              >
                <UserRound size={17} />
                Institute Profile
              </button>

              <button
                type="button"
                onClick={() => goTo("/institute/settings")}
                className="flex w-full items-center gap-3
                  rounded-lg px-3 py-2.5 text-sm
                  text-slate-700 transition hover:bg-rose-50
                  hover:text-[#FF2454] dark:text-[#E8E1ED]
                  dark:hover:bg-[#302A36]"
              >
                <Settings size={17} />
                Settings
              </button>

              <div className="my-1 border-t border-slate-100
                dark:border-[#3B3441]"
              />

              <button
                type="button"
                onClick={() => goTo("/login")}
                className="flex w-full items-center gap-3
                  rounded-lg px-3 py-2.5 text-sm
                  text-rose-600 transition hover:bg-rose-50
                  dark:hover:bg-[#302A36]"
              >
                <LogOut size={17} />
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
