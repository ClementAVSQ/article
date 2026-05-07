"use client";

import { useState, useEffect } from "react";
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


export default function Home() {


  const word = ["articles", "mots clefs", "idées", "inspirations"];
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<ArticleIdea[]>([]);
  const [response, setResponse] = useState<SeoArticleIdeasResponse | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);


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
      setResults(parsedResponse.results);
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
