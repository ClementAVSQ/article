import { NextResponse } from "next/server";
import { generateFinalArticle } from "../../lib/final_article";
import { normalizeKeywords, type SousTheme } from "../../lib/sous_themes";

type GenerateFinalArticleBody = {
    articleTheme?: string;
    title?: string;
    keywords?: string[];
    role?: string;
    themes?: SousTheme[];
    promptDirection?: string;
    customPrompt?: string;
    editorialGuidance?: string;
};

export async function POST(request: Request) {
    const body = (await request.json()) as GenerateFinalArticleBody;
    const articleTheme = body.articleTheme?.trim() || body.title?.trim() || "Nouvel article";
    const role = body.role?.trim();
    const promptDirection =
        body.promptDirection?.trim() ||
        body.customPrompt?.trim() ||
        body.editorialGuidance?.trim() ||
        undefined;
    const keywords = normalizeKeywords(body.keywords ?? []);
    const themes = (body.themes ?? []).filter(
        (theme) => theme.title?.trim() && theme.description?.trim()
    );

    if (!role) {
        return NextResponse.json(
            { article: null, error: "Le role de l'IA est obligatoire pour generer le rendu final." },
            { status: 400 }
        );
    }

    if (themes.length === 0) {
        return NextResponse.json(
            { article: null, error: "Il faut au moins un theme a developper." },
            { status: 400 }
        );
    }

    const result = await generateFinalArticle({
        articleTheme,
        keywords,
        role,
        themes,
        promptDirection,
    });

    if (result.error) {
        return NextResponse.json(result, { status: 500 });
    }

    return NextResponse.json(result);
}
