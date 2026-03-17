import { useState } from "react";
import { Eye, EyeOff, Key, Github, Moon, Sun } from "lucide-react";
import type { AppSettings } from "./FeedbackWidget";

interface SettingsPanelProps {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
  isDark: boolean;
  onToggleDark: () => void;
}

export function SettingsPanel({
  settings,
  onSettingsChange,
  isDark,
  onToggleDark,
}: SettingsPanelProps) {
  const [showApiKey, setShowApiKey] = useState(false);
  const [showGithubToken, setShowGithubToken] = useState(false);

  const update = (key: keyof AppSettings, value: string) => {
    onSettingsChange({ ...settings, [key]: value });
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto zq-scrollbar p-3 space-y-4">
      {/* AI API Key Keyhole */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Key className="w-3.5 h-3.5 text-primary" />
          <label className="text-xs font-semibold text-foreground">AI API Key</label>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Your key is only used for this session and never stored on disk.
        </p>

        {/* Provider toggle */}
        <div className="flex rounded-lg overflow-hidden border border-border">
          <button
            onClick={() => update("aiProvider", "openai")}
            className={`flex-1 px-3 py-1.5 text-xs font-medium transition-colors ${
              settings.aiProvider === "openai"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
            data-testid="provider-openai"
          >
            OpenAI
          </button>
          <button
            onClick={() => update("aiProvider", "anthropic")}
            className={`flex-1 px-3 py-1.5 text-xs font-medium transition-colors ${
              settings.aiProvider === "anthropic"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
            data-testid="provider-anthropic"
          >
            Anthropic
          </button>
        </div>

        {/* API key input with visibility toggle */}
        <div className="relative">
          <input
            type={showApiKey ? "text" : "password"}
            value={settings.aiApiKey}
            onChange={(e) => update("aiApiKey", e.target.value)}
            placeholder={`Enter your ${settings.aiProvider === "openai" ? "OpenAI" : "Anthropic"} API key`}
            className="w-full bg-muted rounded-lg pl-3 pr-9 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-primary/50 font-mono text-xs"
            data-testid="input-ai-key"
          />
          <button
            onClick={() => setShowApiKey(!showApiKey)}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
            aria-label={showApiKey ? "Hide API key" : "Show API key"}
          >
            {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        </div>
        {settings.aiApiKey && (
          <p className="text-xs text-green-500 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
            Key configured
          </p>
        )}
      </div>

      {/* Divider */}
      <div className="border-t border-border" />

      {/* GitHub Settings */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Github className="w-3.5 h-3.5 text-primary" />
          <label className="text-xs font-semibold text-foreground">GitHub Integration</label>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Create issues directly from feedback notes.
        </p>

        {/* GitHub PAT */}
        <div className="relative">
          <input
            type={showGithubToken ? "text" : "password"}
            value={settings.githubToken}
            onChange={(e) => update("githubToken", e.target.value)}
            placeholder="GitHub Personal Access Token"
            className="w-full bg-muted rounded-lg pl-3 pr-9 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-primary/50 font-mono text-xs"
            data-testid="input-github-token"
          />
          <button
            onClick={() => setShowGithubToken(!showGithubToken)}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
            aria-label={showGithubToken ? "Hide token" : "Show token"}
          >
            {showGithubToken ? (
              <EyeOff className="w-3.5 h-3.5" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Owner / Repo */}
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={settings.githubOwner}
            onChange={(e) => update("githubOwner", e.target.value)}
            placeholder="Owner"
            className="bg-muted rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-primary/50"
            data-testid="input-github-owner"
          />
          <input
            type="text"
            value={settings.githubRepo}
            onChange={(e) => update("githubRepo", e.target.value)}
            placeholder="Repo"
            className="bg-muted rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-primary/50"
            data-testid="input-github-repo"
          />
        </div>
        {settings.githubToken && settings.githubOwner && settings.githubRepo && (
          <p className="text-xs text-green-500 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
            GitHub configured: {settings.githubOwner}/{settings.githubRepo}
          </p>
        )}
      </div>

      {/* Divider */}
      <div className="border-t border-border" />

      {/* Theme toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isDark ? (
            <Moon className="w-3.5 h-3.5 text-primary" />
          ) : (
            <Sun className="w-3.5 h-3.5 text-primary" />
          )}
          <span className="text-xs font-semibold text-foreground">
            {isDark ? "Dark Mode" : "Light Mode"}
          </span>
        </div>
        <button
          onClick={onToggleDark}
          className={`relative w-10 h-5 rounded-full transition-colors ${
            isDark ? "bg-primary" : "bg-muted"
          }`}
          data-testid="toggle-theme"
          aria-label="Toggle theme"
        >
          <span
            className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
              isDark ? "left-5" : "left-0.5"
            }`}
          />
        </button>
      </div>

      {/* INNM-WOSDS badge */}
      <div className="mt-auto pt-4">
        <div className="bg-muted/50 rounded-lg p-2.5 text-center">
          <p className="text-[10px] text-muted-foreground font-mono tracking-wide">
            INNM-WOSDS PROTOCOL
          </p>
          <p className="text-[10px] text-muted-foreground/50 mt-0.5">
            ZQ Feedback Note v1.0
          </p>
        </div>
      </div>
    </div>
  );
}
