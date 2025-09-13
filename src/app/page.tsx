import { getAllLinks, searchLinks } from '@/app/actions';
import { LinkCard } from '@/components/link-card';
import { SearchForm } from '@/components/search-form';

export default async function Page({
  searchParams,
}: {
  searchParams?: { q?: string };
}) {
  const query = searchParams?.q || '';
  // On the home page, if there is a query, we search. Otherwise, we show the most recent links.
  const links = query ? await searchLinks(query) : await getAllLinks();

  return (
    <div className="container px-4 md:px-6 py-8 md:py-12">
      <div className="max-w-2xl mx-auto text-center">
        <h1 className="font-headline text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
          Your Intelligent Link Library
        </h1>
        <p className="mt-4 text-muted-foreground md:text-xl">
          Save, tag, and find your links with the power of AI.
        </p>
        <SearchForm initialQuery={query} />
      </div>

      <div className="mt-12">
        {links.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {links.map((link) => (
              <LinkCard key={link.id} link={link} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 rounded-lg bg-card border shadow-sm">
            <h3 className="font-semibold text-lg">
              {query ? 'No Links Found' : 'Your Nest is Empty'}
            </h3>
            <p className="mt-2 text-muted-foreground">
              {query
                ? 'Try a different search term.'
                : 'Start by adding your first link!'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
