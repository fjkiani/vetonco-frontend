import { Link } from "react-router-dom";
import { SignedIn, SignedOut } from "@clerk/clerk-react";
import {
  Dog, Zap, FlaskConical, Activity, Shield,
  BookOpen, ArrowRight, CheckCircle, ChevronRight,
  Microscope, TrendingUp, Lock,
} from "lucide-react";
import { Button } from "../components/ui/Button";

// ---------------------------------------------------------------------------
// Literature corpus (mirrors rag_service.py — hardcoded, no fabrication)
// ---------------------------------------------------------------------------
const LITERATURE = [
  {
    id: "knapp_1994",
    citation: "Knapp et al. 1994",
    pmid: "8188077",
    drug: "Piroxicam",
    trialType: "Prospective monotherapy",
    n: 34,
    orrPct: 18,
    keyFinding: "First prospective canine TCC trial. 18% ORR at 0.3 mg/kg q24h PO. Median survival 181 days.",
    pkNote: "No primary canine PK study.",
    verified: false,
  },
  {
    id: "henry_2003",
    citation: "Henry et al. 2003",
    pmid: "12825866",
    drug: "Mitoxantrone + Piroxicam",
    trialType: "Prospective combination",
    n: 48,
    orrPct: 35,
    keyFinding: "35% ORR with mitoxantrone 5 mg/m² IV q21d + piroxicam. Median survival 291 days.",
    pkNote: "PPB not from primary canine study — quarantined.",
    verified: false,
  },
  {
    id: "allstadt_2015",
    citation: "Allstadt et al. 2015",
    pmid: "25823835",
    drug: "Vinblastine",
    trialType: "Prospective monotherapy",
    n: 36,
    orrPct: 22,
    keyFinding: "22% ORR at 2 mg/m² IV q7d. Median PFS 119 days. Neutropenia primary toxicity.",
    pkNote: "No primary canine PK study — quarantined.",
    verified: false,
  },
  {
    id: "boria_2005",
    citation: "Boria et al. 2005",
    pmid: "15822463",
    drug: "Carboplatin",
    trialType: "Prospective monotherapy",
    n: 31,
    orrPct: 38,
    keyFinding: "38% ORR at 300 mg/m² IV q21d. Highest published monotherapy ORR in the panel.",
    pkNote: "No primary canine Cmax study — quarantined.",
    verified: false,
  },
  {
    id: "robat_2012",
    citation: "Robat et al. 2012",
    pmid: "22251430",
    drug: "Gemcitabine + Piroxicam",
    trialType: "Prospective combination",
    n: 10,
    orrPct: 40,
    keyFinding: "40% ORR (combination). Small study (n=10). Monotherapy ORR not established.",
    pkNote: "No primary canine PK study — quarantined.",
    verified: false,
  },
  {
    id: "bernabe_2013",
    citation: "Bernabe et al. 2013",
    pmid: "23279175",
    drug: "Toceranib",
    trialType: "Prospective monotherapy",
    n: 30,
    orrPct: 26,
    keyFinding: "26% ORR at 2.75 mg/kg q48h PO. BRAF V595E+ dogs showed higher response rates.",
    pkNote: "PK confirmed — see Henry et al. 2009.",
    verified: true,
  },
  {
    id: "henry_2009",
    citation: "Henry et al. 2009",
    pmid: "19185954",
    drug: "Toceranib (PK)",
    trialType: "Primary canine PK study",
    n: 57,
    orrPct: null,
    keyFinding: "Cmax ~0.22 µM, IC50 ~0.01 µM, PPB ~93%. Gap ratio 0.65× — PASS. Only fully verified canine PK study in the panel.",
    pkNote: "PRIMARY CANINE PK — all 3 values confirmed.",
    verified: true,
  },
];

