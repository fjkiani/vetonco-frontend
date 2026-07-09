import { SignIn as ClerkSignIn } from "@clerk/clerk-react";
import { Dog, CheckCircle, TrendingUp, Lock, Activity } from "lucide-react";
import { Link } from "react-router-dom";

const VALUE_PROPS = [
  {
    icon: TrendingUp,
    title: "ORR-anchored rankings",
    desc: "Every drug scored from published canine TCC trial data — not heuristics.",
  },
  {
    icon: Lock,
    title: "Canine-specific PK gate",
    desc: "Only drugs with verified primary canine IC50, Cmax, and PPB reach your patient.",
  },
  {
    icon: Activity,
    title: "Kill-chain monitoring",
    desc: "VCOG-CTCAE grading over CBC, chemistry, and imaging with trend alerts.",
  },
];

export function SignIn() {
  return (
    <div className="min-h-screen flex">

      {/* ── Left: Brand panel ─────────────────────────────────────────── */}
      <div className="hidden lg:flex flex-col justify-between w-[480px] flex-shrink-0 bg-gray-950 px-12 py-10 border-r border-gray-800">

        {/* Logo */}
        <div>
          <Link to="/" className="flex items-center gap-2.5 mb-16">
            <div className="h-9 w-9 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-900/50">
              <Dog className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="text-white font-bold text-base leading-tight">VetOnco</div>
              <div className="text-gray-500 text-xs">Canine TCC Decision Support</div>
            </div>
          </Link>

          <h2 className="text-3xl font-bold text-white leading-tight mb-4">
            Evidence-grounded oncology
            <br />
            <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
              for every patient
            </span>
          </h2>
          <p className="text-gray-400 text-sm leading-relaxed mb-10">
            Run the full pipeline — score, gate, dose, monitor — grounded in
            7 published canine TCC trials and primary canine PK data.
          </p>

          {/* Value props */}
          <div className="space-y-6">
            {VALUE_PROPS.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-4">
                <div className="h-8 w-8 rounded-lg bg-blue-900/40 border border-blue-700/40 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Icon className="h-4 w-4 text-blue-400" />
                </div>
                <div>
                  <div className="text-white text-sm font-medium mb-0.5">{title}</div>
                  <div className="text-gray-500 text-xs leading-relaxed">{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom: trial count badge */}
        <div className="mt-12">
          <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-4">
            <div className="flex items-center gap-3 mb-3">
              <CheckCircle className="h-4 w-4 text-emerald-400 flex-shrink-0" />
              <span className="text-xs text-gray-400 font-medium">Evidence base at launch</span>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                { value: "7", label: "Trials" },
                { value: "19", label: "Genes" },
                { value: "0", label: "LLM numbers" },
              ].map(({ value, label }) => (
                <div key={label} className="rounded-lg bg-gray-800/60 py-2">
                  <div className="text-lg font-bold text-white">{value}</div>
                  <div className="text-xs text-gray-500">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Right: Clerk form ─────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 px-6 py-12">

        {/* Mobile logo (shown only when left panel is hidden) */}
        <div className="lg:hidden flex items-center gap-2 mb-8">
          <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <Dog className="h-5 w-5 text-white" />
          </div>
          <span className="font-bold text-gray-900">VetOnco</span>
        </div>

        <ClerkSignIn
          routing="path"
          path="/sign-in"
          afterSignInUrl="/dashboard"
          appearance={{
            elements: {
              rootBox: "w-full max-w-md",
              card: "shadow-xl border border-gray-200 rounded-2xl",
            },
          }}
        />

        <p className="mt-6 text-xs text-gray-400 text-center max-w-xs">
          Don't have an account?{" "}
          <Link to="/sign-up" className="text-blue-600 hover:underline font-medium">
            Sign up free
          </Link>
        </p>
      </div>
    </div>
  );
}
