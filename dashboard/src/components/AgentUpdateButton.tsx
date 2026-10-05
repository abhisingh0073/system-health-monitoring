
"use client";

import { getAgentVersionUpdate, updateAgentVersion } from "@/services/agent.service";
import { useEffect, useState } from "react";
import { 
  RefreshCw, 
  ArrowUpCircle, 
  CheckCircle2, 
  AlertCircle 
} from "lucide-react";
import { useSocketData } from "@/providers/SocketContext";



interface Props {
  serverId: string;
}

type UpdateStatus = "idle" | "checking" | "available"  | "pending" | "processing" | "up-to-date" | "error";

// export type AgentUpdateStatus =
//   | "requested"
//   | "processing"
//   | "completed"
//   | "failed";


export default function AgentUpdateButton({ serverId }: Props) {
  const [status, setStatus] = useState<UpdateStatus>("idle");
  const [latestVersion, setLatestVersion] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  const { agentUpdateStatus } = useSocketData();
  const update = agentUpdateStatus[serverId];



  async function handleCheckUpdate() {
    try {
      setStatus("checking");
      const response = await getAgentVersionUpdate(serverId);

      if (response?.updateAvailable) {
        setLatestVersion(response.latestAgentVersion || null);
        setStatus("available");

      } else {
        setStatus("up-to-date");
      }
    } catch (error) {
      console.error("Failed to check agent update:", error);

      setStatus("error");
    }
  }



  async function handleUpdateButton() {
  try {
    setUpdating(true);

    const response = await updateAgentVersion(serverId);

    console.log("Agent update requested:", response);

    setStatus("pending");
    
  } catch (error) {
    console.error(
      "Failed to request agent update:",
      error
    );

    setStatus("error");
  } finally {
    setUpdating(false);
  }
}


  // useEffect(() => {
  //   if(!update) return;

  //   setLatestVersion(update.targetVersion);

  //   setStatus(update.status as UpdateStatus);
  // }, [update])

  useEffect(() => {
  if (!update) return;

  setLatestVersion(update.targetVersion);

  switch (update.status) {
    // case "requested":
    //   setStatus("pending");
    //   break;

    case "processing":
      setStatus("processing");
      break;

    case "completed":
      setStatus("up-to-date");
      break;

    case "failed":
      setStatus("error");
      break;
  }
}, [update]);


  return (
    <div className="flex items-start gap-2">
      {status === "idle" && (
        <button
          onClick={handleCheckUpdate}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg 
                     border border-slate-700 bg-slate-900/60 text-slate-300 hover:text-white 
                     hover:bg-slate-800 hover:border-slate-600 transition-all cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Check for Updates</span>
        </button>
      )}

      {status === "checking" && (
        <button
          disabled
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg 
                     border border-slate-800 bg-slate-900/40 text-slate-400 opacity-80 cursor-not-allowed"
        >
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
          <span>Checking agent version...</span>
        </button>
      )}

      {status === "available" && (
        <div className="flex items-center gap-2">
          <button
            onClick={handleUpdateButton}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg 
                       bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 
                       hover:bg-emerald-500/20 transition-all cursor-pointer"
          >
            <ArrowUpCircle className="w-3.5 h-3.5" />
            <span> {updating ? "Requesting..." : `Update to ${latestVersion}`}</span>
          </button>
        </div>
      )}

      {status === "up-to-date" && (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-emerald-400/90 bg-emerald-500/5 border border-emerald-500/20 rounded-lg">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Agent is up to date</span>
          <button
            onClick={handleCheckUpdate}
            title="Check again"
            className="ml-1 text-slate-500 hover:text-slate-300 transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
        </div>
      )}

      {status === "error" && (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-rose-400 bg-rose-500/5 border border-rose-500/20 rounded-lg">
          <AlertCircle className="w-3.5 h-3.5" />
          <span>Check failed</span>
          <button
            onClick={handleCheckUpdate}
            className="ml-1 underline underline-offset-2 hover:text-rose-300 transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {status === "pending" && (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-amber-400 bg-amber-500/5 border border-amber-500/20 rounded-lg">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          <span>Update requested. Waiting for agent...</span>
        </div>
      )}

      {status === "processing" && (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-blue-400 bg-blue-500/5 border border-blue-500/20 rounded-lg">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          <span>Updating agent...</span>
        </div>
      )} 

    </div>
  );
}