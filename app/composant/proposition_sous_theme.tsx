"use client";

import { useId, useState } from "react";

type PropositionSousThemeProps = {
    title: string;
    description: string;
    onRemove?: () => void;
};

export default function PropositionSousTheme({ title, description, onRemove }: PropositionSousThemeProps) {
    const [isOpen, setIsOpen] = useState(false);
    const descriptionId = useId();

    return (
        <section className={`proposition-sous-theme ${isOpen ? "open" : ""}`}>
            <div className="proposition-sous-theme-header">
                <button
                    type="button"
                    className="proposition-sous-theme-trigger"
                    aria-expanded={isOpen}
                    aria-controls={descriptionId}
                    onClick={() => setIsOpen((current) => !current)}
                >
                    <span className="proposition-sous-theme-title">{title}</span>
                    <span className="proposition-sous-theme-arrow" aria-hidden="true" />
                </button>

                {onRemove && (
                    <button
                        type="button"
                        className="proposition-sous-theme-remove"
                        aria-label={`Supprimer ${title}`}
                        onClick={onRemove}
                    >
                        x
                    </button>
                )}
            </div>

            <div
                id={descriptionId}
                className="proposition-sous-theme-content"
                hidden={!isOpen}
            >
                <p>{description}</p>
            </div>
        </section>
    );
}
