import { Api } from 'qdrant-client';
import { env } from '../../config/env.js';

export const QdrantClient = new Api({
  baseUrl: env.QDRANT_URL,
  ...(env.QDRANT_API_KEY ? { baseApiParams: { headers: { 'api-key': env.QDRANT_API_KEY } } } : {}),
});
