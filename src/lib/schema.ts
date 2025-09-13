import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

export const links = sqliteTable('links', {
  id: integer('id').primaryKey(),
  url: text('url').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(new Date()),
});

export const tags = sqliteTable('tags', {
  id: integer('id').primaryKey(),
  name: text('name').notNull().unique(),
});

export const links_to_tags = sqliteTable(
  'links_to_tags',
  {
    linkId: integer('link_id')
      .notNull()
      .references(() => links.id),
    tagId: integer('tag_id')
      .notNull()
      .references(() => tags.id),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.linkId, t.tagId] }),
  })
);

export const linksRelations = relations(links, ({ many }) => ({
  tags: many(links_to_tags),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  links: many(links_to_tags),
}));

export const linksToTagsRelations = relations(links_to_tags, ({ one }) => ({
  link: one(links, {
    fields: [links_to_tags.linkId],
    references: [links.id],
  }),
  tag: one(tags, {
    fields: [links_to_tags.tagId],
    references: [tags.id],
  }),
}));
