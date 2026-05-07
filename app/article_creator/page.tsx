import "../globals.css";
import ArticleCreatorContent from "../composant/article_creator_content";
import { getSousThemes, normalizeKeywords } from "../lib/sous_themes";

type ArticleProps = {
    searchParams: Promise<{
        title?: string;
        keywords?: string | string[];
    }>;
};

export default async function Article({ searchParams }: ArticleProps) {
    const { title = "Nouvel article", keywords = [] } = await searchParams;
    const keywordList = normalizeKeywords(keywords);
    const { subThemes, error } = await getSousThemes(title, keywordList);

    return (
        <ArticleCreatorContent
            title={title}
            keywords={keywordList}
            subThemes={subThemes}
            subThemesError={error}
        />
    );
}
