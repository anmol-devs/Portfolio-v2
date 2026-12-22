"use client";

import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { Download, FileText, LoaderCircle, Minus, Plus } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

export const RESUME_PDF_MIN_ZOOM = 50;
export const RESUME_PDF_MAX_ZOOM = 200;
export const RESUME_PDF_ZOOM_STEP = 10;
export const RESUME_PDF_DEFAULT_ZOOM = 100;

export function clampResumeZoom(value: number) {
  return Math.max(RESUME_PDF_MIN_ZOOM, Math.min(RESUME_PDF_MAX_ZOOM, value));
}

type PdfPageSize = {
  pageNumber: number;
  width: number;
  height: number;
};

type PdfResources = {
  pdfjs: typeof import("pdfjs-dist");
  worker: Worker;
};

let pdfResourcesPromise: Promise<PdfResources> | null = null;
let pdfResourceRefs = 0;
let bytesRequest: { src: string; promise: Promise<Uint8Array> } | null = null;

function startPdfResources() {
  if (!pdfResourcesPromise) {
    const workerUrl = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();
    const worker = new Worker(workerUrl, { type: "module" });
    pdfResourcesPromise = import("pdfjs-dist")
      .then((pdfjs) => {
        pdfjs.GlobalWorkerOptions.workerPort = worker;
        return { pdfjs, worker };
      })
      .catch((error: unknown) => {
        worker.terminate();
        pdfResourcesPromise = null;
        throw error;
      });
  }
  return pdfResourcesPromise;
}

function acquirePdfResources() {
  pdfResourceRefs += 1;
  return startPdfResources();
}

function releasePdfResources() {
  pdfResourceRefs = Math.max(0, pdfResourceRefs - 1);
  if (pdfResourceRefs > 0) return;
  queueMicrotask(() => {
    if (pdfResourceRefs > 0) return;
    const pending = pdfResourcesPromise;
    pdfResourcesPromise = null;
    pending?.then(({ worker }) => worker.terminate(), () => undefined);
  });
}

function fetchPdfBytes(src: string) {
  if (!bytesRequest || bytesRequest.src !== src) {
    const request = fetch(src, { credentials: "same-origin" }).then(async (response) => {
      if (!response.ok) throw new Error(`Resume PDF request failed (${response.status})`);
      return new Uint8Array(await response.arrayBuffer());
    });
    bytesRequest = { src, promise: request };
    void request.then(
      () => {
        if (bytesRequest?.promise === request) bytesRequest = null;
      },
      () => {
        if (bytesRequest?.promise === request) bytesRequest = null;
      },
    );
  }
  return bytesRequest.promise;
}

if (typeof window !== "undefined" && typeof Worker !== "undefined") {
  void startPdfResources().catch(() => undefined);
}

function ResumePdfPage({
  pdf,
  page,
  pageCount,
  width,
  zoom,
  title,
}: {
  pdf: PDFDocumentProxy;
  page: PdfPageSize;
  pageCount: number;
  width: number;
  zoom: number;
  title: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cssWidth = Math.max(1, (width * zoom) / 100);
  const cssHeight = cssWidth * (page.height / page.width);

  useEffect(() => {
    let cancelled = false;
    let renderTask: RenderTask | null = null;

    const render = async () => {
      const pdfPage = await pdf.getPage(page.pageNumber);
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const baseViewport = pdfPage.getViewport({ scale: 1 });
      const viewport = pdfPage.getViewport({ scale: cssWidth / baseViewport.width });
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(viewport.width * pixelRatio));
      canvas.height = Math.max(1, Math.floor(viewport.height * pixelRatio));
      renderTask = pdfPage.render({
        canvas,
        viewport,
        transform: pixelRatio !== 1 ? [pixelRatio, 0, 0, pixelRatio, 0, 0] : undefined,
      });
      await renderTask.promise;
    };

    void render().catch((error: unknown) => {
      if (cancelled || (error instanceof Error && error.name === "RenderingCancelledException")) return;
      console.error("Resume PDF rendering failed", error);
    });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [cssWidth, pdf, page.pageNumber]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`${title}, page ${page.pageNumber} of ${pageCount}`}
      data-resume-pdf-page
      style={{ width: `${cssWidth}px`, height: `${cssHeight}px` }}
      className="block max-w-none bg-white shadow-[0_18px_48px_-22px_rgba(0,0,0,0.9)]"
    />
  );
}

