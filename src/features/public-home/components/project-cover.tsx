import type { ProjectPreview } from "@/features/public-home/data/preview-content";

type ProjectCoverProps = {
  project: ProjectPreview;
};

function BrowserBar({ inverse = false }: { inverse?: boolean }) {
  return (
    <div className={`flex items-center gap-1 ${inverse ? "text-white/40" : "text-black/40"}`}>
      <span className="size-1.5 rounded-full bg-current" />
      <span className="size-1.5 rounded-full bg-current" />
      <span className="size-1.5 rounded-full bg-current" />
    </div>
  );
}

export function ProjectCover({ project }: ProjectCoverProps) {
  if (project.cover === "agency") {
    return (
      <div aria-hidden="true" className="relative h-full w-full overflow-hidden bg-[#e9e4dc] p-3 text-[#111] sm:p-5">
        <div className="flex items-center justify-between gap-3 text-[0.42rem] font-medium uppercase tracking-[0.15em] text-black/65 sm:text-[0.52rem]">
          <span>Crodonian</span>
          <span>Brand / Web / Automation</span>
        </div>
        <p className="mt-7 max-w-[12ch] font-display text-[1.7rem] italic leading-[0.9] tracking-[-0.04em] sm:mt-9 sm:text-[2.8rem]">
          A clearer company presence.
        </p>
        <div className="mt-5 flex flex-wrap gap-1.5 text-[0.4rem] font-medium uppercase tracking-[0.12em] sm:text-[0.48rem]">
          <span className="rounded-full bg-[#111] px-2.5 py-1 text-white">Strategy</span>
          <span className="rounded-full border border-black/15 px-2.5 py-1 text-black/65">Web</span>
          <span className="rounded-full border border-black/15 px-2.5 py-1 text-black/65">Growth</span>
        </div>
        <div className="absolute -bottom-10 -right-7 size-32 rounded-full border-[18px] border-[#f2673a] sm:-bottom-12 sm:-right-8 sm:size-40" />
      </div>
    );
  }

  if (project.cover === "hotel") {
    return (
      <div aria-hidden="true" className="relative h-full w-full overflow-hidden bg-[#0d0e0f] p-3 text-white sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <BrowserBar inverse />
          <span className="text-[0.42rem] font-medium uppercase tracking-[0.15em] text-white/65 sm:text-[0.52rem]">StayWise.ai</span>
        </div>
        <div className="mt-4 rounded-lg border border-white/12 bg-[#151617] p-3 sm:mt-5 sm:p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-display text-lg italic leading-none sm:text-2xl">Find the right stay.</p>
              <p className="mt-1.5 text-[0.5rem] text-white/65 sm:text-[0.6rem]">AI recommendations · instant booking</p>
            </div>
            <span className="rounded-full bg-[#f2673a] px-2 py-1 text-[0.4rem] font-semibold uppercase tracking-[0.1em] text-[#111] sm:text-[0.48rem]">Search</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {['Ocean view', 'City suite', 'Quiet stay'].map((label) => (
              <div key={label} className="rounded-md border border-white/10 bg-[#1d1e20] p-2">
                <div className="h-6 rounded bg-white/8 sm:h-9" />
                <p className="mt-2 truncate text-[0.4rem] text-white/70 sm:text-[0.48rem]">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="relative h-full w-full overflow-hidden bg-[#eceee9] p-3 text-[#111] sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <BrowserBar />
        <span className="text-[0.42rem] font-medium uppercase tracking-[0.15em] text-black/65 sm:text-[0.52rem]">Intervor AI</span>
      </div>
      <div className="mt-4 grid grid-cols-[1.1fr_0.9fr] gap-2 sm:mt-5 sm:gap-3">
        <div className="rounded-lg bg-[#121212] p-3 text-white/70">
          <p className="font-mono text-[0.42rem] uppercase tracking-[0.12em] text-white/65 sm:text-[0.5rem]">Live workspace</p>
          <div className="mt-3 space-y-1.5 font-mono text-[0.42rem] leading-none sm:text-[0.52rem]">
            <p><span className="text-[#f2673a]">const</span> answer = <span className="text-[#a7d7b4]">solve</span>(problem);</p>
            <p className="text-white/60">{"// explain your approach"}</p>
            <p><span className="text-[#f2673a]">return</span> answer;</p>
          </div>
        </div>
        <div className="rounded-lg border border-black/10 bg-white p-3">
          <p className="font-mono text-[0.42rem] uppercase tracking-[0.12em] text-black/65 sm:text-[0.5rem]">AI feedback</p>
          <p className="mt-3 font-display text-lg italic leading-none sm:text-2xl">Clear signal.</p>
          <div className="mt-3 space-y-1.5">
            <span className="block h-1.5 w-full rounded-full bg-black/10" />
            <span className="block h-1.5 w-4/5 rounded-full bg-black/10" />
            <span className="block h-1.5 w-2/3 rounded-full bg-black/10" />
          </div>
        </div>
      </div>
    </div>
  );
}
