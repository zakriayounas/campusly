import { MessageCircle, Phone } from "lucide-react";

const whatsappUrl = "https://wa.me/923096009800";

export function WhatsAppButton() {
  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Campusly on WhatsApp"
      title="Chat with us on WhatsApp"
      className="fixed bottom-5 right-5 z-50 grid size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105 hover:bg-[#20bd5a] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-green-300 sm:bottom-7 sm:right-7"
    >
      <span className="relative grid size-9 place-items-center">
        <MessageCircle size={30} strokeWidth={2.2} />
        <Phone className="absolute" size={12} strokeWidth={3} />
      </span>
    </a>
  );
}
