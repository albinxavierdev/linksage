'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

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
    // We can still simulate the AI part, but we won't save anything.
    const { title, description } = await fetchMetadata(url);
    await generateTagsForLink({ url, title, description });

  } catch (e: any) {
    console.error('Failed to process link:', e);
    return {
      error: 'Something went wrong. Could not process the link.',
    };
  }

  // Since nothing is saved, we just redirect.
  revalidatePath('/');
  revalidatePath('/all');
  redirect('/all');
}

export async function getAllLinks() {
  // Return an empty array as there is no database.
  return [];
}

export async function searchLinks(query: string) {
  try {
    // We can still call the AI flow to show how it would work.
    const { expandedQuery } = await expandSearchQuery({ query });
    console.log('Expanded query (not used):', expandedQuery);
  } catch(e: any) {
    console.error('Failed to search links:', e);
  }
  // Return an empty array as there is no database.
  return [];
}
