import { useState } from "react";

interface JobMatrix {
  id: number;
  roleCat: string;
  examples: string;
  keyResponsibilities: string;
  payRangePerMonth: string;
  requirements: string;
}

interface ShowSuitabilityProps {
  pastJob: string;
  onClose: () => void;
}

const jobs: JobMatrix[] = [
  { id: 1, roleCat: "Ship Management", examples: "Technical Superintendent, Marine Superintendent, HSSEQ Manager, Crewing Manager", keyResponsibilities: "Fleet maintenance, surveys, dry-docking, HSEQ, regulatory compliance, crew management", payRangePerMonth: "SGD 7,000-11,000+", requirements: "Degree / Diploma, class knowledge, ISM / ISPS / MLC, auditing experience" },
  { id: 2, roleCat: "Shipping Operators", examples: "Vessel Operations Manager, Fleet Operations Manager, Cargo / Trade Operations Manager, Demurrage & Claims Manager", keyResponsibilities: "Cargo planning, voyage execution, berth planning, fleet performance, claims", payRangePerMonth: "SGD 7,000-10,000+", requirements: "Operations background, Excel / BI tools, ship-handling knowledge" },
  { id: 3, roleCat: "Commercial Management", examples: "Chartering Manager, Trade Manager, Senior Shipping Analyst, Network Planning Manager", keyResponsibilities: "Cargo sourcing, chartering support, market analysis, revenue optimisation, service design", payRangePerMonth: "SGD 7,000-11,000+", requirements: "Commercial awareness, negotiation skills, market intelligence" },
  { id: 4, roleCat: "Marine Services", examples: "Agency Operations Manager, Senior Bunker Surveyor, Marine Services Manager, Port / Offshore Services Coordinator", keyResponsibilities: "Port operations support, bunkering, agency logistics, service coordination", payRangePerMonth: "SGD 7,000-9,500+", requirements: "Local regulations, port knowledge, service coordination" },
  { id: 5, roleCat: "Classification Societies", examples: "Plan Approval Engineer, Marine Surveyor, Technical Consultant", keyResponsibilities: "Plan review, surveys, audits, technical advisory", payRangePerMonth: "SGD 7,000-10,000+", requirements: "Marine engineering background, rules knowledge, survey experience" },
  { id: 6, roleCat: "Brokerage & Insurance", examples: "Chartering Broker, Marine Underwriter, Claims Manager / Adjuster", keyResponsibilities: "Ship / cargo matching, risk assessment, underwriting, claims handling", payRangePerMonth: "SGD 7,000-10,000+", requirements: "Commercial shipping knowledge, analytical skills, communication" },
  { id: 7, roleCat: "HSSEQ & Risk Management", examples: "HSSEQ Manager, Safety Manager, Risk Manager, Compliance Manager", keyResponsibilities: "Safety systems, incident investigation, risk assessments, audits, compliance", payRangePerMonth: "SGD 7,000-9,500+", requirements: "NEBOSH / ISO 45001, ISM / ISPS, auditing experience" },
  { id: 8, roleCat: "Technical & Engineering Support", examples: "Technical Support Engineer, Reliability Engineer, Senior Maintenance Planner, Asset Integrity Engineer", keyResponsibilities: "Equipment reliability, troubleshooting, maintenance planning, data analysis", payRangePerMonth: "SGD 7,000-10,000+", requirements: "Marine / Mechanical / Electrical background, CMMS knowledge" },
  { id: 9, roleCat: "Training & Development", examples: "Training Manager, Competency Manager, Learning & Development Manager", keyResponsibilities: "Training administration, curriculum support, competency tracking, development programmes", payRangePerMonth: "SGD 7,000-9,000+", requirements: "Training methodology, adult learning, maritime knowledge" },
  { id: 10, roleCat: "Corporate Support Functions", examples: "Marine Procurement Manager, Contracts Manager, Finance Manager (Shipping), Office Operations Manager", keyResponsibilities: "Procurement, vendor management, budgeting, contract control, office operations", payRangePerMonth: "SGD 7,000-9,500+", requirements: "Relevant degree / diploma, MS Office / ERP, business acumen" },
];

