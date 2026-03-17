import { useState } from "react";
import { Send, CheckCircle } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { AppSettings, WidgetTab } from "./FeedbackWidget";

interface FeedbackPanelProps {
  settings: AppSettings;
  onTabChange: (tab: WidgetTab) => void;
}

const TARGET_TYPES = [
  { value: "bug", label: "Bug" },
  { value: "enhancement", label: "Enhancement" },
  { value: "feature", label: "Feature" },
  { value: "general", label: "General" },
];

const SEVERITIES = [
  { value: "low", label: "Low", color: "bg-blue-500" },
  { value: "medium", label: "Medium", color: "bg-yellow-500" },
  { value: "high", label: "High", color: "bg-orange-500" },
  { value: "critical", label: "Critical", color: "bg-red-500" },
];

export function FeedbackPanel({ settings, onTabChange }: FeedbackPanelProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const [targetType, setTargetType] = useState("general");
  const [severity, setSeverity] = useState("medium");
  const [targetId, setTargetId] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/feedback", {
        title,
        description,
        suggestion: suggestion || undefined,
        targetType,
        severity,
        targetId: targetId || undefined,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/feedback"] });
      setSubmitted(true);
      setTimeout(() => {
        setTitle("");
        setDescription("");
        setSuggestion("");
        setTargetType("general");
        setSeverity("medium");
        setTargetId("");
        setSubmitted(false);
      }, 2000);
    },
  });

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 px-6">
        <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center">
          <CheckCircle className="w-6 h-6 text-green-500" />
        </div>
        <p className="text-sm font-medium text-foreground">Feedback submitted</p>
        <p className="text-xs text-muted-foreground text-center">
          View it in History to send it to GitHub.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto zq-scrollbar p-3 space-y-3">
      {/* Type selector */}
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Type</label>
        <div className="flex gap-1.5">
          {TARGET_TYPES.map((t) => (
            <button
              key={t.value}
              onClick={() => setTargetType(t.value)}
              className={`flex-1 px-2 py-1.5 rounded-md text-xs font-medium transition-colors ${
                targetType === t.value
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
              data-testid={`type-${t.value}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Severity */}
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Severity</label>
        <div className="flex gap-1.5">
          {SEVERITIES.map((s) => (
            <button
              key={s.value}
              onClick={() => setSeverity(s.value)}
              className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium transition-colors ${
                severity === s.value
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
              data-testid={`severity-${s.value}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${s.color}`} />
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Target ID (optional) */}
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
          Target (optional)
        </label>
        <input
          type="text"
          value={targetId}
          onChange={(e) => setTargetId(e.target.value)}
          placeholder="e.g. LoginPage, API.auth"
          className="w-full bg-muted rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-primary/50"
          data-testid="input-target"
        />
      </div>

      {/* Title */}
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Brief summary of the feedback"
          className="w-full bg-muted rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-primary/50"
          data-testid="input-title"
        />
      </div>

      {/* Description */}
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
          Description
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Detailed description of the issue, feature, or suggestion..."
          rows={3}
          className="w-full bg-muted rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-primary/50 resize-none"
          data-testid="input-description"
        />
      </div>

      {/* Suggestion */}
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
          Suggestion (optional)
        </label>
        <textarea
          value={suggestion}
          onChange={(e) => setSuggestion(e.target.value)}
          placeholder="Your proposed solution or improvement..."
          rows={2}
          className="w-full bg-muted rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-primary/50 resize-none"
          data-testid="input-suggestion"
        />
      </div>

      {/* Submit */}
      <button
        onClick={() => createMutation.mutate()}
        disabled={!title.trim() || !description.trim() || createMutation.isPending}
        className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-lg px-4 py-2.5 text-sm font-medium hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        data-testid="submit-feedback"
      >
        <Send className="w-3.5 h-3.5" />
        {createMutation.isPending ? "Submitting..." : "Submit Feedback"}
      </button>
    </div>
  );
}
