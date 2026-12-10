"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  UserRound,
  LogOut,
  Menu,
  X,
  Flower2,
  Phone,
  GraduationCap,
  CheckCircle2,
  XCircle,
  CalendarDays,
  ShieldCheck,
  Settings,
  Images,
} from "lucide-react";
import MediaActions from "@/components/MediaActions";

type DanceStyle = "kuchipudi" | "Western Dance";
type Student = {
  id: string;
  name: string;
  dob?: string;
  gender?: string;
  parent?: string;
  phone: string;
  address?: string;
  danceStyles?: DanceStyle[];
  danceStyle?: DanceStyle;
  batch: string;
  admissionDate?: string;
  photo?: string;
  status?: "Active" | "Inactive";
};
type AttendanceRecord = {
  key: string;
  date: string;
  batch: string;
  danceStyle: DanceStyle;
  studentId: string;
  status: "Present" | "Absent";
  markedAt?: string;
  method?: "Manual" | "QR";
};
type ParentSession = { phone: string; verifiedStudentId: string };
type Tab = "overview" | "children" | "attendance" | "schedule" | "gallery" | "profile" | "settings";
type AcademyMedia = { id: string; title: string; category: string; kind: "image" | "video"; dataUrl: string; fileName: string; createdAt: string; published: boolean };

