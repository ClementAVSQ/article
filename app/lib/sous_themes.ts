export type SousTheme = {
    title: string;
    description: string;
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

type SousThemeResponse = {
    results: SousTheme[];
};

type GetSousThemesOptions = {
    regenerateToken?: string;
    previousTitles?: string[];
    role?: string;
    existingThemes?: SousTheme[];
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

export function normalizeKeywords(keywords: string | string[]) {
    const keywordList = Array.isArray(keywords) ? keywords : [keywords];

    return keywordList
        .map((keyword) => keyword.trim())
        .filter(Boolean);
}

function buildSousThemePrompt(title: string, keywords: string[], options: GetSousThemesOptions = {}) {
    const keywordsText = keywords.length > 0 ? keywords.join(", ") : "aucun mot-cle specifique";
    const variationText = options.regenerateToken
        ? `Demande de regeneration: ${options.regenerateToken}. Propose des angles differents des generations precedentes.`
        : "Premiere generation: propose les angles les plus pertinents.";
    const previousTitlesText =
        options.previousTitles && options.previousTitles.length > 0
            ? `Evite de reprendre ces titres deja proposes: ${options.previousTitles.join(" | ")}.`
            : "Aucun titre precedent a eviter.";
    const roleText = options.role
        ? `Role editorial choisi par l'utilisateur: ${options.role}. Adapte les propositions a ce role.`
        : "Role editorial par defaut: expert SEO et redaction web.";
    const contextJson = JSON.stringify(
        {
            articleTheme: title,
            keywordsToIntegrate: keywords,
            selectedRole: options.role ?? "expert SEO et redaction web",
            existingThemes: options.existingThemes ?? [],
        },
        null,
        2
    );

    return [
        "Tu dois generer des sous-themes pour un article de blog en respectant strictement le contexte JSON fourni.",
        roleText,
        "Contexte JSON a prendre en compte:",
        contextJson,
        "Genere 10 sous-themes directement rattaches au theme principal pour structurer un article de blog.",
        `Theme principal obligatoire: ${title}`,
        `Mots-cles a integrer naturellement: ${keywordsText}`,
        variationText,
        previousTitlesText,
        "Ne propose pas de sujets hors-theme, de sujets trop generiques, ni de titres qui pourraient appartenir a un autre article.",
        "Les mots-cles doivent apparaitre naturellement dans les titres ou les descriptions quand c'est pertinent.",
        "Les nouveaux sous-themes doivent completer le tableau existingThemes sans le reecrire.",
        "Chaque sous-theme doit avoir un titre clair et une description utile de 2 a 3 phrases.",
        "Retourne uniquement les donnees demandees par le schema JSON.",
    ].join("\n");
}

export async function getSousThemes(title: string, keywords: string[], options: GetSousThemesOptions = {}) {
    const apiKey =
        process.env.OPENAI_API_KEY ??
        process.env.CHATGPT_KEY ??
        process.env.NEXT_PUBLIC_OPENAI_API_KEY ??
        process.env.NEXT_PUBLIC_CHATGPT_KEY;

    if (!apiKey) {
        return {
            subThemes: [],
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
                input: buildSousThemePrompt(title, keywords, options),
                text: {
                    format: {
                        type: "json_schema",
                        name: "seo_sub_theme_ideas",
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
                                            description: {
                                                type: "string",
                                            },
                                        },
                                        required: ["title", "description"],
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

        const parsedResponse = JSON.parse(extractOutputText(responseData)) as SousThemeResponse;
        const subThemes = parsedResponse.results.filter(
            (subTheme) => subTheme.title.trim() && subTheme.description.trim()
        );

        return {
            subThemes,
            error: null,
        };
    } catch (error) {
        console.error("Erreur pendant la generation des sous-themes:", error);

        return {
            subThemes: [],
            error: "Impossible de generer les sous-themes pour le moment.",
        };
    }
}
