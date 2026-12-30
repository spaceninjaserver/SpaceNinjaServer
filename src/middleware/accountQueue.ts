import type { NextFunction, Request, Response } from "express";
import { getAccountIdForRequest } from "../services/loginService.ts";
import { logger } from "../utils/logger.ts";

const lastRequests = new Map<string, Promise<void>>();

// Handles requests for the same account one at a time, since concurrent requests would cause conflicting inventory saves.
export const accountQueue = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Requests without a nonce don't modify the inventory, so there's no need for them to wait.
    if (!req.query.accountId || !req.query.nonce) {
        next();
        return;
    }

    let accountId: string;
    try {
        accountId = await getAccountIdForRequest(req);
    } catch {
        next(); // Not authorized - controller will respond with the error, so we don't need to queue it
        return;
    }

    const previous = lastRequests.get(accountId);
    let release!: () => void;
    const released = new Promise<void>(resolve => (release = resolve));
    if (res.destroyed) {
        release(); // client already disconnected
    } else {
        res.once("close", release); // response sent or client disconnected
    }
    const current = Promise.all([previous, released]).then(() => {
        if (lastRequests.get(accountId) == current) {
            lastRequests.delete(accountId);
        }
    });
    lastRequests.set(accountId, current);

    await previous;

    // don't let a request that never gets a response block the account forever
    const timeout = setTimeout(() => {
        logger.warn(`${req.path} is taking too long, no longer holding up other requests for it`);
        release();
    }, 30_000);
    void released.then(() => clearTimeout(timeout));

    next();
};
