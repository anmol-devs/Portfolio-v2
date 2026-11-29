import { z } from "zod";

export const contactSubmissionSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(100),
  email: z.string().trim().email("Enter a valid email address.").max(254),
  subject: z.string().trim().max(160).optional().default(""),
  message: z.string().trim().min(20, "Write at least 20 characters.").max(5000),
  website: z.string().max(200).optional().default(""),
  submissionId: z.string().uuid("Invalid submission identifier."),
});

export type ContactSubmissionInput = z.infer<typeof contactSubmissionSchema>;

export function shouldSilentlyAcceptHoneypot(value: string | undefined) {
  return Boolean(value?.trim());
}

export const contactReplySchema = z.object({
  messageId: z.string().min(1),
  reply: z.string().trim().min(20, "Write at least 20 characters.").max(5000),
});
