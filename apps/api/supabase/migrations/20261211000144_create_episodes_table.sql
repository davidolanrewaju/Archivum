CREATE TABLE episodes(
    id UUID PRIMARY KEY,
    book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    episode_number INTEGER CHECK(episode_number > 0),
    UNIQUE(book_id, episode_number),
    title VARCHAR(255) DEFAULT NULL,
    content_text VARCHAR(255) DEFAULT NULL,
    file_url VARCHAR(255) DEFAULT NULL,
    mime_type VARCHAR(50) DEFAULT NULL,
    file_size_bytes BIGINT DEFAULT NULL CHECK (file_size_bytes > 0),
    CHECK (content_text IS NOT NULL OR file_url IS NOT NULL),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
