CREATE TABLE IF NOT EXISTS vector_points (
  id VARCHAR(36) PRIMARY KEY NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  document_id VARCHAR(36) NOT NULL,
  room_id VARCHAR(36) NULL,
  embedding MEDIUMBLOB NOT NULL,
  INDEX idx_vectors_user_doc (user_id, document_id),
  INDEX idx_vectors_document (document_id)
);
