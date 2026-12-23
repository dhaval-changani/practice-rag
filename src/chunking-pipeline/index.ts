import path from 'node:path';
import fs from 'node:fs/promises';
import { generateFixedChunks } from './fixed-chunking.js';
import { generateSemanticChunks } from './semantic-chunking.js';

type ChunkingStretegy = 'Fixed' | 'Semantic';

export class Pipeline {
    constructor(
        private path: string,
        private strategy: ChunkingStretegy = 'Fixed'
    ) {}

    private cleanMarkdown(raw: string) {
        const cleaned = raw
            .replace(/^---[\s\S]*?---\n*/, '')
            .replace(/<!--[\s\S]*?-->/g, '')
            .replace(/!\[([^\]]*)\]\([^)]+\)/g, '')
            .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
            .trim();

        return cleaned;
    }

    async getFiles(): Promise<string[]> {
        const result = await fs.readdir(this.path, { withFileTypes: true, recursive: true });
        return result.filter((file) => file.isFile()).map((file) => path.join(file.parentPath, file.name));
    }

    private async getFileBody(file: string) {
        const content = await fs.readFile(file, 'utf-8');
        const pathSplits = file.split('/');
        const fileName = pathSplits.slice(pathSplits.length - 2).join('/');
        return { name: fileName, body: this.cleanMarkdown(content) };
    }

    async runPipeline() {
        const files = await this.getFiles();
        for (const file of files) {
            const fileContent = await this.getFileBody(file);
            if (!fileContent.body) continue;
            if (this.strategy === 'Fixed') {
                console.log(generateFixedChunks(fileContent.body, fileContent.name));
            } else {
                console.log(generateSemanticChunks(fileContent.body, fileContent.name));
            }
        }
    }
}
