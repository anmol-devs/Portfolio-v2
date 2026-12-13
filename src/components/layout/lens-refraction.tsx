"use client";

import { useEffect, useId, useState, type RefObject } from "react";
import { LENS_BASE_HEIGHT, LENS_BASE_RADIUS, LENS_BASE_WIDTH } from "@/components/layout/lens-constants";

type DisplacementOptions = {
  width: number;
  height: number;
  radius: number;
  bevelDepth: number;
  gain?: number;
  light?: { x: number; y: number };
  dpr?: number;
};

function sdRoundedBox(px: number, py: number, halfW: number, halfH: number, r: number) {
  const qx = Math.abs(px) - halfW + r;
  const qy = Math.abs(py) - halfH + r;
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return inside + outside - r;
}

function bendFromDepth(x: number) {
  const u = 1 - Math.min(1, Math.max(0, x));
  const denom = (1 - u ** 4) ** 0.75;
  if (denom < 1e-6) return 0;
  const thetaI = Math.atan(Math.min(u ** 3 / denom, 8));
  const sinT = Math.sin(thetaI) / 1.5;
  if (sinT >= 1) return Math.sin(thetaI);
  return Math.sin(thetaI - Math.asin(sinT));
}

function buildPhiTable(bevelPx: number) {
  const n = Math.max(1, Math.ceil(bevelPx));
  const phi = new Float32Array(n + 1);
  for (let d = 1; d <= n; d += 1) phi[d] = phi[d - 1] + bendFromDepth(d / n);
  return phi;
}

function samplePhi(phi: Float32Array, depth: number) {
  const max = phi.length - 1;
  if (depth <= 0) return phi[0];
  if (depth >= max) return phi[max];
  const index = Math.floor(depth);
  const fraction = depth - index;
  return phi[index] * (1 - fraction) + phi[index + 1] * fraction;
}

function computeDisplacementData(options: DisplacementOptions) {
  const dpr = options.dpr ?? 1;
  const gain = options.gain ?? 1.35;
  const light = options.light ?? { x: -0.55, y: -0.85 };
  const lightLength = Math.hypot(light.x, light.y) || 1;
  const lx = light.x / lightLength;
  const ly = light.y / lightLength;

  const width = Math.max(1, Math.round(options.width * dpr));
  const height = Math.max(1, Math.round(options.height * dpr));
  const halfW = width / 2;
  const halfH = height / 2;
  const radius = Math.min(options.radius * dpr, halfW, halfH);
  const bevel = Math.max(1, options.bevelDepth * dpr);
  const phi = buildPhiTable(bevel);

  const field = new Float32Array(width * height);
  for (let y = 0; y < height; y += 1) {
    const py = y - halfH + 0.5;
    for (let x = 0; x < width; x += 1) {
      const distance = sdRoundedBox(x - halfW + 0.5, py, halfW, halfH, radius);
      field[y * width + x] = distance > 0 ? 0 : samplePhi(phi, Math.min(bevel, -distance));
    }
  }

  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const py = y - halfH + 0.5;
    for (let x = 0; x < width; x += 1) {
      const px = x - halfW + 0.5;
      const offset = (y * width + x) << 2;
      const distance = sdRoundedBox(px, py, halfW, halfH, radius);

      if (distance > 0) {
        data[offset] = 128;
        data[offset + 1] = 128;
        data[offset + 2] = 128;
        data[offset + 3] = 0;
        continue;
      }

      const x0 = Math.max(0, x - 1);
      const x1 = Math.min(width - 1, x + 1);
      const y0 = Math.max(0, y - 1);
      const y1 = Math.min(height - 1, y + 1);
      const dPhiX = (field[y * width + x1] - field[y * width + x0]) / (x1 - x0 || 1);
      const dPhiY = (field[y1 * width + x] - field[y0 * width + x]) / (y1 - y0 || 1);

      const dx = Math.max(-1, Math.min(1, dPhiX * gain));
      const dy = Math.max(-1, Math.min(1, dPhiY * gain));

      let specular = 0;
      if (distance >= -bevel) {
        const gx =
          sdRoundedBox(px + 1, py, halfW, halfH, radius) -
          sdRoundedBox(px - 1, py, halfW, halfH, radius);
        const gy =
          sdRoundedBox(px, py + 1, halfW, halfH, radius) -
          sdRoundedBox(px, py - 1, halfW, halfH, radius);
        const length = Math.hypot(gx, gy) || 1;
        const dot = (gx / length) * lx + (gy / length) * ly;
        const rim = 1 - Math.min(1, -distance / bevel);
        specular = (Math.max(0, dot) + Math.max(0, -dot) * 0.35) * rim;
      }

      data[offset] = 128 + dx * 127;
      data[offset + 1] = 128 + dy * 127 * 0.55;
      data[offset + 2] = Math.round(specular * 255);
      data[offset + 3] = 255;
    }
  }

  return { data, width, height };
}

