import NotificationPreferences from "@/components/setting/NotificationPreferences";

export default function NotificationSettingsPage() {
    return (
        <div className="mx-auto w-full max-w-4xl space-y-6 p-6">
            <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)] shadow-sm">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                    </svg>
                </div>
                <div>
                    <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                        Notification Preferences
                    </h1>
                    <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
                        Choose which server telemetry alerts trigger email notifications.
                    </p>
                </div>
            </div>

            <NotificationPreferences />
        </div>
    );
}
