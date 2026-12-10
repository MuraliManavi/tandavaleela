"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  ClipboardCheck,
  Images,
  UserRound,
  Bell,
  LogOut,
  Menu,
  X,
  Clock,
  MapPin,
  Award,
  ChevronRight,
  Music2,
  Flower2,
  CircleUserRound,
  Settings,
} from "lucide-react";
import MediaActions from "@/components/MediaActions";

type Tab =
  | "dashboard"
  | "attendance"
  | "schedule"
  | "gallery"
  | "profile"
  | "settings";

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "attendance", label: "My Attendance", icon: ClipboardCheck },
  { id: "schedule", label: "Class Schedule", icon: CalendarDays },
  { id: "gallery", label: "My Gallery", icon: Images },
  { id: "profile", label: "My Profile", icon: UserRound },
  { id: "settings", label: "Settings", icon: Settings },
] as const;


const galleryItems = [
  { title: "Annual Day Performance", date: "December 2026", color: "bg-[#f5dfc8]", icon: "✦" },
  { title: "Class Practice", date: "November 2026", color: "bg-[#f0e6bd]", icon: "❋" },
  { title: "Dance Celebration", date: "November 2026", color: "bg-[#f3d8d4]", icon: "✿" },
  { title: "Traditional Performance", date: "October 2026", color: "bg-[#e9dfc6]", icon: "❀" },
];

type SignedInStudent = { id: string; name: string; batch: string; danceStyles?: string[]; danceStyle?: string; admissionDate?: string; joined?: string };
type AcademyMedia = { id: string; title: string; category: string; kind: "image" | "video"; dataUrl: string; fileName: string; createdAt: string; published: boolean };

