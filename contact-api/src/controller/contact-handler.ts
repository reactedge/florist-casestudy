import type { Request, Response } from 'express';
import { createContactSubmission, type SubmitContact } from '../model/contact/contact-submission';
import type { ContactObservation } from './contact-observation';

export class ContactHandler {
    constructor(private readonly submitContact: SubmitContact = createContactSubmission()) { }

    send = async (req: Request, res: Response): Promise<void> => {
        const observation = res.locals.contactObservation as ContactObservation;
        await observation.process(() => this.submitContact(req.body, observation.record));
        if (!res.destroyed) res.json({ status: 'ok' });
    };
}
