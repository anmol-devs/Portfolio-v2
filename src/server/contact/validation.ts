import { z } from "zod";
import { isBookableDateString, isBookingTimeSlot } from "@/lib/contact-booking";

const contactBaseSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(100),
  email: z.string().trim().email("Enter a valid email address.").max(254),
  website: z.string().max(200).optional().default(""),
  submissionId: z.string().uuid("Invalid submission identifier."),
});

const directContactSubmissionSchema = contactBaseSchema.extend({
  type: z.literal("direct_contact"),
  subject: z.string().trim().max(160).optional().default(""),
  message: z.string().trim().min(20, "Write at least 20 characters.").max(5000),
});

const bookCallSubmissionSchema = contactBaseSchema
  .extend({
    type: z.literal("book_call"),
    subject: z.string().trim().max(160).optional().default(""),
    message: z.string().trim().max(5000).optional().default(""),
    preferredDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid booking date."),
    preferredTime: z.string().trim().refine(isBookingTimeSlot, "Choose an available call time."),
  })
  .superRefine((value, context) => {
    if (!isBookableDateString(value.preferredDate)) {
      context.addIssue({
        code: "custom",
        path: ["preferredDate"],
        message: "Choose an available weekday within the next 39 days.",
      });
    }
  });

export const contactSubmissionSchema = z.preprocess(
  (value) => {
    if (value && typeof value === "object" && !("type" in value)) {
      return { ...value, type: "direct_contact" };
    }
    return value;
  },
  z.discriminatedUnion("type", [directContactSubmissionSchema, bookCallSubmissionSchema]),
);

export type ContactSubmissionInput = z.infer<typeof contactSubmissionSchema>;

export function shouldSilentlyAcceptHoneypot(value: string | undefined) {
  return Boolean(value?.trim());
}

export const contactReplySchema = z.object({
  messageId: z.string().regex(/^[a-f0-9]{24}$/i, "Message not found."),
  reply: z.string().trim().min(20, "Write at least 20 characters.").max(5000),
});
