'use server';
/**
 * @fileOverview This file defines a Genkit flow for generating tags for a given link using AI.
 *
 * It includes:
 * - `generateTagsForLink`: An asynchronous function that takes a link URL and generates tags.
 * - `GenerateTagsForLinkInput`: The input type for the `generateTagsForLink` function, which is the link URL.
 * - `GenerateTagsForLinkOutput`: The output type for the `generateTagsForLink` function, which is an array of tags.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateTagsForLinkInputSchema = z.object({
  url: z.string().describe('The URL of the link to generate tags for.'),
  title: z.string().describe('The title of the link.'),
  description: z.string().describe('The description of the link.'),
});
export type GenerateTagsForLinkInput = z.infer<typeof GenerateTagsForLinkInputSchema>;

const GenerateTagsForLinkOutputSchema = z.array(z.string());
export type GenerateTagsForLinkOutput = z.infer<typeof GenerateTagsForLinkOutputSchema>;

export async function generateTagsForLink(input: GenerateTagsForLinkInput): Promise<GenerateTagsForLinkOutput> {
  return generateTagsForLinkFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateTagsForLinkPrompt',
  input: {schema: GenerateTagsForLinkInputSchema},
  output: {schema: GenerateTagsForLinkOutputSchema},
  prompt: `You are an expert tag generator. Based on the provided title and description, generate 3 to 5 relevant tags for the following web link. Return the tags as a JSON array of strings.

Title: {{{title}}}
Description: {{{description}}}

Tags:`,
});

const generateTagsForLinkFlow = ai.defineFlow(
  {
    name: 'generateTagsForLinkFlow',
    inputSchema: GenerateTagsForLinkInputSchema,
    outputSchema: GenerateTagsForLinkOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