async function generateDisplacementBlobUrl(options: DisplacementOptions): Promise<string | null> {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return null;
  const { data, width, height } = computeDisplacementData(options);
  canvas.width = width;
  canvas.height = height;
  context.putImageData(new ImageData(data, width, height), 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) return null;
  return URL.createObjectURL(blob);
}

type FilterOptions = {
  id: string;
  mapUrl: string;
  width: number;
  height: number;
  scale: number;
  aberration: number;
  frost: number;
};

function buildFilterSvg({ id, mapUrl, width, height, scale, aberration, frost }: FilterOptions) {
  const pad = Math.ceil(scale + aberration + 4);
  const px = (pad / Math.max(1, width)) * 100;
  const py = (pad / Math.max(1, height)) * 100;
  const region = `x="-${px.toFixed(3)}%" y="-${py.toFixed(3)}%" width="${(100 + 2 * px).toFixed(3)}%" height="${(100 + 2 * py).toFixed(3)}%"`;
  const map = `<feImage href="${mapUrl}" xlink:href="${mapUrl}" x="0" y="0" width="${width}" height="${height}" result="map" preserveAspectRatio="none"/>`;
  const displace = (strength: number, result: string) =>
    `<feDisplacementMap in="SourceGraphic" in2="map" scale="${strength}" xChannelSelector="R" yChannelSelector="G" result="${result}"/>`;

  const body = `${displace(scale + aberration, "dispR")}
  <feColorMatrix in="dispR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="red"/>
  ${displace(scale, "dispG")}
  <feColorMatrix in="dispG" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="green"/>
  ${displace(Math.max(0, scale - aberration), "dispB")}
  <feColorMatrix in="dispB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="blue"/>
  <feBlend in="red" in2="green" mode="screen" result="rg"/>
  <feBlend in="rg" in2="blue" mode="screen" result="rgb"/>`;

  const frostFilter = frost > 0 ? `<feGaussianBlur in="rgb" stdDeviation="${frost}"/>` : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="0" height="0" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><filter id="${id}" color-interpolation-filters="sRGB" ${region}>
  ${map}
  ${body}
  ${frostFilter}
</filter></svg>`;
}

function supportsUrlBackdropFilter() {
  if (typeof CSS === "undefined" || !CSS.supports) return false;
  return CSS.supports("backdrop-filter", "url(#x)") || CSS.supports("-webkit-backdrop-filter", "url(#x)");
}

function prefersReducedTransparency() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-transparency: reduce)").matches;
}

export function LensRefraction({ elementRef }: { elementRef: RefObject<HTMLSpanElement | null> }) {
  const reactId = useId().replace(/:/g, "");
  const [filter, setFilter] = useState<{ id: string; svg: string } | null>(null);

  useEffect(() => {
    if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent)) return;
    if (prefersReducedTransparency() || !supportsUrlBackdropFilter()) return;

    let cancelled = false;
    let blobUrl: string | null = null;

    (async () => {
      try {
        const mapUrl = await generateDisplacementBlobUrl({
          width: LENS_BASE_WIDTH,
          height: LENS_BASE_HEIGHT,
          radius: LENS_BASE_RADIUS,
          bevelDepth: 12,
          gain: 1.5,
          dpr: Math.min(window.devicePixelRatio || 1, 3),
        });
        if (!mapUrl) return;
        blobUrl = mapUrl;
        await new Promise<void>((resolve) => {
          const image = new Image();
          image.onload = image.onerror = () => resolve();
          image.src = mapUrl;
        });
        if (cancelled) {
          URL.revokeObjectURL(mapUrl);
          return;
        }
        const id = `dock-lens-${reactId}-${Date.now().toString(36)}`;
        setFilter({
          id,
          svg: buildFilterSvg({
            id,
            mapUrl,
            width: LENS_BASE_WIDTH,
            height: LENS_BASE_HEIGHT,
            scale: 34,
            aberration: 10,
            frost: 0,
          }),
        });
      } catch {
        // The canvas lens remains the fallback when the filter cannot be built.
      }
    })();

    return () => {
      cancelled = true;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [reactId]);

  const backdrop = filter
    ? `url(#${filter.id}) saturate(1.3) brightness(1.02)`
    : undefined;

  return (
    <>
      <span
        ref={elementRef}
        className="liquid-refraction"
        style={backdrop ? { backdropFilter: backdrop, WebkitBackdropFilter: backdrop } : undefined}
        aria-hidden="true"
      />
      {filter ? (
        <span
          className="liquid-refraction-filter"
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: filter.svg }}
        />
      ) : null}
    </>
  );
}
