"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Chips from "./chips";

type PropositionThemeProps = {
    title: string;
    keywords: string[];
};

const VISIBLE_KEYWORDS_COUNT = 10;

export default function PropositionTheme({ title, keywords }: PropositionThemeProps) {
    const router = useRouter();
    const [localKeywords, setLocalKeywords] = useState<string[]>(keywords);
    const [expanded, setExpanded] = useState(false);
    const [newKeyword, setNewKeyword] = useState("");
    const [isOpeningArticle, setIsOpeningArticle] = useState(false);

    const visibleKeywords = expanded ? localKeywords : localKeywords.slice(0, VISIBLE_KEYWORDS_COUNT);
    const canToggle = localKeywords.length > VISIBLE_KEYWORDS_COUNT;
    const remainingCount = localKeywords.length;

    const handleRemove = (index: number) => {
        setLocalKeywords((prev) => prev.filter((_, idx) => idx !== index));
    };

    const handleAddKeyword = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const trimmed = newKeyword.trim();
        if (!trimmed) return;
        if (localKeywords.includes(trimmed)) {
            setNewKeyword("");
            return;
        }
        setLocalKeywords((prev) => [...prev, trimmed]);
        setNewKeyword("");
        setExpanded(true);
    };

    const goToArticle = () => {
        if (isOpeningArticle) return;

        setIsOpeningArticle(true);
        const params = new URLSearchParams();

        params.set("title", title);
        localKeywords.forEach((keyword) => {
            const trimmedKeyword = keyword.trim();

            if (trimmedKeyword) {
                params.append("keywords", trimmedKeyword);
            }
        });

        window.setTimeout(() => {
            router.push(`/article_creator?${params.toString()}`);
        }, 220);
    };

    return (
        <div className={`proposition-theme ${isOpeningArticle ? "opening" : ""}`}>
            <div className="proposition-theme-header">
                <h2
                    style={{ width: "100%" }}
                    onClick={goToArticle}
                    aria-busy={isOpeningArticle}
                    className={isOpeningArticle ? "proposition-theme-title opening" : "proposition-theme-title"}
                >
                    {title}
                </h2>
                {canToggle && (
                    <button
                        type="button"
                        className={`keyword-toggle ${expanded ? "expanded" : ""}`}
                        disabled={isOpeningArticle}
                        onClick={() => setExpanded((prev) => !prev)}
                    >
                        <span>{expanded ? "Masquer les mots-cles" : `Voir tous les mots-cles (${remainingCount})`}</span>
                        <span className="arrow">▼</span>
                    </button>
                )}
            </div>

            <div className="keywords">
                {visibleKeywords.map((keyword, idx) => (
                    <Chips
                        key={`${keyword}-${idx}`}
                        text={keyword}
                        onRemove={() => handleRemove(idx)}
                    />
                ))}
            </div>

            <form className="keyword-add-form" onSubmit={handleAddKeyword}>
                <input
                    className="keyword-add-input"
                    value={newKeyword}
                    onChange={(event) => setNewKeyword(event.target.value)}
                    disabled={isOpeningArticle}
                    placeholder="Ajouter un mot clé"
                />
                <button className="keyword-add-button" type="submit" disabled={isOpeningArticle || !newKeyword.trim()}>
                    Ajouter
                </button>
            </form>
            {isOpeningArticle && (
                <div className="proposition-theme-loader" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                </div>
            )}
        </div>
    );
}
