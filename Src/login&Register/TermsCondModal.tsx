
import { X, ShieldCheck, FileText } from "lucide-react";

type Props = {
    onClose: () => void;
};

export default function TermsCondModal({ onClose }: Props) {

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">

            <div className="relative flex flex-col bg-white text-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden">

                {/* Header */}
                <div className="bg-[#262261] text-white px-6 py-5 flex items-center gap-3">

                    <div className="bg-white/15 p-2 rounded-xl">
                        <FileText className="w-6 h-6" />
                    </div>

                    <div className="flex-1">
                        <h2 className="text-lg font-semibold">
                            Terms & Conditions
                        </h2>
                        <p className="text-xs text-white/70 mt-1">
                            SSA Platform Disclaimer and Limitation of Liability
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="text-white/70 hover:text-white hover:bg-white/10 p-2 rounded-lg transition"
                        aria-label="Close"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="overflow-y-auto px-6 py-6 space-y-5 text-sm leading-7">

                    <div className="bg-purple-50 border border-purple-100 rounded-xl p-4">
                        <div className="flex items-center gap-2 text-[#262261] font-semibold mb-1">
                            <ShieldCheck className="w-4 h-4" />
                            Important Notice
                        </div>
                        <p className="text-gray-600">
                            Please read the following disclaimer and terms
                            carefully before using the SSA Platform.
                        </p>
                    </div>

                    <section>
                        <h3 className="font-bold text-[#262261] text-base mb-2">
                            1. SSA PLATFORM DISCLAIMER AND LIMITATION OF LIABILITY
                        </h3>
                        <p>
                        1. Nature of Service: The RSN Maritime Industry Job Matching Portal is provided by the Singapore Shipping Association (SSA) strictly as a facilitation and match-making tool. SSA is not an employment agency, recruiter, or employer. SSA does not participate in, guarantee, or take responsibility for any employment decisions, hiring processes, or contractual agreements made between Hiring Organisations and RSN Candidates.
                    </p>
                    <p>
                        2. No Verification of Information: While SSA Admins verify candidate accounts, SSA does not verify, endorse, or guarantee the accuracy, completeness, or legality of any job postings, job descriptions, or the credentials, qualifications, or claims made by candidates. Hiring Organisations are solely responsible for conducting their own due diligence, background checks, and interviews.
                    </p>
                    <p>
                    3. Data Privacy and CV Handling (PDPA Compliance): SSA does not host, store, or process candidate CVs or resumes on this portal. By clicking "Submit CV," users are utilizing third-party email clients to transmit personal data directly to Hiring Organisations. SSA is not responsible for the security, interception, or handling of personal data once it leaves the portal. Both Candidates and Hiring Organisations are responsible for complying with the Personal Data Protection Act (PDPA) in their direct communications.
                    </p>
                    <p>
                    4. Third-Party Integrations: The portal facilitates interview scheduling via third-party platforms (e.g., Microsoft Teams, Zoom, Google Meet). SSA does not control, endorse, or assume liability for the performance, security, or availability of these external platforms.
                    </p>
                    <p>
                    5. System Availability: SSA reserves the right to modify, suspend, or discontinue the portal (or any part of it) at any time without notice. SSA makes no warranties regarding the uptime, reliability, or error-free operation of the portal.
                    </p>
                    <p>
                    6. Limitation of Liability: To the maximum extent permitted by law, SSA, its officers, and employees shall not be liable for any direct, indirect, incidental, or consequential damages arising from the use of this portal, including but not limited to loss of employment opportunities, data breaches, or failed email transmissions.
                    </p>
                    <p>
                    By registering and using this portal, all users (Candidates and Hiring Organisations) agree to these terms and hold SSA harmless from any disputes arising from the employment relationship or the use of this platform.
                    </p>
                    </section>
                </div>

              
                <div className="border-t border-gray-100 px-6 py-4 flex justify-end bg-gray-50">
                    <button
                        type="button"
                        onClick={onClose}
                        className="bg-[#262261] hover:bg-[#393481] text-white px-6 py-2.5 rounded-xl text-sm font-medium transition"
                    >
                        Close
                    </button>
                </div>

            </div>
        </div>
    );
}
