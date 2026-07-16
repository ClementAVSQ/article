"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import "./globals.css";
import Input from "./composant/input";
import PropositionTheme from "./composant/proposition_theme";

type ArticleIdea = {
  title: string;
  keywords: string[];
};

type SeoArticleIdeasResponse = {
  results: ArticleIdea[];
  error?: string;
};

const ARTICLE_IDEAS_STORAGE_KEY = "article-ideas-results";

function isArticleIdea(value: unknown): value is ArticleIdea {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as { title?: unknown; keywords?: unknown };

  return (
    typeof candidate.title === "string" &&
    Array.isArray(candidate.keywords) &&
    candidate.keywords.every((keyword) => typeof keyword === "string")
  );
}

function isPersistedArticleIdeasResponse(value: unknown): value is SeoArticleIdeasResponse {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as { results?: unknown; error?: unknown };

  return (
    Array.isArray(candidate.results) &&
    candidate.results.every(isArticleIdea) &&
    (candidate.error === undefined || typeof candidate.error === "string")
  );
}

function readStoredArticleIdeas(): SeoArticleIdeasResponse | null {
  if (typeof window === "undefined") {
    return null;
  }

  const storedResults = window.localStorage.getItem(ARTICLE_IDEAS_STORAGE_KEY);

  if (!storedResults) {
    return null;
  }

  try {
    const parsedResults: unknown = JSON.parse(storedResults);

    if (!isPersistedArticleIdeasResponse(parsedResults)) {
      console.error("Format localStorage invalide pour les propositions d'article.");
      window.localStorage.removeItem(ARTICLE_IDEAS_STORAGE_KEY);
      return null;
    }

    return parsedResults;
  } catch (error) {
    console.error("Impossible de relire les propositions d'article stockees.", error);
    window.localStorage.removeItem(ARTICLE_IDEAS_STORAGE_KEY);
    return null;
  }
}

export default function Home() {
  const word = ["articles", "mots clefs", "idées", "inspirations"];
  const [index, setIndex] = useState(0);
  const [response, setResponse] = useState<SeoArticleIdeasResponse | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const results = response?.results ?? [];


  useEffect(() => {
    const interval = setInterval(() => {
      setIsVisible(false);
      setTimeout(() => {
        setIndex((prev) => (prev + 1) % word.length);
        setIsVisible(true);
      }, 300);
    }, 2000);

    return () => clearInterval(interval);
  }, [word.length]);

  useLayoutEffect(() => {
    const storedIdeas = readStoredArticleIdeas();

    if (storedIdeas) {
      setResponse(storedIdeas);
    }
  }, []);

  const handleSearch = async (value: string) => {
    setErrorMessage(null);

    try {
      const res = await fetch("/api/article-ideas", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subject: value,
        }),
      });

      const parsedResponse = (await res.json()) as SeoArticleIdeasResponse;

      if (!res.ok || parsedResponse.error) {
        throw new Error(parsedResponse.error ?? `Erreur API: ${res.status}`);
      }

      console.log(parsedResponse);
      setResponse(parsedResponse);
      window.localStorage.setItem(ARTICLE_IDEAS_STORAGE_KEY, JSON.stringify(parsedResponse));
    } catch (error) {
      console.error("Erreur pendant la recherche:", error);
      setErrorMessage(error instanceof Error ? error.message : "Impossible de generer les idees.");
    }
  };

  return (
    <div className="home-container">
      <h1 className={response ? "titre titre-hidden" : "titre titre-visible"}>
        vous cherchez des <br />
        <span className={isVisible ? "word-fade" : "word-fade-out"}>{word[index]}</span>
        <br /> pour quel sujet?
      </h1>
      <Input text="quel est le sujet de l'article?" onsubmit={handleSearch} />
      {errorMessage && <p className="article-feedback error">{errorMessage}</p>}
      {response && (
        <div className="results">
          {results.map((result, idx) => (
            <PropositionTheme
              key={idx}
              title={result.title}
              keywords={result.keywords}
            />
          ))}
        </div>
      )}
    </div>
  );
}
