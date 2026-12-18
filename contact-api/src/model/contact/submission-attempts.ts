import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import type {Enquiry} from './types';

const duplicateWindowMs = 15 * 60 * 1000;

export class SubmissionAttempts {
    private readonly database: DatabaseSync;
    private readonly deleteExpired;
    private readonly insert;
    private readonly findToken;

    constructor(filename: string, private readonly now = Date.now) {
        this.database = new DatabaseSync(filename);
        this.initialiseDatabase();
        this.deleteExpired = this.prepareDeleteExpiredAttempts();
        this.insert = this.prepareInsertAttempt();
        this.findToken = this.prepareFindUnexpiredToken();
    }

    hasToken(token: string): boolean {
        const tokenHash = createHash('sha256').update(token).digest('hex');
        return this.findToken.get(tokenHash, this.now()) !== undefined;
    }

    claim({origin, category, name, email, message}: Enquiry, token: string): boolean {
        const now = this.now();
        const enquiryHash = createHash('sha256')
            .update(JSON.stringify([origin, category, name, email, message]))
            .digest('hex');
        const tokenHash = createHash('sha256').update(token).digest('hex');
        this.deleteExpired.run(now);
        return this.insert.run(enquiryHash, tokenHash, now + duplicateWindowMs).changes === 1;
    }

    close(): void {
        this.database.close();
    }

    private initialiseDatabase(): void {
        this.database.exec(`
            PRAGMA busy_timeout = 1000;
            CREATE TABLE IF NOT EXISTS submission_attempts (
                enquiry_hash TEXT PRIMARY KEY NOT NULL,
                token_hash TEXT UNIQUE NOT NULL,
                expires_at INTEGER NOT NULL
            ) STRICT;
            CREATE INDEX IF NOT EXISTS submission_attempts_expiry ON submission_attempts (expires_at);
        `);
    }

    private prepareDeleteExpiredAttempts() {
        return this.database.prepare('DELETE FROM submission_attempts WHERE expires_at <= ?');
    }

    private prepareInsertAttempt() {
        return this.database.prepare(`
            INSERT INTO submission_attempts (enquiry_hash, token_hash, expires_at)
            VALUES (?, ?, ?)
            ON CONFLICT DO NOTHING
        `);
    }

    private prepareFindUnexpiredToken() {
        return this.database.prepare(
            'SELECT 1 FROM submission_attempts WHERE token_hash = ? AND expires_at > ?',
        );
    }
}
