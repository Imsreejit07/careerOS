import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Result-page loading skeleton. Tuned to the shape of an AI analysis result.
 */
export function LoadingSkeleton({
  label = "Analyzing…",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div className={cn("animate-fade-in space-y-4", className)}>
      <div className="flex items-center gap-3">
        <div className="h-2 w-2 animate-pulse rounded-full bg-primary" />
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
      <Skeleton className="h-24 w-full" />
    </div>
  );
}
