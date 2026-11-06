"use client";

import { ArrowRight, Folder, Plus, Server, Settings } from "lucide-react";
import type { ServerGroup } from "@/types/groups";
import { useState } from "react";

interface GroupCardProps {
  group: ServerGroup;
  onClick: (group: ServerGroup) => void;
}

export default function GroupCard({ group, onClick }: GroupCardProps) {

  const [addServerOpen, setAddServerOpen] = useState(false);
  return (
    <>
    <div
      // onClick={() => onClick(group)}
      className=""
    >
      <div
       className="rounded-xl flex justify-between center gap-2 border border-[var(--border)] p-5 text-left transition hover:border-blue-500 hover:shadow-sm"
      >
      <h2 className="font-semibold">{group.name}</h2>

      <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
        <Server className="h-4 w-4" />
        {group.server_count ?? 0} servers
      </div>

      <button 
      type="button"
      className="flex gap-1 justify-center"
      onClick={() => setAddServerOpen(!addServerOpen)}
      >
        <Plus size={16}/>Add Server
      </button>

      <Settings size={16}/>

      <button 
      type="button"
      onClick={() => onClick(group)}
      className="flex gap-1">
        Open
        <ArrowRight/>
      </button>

      </div>


    {addServerOpen && (
      <div>
        <h1>Abhishek kumar singh</h1>
      </div>
    )}
    </div>


    </>
  );
}


