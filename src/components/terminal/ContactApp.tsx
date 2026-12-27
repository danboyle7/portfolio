"use client";

import { AppHeader } from "./TerminalHeader";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { getContentData } from "@/lib/terminal/file-system";

interface ContactAppProps {
  onClose: () => void;
}

interface ContactInfo {
  email?: string;
  phone?: string;
  github?: string;
  gitlab?: string;
  linkedin?: string;
  website?: string;
  locations?: string[];
  availability?: string;
}

function MessagePopup({
  onClose,
  email,
}: {
  onClose: () => void;
  email?: string;
}) {
  const [messageForm, setMessageForm] = useState({
    name: "",
    email: "",
    message: "",
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const popup = popupRef.current;
    const target = popup?.querySelector("input") ?? popup;
    target?.focus({ preventScroll: true });
  }, [sent]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.ctrlKey && e.key === "Enter") {
        e.preventDefault();
        popupRef.current?.querySelector("form")?.requestSubmit();
      }
    },
    [onClose],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      sending ||
      !messageForm.name ||
      !messageForm.email ||
      !messageForm.message
    )
      return;

    setSending(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setSending(false);
    setSent(true);
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-4">
      <div
        ref={popupRef}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className="terminal-text pointer-events-auto w-full max-w-sm border-2 border-green-500 bg-black font-mono outline-none"
      >
        {/* Popup title bar */}
        <div className="flex items-center justify-between border-b border-green-600 bg-green-900/60 px-3 py-1.5">
          <span className="font-bold text-green-400">SEND MESSAGE</span>
          <span className="text-green-700">[esc]</span>
        </div>

        <div className="p-3">
          {sent ? (
            <div className="py-4 text-center text-green-400">
              <div className="mb-1 text-green-400">[OK]</div>
              <div>Demo complete. No message sent.</div>
              <div className="mt-1 text-green-700">
                Use the email shortcut to get in touch.
              </div>
              <div className="mt-3 text-green-700">[esc] close</div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-2">
              <div className="text-green-700">
                To: {email ?? "contact@example.com"}
              </div>
              <div>
                <input
                  type="text"
                  value={messageForm.name}
                  onChange={(e) =>
                    setMessageForm((f) => ({ ...f, name: e.target.value }))
                  }
                  className="w-full border border-green-900 bg-black px-2 py-1 text-green-300 focus:border-green-600 focus:outline-none"
                  placeholder="Your name"
                />
              </div>
              <div>
                <input
                  type="email"
                  value={messageForm.email}
                  onChange={(e) =>
                    setMessageForm((f) => ({ ...f, email: e.target.value }))
                  }
                  className="w-full border border-green-900 bg-black px-2 py-1 text-green-300 focus:border-green-600 focus:outline-none"
                  placeholder="your@email.com"
                />
              </div>
              <div>
                <textarea
                  value={messageForm.message}
                  onChange={(e) =>
                    setMessageForm((f) => ({ ...f, message: e.target.value }))
                  }
                  rows={4}
                  className="w-full resize-none border border-green-900 bg-black px-2 py-1 text-green-300 focus:border-green-600 focus:outline-none"
                  placeholder="Your message..."
                />
              </div>
              <div className="text-green-700">
                {sending
                  ? "Simulating send..."
                  : "[ctrl+enter] demo send · [esc] cancel"}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function ContactApp({ onClose }: ContactAppProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [contact, setContact] = useState<ContactInfo | null>(null);
  const [showMessagePopup, setShowMessagePopup] = useState(false);

  useEffect(() => {
    // Use requestAnimationFrame to batch state update and avoid React Compiler warning
    const frame = requestAnimationFrame(() => {
      const data = getContentData("contact") as ContactInfo;
      setContact(data);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!showMessagePopup) containerRef.current?.focus({ preventScroll: true });
  }, [showMessagePopup]);

  const contactLinks = [
    {
      key: "email",
      label: "Email",
      value: contact?.email,
      href: contact?.email ? `mailto:${contact.email}` : undefined,
    },
    {
      key: "phone",
      label: "Phone",
      value: contact?.phone,
      href: contact?.phone
        ? `tel:${contact.phone.replace(/[^0-9+]/g, "")}`
        : undefined,
    },
    {
      key: "github",
      label: "GitHub",
      value: contact?.github,
      href: contact?.github ? `https://${contact.github}` : undefined,
    },
    {
      key: "linkedin",
      label: "LinkedIn",
      value: contact?.linkedin,
      href: contact?.linkedin ? `https://${contact.linkedin}` : undefined,
    },
    {
      key: "website",
      label: "Website",
      value: contact?.website,
      href: contact?.website ? `https://${contact.website}` : undefined,
    },
  ].filter((link) => link.value);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (showMessagePopup) return;
    if (e.key === "q" || e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
    if (e.key === "m" || e.key === "M") {
      e.preventDefault();
      setShowMessagePopup(true);
    }
    const linkIndex = Number.parseInt(e.key, 10) - 1;
    const link = contactLinks[linkIndex];
    if (link?.href) {
      e.preventDefault();
      window.open(link.href, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="absolute inset-0 z-50 bg-black">
      <div
        ref={containerRef}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className="terminal-text relative flex h-full flex-col bg-black font-mono outline-none"
      >
        <AppHeader title="CONTACT" onExit={onClose}>
          <span className="text-green-700">[M] message</span>
        </AppHeader>

        {/* Content */}
        <div className="flex flex-1 flex-col justify-center overflow-auto p-2 sm:p-3">
          <div className="mx-auto w-full max-w-lg space-y-2">
            {/* Status */}
            {contact?.availability && (
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 animate-pulse bg-green-500" />
                <span className="text-green-400">{contact.availability}</span>
              </div>
            )}

            {contact?.locations && contact.locations.length > 0 && (
              <div className="text-green-600">
                Location:{" "}
                <span className="text-green-500">
                  {contact.locations.join(" | ")}
                </span>
              </div>
            )}

            {/* Contact links */}
            <div className="border border-green-800 p-2">
              <div className="mb-2 border-b border-green-900 pb-1 text-green-500">
                ├─ contact information
              </div>
              <div className="space-y-2">
                {contactLinks.map((link, index) => (
                  <div
                    key={link.key}
                    className="flex items-center gap-3 text-green-600"
                  >
                    <span className="w-20 text-green-700">
                      [{index + 1}] {link.label}:
                    </span>
                    <span className="text-green-500">{link.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Hint text */}
            <div className="text-center text-green-600">
              Press a number to open a contact link or [m] to try the message
              demo.
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 gap-4 border-t border-green-800 px-3 py-1.5 text-green-600">
          <span>
            <span className="text-green-700">[m]</span> message
          </span>
          <span>
            <span className="text-green-700">[q]</span> exit
          </span>
        </div>

        {/* Message popup overlay */}
        {showMessagePopup && (
          <MessagePopup
            onClose={() => setShowMessagePopup(false)}
            email={contact?.email}
          />
        )}
      </div>
    </div>
  );
}
