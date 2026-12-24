import 'dotenv/config';

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error(
    'JWT_SECRET must be set to at least 32 characters. See "Backend Setup" in README.md.'
  );
}

export const JWT_SECRET: string = jwtSecret;
