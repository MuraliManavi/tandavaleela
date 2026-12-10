"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { LockKeyhole, UserRound, GraduationCap, ShieldCheck } from "lucide-react";

type Student = {
id: string;
name: string;
danceStyles: string[];
batch: string;
status: string;
};

type ApiStudent = {
id?: string;
studentId?: string;
name?: string;
danceStyles?: string[];
danceStyle?: string;
batch?: string | { name?: string } | null;
status?: string;
};

function StudentQrLookupContent() {
const params = useParams<{ token: string }>();

const [student, setStudent] = useState<Student | null>(null);
const [message, setMessage] = useState("Verifying student QR code...");
const [loading, setLoading] = useState(true);

useEffect(() => {
let cancelled = false;

async function loadStudent() {
  const token = params?.token;

  if (!token || typeof token !== "string") {
    setMessage("Invalid or missing QR code.");
    setLoading(false);
    return;
  }

  try {
    const response = await fetch(
      `/api/student/qr/${encodeURIComponent(token)}`,
      {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      }
    );

    const result = await response.json().catch(() => null);

    if (cancelled) return;

    if (!response.ok) {
      setMessage(
        result?.error || "This QR code is invalid or no longer available."
      );
      setStudent(null);
      return;
    }

    const record = result?.student as ApiStudent | undefined;

    if (!record || !(record.id || record.studentId) || !record.name) {
      setMessage("The academy returned an invalid student profile.");
      setStudent(null);
      return;
    }

    const batchName =
      typeof record.batch === "string"
        ? record.batch
        : record.batch?.name || "Not assigned";

    const danceStyles =
      Array.isArray(record.danceStyles) && record.danceStyles.length
        ? record.danceStyles
        : record.danceStyle
          ? [record.danceStyle]
          : [];

    setStudent({
      id: record.studentId || record.id || "",
      name: record.name,
      danceStyles,
      batch: batchName,
      status:
        record.status?.toUpperCase() === "INACTIVE"
          ? "Inactive"
          : "Active",
    });

    setMessage("");
  } catch {
    if (!cancelled) {
      setMessage(
        "Unable to connect to the academy server. Please try again."
      );
      setStudent(null);
    }
  } finally {
    if (!cancelled) setLoading(false);
  }
}

void loadStudent();

return () => {
  cancelled = true;
};

}, [params?.token]);

return (
<main className="grid min-h-screen place-items-center bg-[#F8F5E6] p-5 text-[#49382E]">
<section className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#E5D5AE] bg-[#FFFDF3] shadow-lg">

    <header className="bg-[#A83236] p-6 text-white">
      <p className="text-xs tracking-[3px] text-[#F4D77E]">
        TANDAVA LEELA ACADEMY
      </p>

      <h1 className="mt-2 font-serif text-2xl">
        Student Profile
      </h1>

      <p className="mt-1 text-sm text-[#F6E7CE]">
        Verified academy student information
      </p>
    </header>

    {loading ? (
      <div className="p-10 text-center">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#E9DDBF] border-t-[#A83236]" />
        <p className="mt-4 text-sm text-[#796653]">
          {message}
        </p>
      </div>
    ) : student ? (
      <div className="p-6">

        <div className="mb-6 flex items-center gap-4">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-[#F4D77E] text-[#8E292F]">
            <UserRound size={30} />
          </div>

          <div className="min-w-0">
            <h2 className="break-words font-serif text-2xl font-bold text-[#8E292F]">
              {student.name}
            </h2>

            <p className="mt-1 text-sm text-[#796653]">
              Student ID: {student.id}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

          <ProfileItem
            label="Dance Style"
            value={student.danceStyles.join(", ") || "Not assigned"}
          />

          <ProfileItem
            label="Batch"
            value={student.batch}
          />

          <ProfileItem
            label="Student Status"
            value={student.status}
          />

          <ProfileItem
            label="Academy"
            value="Tandava Leela"
          />

        </div>

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#E8D9B8] bg-[#F8F1DC] p-4">
          <ShieldCheck
            size={20}
            className="mt-0.5 shrink-0 text-[#9B762E]"
          />

          <p className="text-xs leading-5 text-[#796653]">
            This student profile was retrieved from the academy server
            using a verified QR token. Private contact information is
            not displayed on this page.
          </p>
        </div>

      </div>
    ) : (
      <div className="p-8 text-center">

        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#F9E5E0] text-[#A83236]">
          <LockKeyhole size={30} />
        </div>

        <h2 className="mt-4 font-serif text-xl font-bold text-[#8E292F]">
          Unable to Verify Profile
        </h2>

        <p className="mt-3 text-sm leading-6 text-[#796653]">
          {message}
        </p>

        <Link
          href="/"
          className="mt-6 inline-block rounded-lg bg-[#B83A3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#922D32]"
        >
          Go to Sign In
        </Link>

      </div>
    )}

    <footer className="border-t border-[#E9DDBF] bg-[#FBF5E5] px-6 py-4 text-center">
      <div className="flex items-center justify-center gap-2 text-xs text-[#987B59]">
        <GraduationCap size={16} />
        <span>Tandava Leela Dance Academy</span>
      </div>
    </footer>

  </section>
</main>

);
}

function ProfileItem({
label,
value,
}: {
label: string;
value: string;
}) {
return (
<div className="rounded-xl border border-[#EEE3CA] bg-[#FFFAF0] p-4">
<p className="text-xs font-medium text-[#A87919]">
{label}
</p>

  <p className="mt-2 break-words text-sm font-semibold text-[#49382E]">
    {value}
  </p>
</div>

);
}

export default function StudentQrLookupPage() {
return (
<Suspense
fallback={
<main className="grid min-h-screen place-items-center bg-[#F8F5E6] text-[#49382E]">
<p className="font-serif text-lg">
Loading student profile...
</p>
</main>
}
>
<StudentQrLookupContent />
</Suspense>
);
}