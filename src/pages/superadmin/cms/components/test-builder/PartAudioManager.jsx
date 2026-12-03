
import React, { useCallback, useState } from "react";
import {
  Upload,
  Music,
  Play,
  Trash2,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Volume2,
} from "lucide-react";

import cmsService from "../../../../../services/super-admin/cmsService";


const MAX_FILE_SIZE = 25 * 1024 * 1024;

const ALLOWED_TYPES = [
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/webm",
  "audio/ogg",
  "audio/aac",
  "audio/flac",
];

const ALLOWED_EXTENSIONS = [
  ".mp3",
  ".wav",
  ".m4a",
  ".webm",
  ".ogg",
  ".aac",
  ".flac",
];

function getError(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

export default function PartAudioManager({ part }) {
  const partId = part?.id;

  const [audioUrl, setAudioUrl] = useState("");
  const [audioFile, setAudioFile] = useState(null);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadAudio = useCallback(async () => {
    if (!partId) {
      setHasLoaded(true);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await cmsService.getPartAudio(partId);

      const blob =
        response?.data instanceof Blob
          ? response.data
          : response instanceof Blob
            ? response
            : null;

      if (!blob || blob.size === 0) {
        setAudioUrl((previous) => {
          if (previous) URL.revokeObjectURL(previous);
          return "";
        });

        return;
      }

      const url = URL.createObjectURL(blob);

      setAudioUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous);
        return url;
      });
    } catch (err) {
      if (err?.response?.status === 404) {
        setAudioUrl("");
      } else {
        setError(getError(err));
      }
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  }, [partId]);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    setError("");
    setSuccess("");

    if (!file) return;

    const extension = `.${file.name.split(".").pop().toLowerCase()}`;

    if (
      !ALLOWED_EXTENSIONS.includes(extension) ||
      (file.type && !ALLOWED_TYPES.includes(file.type))
    ) {
      setError("Please select a supported audio file.");
      event.target.value = "";
      setAudioFile(null);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Audio file must not exceed 25 MB.");
      event.target.value = "";
      setAudioFile(null);
      return;
    }

    setAudioFile(file);
  };

  const handleUpload = async () => {
    if (!partId || !audioFile) return;

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      await cmsService.uploadPartAudio(partId, audioFile);

      setAudioFile(null);
      setSuccess("Audio uploaded successfully.");

      await loadAudio();
    } catch (err) {
      setError(getError(err));
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!partId) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this audio file?"
    );

    if (!confirmed) return;

    setDeleting(true);
    setError("");
    setSuccess("");

    try {
      await cmsService.deletePartAudio(partId);

      setAudioUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous);
        return "";
      });

      setAudioFile(null);
      setSuccess("Audio deleted successfully.");
    } catch (err) {
      setError(getError(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-[#E5EAF6] bg-white p-4 dark:border-[#3B3441] dark:bg-[#211E27]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#5265A8] dark:bg-[#302B43] dark:text-[#C4B5FD]">
            <Music size={18} />
          </div>

          <div>
            <h5 className="text-sm font-bold text-[#10265F] dark:text-white">
              Part Audio
            </h5>
            <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
              Manage listening audio for this part
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadAudio}
          disabled={loading}
          className="rounded-lg border border-[#DCE3F1] px-3 py-2 text-xs font-bold text-[#52658C] hover:bg-[#F5F7FF] disabled:opacity-50 dark:border-[#3B3441] dark:text-[#D8D0E2] dark:hover:bg-[#302B36]"
        >
          {loading ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <RefreshCw size={15} />
          )}
          {hasLoaded ? "Refresh Audio" : "Load Audio"}
        </button>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/20 dark:text-red-300">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-green-50 p-3 text-xs text-green-700 dark:bg-green-950/20 dark:text-green-300">
          <CheckCircle2 size={15} />
          {success}
        </div>
      )}

      {!hasLoaded && !loading ? (
        <div className="mt-4 rounded-xl border border-dashed border-[#DCE3F1] p-5 text-center dark:border-[#3B3441]">
          <Music size={25} className="mx-auto mb-2 text-[#8A9ABB]" />
          <p className="text-xs text-[#7183A7] dark:text-[#B0A5BD]">
            Click "Load Audio" to check the uploaded recording.
          </p>
        </div>
      ) : loading ? (
        <div className="flex items-center gap-2 py-5 text-xs text-[#7183A7]">
          <Loader2 size={16} className="animate-spin" />
          Loading audio...
        </div>
      ) : audioUrl ? (
        <div className="mt-4 rounded-xl bg-[#F5F7FF] p-3 dark:bg-[#19171E]">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#34466F] dark:text-[#D8D0E2]">
            <Volume2 size={17} />
            Uploaded audio
          </div>

          <audio
            key={audioUrl}
            controls
            preload="metadata"
            className="w-full"
            src={audioUrl}
          />

          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="mt-3 flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
          >
            {deleting ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Trash2 size={14} />
            )}
            Delete Audio
          </button>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-[#DCE3F1] bg-[#F9FAFF] px-4 py-6 text-center dark:border-[#3B3441] dark:bg-[#19171E]">
          <Music
            size={26}
            className="mx-auto mb-2 text-[#8A9ABB]"
          />
          <p className="text-sm font-semibold text-[#34466F] dark:text-white">
            No audio uploaded
          </p>
          <p className="mt-1 text-xs text-[#8A9ABB] dark:text-[#91899B]">
            Upload an audio recording for this part.
          </p>
        </div>
      )}

      <div className="mt-4 space-y-3">
        <label className="block text-xs font-semibold text-[#34466F] dark:text-[#D8D0E2]">
          {audioUrl ? "Replace Audio" : "Upload Audio"}
        </label>

        <input
          type="file"
          accept=".mp3,.wav,.m4a,.webm,.ogg,.aac,.flac,audio/*"
          onChange={handleFileChange}
          className="block w-full text-xs text-[#52658C] file:mr-3 file:rounded-lg file:border-0 file:bg-[#EEF2FF] file:px-3 file:py-2 file:text-xs file:font-bold file:text-[#3155B8] hover:file:bg-[#E3E9FF] dark:text-[#D8D0E2] dark:file:bg-[#302B43] dark:file:text-[#C4B5FD]"
        />

        <p className="text-[11px] text-[#8A9ABB] dark:text-[#91899B]">
          MP3, WAV, M4A, WebM, OGG, AAC or FLAC. Maximum 25 MB.
        </p>

        {audioFile && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#F5F7FF] p-3 dark:bg-[#19171E]">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#34466F] dark:text-white">
                {audioFile.name}
              </p>
              <p className="mt-1 text-[11px] text-[#8A9ABB]">
                {(audioFile.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>

            <button
              type="button"
              onClick={handleUpload}
              disabled={uploading}
              className="flex items-center gap-2 rounded-lg bg-[#FF2454] px-4 py-2 text-xs font-bold text-white hover:bg-[#E91E4D] disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Upload size={14} />
              )}
              {uploading ? "Uploading..." : "Upload"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
