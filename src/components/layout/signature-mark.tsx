"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

export function SignatureMark({ text = "Anmol" }: { text?: string }) {
  const markRef = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const mark = markRef.current;
    if (!mark || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      setVisible(true);
      observer.disconnect();
    }, { threshold: 0.55 });

    observer.observe(mark);
    return () => observer.disconnect();
  }, []);

  return (
    <span
      ref={markRef}
      role="img"
      aria-label={`${text} signature`}
      data-signature-mark
      data-visible={visible ? "true" : "false"}
      className="signature-mark"
    >
      <span aria-hidden="true" data-signature-ink className="signature-mark__word">
        {Array.from(text).map((letter, index) => (
          <span
            key={`${letter}-${index}`}
            className="signature-mark__letter"
            style={{ "--signature-delay": `${index * 0.34}s` } as CSSProperties}
          >
            {letter}
          </span>
        ))}
      </span>
    </span>
  );
}
