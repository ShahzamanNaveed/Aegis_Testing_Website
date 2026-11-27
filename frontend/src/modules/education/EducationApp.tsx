import { Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "../../core/auth/ProtectedRoute";
import { NotFoundPage } from "../../core/components/NotFoundPage";
import { EduChatWidget } from "./components/EduChatWidget";
import { EduFooter } from "./components/EduFooter";
import { EduNavbar } from "./components/EduNavbar";
import { CourseCatalogPage } from "./pages/CourseCatalogPage";
import { CourseDetailPage } from "./pages/CourseDetailPage";
import { EduHelpPage } from "./pages/EduHelpPage";
import { InstructorsPage } from "./pages/InstructorsPage";
import { NotesPage } from "./pages/NotesPage";
import { StudentPortalPage } from "./pages/StudentPortalPage";

export default function EducationApp() {
  return (
    <div>
      <EduNavbar />
      <Routes>
        <Route path="/" element={<CourseCatalogPage />} />
        <Route path="/courses/:id" element={<CourseDetailPage />} />
        <Route path="/notes" element={<NotesPage />} />
        <Route
          path="/portal"
          element={
            <ProtectedRoute>
              <StudentPortalPage />
            </ProtectedRoute>
          }
        />
        <Route path="/instructors" element={<InstructorsPage />} />
        <Route path="/help" element={<EduHelpPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <EduFooter />
      <EduChatWidget />
    </div>
  );
}
