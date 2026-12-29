import { Api } from 'qdrant-client';
import { env } from '../../config/env.js';
import { dbVectorClient } from './dbVectorStore.js';

const createQdrant = () =>
  new Api({
    baseUrl: env.QDRANT_URL,
    ...(env.QDRANT_API_KEY ? { baseApiParams: { headers: { 'api-key': env.QDRANT_API_KEY } } } : {}),
  });

export const QdrantClient =
  env.QDRANT_URL === 'mysql' ? (dbVectorClient as unknown as ReturnType<typeof createQdrant>) : createQdrant();
