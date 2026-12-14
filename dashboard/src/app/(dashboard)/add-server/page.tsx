"use client";

import { generateEnrollmentToken } from "@/services/enrollmentToken.service";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Copy, Check, Plus } from "lucide-react"; // Imported status feedback icons
import { useSocketData } from "@/providers/SocketContext";
import { EnrollmentConnectedEvent } from "@/types/enrollmentConnect";
import { createNewGroupFromAddServer } from "@/lib/group-api";

export default function AddServerPage() {
  const router = useRouter();

  const [token, setToken] = useState<string | null>(null);
  const [installCommand, setInstallCommand] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tokenCopied, setTokenCopied] = useState(false);
  const [commandCopied, setCommandCopied] = useState(false);
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);
  const [connected, setConnected] = useState<EnrollmentConnectedEvent | null >(null);

  const { enrollmentConnected } = useSocketData();

  const [serverName, setServerName] = useState("");
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [groups, setGroups] = useState<{id: string, name: string}[]>([]);

  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");



  async function handleGenerateToken(){
    try{
        setLoading(true);
        setError("");

        const data = {
          name: serverName.trim() || null,
          groupId: selectedGroupId || null,
        }

        const response = await generateEnrollmentToken(data);

        if(!response.success) {
           throw new Error(response.message);
        }

        setToken(response.data.token);
        setInstallCommand(response.installCommand);
        setEnrollmentId(response.data.enrollmentId)


    } catch(error){
        setError(error instanceof Error ? error.message : "Failed to generate enrollment token");

    } finally{
        setLoading(false);
    }
  }


    async function handleCopy(data: string | null, type: "token" | "command"){
    try{
      if(!data) return;
      await navigator.clipboard.writeText(data);

      if(type === "token"){
        setTokenCopied(true);
        setTimeout(() => setTokenCopied(false), 2000);
      }

      if(type === "command"){
        setCommandCopied(true);
        setTimeout(() => setCommandCopied(false), 2000);
      }

    } catch(err){
      console.error("Failed to copy text: ", err);
    }
  }


  async function handleCreateGroup(){
    const name = newGroupName.trim();

    if(!name) return;

    try{

      setError("");

      const existingGroup = groups.find((group) => group.name.toLowerCase() === name.toLowerCase());
      if(existingGroup){
        setError("A group with this name already exists.");
        return;
      }

      const newGroup = await createNewGroupFromAddServer(name);

      setGroups((current) => [...current, newGroup.data]);
      setSelectedGroupId(newGroup.data.id);

      setNewGroupName("");
      setShowCreateGroup(false);

    } catch(error){
      setError( error instanceof Error ? error.message : "Failed to create group.")
    }

  }




  useEffect(() => {
    if(!enrollmentId) return;

    const event = enrollmentConnected[enrollmentId];

    if(!event) return;

    setConnected(event);

  }, [enrollmentId, enrollmentConnected]);





  return (
    <main className="space-y-6">
      {/* Header */}
      <div>
        <button
          type="button"
          onClick={() => router.back()}
          className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] mb-4"
        >
          ← Back
        </button>



        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
          Add Server
        </h1>

        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Connect a Linux server to your monitoring dashboard.
        </p>
      </div>

      {/* Installation Card */}
      <div
        className="rounded-lg p-6 max-w-3xl"
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
        }}
      >
        <div className="mb-6">
          <h2 className="text-base font-medium text-[var(--text-primary)]">
            Connect a Linux server
          </h2>

          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Generate an enrollment token and run the installation command
            on your Linux server.
          </p>
        </div>




       {/* SERVER CONFIGURATION  */}

        <div className="mb-8 space-y-5">

          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Server configuration
            </h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Give your server a recognizable name and optionally organize it into a group.
            </p>
          </div>

          {/* Server Name */}
          <div className="space-y-2">
            <label
              htmlFor="serverName"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Server name
            </label>

            <input
              id="serverName"
              type="text"
              value={serverName}
              onChange={(e) => setServerName(e.target.value)}
              placeholder="e.g. Production API Server"
              maxLength={100}
              disabled={!!token}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 disabled:opacity-60"
            />

            <p className="text-xs text-[var(--text-secondary)]">
              Choose a name that helps you identify this server easily.
            </p>
          </div>

          {/* Server Group */}
          <div className="space-y-2">
            <label
              htmlFor="serverGroup"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Server group
              <span className="ml-2 text-xs font-normal text-[var(--text-secondary)]">
                Optional
              </span>
            </label>

            <select
              id="serverGroup"
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value)}
              disabled={!!token}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] disabled:opacity-60"
            >
              <option value="">No group</option>

              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>

            {selectedGroupId && (
              <div className="flex items-center gap-2 text-xs text-[var(--green)]">
                <Check size={13} />
                Server will be assigned to{" "}
                {groups.find((g) => g.id === selectedGroupId)?.name}
              </div>
            )}
          </div>

          {/* Create Group */}
          {!showCreateGroup ? (
            <button
              type="button"
              disabled={!!token}
              onClick={() => setShowCreateGroup(true)}
              className="inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)] hover:underline disabled:opacity-50"
            >
              <span className="text-lg">+</span>
              Create a new group
            </button>
          ) : (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-4 space-y-3">

              <div>
                <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                  Create server group
                </h4>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Create a group and select it for this server.
                </p>
              </div>

              <input
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleCreateGroup();
                  }
                }}
                placeholder="e.g. Production"
                maxLength={80}
                autoFocus
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateGroup(false);
                    setNewGroupName("");
                  }}
                  className="rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface)]"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleCreateGroup}
                  disabled={!newGroupName.trim()}
                  className="rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Create group
                </button>
              </div>
            </div>
          )}

          {groups.length > 0 && (
            <p className="text-xs text-[var(--text-secondary)]">
              {groups.length} group(s) available in this form.
            </p>
          )}

        </div>



        {/* Step 1 */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent)] text-white text-sm font-medium">
              1
            </span>

            <h3 className="text-sm font-medium">
              Generate enrollment token
            </h3>
          </div>

          {error && (
            <div className="mb-3 rounded-md bg-[var(--red-subtle)] p-3 text-sm text-[var(--red)]">
              {error}
            </div>
          )}

          {!token ?
            (
          <button
            type="button"
            disabled={loading}
            onClick={handleGenerateToken}
            className="rounded-md cursor-pointer bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            {loading ? "Generating..." : "Generate Token"}
          </button>
          ) : (
            <div className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-[var(--text-secondary)]">
                      Enrollment token
                  </p>

                  {/* Dynamic Copy Button */}
                  <button
                    type="button"
                    onClick={() => handleCopy(token, "token")}
                    className="flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                  >
                    {tokenCopied ? (
                      <>
                        <Check size={12} className="text-green-500" />
                        <span className="text-green-500">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <code className="break-all text-sm block font-mono bg-[var(--surface)] p-2 rounded border border-[var(--border)] mt-1">
                    {token}
                </code>
            </div>
          ) }
        </div>

        {/* Step 2 */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-3">
            <span className={`flex h-7 w-7 items-center justify-center rounded-full border text-sm font-medium
              ${installCommand ? "bg-[var(--accent)]" : "bg-[var(--surface)]"} border-[var(--border)]`}>
              2
            </span>

            <h3 className="text-sm font-medium">
              Install the monitoring agent
            </h3>
          </div>

          <p className="text-sm text-[var(--text-secondary)] mb-3">
            Run the following command on your Linux server:
          </p>

          <div
            className="rounded-md p-4 font-mono text-sm overflow-x-auto"
            style={{
              background: "var(--surface-2)",
              border: "1px solid var(--border)",
            }}
          >

            {installCommand ? (
              <>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs test-[var(--text-secondry)]">
                    Installation command:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(installCommand, "command")}
                    className="flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                  >
                    {commandCopied ? (
                      <>
                        <Check size={12} className="text-green-500" />
                        <span className="text-green-500">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded border border-[var(--border)] bg-[var(--surface)] p-3">
                  <code className="font-mono text-sm">
                    {installCommand}
                  </code>
               </pre>
              </>
            ) : ( <p className="text-sm text-[var(--text-secondary)]">
                    Generate a token first to see the installation command.
                  </p>
                )}
          </div>
        </div>

        {/* Step 3 */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-3">
            <span className={`flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] text-sm font-medium ${token && "bg-[var(--acent)]"}`}>
              3
            </span>

            <h3 className="text-sm font-medium">
              {connected ? "Server connected" : "Waiting for server"}
            </h3>
          </div>

          <div className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] p-4">
            <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  connected
                    ? "bg-[var(--green)]"
                    : "bg-[var(--yellow)] animate-pulse"
                }`}
              />

              <span>
                {!token
                  ? "Generate a token first"
                : connected
                  ? "The monitoring agent is connected and sending metrics."
                  : "Waiting for the monitoring agent to connect..."}
              </span>
            </div>

            {connected && (
              <div>
                <p className="mt-2 text-xs text-[var(--text-secondary)]">
                  Your server has been successfully connected to the monitoring
                  platform.

                </p>

                <button
                  type="button"
                  onClick={() => router.push(`/servers/${connected.serverId}`)}
                  className="mt-2 text-sm font-medium text-[var(--accent)] hover:underline"
                >
                  View server →
                </button>

              </div>


            )}
          </div>
        </div>

        <div
          className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] p-4"
        >
          <h3 className="mb-3 text-sm font-medium text-[var(--text-primary)]">
            Important
          </h3>

          <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
            <li>
              • The installation command requires sudo/root privileges.
            </li>

            <li>
              • This token is valid for 15 minutes. If it expires, generate a new token.
            </li>

            <li>
              • Keep the enrollment token private.
            </li>
          </ul>
        </div>
      </div>
    </main>
  );
}
