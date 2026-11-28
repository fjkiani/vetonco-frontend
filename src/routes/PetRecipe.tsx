/**
 * PetRecipe — Prescription recipe page
 * Calls POST /api/canine/tcc/recipe -> RecipeCardFull (with pdf_b64)
 * Renders full pharmacist view via RecipeCard component.
 * UI logic only — zero dosing math.
 */
import { useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import { ClipboardList } from "lucide-react";
import { Button } from "../components/ui/Button";
import { RecipeCard } from "../components/recipe/RecipeCard";
import { useStore } from "../lib/store";
import { api } from "../lib/api";
import { normalizeRecipe } from "../lib/utils";
import type { RecipeCardFull } from "../types/api";

const STANDARD_DRUGS = ["toceranib"];

export function PetRecipe() {
  const { id } = useParams<{ id: string }>();
  const { getToken } = useAuth();

  const pets = useStore((s) => s.pets);
  const activeRun = useStore((s) => s.activeRun);

  const pet = pets.find((p) => p.id === id);

  const [recipe, setRecipe] = useState<RecipeCardFull | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!pet) return <div className="text-gray-500 p-8">Patient not found.</div>;

  const agentRecipe: RecipeCardFull | null =
    activeRun.petId === id && activeRun.result?.recipe
      ? normalizeRecipe(activeRun.result.recipe, {
          pet_name: pet.name,
          breed: pet.breed,
          weight_kg: pet.weight_kg,
          prescribing_vet: pet.prescribing_vet ?? "VetOnco System",
        })
      : null;

  const displayRecipe = agentRecipe ?? recipe;

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();

      const drugs =
        activeRun.petId === id && activeRun.result?.dosages?.length
          ? activeRun.result.dosages.map((d) => d.drug).filter(Boolean)
          : STANDARD_DRUGS;

      const raw = await api.recipe(
        {
          pet_name: pet.name,
          species: "Canis lupus familiaris",
          breed: pet.breed,
          weight_kg: pet.weight_kg,
          prescribing_vet: (pet as any).prescribing_vet ?? "VetOnco System",
          drugs,
          creatinine_mg_dl: (pet as any).creatinine_mg_dl ?? null,
          alt_u_l: (pet as any).alt_u_l ?? null,
        },
        token
      );

      setRecipe(raw as RecipeCardFull);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to generate recipe");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Prescription Recipe</h1>
          <p className="text-gray-500 mt-1">
            {pet.name} · {pet.breed}
            {agentRecipe && (
              <span className="ml-2 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                from agent run
              </span>
            )}
          </p>
        </div>
        <Button
          icon={<ClipboardList className="h-4 w-4" />}
          loading={loading}
          onClick={handleGenerate}
        >
          {displayRecipe ? "Regenerate" : "Generate Recipe"}
        </Button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {!displayRecipe && !loading && (
        <div className="text-center py-16 rounded-xl border-2 border-dashed border-gray-200">
          <ClipboardList className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">Generate a pharmacist-ready prescription</p>
          <p className="text-gray-400 text-sm mt-1">
            Includes compounding details, BUD, storage, and attestation block
          </p>
        </div>
      )}

      {loading && (
        <div className="space-y-4 animate-pulse">
          <div className="h-24 bg-gray-100 rounded-xl" />
          <div className="h-48 bg-gray-100 rounded-xl" />
          <div className="h-32 bg-gray-100 rounded-xl" />
        </div>
      )}

      {displayRecipe && !loading && <RecipeCard recipe={displayRecipe} />}
    </div>
  );
}