export default function ParentPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [parent, setParent] = useState<ParentSession | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [selectedChildId, setSelectedChildId] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [mobileDraft, setMobileDraft] = useState("");
  const [mobileMessage, setMobileMessage] = useState("");
  const [mobileError, setMobileError] = useState("");
  const [academyMedia, setAcademyMedia] = useState<AcademyMedia[]>([]);
  const [batchTimetable, setBatchTimetable] = useState<Array<{id:string;classDate:string;startTime:string;endTime:string;room:string|null;instructor:string|null;batch:{name:string;danceStyle:string}}>>([]);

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

  useEffect(() => {
    let cancelled = false;
    async function loadParentPortal() {
      try {
        const [meResponse, attendanceResponse, timetableResponse] = await Promise.all([
          fetch("/api/auth/me", { credentials: "include", cache: "no-store" }),
          fetch("/api/data/attendance", { credentials: "include", cache: "no-store" }),
          fetch("/api/data/timetable", { credentials: "include", cache: "no-store" }),
        ]);
        const [meResult] = await Promise.all([meResponse.json()]);
        if (timetableResponse.ok) {
          const entries = await timetableResponse.json();
          if (!cancelled) setBatchTimetable(Array.isArray(entries) ? entries : []);
        }
        if (cancelled) return;
        const account = meResult?.user as {
          role?: string;
          parent?: {
            name: string;
            phone: string;
            students?: Array<{
              studentId: string;
              name: string;
              dateOfBirth?: string | null;
              danceStyles?: DanceStyle[];
              batch?: { name?: string } | null;
              admissionDate?: string;
              status?: string;
            }>;
          };
        } | undefined;
        if (!meResponse.ok || account?.role !== "PARENT" || !account.parent) {
          window.location.replace("/?parentLogin=1");
          return;
        }
        const parent = account.parent;
        const linked = (account.parent.students || []).map((item) => ({
          id: item.studentId,
          name: item.name,
          dob: item.dateOfBirth || undefined,
          parent: parent.name,
          phone: parent.phone,
          danceStyles: item.danceStyles || [],
          batch: item.batch?.name || "Not assigned",
          admissionDate: item.admissionDate,
          status: item.status === "ACTIVE" ? "Active" : "Inactive",
        })) as Student[];
        if (!linked.length) {
          setParent({ phone: parent.phone, verifiedStudentId: "" });
          setMobileDraft(parent.phone);
          setStudents([]);
          setReady(true);
          return;
        }
        setParent({ phone: parent.phone, verifiedStudentId: linked[0].id });
        setMobileDraft(parent.phone);
        setStudents(linked);
        setSelectedChildId(linked[0].id);
        if (attendanceResponse.ok) {
          const records: Array<{
            id: string;
            classDate: string;
            batch?: { name?: string; danceStyle?: DanceStyle } | null;
            student?: { studentId?: string } | null;
            status: string;
            markedAt?: string;
            method?: string;
          }> = await attendanceResponse.json();
          setAttendance((Array.isArray(records) ? records : []).map((item) => ({
            key: item.id,
            date: String(item.classDate).slice(0, 10),
            batch: item.batch?.name || "",
            danceStyle: (item.batch?.danceStyle || "kuchipudi") as DanceStyle,
            studentId: item.student?.studentId || "",
            status: item.status === "PRESENT" ? "Present" : "Absent",
            markedAt: item.markedAt,
            method: item.method === "QR" ? "QR" : "Manual",
          })));
        }
        setReady(true);
      } catch {
        if (!cancelled) window.location.replace("/?parentLogin=1");
      }
    }
    void loadParentPortal();
    return () => { cancelled = true; };
  }, []);

  const selectedChild = useMemo(
    () => students.find((student) => student.id === selectedChildId) ?? students[0],
    [students, selectedChildId]
  );
  const childAttendance = useMemo(
    () => attendance
      .filter((record) => students.some((student) => student.id === record.studentId))
      .sort((a, b) => b.date.localeCompare(a.date)),
    [attendance, students]
  );
  const presentCount = childAttendance.filter((record) => record.status === "Present").length;
  const absentCount = childAttendance.filter((record) => record.status === "Absent").length;
  const attendanceRate = childAttendance.length
    ? Math.round((presentCount / childAttendance.length) * 100)
    : 0;

  async function saveParentMobile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMobileMessage("");
    setMobileError("");
    const nextPhone = mobileDraft.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(nextPhone)) {
      setMobileError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (nextPhone === parent?.phone) {
      setMobileMessage("Your registered mobile number is already up to date.");
      return;
    }
    try {
      const response = await fetch("/api/account/parent-phone", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ phone: nextPhone }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMobileError(result.error || "Could not update the registered mobile number.");
        return;
      }
      setParent((current) => current ? { ...current, phone: result.phone } : current);
      setStudents((current) => current.map((student) => ({ ...student, phone: result.phone })));
      setMobileDraft(result.phone);
      setMobileMessage(result.message || "Registered mobile number updated.");
    } catch {
      setMobileError("Could not connect to the academy server. Please try again.");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    router.push("/");
  }

  function navigate(nextTab: Tab) {
    setTab(nextTab);
    setSidebarOpen(false);
  }

  if (!ready || !parent || !selectedChild) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#F8F5E6] text-[#8E292F]">
        <p className="font-serif text-lg">Checking parent access…</p>
      </main>
    );
  }

  const navItems: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "children", label: "My Children", icon: Users },
    { id: "attendance", label: "Attendance", icon: CalendarCheck },
    { id: "schedule", label: "Class Timetable", icon: CalendarDays },
    { id: "gallery", label: "Academy Gallery", icon: Images },
    { id: "profile", label: "Parent Profile", icon: UserRound },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F8F5E6] text-[#49382E]">
      <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-[#E9DDBF] bg-[#fffdf5] px-5 lg:hidden">
        <Brand />
        <button onClick={() => setSidebarOpen((open) => !open)} className="rounded-lg border border-[#E9DDBF] p-2 text-[#B83A3A]" aria-label="Toggle menu">
          {sidebarOpen ? <X /> : <Menu />}
        </button>
      </header>

      <div className="flex min-h-screen">
        <aside className={`fixed inset-y-0 left-0 z-40 flex w-[270px] flex-col border-r border-[#E9DDBF] bg-[#fffdf5] transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex h-[100px] items-center border-b border-[#E9DDBF] px-6"><Brand /></div>
          <div className="mx-5 mt-6 rounded-2xl border border-[#E9DDBF] bg-[#F7EED8] p-4">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-full bg-[#B83A3A] text-white"><UserRound size={22} /></div>
              <div className="min-w-0"><p className="truncate font-semibold text-[#76282D]">{selectedChild.parent || "Parent Account"}</p><p className="text-xs text-[#8B7358]">Parent Portal</p></div>
            </div>
            <p className="mt-3 border-t border-[#E4D4B5] pt-3 text-xs text-[#80664C]">{parent.phone}</p>
          </div>
          <nav className="mt-7 flex-1 space-y-2 px-4">
            <p className="mb-3 px-4 text-[10px] font-bold tracking-[2px] text-[#A1844D]">PARENT MENU</p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return <button key={item.id} onClick={() => navigate(item.id)} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${active ? "bg-[#B83A3A] font-semibold text-white shadow-md" : "text-[#765A47] hover:bg-[#F6EDDA] hover:text-[#982C30]"}`}><Icon size={18} />{item.label}</button>;
            })}
          </nav>
          <div className="m-5 rounded-xl border border-[#E9DDBF] bg-[#FBF5E5] p-4 text-xs leading-5 text-[#806B54]">Stay connected with your child&apos;s learning journey and academy updates.</div>
          <button onClick={logout} className="m-5 mt-0 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#B83A3A] hover:bg-[#F8E8DF]"><LogOut size={18} />Logout</button>
        </aside>

        {sidebarOpen && <button aria-label="Close menu" onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-30 bg-black/30 lg:hidden" />}

        <main className="min-w-0 flex-1">
          <header className="hidden h-[76px] items-center justify-between border-b border-[#E9DDBF] bg-[#fffdf5] px-8 lg:flex">
            <div><p className="font-serif text-xl font-bold text-[#85272B]">Parent Portal</p><p className="mt-1 text-xs text-[#987B4D]">Your child&apos;s progress at Tandava Leela</p></div>
            <div className="flex items-center gap-2 rounded-full border border-[#E9DDBF] bg-[#FBF5E5] px-4 py-2 text-xs text-[#80664C]"><ShieldCheck size={16} className="text-[#A47A32]" />Authorized parent view</div>
          </header>

          <div className="mx-auto max-w-7xl space-y-7 p-5 sm:p-8 lg:p-10">
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div><p className="mb-2 text-[10px] font-bold tracking-[3px] text-[#A47A32]">TANDAVA LEELA · PARENT</p><h1 className="font-serif text-3xl font-bold text-[#85272B] sm:text-4xl">{tab === "overview" ? "Welcome to Your Parent Portal" : navItems.find((item) => item.id === tab)?.label}</h1><p className="mt-2 text-sm text-[#987B59]">View your linked children&apos;s academy information.</p></div>
              {students.length > 1 && <label className="text-sm text-[#80664C]">Select child<select value={selectedChildId} onChange={(event) => setSelectedChildId(event.target.value)} className="mt-1 block min-w-52 rounded-xl border border-[#E9DDBF] bg-white px-4 py-3 text-[#49382E] outline-none focus:border-[#B83A3A]">{students.map((student) => <option key={student.id} value={student.id}>{student.name} · {student.id}</option>)}</select></label>}
            </section>

            {tab === "overview" && <>
              <section className="rounded-3xl bg-[#7D292E] p-6 text-white shadow-lg sm:p-8">
                <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center"><div><p className="text-xs tracking-[2px] text-[#F1D58F]">CHILD&apos;S ACADEMY PROFILE</p><h2 className="mt-2 font-serif text-3xl font-bold">{selectedChild.name}</h2><p className="mt-2 text-sm text-[#F6E7CE]">Student ID: {selectedChild.id}</p></div><div className="grid h-16 w-16 place-items-center rounded-2xl border border-white/20 bg-white/10"><GraduationCap size={34} /></div></div>
                <div className="mt-6 grid gap-3 border-t border-white/20 pt-5 sm:grid-cols-3"><Info label="Batch" value={selectedChild.batch || "Not assigned"} /><Info label="Dance style" value={(selectedChild.danceStyles ?? (selectedChild.danceStyle ? [selectedChild.danceStyle] : [])).join(", ") || "Not assigned"} /><Info label="Status" value={selectedChild.status || "Active"} /></div>
              </section>
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Stat icon={<Users size={20} />} label="Linked children" value={String(students.length)} detail="Connected to this mobile" />
                <Stat icon={<CheckCircle2 size={20} />} label="Present" value={String(presentCount)} detail="Recorded sessions" />
                <Stat icon={<XCircle size={20} />} label="Absent" value={String(absentCount)} detail="Recorded sessions" />
                <Stat icon={<CalendarCheck size={20} />} label="Attendance rate" value={`${attendanceRate}%`} detail="Based on recorded sessions" />
              </section>
              <section className="grid gap-5 xl:grid-cols-2">
                <div className="rounded-2xl border border-[#E9DDBF] bg-[#fffdf5] p-6"><h3 className="font-serif text-xl font-bold text-[#85272B]">Recent attendance</h3><div className="mt-4 space-y-3">{childAttendance.filter((record) => record.studentId === selectedChild.id).slice(0, 5).map((record) => <AttendanceRow key={record.key} record={record} />)}{!childAttendance.some((record) => record.studentId === selectedChild.id) && <Empty text="No attendance records are available yet." />}</div></div>
                <div className="rounded-2xl border border-[#E9DDBF] bg-[#fffdf5] p-6"><h3 className="font-serif text-xl font-bold text-[#85272B]">Academy information</h3><div className="mt-5 space-y-4 text-sm text-[#765A47]"><p className="flex items-center gap-3"><GraduationCap size={18} className="text-[#B83A3A]" />{selectedChild.batch || "Batch not assigned"}</p><p className="flex items-center gap-3"><CalendarDays size={18} className="text-[#B83A3A]" />Admission: {selectedChild.admissionDate || "Not available"}</p><p className="flex items-center gap-3"><Phone size={18} className="text-[#B83A3A]" />Registered phone: {selectedChild.phone}</p></div></div>
              </section>
            </>}

            {tab === "children" && <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{students.map((student) => <button key={student.id} onClick={() => setSelectedChildId(student.id)} className={`rounded-2xl border bg-[#fffdf5] p-6 text-left transition hover:-translate-y-1 hover:shadow-lg ${selectedChild.id === student.id ? "border-[#B83A3A] ring-1 ring-[#B83A3A]" : "border-[#E9DDBF]"}`}><div className="flex items-center justify-between"><div className="grid h-12 w-12 place-items-center rounded-full bg-[#F7EED8] text-[#B83A3A]"><GraduationCap size={24} /></div><span className="rounded-full bg-[#EAF0DF] px-3 py-1 text-xs text-[#5E753D]">{student.status || "Active"}</span></div><h3 className="mt-5 font-serif text-xl font-bold text-[#85272B]">{student.name}</h3><p className="mt-1 text-xs text-[#987B59]">{student.id}</p><div className="mt-4 space-y-2 border-t border-[#EEE3CA] pt-4 text-sm text-[#765A47]"><p>{student.batch}</p><p>{(student.danceStyles ?? (student.danceStyle ? [student.danceStyle] : [])).join(", ") || "Dance style not assigned"}</p></div></button>)}</section>}

            {tab === "attendance" && <section className="rounded-2xl border border-[#E9DDBF] bg-[#fffdf5] p-5 sm:p-7"><div className="mb-5"><h2 className="font-serif text-2xl font-bold text-[#85272B]">Attendance history</h2><p className="mt-1 text-sm text-[#987B59]">Only attendance entries for your linked children are shown.</p></div><div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-[#F7EED8] text-xs uppercase tracking-wider text-[#8B6C40]"><tr><th className="rounded-l-lg p-4">Date</th><th className="p-4">Student</th><th className="p-4">Class</th><th className="p-4">Batch</th><th className="rounded-r-lg p-4">Status</th></tr></thead><tbody>{childAttendance.filter((record) => record.studentId === selectedChild.id).map((record) => <tr key={record.key} className="border-b border-[#EEE3CA]"><td className="p-4">{record.date}</td><td className="p-4 font-medium">{selectedChild.name}</td><td className="p-4">{record.danceStyle}</td><td className="p-4">{record.batch}</td><td className="p-4"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${record.status === "Present" ? "bg-[#EAF0DF] text-[#5E753D]" : "bg-[#F9E5E0] text-[#A52E32]"}`}>{record.status}</span></td></tr>)}</tbody></table></div>{!childAttendance.some((record) => record.studentId === selectedChild.id) && <Empty text="No attendance records found for this child." />}</section>}

            {tab === "schedule" && <section className="space-y-4"><div><h2 className="font-serif text-2xl font-bold text-[#85272B]">Current batch timetable</h2><p className="mt-1 text-sm text-[#987B59]">Schedule is based on the selected child&apos;s current batch assignment.</p></div><div className="grid gap-4 md:grid-cols-2">{batchTimetable.filter(item => item.batch?.name === selectedChild.batch).map(item => <article key={item.id} className="rounded-2xl border border-[#E9DDBF] bg-[#fffdf5] p-5"><p className="text-sm font-semibold text-[#A47A32]">{new Date(`${item.classDate.slice(0,10)}T00:00:00`).toLocaleDateString()}</p><h3 className="mt-2 font-serif text-xl text-[#85272B]">{item.batch?.name} · {item.batch?.danceStyle}</h3><p className="mt-2 text-sm">{item.startTime}–{item.endTime}</p><p className="mt-1 text-sm text-[#806b54]">{item.room || "Room not assigned"} · {item.instructor || "Instructor not assigned"}</p></article>)}{!batchTimetable.some(item => item.batch?.name === selectedChild.batch) && <Empty text="No timetable entries are scheduled for this child&apos;s current batch." />}</div></section>}

      {tab === "gallery" && <section className="space-y-6">
              <div><h2 className="font-serif text-2xl font-bold text-[#85272B]">Academy Gallery</h2><p className="mt-1 text-sm text-[#987B59]">Photos and videos published by Tandava Leela Academy.</p></div>
              {academyMedia.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{academyMedia.map((item) => <article key={item.id} className="overflow-hidden rounded-2xl border border-[#E9DDBF] bg-[#fffdf5] shadow-sm"><div className="aspect-video bg-[#F7EED8]">{item.kind === "image" ? <img src={item.dataUrl} alt={item.title} loading="lazy" className="h-full w-full object-cover"/> : <video src={item.dataUrl} controls preload="metadata" className="h-full w-full object-cover"/>}</div><div className="space-y-3 p-5"><div><h3 className="font-serif text-lg font-bold text-[#85272B]">{item.title}</h3><p className="mt-1 text-xs text-[#987B59]">{item.category} · {new Date(item.createdAt).toLocaleDateString()}</p></div><MediaActions title={item.title} fileName={item.fileName} dataUrl={item.dataUrl} /></div></article>)}</div> : <div className="rounded-2xl border border-dashed border-[#E9DDBF] bg-[#fffdf5] p-10 text-center"><Images size={36} className="mx-auto text-[#C49A3A]"/><h3 className="mt-3 font-serif text-xl font-bold text-[#85272B]">No published media yet</h3><p className="mt-2 text-sm text-[#987B59]">The academy&apos;s photos and videos will appear here after Admin publishes them.</p></div>}
            </section>}

            {tab === "profile" && <section className="max-w-3xl rounded-2xl border border-[#E9DDBF] bg-[#fffdf5] p-6 sm:p-8"><div className="mb-6 flex items-center gap-4"><div className="grid h-14 w-14 place-items-center rounded-full bg-[#F7EED8] text-[#B83A3A]"><UserRound size={27} /></div><div><h2 className="font-serif text-2xl font-bold text-[#85272B]">Parent details</h2><p className="text-sm text-[#987B59]">Registered contact information</p></div></div><div className="grid gap-4 sm:grid-cols-2"><Detail label="Parent / guardian" value={selectedChild.parent || "Not provided"} /><Detail label="Registered mobile" value={parent.phone} /><Detail label="Linked child" value={selectedChild.name} /><Detail label="Student ID" value={selectedChild.id} /><Detail label="Address" value={selectedChild.address || "Not provided"} /><Detail label="Child&apos;s batch" value={selectedChild.batch || "Not assigned"} /></div></section>}
            {tab === "settings" && <section className="max-w-3xl space-y-5">
              <div className="rounded-2xl border border-[#E9DDBF] bg-[#fffdf5] p-6 sm:p-8">
                <div className="mb-6 flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-full bg-[#F7EED8] text-[#B83A3A]"><Settings size={23}/></div><div><h2 className="font-serif text-2xl font-bold text-[#85272B]">Parent Settings</h2><p className="mt-1 text-sm text-[#987B59]">Manage the mobile number used for your Parent Portal login.</p></div></div>
                <form onSubmit={saveParentMobile} className="space-y-4">
                  <label className="block text-sm font-medium text-[#765A47]">Registered mobile number<input required inputMode="numeric" autoComplete="tel" maxLength={10} value={mobileDraft} onChange={(event) => setMobileDraft(event.target.value.replace(/\D/g, "").slice(0, 10))} className="mt-2 w-full rounded-xl border border-[#E9DDBF] bg-white px-4 py-3 text-base text-[#49382E] outline-none focus:border-[#B83A3A]" placeholder="10-digit mobile number"/></label>
                  <p className="text-xs leading-5 text-[#987B59]">Changing this number updates the registered contact on all children linked to this Parent account. Use the new number next time you log in. The administrator&apos;s account details are not affected.</p>
                  {mobileError && <p role="alert" className="rounded-lg bg-[#FBE9E5] p-3 text-sm text-[#A83236]">{mobileError}</p>}
                  {mobileMessage && <p role="status" className="rounded-lg bg-[#EAF0DF] p-3 text-sm text-[#4E713C]">{mobileMessage}</p>}
                  <button type="submit" className="rounded-xl bg-[#B83A3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#922D32]">Save mobile number</button>
                </form>
              </div>
              <div className="rounded-2xl border border-[#E9DDBF] bg-[#fffdf5] p-6"><h3 className="font-serif text-xl font-bold text-[#85272B]">Account security</h3><p className="mt-2 text-sm leading-6 text-[#806B54]">Your Parent Portal session expires after 8 hours. Log out when using a shared device. Only the parent account can change its registered mobile number.</p></div>
            </section>}

            <footer className="border-t border-[#E9DDBF] pt-6 text-center text-xs text-[#987B59]"><p className="font-serif font-bold tracking-[2px] text-[#85272B]">TANDAVA LEELA</p><p className="mt-2">Parent Portal · Preview Version</p></footer>
          </div>
        </main>
      </div>
    </div>
  );
}

function Brand() {
  return <div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-full border border-[#C49A3A] bg-[#FFF8DF] text-[#B83A3A]"><Flower2 size={25} /></div><div><h2 className="font-serif text-lg font-bold tracking-wider text-[#8D2428]">TANDAVA LEELA</h2><p className="text-[9px] tracking-[2.5px] text-[#A17D39]">DANCE ACADEMY</p></div></div>;
}
function Info({ label, value }: { label: string; value: string }) { return <div><p className="text-xs text-[#F1D58F]">{label}</p><p className="mt-1 text-sm font-semibold">{value}</p></div>; }
function Stat({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail: string }) { return <div className="rounded-2xl border border-[#E9DDBF] bg-[#fffdf5] p-5"><div className="flex items-center justify-between text-[#A47A32]"><p className="text-xs text-[#987B59]">{label}</p>{icon}</div><p className="mt-3 font-serif text-3xl font-bold text-[#85272B]">{value}</p><p className="mt-1 text-xs text-[#A18B6A]">{detail}</p></div>; }
function Detail({ label, value }: { label: string; value: string }) { return <div className="rounded-xl border border-[#EEE3CA] bg-[#FFFAF0] p-4"><p className="text-xs text-[#A18B6A]">{label}</p><p className="mt-2 break-words font-semibold text-[#782A2B]">{value}</p></div>; }
function AttendanceRow({ record }: { record: AttendanceRecord }) { return <div className="flex items-center justify-between gap-3 rounded-xl border border-[#EEE3CA] bg-[#FFFAF0] p-3"><div><p className="text-sm font-semibold text-[#782A2B]">{record.date}</p><p className="mt-1 text-xs text-[#987B59]">{record.danceStyle} · {record.batch}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${record.status === "Present" ? "bg-[#EAF0DF] text-[#5E753D]" : "bg-[#F9E5E0] text-[#A52E32]"}`}>{record.status}</span></div>; }
function Empty({ text }: { text: string }) { return <p className="rounded-xl border border-dashed border-[#DCCBA6] bg-[#FFFAF0] p-6 text-center text-sm text-[#987B59]">{text}</p>; }
