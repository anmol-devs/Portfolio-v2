import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function AdminContainer({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("mx-auto w-full max-w-[88rem] px-4 pb-16 pt-6 sm:px-6 lg:pl-20 lg:pr-6", className)}
      {...props}
    />
  );
}