// ---------------------------------------------------------------------------
// Pipeline steps
// ---------------------------------------------------------------------------
const PIPELINE_STEPS = [
  {
    num: "01",
    icon: TrendingUp,
    title: "ORR-Anchored Score",
    desc: "Each drug is scored from its published canine TCC ORR × evidence confidence, adjusted for BRAF V595E status and gene expression.",
    color: "text-blue-400",
    bg: "bg-blue-900/30 border-blue-700/50",
  },
  {
    num: "02",
    icon: Lock,
    title: "Feasibility Gate",
    desc: "Free-drug Cmax vs IC50 gap ratio computed from primary canine PK data only. Drugs without verified canine PK are quarantined — no exceptions.",
    color: "text-amber-400",
    bg: "bg-amber-900/20 border-amber-700/40",
  },
  {
    num: "03",
    icon: FlaskConical,
    title: "Canine-Specific Dosing",
    desc: "BSA-based dosing with renal and hepatic adjustments. All arithmetic is deterministic — no LLM text generation for clinical numbers.",
    color: "text-emerald-400",
    bg: "bg-emerald-900/20 border-emerald-700/40",
  },
  {
    num: "04",
    icon: Activity,
    title: "Kill-Chain Monitoring",
    desc: "VCOG-CTCAE grading over CBC, chemistry, and imaging history. Trend analysis flags creatinine rise, neutropenia, and tumor response.",
    color: "text-purple-400",
    bg: "bg-purple-900/20 border-purple-700/40",
  },
];

// ---------------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------------
const STATS = [
  { value: "7", label: "Published canine trials" },
  { value: "1", label: "Verified drug at launch" },
  { value: "19", label: "Gene panel targets" },
  { value: "0", label: "LLM-generated numbers" },
];

