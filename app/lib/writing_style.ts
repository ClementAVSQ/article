import { promises as fs } from "fs";
import path from "path";

const WRITING_STYLES_DIR = path.join(process.cwd(), "app", "writing-styles");

async function readWritingStyleFiles() {
    const entries = await fs.readdir(WRITING_STYLES_DIR, { withFileTypes: true });

    const files = entries
        .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".txt"))
        .map((entry) => entry.name)
        .sort((left, right) => left.localeCompare(right));

    const contents: string[] = [];

    for (const fileName of files) {
        const filePath = path.join(WRITING_STYLES_DIR, fileName);
        const content = (await fs.readFile(filePath, "utf8")).trim();

        if (content) {
            contents.push(`Fichier: ${fileName}\n${content}`);
        }
    }

    return contents;
}

export async function loadWritingStyleReference() {
    try {
        const contents = await readWritingStyleFiles();
        return contents.length > 0 ? contents.join("\n\n---\n\n") : null;
    } catch {
        return null;
    }
}
