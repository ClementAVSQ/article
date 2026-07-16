"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import "../globals.css";

type InputProps = {
    onsubmit: (value: string) => void | Promise<void>;
    text: string;
};

export default function Input({ onsubmit, text }: InputProps) {
    const [value, setValue] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false);
    const textAreaRef = useRef<HTMLTextAreaElement | null>(null);
    const statusText = isSubmitting ? "Envoi en cours..." : text;

    const resizeTextArea = () => {
        const textArea = textAreaRef.current;

        if (!textArea) {
            return;
        }

        textArea.style.height = "0px";
        textArea.style.height = `${textArea.scrollHeight}px`;

        const computedStyle = window.getComputedStyle(textArea);
        const lineHeight = Number.parseFloat(computedStyle.lineHeight);
        const verticalPadding =
            Number.parseFloat(computedStyle.paddingTop) + Number.parseFloat(computedStyle.paddingBottom);

        setIsExpanded(textArea.scrollHeight > lineHeight + verticalPadding + 2);
    };

    useEffect(() => {
        resizeTextArea();
    }, [value]);

    const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
        setValue(e.target.value);
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (isSubmitting || !value.trim()) return;

        setIsSubmitting(true);
        try {
            await onsubmit(value);
            setValue("");
            setIsExpanded(false);
            resizeTextArea();
        } catch (error) {
            console.error("Erreur lors de la soumission:", error);
        } finally {
            setIsSubmitting(false);
        }
    };
    return (
        <form className="chat-form" onSubmit={handleSubmit}>
            <div className={`chat-box ${isSubmitting ? "submitting" : ""} ${isExpanded ? "expanded" : ""}`}>
                <textarea
                    ref={textAreaRef}
                    className="chat-input"
                    value={value}
                    onChange={handleChange}
                    placeholder={statusText}
                    aria-busy={isSubmitting}
                    disabled={isSubmitting}
                    rows={1}
                />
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
