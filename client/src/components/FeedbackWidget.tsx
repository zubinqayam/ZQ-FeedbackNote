import { useState, useEffect } from "react";
import { MessageCircle, X } from "lucide-react";
import { ChatPanel } from "./ChatPanel";
import { FeedbackPanel } from "./FeedbackPanel";
import { SettingsPanel } from "./SettingsPanel";
import { FeedbackListPanel } from "./FeedbackListPanel";
import { PerplexityAttribution } from "./PerplexityAttribution";

export type WidgetTab = "chat" | "feedback" | "history" | "settings";

export interface AppSettings {
  aiApiKey: string;
  aiProvider: "openai" | "anthropic";
  githubToken: string;
  githubOwner: string;
  githubRepo: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  aiApiKey: "",
  aiProvider: "openai",
  githubToken: "",
  githubOwner: "",
  githubRepo: "",
};

export function FeedbackWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<WidgetTab>("chat");
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isDark, setIsDark] = useState(true);

  // Default to dark mode (ZQ ecosystem preference)
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDark]);

  return (
    <div className="fixed inset-0 pointer-events-none" style={{ zIndex: 99999 }}>
      {/* Demo background to show the widget is floating */}
      <div className="absolute inset-0 pointer-events-auto bg-background flex items-center justify-center">
        <div className="text-center space-y-3 max-w-md px-6">
          <div className="flex items-center justify-center gap-2 mb-4">
            <ZQLogoSVG className="w-10 h-10 text-primary" />
            <h1 className="text-xl font-bold text-foreground tracking-tight">ZQ Feedback Note</h1>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Floating standalone chatbot for the ZQ ecosystem. Click the orange bubble to open the feedback widget.
          </p>
          <div className="mt-6 space-y-1">
            <div className="flex items-center justify-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              <p className="text-xs text-green-500/80 font-mono">
                INNM-WOSDS REGISTERED
              </p>
            </div>
            <p className="text-[10px] text-muted-foreground/50 font-mono">
              taskbox: zq-feedback-note v1.1.0
            </p>
          </div>
          <PerplexityAttribution />
        </div>
      </div>

      {/* The floating panel */}
      {isOpen && (
        <div
          className="pointer-events-auto fixed bottom-20 right-2 left-2 sm:left-auto sm:right-4 sm:w-[380px] h-[min(540px,calc(100dvh-120px))] rounded-2xl border border-border bg-card shadow-2xl flex flex-col overflow-hidden zq-float-in"
          data-testid="feedback-panel"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card">
            <div className="flex items-center gap-2">
              <ZQLogoSVG className="w-5 h-5 text-primary" />
              <span className="text-sm font-semibold text-foreground">ZQ Feedback</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              data-testid="close-panel"
              aria-label="Close widget"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Tab bar */}
          <div className="flex border-b border-border bg-card">
            {(
              [
                { key: "chat" as const, label: "Chat" },
                { key: "feedback" as const, label: "New" },
                { key: "history" as const, label: "History" },
                { key: "settings" as const, label: "Settings" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex-1 px-2 py-2 text-xs font-medium transition-colors relative ${
                  activeTab === tab.key
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                data-testid={`tab-${tab.key}`}
              >
                {tab.label}
                {activeTab === tab.key && (
                  <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-primary rounded-full" />
                )}
              </button>
            ))}
          </div>

          {/* Content area */}
          <div className="flex-1 overflow-hidden">
            {activeTab === "chat" && <ChatPanel settings={settings} />}
            {activeTab === "feedback" && (
              <FeedbackPanel settings={settings} onTabChange={setActiveTab} />
            )}
            {activeTab === "history" && <FeedbackListPanel settings={settings} />}
            {activeTab === "settings" && (
              <SettingsPanel
                settings={settings}
                onSettingsChange={setSettings}
                isDark={isDark}
                onToggleDark={() => setIsDark(!isDark)}
              />
            )}
          </div>
        </div>
      )}

      {/* Floating bubble */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`pointer-events-auto fixed bottom-4 right-4 w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all duration-200 ${
          isOpen
            ? "bg-muted text-muted-foreground hover:bg-muted/80 scale-90"
            : "bg-primary text-primary-foreground hover:brightness-110 scale-100"
        }`}
        data-testid="bubble-button"
        aria-label={isOpen ? "Close feedback widget" : "Open feedback widget"}
      >
        {isOpen ? (
          <X className="w-5 h-5" />
        ) : (
          <MessageCircle className="w-6 h-6" />
        )}
      </button>
    </div>
  );
}

function ZQLogoSVG({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-label="ZQ Feedback Note logo"
    >
      {/* Outer rounded square */}
      <rect x="2" y="2" width="36" height="36" rx="8" stroke="currentColor" strokeWidth="2.5" />
      {/* Z letterform */}
      <path
        d="M11 13h11l-11 14h11"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Q accent circle */}
      <circle cx="29" cy="22" r="5" stroke="currentColor" strokeWidth="2" />
      <path d="M32 25l3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