export function Landing() {
  return (
    <div className="min-h-screen bg-gray-950 text-white">

      {/* ── Nav ─────────────────────────────────────────────────────────── */}
      <nav className="flex items-center justify-between px-8 py-5 border-b border-gray-800/60 backdrop-blur-sm sticky top-0 z-50 bg-gray-950/90">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-900/50">
            <Dog className="h-5 w-5 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">VetOnco</span>
          <span className="hidden sm:inline-block text-xs text-gray-500 border border-gray-700 rounded-full px-2 py-0.5 ml-1">
            Canine TCC
          </span>
        </div>
        <div className="flex items-center gap-3">
          <a href="#science" className="text-sm text-gray-400 hover:text-white transition-colors hidden sm:block">
            The Science
          </a>
          <a href="#pipeline" className="text-sm text-gray-400 hover:text-white transition-colors hidden sm:block">
            How It Works
          </a>
          <SignedOut>
            <Link to="/sign-in">
              <Button variant="ghost" size="sm">Sign in</Button>
            </Link>
            <Link to="/sign-up">
              <Button size="sm" className="bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-900/40">
                Get started
              </Button>
            </Link>
          </SignedOut>
          <SignedIn>
            <Link to="/dashboard">
              <Button size="sm" className="bg-blue-600 hover:bg-blue-500">Dashboard</Button>
            </Link>
          </SignedIn>
        </div>
      </nav>

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-blue-600/10 rounded-full blur-3xl" />
          <div className="absolute top-20 left-1/4 w-[300px] h-[300px] bg-indigo-600/8 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-5xl mx-auto px-8 pt-24 pb-20 text-center">
          <div className="inline-flex items-center gap-2 bg-blue-950/60 border border-blue-700/50 rounded-full px-4 py-1.5 text-sm text-blue-300 mb-8 shadow-lg">
            <Zap className="h-3.5 w-3.5" />
            ORR-anchored · Canine PK verified · Zero hallucinated numbers
          </div>

          <h1 className="text-5xl sm:text-6xl font-bold leading-tight mb-6 tracking-tight">
            Evidence-based oncology
            <br />
            <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
              decisions for canine TCC
            </span>
          </h1>

          <p className="text-xl text-gray-400 mb-10 max-w-2xl mx-auto leading-relaxed">
            VetOnco ranks drugs from published canine trial ORR, gates each candidate
            against primary canine PK data, and computes doses deterministically —
            no formularies, no human data, no LLM arithmetic.
          </p>

          <div className="flex items-center justify-center gap-4 flex-wrap">
            <SignedOut>
              <Link to="/sign-up">
                <Button size="lg" className="bg-blue-600 hover:bg-blue-500 shadow-xl shadow-blue-900/40 gap-2">
                  Start free trial <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/sign-in">
                <Button size="lg" variant="outline" className="border-gray-700 text-gray-300 hover:border-gray-500 hover:text-white">
                  Sign in
                </Button>
              </Link>
            </SignedOut>
            <SignedIn>
              <Link to="/dashboard">
                <Button size="lg" className="bg-blue-600 hover:bg-blue-500 gap-2">
                  Go to dashboard <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </SignedIn>
            <a href="#science">
              <Button size="lg" variant="ghost" className="text-gray-400 hover:text-white gap-1">
                See the science <ChevronRight className="h-4 w-4" />
              </Button>
            </a>
          </div>
        </div>
      </div>

      {/* ── Stats bar ───────────────────────────────────────────────────── */}
      <div className="border-y border-gray-800/60 bg-gray-900/40">
        <div className="max-w-4xl mx-auto px-8 py-8 grid grid-cols-2 sm:grid-cols-4 gap-8 text-center">
          {STATS.map(({ value, label }) => (
            <div key={label}>
              <div className="text-3xl font-bold text-white mb-1">{value}</div>
              <div className="text-sm text-gray-500">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Pipeline: How It Works ───────────────────────────────────────── */}
      <div id="pipeline" className="max-w-5xl mx-auto px-8 py-24">
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 text-xs text-gray-500 uppercase tracking-widest mb-4">
            <span className="h-px w-8 bg-gray-700 inline-block" />
            How It Works
            <span className="h-px w-8 bg-gray-700 inline-block" />
          </div>
          <h2 className="text-3xl font-bold text-white mb-4">
            A 4-step kill chain — no shortcuts
          </h2>
          <p className="text-gray-400 max-w-xl mx-auto">
            Every number in the pipeline is computed from a published source.
            The LLM explains results; it never generates clinical values.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {PIPELINE_STEPS.map(({ num, icon: Icon, title, desc, color, bg }) => (
            <div
              key={num}
              className={`rounded-xl border p-6 ${bg} transition-all hover:scale-[1.01]`}
            >
              <div className="flex items-start gap-4">
                <div className={`text-4xl font-black ${color} opacity-30 leading-none select-none`}>
                  {num}
                </div>
                <div className="flex-1">
                  <div className={`flex items-center gap-2 mb-2`}>
                    <Icon className={`h-4 w-4 ${color}`} />
                    <h3 className="font-semibold text-white text-sm">{title}</h3>
                  </div>
                  <p className="text-sm text-gray-400 leading-relaxed">{desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Connector line hint */}
        <div className="mt-8 flex items-center justify-center gap-3 text-xs text-gray-600">
          <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
          <span>All arithmetic is deterministic — rationale strings are hard-coded templates, not LLM output</span>
        </div>
      </div>

      {/* ── Literature Evidence ──────────────────────────────────────────── */}
      <div id="science" className="border-t border-gray-800/60 bg-gray-900/30">
        <div className="max-w-5xl mx-auto px-8 py-24">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 text-xs text-gray-500 uppercase tracking-widest mb-4">
              <span className="h-px w-8 bg-gray-700 inline-block" />
              Evidence Base
              <span className="h-px w-8 bg-gray-700 inline-block" />
            </div>
            <h2 className="text-3xl font-bold text-white mb-4">
              7 published canine TCC trials
            </h2>
            <p className="text-gray-400 max-w-xl mx-auto">
              Every ORR value in the scoring formula is anchored to a specific published trial.
              PK quarantine is enforced: only drugs with all 3 values (IC50, Cmax, PPB) from
              a primary canine study are eligible for PASS.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {LITERATURE.map((paper) => (
              <div
                key={paper.id}
                className={`rounded-xl border p-5 transition-all hover:border-gray-600 ${
                  paper.verified
                    ? "border-emerald-700/50 bg-emerald-950/20"
                    : "border-gray-700/50 bg-gray-800/30"
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <div className="text-xs text-gray-500 mb-0.5">{paper.citation}</div>
                    <div className="font-semibold text-white text-sm">{paper.drug}</div>
                  </div>
                  {paper.orrPct !== null ? (
                    <div className={`flex-shrink-0 rounded-lg px-2.5 py-1 text-center ${
                      paper.verified ? "bg-emerald-900/50 border border-emerald-700/50" : "bg-gray-700/50 border border-gray-600/50"
                    }`}>
                      <div className={`text-lg font-bold leading-tight ${paper.verified ? "text-emerald-300" : "text-white"}`}>
                        {paper.orrPct}%
                      </div>
                      <div className="text-xs text-gray-500">ORR</div>
                    </div>
                  ) : (
                    <div className="flex-shrink-0 rounded-lg px-2.5 py-1 bg-blue-900/30 border border-blue-700/40 text-center">
                      <div className="text-xs font-bold text-blue-300 leading-tight">PK</div>
                      <div className="text-xs text-gray-500">study</div>
                    </div>
                  )}
                </div>

                {/* Trial type + n */}
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs text-gray-500 bg-gray-800 rounded px-1.5 py-0.5">
                    {paper.trialType}
                  </span>
                  {paper.n && (
                    <span className="text-xs text-gray-500">n={paper.n}</span>
                  )}
                </div>

                {/* Key finding */}
                <p className="text-xs text-gray-400 leading-relaxed mb-3">
                  {paper.keyFinding}
                </p>

                {/* PK note */}
                <div className={`text-xs rounded px-2 py-1.5 ${
                  paper.verified
                    ? "bg-emerald-900/30 text-emerald-400"
                    : "bg-gray-800/60 text-gray-500"
                }`}>
                  {paper.verified && <CheckCircle className="h-3 w-3 inline mr-1" />}
                  {paper.pkNote}
                </div>

                {/* PMID */}
                <div className="mt-2 text-xs text-gray-600">
                  PMID {paper.pmid}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 text-center text-xs text-gray-600">
            Quarantine policy: drugs without all 3 PK values (IC50, Cmax, PPB) from a primary canine study
            are marked UNVERIFIED and excluded from recommendations until sourced.
          </div>
        </div>
      </div>

      {/* ── CTA ─────────────────────────────────────────────────────────── */}
      <div className="border-t border-gray-800/60">
        <div className="max-w-3xl mx-auto px-8 py-20 text-center">
          <div className="inline-flex items-center gap-2 bg-blue-950/40 border border-blue-800/50 rounded-full px-4 py-1.5 text-sm text-blue-400 mb-6">
            <Microscope className="h-3.5 w-3.5" />
            Built for veterinary oncologists
          </div>
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to run the pipeline?
          </h2>
          <p className="text-gray-400 mb-8 max-w-lg mx-auto">
            Add your patient, enter BRAF status and gene expression, and get
            an evidence-grounded drug ranking in seconds.
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <SignedOut>
              <Link to="/sign-up">
                <Button size="lg" className="bg-blue-600 hover:bg-blue-500 shadow-xl shadow-blue-900/40 gap-2">
                  Start free trial <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/sign-in">
                <Button size="lg" variant="outline" className="border-gray-700 text-gray-300 hover:border-gray-500">
                  Sign in
                </Button>
              </Link>
            </SignedOut>
            <SignedIn>
              <Link to="/dashboard">
                <Button size="lg" className="bg-blue-600 hover:bg-blue-500 gap-2">
                  Go to dashboard <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </SignedIn>
          </div>
        </div>
      </div>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <div className="border-t border-gray-800/40 px-8 py-6 flex items-center justify-between text-xs text-gray-600">
        <div className="flex items-center gap-2">
          <Dog className="h-3.5 w-3.5" />
          <span>VetOnco — Canine TCC Decision Support</span>
        </div>
        <div className="flex items-center gap-4">
          <a href="#science" className="hover:text-gray-400 transition-colors">Evidence</a>
          <a href="#pipeline" className="hover:text-gray-400 transition-colors">Pipeline</a>
          <Link to="/how-it-works" className="hover:text-gray-400 transition-colors">How it works</Link>
        </div>
      </div>
    </div>
  );
}
