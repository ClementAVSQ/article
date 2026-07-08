import type { SousTheme } from "./sous_themes";
import { loadWritingStyleReference } from "./writing_style";

export type FinalArticleSource = {
    title: string;
    url: string;
    usedFor: string;
};

export type FinalArticle = {
    copyPasteText: string;
    sources: FinalArticleSource[];
};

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

type FinalArticleResponse = {
    article: FinalArticle;
};

type GenerateFinalArticleInput = {
    articleTheme: string;
    keywords: string[];
    role: string;
    themes: SousTheme[];
    promptDirection?: string;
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

function buildFinalArticlePrompt({
    articleTheme,
    keywords,
    role,
    themes,
    promptDirection,
    writingStyleReference,
}: GenerateFinalArticleInput & { writingStyleReference?: string | null }) {
    const contextJson = JSON.stringify(
        {
            articleTheme,
            role,
            promptDirection: promptDirection || "aucune consigne additionnelle",
            keywordsToIntegrate: keywords,
            themesToDevelop: themes,
        },
        null,
        2
    );

    return [
        "Tu dois rediger un texte final pret a copier-coller pour un article de blog.",
        "Respecte strictement le role editorial choisi par l'utilisateur.tu dois l'incarné dans ta redaction et adapter le style d'ecriture en consequence. Lors de ta rédaction tu dois utiliser la méthode EEAT pour renforcer la crédibilité de l'article en plus d'écrire une phrase d'accroche au tout début de l'article.",
        "Respecte aussi les consignes additionnelles dans promptDirection quand elles existent et qu'elles ne contredisent pas les contraintes de sortie.il faut que chaque partie de l'article soit en lien avec le theme global de l'article et que les sous-themes soient developpés de manière cohérente et logique.",
        "Tu dois comprendre la direction de chaque theme grace a son titre et surtout sa description.",
        "Tu dois developper les themes fournis dans le tableau JSON, sans repartir sur une generation de nouveaux sous-themes.",
        writingStyleReference
            ? [
                  "Référence de style d'écriture à suivre absolument:",
                  writingStyleReference,
                  "Tu dois imiter ce style, sans le copier mot à mot, en gardant le ton, le rythme et les formulations générales.",
              ].join("\n")
            : "Aucun fichier de style d'écriture n'a été trouvé.",
        "Integre naturellement les mots-cles fournis quand ils sont pertinents. Ne les liste pas artificiellement.",
        "Le rendu doit etre coherent avec le theme global de l'article et avec l'intention des descriptions.",
        "Le texte doit etre explicite, concret et directement publiable.",
        "Utilise la recherche web pour sourcer les affirmations importantes. et rajoute les hyperliens dans un format md",
        "tu dois aussi proposer au moins 3 fois dans tout les articles des services de l'agence domis montpellier quand ils sont pertinents pour le sujet traité.",    
        "Contexte JSON complet:",
        contextJson,
        "Contraintes de redaction:",
        "- Redige en francais.",
        "- Retourne un seul texte complet en Markdown dans copyPasteText.",
        "- Le texte doit contenir un H1, une introduction, des H2 pour chaque theme, des paragraphes developpes, une conclusion.",
        "- Chaque theme du tableau themesToDevelop doit devenir une partie developpee du texte.",
        "- Chaque partie doit etre explicite: definition claire, enjeux, exemples concrets, conseils, etc...",
        "- Ajoute des des hyperliens dans les paragraphes quand tu utilises une information sourcee.",
        "- Les sources doivent etre fiables, consultables et pertinentes pour le theme global.",
        "- Ne mets pas de texte hors du champ copyPasteText sauf la liste sources demandee par le schema.",
        "- Retourne uniquement le JSON demande par le schema.",
    ].join("\n");
}

export async function generateFinalArticle(input: GenerateFinalArticleInput) {
    const writingStyleReference = await loadWritingStyleReference();
    const apiKey =
        process.env.OPENAI_API_KEY ??
        process.env.CHATGPT_KEY ??
        process.env.NEXT_PUBLIC_OPENAI_API_KEY ??
        process.env.NEXT_PUBLIC_CHATGPT_KEY;

    if (!apiKey) {
        return {
            article: null,
            error: "Cle API OpenAI manquante.",
        };
    }

    try {
        const res = await fetch("https://api.openai.com/v1/responses", {
            method: "POST",
            cache: "no-store",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: process.env.OPENAI_MODEL ?? process.env.NEXT_PUBLIC_OPENAI_MODEL ?? "gpt-5-mini",
                input: buildFinalArticlePrompt({ ...input, writingStyleReference }),
                tools: [
                    {
                        type: "web_search",
                        search_context_size: "medium",
                    },
                ],
                tool_choice: "required",
                text: {
                    format: {
                        type: "json_schema",
                        name: "seo_final_article",
                        strict: true,
                        schema: {
                            type: "object",
                            properties: {
                                article: {
                                    type: "object",
                                    properties: {
                                        copyPasteText: {
                                            type: "string",
                                        },
                                        sources: {
                                            type: "array",
                                            items: {
                                                type: "object",
                                                properties: {
                                                    title: {
                                                        type: "string",
                                                    },
                                                    url: {
                                                        type: "string",
                                                    },
                                                    usedFor: {
                                                        type: "string",
                                                    },
                                                },
                                                required: ["title", "url", "usedFor"],
                                                additionalProperties: false,
                                            },
                                        },
                                    },
                                    required: ["copyPasteText", "sources"],
                                    additionalProperties: false,
                                },
                            },
                            required: ["article"],
                            additionalProperties: false,
                        },
                    },
                },
            }),
        });

        const responseData: OpenAIResponseData = await res.json();

        if (!res.ok) {
            throw new Error(responseData.error?.message ?? `Erreur API: ${res.status}`);
        }

        const parsedResponse = JSON.parse(extractOutputText(responseData)) as FinalArticleResponse;

        return {
            article: parsedResponse.article,
            error: null,
        };
    } catch (error) {
        console.error("Erreur pendant la generation du rendu final:", error);

        return {
            article: null,
            error: "Impossible de generer le rendu final pour le moment.",
        };
    }
}
