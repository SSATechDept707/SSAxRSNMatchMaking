import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { PublicOnly, RequireRole } from "./auth/RouteGuards";


import LandingPage from "./login&Register/LandingPage";
import CandidateLogin from "./login&Register/CandidateLogin";
import MemberLogin from "./login&Register/MemberLogin";
import CandidateRegister from "./login&Register/CandidateRegister";
import MemberRegister from "./login&Register/MemberRegister"
import MemberHome from "./Members/Homepage";
import CandidateHome from "./Candidates/Homepage";
import AdminDashboard from "./Admin/Dashboard";
import CandidateProfile from "./Profile/Candidate";
import MemberProfile from "./Profile/Member";
import PostAnnouncements from "./Admin/PostAnnouncement";
import AnnouncementsList from "./Admin/AnnouncementsList";
//announcements list is in the dashboard for admin so import not needed here
import ViewAnnouncements from "./shared/ViewAnnouncements"; // to view individual one
import PastAnnouncements from "./shared/PastAnnouncements"; //the member and candidate list views


export default function App() {
    return (
        <AuthProvider>
            <Routes>

                {/* Public pages */}
                <Route element={<PublicOnly />}>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/Candidate/login" element={<CandidateLogin />} />
                    <Route path="/Candidate/register" element={<CandidateRegister />} />
                    <Route path="/Member/login" element={<MemberLogin />} />
                    <Route path="/Member/register" element={<MemberRegister />} />
                </Route>

                {/* Candidate pages */}
                <Route element={<RequireRole role="candidate" />}>
                    <Route path="/Candidates/Homepage" element={<CandidateHome />} />
                    <Route path="/Profile/Candidate" element={<CandidateProfile />} />

                    <Route
                        path="/Candidates/Announcements"
                        element={<PastAnnouncements role="candidate" />}
                    />

                    <Route
                        path="/Candidates/Announcements/:id"
                        element={<ViewAnnouncements role="candidate" />}
                    />
                </Route>

                {/* Member pages */}
                <Route element={<RequireRole role="member" />}>
                    <Route path="/Members/Homepage" element={<MemberHome />} />
                    <Route path="/Profile/Member" element={<MemberProfile />} />

                    <Route path="/Members/Announcements" element={<PastAnnouncements role="member" />} />

                    <Route path="/Members/Announcements/:id" element={<ViewAnnouncements role="member" />} />
                </Route>

                {/* Admin pages */}
                <Route element={<RequireRole role="admin" />}>
                    <Route path="/Admin/Dashboard" element={<AdminDashboard />} />

                    <Route path="/Admin/PostAnnouncement" element={<PostAnnouncements />} />
                    <Route path="/Admin/Announcements" element={<AnnouncementsList role="admin" />} />
                    <Route path="/Admin/Announcements/:id" element={<ViewAnnouncements role="admin" />} />
                </Route>

            </Routes>
        </AuthProvider>
    );
}