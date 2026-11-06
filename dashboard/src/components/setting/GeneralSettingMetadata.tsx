
"use client";

import { useEffect, useState } from "react";
import { Save, Loader2, X, Plus, Server } from "lucide-react";
import { getMetaDataGeneralSetting, updateMetaDataGeneralSetting } from "@/lib/server-general-setting";

type Environment = "Production" | "Staging" | "Development";

interface ServerMetadataType {
    id: string;
    hostname: string;
    ip_address: string;
    display_name: string | null;
    description: string | null;
    environment: Environment | null;
    tags: string[];
}

interface Props {
    serverId: string;
}

export default function ServerMetadata({ serverId }: Props) {
    const [metadata, setMetadata] = useState<ServerMetadataType | null>(null);

    const [displayName, setDisplayName] = useState("");
    const [description, setDescription] = useState("");
    const [environment, setEnvironment] = useState<Environment | "">("");
    const [tags, setTags] = useState<string[]>([]);
    const [tagInput, setTagInput] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        async function fetchMetadata() {
            try {
                setLoading(true);

                const result = await getMetaDataGeneralSetting(serverId)

                // const result = response.data;

                setMetadata(result);
                setDisplayName(result.display_name ?? "");
                setDescription(result.description ?? "");
                setEnvironment(result.environment ?? "");
                setTags(result.tags ?? []);

            } catch (err) {
                console.error("Failed to fetch server metadata:", err);
                setError("Unable to load server metadata.");
            } finally {
                setLoading(false);
            }
        }

        fetchMetadata();
    }, [serverId]);

    const addTag = () => {
        const newTag = tagInput.trim();

        if (!newTag) return;

        if (tags.length >= 10) {
            setError("You can add a maximum of 10 tags.");
            return;
        }

        if (tags.some(tag => tag.toLowerCase() === newTag.toLowerCase())) {
            setError("This tag already exists.");
            return;
        }

        if (newTag.length > 30) {
            setError("Tags cannot exceed 30 characters.");
            return;
        }

        setTags(prev => [...prev, newTag]);
        setTagInput("");
        setError("");
    };

    const removeTag = (tagToRemove: string) => {
        setTags(prev => prev.filter(tag => tag !== tagToRemove));
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const updated = await updateMetaDataGeneralSetting(
                serverId,
                {
                    display_name: displayName.trim() || null,
                    description: description.trim() || null,
                    environment: environment || null,
                    tags,
                }
            );

            setMetadata(prev => prev ? { ...prev, ...updated } : prev);
            setSuccess("Server metadata updated successfully.");

        } catch (err: any) {
            console.error("Failed to update metadata:", err);

            setError(
                err.response?.data?.message ||
                "Failed to update server metadata."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="rounded-xl border border-[var(--border)] p-5">
                <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                    <Loader2 size={17} className="animate-spin" />
                    Loading server metadata...
                </div>
            </div>
        );
    }

    if (!metadata) {
        return (
            <div className="rounded-xl border border-[var(--border)] p-5">
                <p className="text-sm text-red-500">
                    {error || "Server metadata unavailable."}
                </p>
            </div>
        );
    }

    return (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-6">

            {/* Header */}
            <div className="flex items-center gap-3">
                <div className="rounded-lg bg-blue-500/10 p-2.5">
                    <Server size={21} className="text-blue-500" />
                </div>

                <div>
                    <h2 className="text-lg font-semibold">
                        Server Metadata
                    </h2>

                    <p className="text-sm text-[var(--text-secondary)]">
                        Manage server identity and environment information.
                    </p>
                </div>
            </div>

            {/* Read-only information */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label className="text-xs text-[var(--text-secondary)]">
                        Hostname
                    </label>

                    <div className="mt-2 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm">
                        {metadata.hostname}
                    </div>
                </div>

                <div>
                    <label className="text-xs text-[var(--text-secondary)]">
                        IP Address
                    </label>

                    <div className="mt-2 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm">
                        {metadata.ip_address}
                    </div>
                </div>
            </div>

            {/* Display Name */}
            <div>
                <label className="text-sm font-medium">
                    Display Name
                </label>

                <input
                    value={displayName}
                    onChange={e => setDisplayName(e.target.value)}
                    maxLength={100}
                    placeholder="Enter server display name"
                    className="mt-2 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />

                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Maximum 100 characters.
                </p>
            </div>

            {/* Description */}
            <div>
                <label className="text-sm font-medium">
                    Description
                </label>

                <textarea
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    maxLength={1000}
                    rows={3}
                    placeholder="Describe the purpose of this server..."
                    className="mt-2 w-full resize-none rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />

                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {description.length}/1000 characters
                </p>
            </div>

            {/* Environment */}
            <div>
                <label className="text-sm font-medium">
                    Environment
                </label>

                <select
                    value={environment}
                    onChange={e =>
                        setEnvironment(e.target.value as Environment | "")
                    }
                    className="mt-2 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                >
                    <option value="">Select environment</option>
                    <option value="Production">Production</option>
                    <option value="Staging">Staging</option>
                    <option value="Development">Development</option>
                </select>
            </div>

            {/* Tags */}
            <div>
                <label className="text-sm font-medium">
                    Server Tags
                </label>

                <div className="mt-2 flex gap-2">
                    <input
                        value={tagInput}
                        onChange={e => setTagInput(e.target.value)}
                        onKeyDown={e => {
                            if (e.key === "Enter") {
                                e.preventDefault();
                                addTag();
                            }
                        }}
                        maxLength={30}
                        placeholder="Add a tag..."
                        className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    />

                    <button
                        type="button"
                        onClick={addTag}
                        disabled={!tagInput.trim() || tags.length >= 10}
                        className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                        <Plus size={16} />
                        Add
                    </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                    {tags.map(tag => (
                        <span
                            key={tag}
                            className="flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1.5 text-xs text-blue-500"
                        >
                            {tag}

                            <button
                                type="button"
                                onClick={() => removeTag(tag)}
                                aria-label={`Remove ${tag}`}
                                className="hover:text-red-500"
                            >
                                <X size={13} />
                            </button>
                        </span>
                    ))}

                    {tags.length === 0 && (
                        <p className="text-xs text-[var(--text-secondary)]">
                            No tags added.
                        </p>
                    )}
                </div>

                <p className="mt-2 text-xs text-[var(--text-secondary)]">
                    Maximum 10 tags, 30 characters each.
                </p>
            </div>

            {/* Feedback */}
            {error && (
                <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">
                    {error}
                </p>
            )}

            {success && (
                <p className="rounded-lg bg-green-500/10 p-3 text-sm text-green-500">
                    {success}
                </p>
            )}

            {/* Save */}
            <div className="flex justify-end border-t border-[var(--border)] pt-4">
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
                >
                    {saving ? (
                        <Loader2 size={16} className="animate-spin" />
                    ) : (
                        <Save size={16} />
                    )}

                    {saving ? "Saving..." : "Save Changes"}
                </button>
            </div>

        </section>
    );
}
