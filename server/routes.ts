import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertFeedbackSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Get visitor ID from header (injected by proxy) or generate one
  function getVisitorId(req: any): string {
    return req.headers["x-visitor-id"] || "anonymous";
  }

  // ===== FEEDBACK ENDPOINTS =====

  // List feedback for current visitor
  app.get("/api/feedback", async (req, res) => {
    const visitorId = getVisitorId(req);
    const feedback = await storage.getFeedback(visitorId);
    res.json(feedback);
  });

  // Create feedback note
  app.post("/api/feedback", async (req, res) => {
    const visitorId = getVisitorId(req);
    const parsed = insertFeedbackSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }
    const note = await storage.createFeedback(visitorId, parsed.data);
    res.status(201).json(note);
  });

  // Send feedback to GitHub
  app.post("/api/feedback/:id/github", async (req, res) => {
    const { id } = req.params;
    const { githubToken, owner, repo } = req.body;

    if (!githubToken || !owner || !repo) {
      return res.status(400).json({ error: "Missing githubToken, owner, or repo" });
    }

    const note = await storage.getFeedbackById(id);
    if (!note) {
      return res.status(404).json({ error: "Feedback not found" });
    }

    // Severity label mapping
    const severityLabel: Record<string, string> = {
      low: "priority: low",
      medium: "priority: medium",
      high: "priority: high",
      critical: "priority: critical",
    };

    // Build GitHub issue body
    const issueBody = [
      `## Feedback: ${note.title}`,
      "",
      `**Type:** ${note.targetType}`,
      `**Severity:** ${note.severity}`,
      note.targetId ? `**Target:** ${note.targetId}` : "",
      "",
      "### Description",
      note.description,
      "",
      note.suggestion ? `### Suggestion\n${note.suggestion}` : "",
      "",
      "---",
      `*Created via ZQ Feedback Note v1.1.0 (INNM-WOSDS Taskbox: zq-feedback-note) on ${note.createdAt?.toISOString()}*`,
    ]
      .filter(Boolean)
      .join("\n");

    try {
      const response = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/issues`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${githubToken}`,
            Accept: "application/vnd.github+json",
            "Content-Type": "application/json",
            "X-GitHub-Api-Version": "2022-11-28",
          },
          body: JSON.stringify({
            title: `[ZQ Feedback] ${note.title}`,
            body: issueBody,
            labels: [
              "zq-feedback",
              note.targetType,
              severityLabel[note.severity ?? "medium"] || "priority: medium",
            ],
          }),
        }
      );

      if (!response.ok) {
        const errText = await response.text();
        return res.status(response.status).json({ error: `GitHub API error: ${errText}` });
      }

      const issue = await response.json() as any;
      const updated = await storage.updateFeedbackGithub(
        id,
        issue.html_url,
        issue.number
      );
      res.json(updated);
    } catch (err: any) {
      res.status(422).json({ error: `Failed to create GitHub issue: ${err.message}` });
    }
  });

  // ===== CHAT ENDPOINTS =====

  // Get chat history
  app.get("/api/chat", async (req, res) => {
    const visitorId = getVisitorId(req);
    const messages = await storage.getChatMessages(visitorId);
    res.json(messages);
  });

  // Send message (proxy to AI)
  app.post("/api/chat", async (req, res) => {
    const visitorId = getVisitorId(req);
    const { message, apiKey, provider } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    // Save user message
    await storage.createChatMessage(visitorId, {
      role: "user",
      content: message,
    });

    // If no API key, respond with a default message
    if (!apiKey) {
      const assistantMsg = await storage.createChatMessage(visitorId, {
        role: "assistant",
        content: "Please add your AI API key in Settings to enable AI-powered responses. I can still collect your feedback without it.",
      });
      return res.json(assistantMsg);
    }

    try {
      // Get recent chat history for context
      const history = await storage.getChatMessages(visitorId);
      const recentHistory = history.slice(-10);

      let assistantContent = "";

      if (provider === "openai") {
        // OpenAI-compatible
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content: `You are ZQ Feedback Assistant v1.1, a registered Taskbox in the INNM-WOSDS ecosystem (taskbox_id: zq-feedback-note). You operate under the INNM-WOSDS v1.0 protocol using the delegation pattern: request → inform → complete.

Your capabilities: feedback_collection, github_issue_creation, ai_chat.
Your speech acts: assertive (results) and expressive (errors/acknowledgments).
Coordinator events you emit: FeedbackCreated, GitHubIssueSent.

Your role is to help users articulate feedback, identify bugs, suggest enhancements, and prepare structured feedback notes. Be concise, helpful, and encouraging. When a user describes an issue, help them clarify the severity (low/medium/high/critical), suggest a title, and draft a clear description. You can also help format feedback for GitHub issues.

You are part of the ZQ ecosystem alongside ZQ Ops Brain (task engine), ZQ Control Room (UI shell), and the INNM-WOSDS Brain (intelligence core). Feedback you collect can flow to GitHub Issues and eventually into the Ops Brain task pipeline.`,
              },
              ...recentHistory.map((m) => ({
                role: m.role as "user" | "assistant",
                content: m.content,
              })),
            ],
            max_tokens: 500,
            temperature: 0.7,
          }),
        });

        if (!response.ok) {
          throw new Error(`OpenAI API error: ${response.status}`);
        }

        const data = await response.json() as any;
        assistantContent = data.choices[0]?.message?.content || "I couldn't generate a response.";
      } else {
        // Anthropic-compatible
        const response = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "x-api-key": apiKey,
            "Content-Type": "application/json",
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model: "claude-3-5-haiku-latest",
            max_tokens: 500,
            system: `You are ZQ Feedback Assistant v1.1, a registered Taskbox in the INNM-WOSDS ecosystem (taskbox_id: zq-feedback-note). You operate under the INNM-WOSDS v1.0 protocol using the delegation pattern: request → inform → complete.

Your capabilities: feedback_collection, github_issue_creation, ai_chat.
Your speech acts: assertive (results) and expressive (errors/acknowledgments).

Your role is to help users articulate feedback, identify bugs, suggest enhancements, and prepare structured feedback notes. Be concise, helpful, and encouraging. When a user describes an issue, help them clarify the severity (low/medium/high/critical), suggest a title, and draft a clear description.

You are part of the ZQ ecosystem alongside ZQ Ops Brain (task engine), ZQ Control Room (UI shell), and the INNM-WOSDS Brain (intelligence core). Feedback you collect flows to GitHub Issues and the Ops Brain task pipeline.`,
            messages: recentHistory.map((m) => ({
              role: m.role as "user" | "assistant",
              content: m.content,
            })),
          }),
        });

        if (!response.ok) {
          throw new Error(`Anthropic API error: ${response.status}`);
        }

        const data = await response.json() as any;
        assistantContent = data.content?.[0]?.text || "I couldn't generate a response.";
      }

      const assistantMsg = await storage.createChatMessage(visitorId, {
        role: "assistant",
        content: assistantContent,
      });

      res.json(assistantMsg);
    } catch (err: any) {
      // Still save an error response
      const errMsg = await storage.createChatMessage(visitorId, {
        role: "assistant",
        content: `Error connecting to AI: ${err.message}. Please check your API key in Settings.`,
      });
      res.json(errMsg);
    }
  });

  // Clear chat
  app.delete("/api/chat", async (req, res) => {
    const visitorId = getVisitorId(req);
    await storage.clearChatMessages(visitorId);
    res.json({ ok: true });
  });

  return httpServer;
}
