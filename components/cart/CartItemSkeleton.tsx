
export default function CartItemSkeleton() {
    return (
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 animate-pulse">
        <div className="flex flex-col sm:flex-row gap-4">
  
          <div className="w-full sm:w-32 aspect-square rounded-xl bg-neutral-200 dark:bg-neutral-800" />
  
          <div className="flex-1 space-y-4 py-2">
  
            <div className="h-6 w-2/3 rounded bg-neutral-200 dark:bg-neutral-800" />
  
            <div className="h-4 w-1/3 rounded bg-neutral-200 dark:bg-neutral-800" />
  
            <div className="h-5 w-1/2 rounded bg-neutral-200 dark:bg-neutral-800" />
  
            <div className="h-4 w-1/4 rounded bg-neutral-200 dark:bg-neutral-800" />
  
          </div>
  
          <div className="h-10 w-28 rounded-xl bg-neutral-200 dark:bg-neutral-800" />
  
        </div>
      </div>
    )
  }
  