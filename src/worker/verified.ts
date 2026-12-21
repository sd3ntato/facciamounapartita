import { errors } from 'jose';
import { GameError } from '../game/errors.ts';

const REJECTED = [errors.JWTClaimValidationFailed, errors.JWTInvalid, errors.JWSInvalid, errors.JWSSignatureVerificationFailed, errors.JWKSNoMatchingKey, errors.JOSEAlgNotAllowed];

export async function checked<T>(verification: Promise<T>, refusal: string): Promise<T> {
  try {
    return await verification;
  } catch (error) {
    if (REJECTED.some(kind => error instanceof kind)) throw new GameError(refusal);
    throw error;
  }
}
