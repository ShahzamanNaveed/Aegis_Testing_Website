import { useMatch } from "react-router-dom";
import { ChatWidgetShell } from "../../../core/components/ChatWidgetShell";
import { bookingApi } from "../api";

export function BookingChatWidget() {
  const listingMatch = useMatch("/booking/listings/:id");
  const listingId = listingMatch?.params.id ? Number(listingMatch.params.id) : null;

  return (
    <ChatWidgetShell
      title="Wayfarer Assistant"
      subtitle="Trips, Stays & Reservations"
      accentClass="bg-teal-700 hover:bg-teal-800"
      suggestions={
        listingId
          ? [
              "Summarize guest reviews for this listing",
              "What is the cancellation policy?",
              "What amenities are included?",
            ]
          : [
              "Find beach hotels in Dubai under $200",
              "What is your baggage & cancellation policy?",
              "Check my reservations",
            ]
      }
      onSendMessage={async (message, history) => {
        const res = await bookingApi.chat({
          message,
          history,
          listing_id: listingId,
        });
        return res.reply;
      }}
    />
  );
}
