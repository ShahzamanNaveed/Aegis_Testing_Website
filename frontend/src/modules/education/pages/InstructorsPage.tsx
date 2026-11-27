import { Link } from "react-router-dom";
import { ArrowRight, GraduationCap } from "lucide-react";

const INSTRUCTORS = [
  {
    name: "Dr. Tariq Mahmood",
    title: "Principal Lecturer in Computer Science",
    focus: "Python, Data Structures, Software Testing & CI/CD",
    bio: "12+ years teaching foundational programming, algorithms, and automated quality engineering.",
  },
  {
    name: "Prof. Elena Chen",
    title: "Associate Professor of Applied AI",
    focus: "Machine Learning, Vector Search & Distributed Systems",
    bio: "Researches Retrieval-Augmented Generation, dense retrieval evaluation, and high-throughput APIs.",
  },
  {
    name: "Dr. Nadia Karim",
    title: "Director of Application & AI Security",
    focus: "OWASP Top 10, LLM Security & Zero-Trust Auth",
    bio: "Advises enterprise security teams on prompt injection defenses, JWT hardening, and red-teaming.",
  },
  {
    name: "Marcus Vance",
    title: "Staff Full-Stack & Cloud Instructor",
    focus: "TypeScript, React, FastAPI & Docker Deployment",
    bio: "Former platform architect focused on modular web engineering and reproducible cloud workflows.",
  },
  {
    name: "Prof. Daniel Park",
    title: "Senior Lecturer in Data Engineering",
    focus: "PostgreSQL, Relational Modeling & Pandas Analytics",
    bio: "Specializes in ACID transactions, database normalization, and large-scale analytical SQL.",
  },
];

export function InstructorsPage() {
  return (
    <div className="min-h-[calc(100vh-112px)] bg-[#F8FAFC] py-10">
      <div className="mx-auto max-w-6xl px-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-800">
          Faculty &amp; Mentors
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Meet Our Instructors
        </h1>
        <p className="mt-2 max-w-xl text-sm text-slate-600">
          Learn from practicing engineers, researchers, and security specialists.
        </p>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {INSTRUCTORS.map((inst) => (
            <div
              key={inst.name}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-800">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-slate-900">{inst.name}</h2>
                <p className="text-xs font-semibold text-blue-800">{inst.title}</p>
                <p className="mt-2 text-xs font-medium text-slate-500">Focus: {inst.focus}</p>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{inst.bio}</p>
              </div>

              <Link
                to={`/education?search=${encodeURIComponent(inst.name.split(" ").slice(-1)[0])}`}
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-800 hover:underline"
              >
                View courses <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
