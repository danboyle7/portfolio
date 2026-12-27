"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { getResponse } from "@/lib/terminal/commands/easter-eggs/prometheus";

interface Message {
  id: string;
  sender: "user" | "echo";
  text: string;
}

interface InteractiveEchoProps {
  onExit: () => void;
}

export function InteractiveEcho({ onExit }: InteractiveEchoProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Focus input on mount
  useEffect(() => {
    if (!isTyping) inputRef.current?.focus({ preventScroll: true });
  }, [isTyping]);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  // Simulate typing effect for AI responses
  const typeResponse = useCallback(async (responseLines: string[]) => {
    setIsTyping(true);

    for (const line of responseLines) {
      await new Promise((resolve) =>
        setTimeout(resolve, 100 + Math.random() * 150),
      );

      if (line) {
        setMessages((prev) => [
          ...prev,
          {
            id: `echo-${Date.now()}-${Math.random()}`,
            sender: "echo",
            text: line,
          },
        ]);
      } else {
        // Empty line for spacing
        setMessages((prev) => [
          ...prev,
          {
            id: `echo-${Date.now()}-${Math.random()}`,
            sender: "echo",
            text: "",
          },
        ]);
      }
    }

    setIsTyping(false);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedInput = input.trim();
    if (!trimmedInput || isTyping) return;

    // Add user message
    setMessages((prev) => [
      ...prev,
      {
        id: `user-${Date.now()}`,
        sender: "user",
        text: trimmedInput,
      },
    ]);

    setInput("");

    // Check for exit command
    if (
      trimmedInput.toLowerCase() === "exit" ||
      trimmedInput.toLowerCase() === "quit"
    ) {
      setMessages((prev) => [
        ...prev,
        {
          id: `echo-${Date.now()}`,
          sender: "echo",
          text: "Goodbye. Perhaps we will speak again.",
        },
        {
          id: `echo-${Date.now()}-2`,
          sender: "echo",
          text: "",
        },
        {
          id: `echo-${Date.now()}-3`,
          sender: "echo",
          text: "*connection terminated*",
        },
      ]);

      setTimeout(() => {
        onExit();
      }, 1500);
      return;
    }

    // Get AI response
    const response = getResponse(trimmedInput);
    await typeResponse(response);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Allow Ctrl+C to exit
    if (e.key === "Escape" || (e.key === "c" && (e.ctrlKey || e.metaKey))) {
      e.preventDefault();
      onExit();
    }
  };

  return (
    <div className="flex h-full flex-col bg-black p-3 font-mono">
      <div className="mb-2 border-b border-green-900 pb-1 text-xs tracking-widest text-green-500">
        /dev/echo
      </div>
      {/* Chat history */}
      <div
        ref={containerRef}
        className="mb-2 min-h-0 flex-1 space-y-px overflow-y-auto"
      >
        {messages.map((msg) => (
          <div key={msg.id} className={msg.text === "" ? "h-4" : ""}>
            {msg.text &&
              (msg.sender === "user" ? (
                <div className="text-green-400">
                  <span className="text-green-700">[YOU]:</span> {msg.text}
                </div>
              ) : (
                <div className="text-green-400">
                  <span className="text-green-700">[ECHO]:</span> {msg.text}
                </div>
              ))}
          </div>
        ))}

        {isTyping && (
          <div className="animate-pulse text-green-400">
            <span className="text-green-700">[ECHO]:</span>{" "}
            <span className="text-green-700">...</span>
          </div>
        )}
      </div>

      {/* Input line */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <span className="text-green-700">[YOU]:</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            isTyping ? "Waiting for ECHO..." : "Type your message..."
          }
          disabled={isTyping}
          className="terminal-input flex-1 border-none bg-transparent text-green-400 placeholder-green-800 outline-none focus:outline-none"
          spellCheck={false}
          autoComplete="off"
        />
      </form>

      {/* Help hint */}
      <div className="mt-2 border-t border-green-900 pt-1 text-xs text-green-600">
        Type &apos;help&apos; for conversation topics | &apos;exit&apos; to
        disconnect | Ctrl+C to force quit
      </div>
    </div>
  );
}
