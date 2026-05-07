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
            <div className="chat-box">
                <input
                    className="chat-hidden-input"
                    type="text"
                    value={value}
                    onChange={handleChange}
                />
                <div className="chat-text">
                    {value || text}
                </div>
                <button className="chat-send" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Envoi..." : "Envoyer"}
                </button>
            </div>
        </form>
    )
}
