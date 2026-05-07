import { NextResponse } from "next/server";

type GenerateArticleIdeasBody = {
    subject?: string;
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

function buildArticleIdeasPrompt(subject: string) {
    const date = new Date();

    return [
        `Nous sommes le ${date.toLocaleDateString("fr-FR")}.`,
        "Tu es un agent SEO.",
        "Tu dois donner 5 idees d'article sur des enjeux recents par rapport au sujet recu.",
        "Pour chaque idee d'article, tu dois retourner exactement 20 mots-cles SEO uniques, ni moins ni plus.",
        "Chaque tableau keywords doit donc contenir 20 strings.",
        "Retourne un JSON et rien d'autre.",
        "Le JSON doit etre structure de cette maniere: {results: [{title: string, keywords: ['string', ...]}, ...]}.",
        `Sujet: ${subject}`,
    ].join("\n");
}

export async function POST(request: Request) {
    const body = (await request.json()) as GenerateArticleIdeasBody;
    const subject = body.subject?.trim();

    if (!subject) {
        return NextResponse.json(
            { results: [], error: "Le sujet est obligatoire." },
            { status: 400 }
        );
    }

    const apiKey =
        process.env.OPENAI_API_KEY ??
        process.env.CHATGPT_KEY ??
        process.env.NEXT_PUBLIC_OPENAI_API_KEY ??
        process.env.NEXT_PUBLIC_CHATGPT_KEY;

    if (!apiKey) {
        return NextResponse.json(
            { results: [], error: "Cle API OpenAI manquante cote serveur." },
            { status: 500 }
        );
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
                input: buildArticleIdeasPrompt(subject),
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

        const responseData: OpenAIResponseData = await res.json();

        if (!res.ok) {
            throw new Error(responseData.error?.message ?? `Erreur API: ${res.status}`);
        }

        return NextResponse.json(JSON.parse(extractOutputText(responseData)));
    } catch (error) {
        console.error("Erreur pendant la generation des idees d'article:", error);

        return NextResponse.json(
            { results: [], error: "Impossible de generer les idees d'article pour le moment." },
            { status: 500 }
        );
    }
}