export default function StudentPortal() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [student, setStudent] = useState<SignedInStudent | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [academyMedia, setAcademyMedia] = useState<AcademyMedia[]>([]);
  const [schedule, setSchedule] = useState<Array<{id:string;classDate:string;startTime:string;endTime:string;room:string|null;instructor:string|null;batch:{name:string;danceStyle:string}}>>([]);

  useEffect(() => {
    let cancelled = false;
    async function verifySession() {
      try {
        const response = await fetch("/api/auth/me", { credentials: "include", cache: "no-store" });
        const result = await response.json();
        if (cancelled) return;
        const record = result?.user;
        if (!response.ok || record?.role !== "STUDENT" || !record.student) {
          window.location.replace("/?studentLogin=1");
          return;
        }
        const profile = record.student;
        const timetableResponse = await fetch("/api/data/timetable", { credentials: "include", cache: "no-store" });
        if (timetableResponse.ok) {
          const entries = await timetableResponse.json();
          if (!cancelled) setSchedule(Array.isArray(entries) ? entries : []);
        }
        setStudent({
          id: profile.studentId,
          name: profile.name,
          batch: profile.batch?.name || "Not assigned",
          danceStyles: profile.danceStyles || [],
          admissionDate: profile.admissionDate,
        });
        setAuthReady(true);
      } catch {
        if (!cancelled) window.location.replace("/?studentLogin=1");
      }
    }
    void verifySession();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadGallery() {
      try {
        const response = await fetch("/api/data/media", { credentials: "include", cache: "no-store" });
        if (!response.ok) throw new Error("Gallery unavailable");
        const records = await response.json();
        if (!cancelled) setAcademyMedia(Array.isArray(records) ? records.map((item: { id: string; title: string; category: string; kind: string; url: string; mimeType: string; createdAt: string; published: boolean }) => ({
          id: item.id, title: item.title, category: item.category,
          kind: item.kind === "VIDEO" ? "video" : "image", dataUrl: item.url,
          fileName: `${item.title}.${item.mimeType.split("/")[1] || "file"}`,
          createdAt: item.createdAt, published: item.published,
        })) : []);
      } catch { if (!cancelled) setAcademyMedia([]); }
    }
    void loadGallery();
    return () => { cancelled = true; };
  }, []);

  const attendance = 92;

  if (!authReady || !student) {
    return <main className="grid min-h-screen place-items-center bg-[#fbf8e9] text-[#8d2428]">Checking student access…</main>;
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    router.push("/");
  }

  const changeTab = (tab: Tab) => {
    setActiveTab(tab);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#fbf8e9] text-[#402b24]">

      {/* MOBILE HEADER */}
      <header className="sticky top-0 z-40 flex h-[76px] items-center justify-between border-b border-[#e8d9aa] bg-[#fffdf2] px-5 lg:hidden">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#c99a37] text-[#a72d2d]">
            <Flower2 size={23} />
          </div>
          <div>
            <h1 className="font-serif text-lg font-bold tracking-wider text-[#8d2428]">
              TANDAVA LEELA
            </h1>
            <p className="text-[9px] tracking-[3px] text-[#9a793b]">
              STUDENT PORTAL
            </p>
          </div>
        </div>

        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="rounded-lg border border-[#e4d4a8] p-2 text-[#922b2b]"
          aria-label="Toggle navigation"
        >
          {sidebarOpen ? <X /> : <Menu />}
        </button>
      </header>

      <div className="flex min-h-screen">

        {/* SIDEBAR */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-[270px] border-r border-[#e8d9aa] bg-[#fffdf2] transition-transform duration-300 lg:sticky lg:top-0 lg:flex lg:h-screen lg:translate-x-0 lg:flex-col ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-[105px] items-center gap-3 border-b border-[#eee4c8] px-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#c99a37] bg-[#fff8df] text-[#a72d2d]">
              <Flower2 size={28} />
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold tracking-wider text-[#8d2428]">
                TANDAVA LEELA
              </h1>
              <p className="mt-1 text-[9px] tracking-[2.5px] text-[#a17d39]">
                CLASSICAL DANCE ACADEMY
              </p>
            </div>
          </div>

          <div className="mx-5 mt-7 rounded-2xl border border-[#ead9aa] bg-[#fbf2d9] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#a92e32] text-white">
                <CircleUserRound size={27} />
              </div>
              <div className="min-w-0">
                <p className="truncate font-serif font-bold text-[#762329]">
                  {student.name}
                </p>
                <p className="mt-1 text-xs text-[#987b4d]">
                  {student.id}
                </p>
              </div>
            </div>
            <div className="mt-4 border-t border-[#e7d6ad] pt-3 text-xs text-[#8b6c40]">
              {student.batch} · {(student.danceStyles?.join(", ") || student.danceStyle || "Not assigned")}
            </div>
          </div>

          <nav className="mt-8 flex-1 space-y-2 px-4">
            <p className="mb-4 px-4 text-[10px] font-bold tracking-[2px] text-[#b09662]">
              STUDENT MENU
            </p>

            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => changeTab(item.id)}
                  className={`flex w-full items-center gap-4 rounded-xl px-4 py-3.5 text-left text-sm transition ${
                    active
                      ? "bg-[#a92e32] font-semibold text-white shadow-md shadow-[#a92e32]/15"
                      : "text-[#765a47] hover:bg-[#f6edda] hover:text-[#982c30]"
                  }`}
                >
                  <Icon size={19} />
                  {item.label}
                  {active && <ChevronRight size={16} className="ml-auto" />}
                </button>
              );
            })}
          </nav>

          <div className="m-5 rounded-2xl border border-[#ead9aa] bg-[#fbf5e5] p-4">
            <div className="mb-2 flex items-center gap-2 text-[#a52e32]">
              <Music2 size={18} />
              <span className="font-serif font-bold">Keep Practicing!</span>
            </div>
            <p className="text-xs leading-5 text-[#806b54]">
              Every step, every expression, brings you closer to mastering your art.
            </p>
          </div>

          <button onClick={logout} className="m-4 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-[#a52e32] transition hover:bg-[#f8e8df]">
            <LogOut size={19} />
            Logout
          </button>
        </aside>

        {/* MOBILE SIDEBAR OVERLAY */}
        {sidebarOpen && (
          <button
            aria-label="Close navigation overlay"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          />
        )}

        {/* MAIN CONTENT */}
        <main className="min-w-0 flex-1">

          {/* DESKTOP TOPBAR */}
          <header className="hidden h-[76px] items-center justify-between border-b border-[#e8d9aa] bg-[#fffdf2] px-8 lg:flex">
            <div>
              <p className="font-serif text-xl font-bold text-[#85272b]">
                Student Portal
              </p>
              <p className="mt-1 text-xs text-[#987b4d]">
                Your journey in Indian classical dance
              </p>
            </div>

            <div className="flex items-center gap-5">
              <button
                aria-label="Notifications"
                className="relative rounded-full p-2 text-[#9b753c] hover:bg-[#f6edda]"
              >
                <Bell size={21} />
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#b52e32]" />
              </button>

              <div className="flex items-center gap-3 border-l border-[#ead9aa] pl-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#a92e32] text-white">
                  <UserRound size={21} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#6f2929]">
                    {student.name}
                  </p>
                  <p className="text-xs text-[#a08351]">{student.id}</p>
                </div>
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1450px] space-y-7 p-5 sm:p-7 lg:p-9">

            {/* DASHBOARD */}
            {activeTab === "dashboard" && (
              <>
                <section className="relative overflow-hidden rounded-3xl border border-[#dfc88e] bg-gradient-to-r from-[#fff4d9] via-[#fff9e9] to-[#f7e4d1] p-7 sm:p-10">
                  <div className="pointer-events-none absolute -right-10 -top-14 text-[220px] text-[#d6b65f]/15">
                    ❋
                  </div>

                  <div className="relative z-10 max-w-2xl">
                    <p className="mb-3 text-xs font-bold tracking-[3px] text-[#a47c35]">
                      NAMASTE, DANCER
                    </p>

                    <h2 className="font-serif text-3xl font-bold leading-tight text-[#8c292d] sm:text-5xl">
                      Welcome back,
                      <br />
                      {student.name}!
                    </h2>

                    <p className="mt-4 max-w-lg text-sm leading-7 text-[#806b54]">
                      Continue your journey through the beautiful traditions
                      of Indian classical dance. Practice with dedication
                      and let your expressions tell a story.
                    </p>

                    <button
                      onClick={() => changeTab("schedule")}
                      className="mt-7 inline-flex items-center gap-3 rounded-lg bg-[#a92e32] px-6 py-3 text-xs font-bold tracking-wider text-white transition hover:bg-[#852329]"
                    >
                      VIEW MY CLASSES
                      <ChevronRight size={17} />
                    </button>
                  </div>
                </section>

                {/* STATS */}
                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    icon={<ClipboardCheck />}
                    label="Attendance"
                    value={`${attendance}%`}
                    note="Demo attendance"
                    color="red"
                  />
                  <StatCard
                    icon={<CalendarDays />}
                    label="Classes This Week"
                    value="04"
                    note="Scheduled classes"
                    color="gold"
                  />
                  <StatCard
                    icon={<Award />}
                    label="My Batch"
                    value={student.batch}
                    note={(student.danceStyles?.join(", ") || student.danceStyle || "Not assigned")}
                    color="green"
                  />
                  <StatCard
                    icon={<Images />}
                    label="My Memories"
                    value={String(academyMedia.length).padStart(2, "0")}
                    note="Published academy media"
                    color="pink"
                  />
                </section>

                {/* LOWER DASHBOARD */}
                <section className="grid gap-7 xl:grid-cols-[1.4fr_0.9fr]">

                  {/* UPCOMING CLASSES */}
                  <div className="rounded-2xl border border-[#e9dcb9] bg-[#fffdf5] p-6">
                    <div className="mb-6 flex items-center justify-between">
                      <div>
                        <h3 className="font-serif text-2xl font-bold text-[#85272b]">
                          My Class Schedule
                        </h3>
                        <p className="mt-1 text-xs text-[#9c8059]">
                          Your upcoming learning sessions
                        </p>
                      </div>
                      <button
                        onClick={() => changeTab("schedule")}
                        className="text-xs font-bold text-[#a52e32]"
                      >
                        VIEW ALL →
                      </button>
                    </div>

                    <div className="space-y-3">
                      {schedule.slice(0, 3).map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center gap-4 rounded-xl border border-[#eee3ca] bg-[#fffaf0] p-4"
                        >
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f5e4bf] text-[#9a642d]">
                            <CalendarDays size={21} />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-[#782a2b]">
                              {item.batch?.name || "Assigned batch"}
                            </p>
                            <p className="mt-1 text-xs text-[#987b59]">
                              {new Date(`${item.classDate.slice(0, 10)}T00:00:00`).toLocaleDateString()} · {item.startTime} – {item.endTime}
                            </p>
                          </div>

                          <span className="rounded-full bg-[#f5ead0] px-3 py-1 text-[10px] font-bold text-[#977137]">
                            {item.room || "Room not assigned"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* ATTENDANCE CARD */}
                  <div className="rounded-2xl border border-[#e9dcb9] bg-[#fffdf5] p-6">
                    <h3 className="font-serif text-2xl font-bold text-[#85272b]">
                      Attendance Overview
                    </h3>
                    <p className="mt-1 text-xs text-[#9c8059]">
                      Your learning consistency
                    </p>

                    <div className="my-8 flex justify-center">
                      <div
                        className="relative flex h-44 w-44 items-center justify-center rounded-full"
                        style={{
                          background: `conic-gradient(#a92e32 ${attendance * 3.6}deg, #eee5d1 0deg)`,
                        }}
                      >
                        <div className="flex h-36 w-36 flex-col items-center justify-center rounded-full bg-[#fffdf5]">
                          <span className="font-serif text-4xl font-bold text-[#922a2e]">
                            {attendance}%
                          </span>
                          <span className="mt-1 text-xs text-[#987b59]">
                            Attendance
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#f8f0dd] p-4 text-center">
                      <p className="text-sm font-semibold text-[#7c3030]">
                        Keep up your dedication!
                      </p>
                      <p className="mt-1 text-xs text-[#9b805d]">
                        This is sample data for the portal preview.
                      </p>
                    </div>

                    <button
                      onClick={() => changeTab("attendance")}
                      className="mt-5 w-full rounded-lg border border-[#b88a45] py-3 text-xs font-bold tracking-wider text-[#8f292c] hover:bg-[#fbf1dc]"
                    >
                      VIEW ATTENDANCE HISTORY
                    </button>
                  </div>
                </section>

                {/* GALLERY PREVIEW */}
                <section className="rounded-2xl border border-[#e9dcb9] bg-[#fffdf5] p-6">
                  <div className="mb-6 flex items-center justify-between">
                    <div>
                      <h3 className="font-serif text-2xl font-bold text-[#85272b]">
                        My Dance Memories
                      </h3>
                      <p className="mt-1 text-xs text-[#9c8059]">
                        Special moments from your dance journey
                      </p>
                    </div>

                    <button
                      onClick={() => changeTab("gallery")}
                      className="text-xs font-bold text-[#a52e32]"
                    >
                      OPEN GALLERY →
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                    {galleryItems.map((item) => (
                      <div
                        key={item.title}
                        className={`flex h-36 flex-col items-center justify-center rounded-xl border border-[#e9d8b1] ${item.color}`}
                      >
                        <span className="text-4xl text-[#a32c32]">
                          {item.icon}
                        </span>
                        <p className="mt-3 text-center text-xs font-semibold text-[#76292b]">
                          {item.title}
                        </p>
                        <p className="mt-1 text-[10px] text-[#806b54]">
                          {item.date}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}

            {/* ATTENDANCE PAGE */}
            {activeTab === "attendance" && (
              <section className="space-y-6">
                <PageHeading
                  title="My Attendance"
                  subtitle="Track your class participation and attendance history."
                />

                <div className="rounded-2xl border border-[#e9dcb9] bg-[#fffdf5] p-7">
                  <p className="text-sm text-[#987b59]">Overall Attendance</p>
                  <p className="mt-2 font-serif text-5xl font-bold text-[#a52e32]">
                    {attendance}%
                  </p>
                  <div className="mt-5 h-3 overflow-hidden rounded-full bg-[#eee5d1]">
                    <div
                      className="h-full rounded-full bg-[#a92e32]"
                      style={{ width: `${attendance}%` }}
                    />
                  </div>
                  <p className="mt-3 text-xs text-[#987b59]">
                    Sample attendance percentage. Actual records will come
                    from the academy attendance system.
                  </p>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-[#e9dcb9] bg-[#fffdf5]">
                  <table className="w-full min-w-[550px] text-left text-sm">
                    <thead className="bg-[#f7efd9] text-[#85272b]">
                      <tr>
                        <th className="p-4">Date</th>
                        <th className="p-4">Class</th>
                        <th className="p-4">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ["Sample Date 1", "kuchipudi", "Present"],
                        ["Sample Date 2", "kuchipudi", "Present"],
                        ["Sample Date 3", "Practice Session", "Absent"],
                        ["Sample Date 4", "kuchipudi", "Present"],
                      ].map((row) => (
                        <tr key={row[0]} className="border-t border-[#eee5d1]">
                          <td className="p-4 text-[#806b54]">{row[0]}</td>
                          <td className="p-4 text-[#806b54]">{row[1]}</td>
                          <td className="p-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                row[2] === "Present"
                                  ? "bg-[#e8f0d9] text-[#54743c]"
                                  : "bg-[#f8e2df] text-[#a52e32]"
                              }`}
                            >
                              {row[2]}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* SCHEDULE PAGE */}
            {activeTab === "schedule" && (
              <section className="space-y-6">
                <PageHeading
                  title="My Class Schedule"
                  subtitle="Your assigned batch timetable and dance sessions."
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  {schedule.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-[#e9dcb9] bg-[#fffdf5] p-6 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-[#a92e32]/5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="rounded-lg bg-[#f6e9c9] px-4 py-2 text-sm font-bold text-[#922b30]">
                          {new Date(`${item.classDate.slice(0,10)}T00:00:00`).toLocaleDateString()}
                        </span>
                        <CalendarDays className="text-[#b88a45]" />
                      </div>

                      <h3 className="mt-6 font-serif text-2xl font-bold text-[#85272b]">
                        {item.batch?.name || "Assigned batch"}
                      </h3>

                      <div className="mt-4 space-y-3 text-sm text-[#806b54]">
                        <p className="flex items-center gap-2">
                          <Clock size={17} className="text-[#a52e32]" />
                          {item.startTime} – {item.endTime}
                        </p>
                        <p className="flex items-center gap-2">
                          <MapPin size={17} className="text-[#a52e32]" />
                          {item.room || "Room not assigned"}
                        </p>
                        <p className="text-xs">Instructor: {item.instructor || "Not assigned"}</p>
                      </div>
                    </div>
                  ))}
                  {!schedule.length && <p className="rounded-xl border border-dashed border-[#e9dcb9] p-6 text-sm text-[#806b54]">No classes are scheduled for your current batch yet.</p>}
                </div>
              </section>
            )}

            {/* GALLERY PAGE */}
            {activeTab === "gallery" && (
              <section className="space-y-6">
                <PageHeading title="Academy Dance Gallery" subtitle="Photos and videos published by Tandava Leela Academy." />
                {academyMedia.length ? (
                  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {academyMedia.map((item) => (
                      <article key={item.id} className="overflow-hidden rounded-2xl border border-[#e9dcb9] bg-[#fffdf5] shadow-sm">
                        <div className="aspect-video bg-[#f3ead7]">
                          {item.kind === "image" ? <img src={item.dataUrl} alt={item.title} loading="lazy" className="h-full w-full object-cover" /> : <video src={item.dataUrl} controls preload="metadata" className="h-full w-full object-cover" />}
                        </div>
                        <div className="space-y-3 p-5"><div><h3 className="font-serif text-lg font-bold text-[#85272b]">{item.title}</h3><p className="mt-1 text-xs text-[#987b59]">{item.category} · {new Date(item.createdAt).toLocaleDateString()}</p></div><MediaActions title={item.title} fileName={item.fileName} dataUrl={item.dataUrl} /></div>
                      </article>
                    ))}
                  </div>
                ) : <div className="rounded-2xl border border-dashed border-[#e9dcb9] bg-[#fffdf5] p-10 text-center"><Images size={36} className="mx-auto text-[#c49a3a]"/><h3 className="mt-3 font-serif text-xl font-bold text-[#85272b]">No published media yet</h3><p className="mt-2 text-sm text-[#987b59]">The academy&apos;s photos and videos will appear here after Admin publishes them.</p></div>}
              </section>
            )}

            {/* PROFILE PAGE */}
            {activeTab === "profile" && (
              <section className="space-y-6">
                <PageHeading
                  title="My Profile"
                  subtitle="Your personal academy and student information."
                />

                <div className="rounded-2xl border border-[#e9dcb9] bg-[#fffdf5] p-7">
                  <div className="flex flex-col items-center gap-5 border-b border-[#eee5d1] pb-7 sm:flex-row">
                    <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-[#f0dfb6] bg-[#a92e32] text-white">
                      <UserRound size={46} />
                    </div>
                    <div className="text-center sm:text-left">
                      <h3 className="font-serif text-3xl font-bold text-[#85272b]">
                        {student.name}
                      </h3>
                      <p className="mt-2 text-sm text-[#987b59]">
                        Student ID: {student.id}
                      </p>
                      <span className="mt-3 inline-block rounded-full bg-[#f5e8c9] px-4 py-1 text-xs font-semibold text-[#946d32]">
                        Active Student · Demo
                      </span>
                    </div>
                  </div>

                  <div className="mt-7 grid gap-6 sm:grid-cols-2">
                    <ProfileField label="Student ID" value={student.id} />
                    <ProfileField label="Assigned Batch" value={student.batch} />
                    <ProfileField label="Dance Style" value={(student.danceStyles?.join(", ") || student.danceStyle || "Not assigned")} />
                    <ProfileField label="Joining Date" value={student.joined || "Not available"} />
                  </div>
                </div>
              </section>
            )}

            {activeTab === "settings" && (
              <section className="space-y-6">
                <PageHeading title="Settings" subtitle="Review your student account and portal access." />
                <div className="max-w-3xl rounded-2xl border border-[#e9dcb9] bg-[#fffdf5] p-6 sm:p-8">
                  <div className="flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-full bg-[#f5e8c9] text-[#a52e32]"><Settings size={23}/></div><div><h3 className="font-serif text-2xl font-bold text-[#85272b]">Account information</h3><p className="mt-1 text-sm text-[#987b59]">Your student details are managed by the academy.</p></div></div>
                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <ProfileField label="Student name" value={student.name}/>
                    <ProfileField label="Student ID" value={student.id}/>
                    <ProfileField label="Assigned batch" value={student.batch || "Not assigned"}/>
                    <ProfileField label="Dance style" value={student.danceStyles?.join(", ") || student.danceStyle || "Not assigned"}/>
                  </div>
                  <div className="mt-6 rounded-xl border border-[#ead9aa] bg-[#fbf5e5] p-4"><p className="font-semibold text-[#85272b]">Contact information</p><p className="mt-1 text-sm leading-6 text-[#806b54]">Your registered parent/guardian mobile number cannot be changed from the Student Portal. The parent or guardian can update it from Parent Portal → Settings. For corrections to other student details, contact the academy administrator.</p></div>
                </div>
                <div className="max-w-3xl rounded-2xl border border-[#e9dcb9] bg-[#fffdf5] p-6"><h3 className="font-serif text-xl font-bold text-[#85272b]">Account security</h3><p className="mt-2 text-sm text-[#806b54]">Your portal session expires automatically after 8 hours. Log out when using a shared device.</p><button onClick={logout} className="mt-4 rounded-lg border border-[#B83A3A] px-4 py-2.5 text-sm font-semibold text-[#B83A3A] hover:bg-[#f8e8df]">Log out</button></div>
              </section>
            )}

            {/* FOOTER */}
            <footer className="border-t border-[#e9dcb9] pt-6 text-center">
              <div className="mb-3 flex items-center justify-center gap-2 text-[#a52e32]">
                <Flower2 size={18} />
                <span className="font-serif font-bold tracking-widest">
                  TANDAVA LEELA
                </span>
              </div>
              <p className="text-xs text-[#987b59]">
                Preserving the beauty of Indian classical dance.
              </p>
              <p className="mt-2 text-[10px] text-[#b09a76]">
                Student Portal · Preview Version
              </p>
            </footer>

          </div>
        </main>
      </div>
    </div>
  );
}

/* REUSABLE COMPONENTS */

function StatCard({
  icon,
  label,
  value,
  note,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  note: string;
  color: "red" | "gold" | "green" | "pink";
}) {
  const colors = {
    red: "bg-[#f8e5df] text-[#a52e32]",
    gold: "bg-[#f6edcf] text-[#a47a32]",
    green: "bg-[#e9efd9] text-[#668044]",
    pink: "bg-[#f5e3e6] text-[#a34c61]",
  };

  return (
    <div className="rounded-2xl border border-[#e9dcb9] bg-[#fffdf5] p-5 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-[#a92e32]/5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-[#987b59]">{label}</p>
        <div className={`rounded-xl p-3 ${colors[color]}`}>{icon}</div>
      </div>
      <p className="mt-4 font-serif text-3xl font-bold text-[#85272b]">
        {value}
      </p>
      <p className="mt-1 text-xs text-[#a18b6a]">{note}</p>
    </div>
  );
}

function PageHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="border-b border-[#e9dcb9] pb-5">
      <p className="mb-2 text-[10px] font-bold tracking-[3px] text-[#a47c35]">
        TANDAVA LEELA · STUDENT
      </p>
      <h2 className="font-serif text-3xl font-bold text-[#85272b] sm:text-4xl">
        {title}
      </h2>
      <p className="mt-2 text-sm text-[#987b59]">{subtitle}</p>
    </div>
  );
}

function ProfileField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-[#eee3ca] bg-[#fffaf0] p-4">
      <p className="text-xs text-[#a18b6a]">{label}</p>
      <p className="mt-2 font-semibold text-[#782a2b]">{value}</p>
    </div>
  );
}