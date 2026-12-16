import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function AdminContainer({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("mx-auto w-full max-w-[84rem] px-4 pb-16 pt-7 sm:px-6 lg:pl-24 lg:pr-8", className)}
      {...props}
    />
  );
}
