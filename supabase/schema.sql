-- ShipLog AI Database Schema
-- Run this in the Supabase SQL editor to set up the database

-- Enums
CREATE TYPE plan AS ENUM ('free', 'starter', 'pro');
CREATE TYPE git_provider AS ENUM ('github', 'azure-devops', 'gitlab');
CREATE TYPE ai_provider AS ENUM ('claude', 'openai');
CREATE TYPE changelog_status AS ENUM ('draft', 'published', 'archived');
CREATE TYPE changelog_item_type AS ENUM ('new', 'improved', 'fixed', 'removed', 'security');

-- Profiles (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  stripe_customer_id TEXT UNIQUE,
  plan plan NOT NULL DEFAULT 'free',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Projects
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  git_provider git_provider NOT NULL,
  repo_full_name TEXT NOT NULL,
  git_access_token TEXT,
  webhook_id TEXT,
  ai_provider ai_provider NOT NULL DEFAULT 'claude',
  changelog_tone TEXT DEFAULT 'professional',
  is_public BOOLEAN NOT NULL DEFAULT true,
  auto_generate BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, slug)
);

-- Changelog entries
CREATE TABLE changelog_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  summary TEXT,
  version_tag TEXT,
  content_json JSONB,
  status changelog_status NOT NULL DEFAULT 'draft',
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Changelog items (individual changes within an entry)
CREATE TABLE changelog_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id UUID NOT NULL REFERENCES changelog_entries(id) ON DELETE CASCADE,
  type changelog_item_type NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  pr_number INTEGER,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Subscribers (email notifications)
CREATE TABLE subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  confirmed BOOLEAN NOT NULL DEFAULT false,
  token TEXT NOT NULL UNIQUE DEFAULT gen_random_uuid()::text,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(project_id, email)
);

-- Webhook events (idempotency)
CREATE TABLE webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider git_provider NOT NULL,
  external_id TEXT NOT NULL,
  payload JSONB,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(provider, external_id)
);

-- Indexes
CREATE INDEX idx_projects_user_id ON projects(user_id);
CREATE INDEX idx_changelog_entries_project_id ON changelog_entries(project_id);
CREATE INDEX idx_changelog_entries_status ON changelog_entries(status);
CREATE INDEX idx_changelog_entries_published_at ON changelog_entries(published_at DESC);
CREATE INDEX idx_changelog_items_entry_id ON changelog_items(entry_id);
CREATE INDEX idx_changelog_items_type ON changelog_items(type);
CREATE INDEX idx_subscribers_project_id ON subscribers(project_id);
CREATE INDEX idx_webhook_events_provider_external ON webhook_events(provider, external_id);

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE changelog_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE changelog_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_events ENABLE ROW LEVEL SECURITY;

-- RLS Policies: profiles
CREATE POLICY "Users can read own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- RLS Policies: projects
CREATE POLICY "Users can CRUD own projects"
  ON projects FOR ALL
  USING (auth.uid() = user_id);

-- RLS Policies: changelog_entries
CREATE POLICY "Users can CRUD own entries"
  ON changelog_entries FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = changelog_entries.project_id
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Public can read published entries of public projects"
  ON changelog_entries FOR SELECT
  USING (
    status = 'published'
    AND EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = changelog_entries.project_id
      AND projects.is_public = true
    )
  );

-- RLS Policies: changelog_items
CREATE POLICY "Users can CRUD own items"
  ON changelog_items FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM changelog_entries
      JOIN projects ON projects.id = changelog_entries.project_id
      WHERE changelog_entries.id = changelog_items.entry_id
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Public can read items of published entries"
  ON changelog_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM changelog_entries
      JOIN projects ON projects.id = changelog_entries.project_id
      WHERE changelog_entries.id = changelog_items.entry_id
      AND changelog_entries.status = 'published'
      AND projects.is_public = true
    )
  );

-- RLS Policies: subscribers
CREATE POLICY "Users can manage subscribers of own projects"
  ON subscribers FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = subscribers.project_id
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Anyone can subscribe to public projects"
  ON subscribers FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = subscribers.project_id
      AND projects.is_public = true
    )
  );

-- RLS Policies: webhook_events (service role only, no user access)
CREATE POLICY "Service role can manage webhook events"
  ON webhook_events FOR ALL
  USING (auth.role() = 'service_role');

-- Trigger to auto-create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER projects_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER changelog_entries_updated_at
  BEFORE UPDATE ON changelog_entries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
