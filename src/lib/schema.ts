import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core';
import { relations, sql } from 'drizzle-orm';

export const links = sqliteTable('links', {
  id: integer('id').primaryKey(),
  url: text('url').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const tags = sqliteTable('tags', {
  id: integer('id').primaryKey(),
  name: text('name').notNull().unique(),
});

export const linksToTags = sqliteTable('links_to_tags', {
  linkId: integer('link_id').notNull().references(() => links.id),
  tagId: integer('tag_id').notNull().references(() => tags.id),
}, (t) => ({
  pk: primaryKey({ columns: [t.linkId, t.tagId] }),
}));

export const linksRelations = relations(links, ({ many }) => ({
  linksToTags: many(linksToTags),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  linksToTags: many(linksToTags),
}));

export const linksToTagsRelations = relations(linksToTags, ({ one }) => ({
  link: one(links, {
    fields: [linksToTags.linkId],
    references: [links.id],
  }),
  tag: one(tags, {
    fields: [linksToTags.tagId],
    references: [tags.id],
  }),
}));
