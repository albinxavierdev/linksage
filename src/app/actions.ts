'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { eq, or, inArray, desc, like } from 'drizzle-orm';

import { db } from '@/lib/db';
import * as schema from '@/lib/schema';
import { generateTagsForLink } from '@/ai/flows/generate-tags-for-link';
import { expandSearchQuery } from '@/ai/flows/expand-search-query';

// Type for the state returned by addLink action
export interface AddLinkState {
  message?: string | null;
  error?: string | null;
}

// Zod schema for form validation
const addLinkSchema = z.object({
  url: z.string().url({ message: 'Please enter a valid URL.' }),
});

/**
 * Fetches the HTML of a URL and extracts the title and meta description.
 * @param url The URL to fetch metadata from.
 * @returns An object with title and description.
 */
async function fetchMetadata(
  url: string
): Promise<{ title: string; description: string }> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5-second timeout

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'text/html',
      },
      next: { revalidate: 3600 }, // Revalidate cache every hour
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error(`Failed to fetch ${url}: ${response.statusText}`);
      return { title: url, description: 'No description available.' };
    }

    const html = await response.text();

    const titleMatch = html.match(/<title>(.*?)<\/title>/i);
    const title = titleMatch?.[1] || url;

    const descriptionMatch = html.match(
      /<meta\s+name=["']description["']\s+content=["'](.*?)["']/i
    );
    const description = descriptionMatch?.[1] || 'No description available.';

    return { title: title.trim(), description: description.trim() };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      console.error(`Timeout fetching metadata for ${url}`);
    } else {
      console.error('Error fetching metadata:', error);
    }
    return { title: url, description: 'Could not fetch metadata.' };
  }
}

/**
 * Server action to add a new link.
 * Fetches metadata, generates AI tags, and saves to the database.
 */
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

  const { url } = validatedFields.data;

  try {
    // Check if link already exists
    const existingLink = await db.query.links.findFirst({
      where: eq(schema.links.url, url),
    });
    if (existingLink) {
      return { error: 'This link has already been saved.' };
    }

    const { title, description } = await fetchMetadata(url);

    if (!title) {
      return { error: 'Could not retrieve a title for this URL.' };
    }

    const tagNames = await generateTagsForLink({ url, title, description });
    const lowerCaseTags = tagNames.map((tag) => tag.toLowerCase());

    // Upsert tags
    const insertedTags = await Promise.all(
      lowerCaseTags.map(async (name) => {
        const existingTag = await db.query.tags.findFirst({ where: eq(schema.tags.name, name) });
        if (existingTag) {
          return existingTag;
        }
        const newTag = await db.insert(schema.tags).values({ name }).returning();
        return newTag[0];
      })
    );


    const newLink = await db.insert(schema.links).values({
      url,
      title,
      description,
    }).returning({ id: schema.links.id });

    const linkId = newLink[0].id;

    // Create relationships
    if (insertedTags.length > 0) {
      await db.insert(schema.linksToTags).values(
        insertedTags.map(tag => ({
          linkId,
          tagId: tag.id,
        }))
      );
    }


  } catch (error) {
    console.error(error);
    return {
      error: 'An unexpected error occurred while adding the link.',
    };
  }

  // Revalidate paths to show the new link
  revalidatePath('/');
  revalidatePath('/all');
  
  // Redirect to the 'all links' page on success
  redirect('/all');
}

/**
 * Fetches all links from the database, sorted by creation date.
 */
export async function getAllLinks() {
  try {
    const links = await db.query.links.findMany({
      orderBy: [desc(schema.links.createdAt)],
      with: {
        linksToTags: {
          with: {
            tag: true,
          },
        },
      },
    });

    return links.map((link) => ({
      ...link,
      tags: link.linksToTags.map((t) => t.tag.name),
    }));
  } catch (error) {
    console.error('Failed to fetch links:', error);
    return [];
  }
}

/**
 * Searches for links based on a query.
 * Expands the query with AI and searches title, description, and tags.
 */
export async function searchLinks(query: string) {
  if (!query) {
    return getAllLinks();
  }

  try {
    const { expandedQuery } = await expandSearchQuery({ query });
    const terms = expandedQuery
      .toLowerCase()
      .split(' ')
      .map(term => term.trim())
      .filter((term) => term.length > 1);
    
    const likeTerms = terms.map(term => `%${term}%`);

    // Find tags that match the search terms
    const matchingTags = await db.query.tags.findMany({
        where: or(...terms.map(term => like(schema.tags.name, `%${term}%`)))
    });
    const matchingTagIds = matchingTags.map(t => t.id);

    // Find links that have those tags
    let linksWithTags: { linkId: number }[] = [];
    if (matchingTagIds.length > 0) {
        linksWithTags = await db.select({ linkId: schema.linksToTags.linkId })
            .from(schema.linksToTags)
            .where(inArray(schema.linksToTags.tagId, matchingTagIds));
    }
    const linkIdsFromTags = linksWithTags.map(l => l.linkId);

    const links = await db.query.links.findMany({
        where: or(
            ...likeTerms.map((term) => like(schema.links.title, term)),
            ...likeTerms.map((term) => like(schema.links.description, term)),
            ...(linkIdsFromTags.length > 0 ? [inArray(schema.links.id, linkIdsFromTags)] : [])
        ),
        orderBy: [desc(schema.links.createdAt)],
        with: {
            linksToTags: {
                with: {
                    tag: true
                }
            }
        }
    });

    // Deduplicate links
    const uniqueLinks = new Map<number, typeof links[0]>();
    links.forEach(link => {
      if (!uniqueLinks.has(link.id)) {
        uniqueLinks.set(link.id, link);
      }
    });

    return Array.from(uniqueLinks.values()).map((link) => ({
      ...link,
      tags: link.linksToTags.map((t) => t.tag.name),
    }));
  } catch (error) {
    console.error('Failed to search for links:', error);
    return [];
  }
}
