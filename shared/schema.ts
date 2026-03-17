import { pgTable, text, varchar, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { sql } from "drizzle-orm";

// Feedback notes table
export const feedbackNotes = pgTable("feedback_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  visitorId: text("visitor_id").notNull(),
  targetType: text("target_type").notNull(), // "feature" | "bug" | "enhancement" | "general"
  targetId: text("target_id"),
  severity: text("severity").notNull().default("medium"), // "low" | "medium" | "high" | "critical"
  title: text("title").notNull(),
  description: text("description").notNull(),
  suggestion: text("suggestion"),
  status: text("status").notNull().default("open"), // "open" | "sent_to_github" | "resolved"
  githubIssueUrl: text("github_issue_url"),
  githubIssueNumber: integer("github_issue_number"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertFeedbackSchema = createInsertSchema(feedbackNotes).omit({
  id: true,
  visitorId: true,
  createdAt: true,
  status: true,
  githubIssueUrl: true,
  githubIssueNumber: true,
});

export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;
export type FeedbackNote = typeof feedbackNotes.$inferSelect;

// Chat messages table
export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  visitorId: text("visitor_id").notNull(),
  role: text("role").notNull(), // "user" | "assistant"
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  visitorId: true,
  createdAt: true,
});

export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;
