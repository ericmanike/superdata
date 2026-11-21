"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

export default function CopyButton({
    text,
    prefix = "",
    className = "",
    truncateLength,
}: {
    text?: string;
    prefix?: string;
    className?: string;
    truncateLength?: number;
}) {
    const [copied, setCopied] = useState(false);

    if (!text) return null;

    const displayId = truncateLength && text.length > truncateLength
        ? `${text.substring(0, truncateLength)}...`
        : text.length > 50
        ? `${text.substring(0, 47)}...`
        : text;

    const handleCopy = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <span className={`inline-flex items-center gap-1 ${className}`} title={text}>
            {prefix && <span>{prefix}</span>}
            <span className="font-mono">{displayId}</span>
            <button
                type="button"
                onClick={handleCopy}
                className="p-1 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded transition-colors text-zinc-500 hover:text-zinc-900 cursor-pointer"
                title={`Copy ${text}`}
            >
                {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
            </button>
        </span>
    );
}
