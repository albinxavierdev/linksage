'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { ObjectId } from 'mongodb';

import { getLinksCollection } from '@/lib/mongodb';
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
    const linksCollection = await getLinksCollection();
    const existingLink = await linksCollection.findOne({ url });
    if (existingLink) {
      return {
        error: 'This link has already been saved.',
      };
    }

    // Temporarily disable metadata fetching and AI tag generation to ensure core functionality
    const title = url;
    const description = "Description will be added later.";
    const tags: string[] = [];

    await linksCollection.insertOne({
      url,
      title,
      description,
      tags,
      createdAt: new Date(),
    });

  } catch (e: any) {
    console.error('Failed to process link:', e);
    return {
      error: 'Something went wrong. Could not process the link.',
    };
  }

  revalidatePath('/');
  revalidatePath('/all');
  redirect('/');
}

export async function getAllLinks() {
  try {
    const linksCollection = await getLinksCollection();
    const links = await linksCollection.find().sort({ createdAt: -1 }).toArray();
    // Convert ObjectId to string for client-side consumption
    return links.map(link => ({
      ...link,
      id: link._id.toString(),
    }));
  } catch (e: any) {
    console.error('Failed to fetch links:', e);
    return [];
  }
}

export async function searchLinks(query: string) {
  try {
    const { expandedQuery } = await expandSearchQuery({ query });

    const linksCollection = await getLinksCollection();
    
    // Note: A text index on 'title', 'description', and 'tags' is required for this to work.
    // You must create it manually in your MongoDB Atlas dashboard.
    const links = await linksCollection.find(
      { $text: { $search: expandedQuery } }
    ).toArray();
    
    return links.map(link => ({
      ...link,
      id: link._id.toString(),
    }));
  } catch(e: any) {
    console.error('Failed to search links:', e);
    // Fallback to simple regex search if text search fails (e.g., index not created)
    return simpleSearch(query);
  }
}

async function simpleSearch(query:string) {
  try {
    const linksCollection = await getLinksCollection();
    const regex = new RegExp(query, 'i');
    const links = await linksCollection.find({
      $or: [
        { title: regex },
        { description: regex },
        { url: regex },
        { tags: regex }
      ]
    }).sort({ createdAt: -1 }).toArray();
    return links.map(link => ({
      ...link,
      id: link._id.toString(),
    }));
  } catch(e:any) {
    console.error('Failed to perform simple search:', e);
    return [];
  }
}
