import { useState } from "react";


interface JobMatrix {
  id: number;
  roleCat: string;
  examples: string;
  keyResponsibilities: string; // ISO string (SharePoint returns UTC)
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
  { id: 5, roleCat: "Classfication Societies", examples: "Plan Approval Engineer, Marine Surveyor, Technical Consultant", keyResponsibilities: "Plan review, surveys, audits, technical advisory", payRangePerMonth: "SGD 7,000-10,000+", requirements: "Marine engineering background, rules knowledge, survey experience" },
  { id: 6, roleCat: "Brokerage & Insurance", examples: "Chartering Broker, Marine Underwriter, Claims Manager / Adjuster", keyResponsibilities: "Ship / cargo matching, risk assessment, underwriting, claims handling", payRangePerMonth: "SGD 7,000-10,000+", requirements: "Commercial shipping knowledge, analytical skills, communication" },
  { id: 7, roleCat: "HSSEQ & Risk Management", examples: "HSSEQ Manager, Safety Manager, Risk Manager, Compliance Manager", keyResponsibilities: "Safety systems, incident investigation, risk assessments, audits, compliance", payRangePerMonth: "SGD 7,000-9,500+", requirements: "NEBOSH / ISO 45001, ISM / ISPS, auditing experience" },
  { id: 8, roleCat: "Technical & Engineering Support", examples: "Technical Support Engineer, Reliability Engineer, Senior Maintenance Planner, Asset Integrity Engineer", keyResponsibilities: "Equipment reliability, troubleshooting, maintenance planning, data analysis", payRangePerMonth: "SGD 7,000-10,000+", requirements: "Marine / Mechanical / Electrical background, CMMS knowledge" },
  { id: 9, roleCat: "Training & Development", examples: "Training Manager, Competency Manager, Learning & Development Manager", keyResponsibilities: "Training administration, curriculum support, competency tracking, development programmes", payRangePerMonth: "SGD 7,000-9,000+", requirements: "Training methodology, adult learning, maritime knowledge" },
  { id: 10, roleCat: "Corporate Support Funtions", examples: "Marine Procurement Manager, Contracts Manager, Finance Manager (Shipping), Office Operations Manager", keyResponsibilities: "Procurement, vendor management, budgeting, contract control, office operations", payRangePerMonth: "SGD 7,000-9,500+", requirements: "Relevant degree / diploma, MS Office / ERP, business acumen" },

];

  function findBestMatch(pastJob: string): JobMatrix | undefined {
  const query = pastJob.trim().toLowerCase();
  if (!query) return undefined;
  const queryWords = query.split(/\s+/);

  const results = jobs.map((item) => {
    const searchWords = `${item.roleCat} ${item.examples}`.toLowerCase();

    const matchCount = queryWords.filter(word =>
      searchWords.includes(word)
    ).length;

    return {
      ...item,
      matchCount
    };
  });

  results.sort((a, b) => b.matchCount - a.matchCount);

  if (results[0].matchCount === 0) return undefined;

  return results[0];
}


export default function ShowSuitability({ pastJob, onClose }: ShowSuitabilityProps) {
  const bestMatch = findBestMatch(pastJob);

  if (!bestMatch) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4 py-6">

      {/* Modal container */}
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="bg-[#262261] text-white px-6 py-5 flex items-center justify-between">

          <div>
            <h2 className="text-xl font-bold">
              Congratulations!
            </h2>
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
