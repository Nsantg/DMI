"use client";

import { useRef, useEffect, useState } from "react";

interface SignatureCanvasProps {
    label: string;
    existingSignature?: string | null;
    onSave: (base64: string) => Promise<void>;
    disabled?: boolean;
}

export default function SignatureCanvas({
                                            label,
                                            existingSignature,
                                            onSave,
                                            disabled = false,
                                        }: SignatureCanvasProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const isDrawing = useRef(false);
    const [isEmpty, setIsEmpty] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState("");

    // Si ya hay firma guardada, la mostramos
    useEffect(() => {
        if (existingSignature && canvasRef.current) {
            const canvas = canvasRef.current;
            const ctx = canvas.getContext("2d");
            if (!ctx) return;
            const img = new Image();
            img.onload = () => {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                setIsEmpty(false);
                setSaved(true);
            };
            img.src = existingSignature;
        }
    }, [existingSignature]);

    const getPos = (e: MouseEvent | TouchEvent, canvas: HTMLCanvasElement) => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        if ("touches" in e) {
            return {
                x: (e.touches[0].clientX - rect.left) * scaleX,
                y: (e.touches[0].clientY - rect.top) * scaleY,
            };
        }
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY,
        };
    };

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        const startDraw = (e: MouseEvent | TouchEvent) => {
            if (disabled) return;
            e.preventDefault();
            isDrawing.current = true;
            const pos = getPos(e, canvas);
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
            setSaved(false);
        };

        const draw = (e: MouseEvent | TouchEvent) => {
            if (!isDrawing.current || disabled) return;
            e.preventDefault();
            const pos = getPos(e, canvas);
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
            setIsEmpty(false);
        };

        const stopDraw = () => {
            isDrawing.current = false;
        };

        canvas.addEventListener("mousedown", startDraw);
        canvas.addEventListener("mousemove", draw);
        canvas.addEventListener("mouseup", stopDraw);
        canvas.addEventListener("mouseleave", stopDraw);
        canvas.addEventListener("touchstart", startDraw, { passive: false });
        canvas.addEventListener("touchmove", draw, { passive: false });
        canvas.addEventListener("touchend", stopDraw);

        return () => {
            canvas.removeEventListener("mousedown", startDraw);
            canvas.removeEventListener("mousemove", draw);
            canvas.removeEventListener("mouseup", stopDraw);
            canvas.removeEventListener("mouseleave", stopDraw);
            canvas.removeEventListener("touchstart", startDraw);
            canvas.removeEventListener("touchmove", draw);
            canvas.removeEventListener("touchend", stopDraw);
        };
    }, [disabled]);

    const handleClear = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setIsEmpty(true);
        setSaved(false);
        setError("");
    };

    const handleSave = async () => {
        const canvas = canvasRef.current;
        if (!canvas || isEmpty) return;
        setSaving(true);
        setError("");
        try {
            const base64 = canvas.toDataURL("image/png");
            await onSave(base64);
            setSaved(true);
        } catch (e: unknown) {
            setError(e instanceof Error ? e.message : "Failed to save signature");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="flex flex-col gap-2">
            <p className="text-xs text-gray-500 font-medium">{label}</p>

            <div className={`rounded-lg border-2 ${saved ? "border-green-300 bg-green-50" : "border-dashed border-gray-300 bg-gray-50"} overflow-hidden`}>
                <canvas
                    ref={canvasRef}
                    width={500}
                    height={160}
                    className={`w-full touch-none ${disabled ? "opacity-60 cursor-not-allowed" : "cursor-crosshair"}`}
                    style={{ display: "block" }}
                />
            </div>

            {!disabled && (
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={handleClear}
                        className="flex-1 h-8 rounded-md border border-gray-200 text-xs text-gray-600 hover:bg-gray-50 transition-colors"
                    >
                        Clear
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={isEmpty || saving}
                        className="flex-1 h-8 rounded-md bg-blue-600 text-xs text-white hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                        {saving ? "Saving…" : saved ? "✓ Saved" : "Save Signature"}
                    </button>
                </div>
            )}

            {error && <p className="text-xs text-red-500">{error}</p>}
        </div>
    );
}