import React, { useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { useToast } from "../../../core/components/Toast";

export function AboutPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const { showToast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setName("");
    setEmail("");
    setMessage("");
    showToast("Message received. Our Seattle support team will reply within 24 hours.");
  };

  return (
    <div className="min-h-[calc(100vh-112px)] bg-[#FAF9F6] py-10">
      <div className="mx-auto max-w-5xl px-4">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="rounded-2xl border border-neutral-200 bg-white p-8 md:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">
              Our Story
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
              About Verve Goods
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-neutral-600">
              Founded in Seattle, Verve Goods curates durable everyday essentials across
              electronics, technical apparel, home kitchen, fitness, and workspace gear. Every
              product is listed with transparent technical specifications, verified customer
              reviews, and a 30-day return guarantee.
            </p>

            <div className="mt-6 space-y-3 border-t border-neutral-100 pt-6 text-sm text-neutral-700">
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-neutral-400" />
                <span>410 Terry Ave N, Suite 300, Seattle, WA 98109</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-neutral-400" />
                <span>support@vervegoods.local</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-neutral-400" />
                <span>Mon–Fri, 8:00 AM – 6:00 PM PST</span>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4 md:col-span-5"
          >
            <h2 className="text-base font-semibold text-neutral-900">Contact Support</h2>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name"
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            />
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can we help with your order?"
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            />
            <button
              type="submit"
              className="w-full rounded-full bg-neutral-900 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
            >
              Send Message
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
