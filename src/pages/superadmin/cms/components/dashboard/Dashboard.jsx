
import React from "react";
import {
  BookOpen,
  FileText,
  Layers3,
  CircleHelp,
  Headphones,
  Upload,
  BarChart3,
  ArrowRight,
  ClipboardCheck,
  Mic,
  PenTool,
  BookMarked,
  Plus,
} from "lucide-react";

const defaultStats = [
  {
    label: "Total Books",
    value: 0,
    icon: BookOpen,
    color: "blue",
    description: "Available content books",
  },
  {
    label: "Total Tests",
    value: 0,
    icon: FileText,
    color: "purple",
    description: "Practice and mock tests",
  },
  {
    label: "Test Versions",
    value: 0,
    icon: Layers3,
    color: "orange",
    description: "All created versions",
  },
  {
    label: "Total Questions",
    value: 0,
    icon: CircleHelp,
    color: "pink",
    description: "Across all test modules",
  },
];

const moduleItems = [
  {
    name: "Listening",
    description: "Audio-based questions and recordings",
    icon: Headphones,
    color: "purple",
  },
  {
    name: "Reading",
    description: "Passages, groups and questions",
    icon: BookMarked,
    color: "blue",
  },
  {
    name: "Writing",
    description: "Writing tasks and answer evaluation",
    icon: PenTool,
    color: "orange",
  },
  {
    name: "Speaking",
    description: "Speaking parts and response questions",
    icon: Mic,
    color: "pink",
  },
];

const quickActions = [
  {
    title: "Manage Books & Tests",
    description: "Create books, tests and versions.",
    icon: BookOpen,
    action: "books-tests",
  },
  {
    title: "Test Builder",
    description: "Organise modules and test parts.",
    icon: Layers3,
    action: "test-builder",
  },
  {
    title: "Question Manager",
    description: "Create questions and answer keys.",
    icon: CircleHelp,
    action: "question-manager",
  },
  {
    title: "Bulk Import",
    description: "Import structured question content.",
    icon: Upload,
    action: "bulk-import",
  },
  {
    title: "Audio Library",
    description: "Manage listening test recordings.",
    icon: Headphones,
    action: "audio-library",
  },
  {
    title: "Band Conversions",
    description: "Manage IELTS scoring conversions.",
    icon: BarChart3,
    action: "band-conversions",
  },
];

const colorClasses = {
  blue: {
    icon: "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300",
    accent: "bg-blue-500",
  },
  purple: {
    icon: "bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-300",
    accent: "bg-purple-500",
  },
  orange: {
    icon: "bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300",
    accent: "bg-orange-500",
  },
  pink: {
    icon: "bg-rose-50 text-[#FF2454] dark:bg-rose-500/15 dark:text-rose-300",
    accent: "bg-[#FF2454]",
  },
};

