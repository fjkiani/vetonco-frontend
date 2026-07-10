/**
 * RecipeCard — Full pharmacist view
 * Renders all 16 PharmacistDrugEntry fields + attestation block + PDF download.
 * UI logic only — zero dosing math. All values come from the backend.
 */
import { useState } from "react";
import { Printer, Download, Dog, CheckCircle, AlertTriangle, ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "../ui/Button";
import type { RecipeCardFull, PharmacistDrugEntry } from "../../types/api";

interface RecipeCardProps {
  recipe: RecipeCardFull;
}

function downloadPdf(pdf_b64: string, rx_number: string) {
  const binary = atob(pdf_b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `recipe_${rx_number}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}

function PkBadge({ status }: { status: PharmacistDrugEntry["pk_status"] }) {
  if (status === "VERIFIED") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800 border border-green-200">
        <CheckCircle className="h-3 w-3" /> VERIFIED
      </span>
    );
  }
  if (status === "QUARANTINED") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-200">
        <AlertTriangle className="h-3 w-3" /> QUARANTINED
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800 border border-yellow-200">
      <AlertTriangle className="h-3 w-3" /> UNVERIFIED
    </span>
  );
}

function Collapsible({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-2">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 font-medium"
      >
        {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
        {label}
      </button>
      {open && <div className="mt-1">{children}</div>}
    </div>
  );
}

function DrugSection({ drug }: { drug: PharmacistDrugEntry }) {
  const hasCompounding = drug.concentration_mg_ml !== null;
  const hasRenal = drug.renal_adjustment !== "none";
  const hasHepatic = drug.hepatic_adjustment !== "none";

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-gray-900 capitalize">{drug.drug}</h3>
          {drug.orr_source && (
            <p className="text-xs text-gray-400 mt-0.5">ORR basis: {drug.orr_source}</p>
          )}
        </div>
        <PkBadge status={drug.pk_status} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-gray-50 rounded-md p-3">
          <p className="text-xs text-gray-400 mb-0.5">Dose</p>
          <p className="text-sm font-semibold text-gray-900">{drug.final_dose_mg} mg</p>
        </div>
        <div className="bg-gray-50 rounded-md p-3">
          <p className="text-xs text-gray-400 mb-0.5">Per kg</p>
          <p className="text-sm font-semibold text-gray-900">{drug.dose_per_kg} mg/kg</p>
        </div>
        <div className="bg-gray-50 rounded-md p-3">
          <p className="text-xs text-gray-400 mb-0.5">Schedule</p>
          <p className="text-sm font-semibold text-gray-900">{drug.schedule}</p>
        </div>
        <div className="bg-gray-50 rounded-md p-3">
          <p className="text-xs text-gray-400 mb-0.5">Route</p>
          <p className="text-sm font-semibold text-gray-900">{drug.route}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <span className={`text-xs px-2 py-1 rounded-full border font-medium ${hasRenal ? "bg-orange-50 text-orange-700 border-orange-200" : "bg-gray-50 text-gray-400 border-gray-200"}`}>
          Renal: {drug.renal_adjustment}
        </span>
        <span className={`text-xs px-2 py-1 rounded-full border font-medium ${hasHepatic ? "bg-orange-50 text-orange-700 border-orange-200" : "bg-gray-50 text-gray-400 border-gray-200"}`}>
          Hepatic: {drug.hepatic_adjustment}
        </span>
      </div>

      {hasCompounding && (
        <div className="rounded-md border border-blue-100 bg-blue-50 p-4 space-y-2">
          <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-2">Compounding Details</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            <div>
              <p className="text-xs text-blue-400">Concentration</p>
              <p className="font-medium text-blue-900">{drug.concentration_mg_ml} mg/mL</p>
            </div>
            <div>
              <p className="text-xs text-blue-400">Vehicle</p>
              <p className="font-medium text-blue-900">{drug.vehicle}</p>
            </div>
            <div>
              <p className="text-xs text-blue-400">Quantity</p>
              <p className="font-medium text-blue-900">{drug.quantity_to_dispense}</p>
            </div>
            <div>
              <p className="text-xs text-blue-400">Beyond-Use Date</p>
              <p className="font-medium text-blue-900">{drug.beyond_use_date} <span className="text-blue-400">({drug.beyond_use_date_days}d)</span></p>
            </div>
            <div className="col-span-2">
              <p className="text-xs text-blue-400">Storage</p>
              <p className="font-medium text-blue-900">{drug.storage}</p>
            </div>
          </div>
        </div>
      )}

      {drug.preparation_notes && (
        <Collapsible label="Preparation notes">
          <pre className="text-xs text-gray-600 bg-gray-50 rounded p-3 whitespace-pre-wrap font-mono border border-gray-100">
            {drug.preparation_notes}
          </pre>
        </Collapsible>
      )}

      <Collapsible label="Label text">
        <pre className="text-xs text-gray-500 bg-gray-50 rounded p-3 whitespace-pre-wrap font-mono border border-gray-100">
          {drug.label_text}
        </pre>
      </Collapsible>
    </div>
  );
}

export function RecipeCard({ recipe }: RecipeCardProps) {
  const handlePrint = () => window.print();
  const handleDownloadPdf = () => {
    if (recipe.pdf_b64) downloadPdf(recipe.pdf_b64, recipe.rx_number);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0">
              <Dog className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">{recipe.pet_name}</h2>
              <p className="text-sm text-gray-500">{recipe.breed} · {recipe.weight_kg} kg · BSA {recipe.bsa_m2} m\u00b2</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button variant="outline" size="sm" icon={<Printer className="h-4 w-4" />} onClick={handlePrint}>
              Print
            </Button>
            <Button
              size="sm"
              icon={<Download className="h-4 w-4" />}
              onClick={handleDownloadPdf}
              disabled={!recipe.pdf_b64}
              title={recipe.pdf_b64 ? "Download PDF" : "PDF unavailable"}
            >
              Download PDF
            </Button>
          </div>
        </div>

        <div className="px-6 py-3 bg-gray-50 border-b border-gray-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-gray-400 text-xs block">Rx Number</span>
            <span className="font-mono font-semibold text-gray-800">{recipe.rx_number}</span>
          </div>
          <div>
            <span className="text-gray-400 text-xs block">Date Issued</span>
            <span className="font-medium text-gray-800">{recipe.date_issued}</span>
          </div>
          <div>
            <span className="text-gray-400 text-xs block">Prescribing Vet</span>
            <span className="font-medium text-gray-800">{recipe.prescribing_vet}</span>
          </div>
          <div>
            <span className="text-gray-400 text-xs block">Species</span>
            <span className="font-medium text-gray-800">{recipe.species}</span>
          </div>
        </div>
      </div>

      {recipe.drugs.map((drug, i) => (
        <DrugSection key={i} drug={drug} />
      ))}

      {recipe.interactions && recipe.interactions.length > 0 && (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
          <h3 className="text-sm font-semibold text-yellow-800 mb-2 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" /> Drug Interactions
          </h3>
          <ul className="space-y-1">
            {recipe.interactions.map((item, i) => (
              <li key={i} className="text-sm text-yellow-700 flex items-start gap-2">
                <span className="mt-0.5 flex-shrink-0">\u2022</span>{item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {recipe.monitoring && recipe.monitoring.length > 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Monitoring Schedule</h3>
          <ul className="space-y-1">
            {recipe.monitoring.map((item, i) => (
              <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                <span className="text-blue-400 mt-0.5 flex-shrink-0">\u2022</span>{item}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-lg border-2 border-gray-300 bg-gray-50 p-5">
        <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wide mb-3">
          Attestation \u2014 For Veterinary Use Only
        </h3>
        <div className="space-y-3 text-sm text-gray-700">
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <p className="text-xs text-gray-500 mb-1">Prescribing Vet Signature</p>
              <div className="border-b-2 border-gray-400 h-8" />
            </div>
            <div className="w-32">
              <p className="text-xs text-gray-500 mb-1">Date</p>
              <div className="border-b-2 border-gray-400 h-8" />
            </div>
          </div>
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <p className="text-xs text-gray-500 mb-1">License #</p>
              <div className="border-b-2 border-gray-400 h-8" />
            </div>
            <div className="flex-1">
              <p className="text-xs text-gray-500 mb-1">Clinic / Practice</p>
              <div className="border-b-2 border-gray-400 h-8" />
            </div>
          </div>
          <p className="text-xs text-gray-500 pt-2 border-t border-gray-200">
            This prescription was generated by VetOnco CrisPRO. All doses are derived from
            published canine trial data. The prescribing veterinarian is solely responsible
            for clinical appropriateness. Rx# {recipe.rx_number}.
          </p>
        </div>
      </div>

      <div className="flex justify-end">
        <Button variant="outline" icon={<Printer className="h-4 w-4" />} onClick={handlePrint}>
          Print Full Recipe
        </Button>
      </div>
    </div>
  );
}