export function ResumePdfViewer({
  fileName,
  meta,
  src,
  openUrl,
  downloadUrl,
  title,
}: {
  fileName: string;
  meta: string;
  src: string;
  openUrl: string;
  downloadUrl: string;
  title: string;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [contentWidth, setContentWidth] = useState(0);
  const [zoom, setZoom] = useState(RESUME_PDF_DEFAULT_ZOOM);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [pages, setPages] = useState<PdfPageSize[]>([]);
  const [failed, setFailed] = useState(false);

  useLayoutEffect(() => {
    const node = viewportRef.current;
    if (!node) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setContentWidth(Math.floor(node.getBoundingClientRect().width)));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let loaded: PDFDocumentProxy | null = null;
    const resources = acquirePdfResources();
    const bytes = fetchPdfBytes(src);

    const load = async () => {
      await Promise.resolve();
      if (cancelled) return;
      try {
        const [{ pdfjs }, data] = await Promise.all([resources, bytes]);
        if (cancelled) return;
        const loadingTask = pdfjs.getDocument({ data, withCredentials: false });
        const document = await loadingTask.promise;
        if (cancelled) {
          void loadingTask.destroy().catch(() => undefined);
          return;
        }
        loaded = document;
        const sizes = await Promise.all(
          Array.from({ length: document.numPages }, async (_, index) => {
            const pageNumber = index + 1;
            const page = await document.getPage(pageNumber);
            const viewport = page.getViewport({ scale: 1 });
            return { pageNumber, width: viewport.width, height: viewport.height };
          }),
        );
        if (cancelled) return;
        setPages(sizes);
        setPdf(document);
      } catch {
        if (!cancelled) setFailed(true);
      }
    };

    void load();
    return () => {
      cancelled = true;
      if (loaded) void loaded.loadingTask.destroy().catch(() => undefined);
      releasePdfResources();
    };
  }, [src]);

  const changeZoom = (delta: number) => setZoom((current) => clampResumeZoom(current + delta));
  const isReady = !failed && pdf !== null && pages.length > 0 && contentWidth > 0;

  return (
    <div data-resume-pdf-viewer className="mt-6 overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 px-4 py-3 sm:px-5">
        <div className="flex min-w-[11rem] flex-1 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-canvas text-ink-muted">
            <FileText aria-hidden="true" className="size-4" strokeWidth={1.7} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink" title={fileName}>{fileName}</p>
            <p className="mt-0.5 truncate font-mono text-[0.58rem] uppercase tracking-[0.1em] text-ink-muted">{meta}</p>
          </div>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5" role="toolbar" aria-label="PDF viewer controls">
          <div className="flex items-center rounded-full border border-line bg-canvas p-1">
            <button
              type="button"
              aria-label="Zoom out"
              title="Zoom out"
              disabled={zoom <= RESUME_PDF_MIN_ZOOM}
              onClick={() => changeZoom(-RESUME_PDF_ZOOM_STEP)}
              className="grid size-8 place-items-center rounded-full text-ink transition-colors hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <Minus aria-hidden="true" className="size-3.5" strokeWidth={2} />
            </button>
            <button
              type="button"
              aria-label={`Fit width, current zoom ${zoom}%`}
              title="Fit width"
              onClick={() => setZoom(RESUME_PDF_DEFAULT_ZOOM)}
              className="h-8 min-w-[3.25rem] rounded-full px-2 text-[11px] font-medium tabular-nums text-ink transition-colors hover:bg-white/[0.08]"
            >
              <span data-resume-pdf-zoom aria-live="polite">{zoom}%</span>
            </button>
            <button
              type="button"
              aria-label="Zoom in"
              title="Zoom in"
              disabled={zoom >= RESUME_PDF_MAX_ZOOM}
              onClick={() => changeZoom(RESUME_PDF_ZOOM_STEP)}
              className="grid size-8 place-items-center rounded-full text-ink transition-colors hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <Plus aria-hidden="true" className="size-3.5" strokeWidth={2} />
            </button>
          </div>

          <a
            href={downloadUrl}
            download={fileName}
            aria-label="Download PDF"
            title="Download PDF"
            className="grid size-10 place-items-center rounded-full border border-line bg-canvas text-ink-muted transition-colors hover:border-ink-muted hover:text-ink"
          >
            <Download aria-hidden="true" className="size-4" strokeWidth={1.8} />
          </a>
        </div>
      </div>

      <div data-resume-pdf-viewport className="bg-canvas p-2 sm:p-3">
        <div
          ref={viewportRef}
          className="w-full overflow-x-auto [scrollbar-color:rgba(255,255,255,0.22)_transparent] [scrollbar-width:thin]"
        >
          {failed ? (
            <div className="flex min-h-[22rem] flex-col items-center justify-center rounded-lg border border-line/70 bg-surface p-6 text-center">
              <FileText aria-hidden="true" className="size-6 text-ink-muted" strokeWidth={1.6} />
              <p className="mt-3 text-sm font-medium text-ink">Preview unavailable</p>
              <p className="mt-1 max-w-[36ch] text-xs leading-5 text-ink-muted">Open or download the PDF to view your resume.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <a href={openUrl} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center rounded-full border border-line px-3 text-xs text-ink transition-colors hover:border-ink-muted">Open PDF</a>
                <a href={downloadUrl} download={fileName} className="inline-flex h-9 items-center rounded-full bg-paper px-3 text-xs font-medium text-paper-ink transition-opacity hover:opacity-90">Download</a>
              </div>
            </div>
          ) : !isReady ? (
            <div className="flex min-h-[26rem] items-center justify-center rounded-lg border border-line/70 bg-surface text-center">
              <div>
                <LoaderCircle aria-hidden="true" className="mx-auto size-5 animate-spin text-ink-muted" strokeWidth={1.8} />
                <p className="mt-3 text-xs text-ink-muted">Loading PDF preview…</p>
              </div>
            </div>
          ) : (
            <div className="mx-auto flex w-max flex-col items-center gap-3">
              {pages.map((page) => (
                <ResumePdfPage
                  key={page.pageNumber}
                  pdf={pdf}
                  page={page}
                  pageCount={pages.length}
                  width={contentWidth}
                  zoom={zoom}
                  title={title}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
