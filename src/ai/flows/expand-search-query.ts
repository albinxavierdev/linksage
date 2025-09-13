'use server';

/**
 * @fileOverview AI-powered search query expansion flow.
 * 
 * - expandSearchQuery - A function that expands a user's search query using AI to include related keywords.
 * - ExpandSearchQueryInput - The input type for the expandSearchQuery function.
 * - ExpandSearchQueryOutput - The return type for the expandSearchQuery function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExpandSearchQueryInputSchema = z.object({
  query: z.string().describe('The user\u2019s original search query.'),
});
export type ExpandSearchQueryInput = z.infer<typeof ExpandSearchQueryInputSchema>;

const ExpandSearchQueryOutputSchema = z.object({
  expandedQuery: z
    .string()
    .describe('The expanded search query with related keywords.'),
});
export type ExpandSearchQueryOutput = z.infer<typeof ExpandSearchQueryOutputSchema>;

export async function expandSearchQuery(input: ExpandSearchQueryInput): Promise<ExpandSearchQueryOutput> {
  return expandSearchQueryFlow(input);
}

const expandSearchQueryPrompt = ai.definePrompt({
  name: 'expandSearchQueryPrompt',
  input: {schema: ExpandSearchQueryInputSchema},
  output: {schema: ExpandSearchQueryOutputSchema},
  prompt: `You are an AI assistant designed to help users expand their search queries.

  The user will provide an initial search query, and your task is to expand it with related keywords to improve search results.
  Return a single string that incorporates the original query and related terms.

  Original Query: {{{query}}}
  Expanded Query:`
});

const expandSearchQueryFlow = ai.defineFlow(
  {
    name: 'expandSearchQueryFlow',
    inputSchema: ExpandSearchQueryInputSchema,
    outputSchema: ExpandSearchQueryOutputSchema,
  },
  async input => {
    const {output} = await expandSearchQueryPrompt(input);
    return output!;
  }
);
