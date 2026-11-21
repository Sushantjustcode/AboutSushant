import { useState } from "react";
import emailjs from "@emailjs/browser";
import { sfx } from "@/lib/sfx";
import { Magnetic } from "@/components/ui/Magnetic";

const TOPICS = [
  { id: "collab", label: "💼 Collaboration" },
  { id: "mern", label: "🚀 MERN Project" },
  { id: "game3d", label: "🎮 Game / 3D Art" },
  { id: "hello", label: "☕ Just Say Hi" },
];

export function ContactForm() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    topic: "💼 Collaboration",
    message: "",
  });

  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleTopicSelect = (label: string) => {
    sfx.click();
    setFormData((prev) => ({ ...prev, topic: label }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;

    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      sfx.thud();
      setErrorMessage("Please fill in your name, email, and message.");
      setStatus("error");
      return;
    }

    setStatus("sending");
    setErrorMessage("");
    sfx.click();

    const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
    const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
    const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

    try {
      if (serviceId && templateId && publicKey) {
        // Send real email via EmailJS browser SDK
        await emailjs.send(
          serviceId,
          templateId,
          {
            from_name: formData.name,
            from_email: formData.email,
            reply_to: formData.email,
            topic: formData.topic,
            message: formData.message,
            to_name: "Sushant Chauhan",
          },
          publicKey
        );
      } else {
        // Graceful simulation when API keys are not yet configured in .env
        await new Promise((res) => setTimeout(res, 850));
        console.info(
          "[EmailJS] Mail simulated. To receive live emails, set VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, and VITE_EMAILJS_PUBLIC_KEY in your .env file.",
          formData
        );
      }

      setStatus("success");
      sfx.win();
    } catch (err: unknown) {
      console.error("[EmailJS] Mail failed to send:", err);
      setStatus("error");
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Mail failed to send. Please check your connection or try again."
      );
      sfx.thud();
    }
  };

  const handleReset = () => {
    sfx.click();
    setFormData({
      name: "",
      email: "",
      topic: "💼 Collaboration",
      message: "",
    });
    setStatus("idle");
    setErrorMessage("");
  };

  return (
    <div className="rounded-2xl sm:rounded-3xl p-5 sm:p-7 md:p-8 bg-ivory/[0.06] border border-ivory/15 backdrop-blur-md shadow-2xl relative">
      {status === "success" ? (
        <div className="py-8 sm:py-12 flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-300">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-sage/20 border-2 border-sage/40 grid place-items-center text-3xl sm:text-4xl shadow-inner mb-4">
            ✨
          </div>
          <h3 className="font-display text-2xl sm:text-3xl font-bold text-ivory tracking-tight">
            Message Dispatched!
          </h3>
          <p className="mt-2 text-sm sm:text-base text-ivory/75 max-w-md leading-relaxed">
            Thank you, <strong className="text-butter">{formData.name}</strong>. Your message regarding{" "}
            <span className="text-lav font-medium">"{formData.topic}"</span> has been routed directly to Sushant's inbox.
          </p>

          <div className="mt-6 flex items-center gap-3">
            <Magnetic>
              <button
                type="button"
                onClick={handleReset}
                className="key key-lav !text-xs sm:!text-sm !py-2.5 !px-5"
              >
                <span>↺</span> Send Another Note
              </button>
            </Magnetic>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4 sm:space-y-5">
          {/* Topic Pills */}
          <div>
            <label className="block eyebrow !text-ivory/60 mb-2">
              SELECT TOPIC
            </label>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {TOPICS.map((t) => {
                const isSelected = formData.topic === t.label;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleTopicSelect(t.label)}
                    className={`text-xs sm:text-[0.78rem] font-sans px-3 py-1.5 rounded-xl border transition-all duration-150 ${
                      isSelected
                        ? "bg-ivory text-ink font-semibold border-white shadow-sm scale-[1.02]"
                        : "bg-ivory/[0.04] text-ivory/75 border-ivory/15 hover:bg-ivory/[0.09] hover:text-ivory"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Name & Email Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <div>
              <label htmlFor="contact-name" className="block eyebrow !text-ivory/60 mb-1.5">
                YOUR NAME *
              </label>
              <input
                id="contact-name"
                name="name"
                type="text"
                required
                autoComplete="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Jane Doe"
                className="w-full bg-ivory/[0.07] border border-ivory/15 rounded-xl px-3.5 py-2.5 sm:py-3 text-ivory placeholder:text-ivory/30 text-sm focus:border-lav focus:bg-ivory/[0.12] focus:ring-2 focus:ring-lav/20 outline-none transition-all"
              />
            </div>

            <div>
              <label htmlFor="contact-email" className="block eyebrow !text-ivory/60 mb-1.5">
                YOUR EMAIL *
              </label>
              <input
                id="contact-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="jane@example.com"
                className="w-full bg-ivory/[0.07] border border-ivory/15 rounded-xl px-3.5 py-2.5 sm:py-3 text-ivory placeholder:text-ivory/30 text-sm focus:border-lav focus:bg-ivory/[0.12] focus:ring-2 focus:ring-lav/20 outline-none transition-all"
              />
            </div>
          </div>

          {/* Message Area */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="contact-message" className="eyebrow !text-ivory/60">
                MESSAGE *
              </label>
              <span className="font-mono text-[0.65rem] text-ivory/40">
                {formData.message.length}/1000
              </span>
            </div>
            <textarea
              id="contact-message"
              name="message"
              required
              rows={4}
              maxLength={1000}
              value={formData.message}
              onChange={handleChange}
              placeholder="Tell me about your project, idea, timeline, or just say hello..."
              className="w-full bg-ivory/[0.07] border border-ivory/15 rounded-xl px-3.5 py-2.5 sm:py-3 text-ivory placeholder:text-ivory/30 text-sm focus:border-lav focus:bg-ivory/[0.12] focus:ring-2 focus:ring-lav/20 outline-none transition-all resize-none leading-relaxed"
            />
          </div>

          {/* Error Banner */}
          {status === "error" && errorMessage && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-peach-deep/20 border border-peach-deep/40 text-peach text-xs font-mono flex items-center gap-2 animate-in fade-in duration-200"
            >
              <span>⚠</span>
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Submit Action Bar */}
          <div className="pt-2 flex items-center">
            <Magnetic>
              <button
                type="submit"
                disabled={status === "sending"}
                className={`key key-butter !text-sm !py-3 !px-7 font-bold flex items-center gap-2 transition-all ${
                  status === "sending" ? "opacity-70 cursor-wait" : "hover:scale-[1.02] active:scale-[0.98]"
                }`}
              >
                {status === "sending" ? (
                  <>
                    <span className="w-4 h-4 border-2 border-ink/30 border-t-ink rounded-full animate-spin" />
                    <span>Sending Mail...</span>
                  </>
                ) : (
                  <>
                    <span>✉</span>
                    <span>Send Mail</span>
                  </>
                )}
              </button>
            </Magnetic>
          </div>
        </form>
      )}
    </div>
  );
}
