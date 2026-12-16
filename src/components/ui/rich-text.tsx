import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import {
  normalizeRichText,
  RICH_TEXT_UNDERLINE_CLASS,
  type RichTextInput,
  type RichTextSpan,
} from "@/lib/rich-text";

type RichTextProps = {
  value: RichTextInput;
  emphasisClassName?: string;
  underlineClassName?: string;
  className?: string;
};

export function RichText({
  value,
  emphasisClassName = "prose-emphasis",
  underlineClassName = RICH_TEXT_UNDERLINE_CLASS,
  className,
}: RichTextProps) {
  const spans = normalizeRichText(value);
  const content: ReactNode[] = [];
  let index = 0;

  while (index < spans.length) {
    const span = spans[index];
    const spanKey = `${index}-${span.text.slice(0, 12)}`;

    if (!span.marks.includes("emphasis")) {
      content.push(
        span.marks.includes("underline") ? (
          <span key={spanKey} className={underlineClassName}>{span.text}</span>
        ) : (
          <Fragment key={spanKey}>{span.text}</Fragment>
        ),
      );
      index += 1;
      continue;
    }

    const run: RichTextSpan[] = [];
    const runStart = index;
    while (index < spans.length) {
      const item = spans[index];
      if (item.marks.includes("emphasis")) {
        run.push(item);
        index += 1;
        continue;
      }
      const joinsEmphasis = item.marks.length === 0
        && item.text.trim() === ""
        && index + 1 < spans.length
        && spans[index + 1].marks.includes("emphasis");
      if (!joinsEmphasis) break;
      run.push(item);
      index += 1;
    }
    const runKey = `em-${runStart}-${run[0]?.text.slice(0, 12) ?? ""}`;
    const hasUnderline = run.some((item) => item.marks.includes("underline"));

    if (run.length === 1) {
      const only = run[0];
      content.push(
        <span
          key={runKey}
          className={cn(emphasisClassName, only.marks.includes("underline") && underlineClassName)}
        >
          {only.text}
        </span>,
      );
    } else if (!hasUnderline) {
      content.push(
        <span key={runKey} className={emphasisClassName}>
          {run.map((item) => item.text).join("")}
        </span>,
      );
    } else {
      content.push(
        <span key={runKey} className={emphasisClassName}>
          {run.map((item, subIndex) => (
            item.marks.includes("underline") ? (
              <span key={`${runKey}-u-${subIndex}`} className={underlineClassName}>{item.text}</span>
            ) : (
              <Fragment key={`${runKey}-t-${subIndex}`}>{item.text}</Fragment>
            )
          ))}
        </span>,
      );
    }
  }

  return className ? <span className={className}>{content}</span> : <>{content}</>;
}
