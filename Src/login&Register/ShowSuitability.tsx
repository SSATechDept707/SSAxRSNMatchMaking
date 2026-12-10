import { useState } from "react";
import Modal from 'react-bootstrap/Modal';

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
console.log(bestMatch)
  if (!bestMatch) return null;

  return (
    <Modal show={true} centered onHide={onClose}>

      <Modal.Header>
        <Modal.Title>
          Congratulations!
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>

        <p>You are best suited for:</p>

        <h4>{bestMatch.roleCat}</h4>

        <p>{bestMatch.examples}</p>

        <hr />

        <p><strong>Key Responsibilities:</strong></p>
        <p>{bestMatch.keyResponsibilities}</p>

        <p><strong>Estimated Monthly Salary:</strong></p>
        <p>{bestMatch.payRangePerMonth}</p>

        <p><strong>Requirements:</strong></p>
        <p>{bestMatch.requirements}</p>
        
        <button
          onClick={onClose}
          className="bg-[#262261] text-white px-4 py-2 rounded-lg"
        >
          Continue
        </button>
      </Modal.Body>

    </Modal>
  );
}