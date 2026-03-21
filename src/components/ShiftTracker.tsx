"use client";

import { useState, useEffect, useCallback } from "react";

type ShiftState = "loading" | "no_shift" | "open" | "error";

interface Shift {
    id: string;
    startedAt: string;
    startLat: number;
    startLng: number;
}

export default function ShiftTracker() {
    const [state, setState] = useState<ShiftState>("loading");
    const [shift, setShift] = useState<Shift | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
    const [showLocationModal, setShowLocationModal] = useState(false);
    const [pendingAction, setPendingAction] = useState<"start" | "end" | null>(null);
    const [permissionState, setPermissionState] = useState<"granted" | "denied" | "prompt" | "unsupported" | null>(null);

    const fetchCurrentShift = useCallback(async () => {
        try {
            const res = await fetch("/api/shifts/current");
            if (res.status === 401) { setState("error"); return; }
            const data = await res.json();
            setShift(data.shift);
            setState(data.shift ? "open" : "no_shift");
        } catch {
            setState("error");
        }
    }, []);

    useEffect(() => {
        fetchCurrentShift();
    }, [fetchCurrentShift]);

    const getLocation = (): Promise<{ lat: number; lng: number; accuracy: number }> => {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error("Geolocation not supported"));
                return;
            }
            navigator.geolocation.getCurrentPosition(
                (pos) => resolve({
                    lat: pos.coords.latitude,
                    lng: pos.coords.longitude,
                    accuracy: pos.coords.accuracy,
                }),
                (err) => {
                    if (err.code === err.PERMISSION_DENIED) reject(new Error("PERMISSION_DENIED"));
                    else reject(new Error("LOCATION_ERROR"));
                },
                { enableHighAccuracy: true, timeout: 10000 }
            );
        });
    };

    const checkPermission = async () => {
        if (!("permissions" in navigator)) {
            setPermissionState("unsupported");
            return "unsupported" as const;
        }
        try {
            const status = await navigator.permissions.query({
                name: "geolocation" as PermissionName,
            });
            setPermissionState(status.state);
            return status.state as "granted" | "denied" | "prompt";
        } catch {
            setPermissionState("unsupported");
            return "unsupported" as const;
        }
    };

    const requestLocationAnd = async (action: "start" | "end") => {
        setIsSubmitting(true);
        setMessage(null);
        try {
            const location = await getLocation();
            const res = await fetch(action === "start" ? "/api/shifts/start" : "/api/shifts/end", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(location),
            });

            if (res.status === 401) { setMessage({ text: "Session expired. Please log in again.", type: "error" }); return; }
            if (res.status === 403) { setMessage({ text: "You don't have permission for this action.", type: "error" }); return; }
            if (res.status === 409) {
                setMessage({ text: action === "start" ? "You already have an active shift." : "No active shift to end.", type: "error" });
                return;
            }
            if (!res.ok) {
                setMessage({ text: action === "start" ? "Could not start shift. Try again." : "Could not end shift. Try again.", type: "error" });
                return;
            }

            if (action === "start") {
                const data = await res.json();
                setShift(data);
                setState("open");
                setMessage({ text: "Shift started successfully.", type: "success" });
            } else {
                setShift(null);
                setState("no_shift");
                setMessage({ text: "Shift ended successfully.", type: "success" });
            }
        } catch (err: unknown) {
            if (err instanceof Error && err.message === "PERMISSION_DENIED") {
                setPermissionState("denied");
                setMessage({ text: "Location permission denied. Please enable GPS to continue.", type: "error" });
            } else {
                setMessage({ text: "Could not get your location. Try again.", type: "error" });
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const openLocationModalIfNeeded = async (action: "start" | "end") => {
        const state = await checkPermission();
        if (state === "granted") {
            await requestLocationAnd(action);
            return;
        }
        setPendingAction(action);
        setShowLocationModal(true);
    };

    const formatTime = (iso: string) =>
        new Date(iso).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

    return (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Work Shift</h2>

            {/* Status */}
            <div className="flex items-center gap-3 mb-5">
                {state === "loading" && (
                    <span className="flex items-center gap-2 text-sm text-gray-500">
            <span className="h-2.5 w-2.5 rounded-full bg-gray-300 animate-pulse" />
            Loading status...
          </span>
                )}
                {state === "no_shift" && (
                    <span className="flex items-center gap-2 text-sm text-gray-600">
            <span className="h-2.5 w-2.5 rounded-full bg-gray-400" />
            No active shift
          </span>
                )}
                {state === "open" && shift && (
                    <span className="flex items-center gap-2 text-sm text-green-700 font-medium">
            <span className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse" />
            Shift active since {formatTime(shift.startedAt)}
          </span>
                )}
                {state === "error" && (
                    <span className="flex items-center gap-2 text-sm text-red-600">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
            Error loading shift status
          </span>
                )}
            </div>

            {/* Message */}
            {message && (
                <div
                    className={`mb-4 px-4 py-3 rounded-lg text-sm ${
                        message.type === "success"
                            ? "bg-green-50 text-green-700 border border-green-200"
                            : "bg-red-50 text-red-700 border border-red-200"
                    }`}
                >
                    {message.text}
                </div>
            )}

            {/* Action Button */}
            {state === "no_shift" && (
                <button
                    onClick={() => openLocationModalIfNeeded("start")}
                    disabled={isSubmitting}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-medium rounded-lg transition-colors text-sm"
                >
                    {isSubmitting ? (
                        <>
                            <span className="h-4 w-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                            Getting location...
                        </>
                    ) : (
                        <>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Start Shift
                        </>
                    )}
                </button>
            )}

            {state === "open" && (
                <button
                    onClick={() => openLocationModalIfNeeded("end")}
                    disabled={isSubmitting}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-medium rounded-lg transition-colors text-sm"
                >
                    {isSubmitting ? (
                        <>
                            <span className="h-4 w-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                            Getting location...
                        </>
                    ) : (
                        <>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0zM9 10h.01M15 10h.01M9.5 15a3.5 3.5 0 005 0" />
                            </svg>
                            End Shift
                        </>
                    )}
                </button>
            )}

            {showLocationModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/40" onClick={() => setShowLocationModal(false)} />
                    <div className="relative z-10 w-full max-w-sm rounded-xl bg-white p-6 shadow-2xl">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">We need your location</h3>
                        <p className="text-sm text-gray-600 mb-4">
                            To register your shift, we need your current location.
                        </p>
                        {(permissionState === "denied" || permissionState === "unsupported") && (
                            <p className="text-xs text-gray-500 mb-4">
                                If the permission prompt does not appear, enable location access in your browser settings.
                            </p>
                        )}
                        {permissionState === "prompt" && (
                            <p className="text-xs text-gray-500 mb-4">
                                If the permission prompt does not appear, enable location access in your browser settings.
                            </p>
                        )}
                        <div className="flex gap-2">
                            <button
                                type="button"
                                className="flex-1 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                onClick={() => setShowLocationModal(false)}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                                onClick={async () => {
                                    const action = pendingAction;
                                    setShowLocationModal(false);
                                    setPendingAction(null);
                                    if (action) {
                                        await requestLocationAnd(action);
                                    }
                                }}
                            >
                                Allow
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
