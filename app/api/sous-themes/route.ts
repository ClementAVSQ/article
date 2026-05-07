import { NextResponse } from "next/server";
import { getSousThemes, normalizeKeywords, type SousTheme } from "../../lib/sous_themes";

type GenerateSousThemesBody = {
    articleTheme?: string;
    title?: string;
    keywords?: string[];
    role?: string;
    themes?: SousTheme[];
    previousTitles?: string[];
};

export async function POST(request: Request) {
    const body = (await request.json()) as GenerateSousThemesBody;
    const title = body.articleTheme?.trim() || body.title?.trim() || "Nouvel article";
    const keywords = normalizeKeywords(body.keywords ?? []);
    const role = body.role?.trim();
    const existingThemes = (body.themes ?? []).filter(
        (theme) => theme.title?.trim() && theme.description?.trim()
    );
    const previousTitles = (body.previousTitles ?? [])
        .map((previousTitle) => previousTitle.trim())
        .filter(Boolean);

    const result = await getSousThemes(title, keywords, {
        regenerateToken: Date.now().toString(),
        previousTitles: previousTitles.length > 0
            ? previousTitles
            : existingThemes.map((theme) => theme.title),
        role,
        existingThemes,
    });

    if (result.error) {
        return NextResponse.json(result, { status: 500 });
    }

    return NextResponse.json(result);
}
