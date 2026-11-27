import { useMatch } from "react-router-dom";
import { ChatWidgetShell } from "../../../core/components/ChatWidgetShell";
import { ecommerceApi } from "../api";

export function EcomChatWidget() {
  const productMatch = useMatch("/ecommerce/products/:id");
  const productId = productMatch?.params.id ? Number(productMatch.params.id) : null;

  return (
    <ChatWidgetShell
      title="Verve Assistant"
      subtitle="Shopping, Orders & Support"
      accentClass="bg-neutral-900 hover:bg-neutral-800"
      suggestions={
        productId
          ? [
              "Summarize customer reviews for this product",
              "What are the key specs?",
              "What is your return policy?",
            ]
          : [
              "Recommend wireless headphones under $160",
              "What is your shipping & return policy?",
              "Check my recent orders",
            ]
      }
      onSendMessage={async (message, history) => {
        const res = await ecommerceApi.chat({
          message,
          history,
          product_id: productId,
        });
        return res.reply;
      }}
    />
  );
}
