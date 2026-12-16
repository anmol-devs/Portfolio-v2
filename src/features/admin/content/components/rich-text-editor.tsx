"use client";

import { Eraser, Highlighter, Underline } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  clearRichTextMarks,
  normalizeRichText,
  replaceRichTextRange,
  richTextToPlain,
  toggleRichTextMark,
  type RichText,
  type RichTextInput,
  type RichTextMark,
  type RichTextSpan,
} from "@/lib/rich-text";
import { cn } from "@/lib/cn";

type SelectionOffsets = { start: number; end: number };

function renderRichTextElement(root: HTMLElement, spans: readonly RichTextSpan[]) {
  root.replaceChildren();
  const fragment = document.createDocumentFragment();
  for (const span of spans) {
    if (span.marks.length === 0) {
      fragment.append(document.createTextNode(span.text));
      continue;
    }
    const element = document.createElement("span");
    element.dataset.richMarks = span.marks.join(" ");
    if (span.marks.includes("emphasis")) element.className = "text-ink";
    if (span.marks.includes("underline")) {
      element.classList.add("underline", "decoration-white/45", "decoration-dashed", "decoration-1", "underline-offset-4");
    }
    element.textContent = span.text;
    fragment.append(element);
  }
  root.append(fragment);
}

function safeMarks(value: string | null): RichTextMark[] {
  if (!value) return [];
  const tokens = new Set(value.split(/\s+/));
  return (["emphasis", "underline"] as const).filter((mark) => tokens.has(mark));
}

function serializeRichTextElement(root: HTMLElement): RichText {
  const raw: RichTextSpan[] = [];

  const append = (text: string, marks: readonly RichTextMark[]) => {
    const normalized = text.replace(/\u00A0/g, " ").replace(/\r?\n/g, " ");
    if (!normalized) return;
    raw.push({ text: normalized, marks: [...marks] });
  };

  const walk = (node: Node, inheritedMarks: readonly RichTextMark[]) => {
    if (node.nodeType === Node.TEXT_NODE) {
      append(node.textContent ?? "", inheritedMarks);
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    if (node.tagName === "BR") {
      append(" ", inheritedMarks);
      return;
    }
    const ownMarks = safeMarks(node.getAttribute("data-rich-marks"));
    const merged = (["emphasis", "underline"] as const).filter(
      (mark) => inheritedMarks.includes(mark) || ownMarks.includes(mark),
    );
    const isBlock = ["DIV", "P", "LI"].includes(node.tagName);
    if (isBlock && raw.length > 0) append(" ", merged);
    for (const child of node.childNodes) walk(child, merged);
    if (isBlock) append(" ", merged);
  };

  for (const child of root.childNodes) walk(child, []);
  return normalizeRichText(raw, { collapseWhitespace: false });
}

function getSelectionOffsets(root: HTMLElement): SelectionOffsets | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || !selection.anchorNode || !selection.focusNode) return null;
  if (!root.contains(selection.anchorNode) || !root.contains(selection.focusNode)) return null;
  const range = selection.getRangeAt(0);
  if (!root.contains(range.commonAncestorContainer)) return null;
  const startRange = document.createRange();
  startRange.selectNodeContents(root);
  startRange.setEnd(range.startContainer, range.startOffset);
  const endRange = document.createRange();
  endRange.selectNodeContents(root);
  endRange.setEnd(range.endContainer, range.endOffset);
  const start = startRange.toString().length;
  const end = endRange.toString().length;
  return { start: Math.min(start, end), end: Math.max(start, end) };
}

function setSelectionOffsets(root: HTMLElement, start: number, end: number) {
  const selection = window.getSelection();
  if (!selection) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let cursor = 0;
  let startNode: Text | null = null;
  let endNode: Text | null = null;
  let startOffset = 0;
  let endOffset = 0;
  let node = walker.nextNode() as Text | null;
  while (node) {
    const length = node.textContent?.length ?? 0;
    if (!startNode && start <= cursor + length) {
      startNode = node;
      startOffset = Math.max(0, start - cursor);
    }
    if (!endNode && end <= cursor + length) {
      endNode = node;
      endOffset = Math.max(0, end - cursor);
    }
    cursor += length;
    node = walker.nextNode() as Text | null;
  }
  const range = document.createRange();
  if (startNode && endNode) {
    range.setStart(startNode, Math.min(startOffset, startNode.textContent?.length ?? 0));
    range.setEnd(endNode, Math.min(endOffset, endNode.textContent?.length ?? 0));
  } else {
    range.selectNodeContents(root);
    range.collapse(false);
  }
  selection.removeAllRanges();
  selection.addRange(range);
}

function marksInSelection(value: RichText, selection: SelectionOffsets | null): RichTextMark[] {
  if (!selection || selection.start === selection.end) return [];
  let cursor = 0;
  let allEmphasis = true;
  let allUnderline = true;
  let hasText = false;
  for (const span of value) {
    const start = cursor;
    const end = cursor + span.text.length;
    cursor = end;
    if (end <= selection.start || start >= selection.end) continue;
    hasText = true;
    if (!span.marks.includes("emphasis")) allEmphasis = false;
    if (!span.marks.includes("underline")) allUnderline = false;
  }
  if (!hasText) return [];
  const marks: RichTextMark[] = [];
  if (allEmphasis) marks.push("emphasis");
  if (allUnderline) marks.push("underline");
  return marks;
}

