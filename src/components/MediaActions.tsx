"use client";

import { useState } from "react";
import { Download, Share2 } from "lucide-react";

type MediaActionsProps = {
  title: string;
  fileName: string;
  dataUrl: string;
  compact?: boolean;
};

function safeFileName(name: string) {
  return name.replace(/[\\/:*?"<>|]+/g, "-").trim() || "tandava-leela-media";
}

export default function MediaActions({ title, fileName, dataUrl, compact = false }: MediaActionsProps) {
  const [message, setMessage] = useState("");
  const download = () => {
    const anchor = document.createElement("a");
    anchor.href = dataUrl;
    anchor.download = safeFileName(fileName || title);
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setMessage("Download started.");
  };

  const share = async () => {
    setMessage("");
    try {
      if (typeof navigator.share !== "function") {
        download();
        setMessage("File downloaded. This browser cannot share files directly; attach the downloaded file to your message.");
        return;
      }
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      const file = new File([blob], safeFileName(fileName || title), { type: blob.type || "application/octet-stream" });
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title, text: `Shared from Tandava Leela Dance Academy: ${title}` });
        setMessage("Share completed.");
      } else {
        download();
        setMessage("File downloaded. This browser cannot share files directly; attach the downloaded file to your message.");
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setMessage("Sharing was unavailable. Use Download and attach the file manually.");
    }
  };

  const buttonBase = compact
    ? "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#E5D5AE] px-3 py-2 text-xs font-semibold text-[#8E292F] hover:bg-[#F7EED8]"
    : "inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-[#E5D5AE] px-3 py-2.5 text-sm font-semibold text-[#8E292F] hover:bg-[#F7EED8]";

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={download} className={buttonBase} aria-label={`Download ${title}`}>
          <Download size={16} />Download
        </button>
        <button type="button" onClick={share} className={buttonBase} aria-label={`Share ${title}`}>
          <Share2 size={16} />Share
        </button>
      </div>
      {message && <p role="status" className="mt-2 text-xs leading-5 text-[#796653]">{message}</p>}
    </div>
  );
}
