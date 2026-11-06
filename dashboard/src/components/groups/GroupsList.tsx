"use client";

import { Folder, Loader2, Plus } from "lucide-react";
import type { ServerGroup } from "@/types/groups";
import { buttonClass } from "./group-constants";
import GroupCard from "./GroupCard";

interface GroupsListProps {
  groups: ServerGroup[];
  loading: boolean;
  onOpen: (group: ServerGroup) => void;
  onCreateClick: () => void;
}

export default function GroupsList({
  groups,
  loading,
  onOpen,
  onCreateClick,
}: GroupsListProps) {
  if (loading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-[var(--text-secondary)]">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading groups...
      </div>
    );
  }

  if (!groups.length) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--border)] p-10 text-center">
        <Folder className="mx-auto h-10 w-10 text-[var(--text-secondary)]" />
        <h2 className="mt-4 font-semibold">No groups yet</h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Create a group to organize servers and configure shared alert
          thresholds.
        </p>
        <button
          type="button"
          onClick={onCreateClick}
          className={`${buttonClass} mt-5 bg-blue-600 text-white`}
        >
          <Plus className="h-4 w-4" />
          Create your first group
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-rows xl:grid-cols-3">
      {groups.map((group) => (
        <GroupCard key={group.id} group={group} onClick={onOpen} />

      ))}
    </div>
  );
}