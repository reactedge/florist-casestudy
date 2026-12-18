import type {Application} from 'express';
import {setupTelemetry} from '../../observability/tracing';
import routes from '../../routes/index.js';

export const initialiseApp = (app: Application): void => {
    setupTelemetry(app);
    routes(app);
};
