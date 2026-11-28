
import React, { useEffect, useState } from "react";

import CmsLayout from "./components/layout/CmsLayout";
import Dashboard from "./components/dashboard/Dashboard";
import BooksTests from "./components/books-tests/BooksTests";
import TestBuilder from "./components/test-builder/TestBuilder";
import BulkImport from "./components/bulk-import/BulkImport";
import BandConversions from "./components/band-conversions/BandConversions";
import QuestionManagerPage from "./components/question-manager/QuestionManagerPage";
import AudioLibraryPage from "./components/audio-library/AudioLibraryPage";

const CMS_SECTIONS = [
  {
    id: "dashboard",
    label: "Dashboard",
    description: "Cambridge content overview",
  },
  {
    id: "books-tests",
    label: "Books & Tests",
    description: "Manage Cambridge books, tests and versions",
  },
  {
    id: "test-builder",
    label: "Test Builder",
    description: "Organise modules and test parts",
  },
  {
    id: "question-manager",
    label: "Question Manager",
    description: "Manage question groups, questions and answer keys",
  },
  {
    id: "bulk-import",
    label: "Bulk Import",
    description: "Import IELTS content in bulk",
  },
  {
    id: "audio-library",
    label: "Audio Library",
    description: "Manage listening audio recordings",
  },
  {
    id: "band-conversions",
    label: "Band Conversions",
    description: "Manage IELTS band score conversions",
  },
];

export default function CambridgeContentManager() {
  const [activeSection, setActiveSection] = useState("dashboard");
  const [selectedVersion, setSelectedVersion] = useState(null);

  const currentSection =
    CMS_SECTIONS.find((section) => section.id === activeSection) ||
    CMS_SECTIONS[0];

  const handleNavigate = (sectionId) => {
    const sectionExists = CMS_SECTIONS.some(
      (section) => section.id === sectionId
    );

    if (sectionExists) {
      setActiveSection(sectionId);
    }
  };

  useEffect(() => {
    const handleOpenVersion = (event) => {
      const version = event.detail?.version;

      if (!version?.id && !version?.versionId) {
        return;
      }

      setSelectedVersion(version);
      setActiveSection("test-builder");
    };

    window.addEventListener("cms-open-version", handleOpenVersion);

    return () => {
      window.removeEventListener("cms-open-version", handleOpenVersion);
    };
  }, []);

  const renderSection = () => {
    switch (activeSection) {
      case "dashboard":
        return <Dashboard onNavigate={handleNavigate} />;

      case "books-tests":
        return <BooksTests />;

      case "test-builder":
        return <TestBuilder selectedVersion={selectedVersion} />;

      case "bulk-import":
        return <BulkImport />;

      case "band-conversions":
        return <BandConversions />;

      case "question-manager":
        return <QuestionManagerPage />;



      case "audio-library":
        return <AudioLibraryPage />;

        
      default:
        return (
          <div className="rounded-2xl border border-dashed border-[#DCE4F5] bg-white px-6 py-16 text-center dark:border-[#514052] dark:bg-[#211E27]">
            <h2 className="text-lg font-bold text-[#10265F] dark:text-white">
              {currentSection.label}
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#7183A7] dark:text-[#B0A5BD]">
              {currentSection.description}. This section will be connected in
              the next development steps.
            </p>
          </div>
        );
    }
  };

  return (
    <CmsLayout
      title={currentSection.label}
      subtitle={currentSection.description}
    >
      <div className="mb-6 flex gap-2 overflow-x-auto border-b border-[#E9EEFA] pb-3 dark:border-[#3B3441]">
        {CMS_SECTIONS.map((section) => (
          <button
            key={section.id}
            type="button"
            onClick={() => handleNavigate(section.id)}
            className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${activeSection === section.id
                ? "bg-[#FF2454] text-white shadow-md shadow-rose-100 dark:shadow-none"
                : "bg-white text-[#506995] hover:bg-[#F5F7FF] dark:bg-[#211E27] dark:text-[#B0A5BD] dark:hover:bg-[#302A36]"
              }`}
          >
            {section.label}
          </button>
        ))}
      </div>

      {renderSection()}
    </CmsLayout>
  );
}