// Keywords: RSN vocations / skills -> maritime job category (keyed by job id)
const keywordsById: Record<number, string[]> = {
  // Ship Management
  1: [
    "marine engineer", "naval engineer", "engineering officer", "platform engineer",
    "propulsion", "machinery", "damage control", "ship maintenance", "dockyard",
    "dry dock", "hull", "engine room", "marine systems", "platform systems",
    "ship husbandry", "fleet maintenance", "engine", "crew", "bosun", "boatswain",
    "coxswain", "seaman", "mariner", "marine",
  ],
  // Shipping Operators
  2: [
    "naval warfare", "warfare officer", "navigating officer", "navigator", "bridge",
    "officer of the watch", "ship handling", "command", "commanding officer",
    "executive officer", "operations room", "operations", "fleet operations",
    "mission planning", "sea control", "voyage", "watchkeeping", "ship captain",
    "coxswain", "helmsman", "formation", "fleet", "sailing",
  ],
  // Commercial Management
  3: [
    "planning", "strategy", "plans officer", "force planning", "staff officer",
    "force generation", "intelligence", "intel", "analyst", "analysis", "maritime security",
    "force protection", "maritime domain", "policy", "negotiation", "liaison",
    "international engagement", "defence diplomacy", "commercial",
  ],
  // Marine Services
  4: [
    "naval base", "port", "harbour", "pilotage", "tug", "berthing", "mooring",
    "replenishment", "bunker", "fuel", "naval diver", "clearance diver", "diver",
    "diving", "salvage", "rescue", "search and rescue", "sar", "mine countermeasure",
    "mine", "explosive ordnance", "eod", "boat", "small craft", "coastal",
    "patrol", "coast guard", "marine services",
  ],
  // Classification Societies
  5: [
    "naval architect", "surveyor", "inspector", "inspection", "quality assurance",
    "qa", "standards", "certification", "technical authority", "plan approval",
    "design review", "structural", "naval systems", "systems engineer", "test and evaluation",
    "acceptance", "audit",
  ],
  // Brokerage & Insurance
  6: [
    "claims", "insurance", "underwriting", "risk", "broker", "legal", "contracts",
    "procurement officer", "negotiation", "naval legal", "military police",
    "investigation", "marine insurance", "loss adjuster", "sales",
  ],
  // HSSEQ & Risk Management
  7: [
    "safety", "firefighter", "fire fighter", "fire", "damage control", "nuclear biological",
    "cbrn", "hazmat", "medic", "combat medic", "medical", "paramedic", "naval police",
    "military police", "security", "force protection", "isps", "ism", "emergency",
    "response", "compliance", "inspector", "investigation", "provost", "risk",
    "naval medic", "first aid", "hse", "hsse", "quality",
  ],
  // Technical & Engineering Support
  8: [
    "technician", "engineer", "electronics", "electrical", "mechanical", "weapons",
    "weapon systems", "combat systems", "sonar", "radar", "sensor", "missile",
    "gun", "fire control", "avionics", "helicopter", "aircraft", "maintainer",
    "armament", "communications engineer", "network", "cyber", "software",
    "technical", "repair", "fitter", "welder", "marine systems", "maintenance", "reliability",
  ],
  // Training & Development
  9: [
    "instructor", "trainer", "training", "teacher", "naval instructor", "assessor",
    "mentor", "coach", "school", "academy", "training command", "learning",
    "curriculum", "recruit", "cadet", "development", "education", "leadership",
    "section commander", "platoon", "warrant officer", "senior enlistee",
  ],
  // Corporate Support Functions
  10: [
    "logistics", "supply", "store", "storekeeper", "clerk", "admin", "administration",
    "finance", "accounts", "pay", "procurement", "purchasing", "contracts",
    "human resource", "hr", "personnel", "manpower", "cook", "catering",
    "chef", "food", "transport", "driver", "ordnance", "warehouse", "inventory",
    "supply chain", "office", "secretary", "coordinator", "base support",
    "communications", "signalman", "signals", "writer", "meteorology", "photographer",
  ],
};

