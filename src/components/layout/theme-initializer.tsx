"use client";

import { useEffect } from "react";
import { applyThemeToDocument, loadPreferences, PREFERENCES_EVENT, PreferencesState } from "@/lib/preferences";

export function ThemeInitializer() {
    useEffect(() => {
        const prefs = loadPreferences();
        applyThemeToDocument(prefs.themeId);

        const handleUpdate = (e: Event) => {
            const customEvent = e as CustomEvent<PreferencesState>;
            if (customEvent.detail?.themeId) {
                applyThemeToDocument(customEvent.detail.themeId);
            } else {
                const refreshed = loadPreferences();
                applyThemeToDocument(refreshed.themeId);
            }
        };

        const handleStorage = (e: StorageEvent) => {
            if (e.key === "rv69_preferences") {
                const refreshed = loadPreferences();
                applyThemeToDocument(refreshed.themeId);
            }
        };

        window.addEventListener(PREFERENCES_EVENT, handleUpdate);
        window.addEventListener("storage", handleStorage);

        return () => {
            window.removeEventListener(PREFERENCES_EVENT, handleUpdate);
            window.removeEventListener("storage", handleStorage);
        };
    }, []);

    return null;
}
