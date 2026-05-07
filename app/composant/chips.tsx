"use client";

import "../globals.css";

type ChipsProps = {
    text: string;
    onRemove?: () => void;
    className?: string;
};

export default function Chips({ text, onRemove, className = "" }: ChipsProps) {
    return (
        <span className={`chip ${className}`}>
            {text}
            {onRemove ? (
                <button className="chip-remove" type="button" onClick={onRemove} aria-label={`Supprimer ${text}`}>
                    ×
                </button>
            ) : null}
        </span>
    );
}
