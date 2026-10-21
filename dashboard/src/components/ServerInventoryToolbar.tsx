


"use client";

interface ServerInventoryToolbarProps {
  onSearch: (value: string) => void;
  onStatusChange: (value: string) => void;
  onOsChange: (value: string) => void;
  onSortChange: (sortBy: string, sortOrder: "asc" | "desc") => void;
}

export function ServerInventoryToolbar({
  onSearch,
  onStatusChange,
  onOsChange,
  onSortChange,
}: ServerInventoryToolbarProps) {
  return (
    <div className="flex flex-wrap gap-3 items-center">
      <input
        type="search"
        placeholder="Search name or hostname..."
        onChange={(event) => onSearch(event.target.value)}
        className="rounded-md border border-[var(--text-secondary)] bg-background text-foreground placeholder:text-muted-foreground px-3 py-2 text-sm focus:outline-none focus:ring-0 focus:border-border"
      />

      <select
        defaultValue=""
        onChange={(event) => onStatusChange(event.target.value)}
        className="rounded-md border border-[var(--text-secondary)] bg-background text-foreground px-3 py-2 text-sm focus:outline-none focus:ring-0 focus:border-border"
      >
        <option value="">All statuses</option>
        <option value="online">Online</option>
        <option value="offline">Offline</option>
        <option value="unknown">Unknown</option>
      </select>

      <input
        type="search"
        placeholder="Filter by OS..."
        onChange={(event) => onOsChange(event.target.value)}
        className="rounded-md border border-[var(--text-secondary)] bg-background text-foreground placeholder:text-muted-foreground px-3 py-2 text-sm focus:outline-none focus:ring-0 focus:border-border"
      />

      <select
        defaultValue="name:asc"
        onChange={(event) => {
          const [sortBy, sortOrder] = event.target.value.split(":");
          onSortChange(sortBy, sortOrder as "asc" | "desc");
        }}
        className="rounded-md border border-[var(--text-secondary)] bg-background text-foreground px-3 py-2 text-sm focus:outline-none focus:ring-0 focus:border-border"
        // style={{ colorScheme: "dark" }}
        
      >
        <option value="name:asc">Name (A–Z)</option>
        <option value="name:desc">Name (Z–A)</option>
        <option value="cpu_usage:desc">CPU (highest first)</option>
        <option value="memory_usage:desc">Memory (highest first)</option>
        <option value="disk_usage:desc">Disk (highest first)</option>
        <option value="last_seen:desc">Last seen (newest first)</option>
      </select>
    </div>
  );
}