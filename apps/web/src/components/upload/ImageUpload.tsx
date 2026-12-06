"use client";

import { ChangeEvent, useRef, useState } from "react";
import { uploadService } from "@/features/upload/upload.service";

interface ImageUploadProps {
    labels?: Record<"upload" | "uploading" | "preview" | "hint" | "formatError" | "sizeError" | "uploadError" | "remove", string>;
    value?: string;
    onChange: (imageUrl: string) => void;
    onRemove?: () => void;
    disabled?: boolean;
}

export default function ImageUpload({
    value,
    onChange,
    onRemove,
    disabled = false,
    labels,
}: ImageUploadProps) {
    const inputRef = useRef<HTMLInputElement>(null);

    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleFileChange = async (
        event: ChangeEvent<HTMLInputElement>
    ) => {
        const file = event.target.files?.[0];

        if (!file) {
            return;
        }

        setError(null);

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.type)) {
            setError(labels?.formatError ?? "Please select a JPG, PNG, or WebP image.");
            return;
        }

        const maxSize = 5 * 1024 * 1024;

        if (file.size > maxSize) {
            setError(labels?.sizeError ?? "The image must be smaller than 5 MB.");
            return;
        }

        try {
            setUploading(true);

            const imageUrl = await uploadService.uploadImage(file);

            onChange(imageUrl);
        } catch {
            setError(
                labels?.uploadError ?? "The image could not be uploaded. Please try again."
            );
        } finally {
            setUploading(false);

            if (inputRef.current) {
                inputRef.current.value = "";
            }
        }
    };

    const handleRemove = () => {
        setError(null);
        onRemove?.();
    };

    return (
        <div className="space-y-3">
            {value ? (
                <div className="relative overflow-hidden rounded-xl border border-veci-divider bg-veci-subtle">
                    <img
                        src={value}
                        alt={labels?.preview ?? "Uploaded preview"}
                        className="h-64 w-full object-cover"
                    />

                    {!uploading && (
                        <button
                            type="button"
                            onClick={handleRemove}
                            disabled={disabled}
                            className="absolute right-3 top-3 rounded-lg bg-black/70 px-3 py-2 text-sm font-medium text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
                        >{labels?.remove ?? "Remove"}</button>
                    )}

                    {uploading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                            <div className="flex items-center gap-3 rounded-lg bg-veci-surface px-4 py-3 text-sm font-medium text-veci-text">
                                <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-[#FF7A00]" />
                                {labels?.uploading ?? "Uploading..."}
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    disabled={disabled || uploading}
                    className="flex h-64 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-veci-border bg-veci-subtle px-6 text-center transition hover:border-veci-action hover:bg-veci-surface disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {uploading ? (
                        <>
                            <div className="mb-3 h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-[#FF7A00]" />
                            <span className="text-sm font-medium text-veci-text">
                                {labels?.uploading ?? "Uploading image..."}
                            </span>
                        </>
                    ) : (
                        <>
                            <span className="mb-2 text-3xl">📷</span>

                            <span className="text-sm font-semibold text-veci-text">
                                {labels?.upload ?? "Upload an image"}
                            </span>

                            <span className="mt-1 text-xs text-veci-muted">
                                {labels?.hint ?? "JPG, PNG or WebP · Max 5 MB"}
                            </span>
                        </>
                    )}
                </button>
            )}

            <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                disabled={disabled || uploading}
                className="hidden"
            />

            {error && (
                <p className="text-sm text-red-600">
                    {error}
                </p>
            )}
        </div>
    );
}