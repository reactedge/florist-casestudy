import cors from 'cors';
import {config, splitList} from '../config';

export function corsOptions(methods = 'POST,OPTIONS') {
    return cors({
        origin: splitList(config.frontendUrl),
        methods,
        allowedHeaders: ['Content-Type'],
    });
}
