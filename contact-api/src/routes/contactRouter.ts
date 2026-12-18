import express, { type Application } from 'express';
import access from '../access/index.js';
import { config } from '../config';
import { ContactHandler } from '../controller/contact-handler';
import { observeContactRequest } from '../controller/contact-observation';
import { handleRequestError } from '../error-handler';
import { corsOptions } from '../lib/cors-setup';

export const setupContactRoutes = (app: Application, handler = new ContactHandler()): void => {
    const router = express.Router();
    router.use(corsOptions());

    router.post(
        '/send/message',
        observeContactRequest,
        ...access,
        handler.send,
        handleRequestError,
    );

    app.use(config.route.servicePrefix, router);
};
