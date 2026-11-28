import { describe, expect, it } from "vitest";
import {
  SCORING_FORMULA,
  responseRates,
  sensitivityRows,
} from "./HowItWorks";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const source = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "HowItWorks.tsx"),
  "utf8",
);

describe("HowItWorks H1 SOT contract", () => {
  it("exports ORR-anchored scoring formula (no 0.4×evidence_tier)", () => {
    expect(SCORING_FORMULA).toBe(
      "score = clip(orr_base × confidence + braf_delta + target_delta, 0, 1)",
    );
    expect(SCORING_FORMULA).not.toMatch(/0\.4\s*×\s*evidence/);
    expect(source).not.toContain(
      "0.4 × evidence_tier_weight + 0.4 × braf_bonus + 0.2 × target_score",
    );
  });

  it("forbids Gustafson / 6.7% Toceranib ORR; uses Bernabe 26% n=30", () => {
    expect(source).not.toMatch(/Gustafson/i);
    expect(source).not.toContain("6.7%");
    const toc = responseRates.find((r) => /toceranib/i.test(r.protocol));
    expect(toc).toBeDefined();
    expect(toc!.orr).toBe("26%");
    expect(toc!.trial).toMatch(/Bernabe/i);
    expect(toc!.n).toBe(30);
  });

  it("forbids Marconato gemcitabine; uses Robat 40% n=10", () => {
    expect(source).not.toMatch(/Marconato/i);
    const gem = responseRates.find((r) => /gemcitabine/i.test(r.protocol));
    expect(gem).toBeDefined();
    expect(gem!.orr).toBe("40%");
    expect(gem!.trial).toMatch(/Robat/i);
    expect(gem!.n).toBe(10);
  });

  it("anchors remaining ORRs to backend drug panel", () => {
    const byProtocol = Object.fromEntries(
      responseRates.map((r) => [r.protocol, r]),
    );
    expect(byProtocol["Carboplatin + piroxicam"].orr).toBe("38%");
    expect(byProtocol["Mitoxantrone + piroxicam"].n).toBe(48);
    expect(byProtocol["Vinblastine"].orr).toBe("22%");
    expect(byProtocol["Vinblastine"].trial).toMatch(/Allstadt/i);
    expect(byProtocol["Vinblastine"].n).toBe(36);
    expect(byProtocol["Trametinib"].orr).toMatch(/no canine orr/i);
  });

  it("sensitivity BRAF+ matches backend H1 ranks (no 0.64)", () => {
    expect(source).not.toContain("0.64");
    const byDrug = Object.fromEntries(
      sensitivityRows.map((r) => [r.drug, r]),
    );
    expect(byDrug["Toceranib"].brafPos).toBe("0.38");
    expect(byDrug["Toceranib"].brafNeg).toBe("0.26");
    expect(byDrug["Toceranib"].brafUnk).toBe("0.31");
    expect(byDrug["Mitoxantrone"].brafPos).toBe("0.35");
    expect(byDrug["Gemcitabine"].brafPos).toBe("0.28");
    expect(byDrug["Carboplatin"].brafPos).toBe("0.266");
    expect(byDrug["Trametinib"].brafPos).toBe("0.2");
    expect(byDrug["Trametinib"].brafNeg).toBe("0.0");
    expect(byDrug["Trametinib"].brafUnk).toBe("0.05");
    expect(byDrug["Piroxicam"].brafPos).toBe("0.18");
    expect(byDrug["Vinblastine"].brafPos).toBe("0.154");
  });

  it("kills '7 PASS' and the identical 0.40 footnote", () => {
    expect(source).not.toContain("7 PASS");
    expect(source).toMatch(/7 scored/i);
    expect(source).toMatch(/1 VERIFIED PK/i);
    expect(source).not.toMatch(/score identically \(0\.40\)/);
    expect(source).not.toContain("score identically (0.40)");
  });

  it("does not present vemurafenib triad as scorer '3 QUARANTINE' list", () => {
    expect(source).not.toContain("3 QUARANTINE");
    expect(source).toMatch(/Out-of-Panel/i);
    expect(source).toMatch(/INCOMPLETE_PK/);
    expect(source).toMatch(/quarantined = \[\]/);
  });

  it("documents H1 BRAF deltas for toceranib and trametinib", () => {
    expect(source).toMatch(/\+0\.12/);
    expect(source).toMatch(/\+0\.05/);
    expect(source).toMatch(/\+0\.20/);
    expect(source).toMatch(/−0\.15|-0\.15/);
  });
});
