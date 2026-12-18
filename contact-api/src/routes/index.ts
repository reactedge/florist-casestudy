import type { Application } from 'express';
import { setupContactRoutes } from './contactRouter';
import { setupStatusRoutes } from './status-router';

export default (app: Application): void => {
    setupStatusRoutes(app);
    setupContactRoutes(app);
};
