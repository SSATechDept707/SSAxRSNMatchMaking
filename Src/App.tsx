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


export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<PublicOnly />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/CandidateLogin" element={<CandidateLogin />} />
          <Route path="/CandidateRegister" element={<CandidateRegister />} />
          <Route path="/MemberLogin" element={<MemberLogin />} />
          <Route path="/MemberRegister" element={<MemberRegister />} />
        </Route>

        <Route element={<RequireRole role="candidate" />}>
          <Route path="/Candidates/Homepage" element={<CandidateHome />} />
          <Route path="/Profile/Candidate" element={<CandidateProfile />} />
          <Route path="/Candidates/Announcements" element={<UserAnnouncements role="candidate" />} />
          <Route path="/Candidates/Announcements/:id" element={<ViewAnnouncements role="candidate" />} />
        </Route>

        <Route element={<RequireRole role="member" />}>
          <Route path="/Members/Homepage" element={<MemberHome />} />
          <Route path="/Profile/Member" element={<MemberProfile />} />
           <Route path="/Members/Announcements" element={<UserAnnouncements role="member" />}/>
          <Route path="/Members/Announcements/:id" element={<ViewAnnouncements role="member" />}/>
        </Route>
        <Route element={<RequireRole role="admin" />}>
          <Route path="/Admin/Dashboard" element={<AdminDashboard />} />
          <Route path="/Admin/PostAnnouncement" element={<PostAnnouncements />} />
          <Route path="/Admin/Announcements" element={<AdminAnnouncements />} />
          <Route path="/Admin/Announcements/:id" element={<ViewAnnouncements role="admin" />} />
        </Route>

      </Routes>
    </AuthProvider>
  );
}