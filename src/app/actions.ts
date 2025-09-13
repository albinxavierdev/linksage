'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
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
    const response = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'text/html',
      },
      next: { revalidate: 3600 }, // Revalidate cache every hour
    });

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
    console.error('Error fetching metadata:', error);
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
    const existingLink = await prisma.link.findUnique({ where: { url } });
    if (existingLink) {
      return { error: 'This link has already been saved.' };
    }

    const { title, description } = await fetchMetadata(url);

    if (!title) {
      return { error: 'Could not retrieve a title for this URL.' };
    }

    const tagNames = await generateTagsForLink({ url, title, description });
    const lowerCaseTags = tagNames.map((tag) => tag.toLowerCase());

    const tags = await Promise.all(
      lowerCaseTags.map(async (name) => {
        return prisma.tag.upsert({
          where: { name },
          update: {},
          create: { name },
        });
      })
    );

    await prisma.link.create({
      data: {
        url,
        title,
        description,
        tags: {
          create: tags.map((tag) => ({
            tag: {
              connect: {
                id: tag.id,
              },
            },
          })),
        },
      },
    });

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
    const links = await prisma.link.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });
    return links.map((link) => ({
      ...link,
      tags: link.tags.map((t) => t.tag.name),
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
      .filter((term) => term.length > 1);

    const links = await prisma.link.findMany({
      where: {
        OR: terms.flatMap((term) => [
          { title: { contains: term, mode: 'insensitive' } },
          { description: { contains: term, mode: 'insensitive' } },
          { tags: { some: { tag: { name: { contains: term, mode: 'insensitive' } } } } },
        ]),
      },
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    return links.map((link) => ({
      ...link,
      tags: link.tags.map((t) => t.tag.name),
    }));
  } catch (error) {
    console.error('Failed to search for links:', error);
    return [];
  }
}
