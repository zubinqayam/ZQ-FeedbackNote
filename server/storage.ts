import { type FeedbackNote, type InsertFeedback, type ChatMessage, type InsertChatMessage } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Feedback
  getFeedback(visitorId: string): Promise<FeedbackNote[]>;
  getFeedbackById(id: string): Promise<FeedbackNote | undefined>;
  createFeedback(visitorId: string, feedback: InsertFeedback): Promise<FeedbackNote>;
  updateFeedbackGithub(id: string, issueUrl: string, issueNumber: number): Promise<FeedbackNote | undefined>;

  // Chat
  getChatMessages(visitorId: string): Promise<ChatMessage[]>;
  createChatMessage(visitorId: string, message: InsertChatMessage): Promise<ChatMessage>;
  clearChatMessages(visitorId: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private feedback: Map<string, FeedbackNote>;
  private messages: Map<string, ChatMessage>;

  constructor() {
    this.feedback = new Map();
    this.messages = new Map();
  }

  async getFeedback(visitorId: string): Promise<FeedbackNote[]> {
    return Array.from(this.feedback.values())
      .filter((f) => f.visitorId === visitorId)
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  }

  async getFeedbackById(id: string): Promise<FeedbackNote | undefined> {
    return this.feedback.get(id);
  }

  async createFeedback(visitorId: string, insert: InsertFeedback): Promise<FeedbackNote> {
    const id = randomUUID();
    const note: FeedbackNote = {
      id,
      visitorId,
      targetType: insert.targetType,
      targetId: insert.targetId ?? null,
      severity: insert.severity ?? "medium",
      title: insert.title,
      description: insert.description,
      suggestion: insert.suggestion ?? null,
      status: "open",
      githubIssueUrl: null,
      githubIssueNumber: null,
      createdAt: new Date(),
    };
    this.feedback.set(id, note);
    return note;
  }

  async updateFeedbackGithub(id: string, issueUrl: string, issueNumber: number): Promise<FeedbackNote | undefined> {
    const note = this.feedback.get(id);
    if (!note) return undefined;
    const updated: FeedbackNote = {
      ...note,
      status: "sent_to_github",
      githubIssueUrl: issueUrl,
      githubIssueNumber: issueNumber,
    };
    this.feedback.set(id, updated);
    return updated;
  }

  async getChatMessages(visitorId: string): Promise<ChatMessage[]> {
    return Array.from(this.messages.values())
      .filter((m) => m.visitorId === visitorId)
      .sort((a, b) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0));
  }

  async createChatMessage(visitorId: string, message: InsertChatMessage): Promise<ChatMessage> {
    const id = randomUUID();
    const msg: ChatMessage = {
      id,
      visitorId,
      role: message.role,
      content: message.content,
      createdAt: new Date(),
    };
    this.messages.set(id, msg);
    return msg;
  }

  async clearChatMessages(visitorId: string): Promise<void> {
    for (const [id, msg] of this.messages) {
      if (msg.visitorId === visitorId) {
        this.messages.delete(id);
      }
    }
  }
}

export const storage = new MemStorage();