export function RichTextEditor({
  id,
  name,
  label,
  defaultValue,
  hint,
  placeholder = "Start writing…",
  required = false,
  maxLength,
  onChange,
}: {
  id: string;
  name: string;
  label: string;
  defaultValue: RichTextInput;
  hint?: string;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
  onChange?: (value: RichText) => void;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [initialValue] = useState<RichText>(() => normalizeRichText(defaultValue, { collapseWhitespace: false }));
  const [value, setValue] = useState<RichText>(initialValue);
  const valueRef = useRef<RichText>(value);
  const [activeMarks, setActiveMarks] = useState<RichTextMark[]>([]);
  const [hasSelection, setHasSelection] = useState(false);

  const notify = useCallback((next: RichText) => {
    valueRef.current = next;
    setValue(next);
    onChange?.(next);
  }, [onChange]);

  useLayoutEffect(() => {
    if (editorRef.current) renderRichTextElement(editorRef.current, valueRef.current);
  }, []);

  useEffect(() => {
    const sync = () => {
      const root = editorRef.current;
      if (!root) return;
      const selection = getSelectionOffsets(root);
      setHasSelection(Boolean(selection && selection.start !== selection.end));
      setActiveMarks(marksInSelection(valueRef.current, selection));
    };
    document.addEventListener("selectionchange", sync);
    return () => document.removeEventListener("selectionchange", sync);
  }, []);

  const reapply = (next: RichText, selection: SelectionOffsets, notifyParent = true) => {
    const root = editorRef.current;
    if (!root) return;
    renderRichTextElement(root, next);
    setSelectionOffsets(root, selection.start, selection.end);
    valueRef.current = next;
    setValue(next);
    if (notifyParent) onChange?.(next);
    setActiveMarks(marksInSelection(next, selection));
    setHasSelection(selection.start !== selection.end);
    root.focus();
  };

  const applySelection = (transform: (current: RichText, selection: SelectionOffsets) => RichText) => {
    const root = editorRef.current;
    if (!root) return;
    const selection = getSelectionOffsets(root);
    if (!selection || selection.start === selection.end) return;
    const current = valueRef.current;
    const next = transform(current, selection);
    reapply(next, selection);
  };

  const toggleMark = (mark: RichTextMark) => {
    applySelection((current, selection) => toggleRichTextMark(current, selection.start, selection.end, mark));
  };

  const clearMarks = () => {
    applySelection((current, selection) => clearRichTextMarks(current, selection.start, selection.end));
  };

  const plainText = richTextToPlain(value);
  const hintId = hint ? `${id}-hint` : undefined;
  const countId = maxLength ? `${id}-count` : undefined;
  const describedBy = [hintId, countId].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-ink">{label}</label>
        {maxLength ? (
          <span id={countId} className={cn("font-mono text-[0.6rem] tracking-[0.08em] text-ink-muted", plainText.length > maxLength && "text-red-300")}>
            {plainText.length}/{maxLength}
          </span>
        ) : null}
      </div>
      <div className="mt-2 rounded-xl border border-line bg-canvas transition-colors focus-within:border-white/25">
        <div role="toolbar" aria-label={`${label} formatting`} className="flex flex-wrap items-center gap-1 border-b border-line/70 px-2 py-1.5">
          <button
            type="button"
            aria-label="Highlight selection"
            aria-pressed={activeMarks.includes("emphasis")}
            title="Highlight (Ctrl/Cmd+B)"
            disabled={!hasSelection}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => toggleMark("emphasis")}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium transition-colors disabled:opacity-35",
              activeMarks.includes("emphasis") ? "bg-paper text-paper-ink" : "text-ink-muted hover:bg-surface hover:text-ink",
            )}
          >
            <Highlighter aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
            Highlight
          </button>
          <button
            type="button"
            aria-label="Dashed underline selection"
            aria-pressed={activeMarks.includes("underline")}
            title="Dashed underline (Ctrl/Cmd+U)"
            disabled={!hasSelection}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => toggleMark("underline")}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium transition-colors disabled:opacity-35",
              activeMarks.includes("underline") ? "bg-paper text-paper-ink" : "text-ink-muted hover:bg-surface hover:text-ink",
            )}
          >
            <Underline aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
            Dashed underline
          </button>
          <button
            type="button"
            aria-label="Clear formatting from selection"
            title="Clear formatting"
            disabled={!hasSelection}
            onMouseDown={(event) => event.preventDefault()}
            onClick={clearMarks}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium text-ink-muted transition-colors hover:bg-surface hover:text-ink disabled:opacity-35"
          >
            <Eraser aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
            Clear
          </button>
        </div>
        <div
          ref={editorRef}
          id={id}
          role="textbox"
          aria-multiline="false"
          aria-required={required}
          aria-describedby={describedBy}
          aria-label={label}
          contentEditable
          suppressContentEditableWarning
          data-placeholder={placeholder}
          onInput={(event) => {
            const next = serializeRichTextElement(event.currentTarget);
            notify(next);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              return;
            }
            if ((event.metaKey || event.ctrlKey) && !event.altKey) {
              const key = event.key.toLowerCase();
              if (key === "b" || key === "u") {
                event.preventDefault();
                toggleMark(key === "b" ? "emphasis" : "underline");
              }
            }
          }}
          onPaste={(event) => {
            event.preventDefault();
            const root = editorRef.current;
            if (!root) return;
            const selection = getSelectionOffsets(root);
            if (!selection) return;
            const text = event.clipboardData.getData("text/plain").replace(/\s+/g, " ");
            const next = replaceRichTextRange(valueRef.current, selection.start, selection.end, text);
            reapply(next, { start: selection.start + text.length, end: selection.start + text.length });
          }}
          onDrop={(event) => event.preventDefault()}
          className="rich-text-editor min-h-28 whitespace-pre-wrap px-4 py-3 text-base leading-7 text-ink-muted outline-none"
        />
      </div>
      <input type="hidden" name={name} value={JSON.stringify(value)} readOnly />
      {hint ? <span id={hintId} className="mt-2 block text-xs leading-5 text-ink-muted">{hint}</span> : null}
    </div>
  );
}
