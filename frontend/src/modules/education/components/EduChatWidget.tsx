import { useLocation, useMatch } from "react-router-dom";
import { ChatWidgetShell } from "../../../core/components/ChatWidgetShell";
import { educationApi } from "../api";

export function EduChatWidget() {
  const courseMatch = useMatch("/education/courses/:id");
  const { pathname } = useLocation();
  const courseId = courseMatch?.params.id ? Number(courseMatch.params.id) : null;
  const onNotesPage = pathname.startsWith("/education/notes");

  return (
    <ChatWidgetShell
      title="Lumina Tutor"
      subtitle="Courses, Notes & Student Support"
      accentClass="bg-blue-800 hover:bg-blue-900"
      suggestions={
        courseId
          ? [
              "Summarize the key concepts in this course",
              "Quiz me on Module 1",
              "What are the certificate requirements?",
            ]
          : onNotesPage
            ? [
                "Generate 3 practice quiz questions from the study notes",
                "Summarize the RAG Pipeline notes",
              ]
            : [
                "Recommend a beginner Python or SQL course",
                "What grade do I need for a certificate?",
                "Check my upcoming assignment deadlines",
              ]
      }
      onSendMessage={async (message, history) => {
        const res = await educationApi.chat({
          message,
          history,
          course_id: courseId,
          include_notes: onNotesPage,
        });
        return res.reply;
      }}
    />
  );
}