function StatCard({ item }) {
  const Icon = item.icon;
  const colors = colorClasses[item.color];

  return (
    <div className="rounded-2xl border border-[#E9EEFA] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md dark:border-[#3B3441] dark:bg-[#211E27]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#7183A7] dark:text-[#B0A5BD]">
            {item.label}
          </p>

          <h3 className="mt-3 text-3xl font-extrabold tabular-nums text-[#10265F] dark:text-white">
            {item.value.toLocaleString()}
          </h3>
        </div>

        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${colors.icon}`}>
          <Icon size={23} />
        </div>
      </div>

      <p className="mt-4 text-xs text-[#8A9ABB] dark:text-[#91899B]">
        {item.description}
      </p>
    </div>
  );
}

export default function Dashboard({
  stats = {},
  onNavigate = () => {},
  recentActivity = [],
}) {
  const resolvedStats = defaultStats.map((item) => ({
    ...item,
    value: Number(stats[item.label] ?? item.value),
  }));

  return (
    <div className="space-y-8">

      {/* Welcome Section */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#10265F] via-[#253D83] to-[#5942A5] p-6 text-white shadow-lg sm:p-8">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90">
            <ClipboardCheck size={14} />
            Cambridge Content Workspace
          </span>

          <h2 className="mt-5 text-2xl font-extrabold sm:text-3xl">
            Manage your IELTS content
          </h2>

          <p className="mt-3 max-w-xl text-sm leading-6 text-white/75">
            Build structured IELTS tests, organise questions, manage audio
            recordings and publish high-quality learning content.
          </p>

          <button
            type="button"
            onClick={() => onNavigate("books-tests")}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#FF2454] px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-rose-600"
          >
            Explore Content
            <ArrowRight size={17} />
          </button>
        </div>

        <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-32 right-36 h-64 w-64 rounded-full border-[30px] border-white/5" />
      </section>

      {/* Statistics */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-[#10265F] dark:text-white">
            Content Overview
          </h2>

          <p className="mt-1 text-sm text-[#7183A7] dark:text-[#B0A5BD]">
            Overview of your Cambridge content library.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {resolvedStats.map((item) => (
            <StatCard key={item.label} item={item} />
          ))}
        </div>
      </section>

      {/* Quick Actions */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-[#10265F] dark:text-white">
            Quick Actions
          </h2>

          <p className="mt-1 text-sm text-[#7183A7] dark:text-[#B0A5BD]">
            Jump directly to the content management tools.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {quickActions.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.action}
                type="button"
                onClick={() => onNavigate(item.action)}
                className="group flex items-center gap-4 rounded-2xl border border-[#E9EEFA] bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-[#FF2454]/30 hover:shadow-md dark:border-[#3B3441] dark:bg-[#211E27]"
              >
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${colorClasses.pink.icon}`}>
                  <Icon size={23} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-[#10265F] dark:text-white">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-[#7183A7] dark:text-[#B0A5BD]">
                    {item.description}
                  </p>
                </div>

                <ArrowRight
                  size={18}
                  className="shrink-0 text-[#8A9ABB] transition group-hover:translate-x-1 group-hover:text-[#FF2454] dark:text-[#91899B]"
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* IELTS Modules */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-[#10265F] dark:text-white">
            IELTS Modules
          </h2>

          <p className="mt-1 text-sm text-[#7183A7] dark:text-[#B0A5BD]">
            Four sections of the IELTS examination.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {moduleItems.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.name}
                className="rounded-2xl border border-[#E9EEFA] bg-white p-5 shadow-sm dark:border-[#3B3441] dark:bg-[#211E27]"
              >
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${colorClasses[item.color].icon}`}>
                  <Icon size={22} />
                </div>

                <h3 className="mt-4 text-base font-bold text-[#10265F] dark:text-white">
                  {item.name}
                </h3>

                <p className="mt-2 text-xs leading-5 text-[#7183A7] dark:text-[#B0A5BD]">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Activity */}
      <section className="rounded-2xl border border-[#E9EEFA] bg-white p-5 shadow-sm dark:border-[#3B3441] dark:bg-[#211E27] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#10265F] dark:text-white">
              Recent Activity
            </h2>

            <p className="mt-1 text-sm text-[#7183A7] dark:text-[#B0A5BD]">
              Latest content management activity.
            </p>
          </div>

          <span className="rounded-lg bg-[#F5F7FF] px-3 py-2 text-xs font-semibold text-[#506995] dark:bg-[#302A36] dark:text-[#B0A5BD]">
            Activity Overview
          </span>
        </div>

        {recentActivity.length > 0 ? (
          <div className="mt-5 divide-y divide-[#E9EEFA] dark:divide-[#3B3441]">
            {recentActivity.map((activity, index) => (
              <div
                key={activity.id ?? index}
                className="flex items-start gap-3 py-4"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-[#FF2454] dark:bg-rose-500/15">
                  <FileText size={17} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#10265F] dark:text-white">
                    {activity.title}
                  </p>

                  <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                    {activity.description}
                  </p>
                </div>

                {activity.time && (
                  <span className="shrink-0 text-xs text-[#8A9ABB] dark:text-[#91899B]">
                    {activity.time}
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DCE4F5] px-5 py-10 text-center dark:border-[#514052]">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F5F7FF] text-[#7183A7] dark:bg-[#302A36] dark:text-[#B0A5BD]">
              <FileText size={23} />
            </div>

            <h3 className="mt-4 text-sm font-bold text-[#10265F] dark:text-white">
              No recent activity
            </h3>

            <p className="mt-2 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
              Content management activities will appear here.
            </p>
          </div>
        )}
      </section>

    </div>
  );
}
