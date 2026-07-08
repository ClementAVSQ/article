"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import "../globals.css";

type InputProps = {
    onsubmit: (value: string) => void | Promise<void>;
    text: string;
};

export default function Input({ onsubmit, text }: InputProps) {
    const [value, setValue] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const statusText = isSubmitting ? "Envoi en cours..." : text;

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        setValue(e.target.value);
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (isSubmitting || !value.trim()) return;

        setIsSubmitting(true);
        try {
            await onsubmit(value);
            setValue("");
        } catch (error) {
            console.error("Erreur lors de la soumission:", error);
        } finally {
            setIsSubmitting(false);
        }
    };
    return (
        <form className="chat-form" onSubmit={handleSubmit}>
            <div className={`chat-box ${isSubmitting ? "submitting" : ""}`}>
                <input
                    className="chat-hidden-input"
                    type="text"
                    value={value}
                    onChange={handleChange}
                    aria-busy={isSubmitting}
                    disabled={isSubmitting}
                />
                <div className="chat-text" aria-live="polite">
                    {value || statusText}
                </div>
                <button className="chat-send" type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
                    <span className="chat-send-label">{isSubmitting ? "Envoi..." : "Envoyer"}</span>
                    {isSubmitting && (
                        <span className="chat-send-loader" aria-hidden="true">
                            <span />
                            <span />
                            <span />
                        </span>
                    )}
                </button>
            </div>
        </form>
    )
}
