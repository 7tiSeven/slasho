-- ECH/O Database Schema
-- Migration 002: Add folder hierarchy system
-- Adds organizational folders (company, sector, department, team) and links meetings to folders

-- UP

-- Folders table with self-referencing hierarchy
CREATE TABLE folders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    parent_id UUID REFERENCES folders(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    folder_type VARCHAR(50) NOT NULL CHECK (folder_type IN ('company', 'department', 'project', 'client', 'custom')),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    -- Ensure folder names are unique within the same parent
    CONSTRAINT unique_folder_name_per_parent UNIQUE (parent_id, name)
);

-- Add folder_id to meetings table
ALTER TABLE meetings
    ADD COLUMN folder_id UUID REFERENCES folders(id) ON DELETE SET NULL;

-- Indexes for folder queries
CREATE INDEX idx_folders_parent_id ON folders(parent_id);
CREATE INDEX idx_folders_folder_type ON folders(folder_type);
CREATE INDEX idx_meetings_folder_id ON meetings(folder_id);

-- Apply updated_at trigger to folders
CREATE TRIGGER update_folders_updated_at
    BEFORE UPDATE ON folders
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Insert default root company folder
-- This provides a starting point for the organizational hierarchy
INSERT INTO folders (id, parent_id, name, folder_type, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000001'::UUID,
    NULL,
    'Organization',
    'company',
    NOW(),
    NOW()
);

-- DOWN

-- Remove the updated_at trigger from folders
DROP TRIGGER IF EXISTS update_folders_updated_at ON folders;

-- Drop indexes
DROP INDEX IF EXISTS idx_meetings_folder_id;
DROP INDEX IF EXISTS idx_folders_folder_type;
DROP INDEX IF EXISTS idx_folders_parent_id;

-- Remove folder_id column from meetings
ALTER TABLE meetings DROP COLUMN IF EXISTS folder_id;

-- Drop folders table (cascade will handle foreign key constraints)
DROP TABLE IF EXISTS folders;
