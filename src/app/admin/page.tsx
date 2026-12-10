"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard, Users, CalendarCheck, Layers, Images, CalendarDays,
  LogOut, Menu, X, Search, Plus, Pencil, Trash2, QrCode, Download,
  UserRound, GraduationCap, UserCheck, RefreshCw, Upload,
  CheckCircle2, AlertCircle, Settings, Eye, EyeOff,
} from "lucide-react";

type DanceStyle = "kuchipudi" | "Western Dance";
type Status = "ACTIVE" | "INACTIVE";
type Student = {
  id: string; studentId: string; name: string; dateOfBirth: string | null;
  gender: string | null; address: string | null; danceStyles: DanceStyle[];
  batchId: string | null; admissionDate: string; photoUrl: string | null;
  qrToken: string; status: Status;
  parent: { id: string; name: string; phone: string };
  batch: { id: string; name: string; danceStyle: DanceStyle } | null;
};
type Parent = { id: string; name: string; phone: string; address: string | null; students: { id: string; studentId: string; name: string; batch: { name: string } | null }[] };
type Batch = { id: string; name: string; danceStyle: DanceStyle; instructor: string | null; days: string[]; startTime: string | null; endTime: string | null; capacity: number; monthlyFee: number; status: Status; _count?: { students: number } };
type Timetable = { id: string; batchId: string; classDate: string; startTime: string; endTime: string; instructor: string | null; room: string | null; notes: string | null; batch: Batch };
type Attendance = { id: string; studentId: string; batchId: string; classDate: string; status: "PRESENT" | "ABSENT"; method: string; markedAt: string; student: { studentId: string; name: string }; batch: { name: string } };
type Media = { id: string; title: string; category: string; kind: "IMAGE" | "VIDEO"; url: string; mimeType: string; sizeBytes: number; published: boolean; createdAt: string; students?: { student: { id: string; studentId: string; name: string } }[] };
type Tab = "Dashboard" | "Students" | "Parents" | "Batches" | "Attendance" | "Timetable" | "Media Gallery" | "Settings";
const STYLES: DanceStyle[] = ["kuchipudi", "Western Dance"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!(init?.body instanceof FormData) && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const response = await fetch(url, { credentials: "same-origin", ...init, headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `Request failed (${response.status})`);
  return payload as T;
}
const inputClass = "w-full rounded-xl border border-[#E5D5AE] bg-white px-3 py-2.5 text-sm text-[#49382E] outline-none focus:border-[#A83236] focus:ring-2 focus:ring-[#A83236]/10";
const buttonClass = "inline-flex items-center justify-center gap-2 rounded-xl bg-[#A83236] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#8E292F] disabled:cursor-not-allowed disabled:opacity-50";
const secondaryClass = "inline-flex items-center justify-center gap-2 rounded-xl border border-[#D9C99E] bg-white px-4 py-2.5 text-sm font-semibold text-[#6B5140] hover:bg-[#F8F1DC]";

export default function AdminPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [parents, setParents] = useState<Parent[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [timetable, setTimetable] = useState<Timetable[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [media, setMedia] = useState<Media[]>([]);
  const [search, setSearch] = useState("");
  const [studentModal, setStudentModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [studentForm, setStudentForm] = useState({ studentId: "", name: "", parentId: "", loginPassword: "", dateOfBirth: "", gender: "", address: "", danceStyles: ["kuchipudi"] as DanceStyle[], batchId: "", admissionDate: "" });
  const [parentModal, setParentModal] = useState(false);
  const [editingParent, setEditingParent] = useState<Parent | null>(null);
  const [parentForm, setParentForm] = useState({ name: "", phone: "", address: "", password: "" });
  const [batchModal, setBatchModal] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [batchForm, setBatchForm] = useState({ name: "", danceStyle: "kuchipudi" as DanceStyle, instructor: "", days: ["Monday", "Wednesday"] as string[], startTime: "16:00", endTime: "17:00", capacity: 20, monthlyFee: 0, studentIds: [] as string[] });
  const [batchStudentSearch, setBatchStudentSearch] = useState("");
  const [classModal, setClassModal] = useState(false);
  const [editingClass, setEditingClass] = useState<Timetable | null>(null);
  const [classForm, setClassForm] = useState({ batchId: "", classDate: "", startTime: "16:00", endTime: "17:00", instructor: "", room: "", notes: "" });
  const [attendanceDate, setAttendanceDate] = useState("");
  const [attendanceBatch, setAttendanceBatch] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaTitle, setMediaTitle] = useState("");
  const [mediaCategory, setMediaCategory] = useState("Performances");
  const [mediaStudents, setMediaStudents] = useState<string[]>([]);
  const [mediaPublished, setMediaPublished] = useState(true);
  const [qrStudent, setQrStudent] = useState<Student | null>(null);
  const [qrData, setQrData] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    // Defer browser-local date initialization until after hydration.
    // This avoids reading the clock during prerender and avoids a
    // synchronous state update in the effect body.
    const timer = window.setTimeout(() => {
      const currentDate = today();
      setStudentForm((current) => current.admissionDate ? current : { ...current, admissionDate: currentDate });
      setClassForm((current) => current.classDate ? current : { ...current, classDate: currentDate });
      setAttendanceDate((current) => current || currentDate);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

// Load all admin data.
const loadAll = useCallback(async () => {
  setLoading(true);
  setError("");

  try {
    const [s, p, b, t, a, m] = await Promise.all([
      api<Student[]>("/api/data/students"),
      api<Parent[]>("/api/data/parents"),
      api<Batch[]>("/api/data/batches"),
      api<Timetable[]>("/api/data/timetable"),
      api<Attendance[]>("/api/data/attendance"),
      api<Media[]>("/api/data/media"),
    ]);

    setStudents(s);
    setParents(p);
    setBatches(b);
    setTimetable(t);
    setAttendance(a);
    setMedia(m);

    if (!attendanceBatch && b.length) {
      setAttendanceBatch(b[0].id);
    }
  } catch (e) {
    setError(e instanceof Error ? e.message : "Could not load admin data");
  } finally {
    setLoading(false);
  }
}, [attendanceBatch]);

  useEffect(() => {
    let active = true;
    api<{ user?: { role?: string } }>("/api/auth/me").then((data) => {
      if (!active) return;
      if (data.user?.role !== "ADMIN") { window.location.replace("/?adminLogin=1"); return; }
      setAuthChecked(true);
    }).catch(() => { if (active) window.location.replace("/?adminLogin=1"); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!authChecked) return;
    const timer = window.setTimeout(() => { void loadAll(); }, 0);
    return () => window.clearTimeout(timer);
  }, [authChecked, loadAll]);
  useEffect(() => {
    if (!cameraOpen) return;
    let stopped = false;
    let stream: MediaStream | null = null;
    let frame = 0;
    async function scan() {
      try {
        const BarcodeDetectorCtor = (window as Window & { BarcodeDetector?: new (options?: { formats: string[] }) => { detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector;
        if (!BarcodeDetectorCtor) { setError("This browser does not support camera QR scanning. Use the manual QR token option."); setCameraOpen(false); return; }
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } } });
        if (stopped || !videoRef.current) { stream.getTracks().forEach(t => t.stop()); return; }
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        const detector = new BarcodeDetectorCtor({ formats: ["qr_code"] });
        const tick = async () => {
          if (stopped || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes[0]?.rawValue) {
              const token = codes[0].rawValue.trim().split("/").filter(Boolean).pop() || codes[0].rawValue.trim();
              const found = students.find(x => x.qrToken === token || x.studentId.toLowerCase() === token.toLowerCase());
              if (found) { setCameraOpen(false); await markAttendance(found, "PRESENT", "QR"); }
              else setError("Scanned QR does not match a student record.");
              return;
            }
          } catch { /* Continue scanning the next frame. */ }
          frame = window.requestAnimationFrame(() => { void tick(); });
        };
        void tick();
      } catch (e) { setError(e instanceof Error ? e.message : "Could not access the camera."); setCameraOpen(false); }
    }
    void scan();
    return () => { stopped = true; if (frame) cancelAnimationFrame(frame); stream?.getTracks().forEach(t => t.stop()); };
  }, [cameraOpen, students]);

  useEffect(() => {
    let cancelled = false;
    async function makeQr() {
      if (!qrStudent) { setQrData(""); return; }
      try { const QRCode = (await import("qrcode")).default; const value = `${location.origin}/student/lookup/${encodeURIComponent(qrStudent.qrToken)}`; const image = await QRCode.toDataURL(value, { width: 320, margin: 2 }); if (!cancelled) setQrData(image); }
      catch { if (!cancelled) setError("QR generation failed. Confirm the qrcode package is installed."); }
    }
    void makeQr(); return () => { cancelled = true; };
  }, [qrStudent]);

  const filteredStudents = useMemo(() => students.filter(s => `${s.studentId} ${s.name} ${s.parent?.name ?? ""} ${s.parent?.phone ?? ""}`.toLowerCase().includes(search.toLowerCase())), [students, search]);
  const activeStudents = students.filter(s => s.status === "ACTIVE").length;
  const selectedBatchStudents = students.filter(s => s.batchId === attendanceBatch && s.status === "ACTIVE");
  const dayAttendance = attendance.filter(a => a.batchId === attendanceBatch && a.classDate.slice(0,10) === attendanceDate);
  const nav: { label: Tab; icon: typeof LayoutDashboard }[] = [
    { label: "Dashboard", icon: LayoutDashboard }, { label: "Students", icon: Users },
    { label: "Parents", icon: UserRound }, { label: "Batches", icon: Layers },
    { label: "Attendance", icon: CalendarCheck }, { label: "Timetable", icon: CalendarDays },
    { label: "Media Gallery", icon: Images }, { label: "Settings", icon: Settings },
  ];
  function flash(message: string) { setNotice(message); window.setTimeout(() => setNotice(""), 3500); }
  function openAddStudent() { setEditingStudent(null); setStudentForm({ studentId: `TL${new Date().getFullYear()}${String(students.length+1).padStart(3,"0")}`, name: "", parentId: parents[0]?.id || "", loginPassword: "", dateOfBirth: "", gender: "", address: "", danceStyles: ["kuchipudi"], batchId: "", admissionDate: today() }); setStudentModal(true); }
  function openEditStudent(s: Student) { setEditingStudent(s); setStudentForm({ studentId: s.studentId, name: s.name, parentId: s.parent.id, loginPassword: "", dateOfBirth: s.dateOfBirth?.slice(0,10) || "", gender: s.gender || "", address: s.address || "", danceStyles: s.danceStyles, batchId: s.batchId || "", admissionDate: s.admissionDate.slice(0,10) }); setStudentModal(true); }
  async function saveStudent(e: React.FormEvent) {
    e.preventDefault(); setError("");
    try {
      if (editingStudent) {
        await api(`/api/data/students/${editingStudent.id}`, { method: "PATCH", body: JSON.stringify({ name: studentForm.name, dateOfBirth: studentForm.dateOfBirth || null, gender: studentForm.gender || null, address: studentForm.address || null, danceStyles: studentForm.danceStyles, batchId: studentForm.batchId || null }) });
      } else {
        await api("/api/data/students", { method: "POST", body: JSON.stringify({ studentId: studentForm.studentId, name: studentForm.name, parentId: studentForm.parentId, loginPassword: studentForm.loginPassword, dateOfBirth: studentForm.dateOfBirth || null, gender: studentForm.gender || null, address: studentForm.address || null, danceStyles: studentForm.danceStyles, batchId: studentForm.batchId || null, admissionDate: studentForm.admissionDate }) });
      }
      setStudentModal(false); await loadAll(); flash(editingStudent ? "Student record updated." : "Student registered successfully.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save student"); }
  }
  async function changeStudentStatus(s: Student) { try { await api(`/api/data/students/${s.id}`, { method: "PATCH", body: JSON.stringify({ status: s.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" }) }); await loadAll(); } catch (e) { setError(e instanceof Error ? e.message : "Could not update status"); } }
  async function deleteStudent(s: Student) { if (!confirm(`Permanently delete ${s.name} (${s.studentId})? Attendance history linked to this student will also be removed.`)) return; try { await api(`/api/data/students/${s.id}`, { method: "DELETE" }); await loadAll(); flash("Student deleted."); } catch (e) { setError(e instanceof Error ? e.message : "Could not delete student"); } }
  function openParent(p?: Parent) { setEditingParent(p || null); setParentForm(p ? { name:p.name, phone:p.phone, address:p.address || "", password:"" } : { name:"", phone:"", address:"", password:"" }); setParentModal(true); }
  async function createParent(e: React.FormEvent) { e.preventDefault(); try { if (editingParent) { await api(`/api/data/parents/${editingParent.id}`, { method:"PATCH", body:JSON.stringify({ name:parentForm.name, phone:parentForm.phone, address:parentForm.address }) }); flash("Parent account updated."); } else { await api("/api/data/parents", { method: "POST", body: JSON.stringify(parentForm) }); flash("Parent account created."); } setParentModal(false); setEditingParent(null); setParentForm({ name:"", phone:"", address:"", password:"" }); await loadAll(); } catch (e) { setError(e instanceof Error ? e.message : "Could not save parent"); } }
  function openBatch(b?: Batch) {
    setEditingBatch(b || null);
    setBatchStudentSearch("");
    setBatchForm(b ? {
      name: b.name, danceStyle: b.danceStyle, instructor: b.instructor || "",
      days: b.days, startTime: b.startTime || "16:00", endTime: b.endTime || "17:00",
      capacity: b.capacity, monthlyFee: b.monthlyFee,
      studentIds: students.filter((s) => s.batchId === b.id).map((s) => s.id),
    } : {
      name: "", danceStyle: "kuchipudi", instructor: "",
      days: ["Monday", "Wednesday"], startTime: "16:00", endTime: "17:00",
      capacity: 20, monthlyFee: 0, studentIds: [],
    });
    setBatchModal(true);
  }

  async function saveBatch(e: React.FormEvent) {
    e.preventDefault();
    try {
      const body = { ...batchForm, status: editingBatch?.status || "ACTIVE" };
      await api(editingBatch ? `/api/data/batches/${editingBatch.id}` : "/api/data/batches", {
        method: editingBatch ? "PATCH" : "POST",
        body: JSON.stringify(body),
      });
      setBatchModal(false);
      await loadAll();
      flash("Batch and student assignments saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save batch");
    }
  }
  async function deleteBatch(b: Batch) { if (!confirm(`Delete ${b.name}?`)) return; try { await api(`/api/data/batches/${b.id}`, { method:"DELETE" }); await loadAll(); } catch (e) { setError(e instanceof Error ? e.message : "Could not delete batch"); } }
  function openClass(item?: Timetable) { setEditingClass(item || null); setClassForm(item ? { batchId:item.batchId, classDate:item.classDate.slice(0,10), startTime:item.startTime, endTime:item.endTime, instructor:item.instructor || "", room:item.room || "", notes:item.notes || "" } : { batchId:batches[0]?.id || "", classDate:today(), startTime:"16:00", endTime:"17:00", instructor:batches[0]?.instructor || "", room:"", notes:"" }); setClassModal(true); }
  async function createClass(e: React.FormEvent) { e.preventDefault(); try { await api(editingClass ? `/api/data/timetable/${editingClass.id}` : "/api/data/timetable", { method:editingClass?"PATCH":"POST", body:JSON.stringify(classForm) }); setClassModal(false); setEditingClass(null); await loadAll(); flash(editingClass?"Timetable entry updated.":"Timetable entry created."); } catch (e) { setError(e instanceof Error ? e.message : "Could not save class"); } }
  async function deleteClass(item: Timetable) { if (!confirm("Delete this timetable entry?")) return; try { await api(`/api/data/timetable/${item.id}`, { method:"DELETE" }); await loadAll(); } catch (e) { setError(e instanceof Error ? e.message : "Could not delete timetable entry"); } }
  async function markAttendance(s: Student, status: "PRESENT" | "ABSENT", method = "MANUAL") { if (!s.batchId) return; try { await api("/api/data/attendance", { method:"POST", body:JSON.stringify({ studentId:s.id, batchId:s.batchId, classDate:attendanceDate, status, method }) }); await loadAll(); } catch (e) { setError(e instanceof Error ? e.message : "Could not save attendance"); } }
  async function scanQr() { const raw = prompt("Paste the student QR URL or token:"); if (!raw) return; const token = raw.trim().split("/").filter(Boolean).pop() || raw.trim(); const s = students.find(x => x.qrToken === token || x.studentId.toLowerCase() === token.toLowerCase()); if (!s) { setError("QR code does not match a student in the database."); return; } if (!s.batchId) { setError("This student is not assigned to a batch."); return; } setAttendanceBatch(s.batchId); await markAttendance(s,"PRESENT","QR"); }
  async function uploadMedia(e: React.FormEvent) { e.preventDefault(); if (!mediaFile) { setError("Choose a photo or video first."); return; } try { const form = new FormData(); form.set("file", mediaFile); const uploaded = await api<{url:string;mimeType:string;sizeBytes:number}>("/api/media/upload", { method:"POST", body:form }); await api("/api/data/media", { method:"POST", body:JSON.stringify({ title:mediaTitle || mediaFile.name, category:mediaCategory, url:uploaded.url, mimeType:uploaded.mimeType, sizeBytes:uploaded.sizeBytes, published:mediaPublished, studentIds:mediaStudents }) }); setMediaFile(null); setMediaTitle(""); setMediaStudents([]); await loadAll(); flash("Media uploaded."); } catch (e) { setError(e instanceof Error ? e.message : "Media upload failed"); } }
  async function updateMedia(m: Media, patch: Partial<Media>) { try { await api(`/api/data/media/${m.id}`, { method:"PATCH", body:JSON.stringify(patch) }); await loadAll(); } catch (e) { setError(e instanceof Error ? e.message : "Could not update media"); } }
  async function deleteMedia(m: Media) { if (!confirm(`Delete ${m.title}?`)) return; try { await api(`/api/data/media/${m.id}`, { method:"DELETE" }); await loadAll(); } catch (e) { setError(e instanceof Error ? e.message : "Could not delete media"); } }
  async function logout() { try { await api("/api/auth/logout", { method:"POST", body:JSON.stringify({}) }); } finally { router.push("/"); } }

  if (!authChecked) return <main className="min-h-screen grid place-items-center bg-[#F8F5E6] text-[#8E292F]">Verifying administrator session…</main>;
  return <main className="min-h-screen bg-[#F8F5E6] text-[#49382E]">
    <div className="sticky top-0 z-40 flex items-center justify-between border-b border-[#E5D5AE] bg-[#FFFDF3] p-4 lg:hidden"><div><b className="font-serif text-[#8E292F]">TANDAVA LEELA</b><p className="text-xs">Administration · {tab}</p></div><button onClick={()=>setSidebarOpen(!sidebarOpen)} aria-label="Toggle menu">{sidebarOpen?<X/>:<Menu/>}</button></div>
    <div className="flex min-h-screen">
      <aside className={`${sidebarOpen?"translate-x-0":"-translate-x-full"} fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#A83236] p-5 text-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0`}><div className="mb-8"><p className="text-xs tracking-[3px] text-[#F4D77E]">TANDAVA LEELA</p><h1 className="mt-1 font-serif text-2xl">Administration</h1></div><nav className="flex-1 space-y-1">{nav.map(n=>{const Icon=n.icon;return <button key={n.label} onClick={()=>{setTab(n.label);setSidebarOpen(false);setError("");}} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm ${tab===n.label?"bg-[#FFFDF3] font-bold text-[#8E292F]":"text-white/90 hover:bg-white/10"}`}><Icon size={18}/>{n.label}</button>;})}</nav><button onClick={logout} className="mt-6 flex items-center gap-3 rounded-xl border border-white/30 px-4 py-3 text-sm"><LogOut size={18}/>Sign out</button></aside>
      <section className="min-w-0 flex-1"><header className="hidden items-center justify-between border-b border-[#E5D5AE] bg-[#FFFDF3] px-8 py-5 lg:flex"><div><p className="text-xs uppercase tracking-[2px] text-[#A87919]">Tandava Leela / Admin</p><h2 className="font-serif text-2xl text-[#8E292F]">{tab}</h2></div><button onClick={()=>void loadAll()} className={secondaryClass}><RefreshCw size={16}/>Refresh data</button></header><div className="p-4 sm:p-6 lg:p-8">
        {error&&<div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"><AlertCircle size={18} className="mt-0.5 shrink-0"/>{error}<button className="ml-auto" onClick={()=>setError("")}>×</button></div>}{notice&&<div className="mb-4 flex items-center gap-2 rounded-xl bg-green-50 p-3 text-sm text-green-800"><CheckCircle2 size={18}/>{notice}</div>}
        {loading&&<p className="mb-3 text-sm text-[#8A735C]">Refreshing database records…</p>}
        {tab==="Dashboard"&&<><div className="mb-6 rounded-2xl bg-gradient-to-r from-[#8E292F] to-[#B83A3A] p-6 text-white sm:p-8"><p className="text-xs tracking-[3px] text-[#F4D77E]">ACADEMY OVERVIEW</p><h3 className="mt-2 font-serif text-3xl">Welcome to Tandava Leela</h3><p className="mt-2 text-sm text-white/80">Manage students, classes, attendance and academy media from one place.</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[{label:"Total students",value:students.length,icon:GraduationCap},{label:"Active students",value:activeStudents,icon:UserCheck},{label:"Parents",value:parents.length,icon:Users},{label:"Active batches",value:batches.filter(b=>b.status==="ACTIVE").length,icon:Layers}].map(x=>{const Icon=x.icon;return <div key={x.label} className="rounded-2xl border border-[#E5D5AE] bg-[#FFFDF3] p-5"><div className="flex items-center justify-between"><span className="text-sm text-[#796653]">{x.label}</span><Icon className="text-[#A83236]"/></div><p className="mt-3 text-3xl font-bold text-[#8E292F]">{x.value}</p></div>;})}</div><div className="mt-6 grid gap-4 lg:grid-cols-2"><div className="rounded-2xl border border-[#E5D5AE] bg-[#FFFDF3] p-5"><h3 className="font-serif text-xl text-[#8E292F]">Dance enrollment</h3>{STYLES.map(style=><div key={style} className="mt-4"><div className="flex justify-between text-sm"><span>{style}</span><b>{students.filter(s=>s.danceStyles.includes(style)).length}</b></div><div className="mt-2 h-2 rounded-full bg-[#F0E5CA]"><div className="h-2 rounded-full bg-[#B83A3A]" style={{width:`${students.length?students.filter(s=>s.danceStyles.includes(style)).length/students.length*100:0}%`}}/></div></div>)}</div><div className="rounded-2xl border border-[#E5D5AE] bg-[#FFFDF3] p-5"><h3 className="font-serif text-xl text-[#8E292F]">Quick actions</h3><div className="mt-4 flex flex-wrap gap-2"><button className={buttonClass} onClick={openAddStudent}><Plus size={16}/>Register student</button><button className={secondaryClass} onClick={()=>setParentModal(true)}><Plus size={16}/>Add parent</button><button className={secondaryClass} onClick={()=>openBatch()}><Plus size={16}/>Create batch</button></div></div></div></>}
        {tab==="Students"&&<><div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="relative flex-1"><Search className="absolute left-3 top-3 text-[#A58B6B]" size={17}/><input className={`${inputClass} pl-10`} placeholder="Search name, student ID, parent or phone" value={search} onChange={e=>setSearch(e.target.value)}/></div><button className={buttonClass} onClick={openAddStudent}><Plus size={17}/>Register student</button></div><div className="overflow-x-auto rounded-2xl border border-[#E5D5AE] bg-[#FFFDF3]"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-[#F4EBD5] text-[#8E292F]"><tr>{["Student","Parent / phone","Dance style","Batch","Status","Actions"].map(x=><th key={x} className="p-4">{x}</th>)}</tr></thead><tbody>{filteredStudents.map(s=><tr key={s.id} className="border-t border-[#EEE3C9]"><td className="p-4"><b>{s.name}</b><p className="text-xs text-[#A87919]">{s.studentId}</p></td><td className="p-4">{s.parent?.name}<p className="text-xs text-[#796653]">{s.parent?.phone}</p></td><td className="p-4">{s.danceStyles.join(" + ")}</td><td className="p-4">{s.batch?.name || "Not assigned"}</td><td className="p-4"><span className={`rounded-full px-2 py-1 text-xs ${s.status==="ACTIVE"?"bg-green-100 text-green-800":"bg-gray-100 text-gray-600"}`}>{s.status}</span></td><td className="p-4"><div className="flex flex-wrap gap-2"><button title="Edit" onClick={()=>openEditStudent(s)} className={secondaryClass}><Pencil size={14}/></button><button title="QR code" onClick={()=>setQrStudent(s)} className={secondaryClass}><QrCode size={14}/></button><button title="Activate/deactivate" onClick={()=>void changeStudentStatus(s)} className={secondaryClass}>{s.status==="ACTIVE"?<EyeOff size={14}/>:<Eye size={14}/>}</button><button title="Delete" onClick={()=>void deleteStudent(s)} className="rounded-xl border border-red-200 p-2 text-red-700"><Trash2 size={14}/></button></div></td></tr>)}</tbody></table>{!filteredStudents.length&&<p className="p-8 text-center text-sm text-[#796653]">No students found.</p>}</div></>}
        {tab==="Parents"&&<><div className="mb-5 flex justify-end"><button className={buttonClass} onClick={()=>openParent()}><Plus size={17}/>Create parent account</button></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{parents.map(p=><article key={p.id} className="rounded-2xl border border-[#E5D5AE] bg-[#FFFDF3] p-5"><div className="flex items-start justify-between"><div><h3 className="font-semibold text-[#8E292F]">{p.name}</h3><p className="mt-1 text-sm">{p.phone}</p><p className="text-xs text-[#796653]">{p.address||"No address provided"}</p></div><button onClick={()=>openParent(p)} className={secondaryClass}><Pencil size={14}/>Edit</button></div><div className="mt-4 border-t border-[#EEE3C9] pt-3"><p className="text-xs font-bold uppercase text-[#A87919]">Linked children ({p.students.length})</p>{p.students.map(s=><p key={s.id} className="mt-2 text-sm">{s.name} <span className="text-xs text-[#796653]">· {s.studentId} · {s.batch?.name||"No batch"}</span></p>)}</div></article>)}</div></>}
        {tab==="Batches"&&<><div className="mb-5 flex justify-end"><button className={buttonClass} onClick={()=>openBatch()}><Plus size={17}/>Create batch</button></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{batches.map(b=><article key={b.id} className="rounded-2xl border border-[#E5D5AE] bg-[#FFFDF3] p-5"><div className="flex justify-between"><div><h3 className="font-serif text-xl text-[#8E292F]">{b.name}</h3><p className="text-sm">{b.danceStyle}</p></div><Layers className="text-[#C49A3A]"/></div><p className="mt-3 text-sm text-[#796653]">{b.days.join(", ")} · {b.startTime||"--:--"}–{b.endTime||"--:--"}</p><p className="mt-1 text-sm">Instructor: {b.instructor||"Not assigned"}</p><p className="mt-1 text-sm">Enrolled: {b._count?.students??students.filter(s=>s.batchId===b.id).length}/{b.capacity} · ₹{b.monthlyFee}/month</p><div className="mt-4 flex gap-2"><button onClick={()=>openBatch(b)} className={secondaryClass}><Pencil size={14}/>Edit</button><button onClick={()=>void deleteBatch(b)} className="rounded-xl border border-red-200 px-3 py-2 text-sm text-red-700"><Trash2 size={14}/>Delete</button></div></article>)}</div></>}
        {tab==="Attendance"&&<><div className="mb-5 grid gap-3 sm:grid-cols-3"><label className="text-sm">Class date<input type="date" className={`${inputClass} mt-1`} value={attendanceDate} onChange={e=>setAttendanceDate(e.target.value)}/></label><label className="text-sm">Batch<select className={`${inputClass} mt-1`} value={attendanceBatch} onChange={e=>setAttendanceBatch(e.target.value)}>{batches.map(b=><option key={b.id} value={b.id}>{b.name} · {b.danceStyle}</option>)}</select></label><div className="flex items-end"><div className="flex gap-2"><button onClick={()=>setCameraOpen(true)} className={secondaryClass}><QrCode size={16}/>Scan with camera</button><button onClick={()=>void scanQr()} className={secondaryClass}>Enter token</button></div></div></div><div className="overflow-x-auto rounded-2xl border border-[#E5D5AE] bg-[#FFFDF3]"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-[#F4EBD5] text-[#8E292F]"><tr>{["Student","Student ID","Attendance","Mark"].map(x=><th key={x} className="p-4">{x}</th>)}</tr></thead><tbody>{selectedBatchStudents.map(s=>{const rec=dayAttendance.find(a=>a.studentId===s.id);return <tr key={s.id} className="border-t border-[#EEE3C9]"><td className="p-4 font-semibold">{s.name}</td><td className="p-4">{s.studentId}</td><td className="p-4">{rec?.status||"Not marked"}</td><td className="p-4"><div className="flex gap-2"><button onClick={()=>void markAttendance(s,"PRESENT")} className="rounded-lg bg-green-100 px-3 py-2 text-xs font-semibold text-green-800">Present</button><button onClick={()=>void markAttendance(s,"ABSENT")} className="rounded-lg bg-red-100 px-3 py-2 text-xs font-semibold text-red-800">Absent</button></div></td></tr>;})}</tbody></table>{!selectedBatchStudents.length&&<p className="p-8 text-center text-sm">No active students in this batch.</p>}</div></>}
        {tab==="Timetable"&&<><div className="mb-5 flex justify-end"><button className={buttonClass} onClick={()=>openClass()}><Plus size={17}/>Schedule class</button></div><div className="overflow-x-auto rounded-2xl border border-[#E5D5AE] bg-[#FFFDF3]"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[#F4EBD5] text-[#8E292F]"><tr>{["Date","Batch","Time","Instructor","Room","Actions"].map(x=><th key={x} className="p-4">{x}</th>)}</tr></thead><tbody>{timetable.map(t=><tr key={t.id} className="border-t border-[#EEE3C9]"><td className="p-4">{t.classDate.slice(0,10)}</td><td className="p-4">{t.batch?.name}</td><td className="p-4">{t.startTime}–{t.endTime}</td><td className="p-4">{t.instructor||"—"}</td><td className="p-4">{t.room||"—"}</td><td className="p-4"><div className="flex gap-2"><button onClick={()=>openClass(t)} className="rounded-lg border border-[#D9C99E] p-2 text-[#6B5140]"><Pencil size={14}/></button><button onClick={()=>void deleteClass(t)} className="rounded-lg border border-red-200 p-2 text-red-700"><Trash2 size={14}/></button></div></td></tr>)}</tbody></table>{!timetable.length&&<p className="p-8 text-center text-sm">No classes scheduled yet.</p>}</div></>}
        {tab==="Media Gallery"&&<><form onSubmit={uploadMedia} className="mb-6 grid gap-3 rounded-2xl border border-[#E5D5AE] bg-[#FFFDF3] p-5 md:grid-cols-2"><h3 className="md:col-span-2 font-serif text-xl text-[#8E292F]">Upload academy media</h3><input className={inputClass} placeholder="Media title" value={mediaTitle} onChange={e=>setMediaTitle(e.target.value)}/><input className={inputClass} placeholder="Category (e.g. Performances)" value={mediaCategory} onChange={e=>setMediaCategory(e.target.value)}/><input className={inputClass} type="file" accept="image/*,video/mp4,video/webm" onChange={e=>setMediaFile(e.target.files?.[0]||null)}/><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={mediaPublished} onChange={e=>setMediaPublished(e.target.checked)}/>Publish immediately</label><label className="text-sm md:col-span-2">Tag students (leave empty for general academy media)<select multiple className={`${inputClass} mt-1 min-h-28`} value={mediaStudents} onChange={e=>setMediaStudents(Array.from(e.target.selectedOptions).map(o=>o.value))}>{students.map(s=><option key={s.id} value={s.id}>{s.name} · {s.studentId}</option>)}</select></label><button className={`${buttonClass} md:col-span-2`} disabled={!mediaFile}><Upload size={16}/>Upload media</button></form><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{media.map(m=><article key={m.id} className="overflow-hidden rounded-2xl border border-[#E5D5AE] bg-[#FFFDF3]"><div className="aspect-video bg-[#F0E5CA]">{m.kind==="IMAGE"?<img src={m.url} alt={m.title} className="h-full w-full object-cover"/>:<video src={m.url} controls className="h-full w-full object-cover"/>}</div><div className="p-4"><div className="flex justify-between gap-2"><h3 className="font-semibold text-[#8E292F]">{m.title}</h3><span className="text-xs">{m.published?"Published":"Hidden"}</span></div><p className="mt-1 text-xs text-[#796653]">{m.category} · {m.kind}</p><p className="mt-2 text-xs text-[#796653]">{m.students?.map(x=>x.student.name).join(", ")||"General gallery"}</p><div className="mt-3 flex gap-2"><button onClick={()=>void updateMedia(m,{published:!m.published})} className={secondaryClass}>{m.published?"Hide":"Publish"}</button><button onClick={()=>void deleteMedia(m)} className="rounded-xl border border-red-200 px-3 py-2 text-sm text-red-700"><Trash2 size={14}/></button></div></div></article>)}</div></>}
        {tab==="Settings"&&<div className="max-w-2xl rounded-2xl border border-[#E5D5AE] bg-[#FFFDF3] p-6"><h3 className="font-serif text-2xl text-[#8E292F]">Administrator session</h3><p className="mt-2 text-sm text-[#796653]">Your session is protected by a server-managed HTTP-only cookie. Signing out invalidates the browser session.</p><button onClick={logout} className={`${buttonClass} mt-5`}><LogOut size={16}/>Sign out</button></div>}
      </div></section>
    </div>

    {studentModal&&<div className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/50 p-4"><form onSubmit={saveStudent} className="my-8 w-full max-w-2xl space-y-4 rounded-2xl bg-[#FFFDF3] p-6"><div className="flex justify-between"><h3 className="font-serif text-2xl text-[#8E292F]">{editingStudent?"Edit student":"Register student"}</h3><button type="button" onClick={()=>setStudentModal(false)}><X/></button></div><div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">Student ID<input required disabled={!!editingStudent} className={`${inputClass} mt-1`} value={studentForm.studentId} onChange={e=>setStudentForm({...studentForm,studentId:e.target.value.toUpperCase()})}/></label><label className="text-sm">Full name<input required className={`${inputClass} mt-1`} value={studentForm.name} onChange={e=>setStudentForm({...studentForm,name:e.target.value})}/></label><label className="text-sm">Parent account<select required className={`${inputClass} mt-1`} value={studentForm.parentId} onChange={e=>setStudentForm({...studentForm,parentId:e.target.value})}><option value="">Select parent</option>{parents.map(p=><option key={p.id} value={p.id}>{p.name} · {p.phone}</option>)}</select></label>{!editingStudent&&<label className="text-sm">Student login password<input required minLength={10} type="password" className={`${inputClass} mt-1`} value={studentForm.loginPassword} onChange={e=>setStudentForm({...studentForm,loginPassword:e.target.value})}/></label>}<label className="text-sm">Date of birth<input type="date" className={`${inputClass} mt-1`} value={studentForm.dateOfBirth} onChange={e=>setStudentForm({...studentForm,dateOfBirth:e.target.value})}/></label><label className="text-sm">Gender<select className={`${inputClass} mt-1`} value={studentForm.gender} onChange={e=>setStudentForm({...studentForm,gender:e.target.value})}><option value="">Not specified</option><option>Female</option><option>Male</option><option>Other</option></select></label><label className="text-sm sm:col-span-2">Address<input className={`${inputClass} mt-1`} value={studentForm.address} onChange={e=>setStudentForm({...studentForm,address:e.target.value})}/></label><fieldset className="sm:col-span-2"><legend className="mb-2 text-sm">Dance styles</legend><div className="flex gap-5">{STYLES.map(style=><label key={style} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={studentForm.danceStyles.includes(style)} onChange={e=>setStudentForm({...studentForm,danceStyles:e.target.checked?[...studentForm.danceStyles,style]:studentForm.danceStyles.filter(x=>x!==style)})}/>{style}</label>)}</div></fieldset><label className="text-sm">Batch<select className={`${inputClass} mt-1`} value={studentForm.batchId} onChange={e=>setStudentForm({...studentForm,batchId:e.target.value})}><option value="">No batch yet</option>{batches.filter(b=>b.status==="ACTIVE"&&studentForm.danceStyles.includes(b.danceStyle)).map(b=><option key={b.id} value={b.id}>{b.name} · {b.danceStyle} ({b._count?.students??students.filter(s=>s.batchId===b.id).length}/{b.capacity})</option>)}</select></label><label className="text-sm">Admission date<input required type="date" disabled={!!editingStudent} className={`${inputClass} mt-1`} value={studentForm.admissionDate} onChange={e=>setStudentForm({...studentForm,admissionDate:e.target.value})}/></label></div><div className="flex justify-end gap-2"><button type="button" className={secondaryClass} onClick={()=>setStudentModal(false)}>Cancel</button><button className={buttonClass}>{editingStudent?"Save changes":"Register student"}</button></div></form></div>}
    {parentModal&&<div className="fixed inset-0 z-[60] grid place-items-center bg-black/50 p-4"><form onSubmit={createParent} className="w-full max-w-lg space-y-4 rounded-2xl bg-[#FFFDF3] p-6"><div className="flex justify-between"><h3 className="font-serif text-2xl text-[#8E292F]">{editingParent?"Edit parent account":"Create parent account"}</h3><button type="button" onClick={()=>setParentModal(false)}><X/></button></div><label className="block text-sm">Parent name<input required className={`${inputClass} mt-1`} value={parentForm.name} onChange={e=>setParentForm({...parentForm,name:e.target.value})}/></label><label className="block text-sm">Mobile number<input required pattern="[6-9][0-9]{9}" className={`${inputClass} mt-1`} value={parentForm.phone} onChange={e=>setParentForm({...parentForm,phone:e.target.value})}/></label><label className="block text-sm">Address<input className={`${inputClass} mt-1`} value={parentForm.address} onChange={e=>setParentForm({...parentForm,address:e.target.value})}/></label>{!editingParent&&<label className="block text-sm">Initial password (minimum 10 characters)<input required minLength={10} type="password" className={`${inputClass} mt-1`} value={parentForm.password} onChange={e=>setParentForm({...parentForm,password:e.target.value})}/></label>}<div className="flex justify-end gap-2"><button type="button" className={secondaryClass} onClick={()=>setParentModal(false)}>Cancel</button><button className={buttonClass}>{editingParent?"Save changes":"Create account"}</button></div></form></div>}
    {batchModal&&<div className="fixed inset-0 z-[60] grid place-items-center bg-black/50 p-4"><form onSubmit={saveBatch} className="max-h-[92dvh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl bg-[#FFFDF3] p-6"><div className="flex justify-between"><h3 className="font-serif text-2xl text-[#8E292F]">{editingBatch?"Edit batch":"Create batch"}</h3><button type="button" onClick={()=>setBatchModal(false)}><X/></button></div><div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">Batch name<input required className={`${inputClass} mt-1`} value={batchForm.name} onChange={e=>setBatchForm({...batchForm,name:e.target.value})}/></label><label className="text-sm">Dance style<select className={`${inputClass} mt-1`} value={batchForm.danceStyle} onChange={e=>setBatchForm({...batchForm,danceStyle:e.target.value as DanceStyle})}>{STYLES.map(s=><option key={s}>{s}</option>)}</select></label><label className="text-sm">Instructor<input className={`${inputClass} mt-1`} value={batchForm.instructor} onChange={e=>setBatchForm({...batchForm,instructor:e.target.value})}/></label><label className="text-sm">Capacity<input required type="number" min="1" max="200" className={`${inputClass} mt-1`} value={batchForm.capacity} onChange={e=>setBatchForm({...batchForm,capacity:Number(e.target.value)})}/></label><label className="text-sm">Start time<input required type="time" className={`${inputClass} mt-1`} value={batchForm.startTime} onChange={e=>setBatchForm({...batchForm,startTime:e.target.value})}/></label><label className="text-sm">End time<input required type="time" className={`${inputClass} mt-1`} value={batchForm.endTime} onChange={e=>setBatchForm({...batchForm,endTime:e.target.value})}/></label><label className="text-sm">Monthly fee (₹)<input type="number" min="0" className={`${inputClass} mt-1`} value={batchForm.monthlyFee} onChange={e=>setBatchForm({...batchForm,monthlyFee:Number(e.target.value)})}/></label><fieldset className="sm:col-span-2"><legend className="mb-2 text-sm">Class days</legend><div className="flex flex-wrap gap-3">{DAYS.map(day=><label key={day} className="flex items-center gap-1 text-xs"><input type="checkbox" checked={batchForm.days.includes(day)} onChange={e=>setBatchForm({...batchForm,days:e.target.checked?[...batchForm.days,day]:batchForm.days.filter(d=>d!==day)})}/>{day.slice(0,3)}</label>)}</div></fieldset></div>
      <section className="rounded-xl border border-[#E5D5AE] bg-[#FFF9E9] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div><h4 className="font-semibold text-[#8E292F]">Assign students to this batch</h4><p className="text-xs text-[#796653]">Select the students who should attend this batch. Their timetable will follow this batch.</p></div>
          <span className="rounded-full bg-[#F0E2BD] px-3 py-1 text-xs font-semibold text-[#6B5140]">{batchForm.studentIds.length} selected / {batchForm.capacity} capacity</span>
        </div>
        <input className={`${inputClass} mb-3`} placeholder="Search student name or ID..." value={batchStudentSearch} onChange={(e) => setBatchStudentSearch(e.target.value)} />
        <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-[#E5D5AE] bg-white p-3">
          {students.filter((s) => `${s.name} ${s.studentId}`.toLowerCase().includes(batchStudentSearch.toLowerCase())).map((s) => {
            const compatible = s.status === "ACTIVE" && s.danceStyles.includes(batchForm.danceStyle);
            const checked = batchForm.studentIds.includes(s.id);
            return <label key={s.id} className={`flex items-center gap-3 rounded-lg p-2 text-sm ${compatible ? "cursor-pointer hover:bg-[#FFF4D8]" : "cursor-not-allowed opacity-50"}`}>
              <input type="checkbox" checked={checked} disabled={!compatible && !checked} onChange={(e) => setBatchForm((current) => ({ ...current, studentIds: e.target.checked ? [...current.studentIds, s.id] : current.studentIds.filter((id) => id !== s.id) }))} />
              <span className="min-w-0 flex-1"><span className="block font-semibold text-[#49382E]">{s.name}</span><span className="block text-xs text-[#796653]">{s.studentId} · {s.danceStyles.join(" + ")}</span></span>
              <span className="text-right text-xs text-[#796653]">{s.batchId === editingBatch?.id ? "This batch" : s.batch?.name || "Unassigned"}{!compatible && <span className="block text-red-600">Style/status mismatch</span>}</span>
            </label>;
          })}
          {!students.length && <p className="py-5 text-center text-sm text-[#796653]">No students registered yet.</p>}
        </div>
        <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-[#796653]">
          <span>{students.filter((s) => s.status === "ACTIVE" && s.danceStyles.includes(batchForm.danceStyle)).length} eligible students for {batchForm.danceStyle}</span>
          <span>Students already in another batch will be moved when you save.</span>
        </div>
      </section>
      <div className="flex justify-end gap-2"><button type="button" className={secondaryClass} onClick={()=>setBatchModal(false)}>Cancel</button><button className={buttonClass}>Save batch & students</button></div></form></div>}
    {classModal&&<div className="fixed inset-0 z-[60] grid place-items-center bg-black/50 p-4"><form onSubmit={createClass} className="w-full max-w-lg space-y-4 rounded-2xl bg-[#FFFDF3] p-6"><div className="flex justify-between"><h3 className="font-serif text-2xl text-[#8E292F]">{editingClass?"Edit timetable entry":"Schedule class"}</h3><button type="button" onClick={()=>setClassModal(false)}><X/></button></div><label className="block text-sm">Batch<select required className={`${inputClass} mt-1`} value={classForm.batchId} onChange={e=>setClassForm({...classForm,batchId:e.target.value})}>{batches.filter(b=>b.status==="ACTIVE").map(b=><option key={b.id} value={b.id}>{b.name} · {b.danceStyle}</option>)}</select></label><div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">Date<input required type="date" className={`${inputClass} mt-1`} value={classForm.classDate} onChange={e=>setClassForm({...classForm,classDate:e.target.value})}/></label><label className="text-sm">Instructor<input className={`${inputClass} mt-1`} value={classForm.instructor} onChange={e=>setClassForm({...classForm,instructor:e.target.value})}/></label><label className="text-sm">Start<input required type="time" className={`${inputClass} mt-1`} value={classForm.startTime} onChange={e=>setClassForm({...classForm,startTime:e.target.value})}/></label><label className="text-sm">End<input required type="time" className={`${inputClass} mt-1`} value={classForm.endTime} onChange={e=>setClassForm({...classForm,endTime:e.target.value})}/></label><label className="text-sm">Room<input className={`${inputClass} mt-1`} value={classForm.room} onChange={e=>setClassForm({...classForm,room:e.target.value})}/></label><label className="text-sm">Notes<input className={`${inputClass} mt-1`} value={classForm.notes} onChange={e=>setClassForm({...classForm,notes:e.target.value})}/></label></div><div className="flex justify-end gap-2"><button type="button" className={secondaryClass} onClick={()=>setClassModal(false)}>Cancel</button><button className={buttonClass}>{editingClass?"Save changes":"Save timetable"}</button></div></form></div>}
    {cameraOpen&&<div className="fixed inset-0 z-[70] grid place-items-center bg-black/70 p-4"><div className="w-full max-w-lg rounded-2xl bg-[#FFFDF3] p-5"><div className="mb-3 flex items-center justify-between"><h3 className="font-serif text-xl text-[#8E292F]">Scan student QR</h3><button onClick={()=>setCameraOpen(false)}><X/></button></div><video ref={videoRef} autoPlay muted playsInline className="aspect-video w-full rounded-xl bg-black object-cover"/><p className="mt-3 text-xs text-[#796653]">Point the camera at the student QR code. Attendance will be recorded for the selected class date.</p><button onClick={()=>setCameraOpen(false)} className={`${secondaryClass} mt-3 w-full`}>Cancel scanner</button></div></div>}
    {qrStudent&&<div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 p-4"><div className="w-full max-w-sm rounded-2xl bg-[#FFFDF3] p-6 text-center"><button className="float-right" onClick={()=>setQrStudent(null)}><X/></button><h3 className="font-serif text-2xl text-[#8E292F]">Student QR code</h3><p className="mt-1 text-sm">{qrStudent.name} · {qrStudent.studentId}</p>{qrData?<img src={qrData} alt={`QR code for ${qrStudent.name}`} className="mx-auto mt-4 w-64"/>:<p className="p-8">Generating QR…</p>}<button disabled={!qrData} className={`${buttonClass} mt-4`} onClick={()=>{const a=document.createElement("a");a.href=qrData;a.download=`${qrStudent.studentId}-QR.png`;a.click();}}><Download size={16}/>Download QR</button><p className="mt-3 break-all text-[10px] text-[#796653]">{typeof window!=="undefined"?`${window.location.origin}/student/lookup/${qrStudent.qrToken}`:""}</p></div></div>}
  </main>;
}
