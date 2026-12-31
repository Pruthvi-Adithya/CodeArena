import type { Request, Response, NextFunction } from 'express';
import { isFirebaseAdminConfigured } from '../config/env.js';
import { verifyFirebaseToken } from '../services/firestore.js';
import type { AuthUser } from '../types/index.js';

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      authError?: string;
    }
  }
}

const getDemoUserFromHeaders = (req: Request): AuthUser | undefined => {
  const uid = req.header('x-demo-user-id');
  if (!uid) return undefined;
  return {
    uid: uid.slice(0, 64),
    email: req.header('x-demo-user-email') || 'demo@codearena.dev',
    displayName: req.header('x-demo-user-name') || 'Demo Coder',
    isDemo: true,
  };
};

/**
 * Attaches `req.user` when a valid Firebase ID token is provided.
 * - When Firebase Admin SDK is configured, `X-Demo-User-*` headers are STRICTLY REJECTED.
 * - Invalid/expired Bearer tokens record `req.authError` so protected routes return HTTP 401.
 */
export const optionalAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const authHeader = req.header('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      if (token && isFirebaseAdminConfigured()) {
        const decoded = await verifyFirebaseToken(token);
        if (decoded) {
          req.user = {
            uid: decoded.uid,
            email: decoded.email || '',
            displayName: decoded.name || decoded.email?.split('@')[0] || 'Coder',
            photoURL: decoded.picture,
          };
          next();
          return;
        }
        req.authError = 'Invalid or expired Firebase ID token.';
        next();
        return;
      }
      if (token && !isFirebaseAdminConfigured()) {
        req.authError =
          'Firebase Admin SDK credentials are not configured on the backend to verify ID tokens.';
        next();
        return;
      }
    }

    // Only accept local setup headers when Firebase Admin SDK is NOT configured
    if (!isFirebaseAdminConfigured()) {
      req.user = getDemoUserFromHeaders(req);
    }

    next();
  } catch (err) {
    next(err);
  }
};

export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  await optionalAuth(req, res, (err) => {
    if (err) {
      next(err);
      return;
    }
    if (!req.user) {
      res.status(401).json({
        error: 'Authentication required',
        message: req.authError || 'Please sign in with a valid Firebase ID token to access this resource.',
      });
      return;
    }
    next();
  });
};
