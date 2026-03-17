import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ExternalLink, Github, AlertCircle, ChevronRight } from "lucide-react";
import type { FeedbackNote } from "@shared/schema";
import type { AppSettings } from "./FeedbackWidget";
import { useState } from "react";

interface FeedbackListPanelProps {
  settings: AppSettings;
}

const SEVERITY_COLORS: Record<string, string> = {
  low: "bg-blue-500",
  medium: "bg-yellow-500",
  high: "bg-orange-500",
  critical: "bg-red-500",
};

const TYPE_ICONS: Record<string, string> = {
  bug: "🐛",
  enhancement: "✨",
  feature: "🚀",
  general: "💬",
};

export function FeedbackListPanel({ settings }: FeedbackListPanelProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: feedback = [], isLoading } = useQuery<FeedbackNote[]>({
    queryKey: ["/api/feedback"],
  });

  const githubMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/feedback/${id}/github`, {
        githubToken: settings.githubToken,
        owner: settings.githubOwner,
        repo: settings.githubRepo,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/feedback"] });
    },
  });

  const canSendToGithub =
    settings.githubToken && settings.githubOwner && settings.githubRepo;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (feedback.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-2 px-6">
        <AlertCircle className="w-8 h-8 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">No feedback yet</p>
        <p className="text-xs text-muted-foreground/60 text-center">
          Submit feedback from the New tab to see it here.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto zq-scrollbar">
      {feedback.map((note) => (
        <div key={note.id} className="border-b border-border last:border-b-0">
          {/* Summary row */}
          <button
            onClick={() => setExpandedId(expandedId === note.id ? null : note.id)}
            className="w-full flex items-center gap-2 px-3 py-2.5 text-left hover:bg-muted/50 transition-colors"
            data-testid={`feedback-item-${note.id}`}
          >
            <span className="text-sm">{TYPE_ICONS[note.targetType] || "💬"}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{note.title}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className={`w-1.5 h-1.5 rounded-full ${SEVERITY_COLORS[note.severity ?? "medium"]}`} />
                <span className="text-xs text-muted-foreground capitalize">{note.severity}</span>
                {note.status === "sent_to_github" && (
                  <span className="text-xs text-green-500 flex items-center gap-0.5">
                    <Github className="w-3 h-3" />
                    #{note.githubIssueNumber}
                  </span>
                )}
              </div>
            </div>
            <ChevronRight
              className={`w-4 h-4 text-muted-foreground transition-transform ${
                expandedId === note.id ? "rotate-90" : ""
              }`}
            />
          </button>

          {/* Expanded detail */}
          {expandedId === note.id && (
            <div className="px-3 pb-3 space-y-2 zq-float-in">
              <p className="text-xs text-foreground/80 leading-relaxed">
                {note.description}
              </p>
              {note.suggestion && (
                <div className="bg-muted rounded-lg p-2">
                  <p className="text-xs text-muted-foreground font-medium mb-0.5">Suggestion</p>
                  <p className="text-xs text-foreground/80">{note.suggestion}</p>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                {note.status === "sent_to_github" && note.githubIssueUrl ? (
                  <a
                    href={note.githubIssueUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-primary hover:underline"
                    data-testid={`github-link-${note.id}`}
                  >
                    <ExternalLink className="w-3 h-3" />
                    View on GitHub
                  </a>
                ) : canSendToGithub ? (
                  <button
                    onClick={() => githubMutation.mutate(note.id)}
                    disabled={githubMutation.isPending}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-muted text-xs font-medium text-foreground hover:bg-muted/80 disabled:opacity-40 transition-colors"
                    data-testid={`send-github-${note.id}`}
                  >
                    <Github className="w-3 h-3" />
                    {githubMutation.isPending ? "Sending..." : "Send to GitHub"}
                  </button>
                ) : (
                  <p className="text-xs text-muted-foreground/60">
                    Configure GitHub in Settings to create issues.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
