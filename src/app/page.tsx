"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Flower2, Menu, X, LockKeyhole, LayoutDashboard,
  Users, CalendarCheck, Layers, Images, LogOut,
  Plus, Search, Trash2, UserRound,
  Upload, ShieldCheck, ArrowUpRight, Bell
} from "lucide-react";

type Student = {
  id: string;
  name: string;
  age: string;
  phone: string;
  batch: string;
  joined: string;
};

type Section =
  | "overview"
  | "students"
  | "batches"
  | "attendance"
  | "gallery";

const initialStudents: Student[] = [
  {
    id: "TL001",
    name: "Sample Student One",
    age: "12",
    phone: "0000000000",
    batch: "Batch 1",
    joined: "2026-12-01",
  },
  {
    id: "TL002",
    name: "Sample Student Two",
    age: "15",
    phone: "0000000000",
    batch: "Batch 2",
    joined: "2026-12-01",
  },
];

const batches = ["Batch 1", "Batch 2", "Batch 3", "Batch 4"];

export default function Home() {
  const router = useRouter();
  const [loginRole, setLoginRole] = useState<"admin" | "student" | "parent">("admin");
  const [studentId, setStudentId] = useState("");
  const [, setStudentPhone] = useState("");
  const [studentPassword, setStudentPassword] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [, setParentStudentId] = useState("");
  const [parentPassword, setParentPassword] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [adminMode, setAdminMode] = useState(false);
  const [section, setSection] = useState<Section>("overview");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [students, setStudents] = useState<Student[]>(initialStudents);
  const [search, setSearch] = useState("");

  const [newStudent, setNewStudent] = useState({
    name: "",
    age: "",
    phone: "",
    batch: "Batch 1",
  });

  const [showAddStudent, setShowAddStudent] = useState(false);
  const [galleryFiles, setGalleryFiles] = useState<string[]>([]);
  const [activeCertificate, setActiveCertificate] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // These are the original certificate photographs supplied for the academy.
  const certificates = [
    { src: "/certificates/IMG_20261204_185854.webp", title: "Dance Appreciation Certificate" },
    { src: "/certificates/IMG_20261204_185807.webp", title: "Dance & Cultural Recognition" },
    { src: "/certificates/IMG_20261204_185656.webp", title: "Classical Dance Certificate" },
    { src: "/certificates/IMG_20261204_185738.webp", title: "Certificate of Participation" },
    { src: "/certificates/IMG_20261204_185956.webp", title: "Traditional Arts Recognition" },
    { src: "/certificates/IMG_20261204_185929.webp", title: "Dance Achievement Certificate" },
    { src: "/certificates/IMG_20261204_185611.webp", title: "Cultural Award & Recognition" },
  ];

  // Load saved demo data
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const savedStudents = localStorage.getItem("tl_students");
      const savedGallery = localStorage.getItem("tl_gallery");

      if (savedStudents) {
        try {
          const parsed: unknown = JSON.parse(savedStudents);
          if (Array.isArray(parsed)) setStudents(parsed as Student[]);
        } catch {
          localStorage.removeItem("tl_students");
        }
      }

      if (savedGallery) {
        try {
          const parsed: unknown = JSON.parse(savedGallery);
          if (Array.isArray(parsed)) setGalleryFiles(parsed as string[]);
        } catch {
          localStorage.removeItem("tl_gallery");
        }
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Open the Admin login automatically when /admin redirects an unauthenticated visitor here.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      if (params.get("adminLogin") === "1") {
        setLoginRole("admin");
        setLoginOpen(true);
        window.history.replaceState({}, "", "/");
      } else if (params.get("parentLogin") === "1") {
        setLoginRole("parent");
        setLoginOpen(true);
        window.history.replaceState({}, "", "/");
      } else if (params.get("studentLogin") === "1") {
        setLoginRole("student");
        setLoginOpen(true);
        window.history.replaceState({}, "", "/");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Save demo data
  useEffect(() => {
    localStorage.setItem("tl_students", JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem("tl_gallery", JSON.stringify(galleryFiles));
  }, [galleryFiles]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);

    const role = loginRole.toUpperCase();
    const credential = loginRole === "admin" ? email.trim().toLowerCase()
      : loginRole === "student" ? studentId.trim().toUpperCase()
      : parentPhone.replace(/\D/g, "");
    const loginPassword = loginRole === "admin" ? password
      : loginRole === "student" ? studentPassword
      : parentPassword;

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ role, credential, password: loginPassword }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        setLoginError(result.error || "Sign-in failed. Check your credentials.");
        return;
      }
      setEmail("");
      setPassword("");
      setStudentId("");
      setStudentPhone("");
      setStudentPassword("");
      setParentPhone("");
      setParentStudentId("");
      setParentPassword("");
      router.push(loginRole === "admin" ? "/admin" : loginRole === "student" ? "/student" : "/parent");
    } catch {
      setLoginError("Could not connect to the academy server. Please try again.");
    } finally {
      setLoginLoading(false);
    }
  }

  function logout() {
    setAdminMode(false);
    setSection("overview");
  }

  function addStudent(e: React.FormEvent) {
    e.preventDefault();

    if (!newStudent.name.trim()) return;

    const student: Student = {
      id: `TL${String(Date.now()).slice(-6)}`,
      name: newStudent.name.trim(),
      age: newStudent.age,
      phone: newStudent.phone,
      batch: newStudent.batch,
      joined: new Date().toISOString().slice(0, 10),
    };

    setStudents((previous) => [...previous, student]);

    setNewStudent({
      name: "",
      age: "",
      phone: "",
      batch: "Batch 1",
    });

    setShowAddStudent(false);
  }

  function deleteStudent(id: string) {
    if (!confirm("Delete this student record?")) return;

    setStudents((previous) =>
      previous.filter((student) => student.id !== id)
    );
  }

  function uploadGallery(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);

    const previews = files.map((file) => URL.createObjectURL(file));

    setGalleryFiles((previous) => [...previous, ...previews]);
  }

  const filteredStudents = students.filter((student) =>
    `${student.name} ${student.id} ${student.batch}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const sidebarItems: {
    id: Section;
    label: string;
    icon: typeof LayoutDashboard;
  }[] = [
    { id: "overview", label: "Dashboard", icon: LayoutDashboard },
    { id: "students", label: "Students", icon: Users },
    { id: "batches", label: "Batches", icon: Layers },
    { id: "attendance", label: "Attendance", icon: CalendarCheck },
    { id: "gallery", label: "Gallery", icon: Images },
  ];

  // ADMIN PORTAL
  if (adminMode) {
    return (
      <main className="min-h-screen bg-[#fffaf0] text-[#45151c]">
        <div className="flex min-h-screen">

          {/* SIDEBAR */}
          <aside className="hidden w-64 shrink-0 flex-col border-r border-[#ead9b3] bg-[#fff4d8] p-5 md:flex">

            <div className="mb-10 flex items-center gap-3">
              <div className="rounded-full border border-[#bd8b32] p-2 text-[#a52a2a]">
                <Flower2 size={27} />
              </div>

              <div>
                <h2 className="font-serif text-xl font-bold tracking-wider">
                  TANDAVA LEELA
                </h2>
                <p className="text-[10px] tracking-[3px] text-[#96723b]">
                  ADMINISTRATION
                </p>
              </div>
            </div>

            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-[#a17b42]">
              Workspace
            </p>

            <nav className="flex-1 space-y-2">
              {sidebarItems.map((item) => {
                const Icon = item.icon;

                return (
                  <button
                    key={item.id}
                    onClick={() => setSection(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                      section === item.id
                        ? "bg-[#a52a2a] text-white shadow-md"
                        : "text-[#68313a] hover:bg-[#f5e5bd]"
                    }`}
                  >
                    <Icon size={19} />
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="rounded-xl bg-[#f4e4bc] p-4">
              <ShieldCheck className="mb-2 text-[#a52a2a]" />
              <p className="text-sm font-bold">Administrator</p>
              <p className="text-xs text-[#896d50]">
                Tandava Leela Academy
              </p>
            </div>

            <button
              onClick={logout}
              className="mt-5 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#a52a2a] hover:bg-red-100"
            >
              <LogOut size={19} />
              Logout
            </button>
          </aside>

          {/* MAIN CONTENT */}
          <section className="min-w-0 flex-1">

            <header className="flex items-center justify-between border-b border-[#ead9b3] bg-white px-5 py-5 md:px-8">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#a17b42]">
                  Tandava Leela / Administration
                </p>
                <h1 className="mt-1 font-serif text-2xl font-bold">
                  {sidebarItems.find((item) => item.id === section)?.label}
                </h1>
              </div>

              <div className="flex items-center gap-3">
                <button className="rounded-full bg-[#fff4d8] p-3 text-[#a52a2a]">
                  <Bell size={19} />
                </button>

                <div className="hidden text-right sm:block">
                  <p className="text-sm font-bold">Administrator</p>
                  <p className="text-xs text-gray-500">Admin account</p>
                </div>

                <div className="rounded-full bg-[#a52a2a] p-3 text-white">
                  <UserRound size={20} />
                </div>
              </div>
            </header>

            <div className="p-5 md:p-8">

              {/* OVERVIEW */}
              {section === "overview" && (
                <>
                  <div className="mb-8 rounded-2xl bg-gradient-to-r from-[#8f2028] to-[#c24b31] p-7 text-white md:p-10">
                    <p className="mb-2 text-sm tracking-widest text-[#ffe2a0]">
                      ADMINISTRATION PANEL
                    </p>

                    <h2 className="font-serif text-3xl font-bold md:text-4xl">
                      Welcome to Tandava Leela
                    </h2>

                    <p className="mt-3 max-w-xl text-sm leading-7 text-white/85">
                      Manage students, dance batches, attendance and
                      academy media from one central dashboard.
                    </p>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

                    {[
                      {
                        label: "Total Students",
                        value: students.length,
                        icon: Users,
                      },
                      {
                        label: "Total Batches",
                        value: batches.length,
                        icon: Layers,
                      },
                      {
                        label: "Gallery Items",
                        value: galleryFiles.length,
                        icon: Images,
                      },
                      {
                        label: "Attendance",
                        value: "Coming soon",
                        icon: CalendarCheck,
                      },
                    ].map((card) => {
                      const Icon = card.icon;

                      return (
                        <div
                          key={card.label}
                          className="rounded-2xl border border-[#ead9b3] bg-white p-6 shadow-sm"
                        >
                          <div className="mb-5 flex items-center justify-between">
                            <span className="text-sm text-[#876b51]">
                              {card.label}
                            </span>

                            <div className="rounded-xl bg-[#fff0cf] p-3 text-[#a52a2a]">
                              <Icon size={21} />
                            </div>
                          </div>

                          <h3 className="text-2xl font-bold">
                            {card.value}
                          </h3>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-8 rounded-2xl border border-[#ead9b3] bg-white p-6">
                    <h3 className="mb-5 font-serif text-xl font-bold">
                      Recent Students
                    </h3>

                    {students.slice(-5).reverse().map((student) => (
                      <div
                        key={student.id}
                        className="flex items-center justify-between border-b border-[#f1e8d6] py-4 last:border-0"
                      >
                        <div>
                          <p className="font-semibold">{student.name}</p>
                          <p className="text-xs text-gray-500">
                            {student.id} · {student.batch}
                          </p>
                        </div>

                        <span className="rounded-full bg-green-100 px-3 py-1 text-xs text-green-700">
                          Active
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* STUDENTS */}
              {section === "students" && (
                <>
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="font-serif text-2xl font-bold">
                        Student Management
                      </h2>
                      <p className="mt-1 text-sm text-gray-500">
                        Manage student admission records.
                      </p>
                    </div>

                    <button
                      onClick={() => setShowAddStudent(true)}
                      className="flex items-center gap-2 rounded-xl bg-[#a52a2a] px-5 py-3 text-sm font-bold text-white hover:bg-[#7f1d25]"
                    >
                      <Plus size={18} />
                      Add Student
                    </button>
                  </div>

                  <div className="mb-5 flex items-center gap-3 rounded-xl border border-[#ead9b3] bg-white px-4 py-3">
                    <Search size={19} className="text-gray-400" />

                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search student name, ID or batch..."
                      className="w-full bg-transparent text-sm outline-none"
                    />
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-[#ead9b3] bg-white">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead className="bg-[#fff4d8] text-[#68313a]">
                        <tr>
                          <th className="p-4">Student</th>
                          <th className="p-4">Student ID</th>
                          <th className="p-4">Age</th>
                          <th className="p-4">Batch</th>
                          <th className="p-4">Phone</th>
                          <th className="p-4">Action</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredStudents.map((student) => (
                          <tr
                            key={student.id}
                            className="border-t border-[#f1e8d6]"
                          >
                            <td className="p-4 font-semibold">
                              {student.name}
                            </td>
                            <td className="p-4">{student.id}</td>
                            <td className="p-4">{student.age}</td>
                            <td className="p-4">{student.batch}</td>
                            <td className="p-4">{student.phone}</td>
                            <td className="p-4">
                              <button
                                onClick={() => deleteStudent(student.id)}
                                className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100"
                                title="Delete student"
                              >
                                <Trash2 size={17} />
                              </button>
                            </td>
                          </tr>
                        ))}

                        {filteredStudents.length === 0 && (
                          <tr>
                            <td colSpan={6} className="p-8 text-center text-gray-500">
                              No students found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {showAddStudent && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                      <form
                        onSubmit={addStudent}
                        className="w-full max-w-lg rounded-2xl bg-[#fffaf0] p-7 shadow-2xl"
                      >
                        <div className="mb-6 flex items-center justify-between">
                          <h3 className="font-serif text-2xl font-bold">
                            New Admission
                          </h3>

                          <button
                            type="button"
                            onClick={() => setShowAddStudent(false)}
                          >
                            <X />
                          </button>
                        </div>

                        <div className="space-y-4">
                          <input
                            required
                            placeholder="Student full name"
                            value={newStudent.name}
                            onChange={(e) =>
                              setNewStudent({
                                ...newStudent,
                                name: e.target.value,
                              })
                            }
                            className="w-full rounded-xl border border-[#e7d4ad] bg-white p-3 outline-none focus:border-[#a52a2a]"
                          />

                          <input
                            required
                            type="number"
                            min="1"
                            placeholder="Age"
                            value={newStudent.age}
                            onChange={(e) =>
                              setNewStudent({
                                ...newStudent,
                                age: e.target.value,
                              })
                            }
                            className="w-full rounded-xl border border-[#e7d4ad] bg-white p-3 outline-none"
                          />

                          <input
                            required
                            type="tel"
                            placeholder="Parent phone number"
                            value={newStudent.phone}
                            onChange={(e) =>
                              setNewStudent({
                                ...newStudent,
                                phone: e.target.value,
                              })
                            }
                            className="w-full rounded-xl border border-[#e7d4ad] bg-white p-3 outline-none"
                          />

                          <select
                            value={newStudent.batch}
                            onChange={(e) =>
                              setNewStudent({
                                ...newStudent,
                                batch: e.target.value,
                              })
                            }
                            className="w-full rounded-xl border border-[#e7d4ad] bg-white p-3 outline-none"
                          >
                            {batches.map((batch) => (
                              <option key={batch}>{batch}</option>
                            ))}
                          </select>
                        </div>

                        <button
                          type="submit"
                          className="mt-6 w-full rounded-xl bg-[#a52a2a] py-3 font-bold text-white"
                        >
                          Save Student
                        </button>
                      </form>
                    </div>
                  )}
                </>
              )}

              {/* BATCHES */}
              {section === "batches" && (
                <>
                  <h2 className="mb-2 font-serif text-2xl font-bold">
                    Batch Management
                  </h2>

                  <p className="mb-6 text-sm text-gray-500">
                    View the current academy batches and student assignments.
                  </p>

                  <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {batches.map((batch) => (
                      <div
                        key={batch}
                        className="rounded-2xl border border-[#ead9b3] bg-white p-6"
                      >
                        <div className="mb-4 flex items-center justify-between">
                          <Layers className="text-[#a52a2a]" size={26} />
                          <span className="rounded-full bg-[#fff0cf] px-3 py-1 text-xs text-[#8a642a]">
                            Active
                          </span>
                        </div>

                        <h3 className="font-serif text-xl font-bold">
                          {batch}
                        </h3>

                        <p className="mt-2 text-sm text-gray-500">
                          {students.filter((s) => s.batch === batch).length}
                          {" "}students assigned
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* ATTENDANCE */}
              {section === "attendance" && (
                <div className="rounded-2xl border border-[#ead9b3] bg-white p-8">
                  <CalendarCheck size={40} className="mb-4 text-[#a52a2a]" />

                  <h2 className="font-serif text-2xl font-bold">
                    Attendance Management
                  </h2>

                  <p className="mt-3 max-w-xl text-sm leading-7 text-gray-500">
                    The attendance dashboard is ready for the next
                    integration phase. We will connect QR code generation,
                    camera scanning, attendance records and date-wise reports.
                  </p>

                  <div className="mt-6 rounded-xl bg-[#fff4d8] p-5">
                    <p className="text-sm font-semibold">
                      Registered students: {students.length}
                    </p>
                    <p className="mt-2 text-xs text-gray-500">
                      QR attendance scanning is not connected yet.
                    </p>
                  </div>
                </div>
              )}

              {/* GALLERY */}
              {section === "gallery" && (
                <>
                  <div className="mb-6">
                    <h2 className="font-serif text-2xl font-bold">
                      Academy Gallery
                    </h2>

                    <p className="mt-2 text-sm text-gray-500">
                      Preview images selected from your device.
                    </p>
                  </div>

                  <label className="mb-7 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d7b66d] bg-[#fff4d8] p-10 text-center transition hover:bg-[#f9e9c2]">
                    <Upload size={35} className="mb-3 text-[#a52a2a]" />

                    <span className="font-bold">
                      Upload Academy Photos
                    </span>

                    <span className="mt-2 text-xs text-gray-500">
                      Select image files from your device
                    </span>

                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={uploadGallery}
                      className="hidden"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                    {galleryFiles.map((image, index) => (
                      <div
                        key={index}
                        className="overflow-hidden rounded-xl border border-[#ead9b3] bg-white"
                      >
                        <img
                          src={image}
                          alt={`Gallery ${index + 1}`}
                          className="h-44 w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </>
              )}

            </div>
          </section>
        </div>
      </main>
    );
  }

  // PUBLIC LANDING PAGE
  return (
    <main className="tandava-public-page relative isolate min-h-screen bg-[#fffaf0] text-[#45151c]">
      {/* Fixed artwork stays softly visible while the visitor scrolls. */}
      <div className="tandava-scroll-art" aria-hidden="true">
        <img className="tandava-scroll-art-left" src="/images/tandava-dancers.webp" alt="" />
        <img className="tandava-scroll-art-right" src="/images/tandava-mandala.webp" alt="" />
      </div>
      <div className="tandava-page-content relative z-20">

      {/* NAVBAR */}
      <header className="sticky top-0 z-40 border-b border-[#ead9b3] bg-[#fffaf0]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">

          <a href="#home" className="flex items-center gap-3">
            <div className="rounded-full border border-[#bd8b32] p-2 text-[#a52a2a]">
              <Flower2 size={27} />
            </div>

            <div>
              <h1 className="font-serif text-xl font-bold tracking-wider md:text-2xl">
                TANDAVA LEELA
              </h1>
              <p className="text-[9px] tracking-[3px] text-[#96723b]">
                CLASSICAL DANCE ACADEMY
              </p>
            </div>
          </a>

          <nav className="hidden items-center gap-8 text-xs font-semibold tracking-widest lg:flex">
            <a href="#home" className="hover:text-[#a52a2a]">HOME</a>
            <a href="#about" className="hover:text-[#a52a2a]">ABOUT</a>
            <a href="#styles" className="hover:text-[#a52a2a]">DANCE STYLES</a>
            <a href="#certificates" className="hover:text-[#a52a2a]">CERTIFICATES</a>
            <a href="#gallery" className="hover:text-[#a52a2a]">GALLERY</a>
            <a href="#contact" className="hover:text-[#a52a2a]">CONTACT</a>
          </nav>

          <button
            onClick={() => setLoginOpen(true)}
            className="hidden border border-[#a52a2a] px-6 py-3 text-xs font-bold tracking-widest text-[#a52a2a] transition hover:bg-[#a52a2a] hover:text-white lg:block"
          >
            PORTAL LOGIN
          </button>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="lg:hidden"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {menuOpen && (
          <div className="space-y-4 border-t border-[#ead9b3] bg-[#fff4d8] p-6 lg:hidden">
            {["HOME", "ABOUT", "DANCE STYLES", "CERTIFICATES", "GALLERY", "CONTACT"].map((item) => (
              <a
                key={item}
                href={`#${item === "HOME" ? "home" : item === "DANCE STYLES" ? "styles" : item.toLowerCase()}`}
                onClick={() => setMenuOpen(false)}
                className="block text-sm font-semibold"
              >
                {item}
              </a>
            ))}

            <button
              onClick={() => {
                setLoginOpen(true);
                setMenuOpen(false);
              }}
              className="w-full rounded-lg bg-[#a52a2a] p-3 font-bold text-white"
            >
              PORTAL LOGIN
            </button>
          </div>
        )}
      </header>

      {/* HERO */}
      <section
        id="home"
        className="relative flex min-h-[680px] items-center overflow-hidden bg-[#f5e9c9]"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_40%,#f6d78e_0%,transparent_45%)]" />

        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-6 py-20 lg:grid-cols-2">

          <div>
            <p className="mb-6 flex items-center gap-3 text-xs font-bold tracking-[5px] text-[#a52a2a]">
              <span className="h-px w-12 bg-[#bd8b32]" />
              THE ART OF DIVINE EXPRESSION
            </p>

            <h2 className="font-serif text-5xl font-bold leading-tight md:text-7xl">
              Where Tradition
              <span className="mt-2 block italic text-[#a52a2a]">
                Comes Alive.
              </span>
            </h2>

            <p className="mt-7 max-w-xl text-base leading-8 text-[#76594a]">
              Experience the timeless beauty of Indian classical dance.
              Discover rhythm, grace and the spiritual richness of
              our cultural heritage at Tandava Leela.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <a
                href="#styles"
                className="flex items-center gap-3 bg-[#a52a2a] px-7 py-4 text-xs font-bold tracking-widest text-white hover:bg-[#7f1d25]"
              >
                EXPLORE DANCE FORMS
                <ArrowUpRight size={17} />
              </a>

              <button
                onClick={() => setLoginOpen(true)}
                className="flex items-center gap-3 border border-[#a52a2a] px-7 py-4 text-xs font-bold tracking-widest text-[#a52a2a]"
              >
                <LockKeyhole size={16} />
                STUDENT PORTAL
              </button>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute -inset-5 rounded-t-full border-2 border-[#bd8b32]" />

            <div className="relative overflow-hidden rounded-t-full border-[8px] border-[#fffaf0] shadow-2xl">
              <img
                src="/images/tandava-dancers.webp"
                alt="Classical dance performance"
                className="h-[600px] w-full object-cover"
              />
            </div>

            <div className="absolute -bottom-5 -left-5 rounded-xl bg-[#fffaf0] p-5 shadow-lg">
              <Flower2 className="text-[#a52a2a]" size={30} />
              <p className="mt-2 font-serif text-sm font-bold">
                Tradition • Grace • Expression
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="px-6 py-24">
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-xs font-bold tracking-[5px] text-[#a52a2a]">
            OUR PHILOSOPHY
          </p>

          <h2 className="mt-5 font-serif text-4xl font-bold md:text-5xl">
            An Expression Beyond Movement
          </h2>

          <div className="mx-auto my-7 h-1 w-20 bg-[#bd8b32]" />

          <p className="text-base leading-8 text-[#76594a]">
            Indian classical dance brings together movement, music,
            storytelling and devotion. Tandava Leela celebrates
            these traditions through learning and artistic expression.
          </p>
        </div>
      </section>

      {/* GURU CERTIFICATES */}
      <section id="certificates" className="relative overflow-hidden bg-[#fff4d8] px-6 py-24">
        <div className="pointer-events-none absolute inset-0 opacity-[0.12]" style={{ backgroundImage: "radial-gradient(#a52a2a 0.7px, transparent 0.7px)", backgroundSize: "18px 18px" }} />
        <div className="relative mx-auto max-w-7xl">
          <div className="mx-auto mb-12 max-w-3xl text-center">
            <p className="text-xs font-bold tracking-[5px] text-[#a52a2a]">OUR GURU • OUR HERITAGE</p>
            <h2 className="mt-4 font-serif text-4xl font-bold md:text-5xl">A Journey of Dedication & Recognition</h2>
            <div className="mx-auto my-6 h-1 w-20 bg-[#bd8b32]" />
            <p className="text-base leading-8 text-[#76594a]">
              Classical dance is carried forward through years of practice, teaching and performance.
              These certificates and recognitions reflect our teacher’s journey and commitment to the art.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {certificates.map((certificate, index) => (
              <button
                key={certificate.src}
                type="button"
                onClick={() => setActiveCertificate(certificate.src)}
                className="certificate-float group overflow-hidden rounded-2xl border border-[#d9bd82] bg-[#fffaf0] p-3 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-[#a52a2a]"
                aria-label={`View ${certificate.title}`}
              >
                <div className="overflow-hidden rounded-xl border border-[#ead9b3] bg-white">
                  <img src={certificate.src} alt={certificate.title} loading="lazy" className="h-72 w-full object-contain transition duration-500 group-hover:scale-[1.03]" />
                </div>
                <div className="flex items-center justify-between gap-3 px-2 pb-1 pt-4">
                  <div>
                    <p className="font-serif text-lg font-bold text-[#45151c]">{certificate.title}</p>
                    <p className="mt-1 text-xs tracking-wide text-[#96723b]">GURU RECOGNITION · {String(index + 1).padStart(2, "0")}</p>
                  </div>
                  <ArrowUpRight className="shrink-0 text-[#a52a2a]" size={20} />
                </div>
              </button>
            ))}
          </div>
          <p className="mt-7 text-center text-xs text-[#896d50]">Select any certificate to view the original photograph in full size.</p>
        </div>
      </section>

      {/* CERTIFICATE LIGHTBOX */}
      {activeCertificate && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4" onClick={() => setActiveCertificate(null)}>
          <button type="button" onClick={() => setActiveCertificate(null)} aria-label="Close certificate" className="absolute right-5 top-5 rounded-full bg-white/15 p-3 text-white hover:bg-white/25"><X size={24} /></button>
          <img src={activeCertificate} alt="Full-size teacher certificate" onClick={(event) => event.stopPropagation()} className="max-h-[88vh] max-w-[95vw] rounded-lg bg-white object-contain shadow-2xl" />
        </div>
      )}

      {/* STYLES */}
      <section id="styles" className="bg-[#fff1d1] px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <p className="text-xs font-bold tracking-[5px] text-[#a52a2a]">
              OUR DANCE CLASSES
            </p>

            <h2 className="mt-4 font-serif text-4xl font-bold">
              Dance Styles We Teach
            </h2>
          </div>

          <div className="grid gap-7 md:grid-cols-2 ">
            {[
              {
                name: "kuchipudi",
                image: "/images/tandava-dancers.webp",
              },
              {
                name: "Western Dance",
                image: "/images/western-dance.webp",
              },
            ].map((style) => (
              <article
                key={style.name}
                className="overflow-hidden rounded-2xl border border-[#ead9b3] bg-white shadow-sm"
              >
                <img
                  src={style.image}
                  alt={style.name}
                  className="h-72 w-full object-cover"
                />

                <div className="p-6 text-center">
                  <h3 className="font-serif text-2xl font-bold">
                    {style.name}
                  </h3>
                  <div className="mx-auto mt-4 h-1 w-12 bg-[#bd8b32]" />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* GALLERY */}
      <section id="gallery" className="px-6 py-24">
        <div className="mx-auto max-w-7xl text-center">
          <p className="text-xs font-bold tracking-[5px] text-[#a52a2a]">
            MOMENTS OF ART
          </p>

          <h2 className="mt-4 font-serif text-4xl font-bold">
            The Dance Gallery
          </h2>

          <p className="mt-4 text-sm text-[#76594a]">
            A celebration of movement, expression and tradition.
          </p>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="bg-[#8f2028] px-6 py-20 text-center text-white">
        <Flower2 size={40} className="mx-auto mb-5 text-[#f5d58c]" />

        <h2 className="font-serif text-4xl font-bold">
          Begin Your Dance Journey
        </h2>

        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/80">
          Connect with Tandava Leela to learn more about classes
          and admissions.
        </p>

        <p className="mt-7 text-sm text-[#f5d58c]">
          Academy contact details to be added.
        </p>

         <p className="mt-7 text-sm text-[#f5d58c]">
          Email:tandavaleela2k26@gmail.com
        </p>
        <p className="mt-2 text-sm text-[#f5d58c]">
          Phone1: +91 94943 14913
        </p>
        <p className="mt-2 text-sm text-[#f5d58c]">
          Phone2: +91 86888 52587
        </p>
      </section>


      <footer className="bg-[#fff4d8] px-6 py-7 text-center text-xs text-[#76594a]">
        © Tandava Leela Classical Dance Academy.
      </footer>

      {/* LOGIN MODAL */}
      {loginOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setLoginOpen(false)}>
          <div className="relative w-full max-w-md rounded-2xl border border-[#ead9b3] bg-[#fffaf0] p-8 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <button type="button" onClick={() => { setLoginOpen(false); setLoginError(""); }} aria-label="Close login" className="absolute right-5 top-5 rounded-full p-2 text-[#a52a2a] hover:bg-[#f5e5bd]"><X size={20} /></button>
            <div className="mb-6 text-center">
              <div className="mx-auto mb-3 inline-flex rounded-full border border-[#bd8b32] p-3 text-[#a52a2a]"><Flower2 size={28} /></div>
              <p className="text-xs font-bold tracking-[4px] text-[#a52a2a]">TANDAVA LEELA</p>
              <h2 className="mt-2 font-serif text-3xl font-bold">Portal Login</h2>
              <p className="mt-2 text-sm text-[#76594a]">Choose your portal to continue.</p>
            </div>
            <div className="mb-6 grid grid-cols-3 gap-2">
              {(["admin", "student", "parent"] as const).map((role) => (
                <button key={role} type="button" onClick={() => { setLoginRole(role); setLoginError(""); }} className={`rounded-xl border px-2 py-3 text-xs font-bold capitalize ${loginRole === role ? "border-[#a52a2a] bg-[#a52a2a] text-white" : "border-[#ead9b3] bg-white text-[#68313a]"}`}>{role}</button>
              ))}
            </div>
            <form onSubmit={handleLogin} className="space-y-4">
              {loginRole === "admin" ? (
                <>
                  <input required type="email" autoComplete="username" placeholder="Admin email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-[#e7d4ad] bg-white p-3 outline-none focus:border-[#a52a2a]" />
                  <input required type="password" autoComplete="current-password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-[#e7d4ad] bg-white p-3 outline-none focus:border-[#a52a2a]" />
                </>
              ) : loginRole === "student" ? (
                <>
                  <input required autoComplete="username" placeholder="Student ID" value={studentId} onChange={(e) => setStudentId(e.target.value)} className="w-full rounded-xl border border-[#e7d4ad] bg-white p-3 outline-none" />
                  <input required type="password" autoComplete="current-password" placeholder="Password" value={studentPassword} onChange={(e) => setStudentPassword(e.target.value)} className="w-full rounded-xl border border-[#e7d4ad] bg-white p-3 outline-none" />
                </>
              ) : (
                <>
                  <input required type="tel" autoComplete="username" placeholder="Registered parent phone number" value={parentPhone} onChange={(e) => setParentPhone(e.target.value)} className="w-full rounded-xl border border-[#e7d4ad] bg-white p-3 outline-none" />
                  <input required type="password" autoComplete="current-password" placeholder="Password" value={parentPassword} onChange={(e) => setParentPassword(e.target.value)} className="w-full rounded-xl border border-[#e7d4ad] bg-white p-3 outline-none" />
                </>
              )}
              {loginError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{loginError}</p>}
              <button type="submit" disabled={loginLoading} className="w-full rounded-xl bg-[#a52a2a] py-3 font-bold text-white transition hover:bg-[#7f1d25] disabled:cursor-not-allowed disabled:opacity-60">
                {loginLoading ? "Signing in..." : "Continue to Portal"}
              </button>
            </form>
            <p className="mt-5 text-center text-[11px] leading-5 text-[#896d50]">All portal sign-ins are verified against the academy database. Your browser does not store login credentials or decide account permissions.</p>
          </div>
        </div>
      )}
      </div>
    </main>
  );
}
