'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { eq, or, inArray, desc } from 'drizzle-orm';

import { db } from '@/lib/db';
import * as schema from '@/lib/schema';
import { expandSearchQuery } from '@/ai/flows/expand-search-query';
import { generateTagsForLink } from '@/ai/flows/generate-tags-for-link';

export interface AddLinkState {
  message?: string | null;
  error?: string | null;
}

const addLinkSchema = z.object({
  url: z.string().url({ message: 'Please enter a valid URL.' }),
});

async function fetchMetadata(url: string) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5-second timeout
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      return { title: url, description: 'No description available.' };
    }
    const html = await response.text();
    const titleMatch = html.match(/<title>(.*?)<\/title>/);
    const title = titleMatch ? titleMatch[1] : url;
    const descriptionMatch = html.match(
      /<meta name="description" content="(.*?)"/
    );
    const description = descriptionMatch ? descriptionMatch[1] : 'No description available.';
    return { title, description };
  } catch (error) {
    console.error('Failed to fetch metadata:', error);
    return { title: url, description: 'Could not fetch page details.' };
  }
}

export async function addLink(
  prevState: AddLinkState,
  formData: FormData
): Promise<AddLinkState> {
  const validatedFields = addLinkSchema.safeParse({
    url: formData.get('url'),
  });

  if (!validatedFields.success) {
    return {
      error: validatedFields.error.flatten().fieldErrors.url?.[0],
    };
  }
  const url = validatedFields.data.url;

  try {
    const { title, description } = await fetchMetadata(url);
    const tags = await generateTagsForLink({ url, title, description });

    await db.transaction(async (tx) => {
      // 1. Insert the link
      const [newLink] = await tx
        .insert(schema.links)
        .values({
          url,
          title,
          description,
        })
        .returning({ id: schema.links.id });

      if (tags.length > 0) {
        // 2. Insert tags, ignoring if they already exist
        await tx
          .insert(schema.tags)
          .values(tags.map((tag) => ({ name: tag })))
          .onConflictDoNothing();

        // 3. Find the IDs of the tags we just inserted or that already existed
        const tagObjects = await tx
          .select({ id: schema.tags.id })
          .from(schema.tags)
          .where(inArray(schema.tags.name, tags));

        // 4. Create the relationships in the join table
        await tx.insert(schema.links_to_tags).values(
          tagObjects.map((tag) => ({
            linkId: newLink.id,
            tagId: tag.id,
          }))
        );
      }
    });
  } catch (e: any) {
    console.error('Failed to add link:', e);
    return {
      error: 'Something went wrong. Could not save the link.',
    };
  }

  revalidatePath('/');
  revalidatePath('/all');
  redirect('/all');
}

export async function getAllLinks() {
  const allLinks = await db.query.links.findMany({
    with: {
      tags: {
        with: {
          tag: true,
        },
      },
    },
    orderBy: [desc(schema.links.createdAt)],
  });
  return allLinks.map((link) => ({
    ...link,
    tags: link.tags.map((t) => t.tag.name),
  }));
}

export async function searchLinks(query: string) {
  try {
    const { expandedQuery } = await expandSearchQuery({ query });
    const keywords = expandedQuery
      .split(' ')
      .map((k) => k.trim())
      .filter(Boolean);
    
    if (keywords.length === 0) return [];

    const results = await db.query.links.findMany({
      where: or(
        ...keywords.map((keyword) =>
          or(
            eq(schema.links.title, keyword),
            eq(schema.links.description, keyword)
          )
        )
      ),
      with: {
        tags: {
          with: {
            tag: true
          }
        }
      }
    });

    return results.map((link) => ({
      ...link,
      tags: link.tags.map((t) => t.tag.name),
    }));

  } catch(e: any) {
    console.error('Failed to search links:', e);
    return [];
  }
}
