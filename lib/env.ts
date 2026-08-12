const requiredServerEnv = (name: string): string => {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
};

export const getTmdbApiKey = () => requiredServerEnv("TMDB_API_KEY");