// Generic words that appear in most RSN titles and shouldn't affect scoring
const STOP_WORDS = new Set([
  "the", "and", "for", "with", "from", "rsn", "navy", "naval", "officer",
  "specialist", "senior", "junior", "assistant", "chief", "staff", "former",
  "ex", "was", "worked", "role", "job", "position", "years", "year",
]);

const normalise = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

// Matches "engineer" <-> "engineering", "diver" <-> "diving" (roughly)
const wordsMatch = (a: string, b: string) =>
  a === b ||
  (a.length >= 4 && b.startsWith(a.slice(0, Math.max(4, a.length - 3)))) ||
  (b.length >= 4 && a.startsWith(b.slice(0, Math.max(4, b.length - 3))));

function findBestMatch(pastJob: string): JobMatrix | undefined {
  const query = normalise(pastJob);
  if (!query) return undefined;

  const queryWords = query
    .split(" ")
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  if (queryWords.length === 0) return undefined;

  const results = jobs
    .map((item) => {
      let score = 0;

      // 1) RSN keyword matching (strongest signal)
      for (const kw of keywordsById[item.id] ?? []) {
        const kwNorm = normalise(kw);
        if (kwNorm.includes(" ")) {
          // multi-word phrase: must appear in the query
          if (query.includes(kwNorm)) score += 5;
        } else if (queryWords.some((w) => wordsMatch(w, kwNorm))) {
          score += 3;
        }
      }

      // 2) Fallback: literal words from the job matrix text (weak signal)
      const haystack = normalise(
        `${item.roleCat} ${item.examples} ${item.keyResponsibilities}`
      );
      score += queryWords.filter((w) => haystack.includes(w)).length;

      return { item, score };
    })
    .sort((a, b) => b.score - a.score);

  return results[0].score > 0 ? results[0].item : undefined;
}

export default function ShowSuitability({ pastJob, onClose }: ShowSuitabilityProps) {
  const bestMatch = findBestMatch(pastJob);

  if (!bestMatch) {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4">
        <div className="bg-white rounded-2xl p-6 max-w-sm text-center">
          <p className="text-gray-700 mb-4">
            We couldn't find a close match for "{pastJob}" yet. You can still browse all jobs.
          </p>
          <button onClick={onClose} className="bg-[#262261] text-white px-6 py-2 rounded-xl">
            Continue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4 py-6">
      {/* Modal container */}
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#262261] text-white px-6 py-5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">Congratulations!</h2>
            <p className="text-sm text-white/70 mt-1">
              Your career suitability results
            </p>
          </div>

          <button
            onClick={onClose}
            className="text-white/80 hover:text-white text-2xl"
          >
            &times;
          </button>
        </div>

        {/* Body */}
        <div className="p-6 max-h-[65vh] overflow-y-auto">
          <p className="text-gray-500 text-sm mb-2">
            Based on your previous job role, you may be best suited for:
          </p>

          <h3 className="text-2xl font-bold text-[#262261] mb-2">
            {bestMatch.roleCat}
          </h3>

          <p className="text-sm text-gray-600 leading-relaxed">
            {bestMatch.examples}
          </p>

          <hr className="my-5 border-gray-200" />

          <div className="space-y-4">
            <div>
              <h4 className="font-semibold text-gray-800 mb-1">
                Key Responsibilities
              </h4>
              <p className="text-sm text-gray-600">
                {bestMatch.keyResponsibilities}
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-gray-800 mb-1">
                Estimated Monthly Salary
              </h4>
              <p className="text-sm text-[#262261] font-semibold">
                {bestMatch.payRangePerMonth}
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-gray-800 mb-1">
                Requirements
              </h4>
              <p className="text-sm text-gray-600">
                {bestMatch.requirements}
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 border-t flex justify-end">
          <button
            onClick={onClose}
            className="bg-[#262261] hover:bg-[#393481] text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}