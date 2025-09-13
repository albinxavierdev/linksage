import { pgTable, text, serial, timestamp, primaryKey, integer } from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';

export const links = pgTable('links', {
  id: serial('id').primaryKey(),
  url: text('url').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const tags = pgTable('tags', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
});

export const linksToTags = pgTable('links_to_tags', {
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
