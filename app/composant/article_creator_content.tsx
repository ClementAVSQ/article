"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FinalArticle, FinalArticleSource } from "../lib/final_article";
import type { SousTheme } from "../lib/sous_themes";
import Chips from "./chips";
import Input from "./input";
import MarkdownRenderer from "./markdown_renderer";
import PropositionSousTheme from "./proposition_sous_theme";

type ArticleCreatorContentProps = {
    title: string;
    keywords: string[];
    subThemes: SousTheme[];
    subThemesError?: string | null;
};

type ThemeItem = SousTheme & {
    id: string;
};

const VISIBLE_KEYWORDS_COUNT = 10;
const ARTICLE_CREATOR_STORAGE_KEY = "article-creator-state";

function createThemeItems(subThemes: SousTheme[], source: string): ThemeItem[] {
    return subThemes.map((subTheme, index) => ({
        ...subTheme,
        id: `${source}-${index}-${subTheme.title.trim().toLowerCase()}`,
    }));
}

function createArticleCreatorStorageId(title: string, keywords: string[]) {
    return [title.trim().toLowerCase(), ...keywords.map((keyword) => keyword.trim().toLowerCase())].join("::");
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isSousTheme(value: unknown): value is SousTheme {
    return isRecord(value) && typeof value.title === "string" && typeof value.description === "string";
}

function isFinalArticleSource(value: unknown): value is FinalArticleSource {
    return (
        isRecord(value) &&
        typeof value.title === "string" &&
        typeof value.url === "string" &&
        typeof value.usedFor === "string"
    );
}

function isFinalArticle(value: unknown): value is FinalArticle {
    return (
        isRecord(value) &&
        typeof value.copyPasteText === "string" &&
        Array.isArray(value.sources) &&
        value.sources.every(isFinalArticleSource)
    );
}

type PersistedArticleCreatorEntry = {
    title: string;
    keywords: string[];
    subThemes: SousTheme[];
    selectedRole: string;
    finalArticle: FinalArticle | null;
};

type PersistedArticleCreatorState = {
    entries: Record<string, PersistedArticleCreatorEntry>;
};

function isPersistedArticleCreatorEntry(value: unknown): value is PersistedArticleCreatorEntry {
    return (
        isRecord(value) &&
        typeof value.title === "string" &&
        Array.isArray(value.keywords) &&
        value.keywords.every((keyword) => typeof keyword === "string") &&
        Array.isArray(value.subThemes) &&
        value.subThemes.every(isSousTheme) &&
        typeof value.selectedRole === "string" &&
        (value.finalArticle === null || isFinalArticle(value.finalArticle))
    );
}

function readPersistedArticleCreatorState() {
    if (typeof window === "undefined") {
        return { entries: {} } satisfies PersistedArticleCreatorState;
    }

    const rawState = window.localStorage.getItem(ARTICLE_CREATOR_STORAGE_KEY);

    if (!rawState) {
        return { entries: {} } satisfies PersistedArticleCreatorState;
    }

    try {
        const parsedState: unknown = JSON.parse(rawState);

        if (!isRecord(parsedState) || !isRecord(parsedState.entries)) {
            window.localStorage.removeItem(ARTICLE_CREATOR_STORAGE_KEY);
            return { entries: {} } satisfies PersistedArticleCreatorState;
        }

        const entries = Object.entries(parsedState.entries).reduce<Record<string, PersistedArticleCreatorEntry>>(
            (currentEntries, [key, entry]) => {
                if (isPersistedArticleCreatorEntry(entry)) {
                    currentEntries[key] = entry;
                }

                return currentEntries;
            },
            {}
        );

        return { entries } satisfies PersistedArticleCreatorState;
    } catch (error) {
        console.error("Impossible de relire l'etat local de l'article.", error);
        window.localStorage.removeItem(ARTICLE_CREATOR_STORAGE_KEY);
        return { entries: {} } satisfies PersistedArticleCreatorState;
    }
}

function readPersistedArticleCreatorEntry(storageId: string) {
    return readPersistedArticleCreatorState().entries[storageId] ?? null;
}

function writePersistedArticleCreatorEntry(storageId: string, entry: PersistedArticleCreatorEntry) {
    if (typeof window === "undefined") {
        return;
    }

    const persistedState = readPersistedArticleCreatorState();

    persistedState.entries[storageId] = entry;
    window.localStorage.setItem(ARTICLE_CREATOR_STORAGE_KEY, JSON.stringify(persistedState));
}

export default function ArticleCreatorContent({
    title,
    keywords,
    subThemes,
    subThemesError,
}: ArticleCreatorContentProps) {
    const articleStorageId = createArticleCreatorStorageId(title, keywords);
    const hasRestoredPersistedStateRef = useRef(false);
    const [showAllKeywords, setShowAllKeywords] = useState(false);
    const [themeItems, setThemeItems] = useState<ThemeItem[]>(() =>
        createThemeItems(subThemes, "initial")
    );
    const [selectedRole, setSelectedRole] = useState("");
    const [isRegenerating, setIsRegenerating] = useState(false);
    const [generationError, setGenerationError] = useState<string | null>(null);
    const [generationInfo, setGenerationInfo] = useState<string | null>(null);
    const [isGeneratingFinalArticle, setIsGeneratingFinalArticle] = useState(false);
    const [finalArticleError, setFinalArticleError] = useState<string | null>(null);
    const [finalArticle, setFinalArticle] = useState<FinalArticle | null>(null);
    const visibleKeywords = showAllKeywords ? keywords : keywords.slice(0, VISIBLE_KEYWORDS_COUNT);
    const hiddenKeywordsCount = Math.max(keywords.length - VISIBLE_KEYWORDS_COUNT, 0);

    useLayoutEffect(() => {
        hasRestoredPersistedStateRef.current = false;

        const persistedEntry = readPersistedArticleCreatorEntry(articleStorageId);

        hasRestoredPersistedStateRef.current = true;

        if (persistedEntry) {
            setThemeItems(createThemeItems(persistedEntry.subThemes, "stored"));
            setSelectedRole(persistedEntry.selectedRole);
            setFinalArticle(persistedEntry.finalArticle);
            return;
        }

        writePersistedArticleCreatorEntry(articleStorageId, {
            title,
            keywords,
            subThemes,
            selectedRole: "",
            finalArticle: null,
        });
    }, [articleStorageId, keywords, subThemes, title]);

    useEffect(() => {
        if (!hasRestoredPersistedStateRef.current) {
            return;
        }

        writePersistedArticleCreatorEntry(articleStorageId, {
            title,
            keywords,
            subThemes: themeItems.map(({ title: themeTitle, description }) => ({
                title: themeTitle,
                description,
            })),
            selectedRole,
            finalArticle,
        });
    }, [articleStorageId, finalArticle, keywords, selectedRole, themeItems, title]);

    const handleRemoveSubTheme = (idToRemove: string) => {
        setThemeItems((currentThemeItems) =>
            currentThemeItems.filter((themeItem) => themeItem.id !== idToRemove)
        );
    };

    const appendSubThemes = (newSubThemes: SousTheme[]) => {
        setThemeItems((currentThemeItems) => [
            ...currentThemeItems,
            ...createThemeItems(newSubThemes, `generated-${Date.now()}`),
        ]);
    };

    const handleRegenerateSubThemes = async () => {
        setIsRegenerating(true);
        setGenerationError(null);
        setGenerationInfo(null);

        const themes = themeItems.map(({ title: themeTitle, description }) => ({
            title: themeTitle,
            description,
        }));

        try {
            const res = await fetch("/api/sous-themes", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    articleTheme: title,
                    title,
                    keywords,
                    role: selectedRole || undefined,
                    themes,
                    previousTitles: themes.map((theme) => theme.title),
                }),
            });

            const data = (await res.json()) as {
                subThemes?: SousTheme[];
                error?: string | null;
            };

            if (!res.ok || data.error) {
                throw new Error(data.error ?? "Impossible de generer de nouveaux sous-themes.");
            }

            const newSubThemes = (data.subThemes ?? []).filter(
                (subTheme) => subTheme.title.trim() && subTheme.description.trim()
            );

            if (newSubThemes.length === 0) {
                setGenerationInfo("La generation n'a retourne aucun nouveau sous-theme.");
                return;
            }

            appendSubThemes(newSubThemes);
        } catch (error) {
            setGenerationError(
                error instanceof Error ? error.message : "Impossible de generer de nouveaux sous-themes."
            );
        } finally {
            setIsRegenerating(false);
        }
    };

    const handleGenerateFinalArticle = async (value: string) => {
        const role = value.trim();
        if (!role) return;

        setSelectedRole(role);
        setIsGeneratingFinalArticle(true);
        setFinalArticleError(null);

        const themes = themeItems.map(({ title: themeTitle, description }) => ({
            title: themeTitle,
            description,
        }));

        try {
            const res = await fetch("/api/final-article", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    articleTheme: title,
                    title,
                    keywords,
                    role,
                    themes,
                }),
            });

            const data = (await res.json()) as {
                article?: FinalArticle | null;
                error?: string | null;
            };

            if (!res.ok || data.error || !data.article) {
                throw new Error(data.error ?? "Impossible de generer le rendu final.");
            }

            setFinalArticle(data.article);
        } catch (error) {
            setFinalArticleError(
                error instanceof Error ? error.message : "Impossible de generer le rendu final."
            );
        } finally {
            setIsGeneratingFinalArticle(false);
        }
    };

    return (
        <main className="article-creator-page">
            <section className="article-creator-hero">
                <div className="article-creator-kicker">Brief article</div>
                <h1 className="article-creator-title">{title}</h1>
            </section>

            <section className="article-keywords-panel" aria-labelledby="article-keywords-title">
                <div className="article-panel-header">
                    <div>
                        <p className="article-panel-label">Selection</p>
                        <h2 id="article-keywords-title">Mots-cles</h2>
                    </div>

                    {hiddenKeywordsCount > 0 && (
                        <button
                            type="button"
                            className="article-keywords-toggle"
                            aria-expanded={showAllKeywords}
                            onClick={() => setShowAllKeywords((current) => !current)}
                        >
                            {showAllKeywords ? "Voir moins" : `Voir tous les mots-cles (${keywords.length})`}
                        </button>
                    )}
                </div>

                {visibleKeywords.length > 0 ? (
                    <div className="article-keywords-list">
                        {visibleKeywords.map((keyword, index) => (
                            <Chips key={`${keyword}-${index}`} text={keyword} className="article-chip" />
                        ))}
                    </div>
                ) : (
                    <p className="article-empty-state">Aucun mot-cle recu.</p>
                )}
            </section>

            <section className="article-subthemes-panel" aria-labelledby="article-subthemes-title">
                <div className="article-panel-header">
                    <div>
                        <p className="article-panel-label">Plan editorial</p>
                        <h2 id="article-subthemes-title">Sous-themes proposes</h2>
                    </div>

                    <button
                        type="button"
                        className="article-regenerate-button"
                        onClick={handleRegenerateSubThemes}
                        disabled={isRegenerating}
                    >
                        <span className="article-regenerate-icon" aria-hidden="true">
                            &#8635;
                        </span>
                        {isRegenerating ? "Generation..." : "Regenerer"}
                    </button>
                </div>

                {generationError && <p className="article-feedback error">{generationError}</p>}
                {generationInfo && <p className="article-feedback">{generationInfo}</p>}

                {themeItems.length > 0 ? (
                    <div className="article-subthemes-list">
                        {themeItems.map((themeItem) => (
                            <PropositionSousTheme
                                key={themeItem.id}
                                title={themeItem.title}
                                description={themeItem.description}
                                onRemove={() => handleRemoveSubTheme(themeItem.id)}
                            />
                        ))}
                    </div>
                ) : (
                    <p className="article-empty-state">
                        {subThemesError ?? "Tous les sous-themes ont ete supprimes."}
                    </p>
                )}
            </section>

            {selectedRole && (
                <p className="article-feedback">
                    Role selectionne: {selectedRole}
                </p>
            )}
            {finalArticleError && <p className="article-feedback error">{finalArticleError}</p>}
            <Input
                text={isGeneratingFinalArticle ? "generation du rendu final..." : "quel doit etre le role de l'ia?"}
                onsubmit={handleGenerateFinalArticle}
            />

            {finalArticle && (
                <section className="article-final-panel" aria-labelledby="article-final-title">
                    <div className="article-panel-header">
                        <div>
                            <p className="article-panel-label">Rendu final</p>
                            <h2 id="article-final-title">Texte pret a copier-coller</h2>
                        </div>
                    </div>

                    <MarkdownRenderer
                        markdown={finalArticle.copyPasteText}
                        className="article-final-markdown"
                    />

                    <details className="article-final-raw">
                        <summary>Voir le Markdown brut</summary>
                        <pre className="article-final-copy">{finalArticle.copyPasteText}</pre>
                    </details>
                </section>
            )}
        </main>
    );
}
