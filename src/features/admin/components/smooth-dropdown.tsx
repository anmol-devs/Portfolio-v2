"use client";

import { ChevronDown } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";

export type SmoothSelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

const TRIGGER_HEIGHT = 48;
const MENU_MAX_HEIGHT = 304;
const MENU_SPRING = { type: "spring", damping: 34, stiffness: 380, mass: 0.8 } as const;
const INDICATOR_SPRING = { type: "spring", damping: 30, stiffness: 520, mass: 0.8 } as const;
const ITEM_EASE = [0.23, 1, 0.32, 1] as const;

function nextEnabledIndex(options: readonly SmoothSelectOption[], start: number, direction: 1 | -1) {
  if (options.length === 0) return -1;
  for (let step = 1; step <= options.length; step += 1) {
    const index = (start + direction * step + options.length) % options.length;
    if (!options[index]?.disabled) return index;
  }
  return start;
}

function firstEnabledIndex(options: readonly SmoothSelectOption[]) {
  return options.findIndex((option) => !option.disabled);
}

function lastEnabledIndex(options: readonly SmoothSelectOption[]) {
  for (let index = options.length - 1; index >= 0; index -= 1) {
    if (!options[index]?.disabled) return index;
  }
  return -1;
}

export function SmoothSelect({
  id,
  name,
  value,
  onChange,
  options,
  placeholder = "Select an option",
  disabled = false,
  required = false,
  textSize = "sm",
  ariaLabelledBy,
  className,
}: {
  id: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly SmoothSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  textSize?: "sm" | "base";
  ariaLabelledBy?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [keyboardIndex, setKeyboardIndex] = useState(0);
  const [menuHeight, setMenuHeight] = useState(TRIGGER_HEIGHT);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const listboxId = `${id}-listbox-${uid}`;
  const reduceMotion = useReducedMotion() ?? false;

  const selectedIndex = options.findIndex((option) => option.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;
  const fallbackIndex = firstEnabledIndex(options);
  const initialKeyboardIndex = selectedIndex >= 0 && !options[selectedIndex]?.disabled
    ? selectedIndex
    : Math.max(0, fallbackIndex);
  const activeIndex = hoveredIndex ?? (open ? keyboardIndex : selectedIndex >= 0 ? selectedIndex : fallbackIndex);

  useLayoutEffect(() => {
    const node = measureRef.current;
    if (!node) return;
    const measure = () => {
      const next = Math.max(TRIGGER_HEIGHT, Math.ceil(node.getBoundingClientRect().height));
      setMenuHeight((current) => (current === next ? current : next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [options.length]);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      listboxRef.current?.focus({ preventScroll: true });
      const list = listboxRef.current;
      const selected = list?.children.item(selectedIndex) as HTMLElement | null | undefined;
      if (!list || !selected) return;
      const top = selected.offsetTop;
      const bottom = top + selected.offsetHeight;
      if (top < list.scrollTop) list.scrollTop = top;
      else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
    });
    return () => cancelAnimationFrame(frame);
  }, [open, selectedIndex]);

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || rootRef.current?.contains(event.target)) return;
      setOpen(false);
      setHoveredIndex(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      setHoveredIndex(null);
      requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const close = (focusTrigger: boolean) => {
    setOpen(false);
    setHoveredIndex(null);
    if (focusTrigger) requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
  };

  const choose = (option: SmoothSelectOption | undefined) => {
    if (!option || option.disabled) return;
    onChange(option.value);
    close(true);
  };

  const openMenu = () => {
    if (disabled) return;
    setHoveredIndex(null);
    setKeyboardIndex(initialKeyboardIndex);
    setOpen(true);
  };

  const moveActive = (direction: 1 | -1) => {
    const start = activeIndex >= 0 ? activeIndex : initialKeyboardIndex;
    const next = nextEnabledIndex(options, start, direction);
    if (next < 0) return;
    setHoveredIndex(null);
    setKeyboardIndex(next);
  };

  const handleListboxKeyDown = (event: ReactKeyboardEvent<HTMLUListElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveActive(1);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(-1);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      const next = firstEnabledIndex(options);
      if (next >= 0) {
        setHoveredIndex(null);
        setKeyboardIndex(next);
      }
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      const next = lastEnabledIndex(options);
      if (next >= 0) {
        setHoveredIndex(null);
        setKeyboardIndex(next);
      }
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(options[activeIndex < 0 ? keyboardIndex : activeIndex]);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key === "Tab") {
      close(false);
      return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const search = event.key.toLowerCase();
      const start = activeIndex >= 0 ? activeIndex : initialKeyboardIndex;
      for (let step = 1; step <= options.length; step += 1) {
        const index = (start + step) % options.length;
        const option = options[index];
        if (option && !option.disabled && option.label.toLowerCase().startsWith(search)) {
          setHoveredIndex(null);
          setKeyboardIndex(index);
          break;
        }
      }
    }
  };

  return (
    <div ref={rootRef} className={cn("relative mt-2 h-12 w-full", open ? "z-50" : "z-10", className)}>
      {name ? <input type="hidden" name={name} value={value} disabled={disabled} /> : null}
      <motion.div
        layout
        initial={false}
        animate={{ height: open ? menuHeight : TRIGGER_HEIGHT, borderRadius: open ? 14 : 12 }}
        transition={reduceMotion ? { duration: 0.12, ease: ITEM_EASE } : MENU_SPRING}
        className={cn(
          "absolute inset-x-0 top-0 origin-top overflow-hidden border border-white/10 transition-colors duration-150",
          open ? "bg-surface-raised shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)]" : "bg-canvas",
        )}
      >
        <motion.button
          ref={triggerRef}
          id={id}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-labelledby={ariaLabelledBy}
          aria-required={required || undefined}
          disabled={disabled}
          tabIndex={open ? -1 : 0}
          initial={false}
          animate={{ opacity: open ? 0 : 1, scale: open ? 0.95 : 1 }}
          transition={{ duration: 0.15 }}
          style={{ pointerEvents: open ? "none" : "auto", willChange: "transform" }}
          onClick={openMenu}
          onKeyDown={(event) => {
            if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
              event.preventDefault();
              openMenu();
            }
          }}
          className={cn(
            "absolute inset-x-0 top-0 flex h-12 w-full items-center justify-between gap-2 px-3.5 text-left text-ink outline-none transition-colors focus-visible:border-focus/60 disabled:cursor-not-allowed disabled:opacity-60",
            textSize === "base" ? "text-base" : "text-sm",
          )}
        >
          <span className={cn("min-w-0 truncate", !selectedOption && "text-ink-muted")}>{selectedOption?.label ?? placeholder}</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-ink-muted" strokeWidth={1.8} />
        </motion.button>

        <div ref={measureRef} className="p-1.5">
          <motion.div
            aria-hidden={!open}
            inert={!open}
            initial={false}
            animate={{ opacity: open ? 1 : 0 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.2, delay: open && !reduceMotion ? 0.08 : 0 }}
            style={{ pointerEvents: open ? "auto" : "none", willChange: "transform" }}
          >
            <ul
              ref={listboxRef}
              id={listboxId}
              role="listbox"
              aria-labelledby={ariaLabelledBy}
              aria-activedescendant={activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined}
              tabIndex={open ? 0 : -1}
              onKeyDown={handleListboxKeyDown}
              onMouseLeave={() => setHoveredIndex(null)}
              className="m-0 flex list-none flex-col gap-0.5 overflow-y-auto p-0 outline-none [scrollbar-width:thin]"
              style={{ maxHeight: MENU_MAX_HEIGHT }}
            >
              {options.map((option, index) => {
                const selected = option.value === value;
                const active = index === activeIndex;
                return (
                  <motion.li
                    key={`${option.value}-${index}`}
                    id={`${listboxId}-option-${index}`}
                    role="option"
                    aria-selected={selected}
                    aria-disabled={option.disabled || undefined}
                    initial={false}
                    animate={{ opacity: open ? 1 : 0, x: open || reduceMotion ? 0 : 8 }}
                    transition={reduceMotion ? { duration: 0.01 } : {
                      delay: open ? 0.06 + Math.min(index, 8) * 0.02 : 0,
                      duration: 0.15,
                      ease: ITEM_EASE,
                    }}
                    onClick={() => choose(option)}
                    onMouseEnter={() => {
                      if (!option.disabled) setHoveredIndex(index);
                    }}
                    className={cn(
                      "relative flex min-h-10 cursor-pointer select-none items-center rounded-xl px-3 py-2 text-sm transition-colors duration-200 ease-out",
                      selected ? "font-medium text-ink" : "text-ink-muted",
                      !option.disabled && "hover:text-ink",
                      option.disabled && "pointer-events-none opacity-40",
                    )}
                  >
                    {active ? (
                      <>
                        <motion.span
                          layoutId={`${uid}-active-indicator`}
                          className="absolute inset-0 rounded-xl bg-white/[0.08]"
                          transition={reduceMotion ? { duration: 0.01 } : INDICATOR_SPRING}
                        />
                        <motion.span
                          layoutId={`${uid}-active-bar`}
                          className="absolute bottom-0 left-0 top-0 my-auto h-5 w-[3px] rounded-full bg-paper"
                          transition={reduceMotion ? { duration: 0.01 } : INDICATOR_SPRING}
                        />
                      </>
                    ) : null}
                    <span className="relative z-10 min-w-0 flex-1 truncate" title={option.label}>{option.label}</span>
                  </motion.li>
                );
              })}
            </ul>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}

export function SmoothDropdownMenu({
  open,
  onOpenChange,
  buttonLabel,
  buttonContent,
  buttonClassName,
  menuLabel,
  panelWidth = 240,
  className,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  buttonLabel: string;
  buttonContent: ReactNode;
  buttonClassName?: string;
  menuLabel: string;
  panelWidth?: number;
  className?: string;
  children: ReactNode;
}) {
  const [triggerSize, setTriggerSize] = useState({ width: 36, height: 36 });
  const [menuHeight, setMenuHeight] = useState(36);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const panelId = `smooth-menu-${uid}`;
  const reduceMotion = useReducedMotion() ?? false;

  useLayoutEffect(() => {
    const button = buttonRef.current;
    const menu = measureRef.current;
    const measure = () => {
      if (button) {
        const rect = button.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setTriggerSize((current) => (
            Math.abs(current.width - rect.width) < 0.5 && Math.abs(current.height - rect.height) < 0.5
              ? current
              : { width: rect.width, height: rect.height }
          ));
        }
      }
      if (menu) {
        const next = Math.max(1, Math.ceil(menu.getBoundingClientRect().height));
        setMenuHeight((current) => (current === next ? current : next));
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    if (button) observer.observe(button);
    if (menu) observer.observe(menu);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || rootRef.current?.contains(event.target)) return;
      onOpenChange(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      onOpenChange(false);
      requestAnimationFrame(() => buttonRef.current?.focus({ preventScroll: true }));
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [onOpenChange, open]);

  return (
    <div ref={rootRef} className={cn("relative inline-flex shrink-0", open && "z-50", className)}>
      <motion.button
        ref={buttonRef}
        type="button"
        aria-label={buttonLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={panelId}
        tabIndex={open ? -1 : 0}
        initial={false}
        animate={{ opacity: open ? 0 : 1, scale: open ? 0.8 : 1 }}
        transition={{ duration: 0.15 }}
        style={{ pointerEvents: open ? "none" : "auto", willChange: "transform" }}
        onClick={() => onOpenChange(!open)}
        onKeyDown={(event) => {
          if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
            event.preventDefault();
            onOpenChange(true);
          }
        }}
        className={cn("relative z-10", buttonClassName)}
      >
        {buttonContent}
      </motion.button>

      <motion.div
        id={panelId}
        layout
        initial={false}
        animate={{
          width: open ? panelWidth : triggerSize.width,
          height: open ? Math.max(triggerSize.height, menuHeight) : triggerSize.height,
          borderRadius: open ? 16 : Math.min(triggerSize.height / 2, 12),
        }}
        transition={reduceMotion ? { duration: 0.12, ease: ITEM_EASE } : MENU_SPRING}
        className={cn(
          "absolute right-0 top-0 z-20 origin-top-right overflow-hidden",
          open
            ? "border border-white/10 bg-surface-raised shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)]"
            : "pointer-events-none border border-transparent bg-transparent",
        )}
      >
        <div
          ref={measureRef}
          aria-hidden={!open}
          inert={!open}
          style={{
            width: panelWidth,
            visibility: open ? "visible" : "hidden",
            transition: open ? "none" : "visibility 0s linear 200ms",
          }}
        >
          <motion.div
            role="menu"
            aria-label={menuLabel}
            initial={false}
            animate={{ opacity: open ? 1 : 0 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.2, delay: open && !reduceMotion ? 0.08 : 0 }}
            style={{ pointerEvents: open ? "auto" : "none", willChange: "transform" }}
            onClick={(event) => {
              if (event.target instanceof Element && event.target.closest('[role="menuitem"]')) onOpenChange(false);
            }}
            className="p-2"
          >
            {children}
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}

export function SmoothDropdownItem({
  open,
  index,
  children,
}: {
  open: boolean;
  index: number;
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion() ?? false;
  return (
    <motion.div
      initial={false}
      animate={{ opacity: open ? 1 : 0, x: open || reduceMotion ? 0 : 8 }}
      transition={reduceMotion ? { duration: 0.01 } : {
        delay: open ? 0.06 + Math.min(index, 8) * 0.02 : 0,
        duration: 0.15,
        ease: ITEM_EASE,
      }}
    >
      {children}
    </motion.div>
  );
}
