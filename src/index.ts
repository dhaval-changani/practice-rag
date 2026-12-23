import { Pipeline } from './chunking-pipeline/index.js';
import path from 'node:path';

const CORPUS_PATH = path.join(import.meta.dirname, '../corpus');

const pipeline = new Pipeline(CORPUS_PATH);

pipeline.runPipeline();
