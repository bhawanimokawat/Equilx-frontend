
import React from "react";
import Sidebar from "../../../Sidebar";
import Navbar from "../../../Navbar";

export default function CmsLayout({
  children,
  title = "Cambridge Content Management",
  subtitle = "Manage IELTS books, tests, questions and learning content.",
}) {
  return (
    <div className="min-h-screen bg-[#F5F7FF] text-[#10265F] transition-colors duration-300 dark:bg-[#19171E] dark:text-white">

      {/* Fixed Super Admin Sidebar */}
      <Sidebar />

      {/* Main Workspace */}
      <div className="min-h-screen min-w-0 pl-0 md:pl-[260px]">

        {/* Navbar */}
        <div className="sticky top-0 z-30">
          <Navbar />
        </div>

        {/* CMS Content */}
        <main className="min-h-[calc(100vh-72px)] px-4 py-5 sm:px-6 lg:px-8">

          {/* Page Heading */}
          <div className="mb-6">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#10265F] dark:text-white sm:text-3xl">
              {title}
            </h1>

            <p className="mt-2 text-sm leading-6 text-[#7183A7] dark:text-[#B0A5BD]">
              {subtitle}
            </p>
          </div>

          {/* Dynamic CMS Pages */}
          <div className="w-full min-w-0">
            {children}
          </div>

        </main>
      </div>
    </div>
  );
}
