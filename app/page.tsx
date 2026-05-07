"use client";

import "./globals.css";
import { useState, useEffect } from "react";
import Input from "./composant/input";
import PropositionTheme from "./composant/proposition_theme";

type OpenAIOutputContent = {
  text?: string;
  refusal?: string;
};

type OpenAIOutputItem = {
  content?: OpenAIOutputContent[];
};

type OpenAIResponseData = {
  output_text?: string;
  output?: OpenAIOutputItem[];
  error?: {
    message?: string;
  };
};

type ArticleIdea = {
  title: string;
  keywords: string[];
};

type SeoArticleIdeasResponse = {
  results: ArticleIdea[];
};

function extractOutputText(data: OpenAIResponseData) {


  if (typeof data.output_text === "string") {
    return data.output_text;
  }

  return (
    data.output
      ?.flatMap((item) => item.content ?? [])
      .map((content) => content.text ?? content.refusal ?? "")
      .join("") ?? ""
  );
}


export default function Home() {


  const word = ["articles", "mots clefs", "idées", "inspirations"];
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<ArticleIdea[]>([]);
  const [response, setResponse] = useState<SeoArticleIdeasResponse | null>(null);
  const [isVisible, setIsVisible] = useState(true);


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
    const date = new Date();
    try {
      const prompt = "Nous sommes le " + date.toLocaleDateString() + ". Tu es un agent SEO et tu dois me donner 5 idees d'article sur des enjeux recents par rapport au sujet ou au mot que tu recevras. Pour chaque idee d'article, tu dois retourner exactement 20 mots-cles uniques, ni moins ni plus. Chaque tableau keywords doit donc contenir 20 strings. Tu me retourneras un JSON et rien d'autre. Le JSON doit etre structure de cette maniere: {results: [{title: string, keywords: ['string', ...]}, ...]}. Je veux un JSON et STRICTEMENT un JSON. Le sujet ou le mot est: " + value;

      const apiKey =
        process.env.NEXT_PUBLIC_OPENAI_API_KEY ??
        process.env.NEXT_PUBLIC_CHATGPT_KEY;

      if (!apiKey) {
        throw new Error("Variable NEXT_PUBLIC_OPENAI_API_KEY manquante");
      }

      const res = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.NEXT_PUBLIC_OPENAI_MODEL ?? "gpt-5-mini",
          input: prompt,
          text: {
            format: {
              type: "json_schema",
              name: "seo_article_idea",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  results: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        title: {
                          type: "string",
                        },
                        keywords: {
                          type: "array",
                          description: "Exactement 20 mots-cles SEO uniques pour cette idee d'article.",
                          items: {
                            type: "string",
                          },
                        },
                      },
                      required: ["title", "keywords"],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["results"],
                additionalProperties: false,
              },
            },
          },
        }),
      });

      const responseData = await res.json();

      if (!res.ok) {
        throw new Error(responseData.error?.message ?? `Erreur API: ${res.status}`);
      }

      const parsedResponse = JSON.parse(extractOutputText(responseData));
      console.log(parsedResponse);
      setResponse(parsedResponse);
      setResults(parsedResponse.results);
    } catch (error) {
      console.error("Erreur pendant la recherche:", error);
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
