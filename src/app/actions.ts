'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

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
 * Server action to add a new link.
 * This is a stub function and does not save any data.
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

  // This is where database logic would go.
  // For now, we'll just simulate a success.
  console.log('Simulating adding link:', validatedFields.data.url);


  // Revalidate paths to show the new link (will be empty)
  revalidatePath('/');
  revalidatePath('/all');
  
  // Redirect to the 'all links' page on success
  redirect('/all');
}

/**
 * Fetches all links.
 * This is a stub and will always return an empty array.
 */
export async function getAllLinks() {
  console.log('Fetching all links (stub - returning empty array).');
  return [];
}

/**
 * Searches for links based on a query.
 * This is a stub and will always return an empty array.
 */
export async function searchLinks(query: string) {
  console.log(`Searching for links with query "${query}" (stub - returning empty array).`);
  return [];
}
